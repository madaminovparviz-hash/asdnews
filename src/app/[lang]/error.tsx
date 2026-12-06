'use client';

import { useParams } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { isValidLang, type Lang } from '@/lib/i18n/config';

const COPY: Record<
  Lang,
  { title: string; subtitle: string; retry: string }
> = {
  ru: {
    title: 'Произошла ошибка',
    subtitle: 'Не удалось загрузить этот раздел. Попробуйте обновить страницу.',
    retry: 'Попробовать снова',
  },
  tj: {
    title: 'Хатогӣ рух дод',
    subtitle: 'Ин бахшро бор кардан нашуд. Лутфан саҳифаро навсозӣ кунед.',
    retry: 'Дубора кӯшиш кардан',
  },
};

export default function LangError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const params = useParams<{ lang?: string }>();
  const lang: Lang =
    typeof params?.lang === 'string' && isValidLang(params.lang) ? params.lang : 'ru';
  const c = COPY[lang];

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        {c.title}
      </h1>
      <p className="mt-3 text-base text-muted-foreground">{c.subtitle}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[#274C69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        {c.retry}
      </button>
    </section>
  );
}
