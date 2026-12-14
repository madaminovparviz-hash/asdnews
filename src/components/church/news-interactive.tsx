'use client';

import { useEffect,useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Share2,
} from 'lucide-react';
import { toast } from 'sonner';
import { pathFor, type Lang, type Translation } from '@/lib/i18n/config';
import {
  CATEGORY_STYLES,
  dayKey,
  formatEventDate,
  getEventsForMonth,
  getUpcomingEvents,
  type DatedEvent,
  type LocalizedEvent,
  type WeeklyScheduleItem,
} from '@/lib/events';
import { AddToCalendarButton } from './add-to-calendar-button';
import { cn } from '@/lib/utils';

interface NewsInteractiveProps {
  lang: Lang;
  todayIso: string;
  special: DatedEvent[];
  time:string;
  weeklyItems: readonly WeeklyScheduleItem[];
  news: Translation['news'];
  common: Pick<
    Translation['common'],
    | 'share'
    | 'linkCopied'
    | 'today'
    | 'prevMonth'
    | 'nextMonth'
    | 'noEvents'
    | 'eventsOn'
    | 'addToCalendar'
    | 'days'
    | 'daysShort'
    | 'months'
    | 'monthsGenitive'
  >;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function EventShareButton({
  event,
  lang,
  shareLabel,
  linkCopiedLabel,
  monthsGenitive,
}: {
  event: LocalizedEvent;
  lang: Lang;
  shareLabel: string;
  linkCopiedLabel: string;
  monthsGenitive: readonly string[];
}) {
  const share = async () => {
    const text = `${event.title} — ${formatEventDate(event.date, monthsGenitive)} ${event.time}`;
    const url=window.location.origin+pathFor(lang,'news')+'#'+dayKey(event.date);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: event.title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast.success(linkCopiedLabel);
    } catch {
      /* user dismissed the share sheet */
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      aria-label={`${shareLabel}: ${event.title}`}
      title={shareLabel}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-gold-soft hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

function EventRow({
  event,
  lang,
  news,
  common,
  compact,
}: {
  event: LocalizedEvent;
  lang: Lang;
  news: Translation['news'];
  common: NewsInteractiveProps['common'];
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-2xl border border-border bg-card p-4 transition-shadow hover:shadow-sm',
        compact && 'p-3.5',
      )}
    >
      <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
        {event.time}
      </span>
      <div className="min-w-0 flex-1">
        <h4 className={cn('font-semibold leading-snug text-foreground', compact ? 'text-sm' : 'text-[15px]')}>
          {event.title}
        </h4>
        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
          {event.description}
        </p>
        <span
          className={cn(
            'mt-2 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
            CATEGORY_STYLES[event.category].chip,
          )}
        >
          {news.categories[event.category]}
        </span>
      </div>
      <div className="flex shrink-0 flex-col gap-1">
        <EventShareButton
          event={event}
          lang={lang}
          shareLabel={common.share}
          linkCopiedLabel={common.linkCopied}
          monthsGenitive={common.monthsGenitive}
        />
        <AddToCalendarButton event={event} lang={lang} label={common.addToCalendar} />
      </div>
    </div>
  );
}

export function NewsInteractive({
  lang,
  todayIso,
  special, time,
  weeklyItems,
  news,
  common,
}: NewsInteractiveProps) {
  const todayDate = useMemo(() => parseIsoDate(todayIso), [todayIso]);
  const [view, setView] = useState(() => ({
    y: todayDate.getFullYear(),
    m: todayDate.getMonth(),
  }));
  const [selected, setSelected] = useState<string>(todayIso);

  useEffect(()=>{
    function selectLinkedDay(){
      const key=window.location.hash.slice(1);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(key))return;
      const date=parseIsoDate(key);
      if(dayKey(date)!==key)return;
      setView({y:date.getFullYear(),m:date.getMonth()});
      setSelected(key);
    }
    const raf=requestAnimationFrame(selectLinkedDay);
    window.addEventListener('hashchange',selectLinkedDay);
    return ()=>{cancelAnimationFrame(raf);window.removeEventListener('hashchange',selectLinkedDay)};
  },[]);
  const monthEvents = useMemo(
    () => getEventsForMonth(view.y, view.m, weeklyItems, special),
    [view.y, view.m, weeklyItems, special],
  );

