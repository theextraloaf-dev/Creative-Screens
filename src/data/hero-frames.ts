/* The home hero's pictures (public/hero/, rendered by 3d/hero/render.py): one lime sheet as numbered frames with clear
   backgrounds, over still pictures of the six places it goes. Two sets: wide screens, and phones and upright tablets.
   hero-story.json holds how many frames each part of the story has (render.py reads it too); hero-crops.json, written by
   3d/hero/pack.py, where on the picture each cropped frame belongs. */
import story from './hero-story.json' with { type: 'json' };

export type HeroKind = 'wide' | 'tall';
export type StoryPart = keyof typeof story;
export type HeroStill = 'printer' | 'parked' | 'van' | 'hills' | 'flag' | 'hall' | 'stand' | 'board' | 'shine' | 'box' | 'open';

export const PARTS = Object.keys(story) as StoryPart[];
export const COUNT: Readonly<Record<StoryPart, number>> = story;
/** Each part's first frame. */
export const FIRST = Object.fromEntries(PARTS.map((p, i) => [p, PARTS.slice(0, i).reduce((n, q) => n + story[q], 0)])) as Record<StoryPart, number>;
export const FRAMES = PARTS.reduce((n, p) => n + story[p], 0);
/** The frame a part ends on. */
export const lastOf = (part: StoryPart): number => FIRST[part] + COUNT[part] - 1;

/** At the end of the wrap the van is drawn whole, for this many frames; before them only the sheet is, over the van's still.
    This and BEYOND are also in 3d/hero/render.py. */
export const FINISH = 9;
/** How many pixels further right than the picture the van's drive is drawn, for pages that go on past the picture. */
export const BEYOND = 900;

/** The LED board (scene 5) comes on at this frame, when the sheet has begun to lift off it. */
export const LIT = FIRST.drop + 2;

/** The frame each scene rests on, which is also its still sheet when there is no motion. Scene 5 rests on the lit board, without it. */
export const REST = { print: 0, wrap: lastOf('wrap'), fly: FIRST.wave, build: FIRST.peel, give: lastOf('open') } as const;

export const HERO_SIZE: Record<HeroKind, { width: number; height: number }> = {
  wide: { width: 1920, height: 1080 },
  tall: { width: 1120, height: 1820 },
};
/** The still pictures also come this much larger, for big and dense screens. */
export const SHARP = 1.5;
/** Screens that get the wide set and the side-by-side layout; the same query is in src/styles/agency/hero.css. */
export const HERO_WIDE = '(min-aspect-ratio: 8/5)';
/** Phones, upright or on their side: the story can be felt there, and hero.css has the same query for the button that
    turns it off. Not by `hover`: some phones claim to have it. */
export const HERO_PHONE = '(pointer: coarse) and (max-width: 767px), (pointer: coarse) and (max-height: 500px)';
/** How wide the picture lies on the page, for picking a size; from .ag-hero__shot in hero.css. */
export const HERO_SIZES: Record<HeroKind, string> = { wide: 'max(100vw, 165vh)', tall: '57vh' };

/** Raise this whenever the pictures are packed again: browsers keep them for a week, and old frames must not mix with new. */
const MADE = '?v=9';
const pad = (n: number): string => String(n).padStart(3, '0');
export const stillSrc = (kind: HeroKind, name: HeroStill | number, sharp = false): string =>
  `/hero/${kind}/${typeof name === 'number' ? `rest-${pad(name)}` : name}${sharp ? '-sharp' : ''}.webp${MADE}`;
export const frameSrc = (kind: HeroKind, n: number): string => `/hero/${kind}/${pad(n)}.avif${MADE}`;
