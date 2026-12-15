import { detailPath, eventLink } from '@/lib/content-links';
import { readWeeklySchedule } from '@/lib/weekly-schedule';
import { publicContent } from '@/lib/publications';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Play,
  Quote,
  Radio,

} from 'lucide-react';
import { getDictionary, pathFor, type Lang } from '@/lib/i18n/config';
import { CATEGORY_STYLES, addDays, dayKey, formatEventDate, getPrincipalServices, getUpcomingEvents } from '@/lib/events';
import { MAP_DIRECTIONS_URL } from '@/lib/site';
import { FadeIn } from './fade-in';
import { HomeHero, type VisitMeeting } from './home-hero';
import { SectionHeading } from './section-heading';
import { cn } from '@/lib/utils';

export async function HomePage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const [{today,time,events,sermons}, weekly] = await Promise.all([
    publicContent(lang, ['EVENT', 'SERMON']),
    readWeeklySchedule(lang, t.schedule.weekly.items),
  ]);
  const upcoming = getUpcomingEvents(3, weekly, events, today, time);
  const services = getPrincipalServices(weekly, today, time);
  const first = services[0];
  const meeting: VisitMeeting | undefined = first && {
    dayLabel: t.common.days[(first.date.getDay() + 6) % 7] + ', ' + formatEventDate(first.date, t.common.monthsGenitive),
    slots: services,
    address: t.home.nextService.address,
    directionsUrl: MAP_DIRECTIONS_URL,
    isThisSaturday: first.date.getDay() === 6 && dayKey(first.date) <= dayKey(addDays(today, 6)),
  };
  const sermonImages = ['/images/sermon-1.jpg', '/images/sermon-2.jpg', '/images/sermon-3.jpg'];

  const cards=sermons.length ? sermons.map(p=>({
    id:p.id, href:detailPath(lang, 'SERMON', p.id), title:p.title,summary:p.description,speaker:p.speaker,
    dateLabel:p.day.split('-').reverse().join('.'),duration:'',imageAlt:'',cover:p.cover,video:p.video
  })):t.home.sermons.items.map((s,i)=>({...s,id:String(i),href:null,cover:sermonImages[i],dateLabel:'',video:''}));

  return (
    <>
      <HomeHero
        lang={lang}
        hero={t.home.hero}
        common={t.common}
        address={t.home.nextService.address}
        meeting={meeting}
      />

      {/* ---------- Upcoming events preview ---------- */}
      <section className="bg-secondary/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              align="left"
              eyebrow={t.home.events.eyebrow}
              title={t.home.events.title}
              subtitle={t.home.events.subtitle}
            />
            <Link
              href={pathFor(lang, 'news')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t.home.events.cta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {upcoming.map((ev, i) => (
              <FadeIn key={ev.id} delay={i * 100}>
                <Link href={eventLink(lang, ev)} className="flex h-full gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                    <span className="font-display text-xl font-extrabold leading-none">{ev.date.getDate()}</span>
                    <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wide opacity-90">
                      {t.common.months[ev.date.getMonth()].slice(0, 3)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span
                      className={cn(
                        'inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                        CATEGORY_STYLES[ev.category].chip,
                      )}
                    >
                      {t.news.categories[ev.category]}
                    </span>
                    <h3 className="mt-2 line-clamp-2 font-semibold leading-snug text-foreground">
                      {ev.title}
                    </h3>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatEventDate(ev.date, t.common.monthsGenitive)} · {ev.time}
                    </p>
                  </div>
                </Link>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Welcome ---------- */}
      <section className="welcome">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <FadeIn className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                <Image
                  src="/images/about.jpg"
                  alt={t.home.welcome.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-4 -left-4 hidden h-28 w-28 rounded-3xl border-2 border-gold/40 md:block"
              />
            </FadeIn>

            <FadeIn delay={120}>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-gold-ink">
                {t.meta.tagline}
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground md:text-[2.65rem] md:leading-[1.15]">
                {t.home.welcome.title}
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground md:text-lg">
                {t.home.welcome.p1}
              </p>
              <p className="mt-3 leading-relaxed text-muted-foreground md:text-lg">
                {t.home.welcome.p2}
              </p>
              <dl className="mt-8 grid grid-cols-3 gap-4">
                {t.home.welcome.stats.map((s) => (
                  <div
                    key={s.label}
                    className="border-l-2 border-gold/50 pl-3"
                  >
                    <dt className="sr-only">{s.label}</dt>
                    <dd className="font-display text-2xl font-extrabold text-primary md:text-3xl">
                      {s.value}
                    </dd>
                    <dd className="mt-1 text-xs leading-snug text-muted-foreground md:text-sm">
                      {s.label}
                    </dd>
                  </div>
                ))}
              </dl>
              <Link
                href={pathFor(lang, 'about')}
                className="mt-7 inline-flex items-center gap-1.5 rounded text-sm font-semibold text-primary transition-colors hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t.home.welcome.moreLink}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ---------- One Voice 2027 Banner ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-navy p-7 text-white shadow-2xl md:p-10">
            <div className="absolute inset-0 z-0">
              <Image
                src="/images/onevoice.jpg"
                alt={t.onevoice.heroTitle}
                fill
                sizes="(min-width: 1280px) 1200px, 100vw"
                className="object-cover object-center opacity-25 mix-blend-luminosity"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/95 to-navy/70" />
            </div>

            <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/15 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-gold">
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.onevoice.badge}
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">
                  {t.onevoice.heroTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
                  {t.onevoice.heroSubtitle}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link
                  href={pathFor(lang, 'onevoice')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gold px-6 text-sm font-bold text-[#22435F] shadow-lg transition-all hover:bg-gold-light hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  {t.onevoice.watchVideo}
                </Link>
              </div>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* ---------- Sermons ---------- */}
      <section id="sermons" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <SectionHeading
          eyebrow={t.meta.brandCity}
          title={sermons.length ? t.home.sermons.title : t.home.sermons.featured}
          subtitle={t.home.sermons.subtitle}
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {cards.map((sermon, i) => (
            <FadeIn key={sermon.id} delay={i * 120}>
              <article className="group h-full overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg">
                <div className="relative aspect-[3/2] overflow-hidden">
                  <Image
                    src={sermon.cover}
                    alt={sermon.imageAlt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {sermon.video&&<a className="absolute inset-0 grid place-items-center bg-black/20" href={sermon.video} target="_blank" rel="noopener noreferrer" aria-label={sermon.title}>
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-navy"><Play className="fill-current" /></span>
                  </a>}
                </div>
                <div className="p-5">
                  {sermon.dateLabel&&<p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {sermon.dateLabel}
                  </p>}
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-foreground">
                    {sermon.href ? <Link href={sermon.href} className="hover:underline underline-offset-4">{sermon.title}</Link> : sermon.title}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{sermon.summary}</p>
                  {sermon.speaker&&<p className="mt-4 flex items-center gap-2.5 border-t border-border/70 pt-4">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-soft text-xs font-bold text-gold-ink">
                      {sermon.speaker.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="text-xs font-medium text-foreground/80">{sermon.speaker}</span>
                  </p>}
                </div>
              </article>
            </FadeIn>
          ))}
        </div>
        <div className="mt-8 text-center">
          {!sermons.some((item) => item.video) && <p className="mb-4 text-sm text-muted-foreground">{t.home.sermons.noVideo}</p>}
          <Link
            href={pathFor(lang, 'schedule')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground shadow-sm transition-all hover:border-gold/50 hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.home.hero.checkSchedule}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ---------- Verse ---------- */}
      <section className="relative overflow-hidden bg-navy">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(620px 260px at 50% 0%, rgba(194,155,64,0.18), transparent 70%)',
          }}
        />
        <div className="relative mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 md:py-20">
          <FadeIn>
            <Quote className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
            <blockquote className="mt-5 font-display text-xl font-medium leading-relaxed text-[#F3E9D2] md:text-2xl">
              {t.home.verse.text}
            </blockquote>
            <cite className="mt-4 block text-xs font-bold uppercase tracking-[0.2em] not-italic text-gold">
              {t.home.verse.ref}
            </cite>
          </FadeIn>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <FadeIn>
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#2F5A7C] to-[#183B56] p-8 shadow-xl dark:from-[#274C69] dark:to-[#18314a] md:p-12">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold text-white md:text-3xl">
                  {t.home.ctaBand.title}
                </h2>
                <p className="mt-3 leading-relaxed text-white/85">{t.home.ctaBand.text}</p>
              </div>
              <Link
                href={pathFor(lang, 'contact')}
                className="inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-full bg-gold px-8 text-sm font-bold text-[#3A2E10] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {t.home.ctaBand.button}
              </Link>
            </div>
          </div>
        </FadeIn>
      </section>
    </>
  );
}
