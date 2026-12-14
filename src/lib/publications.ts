import 'server-only';
import { connection } from 'next/server';
import type { Lang } from './i18n/config';
import { db } from './db';
import { configured } from './admin-session';
import { dayKey, getDushanbeToday, type EventCategory } from './events';

export async function publicContent(lang: Lang) {
  await connection();
  const now = new Date();
  const today = getDushanbeToday(now);
  const time = new Date(now.getTime() + 5 * 3600000).toISOString().slice(11, 16);
  // Existing installations can keep serving the weekly schedule until the CMS is activated.
  const active = configured('pastor') || configured('editor');
  const rows = active
    ? await db.publication
        .findMany({
          where: { published: true, OR: [{ kind: 'EVENT' }, { day: { lte: dayKey(today) } }] },
          orderBy: [{ day: 'desc' }, { time: 'desc' }, { updatedAt: 'desc' }],
        })
        .catch(() => {
          console.error('CMS unavailable. Check DATABASE_URL and run npm run db:push.');
          return [];
        })
    : [];
  const posts = rows.map((r) => ({
    id: r.id,
    day: r.day,
    time: r.time,
    category: r.category as EventCategory,
    kind: r.kind,
    title: lang === 'ru' ? r.titleRu : r.titleTj,
    description: lang === 'ru' ? r.bodyRu : r.bodyTj,
    cover: '/images/' + r.cover,
    video: r.video,
    speaker: r.speaker,
  }));
  return {
    today,
    time,
    events: posts
      .filter((r) => r.kind === 'EVENT')
      .map(({ id, day, time, title, description, category }) => ({
        id,
        day,
        time,
        title,
        description,
        category,
      })),
    news: posts.filter((r) => r.kind === 'NEWS'),
    sermons: posts.filter((r) => r.kind === 'SERMON').slice(0, 3),
  };
}
