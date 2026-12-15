import type { WeeklySchedule, WeeklyScheduleItemLocalized } from './weekly-schedule';

type Occurrence = WeeklyScheduleItemLocalized & { occurrenceDay: string };

/** Match the template date before applying cancellation or a replacement date/time. */
export function resolveWeeklyOn(day: string, weekday: number, weekly: WeeklySchedule): Occurrence[] {
  const enabled = new Map(weekly.items.map((item) => [item.id, item]));
  const excluded = new Set(weekly.exceptions.filter((entry) => entry.day === day).map((entry) => entry.slotId));
  const regular = weekly.items.flatMap((slot) => slot.weekday === weekday && !excluded.has(slot.id)
    ? [{ ...slot, occurrenceDay: day }]
    : []);
  const moved = weekly.exceptions.flatMap((entry) => {
    if (entry.action !== 'RESCHEDULE' || entry.replacementDay !== day || !entry.replacementTime) return [];
    const original = enabled.get(entry.slotId);
    return original ? [{ ...original, time: entry.replacementTime, occurrenceDay: entry.day }] : [];
  });
  return [...regular, ...moved].sort((a, b) =>
    a.time.localeCompare(b.time) || a.occurrenceDay.localeCompare(b.occurrenceDay) || a.id.localeCompare(b.id));
}
