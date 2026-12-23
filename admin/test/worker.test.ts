import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { getPlatformProxy } from 'wrangler';
import type { Content, Service } from '../../content/schema.ts';
import { accessUser, localUser } from '../worker/auth.ts';
import type { Env } from '../worker/env.ts';
import app from '../worker/index.ts';
import { imageType, MAX_BYTES } from '../worker/media.ts';

const HERE = 'http://localhost:8788';
const WEBP = new Uint8Array([...'RIFF0000WEBPVP8 '].map((ch) => ch.charCodeAt(0)));
let env: Env, dispose: () => Promise<void>;
let hookCalls = 0, hookStatus = 200, siteVersion = '{"version":1}';

const site = http.createServer((req, res) => {
  if (req.url === '/hook') { hookCalls += 1; res.writeHead(hookStatus).end(); return; }
  if (req.url?.startsWith('/content-version.json')) { res.end(siteVersion); return; }
  if (req.url === '/gifts/cap.webp') { res.writeHead(200, { 'content-type': 'image/webp' }).end(WEBP); return; }
  if (req.url === '/gifts/page.webp') { res.writeHead(200, { 'content-type': 'text/html' }).end('<h1>'); return; }
  res.writeHead(404).end();
}).listen(0);

before(async () => {
  const p = await getPlatformProxy({ persist: false });
  const db = (p.env as unknown as Env).DB;
  const sql = fs.readFileSync('migrations/0001_init.sql', 'utf8').replace(/--.*$/gm, '').replace(/\s+/g, ' ');
  for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run();
  const origin = `http://localhost:${(site.address() as AddressInfo).port}`;
  env = { ...(p.env as unknown as Env), DEV_USER: 'me@localhost', ACCESS_TEAM: '', ACCESS_AUD: '', SITE_URL: origin, DEPLOY_HOOK_URL: `${origin}/hook`, CONTENT_TOKEN: 'build-key' };
  dispose = p.dispose;
});
after(async () => { site.close(); await dispose(); });
beforeEach(async () => {
  await env.DB.batch([env.DB.prepare('DELETE FROM entries'), env.DB.prepare('DELETE FROM versions'), env.DB.prepare("DELETE FROM sqlite_sequence")]);
  hookCalls = 0; hookStatus = 200; siteVersion = '{"version":1}';
});

type Json = Record<string, any>;
async function call(method: string, path: string, data?: unknown, over: { headers?: Record<string, string>; env?: Partial<Env> } = {}) {
  const raw = data instanceof Uint8Array;
  const res = await app.request(`${HERE}${path}`, {
    method, headers: { origin: HERE, ...(data !== undefined && !raw && { 'content-type': 'application/json' }), ...over.headers },
    body: raw ? (data as unknown as BodyInit) : data === undefined ? undefined : JSON.stringify(data),
  }, { ...env, ...over.env });
  const type = res.headers.get('content-type') ?? '';
  return { status: res.status, type, body: (type.includes('json') ? await res.json() : await res.arrayBuffer()) as Json };
}
const state = async () => (await call('GET', '/api/state')).body as { content: Content; meta: Json; changes: Json[]; issues: Json[]; published: Json; shown: string[]; user: string };
const neon = (over: Partial<Service> = {}): Service => ({
  slug: '', visible: true, name: { en: 'Neon signs', ar: 'نيون' }, line: { en: 'Bright.', ar: 'ساطع.' }, photo: { src: '/services/signage.webp', look: 'photo' }, gallery: [],
  ranges: [{ slug: '', name: { en: 'Letters', ar: 'حروف' }, intro: { en: 'Glass.', ar: 'زجاج.' }, types: [{ slug: '', name: { en: 'Open', ar: 'مفتوح' }, line: { en: 'Sign.', ar: 'لوحة.' } }], products: [] }],
  ...over,
});

const SERVICES: number = JSON.parse(fs.readFileSync('../content/services.json', 'utf8')).length;

test('a new database starts with the site as it is: nothing to publish, nothing missing', async () => {
  const s = await state();
  assert.equal(s.user, 'me@localhost');
  assert.equal(s.content.services.length, SERVICES);
  assert.equal(s.content.clients[0].slug, JSON.parse(fs.readFileSync('../content/clients.json', 'utf8'))[0].slug, 'order kept');
  assert.deepEqual([s.changes, s.issues, s.published.id], [[], [], 1]);
});

