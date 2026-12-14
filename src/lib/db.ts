import { PrismaClient } from '@prisma/client';
import { PrismaLibSQL } from '@prisma/adapter-libsql/web';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
const remote = Boolean(url && authToken);
export const storageConfigured = remote || (!process.env.VERCEL && !url && !authToken);
export const db =
  globalForPrisma.prisma ??
  (url && authToken
    ? new PrismaClient({ adapter: new PrismaLibSQL({ url, authToken }) })
    : new PrismaClient());
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
