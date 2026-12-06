import type { Metadata } from 'next';
import Link from 'next/link';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
});

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: '404 — Страница не найдена | Саҳифа ёфт нашуд',
  description: 'Запрашиваемая страница не найдена.',
};

export default function GlobalNotFound() {
  return (
    <html lang="ru">
      <body
        className={`${inter.variable} ${manrope.variable} flex min-h-screen items-center justify-center bg-background px-4 text-foreground antialiased`}
      >
        <main className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
          <span className="rounded-full border border-gold/40 bg-gold-soft px-4 py-1 text-xs font-bold uppercase tracking-[0.18em] text-gold-ink">
            404
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
            Страница не найдена
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            Саҳифа ёфт нашуд
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/ru"
              className="inline-flex min-h-[44px] items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[#274C69]"
            >
              На главную (RU)
            </Link>
            <Link
              href="/tj"
              className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted"
            >
              Ба саҳифаи асосӣ (TJ)
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