test('add a service, publish it, and the site build gets it', async () => {
  const added = await call('POST', '/api/entries/services', { data: neon() });
  assert.equal(added.status, 201);
  assert.equal(added.body.id, 'neon-signs');
  assert.deepEqual([added.body.item.ranges[0].slug, added.body.item.ranges[0].types[0].slug], ['letters', 'open']);
  const s = await state();
  assert.equal(s.content.services.at(-1)?.slug, 'neon-signs');
  assert.deepEqual(s.changes, [{ kind: 'services', id: 'neon-signs', item: 'Neon signs', what: 'added' }]);

  const before = await call('GET', '/published/content.json', undefined, { headers: { authorization: 'Bearer build-key' } });
  assert.equal(before.body.content.services.length, SERVICES, 'a draft is not public');
  assert.deepEqual((await call('POST', '/api/publish')).body, { version: 2, deploy: 'started' });
  assert.equal(hookCalls, 1);
  const now = await call('GET', '/published/content.json', undefined, { headers: { authorization: 'Bearer build-key' } });
  assert.deepEqual([now.body.version, now.body.content.services.length], [2, SERVICES + 1]);
  assert.equal((await call('POST', '/api/publish')).status, 409, 'nothing new');
});

test('unfinished work can be saved, not published; hidden, it stays private', async () => {
  const { body } = await call('POST', '/api/entries/services', { data: neon({ line: { en: 'Bright.', ar: '' } }) });
  const refused = await call('POST', '/api/publish');
  assert.equal(refused.status, 422);
  assert.deepEqual(refused.body.details.map((i: Json) => i.message), ['Short line is missing in Arabic']);
  assert.equal(hookCalls, 0);
  assert.equal((await call('PUT', '/api/entries/services/neon-signs', { data: { ...body.item, visible: false }, rev: 1 })).status, 200);
  assert.equal((await call('POST', '/api/publish')).status, 200);
  const out = await call('GET', '/published/content.json', undefined, { headers: { authorization: 'Bearer build-key' } });
  assert.equal(out.body.version, 2);
  assert.ok(!out.body.content.services.some((x: Service) => x.slug === 'neon-signs'));
});

test('a save on an old copy is refused, and changes nothing', async () => {
  const { content } = await state();
  const c = content.clients[0], path = `/api/entries/clients/${c.slug}`;
  assert.equal((await call('PUT', path, { data: { ...c, name: { ...c.name, en: 'First' } }, rev: 1 })).body.rev, 2);
  assert.equal((await call('PUT', path, { data: { ...c, name: { ...c.name, en: 'Second' } }, rev: 1 })).status, 409);
  assert.equal((await call('DELETE', `${path}?rev=1`)).status, 409);
  assert.equal((await state()).content.clients[0].name.en, 'First');
});

test('renaming keeps the address; a deleted address is not reused while it is live', async () => {
  const { content } = await state();
  const c = content.clients[0], path = `/api/entries/clients/${c.slug}`;
  assert.equal((await call('PUT', path, { data: { ...c, name: { en: 'Other', ar: 'x' } }, rev: 1 })).body.id, c.slug);
  assert.equal((await call('PUT', path, { data: { ...c, slug: 'moved' }, rev: 2 })).status, 400);
  assert.equal((await call('DELETE', `${path}?rev=2`)).status, 200);
  const again = await call('POST', '/api/entries/clients', { data: { ...c, slug: '', name: { en: c.slug.replaceAll('-', ' '), ar: 'x' } } });
  assert.equal(again.body.id, `${c.slug}-2`);
});

test('a service with jobs cannot be deleted; one without can', async () => {
  const { content } = await state();
  const used = content.work[0].service, free = content.services.find((s) => !content.work.some((w) => w.service === s.slug))!.slug;
  const no = await call('DELETE', `/api/entries/services/${used}?rev=1`);
  assert.equal(no.status, 409);
  assert.match(no.body.error, /Our work/);
  assert.equal((await call('DELETE', `/api/entries/services/${free}?rev=1`)).status, 200);
  assert.equal((await call('DELETE', '/api/entries/home/main?rev=1')).status, 404);
});

