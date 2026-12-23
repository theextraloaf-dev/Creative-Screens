/* The admin's backend. Routes and their rules: docs/superpowers/specs/2026-12-23-client-admin-architecture.md */
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { publishIssues, visibleOnly } from '../../content/checks.ts';
import { changes } from '../../content/diff.ts';
import { LIST_KINDS, contentSchema, entrySchemas, isKind, isListKind, type Kind, type ListItem, type ListKind, type Service } from '../../content/schema.ts';
import { fillServiceSlugs, newSlug } from '../../content/slugs.ts';
import { sameOrigin, signedIn, siteBuild } from './auth.ts';
import { Refusal, type App } from './env.ts';
import { MAX_BYTES, sendPhoto, storePhoto } from './media.ts';
import { liveVersion, sitePhoto, startBuild } from './site.ts';
import * as store from './store.ts';

const MAX_JSON = 512 * 1024;
const app = new Hono<App>();

app.onError((e, c) => {
  if (e instanceof Refusal) return c.json({ error: e.message, details: e.details }, e.status);
  console.error(c.req.method, c.req.path, e);
  return c.json({ error: 'Something went wrong on our side. Your last change may not be saved. Try again in a minute.' }, 500);
});
app.notFound((c) => c.json({ error: 'Not found.' }, 404));

/* ---- for the site build */
app.use('/published/*', siteBuild);
app.get('/published/content.json', async (c) => {
  await store.ensureSeeded(c.env.DB);
  const { id, content } = await store.latestVersion(c.env.DB);
  return c.json({ version: id, content: visibleOnly(content) }, 200, { 'cache-control': 'no-store' });
});
app.get('/published/media/:file', (c) => sendPhoto(c.env.MEDIA, c.req.param('file')));

/* ---- for the people signed in */
app.use('/api/*', signedIn, sameOrigin);
app.use('/media/*', signedIn);
app.use('/site/*', signedIn);
app.use('/api/*', async (c, next) => { await next(); c.header('cache-control', 'no-store'); });

app.get('/media/:file', (c) => sendPhoto(c.env.MEDIA, c.req.param('file')));
app.get('/site/*', (c) => sitePhoto(c.env, c.req.path.slice('/site'.length)));
app.post('/api/media', bodyLimit({ maxSize: MAX_BYTES, onError: () => { throw new Refusal(413, 'This photo is too large. Try one under 5 MB.'); } }),
  async (c) => c.json({ src: await storePhoto(c.env.MEDIA, await c.req.arrayBuffer()) }, 201));

app.use('/api/entries/*', bodyLimit({ maxSize: MAX_JSON, onError: () => { throw new Refusal(413, 'That is more text than one item can hold.'); } }));

app.get('/api/state', async (c) => {
  await store.ensureSeeded(c.env.DB);
  const [rows, live] = await Promise.all([store.readRows(c.env.DB), store.latestVersion(c.env.DB)]);
  const content = store.toContent(rows);
  return c.json({
    user: c.get('user'), siteUrl: c.env.SITE_URL, content, meta: store.toMeta(rows), changes: changes(content, live.content),
    issues: publishIssues(content), published: { id: live.id, created_at: live.created_at, created_by: live.created_by },
    shown: LIST_KINDS.flatMap((kind) => (live.content[kind] as ListItem[]).filter((x) => x.visible).map((x) => `${kind}/${x.slug}`)),
  });
});

const body = async (c: Context<App>): Promise<Record<string, unknown>> => {
  const b: unknown = await c.req.json().catch(() => null);
  if (typeof b !== 'object' || b === null || Array.isArray(b)) throw new Refusal(400, 'The request could not be read.');
  return b as Record<string, unknown>;
};

const wholeNumber = (v: unknown): number => {
  const n = typeof v === 'string' && v !== '' ? Number(v) : v;
  if (!Number.isInteger(n)) throw new Refusal(400, 'The request could not be read.');
  return n as number;
};

