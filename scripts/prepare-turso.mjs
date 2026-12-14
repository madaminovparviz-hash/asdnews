import { readFile } from 'node:fs/promises';
import { createClient } from '@libsql/client/web';

// Run only for a deployment explicitly configured with a remote libSQL store.
const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
if (url || authToken) {
  if (!url || !authToken || !/^((libsql)|(https)):\/\//.test(url))
    throw Error('Configure both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.');
  const client = createClient({ url, authToken });
  try {
    const sql = await readFile(new URL('../prisma/init-turso.sql', import.meta.url), 'utf8');
    await client.executeMultiple(sql);
    for (const [table, status] of [
      ['PrayerRequest', 'PENDING'],
      ['ContactMessage', 'NEW'],
    ]) {
      const { rows } = await client.execute('PRAGMA table_info(' + table + ')');
      if (!rows.some((col) => col.name === 'status')) {
        await client.execute(
          'ALTER TABLE ' + table + " ADD COLUMN status TEXT NOT NULL DEFAULT '" + status + "'",
        );
      }
    }
  } finally {
    client.close();
  }
}
