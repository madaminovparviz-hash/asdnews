// Integration checks against an isolated local test instance only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = 'http://127.0.0.1:' + Number(process.env.TEST_PORT || 3000);
const { ADMIN_SECRET_KEY: pastor, EDITOR_SECRET_KEY: editor } = process.env;
assert(pastor && editor && pastor !== editor, 'Provide two separate test keys');
let cookie = '';
const admin = '/api/admin';
const schedule = '/api/admin/schedule';

async function call(body, status = 200, path = admin) {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', origin: base, cookie },
    body: body && JSON.stringify(body),
    redirect: 'error',
  });
  assert.equal(res.status, status, path + ' ' + (body?.op || 'GET'));
  assert.match(res.headers.get('cache-control') || '', /no-store/);
  cookie = res.headers.get('set-cookie')?.split(';')[0] ?? cookie;
  return res.json();
}
function version({ id, updatedAt, draftVersion }) {
  return { id, updatedAt, draftVersion };
}
async function pageHas(lang, title) {
  const res = await fetch(base + '/' + lang + '/news');
  assert.equal(res.status, 200);
  return (await res.text()).includes(title);
}
const marker = randomUUID();
const title = 'Публикация ' + marker;
const newTitle = 'Обновление ' + marker;
const early = 'Черновик ' + marker;
const prayerMessage = 'Личная просьба ' + marker;
const contactMessage = 'Личное сообщение ' + marker;
const data = {
  kind: 'NEWS',
  titleRu: title,
  titleTj: title,
  bodyRu: 'Описание ' + marker,
  bodyTj: 'Тавсиф ' + marker,
  day: '2025-01-01',
  time: '10:30',
  category: 'community',
  cover: 'about.jpg',
  speaker: '',
  video: '',
};
const prayer = '?section=prayer';
const contact = '?section=contact';

await call(undefined, 401);
await call(undefined, 401, schedule);
await call({ kind: 'prayer', message: prayerMessage, name: '' }, 201, '/api/submit');
await call({ kind: 'contact', message: contactMessage, name: 'Test', email: 'example@example.com' }, 201, '/api/submit');
await call({ op: 'login', password: editor });
assert.deepEqual((await call()).inbox, []);
await call(undefined, 403, admin + prayer);

const blank = { ...data, titleRu: early, titleTj: '', bodyTj: '', video: 'incomplete', day: '' };
const draft = await call({ op: 'newDraft', data: blank }, 201);
assert(draft.draftVersion);
const detailPath = admin + '?view=editorial&id=' + draft.id;
assert.equal((await call(undefined, 200, detailPath)).data.titleRu, early);
assert.equal(await pageHas('ru', early), false);
await call({ op: 'publish', ...version(draft), data: blank }, 400);

const first = await call({ op: 'publish', ...version(draft), data });
assert.equal(first.published, true);
assert.equal(first.draftVersion, null);
for (const lang of ['ru', 'tj']) assert.equal(await pageHas(lang, title), true);

const updatedFields = { ...data, titleRu: newTitle, titleTj: newTitle };
const staged = await call({ op: 'draft', ...version(first), data: updatedFields });
assert.equal(staged.updatedAt, first.updatedAt, 'Private draft must not bump public lastmod');
assert.equal(await pageHas('ru', title), true);
assert.equal(await pageHas('ru', newTitle), false);
assert.equal((await call(undefined, 200, detailPath)).data.titleRu, newTitle);
await call({ op: 'publish', ...version(first), data: updatedFields }, 409);
const next = await call({ op: 'publish', ...version(staged), data: updatedFields });
assert(next.updatedAt > first.updatedAt);
for (const lang of ['ru', 'tj']) {
  assert.equal(await pageHas(lang, title), false);
  assert.equal(await pageHas(lang, newTitle), true);
}

const [revision] = (await call(undefined, 200, detailPath)).revisions;
assert(revision);
const restored = await call({ op: 'restore', ...version(next), revisionId: revision.id });
assert.equal((await call(undefined, 200, detailPath)).data.titleRu, title);
assert.equal(await pageHas('ru', newTitle), true);
assert.equal(await pageHas('ru', title), false);
const hidden = await call({ op: 'unpublish', ...version(restored) });
assert.equal(await pageHas('ru', newTitle), false);
await call({ op: 'remove', ...version(hidden) });

const pageRows = [];
for (let i = 0; i < 10; i++) {
  pageRows.push(await call({ op: 'newDraft', data: { ...blank, titleRu: 'Page ' + marker + ' ' + i } }, 201));
}
const p1 = await call(undefined, 200, admin + '?section=NEWS&status=draft&q=' + marker + '&page=0');
const p2 = await call(undefined, 200, admin + '?section=NEWS&status=draft&q=' + marker + '&page=1');
assert.equal(p1.posts.length, 8);
assert.equal(p2.posts.length, 2);
assert(p1.posts.every((p) => !('bodyRu' in p) && !p2.posts.some((other) => p.id === other.id)));
for (const row of pageRows) await call({ op: 'remove', ...version(row) });

const editorCookie = cookie;
await call({ op: 'logout' });
cookie = editorCookie;
await call(undefined, 401);
await call({ op: 'login', password: pastor });
assert.equal((await call()).inbox.length, 0, 'Dashboard has counts, not a private inbox dump');
for (const [query, kind, message] of [[prayer, 'prayer', prayerMessage], [contact, 'contact', contactMessage]]) {
  const summary = await call(undefined, 200, admin + query);
  const item = summary.inbox[0];
  assert(item);
  assert.deepEqual(Object.keys(item).sort(), ['createdAt', 'id', 'kind', 'status']);
  const actual = await call(undefined, 200, admin + '?view=' + kind + '&id=' + item.id);
  assert.equal(actual.message, message);
  if (kind === 'prayer') await call({ op: 'prayer', id: item.id, status: 'IN_PRAYER' });
  await call({ op: 'erase', id: item.id, kind });
  await call(undefined, 404, admin + '?view=' + kind + '&id=' + item.id);
}

const before = await call(undefined, 200, schedule);
assert.equal(before.managed, false);
assert.equal(before.slots.length, 4);
await call({ op: 'initialize' }, 201, schedule);
await call({ op: 'initialize' }, 200, schedule);
const initialized = await call(undefined, 200, schedule);
assert.equal(initialized.managed, true);
assert.equal(initialized.slots.length, 4);
const slot = initialized.slots[0];
const now = new Date();
const dayMatch = (d) => (d.getUTCDay() + 6) % 7;
const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
date.setUTCDate(date.getUTCDate() + (slot.weekday - dayMatch(date) + 7) % 7);
const day = date.toISOString().slice(0, 10);
date.setUTCDate(date.getUTCDate() + 1);
const replacementDay = date.toISOString().slice(0, 10);
await call({ op: 'cancel', slotId: slot.id, day: replacementDay }, 400, schedule);
await call({ op: 'cancel', slotId: slot.id, day }, 200, schedule);
assert.equal((await call(undefined, 200, schedule)).exceptions[0].action, 'CANCEL');
await call({ op: 'reschedule', slotId: slot.id, day, replacementDay, replacementTime: '13:30' }, 200, schedule);
assert.equal((await call(undefined, 200, schedule)).exceptions[0].replacementTime, '13:30');
await call({ op: 'restore', slotId: slot.id, day }, 200, schedule);
assert.deepEqual((await call(undefined, 200, schedule)).exceptions, []);
await call({ op: 'logout' });
console.log('CMS checks passed: private drafts, bilingual publication, revisions, stale edits, pagination, private inbox, weekly schedule and exceptions.');
