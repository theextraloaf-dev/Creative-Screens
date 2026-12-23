/* The main clients we have worked with, for the "Trusted by" row. From content/clients.json (edited in the admin). The
   first list is from the client's 2026 company profile (page 14), logos cropped by scripts/crop-client-logos.py. */
import list from '../../content/clients.json' with { type: 'json' };
import type { Client as Entry } from '../../content/schema.ts';

export interface Client {
  slug: string;
  name: { en: string; ar: string };
  /** path under public/, e.g. '/clients/lulu.webp'; without it the row shows the name */
  logo?: string;
}

export const clients: Client[] = (list as Entry[]).map((c) => ({ slug: c.slug, name: c.name, ...(c.logo && { logo: c.logo }) }));
