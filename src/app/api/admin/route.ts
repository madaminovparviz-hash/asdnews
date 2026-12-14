import { z } from 'zod';
import { db } from '@/lib/db';
import { currentRole, login, logout } from '@/lib/admin-session';
import { publication, prayerStates, contactStates } from '@/lib/cms';
import { limited, readBody, reply } from '@/lib/requests';

const id = z.string().cuid();
const action = z.discriminatedUnion('op', [
  z.object({ op: z.literal('login'), password: z.string().min(1).max(256) }),
  z.object({ op: z.literal('logout') }),
  z.object({ op: z.literal('create'), data: publication }),
  z.object({ op: z.literal('update'), id, updatedAt: z.iso.datetime(), data: publication }),
  z.object({ op: z.literal('remove'), id, updatedAt: z.iso.datetime() }),
  z.object({ op: z.literal('prayer'), id, status: z.enum(prayerStates) }),
  z.object({ op: z.literal('contact'), id, status: z.enum(contactStates) }),
  z.object({ op: z.literal('erase'), id, kind: z.enum(['contact', 'prayer']) }),
]);

export async function GET() {
  try {
    const role = await currentRole();
    if (!role) return reply(401);
    const [posts, requests, messages] = await Promise.all([
      db.publication.findMany({ orderBy: { updatedAt: 'desc' } }),
      role === 'pastor' ? db.prayerRequest.findMany() : [],
      role === 'pastor' ? db.contactMessage.findMany() : [],
    ]);
    const inbox = [
      ...requests.map(({ id, name, request, createdAt, status }) => ({
        id,
        name,
        message: request,
        createdAt,
        status,
        kind: 'prayer',
      })),
      ...messages.map((m) => ({ ...m, kind: 'contact' })),
    ].sort((a, b) => +b.createdAt - +a.createdAt);
    return reply(200, { posts, inbox });
  } catch {
    return reply(503);
  }
}

export async function POST(req: Request) {
  const parsed = action.safeParse(await readBody(req).catch(() => null));
  if (!parsed.success) return reply(400);
  const a = parsed.data;
  try {
    if (a.op === 'login') {
      if (limited(req, 'login')) return reply(429);
      return reply((await login(a.password)) ? 200 : 401);
    }
    if (a.op === 'logout') {
      await logout();
      return reply(200);
    }
    const role = await currentRole();
    if (!role) return reply(401);
    if (a.op === 'create') {
      await db.publication.create({ data: a.data });
      return reply(201);
    }
    if (a.op === 'update' || a.op === 'remove') {
      const where = { id: a.id, updatedAt: new Date(a.updatedAt) };
      const result =
        a.op === 'update'
          ? await db.publication.updateMany({ where, data: a.data })
          : await db.publication.deleteMany({ where });
      return reply(result.count ? 200 : 409);
    }
    if (role !== 'pastor') return reply(403);
    const where = { id: a.id };
    if (a.op === 'erase') {
      if (a.kind === 'prayer') await db.prayerRequest.delete({ where });
      else await db.contactMessage.delete({ where });
    } else if (a.op === 'prayer') await db.prayerRequest.update({ where, data: { status: a.status } });
    else await db.contactMessage.update({ where, data: { status: a.status } });
    return reply(200);
  } catch {
    return reply(503);
  }
}
