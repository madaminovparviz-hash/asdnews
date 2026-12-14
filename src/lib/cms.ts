import { z } from 'zod';
export const covers = [
  'sermon-1.jpg',
  'sermon-2.jpg',
  'sermon-3.jpg',
  'about.jpg',
  'dawn.webp',
  'prayer.jpg',
  'hero.jpg',
] as const;
export const categories = ['worship', 'community', 'youth', 'children', 'mercy'] as const;
export const kinds = ['EVENT', 'NEWS', 'SERMON'] as const;
export const prayerStates = ['PENDING', 'IN_PRAYER', 'PRAYED', 'ARCHIVED'] as const;
export const contactStates = ['NEW', 'CONTACTED', 'CLOSED'] as const;
export type Role = 'pastor' | 'editor';
export type Kind = (typeof kinds)[number];
const title = z.string().trim().min(2).max(140);
const text = z.string().trim().min(3).max(3000);
export const publication = z
  .object({
    kind: z.enum(kinds),
    titleRu: title,
    titleTj: title,
    bodyRu: text,
    bodyTj: text,
    category: z.enum(categories),
    day: z.iso.date(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    cover: z.enum(covers),
    speaker: z.string().trim().max(130),
    video: z.union([
      z.literal(''),
      z
        .url({ protocol: /^https$/, hostname: /^((www|m)\.)?(youtube\.com|youtu\.be|rutube\.ru)$/ })
        .max(500),
    ]),
    published: z.boolean(),
  })
  .strict();
export type Entry = z.infer<typeof publication>;
export type Post = Entry & { id: string; updatedAt: string };
export const submission = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('prayer'), name: z.string().trim().max(100), message: text }).strict(),
  z
    .object({
      kind: z.literal('contact'),
      name: z.string().trim().min(1).max(100),
      email: z.email().max(254),
      message: text,
    })
    .strict(),
]);
export type InboxItem = {
  id: string;
  kind: 'prayer' | 'contact';
  name: string | null;
  message: string;
  email?: string;
  phone?: string | null;
  createdAt: string;
  status: string;
};
export type PanelData = { posts: Post[]; inbox: InboxItem[] };
