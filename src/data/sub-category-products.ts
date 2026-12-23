/* The catalogue pieces of each range that has them, keyed `${service}/${range}`. From content/services.json. Supplier
   product names stay in English on both languages unless they have an Arabic name. Where the photos came from, and what
   was left out on purpose: docs/stock-photo-shortlist.md. */
import { allServices } from './services.ts';

export interface SubProduct {
  slug: string; name: string; image: string;
  nameAr?: string;
  /** a photo fills its card; a catalogue cut-out (the default) sits whole on paper */
  look?: 'photo' | 'object';
}

export const subCategoryProducts: Record<string, SubProduct[]> = Object.fromEntries(allServices.flatMap((s) => s.ranges
  .filter((r) => r.products.length > 0)
  .map((r) => [`${s.slug}/${r.slug}`, r.products.flatMap((p) => (p.photo
    ? [{ slug: p.slug, name: p.name.en, image: p.photo.src, ...(p.name.ar && { nameAr: p.name.ar }), look: p.photo.look }]
    : []))])));
