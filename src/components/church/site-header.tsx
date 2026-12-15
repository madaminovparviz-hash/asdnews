'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Check, ChevronDown, Globe2, Heart, Menu, X } from 'lucide-react';
import {
  isValidPage,
  LANGS,
  pathFor,
  type Lang,
  type PageId,
  type Translation,
} from '@/lib/i18n/config';
import { contentKind, detailPath, PUBLICATION_ID } from '@/lib/content-links';
import { ThemeToggle } from './theme-toggle';

const primary: PageId[] = ['schedule', 'faq', 'news', 'contact'];
const extra: PageId[] = ['about', 'onevoice', 'dreams'];
const mobile: PageId[] = ['home', 'schedule', 'faq', 'news', 'prayer', 'contact', ...extra];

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
  const { page: slug, id } = useParams<{ page?: string; id?: string }>();
  const page = slug && isValidPage(slug) ? slug : 'home';
  const kind = slug && contentKind(slug);
  const targetFor = (l: Lang) => kind && id && PUBLICATION_ID.test(id) ? detailPath(l, kind, id) : pathFor(l, page);
  const [panel, setPanel] = useState<'more' | 'languages' | 'menu' | null>(null);
  const header = useRef<HTMLElement>(null);
  const disclosureId = useId();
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
              type="button"
              aria-controls={panel === 'more' ? disclosureId + '-more' : undefined}
              aria-expanded={panel === 'more'}
              className={extra.includes(page) ? 'current' : ''}
              onClick={() => setPanel(panel === 'more' ? null : 'more')}
            >
              {common.more}
              <ChevronDown size={14} />
            </button>
            {panel === 'more' && <div id={disclosureId + '-more'} className="mast-pop">{extra.map((id) => item(id, true))}</div>}
          </div>
        </nav>
        <div className="mast-tools">
          <div className="relative">
            <button
              type="button"
              aria-label={common.languageLabel}
              aria-controls={panel === 'languages' ? disclosureId + '-languages' : undefined}
              aria-expanded={panel === 'languages'}
              className="language"
              onClick={() => setPanel(panel === 'languages' ? null : 'languages')}
            >
              <Globe2 size={18} />
              {lang}
              <ChevronDown size={13} />
            </button>
            {panel === 'languages' && (
              <div id={disclosureId + '-languages'} className="mast-pop">
                {LANGS.map((l) => (
                  <Link
                    key={l}
                    href={targetFor(l)}
                    scroll={false}
                    hrefLang={l === 'ru' ? 'ru' : 'tg'}
                    lang={l === 'ru' ? 'ru' : 'tg'}
                    aria-current={lang === l ? 'true' : undefined}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      router.push(targetFor(l) + window.location.search + window.location.hash, {
                        scroll: false,
                      });
                      document.cookie =
                        'preferred-lang=' + l + '; path=/; max-age=31536000; SameSite=Lax';
                      setPanel(null);
                    }}
                  >
                    {l === 'ru' ? 'Русский' : 'Тоҷикӣ'}
                    {lang === l && <Check size={15} aria-hidden="true" />}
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
            type="button"
            className="menu-trigger"
            aria-controls={panel === 'menu' ? disclosureId + '-menu' : undefined}
            aria-label={panel === 'menu' ? common.close : common.menu}
            aria-expanded={panel === 'menu'}
            onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
          >
            {panel === 'menu' ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {panel === 'menu' && (
        <nav id={disclosureId + '-menu'} className="mobile-links" aria-label={brand}>
          {mobile.map((id) => item(id, true))}
        </nav>
      )}
    </header>
  );
}
