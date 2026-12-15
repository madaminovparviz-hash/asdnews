import { currentRole } from '@/lib/admin-session';
import { scheduleAction } from '@/lib/cms-schedule';
import { db } from '@/lib/db';
import { getDictionary } from '@/lib/i18n/config';
import { readBody, reply } from '@/lib/requests';
import { fallbackWeeklyItems, scheduleSettingsId } from '@/lib/weekly-schedule';
import { dushanbeDay } from '@/lib/cms-admin-read';

const whereSettings = { id: scheduleSettingsId };
function initialSlots() {
  const ru = fallbackWeeklyItems(getDictionary('ru').schedule.weekly.items);
  const tj = fallbackWeeklyItems(getDictionary('tj').schedule.weekly.items);
  return ru.map(({ id, weekday, time, duration, category, title, description }, i) => ({
    id, weekday, time, duration, category, titleRu: title, titleTj: tj[i].title,
    descriptionRu: description, descriptionTj: tj[i].description,
  }));
}

export async function GET() {
  try {
    if (!await currentRole()) return reply(401);
    const settings = await db.scheduleSettings.findUnique({ where: whereSettings });
    if (!settings) return reply(200, {
      managed: false,
      slots: initialSlots().map((s) => ({ ...s, enabled: true, updatedAt: '' })),
      exceptions: [],
    });
    const today = dushanbeDay();
    const [slots, exceptions] = await Promise.all([
      db.weeklySlot.findMany({ orderBy: [{ weekday: 'asc' }, { time: 'asc' }, { id: 'asc' }] }),
      db.scheduleException.findMany({
        where: { OR: [{ day: { gte: today } }, { replacementDay: { gte: today } }] },
        orderBy: [{ day: 'asc' }, { slotId: 'asc' }], take: 100,
      }),
    ]);
    return reply(200, { managed: true, slots, exceptions });
  } catch {
    return reply(503);
  }
}

export async function POST(req: Request) {
  const input = scheduleAction.safeParse(await readBody(req).catch(() => null));
  if (!input.success) return reply(400);
  try {
    if (!await currentRole()) return reply(401);
    const a = input.data;
    const status = await db.$transaction(async (tx) => {
      if (a.op === 'initialize') {
        if (await tx.scheduleSettings.findUnique({ where: whereSettings })) return 200;
        await tx.weeklySlot.createMany({ data: initialSlots() });
        await tx.scheduleSettings.create({ data: whereSettings });
        return 201;
      }
      if (!await tx.scheduleSettings.findUnique({ where: whereSettings })) return 409;
      if (a.op === 'create') {
        await tx.weeklySlot.create({ data: a.data });
        return 201;
      }
      if (a.op === 'update') {
        const slot = await tx.weeklySlot.findUnique({ where: { id: a.id }, select: { weekday: true } });
        if (!slot) return 404;
        if (slot.weekday !== a.data.weekday) {
          const today = dushanbeDay();
          const activeChanges = await tx.scheduleException.count({
            where: { slotId: a.id, OR: [{ day: { gte: today } }, { replacementDay: { gte: today } }] },
          });
          // The regular day cannot move while a dated exception still refers to the previous weekday.
          if (activeChanges) return 422;
        }
        const result = await tx.weeklySlot.updateMany({
          where: { id: a.id, updatedAt: new Date(a.updatedAt) },
          data: { ...a.data, updatedAt: new Date(Math.max(Date.now(), +new Date(a.updatedAt) + 1)) },
        });
        return result.count ? 200 : 409;
      }
      const slot = await tx.weeklySlot.findUnique({ where: { id: a.slotId }, select: { weekday: true, enabled: true } });
      if (!slot) return 404;
      const key = { slotId: a.slotId, day: a.day };
      const today = dushanbeDay();
      if (a.op === 'restore') {
        const result = await tx.scheduleException.deleteMany({
          where: { ...key, OR: [{ day: { gte: today } }, { replacementDay: { gte: today } }] },
        });
        return result.count ? 200 : 404;
      }
      if (!slot.enabled || a.day < today || (new Date(a.day + 'T12:00:00Z').getUTCDay() + 6) % 7 !== slot.weekday)
        return 400;
      if (a.op === 'reschedule' && a.replacementDay < today) return 400;
      const data = a.op === 'cancel'
        ? { action: 'CANCEL', replacementDay: null, replacementTime: null }
        : { action: 'RESCHEDULE', replacementDay: a.replacementDay, replacementTime: a.replacementTime };
      await tx.scheduleException.upsert({
        where: { slotId_day: key }, create: { ...key, ...data }, update: data,
      });
      return 200;
    });
    return reply(status);
  } catch {
    return reply(503);
  }
}
