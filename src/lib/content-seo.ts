import type { Metadata } from 'next';
import type { Kind } from './cms';
import { detailPath } from './content-links';
import { getDictionary, type Lang } from './i18n/config';
import { CHURCH, SITE_URL } from './site';

type DetailSEO = {
  id: string;
  title: string;
  description: string;
  cover: string;
  day: string;
  time: string;
  speaker: string;
  video: string;
  translations: Lang[];
};

const code = (lang: Lang) => lang === 'ru' ? 'ru' : 'tg';

function summarize(body: string) {
  const normalized = body.replace(/\s+/g, ' ').trim();
  return normalized.length <= 160 ? normalized : normalized.slice(0, 157).replace(/\s+\S*$/, '') + '…';
}

export function buildContentMetadata(lang: Lang, kind: Kind, post: DetailSEO): Metadata {
  const siteName = getDictionary(lang).meta.brandFull;
  const description = summarize(post.description);
  const canonical = SITE_URL + detailPath(lang, kind, post.id);
  const languages = post.translations.length < 2 ? undefined : Object.fromEntries([
    ...post.translations.map((translation) => [code(translation), SITE_URL + detailPath(translation, kind, post.id)]),
    ['x-default', SITE_URL + detailPath('ru', kind, post.id)],
  ]);
  const image = { url: post.cover, alt: post.title };
  return {
    title: `${post.title} — ${siteName}`,
    description,
    alternates: { canonical, languages },
    openGraph: {
      title: post.title, description, siteName, url: canonical,
      type: kind === 'EVENT' ? 'website' : 'article',
      locale: lang === 'ru' ? 'ru_RU' : 'tg_TJ',
      alternateLocale: post.translations.filter((item) => item !== lang).map((item) => item === 'ru' ? 'ru_RU' : 'tg_TJ'),
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: post.title, description, images: [image] },
  };
}

export function buildContentJsonLd(lang: Lang, kind: Kind, post: DetailSEO) {
  const url = SITE_URL + detailPath(lang, kind, post.id);
  const siteName = getDictionary(lang).meta.brandFull;
  const organizer = { '@type': 'Organization', '@id': `${SITE_URL}/#church`, name: siteName, url: `${SITE_URL}/${lang}` };
  const base = {
    '@context': 'https://schema.org', url, inLanguage: code(lang),
    description: post.description, image: `${SITE_URL}${post.cover}`,
  };
  if (kind === 'EVENT') {
    return {
      ...base,
      '@type': 'Event',
      name: post.title,
      startDate: `${post.day}T${post.time}:00+05:00`,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: siteName,
        address: {
          '@type': 'PostalAddress',
          streetAddress: lang === 'ru' ? CHURCH.address : 'кӯчаи Борбад, 117',
          addressLocality: 'Душанбе',
          addressCountry: 'TJ',
        },
      },
      organizer,
    };
  }
  return {
    ...base,
    '@type': kind === 'NEWS' ? 'NewsArticle' : 'Article',
    headline: post.title,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    // The legacy day is the date shown to readers, not a recorded publishing or edit timestamp.
    // Do not promote it to datePublished/dateModified without tracked editorial timestamps.
    publisher: organizer,
    ...(kind === 'SERMON' && post.speaker.trim() ? { author: { '@type': 'Person', name: post.speaker } } : {}),
  };
}
