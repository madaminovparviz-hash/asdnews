import 'server-only';
import { db, storageConfigured } from './db';
import type { EventCategory, WeeklyScheduleItem } from './events';
import type { Lang } from './i18n/config';

export type WeeklyScheduleItemLocalized = {
  id: string;
  weekday: number; // 0 Monday, 6 Sunday
  time: string;
  duration: number;
  category: EventCategory;
  title: string;
  description: string;
};
export type WeeklyScheduleException = {
  slotId: string;
  day: string;
  action: 'CANCEL' | 'RESCHEDULE';
  replacementDay?: string;
  replacementTime?: string;
};
export type WeeklySchedule = {
  items: WeeklyScheduleItemLocalized[];
  exceptions: WeeklyScheduleException[];
  managed: boolean;
};

export const scheduleSettingsId = 'weekly';
const fallbackPattern = [
  { weekday: 5, time: '09:00', duration: 75, category: 'worship' },
  { weekday: 5, time: '10:30', duration: 90, category: 'worship' },
  { weekday: 2, time: '18:00', duration: 60, category: 'worship' },
  { weekday: 5, time: '15:00', duration: 180, category: 'youth' },
] as const;

export function fallbackWeeklyItems(fallback: readonly WeeklyScheduleItem[]) {
  return fallbackPattern.flatMap((pattern, index) => {
    const row = fallback[index];
    return row
      ? [{ ...pattern, id: 'weekly-' + index, title: row.title, description: row.desc }]
      : [];
  });
}

/** Use a date window for calendar views to avoid shipping years of exceptions. */
export async function readWeeklySchedule(
  lang: Lang,
  weeklyFallback: readonly WeeklyScheduleItem[],
  window?: { from: string; to: string },
): Promise<WeeklySchedule> {
  const fallback = { managed: false, items: fallbackWeeklyItems(weeklyFallback), exceptions: [] };
  if (!storageConfigured) return fallback;
  try {
    if (!(await db.scheduleSettings.findUnique({ where: { id: scheduleSettingsId } }))) return fallback;
    const range = window && { gte: window.from, lte: window.to };
    const [slots, exceptions] = await Promise.all([
      db.weeklySlot.findMany({ where: { enabled: true }, orderBy: [{ weekday: 'asc' }, { time: 'asc' }] }),
      db.scheduleException.findMany({
        where: {
          slot: { enabled: true },
          ...(range && { OR: [{ day: range }, { replacementDay: range }] }),
        },
      }),
    ]);
    return {
      managed: true,
      items: slots.map(({ id, weekday, time, duration, category, titleRu, titleTj, descriptionRu, descriptionTj }) => ({
        id, weekday, time, duration, category: category as EventCategory,
        title: lang === 'ru' ? titleRu : titleTj,
        description: lang === 'ru' ? descriptionRu : descriptionTj,
      })),
      exceptions: exceptions.flatMap<WeeklyScheduleException>(({ slotId, day, action, replacementDay, replacementTime }) =>
        action === 'RESCHEDULE' && replacementDay && replacementTime
          ? [{ slotId, day, action, replacementDay, replacementTime }]
          : action === 'CANCEL'
            ? [{ slotId, day, action }]
            : [],
      ),
    };
  } catch {
    console.error('Unable to load configured weekly schedule');
    return fallback;
  }
}
