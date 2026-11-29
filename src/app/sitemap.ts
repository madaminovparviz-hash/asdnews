import type { MetadataRoute } from 'next';
import { LANGS, PAGES, pathFor } from '@/lib/i18n/config';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.asdtj.org';
  const lastModified = new Date();

  return PAGES.flatMap((page) => {
    const ruUrl = `${baseUrl}${pathFor('ru', page)}`;
    const tjUrl = `${baseUrl}${pathFor('tj', page)}`;
    const changeFrequency =
      page === 'news' || page === 'schedule' ? 'weekly' : 'monthly';
    const priority =
      page === 'home'
        ? 1.0
        : page === 'schedule' || page === 'about'
          ? 0.9
          : 0.8;

    return LANGS.map((lang) => ({
      url: `${baseUrl}${pathFor(lang, page)}`,
      lastModified,
      changeFrequency,
      priority,
      alternates: {
        languages: {
          ru: ruUrl,
          tg: tjUrl,
        },
      },
    }));
  });
}
