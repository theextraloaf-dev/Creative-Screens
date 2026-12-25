/* The photo for each range type, keyed `${service}/${type}`. From content/services.json. A photo with a `source` is a
   free stock photo (Unsplash, Pexels or Pixabay licence; list in docs/stock-photo-shortlist.md) and the range page says
   so; one with `render` is a design visual, labelled as such; one with neither is the client's own. A type with no entry
   shows as a text card. */
import { allServices } from './services.ts';

export interface RangePhoto { src: string; site?: 'Unsplash' | 'Pexels' | 'Pixabay'; source?: string; render?: boolean }

export const rangePhotos: Record<string, RangePhoto> = Object.fromEntries(allServices.flatMap((s) => s.ranges.flatMap((r) =>
  r.types.flatMap((t) => (t.photo ? [[`${s.slug}/${t.slug}`, t.photo] as const] : [])))));
