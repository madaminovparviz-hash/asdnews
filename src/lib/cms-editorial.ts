import 'server-only';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from './db';
import { publication, publicationDraft, type DraftEntry, type Role } from './cms';

const gate = { id: z.cuid(), updatedAt: z.iso.datetime(), draftVersion: z.uuid().nullable() };
export const editorialAction = z.discriminatedUnion('op', [
  z.object({ op: z.literal('newDraft'), data: publicationDraft }),
  z.object({ op: z.literal('newPublication'), data: publication.omit({ published: true }) }),
  z.object({ op: z.literal('draft'), ...gate, data: publicationDraft }),
  z.object({ op: z.literal('publish'), ...gate, data: publication.omit({ published: true }) }),
  z.object({ op: z.literal('unpublish'), ...gate }),
  z.object({ op: z.literal('restore'), ...gate, revisionId: z.cuid() }),
  z.object({ op: z.literal('remove'), ...gate }),
]);

export class EditorialConflict extends Error {}
export class EditorialNotFound extends Error {}

const historyLimit = 20;
export function draftData(record: DraftEntry): DraftEntry {
  const { kind, day, time, category, titleRu, titleTj, bodyRu, bodyTj, cover, speaker, video } = record;
  return { kind, day, time, category, titleRu, titleTj, bodyRu, bodyTj, cover, speaker, video };
}

export async function editorialDetail(id: string) {
  const row = await db.publication.findUnique({ where: { id }, include: {
    draft: true,
    revisions: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: historyLimit, select: { id: true, createdAt: true, role: true } },
  } });
  if (!row) throw new EditorialNotFound();
  return {
    id,
    published: row.published,
    updatedAt: row.updatedAt.toISOString(),
    draftVersion: row.draft?.version ?? null,
    data: row.draft ? publicationDraft.parse(JSON.parse(row.draft.payload)) : draftData(row as DraftEntry),
    revisions: row.revisions,
  };
}

async function retainRevision(
  tx: Prisma.TransactionClient,
  publicationId: string,
  data: DraftEntry,
  role: Role,
) {
  await tx.publicationRevision.create({ data: { publicationId, payload: JSON.stringify(data), role } });
  const overflow = await tx.publicationRevision.findMany({
    where: { publicationId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: historyLimit, select: { id: true },
  });
  if (overflow.length) await tx.publicationRevision.deleteMany({ where: { id: { in: overflow.map((r) => r.id) } } });
}

export async function applyEditorial(action: z.infer<typeof editorialAction>, role: Role) {
  return db.$transaction(async (tx) => {
    if (action.op === 'newDraft' || action.op === 'newPublication') {
      const live = action.op === 'newPublication';
      const data = action.data;
      const row = await tx.publication.create({ data: { ...data, published: live } });
      const version = live ? null : randomUUID();
      if (version) await tx.publicationDraft.create({
        data: { publicationId: row.id, payload: JSON.stringify(data), version },
      });
      return { id: row.id, updatedAt: row.updatedAt.toISOString(), draftVersion: version, published: live };
    }
    const row = await tx.publication.findUnique({ where: { id: action.id }, include: { draft: true } });
    if (!row || row.updatedAt.toISOString() !== action.updatedAt || (row.draft?.version ?? null) !== action.draftVersion)
      throw new EditorialConflict();

    if (action.op === 'remove') {
      await tx.publication.delete({ where: { id: row.id } });
      return { id: row.id };
    }
    // A private working edit must not alter the published timestamp used in the sitemap.
    const updatedAt = new Date(Math.max(Date.now(), row.updatedAt.getTime() + 1));
    if (action.op === 'draft' || action.op === 'restore') {
      let data: DraftEntry;
      if (action.op === 'restore') {
        const revision = await tx.publicationRevision.findFirst({ where: { id: action.revisionId, publicationId: row.id } });
        if (!revision) throw new EditorialNotFound();
        data = publicationDraft.parse(JSON.parse(revision.payload));
      } else data = action.data;
      const version = randomUUID();
      const payload = JSON.stringify(data);
      await tx.publicationDraft.upsert({
        where: { publicationId: row.id },
        update: { payload, version },
        create: { publicationId: row.id, payload, version },
      });
      // The unpublished row's list projection and filtering should reflect the working draft.
      if (!row.published)
        await tx.publication.update({ where: { id: row.id }, data: { ...data, updatedAt } });
      return { id: row.id, updatedAt: (row.published ? row.updatedAt : updatedAt).toISOString(), draftVersion: version, published: row.published };
    }
    const previous = draftData(row as DraftEntry);
    if (row.published) await retainRevision(tx, row.id, previous, role);

    if (action.op === 'unpublish') {
      await tx.publication.update({ where: { id: row.id }, data: { published: false, updatedAt } });
      return { id: row.id, updatedAt: updatedAt.toISOString(), draftVersion: row.draft?.version ?? null, published: false };
    }
    await tx.publication.update({ where: { id: row.id }, data: { ...action.data, published: true, updatedAt } });
    await tx.publicationDraft.deleteMany({ where: { publicationId: row.id } });
    return { id: row.id, updatedAt: updatedAt.toISOString(), draftVersion: null, published: true };
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2025', 'P2034'].includes(error.code))
      throw new EditorialConflict();
    throw error;
  });
}
