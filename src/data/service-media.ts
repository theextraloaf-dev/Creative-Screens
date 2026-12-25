/* Each service's pictures, from content/services.json. `serviceMedia`: the extra photos and short muted clips in a
   service page's fan (`still` shows before the clip plays, and instead of it with reduced motion). `serviceCover`: the
   key image wherever a service is shown whole. `render` marks a design visual, not a photo of finished work; `twin`
   marks a cover that is a frame of the service's own clip, so the fan does not show both. */
import { allServices, type Service } from './services.ts';

export interface ServiceMedia { still: string; video?: string; tag?: 'render' }
export interface ServiceCover { src: string; look: 'photo' | 'object'; render?: boolean; twin?: boolean }

const media = (gallery: Service['gallery']): ServiceMedia[] =>
  gallery.map((g) => ({ still: g.src, ...(g.video && { video: g.video }), ...(g.render && { tag: 'render' as const }) }));

export const serviceMedia: Record<string, ServiceMedia[]> = Object.fromEntries(allServices.map((s) => [s.slug, media(s.gallery)]));

/** A range's own photos and clips, keyed `${service}/${range}` (only the ranges that have some). */
export const rangeMedia: Record<string, ServiceMedia[]> = Object.fromEntries(allServices.flatMap((s) =>
  s.ranges.flatMap((r) => (r.gallery?.length ? [[`${s.slug}/${r.slug}`, media(r.gallery)] as const] : []))));

/** One picture for a whole range (for gifts: several of its products together), keyed `${service}/${range}`. */
export const rangeCovers: Record<string, string | undefined> = Object.fromEntries(allServices.flatMap((s) =>
  s.ranges.flatMap((r) => (r.cover ? [[`${s.slug}/${r.slug}`, r.cover] as const] : []))));

export const serviceCover: Record<string, ServiceCover | undefined> =
  Object.fromEntries(allServices.map((s) => [s.slug, s.photo]));