  const upcoming = useMemo(
    () => getUpcomingEvents(12, weeklyItems, special, todayDate,time),
    [weeklyItems, special, todayDate,time],
  );

  const firstWeekday = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const isCurrentMonth =
    view.y === todayDate.getFullYear() && view.m === todayDate.getMonth();

  const move = (delta: number) => {
    const d=new Date(view.y,view.m+delta,1);
    setView({y:d.getFullYear(),m:d.getMonth()});
    setSelected(dayKey(d));
  };

  const jumpToToday = () => {
    setView({ y: todayDate.getFullYear(), m: todayDate.getMonth() });
    setSelected(todayIso);
  };

  const selectedDate = useMemo(() => parseIsoDate(selected), [selected]);
  const selectedEvents = monthEvents.get(selected) ?? [];

  const monthLabel = `${common.months[view.m]} ${view.y}`;
  const selectedLabel = `${common.days[(selectedDate.getDay() + 6) % 7]}, ${selectedDate.getDate()} ${common.monthsGenitive[selectedDate.getMonth()]}`;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      {/* Interactive Calendar */}
      <div className="rounded-3xl border border-border bg-card p-3 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
            <CalendarDays className="h-5 w-5 text-gold" aria-hidden="true" />
            {news.calendarTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={jumpToToday}
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-gold-soft hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {common.today}
              </button>
            )}
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label={common.prevMonth}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[7.5rem] text-center text-sm font-semibold text-foreground" aria-live="polite">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label={common.nextMonth}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">{news.calendarHint}</p>

        <div role="grid" aria-label={monthLabel} className="mt-4">
          <div className="grid grid-cols-7 gap-1" role="row">
            {common.daysShort.map((d) => (
              <div
                key={d}
                role="columnheader"
                className="py-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground"
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} aria-hidden="true" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const key = dayKey(new Date(view.y, view.m, day));
              const events = monthEvents.get(key);
              const isSelected = key === selected;
              const isToday = key === todayIso;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(key)}
                  aria-label={`${day} ${common.months[view.m]}${events ? ` — ${events.length}` : ''}`}
                  aria-pressed={isSelected}
                  className={cn(
                    'relative flex aspect-square items-center justify-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : isToday
                        ? 'border-2 border-gold bg-gold-soft/40 text-gold-ink'
                        : 'text-foreground/80 hover:bg-muted',
                  )}
                >
                  {day}
                  {events && (
                    <span className="absolute bottom-1 flex gap-0.5">
                      {events.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          aria-hidden="true"
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isSelected ? 'bg-white/80' : CATEGORY_STYLES[ev.category].dot,
                          )}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 border-t border-border/70 pt-4">
          <h3 className="text-sm font-bold text-foreground" aria-live="polite">
            {common.eventsOn}: {selectedLabel}
          </h3>
          {selectedEvents.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {common.noEvents}
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {selectedEvents.map((ev) => (
                <li key={ev.id}>
                  <EventRow event={ev} lang={lang} news={news} common={common} compact />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Upcoming List */}
      <div className="rounded-3xl border border-border bg-card p-3 shadow-sm sm:p-6">
        <h2 className="font-display text-lg font-bold text-foreground">{news.upcomingTitle}</h2>
        <ul className="scrollbar-thin mt-4 max-h-[26rem] space-y-3 overflow-y-auto sm:pr-1">
          {upcoming.map((ev) => (
            <li key={ev.id}>
              <div className="flex gap-2 sm:gap-3.5 rounded-2xl border border-transparent py-2 sm:p-2 transition-colors hover:border-border hover:bg-muted/50">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <span className="font-display text-lg font-extrabold leading-none">{ev.date.getDate()}</span>
                  <span className="mt-0.5 text-[10px] font-medium uppercase opacity-90">
                    {common.monthsGenitive[ev.date.getMonth()].slice(0, 3)}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-foreground">{ev.title}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatEventDate(ev.date, common.monthsGenitive)} · {ev.time}
                  </p>
                  <span
                    className={cn(
                      'mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      CATEGORY_STYLES[ev.category].chip,
                    )}
                  >
                    {news.categories[ev.category]}
                  </span>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <EventShareButton
                    event={ev}
                    lang={lang}
                    shareLabel={common.share}
                    linkCopiedLabel={common.linkCopied}
                    monthsGenitive={common.monthsGenitive}
                  />
                  <AddToCalendarButton event={ev} lang={lang} label={common.addToCalendar} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
