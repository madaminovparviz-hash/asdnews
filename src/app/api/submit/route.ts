import { configured } from '@/lib/admin-session';
import { db } from '@/lib/db';
import { submission } from '@/lib/cms';
import { readBody, limited, reply } from '@/lib/requests';

export async function POST(req: Request) {
  if (!configured('pastor')) return reply(503);
  if (limited(req, 'form')) return reply(429);
  const result = submission.safeParse(await readBody(req).catch(() => null));
  if (!result.success) return reply(400);
  const data = result.data;
  try {
    if (data.kind === 'prayer') {
      await db.prayerRequest.create({
        data: { name: data.name || null, request: data.message, isPrivate: true },
      });
    } else {
      await db.contactMessage.create({
        data: { name: data.name, email: data.email, message: data.message },
      });
    }
    return reply(201);
  } catch {
    return reply(503);
  }
}
