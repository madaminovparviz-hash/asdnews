import type { ReactNode } from 'react';
import { getDictionary, type Lang } from '@/lib/i18n/config';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { ScrollToTop } from './scroll-to-top';
import { RouteFocusManager } from './route-focus';

export function SiteShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = getDictionary(lang);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <RouteFocusManager />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        {t.common.skipToContent}
      </a>
      <SiteHeader
        lang={lang}
        brand={t.meta.brand}
        brandCity={t.meta.brandCity}
        nav={t.nav}
        navLong={t.navLong}
        common={{
          languageLabel: t.common.languageLabel,
          menu: t.common.menu,
          close: t.common.close,
          theme: t.common.theme,
          more: t.common.more,
          prayerLink: t.common.prayerLink,
        }}
      />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter lang={lang} />
      <ScrollToTop label={t.common.backToTop} />
    </div>
  );
}
