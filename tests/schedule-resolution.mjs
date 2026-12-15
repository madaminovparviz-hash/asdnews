import assert from 'node:assert/strict';
import { resolveWeeklyOn } from '../src/lib/schedule-resolution.ts';
import { buildEventIcs } from '../src/lib/ics.ts';

const slot = (id, time) => ({ id, time, weekday: 5, duration: 75, category: 'worship', title: id, description: id });
const weekly = {
  items: [slot('morning', '09:00'), slot('noon', '10:30')],
  managed: true,
  exceptions: [
    { slotId: 'morning', day: '2026-12-19', action: 'CANCEL' },
    { slotId: 'noon', day: '2026-12-19', action: 'RESCHEDULE', replacementDay: '2026-12-20', replacementTime: '12:45' },
    { slotId: 'disabled', day: '2026-12-19', action: 'RESCHEDULE', replacementDay: '2026-12-20', replacementTime: '06:45' },
  ],
};
assert.deepEqual(resolveWeeklyOn('2026-12-19', 5, weekly), []);
const moved = resolveWeeklyOn('2026-12-20', 6, weekly);
assert.equal(moved.length, 1);
assert.equal(moved[0].time, '12:45');
assert.equal(moved[0].occurrenceDay, '2026-12-19');
assert.equal(moved[0].duration, 75);
assert.deepEqual(resolveWeeklyOn('2026-12-26', 5, weekly).map((item) => item.time), ['09:00', '10:30']);
assert.equal(resolveWeeklyOn('2026-12-18', 4, weekly).length, 0);
const event = { ...moved[0], time: '23:45', date: new Date(2026, 11, 20) };
assert.match(buildEventIcs(event, 75, 'Test', 'https://www.asdtj.org'), /DTEND;TZID=Asia\/Dushanbe:20261221T010000/);
assert.doesNotMatch(buildEventIcs(event, undefined, 'Test', 'https://www.asdtj.org'), /DTEND/);
console.log('schedule resolution and iCalendar: 9 assertions passed');