function valid(kind: Kind, data: unknown) {
  const parsed = entrySchemas[kind].safeParse(data);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const long = first.code === 'too_big';
    throw new Refusal(422, long ? 'One of the texts or lists is too long.' : `Something in this form is not right (${first.path.join(' › ') || 'form'}).`);
  }
  return kind === 'services' ? fillServiceSlugs(parsed.data as Service) : parsed.data;
}

const kindOf = (s: string): Kind => { if (!isKind(s)) throw new Refusal(404, 'Not found.'); return s; };
const listOf = (s: string): ListKind => { if (!isListKind(s)) throw new Refusal(404, 'Not found.'); return s; };

app.post('/api/entries/:kind', async (c) => {
  const kind = listOf(c.req.param('kind'));
  const item = valid(kind, (await body(c)).data) as ListItem;
  await store.ensureSeeded(c.env.DB);
  const rows = await store.readRows(c.env.DB);
  // addresses used by the live site stay taken too, so a new item never inherits a deleted one's links
  const live = (await store.latestVersion(c.env.DB)).content[kind] as ListItem[];
  const taken = new Set([...rows.filter((r) => r.kind === kind).map((r) => r.id), ...live.map((x) => x.slug)]);
  const saved = { ...item, slug: newSlug(kind, item, taken) };
  await store.addEntry(c.env.DB, kind, saved.slug, saved, c.get('user'));
  return c.json({ id: saved.slug, item: saved, rev: 1 }, 201);
});

app.put('/api/entries/:kind/:id', async (c) => {
  const kind = kindOf(c.req.param('kind')), id = c.req.param('id'), b = await body(c);
  const item = valid(kind, b.data);
  if (isListKind(kind) && (item as ListItem).slug !== id) throw new Refusal(400, 'The request could not be read.');
  const rev = await store.saveEntry(c.env.DB, kind, id, item, wholeNumber(b.rev), c.get('user'));
  return c.json({ id, item, rev });
});

app.delete('/api/entries/:kind/:id', async (c) => {
  const kind = listOf(c.req.param('kind')), id = c.req.param('id');
  if (kind === 'services') {
    const jobs = store.toContent(await store.readRows(c.env.DB)).work.filter((w) => w.service === id);
    if (jobs.length) throw new Refusal(409, `${jobs.length === 1 ? 'A job in Our work uses' : `${jobs.length} jobs in Our work use`} this service. Move or delete ${jobs.length === 1 ? 'it' : 'them'} first, or hide the service instead.`);
  }
  await store.removeEntry(c.env.DB, kind, id, wholeNumber(c.req.query('rev')));
  return c.json({ ok: true });
});

app.put('/api/order/:kind', async (c) => {
  const kind = listOf(c.req.param('kind')), { ids } = await body(c);
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every((i) => typeof i === 'string')) throw new Refusal(400, 'The request could not be read.');
  await store.reorder(c.env.DB, kind, ids);
  return c.json({ ok: true });
});

app.post('/api/publish', async (c) => {
  await store.ensureSeeded(c.env.DB);
  const content = contentSchema.parse(store.toContent(await store.readRows(c.env.DB)));
  const issues = publishIssues(content);
  if (issues.length) throw new Refusal(422, 'Some things need finishing first.', issues);
  const live = await store.latestVersion(c.env.DB);
  if (changes(content, live.content).length === 0) throw new Refusal(409, 'There is nothing new to publish.');
  const version = await store.addVersion(c.env.DB, content, c.get('user'));
  return c.json({ version, deploy: await startBuild(c.env) });
});

app.post('/api/deploy', async (c) => c.json({ deploy: await startBuild(c.env) }));
app.get('/api/live', async (c) => c.json({ version: await liveVersion(c.env) }));
app.get('/api/versions', async (c) => c.json({ versions: await store.listVersions(c.env.DB) }));
app.post('/api/versions/:id/restore', async (c) => {
  await store.restoreVersion(c.env.DB, wholeNumber(c.req.param('id')), c.get('user'));
  return c.json({ ok: true });
});

export default app;
