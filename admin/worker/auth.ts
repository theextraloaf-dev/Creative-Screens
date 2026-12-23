/* Who is asking. In production Cloudflare Access signs people in and adds a signed token to every request; we check that
   token ourselves, so a route that is not behind Access still refuses. */
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { MiddlewareHandler } from 'hono';
import type { App, Env } from './env.ts';

const LOCAL = new Set(['localhost', '127.0.0.1']);
const keySets = new Map<string, JWTVerifyGetKey>();

function keysFor(team: string): JWTVerifyGetKey {
  const known = keySets.get(team);
  if (known) return known;
  const keys = createRemoteJWKSet(new URL(`${team}/cdn-cgi/access/certs`));
  keySets.set(team, keys);
  return keys;
}

/** The local sign-in bypass: only on this computer, only when the dev command sets DEV_USER, never once Access is set up. */
export const localUser = (env: Env, url: string): string | null =>
  env.DEV_USER && !env.ACCESS_TEAM && LOCAL.has(new URL(url).hostname) ? env.DEV_USER : null;

export async function accessUser(token: string | undefined, env: Env, keys?: JWTVerifyGetKey): Promise<string | null> {
  if (!token || !env.ACCESS_TEAM || !env.ACCESS_AUD) return null;
  try {
    const { payload } = await jwtVerify(token, keys ?? keysFor(env.ACCESS_TEAM), { issuer: env.ACCESS_TEAM, audience: env.ACCESS_AUD, algorithms: ['RS256'] });
    return typeof payload.email === 'string' && payload.email ? payload.email : null;
  } catch (e) {
    console.warn('Access token refused:', e instanceof Error ? e.message : e);
    return null;
  }
}

export const signedIn: MiddlewareHandler<App> = async (c, next) => {
  const user = localUser(c.env, c.req.url) ?? (await accessUser(c.req.header('cf-access-jwt-assertion'), c.env));
  if (!user) return c.json({ error: 'Please sign in again.' }, 401);
  c.set('user', user);
  await next();
};

/** Writes must come from the admin's own pages. */
export const sameOrigin: MiddlewareHandler<App> = async (c, next) => {
  if (c.req.method !== 'GET' && c.req.header('origin') !== new URL(c.req.url).origin) return c.json({ error: 'This request did not come from the admin.' }, 403);
  await next();
};

async function digest(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}

/** Compares hashes byte by byte to the end, so the time taken says nothing about the token. */
export async function tokenMatches(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0;
}

/** The site build, with its secret token. */
export const siteBuild: MiddlewareHandler<App> = async (c, next) => {
  const given = c.req.header('authorization')?.replace(/^Bearer /, '') ?? '';
  const ok = c.env.CONTENT_TOKEN ? await tokenMatches(given, c.env.CONTENT_TOKEN) : localUser(c.env, c.req.url) !== null;
  if (!ok) return c.json({ error: 'Not allowed' }, 401);
  await next();
};
