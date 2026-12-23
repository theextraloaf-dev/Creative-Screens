/* The drafts and the published versions, in D1. */
import type { D1Database } from '@cloudflare/workers-types';
import { contentSchema, isListKind, KINDS, type Content, type Kind, type ListKind } from '../../content/schema.ts';
import { Refusal } from './env.ts';
import { seed } from './seed.ts';

export interface Row { kind: Kind; id: string; position: number; data: string; rev: number; updated_at: string; updated_by: string }
export interface Version { id: number; created_at: string; created_by: string }
export interface Meta { rev: number; updatedAt: string; updatedBy: string }

const STALE = 'Someone else changed this while you had it open. Reload the page to see the latest, then make your change again.';
const now = () => new Date().toISOString();

type NewRow = Pick<Row, 'kind' | 'id' | 'position' | 'data'>;
const toRows = (c: Content): NewRow[] => KINDS.flatMap((kind): NewRow[] => (isListKind(kind)
  ? c[kind].map((x, position) => ({ kind, id: x.slug, position, data: JSON.stringify(x) }))
  : [{ kind, id: 'main', position: 0, data: JSON.stringify(c[kind]) }]));

// one statement however many items there are: D1's free plan allows 50 queries per request
const INSERT_ALL = `INSERT OR IGNORE INTO entries (kind, id, position, data, rev, updated_at, updated_by)
  SELECT value ->> 'kind', value ->> 'id', value ->> 'position', value ->> 'data', ?2, ?3, ?4 FROM json_each(?1)`;

/** Fills an empty database with the content in the repository, as drafts and as version 1. */
export async function ensureSeeded(db: D1Database): Promise<void> {
  if (await db.prepare('SELECT 1 FROM versions LIMIT 1').first()) return;
  const at = now(), by = 'Website', json = JSON.stringify(seed);
  await db.batch([
    db.prepare(INSERT_ALL).bind(JSON.stringify(toRows(seed)), 1, at, by),
    db.prepare('INSERT OR IGNORE INTO versions (id, content, created_at, created_by) VALUES (1, ?, ?, ?)').bind(json, at, by),
  ]);
}

export async function readRows(db: D1Database): Promise<Row[]> {
  return (await db.prepare('SELECT * FROM entries ORDER BY kind, position, id').all<Row>()).results;
}

export function toContent(rows: readonly Row[]): Content {
  const of = (kind: Kind) => rows.filter((r) => r.kind === kind).map((r) => JSON.parse(r.data) as unknown);
  return Object.fromEntries(KINDS.map((k) => [k, isListKind(k) ? of(k) : of(k)[0]])) as Content;
}

export const toMeta = (rows: readonly Row[]): Record<string, Meta> =>
  Object.fromEntries(rows.map((r) => [`${r.kind}/${r.id}`, { rev: r.rev, updatedAt: r.updated_at, updatedBy: r.updated_by }]));

export async function saveEntry(db: D1Database, kind: Kind, id: string, data: unknown, rev: number, by: string): Promise<number> {
  const row = await db.prepare('UPDATE entries SET data = ?, rev = rev + 1, updated_at = ?, updated_by = ? WHERE kind = ? AND id = ? AND rev = ? RETURNING rev')
    .bind(JSON.stringify(data), now(), by, kind, id, rev).first<{ rev: number }>();
  if (!row) throw new Refusal(409, STALE);
  return row.rev;
}

/** New items go to the end of their list. */
export async function addEntry(db: D1Database, kind: ListKind, id: string, data: unknown, by: string): Promise<void> {
  const done = await db.prepare(`INSERT INTO entries (kind, id, position, data, updated_at, updated_by)
    SELECT ?1, ?2, COALESCE(MAX(position), -1) + 1, ?3, ?4, ?5 FROM entries WHERE kind = ?1 ON CONFLICT DO NOTHING RETURNING rev`)
    .bind(kind, id, JSON.stringify(data), now(), by).first();
  if (!done) throw new Refusal(409, 'Something with this name was added a moment ago. Try again.');
}

export async function removeEntry(db: D1Database, kind: ListKind, id: string, rev: number): Promise<void> {
  const done = await db.prepare('DELETE FROM entries WHERE kind = ? AND id = ? AND rev = ? RETURNING id').bind(kind, id, rev).first();
  if (!done) throw new Refusal(409, STALE);
}

export async function reorder(db: D1Database, kind: ListKind, ids: string[]): Promise<void> {
  const have = (await db.prepare('SELECT id FROM entries WHERE kind = ?').bind(kind).all<{ id: string }>()).results.map((r) => r.id);
  if (have.length !== ids.length || new Set(ids).size !== ids.length || !have.every((id) => ids.includes(id))) throw new Refusal(409, STALE);
  await db.prepare('UPDATE entries SET position = (SELECT key FROM json_each(?1) WHERE value = entries.id) WHERE kind = ?2').bind(JSON.stringify(ids), kind).run();
}

export async function latestVersion(db: D1Database): Promise<Version & { content: Content }> {
  const v = await db.prepare('SELECT * FROM versions ORDER BY id DESC LIMIT 1').first<Version & { content: string }>();
  if (!v) throw new Refusal(404, 'Nothing has been published yet.');
  return { ...v, content: JSON.parse(v.content) as Content };
}

export async function addVersion(db: D1Database, content: Content, by: string): Promise<number> {
  const row = await db.prepare('INSERT INTO versions (content, created_at, created_by) VALUES (?, ?, ?) RETURNING id').bind(JSON.stringify(content), now(), by).first<{ id: number }>();
  if (!row) throw new Error('The version was not stored');
  return row.id;
}

export async function listVersions(db: D1Database): Promise<Version[]> {
  return (await db.prepare('SELECT id, created_at, created_by FROM versions ORDER BY id DESC LIMIT 50').all<Version>()).results;
}

/** Copies a version over the drafts. The site changes only when it is then published. */
export async function restoreVersion(db: D1Database, id: number, by: string): Promise<void> {
  const v = await db.prepare('SELECT content FROM versions WHERE id = ?').bind(id).first<{ content: string }>();
  if (!v) throw new Refusal(404, 'That version was not found.');
  const parsed = contentSchema.safeParse(JSON.parse(v.content));
  if (!parsed.success) throw new Refusal(422, 'That version is too old to bring back.');
  // revs continue from the highest so far, so a form still open on an old draft cannot save over the restored one
  const top = await db.prepare('SELECT COALESCE(MAX(rev), 0) AS rev FROM entries').first<{ rev: number }>();
  await db.batch([
    db.prepare('DELETE FROM entries'),
    db.prepare(INSERT_ALL).bind(JSON.stringify(toRows(parsed.data)), (top?.rev ?? 0) + 1, now(), by),
  ]);
}
