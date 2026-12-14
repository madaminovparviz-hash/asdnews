'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Check, ChevronDown, Globe2, Heart, Menu, X } from 'lucide-react';
import {
  isValidPage,
  LANGS,
  PAGES,
  pathFor,
  type Lang,
  type PageId,
  type Translation,
} from '@/lib/i18n/config';
import { ThemeToggle } from './theme-toggle';

const primary: PageId[] = ['home', 'about', 'schedule', 'news', 'contact'];
const extra: PageId[] = ['onevoice', 'faq', 'dreams'];

export function SiteHeader({
  lang,
  brand,
  brandCity,
  nav,
  navLong,
  common,
}: {
  lang: Lang;
  brand: string;
  brandCity: string;
  nav: Translation['nav'];
  navLong: Translation['navLong'];
  common: Pick<
    Translation['common'],
    'languageLabel' | 'menu' | 'close' | 'theme' | 'more' | 'prayerLink'
  >;
}) {
  const router = useRouter();
  const { page: slug } = useParams<{ page?: string }>();
  const page = slug && isValidPage(slug) ? slug : 'home';
  const [panel, setPanel] = useState<'more' | 'languages' | 'menu' | null>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!panel) return;
    const close = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setPanel(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        header.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
        setPanel(null);
      }
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, [panel]);
  function item(id: PageId, long = false) {
    return (
      <Link
        key={id}
        href={pathFor(lang, id)}
        aria-current={page === id ? 'page' : undefined}
        onClick={() => setPanel(null)}
      >
        {long ? navLong[id] : nav[id]}
      </Link>
    );
  }
  return (
    <header ref={header} className="mast">
      <div className="wrap mast-inner">
        <Link className="wordmark" href={pathFor(lang, 'home')} onClick={() => setPanel(null)}>
          <Image src="/images/logo-badge.png" width={52} height={52} alt="" priority />
          <span>
            {brand}
            <small>{brandCity}</small>
          </span>
        </Link>
        <nav className="main-links" aria-label={brand}>
          {primary.map((id) => item(id))}
          <div className="relative">
            <button
              aria-expanded={panel === 'more'}
              className={extra.includes(page) ? 'current' : ''}
              onClick={() => setPanel(panel === 'more' ? null : 'more')}
            >
              {common.more}
              <ChevronDown size={14} />
            </button>
            {panel === 'more' && <div className="mast-pop">{extra.map((id) => item(id, true))}</div>}
          </div>
        </nav>
        <div className="mast-tools">
          <div className="relative">
            <button
              aria-label={common.languageLabel}
              aria-expanded={panel === 'languages'}
              className="language"
              onClick={() => setPanel(panel === 'languages' ? null : 'languages')}
            >
              <Globe2 size={18} />
              {lang}
              <ChevronDown size={13} />
            </button>
            {panel === 'languages' && (
              <div className="mast-pop">
                {LANGS.map((l) => (
                  <Link
                    key={l}
                    href={pathFor(l, page)}
                    scroll={false}
                    hrefLang={l === 'ru' ? 'ru' : 'tg'}
                    onClick={(e) => {
                      e.preventDefault();
                      router.push(pathFor(l, page) + window.location.search + window.location.hash, {
                        scroll: false,
                      });
                      document.cookie =
                        'preferred-lang=' + l + '; path=/; max-age=31536000; SameSite=Lax';
                      setPanel(null);
                    }}
                  >
                    {l === 'ru' ? 'Русский' : 'Тоҷикӣ'}
                    {lang === l && <Check size={15} />}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <ThemeToggle labels={common.theme} />
          <Link className="prayer-action" href={pathFor(lang, 'prayer')} onClick={() => setPanel(null)}>
            <Heart size={17} />
            {common.prayerLink}
          </Link>
          <button
            className="menu-trigger"
            aria-label={panel === 'menu' ? common.close : common.menu}
            aria-expanded={panel === 'menu'}
            onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
          >
            {panel === 'menu' ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {panel === 'menu' && (
        <nav className="mobile-links" aria-label={brand}>
          {PAGES.map((id) => item(id, true))}
        </nav>
      )}
    </header>
  );
}
