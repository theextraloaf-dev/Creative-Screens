/* The picture shown when a link to a page is shared: each service, range and gift brand shares its own. The files
   (public/img/share/, 1200×630 JPEG, as chat apps do not all read WebP) are made before every build by
   scripts/share-pictures.mjs, so a picture changed in the admin is followed. */
import { brandArt, brands } from '../data/brands.ts';
import { rangePhotos } from '../data/range-photos.ts';
import { rangeCovers, rangeMedia, serviceCover } from '../data/service-media.ts';
import { ONE_PAGE } from '../data/service-pages.ts';
import { allServices } from '../data/services.ts';

export const DEFAULT_SHARE = '/img/share.jpg';

/** `path`: the page's English address; `src`: the picture it is made from; `file`: where it is put; `group`: one of our
    own pictures of several products, to be cut so that none loses its top */
export interface SharePicture { path: string; src: string; file: string; group: boolean }

const GROUPS = /^\/gifts\/(groups|brands)\//;

const picture = (path: string, src: string | undefined): SharePicture[] =>
  (src ? [{ path, src, group: GROUPS.test(src), file: `/img/share/${path.split('/').filter(Boolean).join('-')}.jpg` }] : []);

export function sharePictures(): SharePicture[] {
  const services = allServices.flatMap((s) => {
    const cover = serviceCover[s.slug]?.src;
    const ranges = ONE_PAGE.has(s.slug) ? [] : s.ranges.flatMap((r) => {
      const key = `${s.slug}/${r.slug}`;
      const own = rangeCovers[key] ?? rangeMedia[key]?.[0]?.still ?? r.types.map((t) => rangePhotos[`${s.slug}/${t.slug}`]?.src).find(Boolean);
      return picture(`/services/${key}/`, own ?? cover);
    });
    return [...picture(`/services/${s.slug}/`, cover), ...ranges];
  });
  return [...services, ...brands.flatMap((b) => picture(`/brands/${b.slug}/`, brandArt(b.slug)))];
}

const byPath = new Map(sharePictures().map((p) => [p.path, p.file]));

/** What the page at this English address shares: its own picture, or the company's. */
export const shareImage = (path: string): string => byPath.get(path) ?? DEFAULT_SHARE;
