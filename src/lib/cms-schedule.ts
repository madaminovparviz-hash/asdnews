import { z } from 'zod';
import { categories } from './cms';

const slotId = z.string().regex(/^(c[a-z0-9]{24,}|weekly-[0-3])$/);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const date = z.iso.date();
const title = z.string().trim().min(2).max(140);
const description = z.string().trim().min(3).max(500);
export const weeklySlotFields = z.object({
  weekday: z.number().int().min(0).max(6),
  time: clock,
  duration: z.number().int().min(10).max(720),
  category: z.enum(categories),
  titleRu: title,
  titleTj: title,
  descriptionRu: description,
  descriptionTj: description,
  enabled: z.boolean(),
}).strict();
export type SlotFields = z.infer<typeof weeklySlotFields>;
export type ScheduleSlot = SlotFields & { id: string; updatedAt: string };
export type ScheduleChange = {
  slotId: string;
  day: string;
  action: 'CANCEL' | 'RESCHEDULE';
  replacementDay: string | null;
  replacementTime: string | null;
};
export type ScheduleAdminData = { managed: boolean; slots: ScheduleSlot[]; exceptions: ScheduleChange[] };
export const scheduleAction = z.discriminatedUnion('op', [
  z.object({ op: z.literal('initialize') }),
  z.object({ op: z.literal('create'), data: weeklySlotFields }),
  z.object({ op: z.literal('update'), id: slotId, updatedAt: z.iso.datetime(), data: weeklySlotFields }),
  z.object({ op: z.literal('cancel'), slotId, day: date }),
  z.object({ op: z.literal('reschedule'), slotId, day: date, replacementDay: date, replacementTime: clock }),
  z.object({ op: z.literal('restore'), slotId, day: date }),
]);