test('reorder needs the exact list', async () => {
  const ids = (await state()).content.faq.map((q) => q.slug).reverse();
  assert.equal((await call('PUT', '/api/order/faq', { ids })).status, 200);
  const s = await state();
  assert.deepEqual(s.content.faq.map((q) => q.slug), ids);
  assert.deepEqual(s.changes.map((c) => c.what), ['reordered']);
  for (const bad of [ids.slice(1), [...ids.slice(1), ids[1]], [...ids, 'x']]) assert.equal((await call('PUT', '/api/order/faq', { ids: bad })).status, 409);
  assert.equal((await call('PUT', '/api/order/faq', { ids: 'q1' })).status, 400);
});

test('bad input is refused in plain words', async () => {
  const { content } = await state();
  const s = content.settings;
  assert.equal((await call('PUT', '/api/entries/settings/main', { data: { ...s, admin: true }, rev: 1 })).status, 422);
  const long = await call('PUT', '/api/entries/settings/main', { data: { ...s, email: 'x'.repeat(500) }, rev: 1 });
  assert.match(long.body.error, /too long/);
  assert.equal((await call('PUT', '/api/entries/settings/main', { data: s, rev: 'x' })).status, 400);
  assert.equal((await call('PUT', '/api/entries/settings/main', [1])).status, 400);
  assert.equal((await call('PUT', '/api/entries/users/main', { data: s, rev: 1 })).status, 404);
  assert.equal((await call('POST', '/api/entries/home', { data: content.home })).status, 404);
  assert.equal((await call('PUT', '/api/entries/settings/main', { data: 'x'.repeat(600_000), rev: 1 })).status, 413);
  assert.equal((await call('GET', '/api/nothing')).status, 404);
});

test('photos: only real images, stored under a random name and served back', async () => {
  const up = await call('POST', '/api/media', WEBP, { headers: { 'content-type': 'image/webp' } });
  assert.equal(up.status, 201);
  assert.match(up.body.src, /^\/media\/[a-f0-9-]{36}\.webp$/);
  const back = await call('GET', up.body.src);
  assert.deepEqual([back.status, back.type, (back.body as unknown as ArrayBuffer).byteLength], [200, 'image/webp', WEBP.length]);
  const published = up.body.src.replace('/media/', '/published/media/');
  assert.equal((await call('GET', published)).status, 401);
  assert.equal((await call('GET', published, undefined, { headers: { authorization: 'Bearer build-key' } })).status, 200);
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
  assert.equal((await call('POST', '/api/media', svg, { headers: { 'content-type': 'image/png' } })).status, 415);
  assert.equal((await call('POST', '/api/media', new Uint8Array(0))).status, 415);
  const big = new Uint8Array(MAX_BYTES + 1); big.set(WEBP);
  assert.equal((await call('POST', '/api/media', big)).status, 413);
  assert.equal((await call('GET', '/media/nope.webp')).status, 404);
  assert.equal((await call('GET', '/media/0f8fad5b-d9cb-469f-a165-70867728950e.webp')).status, 404);
  assert.equal(imageType(new Uint8Array([0xff, 0xd8, 0xff])), 'jpg');
  assert.equal(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'png');
});

test("the site's own photos show in the admin, and nothing else of the site does", async () => {
  assert.equal((await call('GET', '/site/gifts/cap.webp')).type, 'image/webp');
  for (const p of ['/site/gifts/page.webp', '/site/gifts/none.webp', '/site/hook', '/site//evil.example/a.webp']) assert.equal((await call('GET', p)).status, 404, p);
});

test('going back: a version replaces the drafts, and a form left open cannot save over it', async () => {
  const { content } = await state();
  await call('PUT', '/api/entries/home/main', { data: { ...content.home, topBar: { en: 'Eid hours', ar: 'العيد' } }, rev: 1 });
  await call('POST', '/api/publish');
  assert.deepEqual((await call('GET', '/api/versions')).body.versions.map((v: Json) => [v.id, v.created_by]), [[2, 'me@localhost'], [1, 'Website']]);
  assert.equal((await call('POST', '/api/versions/1/restore')).status, 200);
  const s = await state();
  assert.deepEqual(s.content, content);
  assert.deepEqual(s.changes.map((c) => c.item), ['Home page'], 'the site changes only on publish');
  assert.equal((await call('PUT', '/api/entries/home/main', { data: content.home, rev: 2 })).status, 409);
  assert.equal((await call('POST', '/api/versions/99/restore')).status, 404);
});

