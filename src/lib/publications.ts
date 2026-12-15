import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import type { Prisma } from '@prisma/client';
import { covers, type Kind } from './cms';
import { PUBLICATION_ID } from './content-links';
import type { Lang } from './i18n/config';
import { db } from './db';
import { configured } from './admin-session';
import { dayKey, getDushanbeToday, type EventCategory } from './events';

const publicationFields = {
  id: true, kind: true, day: true, time: true, category: true,
  titleRu: true, titleTj: true, bodyRu: true, bodyTj: true,
  cover: true, speaker: true, video: true, updatedAt: true,
} satisfies Prisma.PublicationSelect;

type CopyFields = { titleRu: string; titleTj: string; bodyRu: string; bodyTj: string };

function contentForLocale(row: CopyFields, lang: Lang) {
  const title = (lang === 'ru' ? row.titleRu : row.titleTj).trim();
  const description = (lang === 'ru' ? row.bodyRu : row.bodyTj).trim();
  return title && description ? { title, description } : null;
}

function languagesFor(row: CopyFields): Lang[] {
  return (['ru', 'tj'] as const).filter((lang) => contentForLocale(row, lang));
}

function isKind(value: string): value is Kind {
  return value === 'NEWS' || value === 'EVENT' || value === 'SERMON';
}

function cmsActive() {
  return configured('pastor') || configured('editor');
}

function clock() {
  const now = new Date();
  return {
    today: getDushanbeToday(now),
    time: new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dushanbe', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(now),
  };
}

function publicFilter(kind: Kind, today: Date): Prisma.PublicationWhereInput {
  return { kind, published: true, ...(kind === 'EVENT' ? {} : { day: { lte: dayKey(today) } }) };
}

function localize(
  row: Prisma.PublicationGetPayload<{ select: typeof publicationFields }>,
  lang: Lang,
) {
  const content = contentForLocale(row, lang);
  if (!content) return null;
  const cover = covers.find((file) => file === row.cover) ?? 'hero.jpg';
  return {
    id: row.id,
    day: row.day,
    time: row.time,
    category: row.category as EventCategory,
    ...content,
    cover: `/images/${cover}`,
    video: row.video,
    speaker: row.speaker,
    updatedAt: row.updatedAt,
    translations: languagesFor(row),
  };
}

export const publicDetail = cache(async (kind: Kind, id: string, lang: Lang) => {
  await connection();
  if (!cmsActive() || !PUBLICATION_ID.test(id)) return null;
  // Unexpected database failures must remain server errors, not durable "not found" signals.
  const row = await db.publication.findFirst({
    where: { id, ...publicFilter(kind, clock().today) },
    select: publicationFields,
  });
  if (!row) return null;
  return { detail: localize(row, lang), translations: languagesFor(row) };
});

export async function sitemapPublications() {
  await connection();
  if (!cmsActive()) return [];
  const today = clock().today;
  const rows = await db.publication.findMany({
    where: { OR: (['EVENT', 'NEWS', 'SERMON'] as const).map((kind) => publicFilter(kind, today)) },
    select: { id: true, kind: true, titleRu: true, titleTj: true, bodyRu: true, bodyTj: true },
    orderBy: { id: 'asc' },
  });
  return rows.flatMap((row) => isKind(row.kind) && PUBLICATION_ID.test(row.id)
    ? [{ id: row.id, kind: row.kind, translations: languagesFor(row) }]
    : []);
}

export async function publicContent(lang: Lang, kinds: readonly Kind[]) {
  await connection();
  const { today, time } = clock();
  // Do not fetch unrelated kinds for each page or expose future non-event posts.
  const rows = await Promise.all((['EVENT', 'NEWS', 'SERMON'] as const).map(async (kind) => {
    if (!cmsActive() || !kinds.includes(kind)) return [];
    const languageCopy = lang === 'ru' ? { titleRu: { not: '' }, bodyRu: { not: '' } }
      : { titleTj: { not: '' }, bodyTj: { not: '' } };
    const results = await db.publication.findMany({
      where: { ...publicFilter(kind, today), ...languageCopy },
      orderBy: [{ day: 'desc' }, { time: 'desc' }, { updatedAt: 'desc' }, { id: 'asc' }],
      select: publicationFields,
      ...(kind === 'SERMON' ? { take: 3 } : {}),
    }).catch(() => {
      console.error('Public listings could not read the content database.');
      return [];
    });
    return results.flatMap((row) => localize(row, lang) ?? []);
  }));

  return {
    today, time,
    events: rows[0].map(({ id, day, time, title, description, category }) => ({
      id, publicationId: id, day, time, title, description, category,
    })),
    news: rows[1],
    sermons: rows[2],
  };
}
