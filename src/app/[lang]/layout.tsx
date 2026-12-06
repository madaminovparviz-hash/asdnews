import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Inter, Manrope } from 'next/font/google';
import { notFound } from 'next/navigation';
import '../globals.css';
import { isValidLang, LANGS } from '@/lib/i18n/config';
import { buildChurchJsonLd, buildWebSiteJsonLd } from '@/lib/seo';
import { SITE_URL } from '@/lib/site';
import { JsonLd } from '@/components/church/json-ld';
import { SiteShell } from '@/components/church/site-shell';
import { ThemeProvider } from '@/components/church/theme-provider';
import { Toaster } from '@/components/ui/sonner';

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
  metadataBase: new URL(SITE_URL),
  keywords: [
    'Адвентисты Седьмого Дня',
    'церковь Душанбе',
    'Таджикистан',
    'Калисои Адвентистҳои Рӯзи Ҳафтум',
    'Seventh-day Adventist',
    'субботнее богослужение',
  ],
  authors: [{ name: 'Церковь Адвентистов Седьмого Дня, Душанбе' }],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '32x32' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  themeColor: '#2f5a7c',
  width: 'device-width',
  initialScale: 1,
};

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export default async function LangLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLang(lang)) {
    notFound();
  }

  return (
    <html lang={lang === 'ru' ? 'ru' : 'tg'} suppressHydrationWarning>
      <body
        className={`${inter.variable} ${manrope.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider>
          <SiteShell lang={lang}>{children}</SiteShell>
        </ThemeProvider>
        <Toaster position="top-center" richColors />
        <JsonLd data={buildChurchJsonLd(lang)} />
        <JsonLd data={buildWebSiteJsonLd(lang)} />
      </body>
    </html>
  );
}
