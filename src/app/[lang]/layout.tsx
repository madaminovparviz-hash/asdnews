import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { isValidLang, LANGS } from '@/lib/i18n/config';
import { SiteProvider } from '@/lib/i18n';
import { SiteShell } from '@/components/church/site-shell';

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
    <SiteProvider initialLang={lang}>
      <SiteShell>{children}</SiteShell>
    </SiteProvider>
  );
}
