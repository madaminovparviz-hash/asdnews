import 'server-only';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { EditorialNotFound, editorialDetail } from './cms-editorial';
import { kinds, contactStates, prayerStates, type Role } from './cms';
import { dayKey, getDushanbeToday } from './events';

const pageSize = 8;
export const listQuery = z.object({
  section: z.enum(['overview', ...kinds, 'prayer', 'contact']).default('overview'),
  page: z.coerce.number().int().min(0).max(10000).default(0),
  status: z.string().max(32).default(''),
  q: z.string().trim().max(140).default(''),
  asc: z.enum(['0', '1']).default('0'),
});
export const inboxKind = z.enum(['prayer', 'contact']);
const inboxSelect = { id: true, status: true, createdAt: true } as const;
const postSelect = {
  id: true, kind: true, titleRu: true, titleTj: true,
  published: true, day: true, time: true, updatedAt: true,
  draft: { select: { version: true } },
} as const;

export const dushanbeDay = () => dayKey(getDushanbeToday());

export function inboxDetail(kind: z.infer<typeof inboxKind>, id: string) {
  return kind === 'prayer'
    ? db.prayerRequest.findUnique({
      where: { id },
      select: { ...inboxSelect, name: true, request: true },
    }).then((row) => {
      if (!row) throw new EditorialNotFound();
      const { request, ...rest } = row;
      return { ...rest, message: request, kind };
    })
    : db.contactMessage.findUnique({
      where: { id },
      select: { ...inboxSelect, name: true, email: true, phone: true, message: true },
    }).then((row) => {
      if (!row) throw new EditorialNotFound();
      return { ...row, kind };
    });
}

export { editorialDetail };

export async function adminList(query: z.infer<typeof listQuery>, role: Role) {
  const { section, page, status, asc, q } = query;
  const today = dushanbeDay();
  const order = asc === '1' ? 'asc' as const : 'desc' as const;
  const isPrayer = section === 'prayer';
  const isContact = section === 'contact';
  const inboxAllowed = role === 'pastor';
  const live: Prisma.PublicationWhereInput = {
    published: true, OR: [{ kind: 'EVENT' }, { day: { lte: today } }],
  };
  const scheduled: Prisma.PublicationWhereInput = {
    published: true, kind: { not: 'EVENT' }, day: { gt: today },
  };
  const postWhere: Prisma.PublicationWhereInput = { AND: [
    section === 'overview' ? {} : { kind: section },
    status === 'published' ? live :
      status === 'draft' ? { published: false } :
        status === 'scheduled' ? scheduled : {},
    q ? { OR: [...new Set([q, q.toLowerCase(), q.toUpperCase(), q.charAt(0).toUpperCase() + q.slice(1).toLowerCase()])].flatMap((term) => [
      { titleRu: { contains: term } }, { titleTj: { contains: term } },
    ]) } : {},
  ] };
  const prayerWhere = prayerStates.some((statusOption) => statusOption === status) ? { status } : {};
  const contactWhere = contactStates.some((statusOption) => statusOption === status) ? { status } : {};

  const [publications, published, drafts, upcoming, prayer, contact, records] = await Promise.all([
    db.publication.count(),
    db.publication.count({ where: live }),
    db.publication.count({ where: { published: false } }),
    db.publication.count({ where: { published: true, kind: 'EVENT', day: { gte: today } } }),
    inboxAllowed ? db.prayerRequest.count({ where: { status: 'PENDING' } }) : 0,
    inboxAllowed ? db.contactMessage.count({ where: { status: 'NEW' } }) : 0,
    isPrayer && inboxAllowed ? db.prayerRequest.count({ where: prayerWhere })
      : isContact && inboxAllowed ? db.contactMessage.count({ where: contactWhere })
        : db.publication.count({ where: postWhere }),
  ]);

  const pageCount = Math.max(1, Math.ceil(records / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const slice = { skip: effectivePage * pageSize, take: pageSize };
  const inboxSort = { orderBy: [{ createdAt: order }, { id: order }], ...slice };
  const [posts, inbox] = await Promise.all([
    isPrayer || isContact ? [] : db.publication.findMany({
      where: postWhere, orderBy: [{ updatedAt: order }, { id: order }], select: postSelect, ...slice,
    }),
    isPrayer && inboxAllowed ? db.prayerRequest.findMany({ ...inboxSort, where: prayerWhere, select: inboxSelect })
      : isContact && inboxAllowed ? db.contactMessage.findMany({ ...inboxSort, where: contactWhere, select: inboxSelect })
        : [],
  ]);
  return {
    posts: posts.map(({ draft, ...p }) => ({ ...p, hasDraft: !!draft, draftVersion: draft?.version ?? null })),
    inbox: inbox.map((entry) => ({ ...entry, kind: isPrayer ? 'prayer' : 'contact' })),
    page: effectivePage,
    pageCount,
    totals: { publications, published, drafts, upcoming, prayer, contact },
  };
}
