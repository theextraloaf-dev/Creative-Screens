/* The public site, seen from the admin: its current photos, the version it shows, and starting a new build of it. */
import { IMAGE_PATH } from '../../content/schema.ts';
import { Refusal, type Env } from './env.ts';

const TIMEOUT_MS = 10_000;
const get = (url: string) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });

export async function sitePhoto(env: Env, path: string): Promise<Response> {
  if (!IMAGE_PATH.test(path)) throw new Refusal(404, 'Photo not found.');
  const res = await get(new URL(path, env.SITE_URL).href).catch(() => null);
  const type = res?.headers.get('content-type') ?? '';
  if (!res || res.status !== 200 || !/^image\/(webp|jpeg|png)$/.test(type)) throw new Refusal(404, 'Photo not found.');
  return new Response(res.body, { headers: { 'content-type': type, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' } });
}

/** The version the public site shows now; null when it cannot say. */
export async function liveVersion(env: Env): Promise<number | null> {
  try {
    const res = await get(`${new URL('/content-version.json', env.SITE_URL).href}?t=${Date.now()}`);
    if (res.status !== 200) return null;
    const { version } = (await res.json()) as { version?: unknown };
    return Number.isInteger(version) ? (version as number) : null;
  } catch {
    return null;   // the site is unreachable or has never been built from the admin: "not known" is the honest answer
  }
}

export type Deploy = 'started' | 'failed' | 'not-connected';

export async function startBuild(env: Env): Promise<Deploy> {
  if (!env.DEPLOY_HOOK_URL) return 'not-connected';
  try {
    const res = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.ok) return 'started';
    console.error('Deploy hook answered', res.status);
  } catch (e) {
    console.error('Deploy hook failed:', e instanceof Error ? e.name : 'unknown error');   // never the URL: it is a secret
  }
  return 'failed';
}
