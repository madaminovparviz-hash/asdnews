import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Prisma generation and Next's prerendering must never access real application
// data. Empty values also shadow values from Next's local dotenv loading.
const env = {
  ...process.env,
  ASDNEWS_BUILD_ONLY: '1',
  DATABASE_URL: '',
  TURSO_DATABASE_URL: '',
  TURSO_AUTH_TOKEN: '',
  ADMIN_SECRET_KEY: '',
  EDITOR_SECRET_KEY: '',
};
for (const [bin, ...args] of [
  ['prisma/build/index.js', 'generate'],
  ['next/dist/bin/next', 'build', ...process.argv.slice(2)],
]) {
  const path = fileURLToPath(new URL('../node_modules/' + bin, import.meta.url));
  const run = spawnSync(process.execPath, [path, ...args], { env, stdio: 'inherit' });
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status ?? 1);
}
