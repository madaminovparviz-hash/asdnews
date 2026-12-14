import { configured, currentRole } from '@/lib/admin-session';
import { getDictionary } from '@/lib/i18n/config';
import { Panel } from './panel';

export default async function Admin({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = (await searchParams).lang === 'tj' ? 'tj' : 'ru';
  const t = getDictionary(lang);
  const role = await currentRole().catch(() => null);
  return (
    <Panel
      key={lang}
      lang={lang}
      role={role}
      enabled={configured('pastor') || configured('editor')}
      brand={t.meta.brand}
      theme={t.common.theme}
      categories={t.news.categories}
      weekly={t.schedule.weekly.items}
    />
  );
}
