/* The gift brands we can supply, for /brands/ and its pages: src/data/brands.json. Not in the admin yet. Pictures by name:
   the group picture and the logo in /gifts/brands/, the photo tile with the brand's other pictures in /gifts/brands/<slug>/
   (brand-stories.ts), the pieces in /gifts/items/. Where they came from: docs/stock-photo-shortlist.md. */
import { GIFTS } from '../lib/nav.ts';
import list from './brands.json' with { type: 'json' };
import { allServices } from './services.ts';

export interface Bi { en: string; ar: string }
export interface Brand {
  slug: string;
  /** written the same in both languages */
  name: string;
  heading: Bi; line: Bi; about: Bi;
  /** the gift sections it belongs in, by slug */
  ranges: string[];
  products: { slug: string; name: Bi }[];
}
/** a piece as the product cards show it */
export interface Piece { slug: string; label: string; image: string; look?: 'photo' | 'object' }

export const brands: readonly Brand[] = list;
export const brandArt = (slug: string): string => `/gifts/brands/${slug}.webp`;
export const brandLogo = (slug: string): string => `/gifts/brands/${slug}-logo.webp`;
/** the brand's photo with its logo in white, 3:2: its link on the home page, the gifts page and /brands/ */
export const brandTile = (slug: string): string => `/gifts/brands/${slug}/tile.webp`;
export const brandPieces = (brand: Brand, locale: 'en' | 'ar'): Piece[] =>
  brand.products.map((p) => ({ slug: p.slug, label: p.name[locale], image: `/gifts/items/${p.slug}.webp`, look: 'object' }));

/** Their pages' English addresses, for search: none while the gifts service is switched off in the admin. */
export const brandPaths = (services: readonly string[]): string[] =>
  (services.includes(GIFTS) ? ['/brands/', ...brands.map((b) => `/brands/${b.slug}/`)] : []);

/** The service a request for a brand goes to; nothing while gifts are switched off, so the visitor picks one. */
export const brandService = allServices.some((s) => s.slug === GIFTS) ? GIFTS : '';

/** The brands to look at in one range of a service: only gifts have any. */
export const brandsOf = (service: string, range: string): Brand[] =>
  (service === GIFTS ? brands.filter((b) => b.ranges.includes(range)) : []);
