import type { Metadata } from 'next';
import { getDictionary, pathFor, type Lang, type PageId } from '@/lib/i18n/config';
import { CHURCH, MAP_DIRECTIONS_URL, SITE_URL } from '@/lib/site';
import { getEventDuration, type LocalizedEvent } from '@/lib/events';

const OG_IMAGES: Partial<Record<PageId, { url: string; width: number; height: number }>> = {
  about: { url: '/images/about.jpg', width: 1344, height: 768 },
  onevoice: { url: '/images/onevoice.jpg', width: 1376, height: 768 },
  prayer: { url: '/images/prayer.jpg', width: 1152, height: 864 },
};

const DEFAULT_OG_IMAGE = { url: '/images/dawn.webp', width: 2042, height: 770 };

export function buildPageMetadata(lang: Lang, page: PageId): Metadata {
  const t = getDictionary(lang);
  const pageTitle = t.meta.pageTitles[page];
  const fullTitle =
    page === 'home'
      ? t.meta.defaultTitle
      : `${pageTitle} — ${t.meta.brandFull}`;
  const description = t.meta.pageDescriptions[page];
  const path = pathFor(lang, page);
  const ruPath = pathFor('ru', page);
  const tjPath = pathFor('tj', page);
  const ogImg = OG_IMAGES[page] ?? DEFAULT_OG_IMAGE;

  return {
    title: { absolute: fullTitle },
    description,
    alternates: {
      canonical: `${SITE_URL}${path}`,
      languages: {
        ru: `${SITE_URL}${ruPath}`,
        tg: `${SITE_URL}${tjPath}`,
        'x-default': `${SITE_URL}${ruPath}`,
      },
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: t.meta.brandFull,
      type: 'website',
      locale: lang === 'ru' ? 'ru_RU' : 'tg_TJ',
      alternateLocale: [lang === 'ru' ? 'tg_TJ' : 'ru_RU'],
      images: [
        {
          url: ogImg.url,
          width: ogImg.width,
          height: ogImg.height,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImg.url],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function buildChurchJsonLd(lang: Lang) {
  const t = getDictionary(lang);
  const isRu = lang === 'ru';
  return {
    '@context': 'https://schema.org',
    '@type': 'Church',
    '@id': `${SITE_URL}/#church`,
    name: isRu
      ? 'Церковь Адвентистов Седьмого Дня в Душанбе'
      : 'Калисои Адвентистҳои Рӯзи Ҳафтум дар Душанбе',
    alternateName: isRu
      ? 'Калисои Адвентистҳои Рӯзи Ҳафтум дар Душанбе'
      : 'Церковь Адвентистов Седьмого Дня в Душанбе',
    description: t.meta.description,
    url: `${SITE_URL}/${lang}`,
    telephone: CHURCH.phoneHref.replace('tel:', ''),
    email: CHURCH.email,
    image: `${SITE_URL}/images/hero.jpg`,
    logo: `${SITE_URL}/icon-512.png`,
    hasMap: MAP_DIRECTIONS_URL,
    address: {
      '@type': 'PostalAddress',
      streetAddress: isRu ? 'улица Борбад, 117' : 'кӯчаи Борбад, 117',
      addressLocality: isRu ? 'Душанбе' : 'Душанбе',
      addressCountry: 'TJ',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: CHURCH.geo.lat,
      longitude: CHURCH.geo.lng,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'https://schema.org/Saturday',
        opens: '09:00',
        closes: '13:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'https://schema.org/Saturday',
        opens: '15:00',
        closes: '18:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'https://schema.org/Wednesday',
        opens: '18:00',
        closes: '19:00',
      },
    ],
    sameAs: [CHURCH.telegramUrl, CHURCH.whatsappUrl, CHURCH.youtubeUrl],
  };
}

export function buildWebSiteJsonLd(lang: Lang) {
  const t = getDictionary(lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: t.meta.brandFull,
    url: `${SITE_URL}/${lang}`,
    inLanguage: lang === 'ru' ? 'ru' : 'tg',
  };
}

export function buildBreadcrumbJsonLd(lang: Lang, page: Exclude<PageId, 'home'>) {
  const t = getDictionary(lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: t.nav.home,
        item: `${SITE_URL}${pathFor(lang, 'home')}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: t.meta.pageTitles[page],
        item: `${SITE_URL}${pathFor(lang, page)}`,
      },
    ],
  };
}

export function buildFaqJsonLd(items: readonly { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

function toIsoOffsetDate(date: Date, time: string): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p2(date.getMonth() + 1)}-${p2(date.getDate())}T${time}:00+05:00`;
}

export function buildEventsJsonLd(lang: Lang, events: readonly LocalizedEvent[]) {
  const t = getDictionary(lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: events.map((ev, index) => {
      const duration = getEventDuration(ev);
      const [hh, mm] = ev.time.split(':').map(Number);
      const start = new Date(ev.date.getFullYear(), ev.date.getMonth(), ev.date.getDate(), hh || 0, mm || 0);
      const end = new Date(start.getTime() + duration * 60_000);
      const p2 = (n: number) => String(n).padStart(2, '0');
      const endTime = `${p2(end.getHours())}:${p2(end.getMinutes())}`;

      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Event',
          name: ev.title,
          description: ev.description,
          startDate: toIsoOffsetDate(start, ev.time),
          endDate: toIsoOffsetDate(end, endTime),
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          eventStatus: 'https://schema.org/EventScheduled',
          location: {
            '@type': 'Place',
            name: t.meta.brandFull,
            address: {
              '@type': 'PostalAddress',
              streetAddress: t.contact.info.address,
              addressLocality: 'Душанбе',
              addressCountry: 'TJ',
            },
          },
          organizer: {
            '@type': 'Organization',
            name: t.meta.brandFull,
            url: `${SITE_URL}/${lang}`,
          },
        },
      };
    }),
  };
}
