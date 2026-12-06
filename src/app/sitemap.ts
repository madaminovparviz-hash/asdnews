import type { MetadataRoute } from 'next';
import { LANGS, PAGES, pathFor } from '@/lib/i18n/config';
import { SITE_URL } from '@/lib/site';

const LAST_MODIFIED = new Date('2026-12-03T00:00:00Z');

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((page) => {
    const ruUrl = `${SITE_URL}${pathFor('ru', page)}`;
    const tjUrl = `${SITE_URL}${pathFor('tj', page)}`;
    const changeFrequency =
      page === 'news' || page === 'schedule' ? 'weekly' : 'monthly';
    const priority =
      page === 'home'
        ? 1.0
        : page === 'schedule' || page === 'about'
          ? 0.9
          : 0.8;

    return LANGS.map((lang) => ({
      url: `${SITE_URL}${pathFor(lang, page)}`,
      lastModified: LAST_MODIFIED,
      changeFrequency,
      priority,
      alternates: {
        languages: {
          ru: ruUrl,
          tg: tjUrl,
          'x-default': ruUrl,
        },
      },
    }));
  });
}
