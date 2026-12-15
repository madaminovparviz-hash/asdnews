import { PrismaClient } from '@prisma/client';
import { PrismaLibSQL } from '@prisma/adapter-libsql/web';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
// The public Vercel Preview must not connect to a database, even if credentials
// were accidentally scoped to Preview. Remote access requires Production.
const building = process.env.ASDNEWS_BUILD_ONLY === '1';
const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_TARGET_ENV);
const production = process.env.VERCEL_ENV === 'production' &&
  (!process.env.VERCEL_TARGET_ENV || process.env.VERCEL_TARGET_ENV === 'production');
const url = !building && production ? process.env.TURSO_DATABASE_URL : undefined;
const authToken = !building && production ? process.env.TURSO_AUTH_TOKEN : undefined;
const local = !building && !onVercel && /^file:/.test(process.env.DATABASE_URL ?? '');
export const storageConfigured = Boolean((url && authToken) || local);
export const db =
  globalForPrisma.prisma ??
  (url && authToken
    ? new PrismaClient({ adapter: new PrismaLibSQL({ url, authToken }) })
    : new PrismaClient());
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
