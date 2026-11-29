import type { Metadata } from 'next';
import { getDictionary, pathFor, type Lang, type PageId } from '@/lib/i18n/config';

const BASE_URL = 'https://www.asdtj.org';

export function buildPageMetadata(lang: Lang, page: PageId): Metadata {
  const t = getDictionary(lang);
  const pageTitle = t.meta.pageTitles[page];
  const fullTitle =
    page === 'home'
      ? t.meta.defaultTitle
      : `${pageTitle} — ${t.meta.brand} ${t.meta.brandCity}`;
  const path = pathFor(lang, page);
  const ruPath = pathFor('ru', page);
  const tjPath = pathFor('tj', page);

  return {
    title: page === 'home' ? { absolute: fullTitle } : pageTitle,
    description: t.meta.description,
    alternates: {
      canonical: `${BASE_URL}${path}`,
      languages: {
        ru: `${BASE_URL}${ruPath}`,
        tg: `${BASE_URL}${tjPath}`,
      },
    },
    openGraph: {
      title: fullTitle,
      description: t.meta.description,
      url: `${BASE_URL}${path}`,
      type: 'website',
      locale: lang === 'ru' ? 'ru_RU' : 'tg_TJ',
      alternateLocale: [lang === 'ru' ? 'tg_TJ' : 'ru_RU'],
      images: [
        {
          url: '/images/hero.jpg',
          width: 1440,
          height: 720,
          alt: t.meta.defaultTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: t.meta.description,
      images: ['/images/hero.jpg'],
    },
  };
}
