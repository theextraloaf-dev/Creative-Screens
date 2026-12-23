/* Finished jobs, from content/work.json (edited in the admin). A job with `sample: true` is a placeholder and shows a
   "Sample" tag. `look` says how a card frames its image: a photo fills the card; an object (catalogue cut-out on white)
   sits whole on paper. This file is imported in the browser (WorksGrid), so it must not import the other content. */
import work from '../../content/work.json' with { type: 'json' };
import type { Work } from '../../content/schema.ts';

export type Locale = 'en' | 'ar';
export type Look = 'photo' | 'object';
export interface JobCopy { title: string; client: string; place: string; line: string }
export interface Job { slug: string; service: string; year: number; sample: boolean; look: Look; photos: string[]; en: JobCopy; ar: JobCopy }

const copy = (w: Work, l: Locale): JobCopy => ({ title: w.title[l], client: w.client[l], place: w.place[l], line: w.line[l] });

export const jobs: Job[] = (work as Work[]).map((w) => ({
  slug: w.slug, service: w.service, year: w.year, sample: w.sample, look: w.look, photos: w.photos, en: copy(w, 'en'), ar: copy(w, 'ar'),
}));
