'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { isValidPage, LANGS, PAGES, pathFor, type Lang, type PageId } from '@/lib/i18n/config';
import { ThemeToggle } from './theme-toggle';
import { cn } from '@/lib/utils';

interface SiteHeaderProps {
  lang: Lang;
  brand: string;
  brandCity: string;
  nav: Record<PageId, string>;
  navLong: Record<PageId, string>;
  languageLabel: string;
  menuLabel: string;
  closeLabel: string;
  themeLabels: {
    toDark: string;
    toLight: string;
  };
}

function persistPreferredLang(nextLang: Lang) {
  try {
    window.localStorage.setItem('preferred-lang', nextLang);
  } catch {
    /* private mode */
  }
  document.cookie = `preferred-lang=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
}

function LanguageSwitcher({
  lang,
  page,
  label,
}: {
  lang: Lang;
  page: PageId;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center rounded-full border border-border bg-card p-0.5 shadow-sm"
    >
      {LANGS.map((l) => (
        <Link
          key={l}
          href={pathFor(l, page)}
          scroll={false}
          hrefLang={l === 'ru' ? 'ru' : 'tg'}
          onClick={() => persistPreferredLang(l)}
          aria-current={lang === l ? 'true' : undefined}
          aria-label={l === 'ru' ? 'Русский' : 'Тоҷикӣ'}
          className={cn(
            'inline-flex min-h-[32px] items-center rounded-full px-3 text-xs font-bold uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            lang === l
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}

export function SiteHeader({
  lang,
  brand,
  brandCity,
  nav,
  navLong,
  languageLabel,
  menuLabel,
  closeLabel,
  themeLabels,
}: SiteHeaderProps) {
  const params = useParams<{ page?: string }>();
  const page: PageId =
    typeof params?.page === 'string' && isValidPage(params.page) ? params.page : 'home';

  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b bg-background/85 backdrop-blur-md transition-all duration-300',
        scrolled ? 'border-border shadow-[0_10px_34px_-22px_rgba(34,49,63,0.45)]' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:h-20 lg:px-8">
        {/* Brand */}
        <Link
          href={pathFor(lang, 'home')}
          onClick={() => setOpen(false)}
          aria-label={`${brand} ${brandCity}`}
          className="flex items-center gap-3 rounded-xl transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow-sm ring-1 ring-border/40 md:h-11 md:w-11">
            <Image
              src="/images/logo-badge.png"
              alt={brand}
              width={44}
              height={44}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="line-clamp-2 max-w-[11rem] font-display text-[13px] font-bold tracking-tight text-foreground md:max-w-none md:text-[15px]">
              {brand}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold md:text-[11px]">
              {brandCity}
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label={brand} className="hidden items-center gap-1 xl:flex">
          {PAGES.map((id) => (
            <Link
              key={id}
              href={pathFor(lang, id)}
              aria-current={page === id ? 'page' : undefined}
              className={cn(
                'relative rounded-full px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                page === id
                  ? 'font-semibold text-primary'
                  : id === 'onevoice'
                    ? 'font-semibold text-gold-ink hover:bg-gold-soft'
                    : 'text-foreground/70 hover:bg-muted hover:text-foreground',
              )}
            >
              <span className="flex items-center gap-1.5">
                {id === 'onevoice' && (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" aria-hidden="true" />
                )}
                {nav[id]}
              </span>
              {page === id && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-1 h-[2.5px] rounded-full bg-gold"
                />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle labels={themeLabels} />
          <LanguageSwitcher lang={lang} page={page} label={languageLabel} />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? closeLabel : menuLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:hidden"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label={brand}
          className="border-t border-border bg-background/95 shadow-lg backdrop-blur-md xl:hidden"
        >
          <ul className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6">
            {PAGES.map((id) => (
              <li key={id}>
                <Link
                  href={pathFor(lang, id)}
                  onClick={() => setOpen(false)}
                  aria-current={page === id ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] items-center justify-between rounded-xl px-4 py-2.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    page === id
                      ? 'bg-primary/10 font-semibold text-primary'
                      : id === 'onevoice'
                        ? 'bg-gold-soft/50 font-semibold text-gold-ink'
                        : 'text-foreground/80 hover:bg-muted',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {id === 'onevoice' && (
                      <span className="h-2 w-2 animate-pulse rounded-full bg-gold" aria-hidden="true" />
                    )}
                    {navLong[id]}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn('h-2 w-2 rounded-full', page === id ? 'bg-gold' : 'bg-transparent')}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
