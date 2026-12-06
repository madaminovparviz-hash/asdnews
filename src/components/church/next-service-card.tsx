'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Timer } from 'lucide-react';
import { pathFor, type Lang, type Translation } from '@/lib/i18n/config';
import { SITE_TIMEZONE } from '@/lib/site';

interface NextServiceCardProps {
  lang: Lang;
  nextService: Translation['home']['nextService'];
  countdown: Translation['common']['countdown'];
  monthsGenitive: readonly string[];
}

/** Current wall-clock parts in Asia/Dushanbe (UTC+5). */
function getDushanbeNowParts(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get('year'),
    month: get('month') - 1,
    day: get('day'),
    hour: get('hour') % 24,
    minute: get('minute'),
    second: get('second'),
  };
}

/** Next Saturday 09:00 Asia/Dushanbe time expressed as epoch ms + calendar date. */
function getNextSabbathDushanbe(now: Date) {
  const p = getDushanbeNowParts(now);
  // Treat Dushanbe wall-clock as UTC components to do clean calendar math without local TZ drift
  const dushanbeWallUtc = Date.UTC(p.year, p.month, p.day, p.hour, p.minute, p.second);
  const current = new Date(dushanbeWallUtc);
  const target = new Date(Date.UTC(p.year, p.month, p.day, 9, 0, 0));
  const delta = (6 - current.getUTCDay() + 7) % 7;
  target.setUTCDate(target.getUTCDate() + delta);
  if (target.getTime() <= dushanbeWallUtc) {
    target.setUTCDate(target.getUTCDate() + 7);
  }
  return {
    dateNum: target.getUTCDate(),
    monthIndex: target.getUTCMonth(),
    diffMs: Math.max(0, target.getTime() - dushanbeWallUtc),
  };
}

export function NextServiceCard({
  lang,
  nextService,
  countdown,
  monthsGenitive,
}: NextServiceCardProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setNow(new Date()));
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);

  const sabbath = useMemo(
    () => (now ? getNextSabbathDushanbe(now) : null),
    [now],
  );

  const dateLabel = sabbath
    ? `${sabbath.dateNum} ${monthsGenitive[sabbath.monthIndex]}`
    : nextService.weekday;

  const diff = sabbath?.diffMs ?? 0;
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);

  return (
    <div className="rounded-3xl border border-border/70 bg-card/85 p-6 shadow-[0_24px_70px_-30px_rgba(34,49,63,0.5)] backdrop-blur-md md:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-ink">
          {nextService.title}
        </p>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {nextService.weekday}
        </span>
      </div>

      <p className="mt-3 font-display text-2xl font-bold text-foreground">{dateLabel}</p>

      <ul className="mt-4 space-y-2.5">
        {nextService.items.map((item) => (
          <li
            key={item.label}
            className="flex items-center justify-between rounded-xl bg-muted/80 px-4 py-2.5"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              {item.label}
            </span>
            <span className="text-sm font-bold text-primary">{item.time}</span>
          </li>
        ))}
      </ul>

      {sabbath && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-gold/30 bg-gold-soft/60 px-4 py-3">
          <Timer className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
          <div className="flex items-baseline gap-1.5 text-gold-ink">
            <span className="font-display text-xl font-bold tabular-nums">{days}</span>
            <span className="text-xs font-semibold">{countdown.days}</span>
            <span className="font-display text-xl font-bold tabular-nums">{hours}</span>
            <span className="text-xs font-semibold">{countdown.hours}</span>
            <span className="font-display text-xl font-bold tabular-nums">{minutes}</span>
            <span className="text-xs font-semibold">{countdown.minutes}</span>
          </div>
          <span className="ml-auto text-[11px] uppercase tracking-wide text-gold-ink/80">
            {countdown.title}
          </span>
        </div>
      )}

      <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {nextService.address}
      </p>
      <p className="mt-2 text-sm font-medium text-foreground/80">{nextService.welcome}</p>
      <Link
        href={pathFor(lang, 'schedule')}
        className="mt-4 inline-flex items-center gap-1.5 rounded text-sm font-semibold text-primary transition-colors hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {nextService.link}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
