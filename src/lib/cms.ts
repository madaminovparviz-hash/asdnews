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

/** Draft text may be incomplete; never pass this schema to the public write path. */
export const publicationDraft = publication.omit({ published: true }).extend({
  titleRu: z.string().trim().max(140),
  titleTj: z.string().trim().max(140),
  bodyRu: z.string().trim().max(3000),
  bodyTj: z.string().trim().max(3000),
  day: z.union([z.literal(''), z.iso.date()]),
  time: z.union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]),
  video: z.string().trim().max(500),
});
export type DraftEntry = z.infer<typeof publicationDraft>;
export type EditorialVersion = { updatedAt: string; draftVersion: string | null };
export type RevisionItem = {
  id: string;
  createdAt: string;
  role: Role;
};
export type EditorialDetail = EditorialVersion & {
  id: string;
  published: boolean;
  data: DraftEntry;
  revisions: RevisionItem[];
};
type PostSummary = Pick<Post, 'id' | 'kind' | 'titleRu' | 'titleTj' | 'published' | 'day' | 'time' | 'updatedAt'>;
export type EditorialSummary = PostSummary & { hasDraft: boolean; draftVersion: string | null };
export type InboxSummary = Pick<InboxItem, 'id' | 'kind' | 'status' | 'createdAt'>;
export type AdminSection = 'overview' | Kind | 'prayer' | 'contact' | 'weekly';
export type AdminList = {
  posts: EditorialSummary[];
  inbox: InboxSummary[];
  page: number;
  pageCount: number;
  totals: { publications: number; published: number; drafts: number; upcoming: number; prayer: number; contact: number };
};
