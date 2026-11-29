import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import {
  isValidLang,
  isValidPage,
  LANGS,
  SUB_PAGES,
  type PageId,
} from '@/lib/i18n/config';
import { buildPageMetadata } from '@/lib/seo';
import { AboutPage } from '@/components/church/about-page';
import { SchedulePage } from '@/components/church/schedule-page';
import { NewsPage } from '@/components/church/news-page';
import { OneVoicePage } from '@/components/church/onevoice-page';
import { FaqPage } from '@/components/church/faq-page';
import { PrayerPage } from '@/components/church/prayer-page';
import { DreamsPage } from '@/components/church/dreams-page';
import { ContactPage } from '@/components/church/contact-page';

const SUB_PAGE_COMPONENTS: Record<
  Exclude<PageId, 'home'>,
  () => React.JSX.Element
> = {
  about: AboutPage,
  schedule: SchedulePage,
  news: NewsPage,
  onevoice: OneVoicePage,
  faq: FaqPage,
  prayer: PrayerPage,
  dreams: DreamsPage,
  contact: ContactPage,
};

export function generateStaticParams() {
  return LANGS.flatMap((lang) =>
    SUB_PAGES.map((page) => ({ lang, page })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; page: string }>;
}): Promise<Metadata> {
  const { lang, page } = await params;
  if (!isValidLang(lang) || !isValidPage(page)) return {};
  return buildPageMetadata(lang, page);
}

export default async function LangSubPage({
  params,
}: {
  params: Promise<{ lang: string; page: string }>;
}) {
  const { lang, page } = await params;
  if (!isValidLang(lang) || !isValidPage(page)) {
    notFound();
  }
  if (page === 'home') {
    redirect(`/${lang}`);
  }

  const Page = SUB_PAGE_COMPONENTS[page];
  return <Page />;
}
