import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const local = await mkdtemp(join(tmpdir(), 'asdnews-cms-'));
let app;
let exited;
try {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));

  // Do not inherit any project, hosting or production credentials.
  const env = {
    ...Object.fromEntries(['PATH', 'SystemRoot', 'WINDIR', 'TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE']
      .filter((key) => process.env[key]).map((key) => [key, process.env[key]])),
    DATABASE_URL: 'file:' + join(local, 'test.db'),
    TURSO_DATABASE_URL: '',
    TURSO_AUTH_TOKEN: '',
    ASDNEWS_BUILD_ONLY: '0',
    VERCEL: '',
    VERCEL_ENV: '',
    VERCEL_TARGET_ENV: '',
    TRUST_PROXY: '0',
    NEXT_TELEMETRY_DISABLED: '1',
    ADMIN_SECRET_KEY: randomBytes(32).toString('base64url'),
    EDITOR_SECRET_KEY: randomBytes(32).toString('base64url'),
    TEST_PORT: String(port),
  };
  const run = (args) => {
    const result = spawnSync(process.execPath, args, { env, cwd: repo, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error('Local check failed: ' + args.join(' '));
  };
  run(['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate']);
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env, cwd: repo, stdio: 'inherit',
  });
  exited = new Promise((resolve) => {
    app.once('exit', resolve);
    app.once('error', resolve);
  });
  let ready = false;
  for (let i = 0; i < 60 && app.exitCode == null; i++) {
    try {
      const response = await fetch('http://127.0.0.1:' + port + '/api/health', {
        signal: AbortSignal.timeout(1000),
      });
      if (response.ok && (await response.json()).status === 'healthy') {
        ready = true;
        break;
      }
    } catch {}
    await wait(500);
  }
  if (!ready) throw Error('Local test server did not become healthy.');
  run(['tests/cms.mjs']);
} finally {
  if (app && app.exitCode == null && app.signalCode == null) {
    app.kill();
    await exited;
  }
  await rm(local, { recursive: true, force: true });
}
