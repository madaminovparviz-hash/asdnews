import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, MapPin } from 'lucide-react';
import { JsonLd } from '@/components/church/json-ld';
import { PageHeader } from '@/components/church/section-heading';
import { contentKind, detailPath } from '@/lib/content-links';
import { buildContentJsonLd, buildContentMetadata } from '@/lib/content-seo';
import { getDictionary, isValidLang, pathFor } from '@/lib/i18n/config';
import { publicDetail } from '@/lib/publications';
import { MAP_DIRECTIONS_URL, SITE_URL } from '@/lib/site';

type Route = { params: Promise<{ lang: string; page: string; id: string }> };

async function load({ params }: Route) {
  const { lang, page, id } = await params;
  const kind = contentKind(page);
  if (!kind || !isValidLang(lang)) notFound();
  const result = await publicDetail(kind, id, lang);
  if (!result) notFound();
  const backPath = kind === 'SERMON' ? `${pathFor(lang, 'home')}#sermons` : pathFor(lang, 'news');
  if (!result.detail) {
    if (result.translations.length === 0) notFound();
    redirect(kind === 'SERMON' ? pathFor(lang, 'home') : pathFor(lang, 'news'));
  }
  return { lang, kind, post: result.detail, backPath };
}

export async function generateMetadata(route: Route): Promise<Metadata> {
  const { lang, kind, post } = await load(route);
  return buildContentMetadata(lang, kind, post);
}

function publicVideo(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && /^(?:(?:www|m)\.)?(?:youtube\.com|youtu\.be|rutube\.ru)$/.test(url.hostname)) {
      return url.href;
    }
  } catch {
    // An optional video can be left blank.
  }
}

export default async function SinglePublication(route: Route) {
  const { lang, kind, post, backPath } = await load(route);
  const dict = getDictionary(lang);
  const isRu = lang === 'ru';
  const [year, month, day] = post.day.split('-').map(Number);
  const dateLabel = `${day} ${dict.common.monthsGenitive[month - 1]} ${year}`;
  const dateTime = kind === 'EVENT' ? `${post.day}T${post.time}:00+05:00` : post.day;
  const backLabel = kind === 'SERMON' ? dict.home.sermons.title : dict.news.title;
  const copy = isRu
    ? { video: 'Смотреть запись', direction: 'Как добраться', speaker: 'Спикер', timezone: 'время Душанбе', bread: 'Навигационная цепочка' }
    : { video: 'Тамошои сабт', direction: 'Чӣ тавр расидан', speaker: 'Сухангӯ', timezone: 'бо вақти Душанбе', bread: 'Роҳи саҳифа' };
  const video = publicVideo(post.video);
  const pages = [
    { name: dict.nav.home, item: SITE_URL + pathFor(lang, 'home') },
    ...(kind === 'SERMON' ? [] : [{ name: backLabel, item: SITE_URL + pathFor(lang, 'news') }]),
    { name: post.title, item: SITE_URL + detailPath(lang, kind, post.id) },
  ];
  const breadcrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: pages.map(({ name, item }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item,
    })),
  };
  return (
    <>
      <JsonLd data={buildContentJsonLd(lang, kind, post)} />
      <JsonLd data={breadcrumbs} />
      <PageHeader title={post.title} />
      <article className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 md:py-16">
        <nav aria-label={copy.bread} className="mb-5">
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4" href={backPath}>
            <ArrowLeft size={18} aria-hidden="true" />{backLabel}
          </Link>
        </nav>
        <div className="relative aspect-video overflow-hidden rounded-3xl border border-border">
          <Image src={post.cover} alt="" fill sizes="(min-width: 896px) 848px, calc(100vw - 2rem)" className="object-cover" preload />
        </div>
        <div className="mx-auto mt-7 max-w-2xl">
          <div className="mb-6 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-muted-foreground">
            <time dateTime={dateTime}>{dateLabel}{kind === 'EVENT' && ` · ${post.time} (${copy.timezone})`}</time>
            {post.speaker && <span>{copy.speaker}: {post.speaker}</span>}
          </div>
          <p className="whitespace-pre-line break-words text-lg leading-relaxed">{post.description}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {kind === 'EVENT' && <a className="action blue" href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer"><MapPin size={18} aria-hidden="true" />{copy.direction}</a>}
            {video && <a className="action blue" href={video} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={18} aria-hidden="true" />{copy.video}</a>}
          </div>
        </div>
      </article>
    </>
  );
}
