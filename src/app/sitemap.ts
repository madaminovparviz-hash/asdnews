import type { MetadataRoute } from 'next';
import { LANGS, PAGES, pathFor } from '@/lib/i18n/config';
import { detailPath } from '@/lib/content-links';
import { sitemapPublications } from '@/lib/publications';
import { SITE_URL } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = PAGES.flatMap((page) => {
    const ruUrl = `${SITE_URL}${pathFor('ru', page)}`;
    const tjUrl = `${SITE_URL}${pathFor('tj', page)}`;
    return LANGS.map((lang) => ({
      url: `${SITE_URL}${pathFor(lang, page)}`,
      alternates: {
        languages: {
          ru: ruUrl,
          tg: tjUrl,
          'x-default': ruUrl,
        },
      },
    }));
  });
  const publications = await sitemapPublications();
  const materialPages = publications.flatMap(({ id, kind, translations }) => {
    const paths = translations.map((lang) => ({
      lang,
      code: lang === 'ru' ? 'ru' : 'tg',
      url: SITE_URL + detailPath(lang, kind, id),
    }));
    return paths.map(({ url }) => ({
      url,
      // Missing translations are not advertised. Only emit alternate tags for actual pairs.
      ...(paths.length > 1 ? { alternates: { languages: Object.fromEntries([
        ...paths.map(({ code, url }) => [code, url]),
        ['x-default', paths.find(({ lang }) => lang === 'ru')!.url],
      ]) } } : {}),
    }));
  });
  return [...staticPages, ...materialPages];
}
