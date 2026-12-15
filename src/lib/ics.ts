import type { LocalizedEvent } from './events';
import type { Lang } from './i18n/config';

const p2 = (n: number) => String(n).padStart(2, '0');

function toIcsStamp(d: Date): string {
  return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}00`;
}

function toUtcStamp(d: Date): string {
  return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}Z`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n?|\n/g, '\\n');
}

/**
 * Build a downloadable .ics (iCalendar) file for an event in Asia/Dushanbe (UTC+5).
 * Does not mutate `event.date` and handles duration crossing midnight cleanly.
 */
export function buildEventIcs(
  event: LocalizedEvent,
  durationMinutes: number | undefined,
  location: string,
  url: string,
  lang: Lang = 'ru',
): string {
  const [hh, mm] = event.time.split(':').map(Number);
  const start = new Date(Date.UTC(
    event.date.getFullYear(),
    event.date.getMonth(),
    event.date.getDate(),
    hh || 0,
    mm || 0,
    0,
    0,
  ));
  const end = durationMinutes === undefined ? null : new Date(start.getTime() + durationMinutes * 60_000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Adventist Dushanbe//Site//${lang === 'tj' ? 'TG' : 'RU'}`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Dushanbe',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0500',
    'TZOFFSETTO:+0500',
    'TZNAME:+05',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${event.id}@asdtj.org`,
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART;TZID=Asia/Dushanbe:${toIcsStamp(start)}`,
    ...(end ? [`DTEND;TZID=Asia/Dushanbe:${toIcsStamp(end)}`] : []),
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

/** Trigger a client-side download of an .ics file. */
export function downloadIcs(filename: string, contents: string): void {
  const blob = new Blob([contents], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
