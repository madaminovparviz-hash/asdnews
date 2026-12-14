import 'server-only';
import { cookies } from 'next/headers';
import { randomBytes, createHmac, createHash, timingSafeEqual } from 'node:crypto';
import type { Role } from './cms';
import { db, storageConfigured } from './db';

const cookie = 'asd-session';
const ttl = 8 * 60 * 60;
const roles: Role[] = ['pastor', 'editor'];
function secret(role: Role) {
  if (!storageConfigured) return null;
  const key = role === 'pastor' ? process.env.ADMIN_SECRET_KEY : process.env.EDITOR_SECRET_KEY;
  if (
    !key ||
    key.trim().length < 24 ||
    key.length > 256 ||
    (role === 'editor' && key === process.env.ADMIN_SECRET_KEY)
  )
    return null;
  return key;
}
export function configured(role: Role) {
  return !!secret(role);
}
const hash = (s: string) => createHash('sha256').update(s).digest();
function digest(role: Role, value: string) {
  const key = secret(role);
  return key
    ? createHmac('sha256', key)
        .update(role + ':' + value)
        .digest('hex')
    : null;
}

export async function login(password: string) {
  const role = roles.find((r) => {
    const key = secret(r);
    return key && timingSafeEqual(hash(key), hash(password));
  });
  if (!role) return false;
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + ttl * 1000);
  await db.$transaction([
    db.adminSession.deleteMany({ where: { expires: { lte: new Date() } } }),
    db.adminSession.create({ data: { digest: digest(role, token)!, expires } }),
  ]);
  (await cookies()).set(cookie, role + '.' + token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ttl,
  });
  return true;
}

async function readToken() {
  const raw = (await cookies()).get(cookie)?.value;
  if (!raw || !/^(editor|pastor)\.[a-f0-9]{64}$/.test(raw)) return null;
  const [name, token] = raw.split('.');
  const role = name as Role;
  const id = digest(role, token);
  return id ? { role, id } : null;
}
export async function currentRole() {
  const token = await readToken();
  if (!token) return null;
  const row = await db.adminSession.findUnique({ where: { digest: token.id } });
  return row && row.expires > new Date() ? token.role : null;
}
export async function logout() {
  const token = await readToken();
  if (token) await db.adminSession.deleteMany({ where: { digest: token.id } });
  (await cookies()).delete(cookie);
}
