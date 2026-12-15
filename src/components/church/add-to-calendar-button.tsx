'use client';

import { CalendarPlus } from 'lucide-react';
import type { Lang } from '@/lib/i18n/config';
import type { LocalizedEvent } from '@/lib/events';
import { eventLink } from '@/lib/content-links';
import { buildEventIcs, downloadIcs } from '@/lib/ics';
import { CHURCH } from '@/lib/site';
import { cn } from '@/lib/utils';

interface Props {
  event: LocalizedEvent;
  lang: Lang;
  label: string;
  className?: string;
}

/** Downloads an .ics file so visitors can save the gathering to any calendar app. */
export function AddToCalendarButton({ event, lang, label, className }: Props) {
  const onClick = () => {
    const ics = buildEventIcs(
      event,
      event.duration,
      CHURCH.addressFull,
      window.location.origin + eventLink(lang, event),
      lang,
    );
    const pad = (n: number) => String(n).padStart(2, '0');
    downloadIcs(
      `adventist-dushanbe-${event.date.getFullYear()}-${pad(event.date.getMonth() + 1)}-${pad(event.date.getDate())}-${event.time.replace(':', '')}.ics`,
      ics,
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${event.title}`}
      title={label}
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-gold-soft hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
