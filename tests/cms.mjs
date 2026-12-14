// Integration test against an isolated local test instance only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = 'http://127.0.0.1:' + Number(process.env.TEST_PORT || 3000);
const { ADMIN_SECRET_KEY: pastor, EDITOR_SECRET_KEY: editor } = process.env;
assert(pastor && editor && pastor !== editor, 'Provide two separate test keys');
let cookie = '';
async function call(body, status = 200, path = '/api/admin') {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', origin: base, cookie },
    body: body && JSON.stringify(body),
    redirect: 'error',
  });
  assert.equal(res.status, status);
  cookie = res.headers.get('set-cookie')?.split(';')[0] ?? cookie;
  return res.json();
}
const id = randomUUID();
const title = 'Test ' + id;
const data = {
  kind: 'NEWS',
  titleRu: title,
  titleTj: title,
  bodyRu: title,
  bodyTj: title,
  day: '2026-01-01',
  time: '10:30',
  category: 'community',
  cover: 'about.jpg',
  speaker: '',
  video: '',
  published: false,
};
await call(undefined, 401);
await call({ kind: 'prayer', message: title, name: '' }, 201, '/api/submit');
await call({ op: 'login', password: editor });
assert.deepEqual((await call()).inbox, []);
await call({ op: 'create', data }, 201);
let row = (await call()).posts.find((p) => p.titleRu === title);
assert(row);
async function visible(lang) {
  const html = await (await fetch(base + '/' + lang + '/news')).text();
  return html.includes(title);
}
assert.equal(await visible('ru'), false);
await call({ op: 'update', id: row.id, updatedAt: row.updatedAt, data: { ...data, published: true } });
await call({ op: 'remove', id: row.id, updatedAt: row.updatedAt }, 409);
for (const lang of ['ru', 'tj']) assert.equal(await visible(lang), true);
row = (await call()).posts.find((p) => p.titleRu === title);
await call({ op: 'remove', id: row.id, updatedAt: row.updatedAt });
const saved = cookie;
await call({ op: 'logout' });
cookie = saved;
await call(undefined, 401);
await call({ op: 'login', password: pastor });
const prayer = (await call()).inbox.find((m) => m.message === title);
assert(prayer);
await call({ op: 'prayer', id: prayer.id, status: 'IN_PRAYER' });
await call({ op: 'erase', id: prayer.id, kind: 'prayer' });
await call({ op: 'logout' });
console.log('CMS checks passed');
