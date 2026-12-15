import type { Translation } from '@/lib/i18n/config';
import { SITE_TIMEZONE } from '@/lib/site';
import { resolveWeeklyOn } from './schedule-resolution';
import type { WeeklySchedule } from './weekly-schedule';

export type EventCategory = 'worship' | 'community' | 'youth' | 'children' | 'mercy';
export type WeeklyScheduleItem = Translation['schedule']['weekly']['items'][number];

export interface LocalizedEvent {
  id: string;
  publicationId?: string;
  slotId?: string;
  duration?: number;
  date: Date;
  time: string;
  category: EventCategory;
  title: string;
  description: string;
}

export type DatedEvent = Omit<LocalizedEvent, 'date'> & { day: string };

export const CATEGORY_STYLES: Record<EventCategory, { dot: string; chip: string }> = {
  worship: {
    dot: 'bg-[#2F5A7C] dark:bg-[#9FC1DC]',
    chip: 'border-[#2F5A7C]/25 bg-[#2F5A7C]/10 text-[#2F5A7C] dark:border-[#9FC1DC]/30 dark:bg-[#9FC1DC]/10 dark:text-[#B7D2E7]',
  },
  community: {
    dot: 'bg-[#C29B40] dark:bg-[#D8B25B]',
    chip: 'border-[#C29B40]/30 bg-[#C29B40]/15 text-[#7A611F] dark:border-[#D8B25B]/35 dark:bg-[#D8B25B]/10 dark:text-[#E7CD96]',
  },
  youth: {
    dot: 'bg-[#4E8D6E] dark:bg-[#7DBB9C]',
    chip: 'border-[#4E8D6E]/25 bg-[#4E8D6E]/10 text-[#3A6B52] dark:border-[#7DBB9C]/30 dark:bg-[#7DBB9C]/10 dark:text-[#A3D0B8]',
  },
  children: {
    dot: 'bg-[#C87A3C] dark:bg-[#E0A26B]',
    chip: 'border-[#C87A3C]/25 bg-[#C87A3C]/10 text-[#96591F] dark:border-[#E0A26B]/30 dark:bg-[#E0A26B]/10 dark:text-[#EBBE93]',
  },
  mercy: {
    dot: 'bg-[#B05F5F] dark:bg-[#D39393]',
    chip: 'border-[#B05F5F]/25 bg-[#B05F5F]/10 text-[#8A4646] dark:border-[#D39393]/30 dark:bg-[#D39393]/10 dark:text-[#E3B4B4]',
  },
};

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

/** Calendar date for "today" in Asia/Dushanbe (UTC+5), independent of server/browser timezone. */
export function getDushanbeToday(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return new Date(get('year'), get('month') - 1, get('day'));
}

function eventsForDate(
  date: Date,
  weekly: WeeklySchedule,
  special: readonly DatedEvent[],
): LocalizedEvent[] {
  const iso = dayKey(date);
  const events: LocalizedEvent[] = resolveWeeklyOn(iso, (date.getDay() + 6) % 7, weekly).map(
    ({ id, title, description, time, category, duration, occurrenceDay }) => ({
      id: occurrenceDay + '-rec-' + id,
      slotId: id,
      date: new Date(date),
      title, description, time, category, duration,
    }),
  );

  for (const s of special) {
    if (s.day === dayKey(date)) events.push({ ...s, date: new Date(date) });
  }

  events.sort((a, b) => a.time.localeCompare(b.time));
  return events;
}

/** All events of a month, grouped by ISO day key. */
export function getEventsForMonth(
  year: number,
  month: number,
  weekly: WeeklySchedule,
  special: readonly DatedEvent[],
): Map<string, LocalizedEvent[]> {
  const map = new Map<string, LocalizedEvent[]>();
  const last = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= last; day++) {
    const date = new Date(year, month, day);
    const list = eventsForDate(date, weekly, special);
    if (list.length) map.set(dayKey(date), list);
  }
  return map;
}

/** Next `count` events starting from today in Dushanbe. */
export function getUpcomingEvents(
  count: number,
  weekly: WeeklySchedule,
  special: readonly DatedEvent[],
  from: Date,
  time: string,
): LocalizedEvent[] {
  const out: LocalizedEvent[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < 90 && out.length < count; i++) {
    const list = eventsForDate(cursor, weekly, special);
    for (const e of list) {
      if (i === 0 && e.time < time) continue;
      if (out.length >= count) break;
      out.push(e);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

export function formatEventDate(date: Date, monthsGenitive: readonly string[]): string {
  return `${date.getDate()} ${monthsGenitive[date.getMonth()]}`;
}

export function getNextWeeklySlot(
  id: string,
  weekly: WeeklySchedule,
  from: Date,
  time: string,
) {
  return getUpcomingEvents(1, {
    ...weekly,
    items: weekly.items.filter((slot) => slot.id === id),
  }, [], from, time)[0];
}

/** Show the first upcoming principal services, including a rescheduled Saturday slot. */
export function getPrincipalServices(weekly: WeeklySchedule, from: Date, time: string) {
  const worship = weekly.items.filter((slot) => slot.category === 'worship');
  const saturday = worship.filter((slot) => slot.weekday === 5);
  const principal = saturday.length ? saturday : worship;
  if (!principal.length) return [];
  const slots = getUpcomingEvents(50, { ...weekly, items: principal }, [], from, time);
  return slots.length ? slots.filter((slot) => dayKey(slot.date) === dayKey(slots[0].date)) : [];
}

export function timeRange(start: string, duration: number): string {
  const [hours, minutes] = start.split(':').map(Number);
  const end = (hours * 60 + minutes + duration) % (24 * 60);
  return `${start} – ${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
}
