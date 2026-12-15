import { publicContent } from '@/lib/publications';
import { readWeeklySchedule } from '@/lib/weekly-schedule';
import { formatEventDate, getNextWeeklySlot, timeRange } from '@/lib/events';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Heart,
  Lightbulb,
  MapPin,
  Phone,
} from 'lucide-react';
import { getDictionary, pathFor, type Lang } from '@/lib/i18n/config';
import { CHURCH } from '@/lib/site';
import { MapEmbed } from './map-embed';
import { FadeIn } from './fade-in';
import { PageHeader, SectionHeading } from './section-heading';
import { AddToCalendarButton } from './add-to-calendar-button';
import { cn } from '@/lib/utils';

export async function SchedulePage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const [{ today, time }, weekly] = await Promise.all([
    publicContent(lang, []),
    readWeeklySchedule(lang, t.schedule.weekly.items),
  ]);
  const nextLabel = lang === 'ru' ? 'Ближайшая встреча' : 'Вохӯрии навбатӣ';
  const unavailable = lang === 'ru'
    ? 'Расписание уточняется. Свяжитесь с нами, если планируете визит.'
    : 'Ҷадвал дақиқ карда мешавад. Агар нияти омадан доред, бо мо тамос гиред.';

  return (
    <>
      <PageHeader title={t.schedule.title} subtitle={t.schedule.subtitle} />

      {/* ---------- Weekly schedule ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <SectionHeading title={t.schedule.weekly.title} />
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {weekly.items.length === 0 && <p className="text-sm text-muted-foreground">{unavailable}</p>}
          {weekly.items.map((item) => {
            const isSabbath = item.weekday === 5;
            const next = getNextWeeklySlot(item.id, weekly, today, time);
            return (
              <article
                key={item.id}
                className={cn(
                  'flex h-full gap-5 rounded-3xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md',
                  isSabbath ? 'border-gold/50' : 'border-border',
                )}
              >
                <span
                  className={cn(
                    'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl',
                    isSabbath ? 'bg-gold-soft text-gold-ink' : 'bg-primary/10 text-primary',
                  )}
                >
                  <Clock className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-foreground">{item.title}</h3>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-primary">
                      {timeRange(item.time, item.duration)}
                    </span>
                    {next && <AddToCalendarButton className="ml-auto" event={next} label={t.common.addToCalendar} lang={lang} />}
                  </div>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
                    {t.common.days[item.weekday]}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  {next && <p className="mt-2 text-sm font-medium text-muted-foreground">{nextLabel}: {formatEventDate(next.date, t.common.monthsGenitive)} · {next.time}</p>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ---------- First-visit tips ---------- */}
      <section className="bg-secondary/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <SectionHeading title={t.schedule.tips.title} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.schedule.tips.items.map((tip, i) => (
              <FadeIn key={tip.title} delay={i * 100}>
                <article className="h-full rounded-3xl border border-border bg-card p-6 shadow-sm">
                  <span className="font-display text-2xl font-extrabold text-gold">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 font-semibold text-foreground">{tip.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tip.text}</p>
                </article>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Location & map ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <FadeIn>
            <div className="flex h-full flex-col justify-center rounded-3xl border border-border bg-card p-8 shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-gold-ink">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold text-foreground">
                {t.schedule.location.title}
              </h2>
              <p className="mt-3 text-lg font-semibold text-primary">{t.schedule.location.address}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t.schedule.location.note}
              </p>
              <a
                href={CHURCH.phoneHref}
                className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-gold/50 hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                {CHURCH.phoneDisplay}
              </a>
              <Link
                href={pathFor(lang, 'contact')}
                className="mt-6 inline-flex w-fit items-center gap-1.5 rounded text-sm font-semibold text-primary transition-colors hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t.schedule.visitBand.button}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </FadeIn>
          <FadeIn delay={120}>
            <MapEmbed
              title={t.contact.mapTitle}
              linkLabel={t.common.directions}
              className="h-full [&>div]:h-full [&>iframe]:h-[360px] [&>iframe]:md:h-full"
            />
          </FadeIn>
        </div>
      </section>

      {/* ---------- Visit band ---------- */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
        <FadeIn>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-gold/30 bg-gold-soft/50 p-8 md:flex-row md:items-center md:p-10">
            <div className="flex items-start gap-4">
              <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold text-white sm:flex">
                <Heart className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="max-w-xl">
                <h2 className="font-display text-xl font-bold text-foreground md:text-2xl">
                  {t.schedule.visitBand.title}
                </h2>
                <p className="mt-2 leading-relaxed text-muted-foreground">{t.schedule.visitBand.text}</p>
              </div>
            </div>
            <Link
              href={pathFor(lang, 'contact')}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              {t.schedule.visitBand.button}
            </Link>
          </div>
        </FadeIn>
      </section>
    </>
  );
}
