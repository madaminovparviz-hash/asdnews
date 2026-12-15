import { readWeeklySchedule } from '@/lib/weekly-schedule';
import { publicContent } from '@/lib/publications';
import Link from 'next/link';
import { detailPath } from '@/lib/content-links';
import { Megaphone } from 'lucide-react';
import { getDictionary, type Lang } from '@/lib/i18n/config';
import { CATEGORY_STYLES, dayKey } from '@/lib/events';
import { FadeIn } from './fade-in';
import { NewsInteractive } from './news-interactive';
import { PageHeader } from './section-heading';
import { cn } from '@/lib/utils';

export async function NewsPage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const [{ today, time, events, news }, weekly] = await Promise.all([
    publicContent(lang, ['EVENT', 'NEWS']),
    readWeeklySchedule(lang, t.schedule.weekly.items),
  ]);
  const todayIso = dayKey(today);

  return (
    <>
      <PageHeader title={t.news.title} subtitle={t.news.subtitle} />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        <NewsInteractive
          lang={lang}
          todayIso={todayIso}
          special={events}
          time={time}
          weekly={weekly}
          news={t.news}
          common={{
            share: t.common.share,
            linkCopied: t.common.linkCopied,
            today: t.common.today,
            prevMonth: t.common.prevMonth,
            nextMonth: t.common.nextMonth,
            noEvents: t.common.noEvents,
            eventsOn: t.common.eventsOn,
            addToCalendar: t.common.addToCalendar,
            days: t.common.days,
            daysShort: t.common.daysShort,
            months: t.common.months,
            monthsGenitive: t.common.monthsGenitive,
          }}
        />

        {/* Announcements */}
        {news.length > 0 && (
          <div className="mt-14">
            <FadeIn>
              <h2 className="flex items-center gap-2.5 font-display text-2xl font-bold text-foreground">
                <Megaphone className="h-6 w-6 text-gold" aria-hidden="true" />
                {t.news.announcementsTitle}
              </h2>
            </FadeIn>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {news.map((a, i) => (
                <FadeIn key={a.id} delay={Math.min(i, 3) * 100}>
                  <article className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          CATEGORY_STYLES[a.category].chip,
                        )}
                      >
                        {t.news.categories[a.category]}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {a.day.split('-').reverse().join('.')}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold leading-snug text-foreground">
                      <Link href={detailPath(lang, 'NEWS', a.id)} className="hover:underline underline-offset-4">{a.title}</Link>
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      {a.description}
                    </p>
                  </article>
                </FadeIn>
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
