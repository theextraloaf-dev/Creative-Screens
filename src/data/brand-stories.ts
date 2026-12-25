/* Why to choose each gift brand, for its page (/brands/<slug>/): the photos under its title, three or four reasons and,
   where the brand has them, the collections it is known for: src/data/brand-stories.json. The facts and the pictures come
   from the brand's page on our supplier's site and its catalogue: docs/stock-photo-shortlist.md. */
import list from './brand-stories.json' with { type: 'json' };
import type { Bi } from './brands.ts';

/** `image`: a picture in the brand's own folder; `item`: a catalogue piece, cut out on white */
export interface StoryCard { title: Bi; text: Bi; image?: string; item?: string; look?: string }
export interface BrandStory { photos: string[]; reasons: StoryCard[]; collection: StoryCard[] }

const stories: Readonly<Record<string, BrandStory>> = list;

export function brandStory(slug: string): BrandStory {
  const story = stories[slug];
  if (!story) throw new Error(`No story for the brand "${slug}" in src/data/brand-stories.json`);
  return story;
}

const own = (slug: string, name: string): string => `/gifts/brands/${slug}/${name}.webp`;
export const brandPhotos = (slug: string): string[] => brandStory(slug).photos.map((name) => own(slug, name));

export const cardImage = (slug: string, card: StoryCard): string =>
  (card.item ? `/gifts/items/${card.item}.webp` : own(slug, card.image ?? ''));
/** a photo fills its frame; a piece on white is shown whole */
export const cardLook = (card: StoryCard): 'photo' | 'object' => (card.item || card.look === 'object' ? 'object' : 'photo');
