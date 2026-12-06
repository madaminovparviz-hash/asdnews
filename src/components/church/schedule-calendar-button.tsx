'use client';

import { CalendarPlus } from 'lucide-react';
import type { Lang } from '@/lib/i18n/config';
import {
  nextOccurrence,
  parseTimeRange,
  SCHEDULE_WEEKDAYS,
  type LocalizedEvent,
} from '@/lib/events';
import { buildEventIcs, downloadIcs } from '@/lib/ics';
import { CHURCH } from '@/lib/site';

interface ScheduleCalendarButtonProps {
  index: number;
  title: string;
  time: string;
  desc: string;
  label: string;
  lang: Lang;
}

export function ScheduleCalendarButton({
  index,
  title,
  time,
  desc,
  label,
  lang,
}: ScheduleCalendarButtonProps) {
  const onClick = () => {
    const { start, duration } = parseTimeRange(time);
    const synthetic: LocalizedEvent = {
      id: `schedule-${index}`,
      date: nextOccurrence(SCHEDULE_WEEKDAYS[index] ?? 5, start),
      time: start,
      category: 'worship',
      title,
      description: desc,
    };
    const ics = buildEventIcs(
      synthetic,
      duration,
      CHURCH.addressFull,
      window.location.origin,
      lang,
    );
    downloadIcs(
      `adventist-dushanbe-${title.toLowerCase().replace(/\s+/g, '-')}.ics`,
      ics,
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${title}`}
      title={label}
      className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-gold-soft hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
