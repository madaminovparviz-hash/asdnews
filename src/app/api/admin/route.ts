import { z } from 'zod';
import { db } from '@/lib/db';
import { currentRole, login, logout } from '@/lib/admin-session';
import { prayerStates, contactStates } from '@/lib/cms';
import { applyEditorial, EditorialConflict, EditorialNotFound, editorialAction } from '@/lib/cms-editorial';
import { adminList, editorialDetail, inboxDetail, inboxKind, listQuery } from '@/lib/cms-admin-read';
import { limited, readBody, reply } from '@/lib/requests';

const id = z.cuid();
const accountAndInboxAction = z.discriminatedUnion('op', [
  z.object({ op: z.literal('login'), password: z.string().min(1).max(256) }),
  z.object({ op: z.literal('logout') }),
  z.object({ op: z.literal('prayer'), id, status: z.enum(prayerStates) }),
  z.object({ op: z.literal('contact'), id, status: z.enum(contactStates) }),
  z.object({ op: z.literal('erase'), id, kind: inboxKind }),
]);
const detailQuery = z.object({ view: z.enum(['editorial', 'prayer', 'contact']), id });
const action = z.union([accountAndInboxAction, editorialAction]);

export async function GET(req: Request) {
  try {
    const role = await currentRole();
    if (!role) return reply(401);
    const params = Object.fromEntries(new URL(req.url).searchParams.entries());
    if (params.view) {
      const detail = detailQuery.safeParse(params);
      if (!detail.success) return reply(400);
      const { view, id: targetId } = detail.data;
      if (view === 'editorial') return reply(200, await editorialDetail(targetId));
      if (role !== 'pastor') return reply(403);
      return reply(200, await inboxDetail(view, targetId));
    }
    const parsed = listQuery.safeParse(params);
    if (!parsed.success) return reply(400);
    if ((parsed.data.section === 'prayer' || parsed.data.section === 'contact') && role !== 'pastor')
      return reply(403);
    return reply(200, await adminList(parsed.data, role));
  } catch (error) {
    return reply(error instanceof EditorialNotFound ? 404 : 503);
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
    if (a.op !== 'erase' && a.op !== 'prayer' && a.op !== 'contact') {
      const result = await applyEditorial(a, role);
      return reply(a.op === 'newDraft' || a.op === 'newPublication' ? 201 : 200, result);
    }
    if (role !== 'pastor') return reply(403);
    const where = { id: a.id };
    const result = a.op === 'erase'
      ? a.kind === 'prayer' ? await db.prayerRequest.deleteMany({ where }) : await db.contactMessage.deleteMany({ where })
      : a.op === 'prayer' ? await db.prayerRequest.updateMany({ where, data: { status: a.status } })
        : await db.contactMessage.updateMany({ where, data: { status: a.status } });
    return reply(result.count ? 200 : 404);
  } catch (error) {
    return reply(error instanceof EditorialConflict ? 409 : error instanceof EditorialNotFound ? 404 : 503);
  }
}
