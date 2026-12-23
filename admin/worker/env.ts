import type { D1Database, Fetcher, R2Bucket } from '@cloudflare/workers-types';

export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  SITE_URL: string;
  ACCESS_TEAM: string;
  ACCESS_AUD: string;
  /** secret: the site build's key to /published */
  CONTENT_TOKEN?: string;
  /** secret: starts a site build */
  DEPLOY_HOOK_URL?: string;
  /** set only by `npm run dev`; ignored anywhere but on this computer */
  DEV_USER?: string;
}

export type App = { Bindings: Env; Variables: { user: string } };

/** An error whose message is meant for the person using the admin. */
export class Refusal extends Error {
  readonly status: 400 | 403 | 404 | 409 | 413 | 415 | 422 | 502;
  readonly details?: unknown;
  constructor(status: Refusal['status'], message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
