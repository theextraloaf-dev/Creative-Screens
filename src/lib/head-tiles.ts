/* The row of four pictures under a page's big title: which ones, in which order. Used by the inner pages' heads. */
import { jobs, type Job } from '../data/jobs.ts';
import { rangePhotos } from '../data/range-photos.ts';
import { ranges } from '../data/ranges.ts';
import { rangeMedia, serviceCover, serviceMedia, type ServiceMedia } from '../data/service-media.ts';
import { subCategories } from '../data/sub-categories.ts';
import { subCategoryProducts } from '../data/sub-category-products.ts';

/** A picture, or a short muted loop (video) with the picture as its still; tag labels it (e.g. a render), quietly for a picture that is not
    the page's own subject. */
export interface HeadTile { src: string; look?: 'photo' | 'object'; video?: string; tag?: string; quiet?: boolean }

export const TILES = 4;
/** Past this many letters, in all or in its first line, a title is set a size down, so the pictures stay in view. */
const LONG_TITLE = 40;
const LONG_FIRST_LINE = 24;
const LONG_WORD = 10;

export const pickTiles = (...groups: HeadTile[][]): HeadTile[] =>
  groups.flat().filter((it, k, all) => all.findIndex((o) => o.src === it.src) === k).slice(0, TILES);

const mediaTile = (renderLabel: string) => (m: ServiceMedia): HeadTile =>
  ({ src: m.still, look: 'photo', video: m.video, tag: m.tag === 'render' ? renderLabel : undefined });

/** A service's own pictures: its key image (unless its clip shows the same scene), its footage, its finished jobs. */
export function serviceTiles(service: string, renderLabel: string): HeadTile[] {
  const cover = serviceCover[service];
  const footage = (serviceMedia[service] ?? []).map(mediaTile(renderLabel));
  return [
    ...(cover && !(cover.twin && footage.length) ? [{ src: cover.src, look: cover.look, tag: cover.render ? renderLabel : undefined }] : []),
    ...footage,
    ...jobs.filter((j) => j.service === service).map((j): HeadTile => ({ src: j.photos[0], look: j.look })),
  ];
}

/** The pictures of what one range holds: its types, then its catalogue pieces. */
export const rangeTiles = (service: string, range: string, renderLabel: string): HeadTile[] => [
  ...(ranges[`${service}/${range}`]?.types ?? []).flatMap((t): HeadTile[] => {
    const photo = rangePhotos[`${service}/${t.slug}`];
    return photo ? [{ src: photo.src, look: 'photo', tag: photo.render ? renderLabel : undefined }] : [];
  }),
  ...(subCategoryProducts[`${service}/${range}`] ?? []).map((p): HeadTile => ({ src: p.image, look: p.look ?? 'object' })),
];

/** A range's page leads with its own photos and clips where it has them, then the range itself, then its service (the same photos follow straight below, so not all four). */
export function rangeHead(service: string, range: string, renderLabel: string): HeadTile[] {
  const own = rangeTiles(service, range, renderLabel);
  const siblings = (subCategories[service] ?? []).filter((r) => r !== range).flatMap((r) => rangeTiles(service, r, renderLabel));
  const gallery = (rangeMedia[`${service}/${range}`] ?? []).map(mediaTile(renderLabel));
  return pickTiles(gallery, own.slice(0, 1), serviceTiles(service, renderLabel), own.slice(1), siblings);
}

/** A finished job's row: its own photos, and where it has fewer than four, pictures from its service, each tagged as
    an illustration (some are stock photos) or a render, so nobody takes them for this job or another finished one. */
export function jobHead(job: Job, labels: { sample: string; illustration: string; render: string }): HeadTile[] {
  const own = job.photos.map((src, i): HeadTile => ({ src, look: job.look, tag: job.sample && i === 0 ? labels.sample : undefined }));
  const others = [...serviceTiles(job.service, labels.render), ...(subCategories[job.service] ?? []).flatMap((r) => rangeTiles(job.service, r, labels.render))];
  return pickTiles(own, others.map((t) => ({ ...t, tag: t.tag ?? labels.illustration, quiet: true })));
}

/** Classes that keep a title's height alike from page to page. */
export function titleSize(lines: string[]): string {
  const text = lines.join(' ');
  return `${text.length > LONG_TITLE || lines[0].length > LONG_FIRST_LINE ? ' is-wordy' : ''}${text.split(/\s+/).some((w) => w.length >= LONG_WORD) ? ' is-long' : ''}`;
}
