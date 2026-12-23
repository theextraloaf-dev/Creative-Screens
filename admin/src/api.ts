/* Talking to the backend. Every failure becomes an Error whose message can be shown as it is. */
import type { Issue } from '../../content/checks.ts';
import type { Change } from '../../content/diff.ts';
import type { Content, Kind, ListItem, ListKind } from '../../content/schema.ts';

export interface Version { id: number; created_at: string; created_by: string }
export interface Meta { rev: number; updatedAt: string; updatedBy: string }
export interface AdminState { user: string; siteUrl: string; content: Content; meta: Record<string, Meta>; changes: Change[]; issues: Issue[]; published: Version;
  /** What visitors can see now, as "kind/slug". */
  shown: string[] }
export type Deploy = 'started' | 'failed' | 'not-connected';

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isFile = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(path, {
      method, body: isFile ? body : body === undefined ? undefined : JSON.stringify(body), redirect: 'manual',
      headers: body === undefined || isFile ? undefined : { 'content-type': 'application/json' },
    });
  } catch {
    throw new Error('No connection. Check your internet and try again. Nothing you typed is lost.');
  }
  // a redirect is the sign-in page: the session has run out
  if (res.type === 'opaqueredirect' || res.status === 401) throw new Error('You have been signed out. Open the admin in a new tab to sign in, then try again here.');
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? 'Something went wrong. Try again in a minute.');
  return data;
}

const entry = (kind: Kind, id: string) => `/api/entries/${kind}/${encodeURIComponent(id)}`;

export const api = {
  state: () => call<AdminState>('GET', '/api/state'),
  add: (kind: ListKind, data: ListItem) => call<{ id: string }>('POST', `/api/entries/${kind}`, { data }),
  save: (kind: Kind, id: string, data: unknown, rev: number) => call<{ id: string; item: unknown; rev: number }>('PUT', entry(kind, id), { data, rev }),
  remove: (kind: ListKind, id: string, rev: number) => call('DELETE', `${entry(kind, id)}?rev=${rev}`),
  order: (kind: ListKind, ids: string[]) => call('PUT', `/api/order/${kind}`, { ids }),
  upload: (photo: Blob) => call<{ src: string }>('POST', '/api/media', photo),
  publish: () => call<{ version: number; deploy: Deploy }>('POST', '/api/publish'),
  deploy: () => call<{ deploy: Deploy }>('POST', '/api/deploy'),
  live: () => call<{ version: number | null }>('GET', '/api/live'),
  versions: () => call<{ versions: Version[] }>('GET', '/api/versions'),
  restore: (id: number) => call('POST', `/api/versions/${id}/restore`),
};

/** Where the admin shows a picture from: its own uploads, or the public site's folders through the backend. */
export const imageUrl = (src: string): string => (src.startsWith('/media/') ? src : `/site${src}`);
