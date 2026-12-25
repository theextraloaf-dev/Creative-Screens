/* What each range of a service is, and the kinds of thing it covers ("types"), for the range pages
   (/services/<service>/<range>/). From content/services.json. Key: `${service}/${range}`. */
import { allServices } from './services.ts';

export interface Bi { en: string; ar: string }
export interface RangeType { slug: string; name: Bi; line: Bi }
/** `about`: a longer text for the range's own page, where it has one */
export interface RangeInfo { intro: Bi; about?: Bi; types: RangeType[] }

export const ranges: Record<string, RangeInfo> = Object.fromEntries(allServices.flatMap((s) => s.ranges.map((r) =>
  [`${s.slug}/${r.slug}`, { intro: r.intro, ...(r.about?.en.trim() && { about: r.about }), types: r.types.map(({ slug, name, line }) => ({ slug, name, line })) }])));
