'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { isValidLang, pathFor, type Lang } from '@/lib/i18n/config';

const COPY: Record<
  Lang,
  { title: string; subtitle: string; backHome: string }
> = {
  ru: {
    title: 'Страница не найдена',
    subtitle: 'Возможно, адрес введён с опечаткой или страница была перемещена.',
    backHome: 'Вернуться на главную',
  },
  tj: {
    title: 'Саҳифа ёфт нашуд',
    subtitle: 'Эҳтимол суроға нодуруст ворид шудааст ё саҳифа кӯчонида шудааст.',
    backHome: 'Бозгашт ба саҳифаи асосӣ',
  },
};

export default function LangNotFound() {
  const params = useParams<{ lang?: string }>();
  const lang: Lang =
    typeof params?.lang === 'string' && isValidLang(params.lang) ? params.lang : 'ru';
  const c = COPY[lang];

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="rounded-full border border-gold/40 bg-gold-soft px-4 py-1 text-xs font-bold uppercase tracking-[0.18em] text-gold-ink">
        404
      </span>
      <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {c.title}
      </h1>
      <p className="mt-3 text-base text-muted-foreground">{c.subtitle}</p>
      <Link
        href={pathFor(lang, 'home')}
        className="mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[#274C69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {c.backHome}
      </Link>
    </section>
  );
}
