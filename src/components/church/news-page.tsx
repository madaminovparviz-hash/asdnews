import { Megaphone } from 'lucide-react';
import { getDictionary, type Lang } from '@/lib/i18n/config';
import {
  addDays,
  CATEGORY_STYLES,
  dayKey,
  getDushanbeToday,
  getUpcomingEvents,
} from '@/lib/events';
import { buildEventsJsonLd } from '@/lib/seo';
import { FadeIn } from './fade-in';
import { JsonLd } from './json-ld';
import { NewsInteractive } from './news-interactive';
import { PageHeader } from './section-heading';
import { cn } from '@/lib/utils';

export function NewsPage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const today = getDushanbeToday();
  const todayIso = dayKey(today);
  const upcoming = getUpcomingEvents(6, t.schedule.weekly.items, lang, today);

  const announcements = t.news.announcements.items.map((a) => ({
    ...a,
    date: addDays(today, a.dateOffset),
  }));

  return (
    <>
      <JsonLd data={buildEventsJsonLd(lang, upcoming)} />
      <PageHeader title={t.news.title} subtitle={t.news.subtitle} />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        <NewsInteractive
          lang={lang}
          todayIso={todayIso}
          weeklyItems={t.schedule.weekly.items}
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
        <div className="mt-14">
          <FadeIn>
            <h2 className="flex items-center gap-2.5 font-display text-2xl font-bold text-foreground">
              <Megaphone className="h-6 w-6 text-gold" aria-hidden="true" />
              {t.news.announcementsTitle}
            </h2>
          </FadeIn>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {announcements.map((a, i) => (
              <FadeIn key={a.title} delay={i * 100}>
                <article className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                        CATEGORY_STYLES[a.tag as keyof typeof CATEGORY_STYLES].chip,
                      )}
                    >
                      {t.news.categories[a.tag as keyof typeof CATEGORY_STYLES]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {a.date.getDate()} {t.common.monthsGenitive[a.date.getMonth()]}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold leading-snug text-foreground">
                    {a.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
                </article>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