test('when the site build cannot start, the version is kept and it says so', async () => {
  const { content } = await state();
  await call('PUT', '/api/entries/home/main', { data: { ...content.home, topBar: { en: 'New', ar: 'جديد' } }, rev: 1 });
  hookStatus = 500;
  assert.deepEqual((await call('POST', '/api/publish')).body, { version: 2, deploy: 'failed' });
  hookStatus = 200;
  assert.equal((await call('POST', '/api/deploy')).body.deploy, 'started');
  assert.equal((await call('POST', '/api/deploy', undefined, { env: { DEPLOY_HOOK_URL: undefined } })).body.deploy, 'not-connected');
  assert.equal((await call('POST', '/api/deploy', undefined, { env: { DEPLOY_HOOK_URL: 'http://localhost:1/' } })).body.deploy, 'failed');
});

test('which version is live', async () => {
  assert.equal((await call('GET', '/api/live')).body.version, 1);
  siteVersion = '<html>';
  assert.equal((await call('GET', '/api/live')).body.version, null);
});

test('nobody gets in without signing in, and other sites cannot write', async () => {
  const signedOut = { env: { DEV_USER: undefined } };
  for (const [m, p] of [['GET', '/api/state'], ['POST', '/api/publish'], ['GET', '/media/x.webp'], ['GET', '/site/gifts/cap.webp'], ['GET', '/published/content.json']]) assert.equal((await call(m, p, undefined, signedOut)).status, 401, p);
  assert.equal((await call('POST', '/api/publish', undefined, { headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call('GET', '/published/content.json', undefined, { headers: { authorization: 'Bearer wrong' } })).status, 401);
  assert.equal(localUser(env, 'https://admin.example.com/api/state'), null, 'the bypass is for this computer only');
  assert.equal(localUser({ ...env, ACCESS_TEAM: 'https://t.example' }, HERE), null, 'and never once Access is set up');
});

test('Access tokens: the right team, audience, signature and time, or nothing', async () => {
  const team = 'https://team.cloudflareaccess.com', aud = 'aud-1';
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const other = await generateKeyPair('RS256');
  assert.ok((await exportJWK(publicKey)).n);
  const keys = (async () => publicKey) as unknown as Parameters<typeof accessUser>[2];
  const e = { ...env, ACCESS_TEAM: team, ACCESS_AUD: aud };
  const sign = (o: { iss?: string; aud?: string; exp?: string | number; key?: CryptoKey; claims?: Json } = {}) =>
    new SignJWT(o.claims ?? { email: 'owner@example.com' }).setProtectedHeader({ alg: 'RS256' }).setIssuer(o.iss ?? team).setAudience(o.aud ?? aud).setExpirationTime(o.exp ?? '5m').sign(o.key ?? privateKey);
  assert.equal(await accessUser(await sign(), e, keys), 'owner@example.com');
  for (const bad of [await sign({ iss: 'https://x.cloudflareaccess.com' }), await sign({ aud: 'aud-2' }), await sign({ exp: 1 }), await sign({ key: other.privateKey }), await sign({ claims: {} }), 'junk', undefined]) {
    assert.equal(await accessUser(bad, e, keys), null);
  }
  assert.equal(await accessUser(await sign(), { ...e, ACCESS_AUD: '' }, keys), null, 'refuses until it is configured');
});

test('the admin is told what visitors can see now, not what the drafts say', async () => {
  const before = await state();
  const first = before.content.clients.find((x) => before.shown.includes(`clients/${x.slug}`))!;
  const id = `clients/${first.slug}`;
  await call('PUT', `/api/entries/${id}`, { data: { ...first, visible: false }, rev: before.meta[id].rev });
  assert.ok((await state()).shown.includes(id), 'hidden in the draft only: still on the site');
  assert.equal((await call('POST', '/api/publish')).status, 200);
  assert.ok(!(await state()).shown.includes(id));
});
