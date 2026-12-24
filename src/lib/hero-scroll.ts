/* The home hero's timing (Hero.tsx, src/scripts/agency/hero.js): how far the scroll is through the story decides which
   frame of the sheet shows, how far the page has panned, whether the lights are down and whose words are up. */
import { COUNT, FINISH, FIRST, FRAMES, REST, lastOf, type StoryPart } from '../data/hero-frames.ts';

export interface HeroState {
  frame: number;
  /** which place fills the screen, 0 to 4; in between while the sheet flies from one to the next */
  pan: number;
  /** 0: the stand by day; 1: its lights are down (scenes 4 and 5 are the same place) */
  dark: number;
  /** the scene whose words show, 0 to 5 */
  act: number;
}

/** The scroll in order, in screens: a part of the story to play, or a rest on the frame it ended with. */
const SCROLL: readonly (readonly [StoryPart | 'rest', number])[] = [
  ['feed', 0.8], ['fall', 0.55], ['wrap', 0.8], ['rest', 0.35],
  ['drive', 1], ['fly', 0.5], ['catch', 0.4], ['wave', 0.5],
  ['go', 0.5], ['build', 0.9], ['rest', 0.35],
  ['lights', 0.4], ['rest', 0.15], ['drop', 0.4], ['rest', 0.45],
  ['down', 0.55], ['box', 0.65], ['open', 0.8], ['rest', 0.35],
];
/** How many screens of scrolling the story takes. */
export const STORY = SCROLL.reduce((n, [, screens]) => n + screens, 0);

/** [scroll progress, frame], a straight line from each to the next. The flag waves on its own, so its part holds still. */
const KEYS = SCROLL.reduce<(readonly [number, number])[]>((keys, [part, screens]) => {
  const [p, f] = keys[keys.length - 1];
  const end = part === 'rest' ? f : part === 'wave' ? FIRST.wave : lastOf(part);
  // the flag's loop has played its own frames: the scroll picks up after them
  const after = part === 'wave' ? [[p + screens / STORY, FIRST.go - 1] as const] : [];
  return [...keys, [p + screens / STORY, end] as const, ...after];
}, [[0, 0]]);

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x || 0));
const smooth = (x: number): number => x * x * (3 - 2 * x);

function frameAt(progress: number): number {
  const i = KEYS.findIndex(([p]) => progress < p);
  if (i < 1) return i < 0 ? FRAMES - 1 : 0;
  const [p0, f0] = KEYS[i - 1], [p1, f1] = KEYS[i];
  return f0 + ((f1 - f0) * (progress - p0)) / (p1 - p0);
}

/** How far to slide the van on, in the picture's pixels, so that it always leaves by the screen's own edge. `edge`: where
    that is; `rear`: where the van's last frame begins. It gathers speed as the drawn van does (render.py). */
export function driveOn(frame: number, edge: number, rear: number): number {
  if (frame > lastOf('drive')) return 0;
  return Math.max(0, edge - rear) * clamp01((frame - FIRST.drive + 1) / COUNT.drive) ** 1.3;
}

const FLIGHTS = ['fall', 'fly', 'go', 'down'] as const;
/** The frame each scene's words come up at. */
const SAYS = [0, FIRST.wrap + 11, FIRST.catch + 5, FIRST.build + 12, FIRST.lights + 5, FIRST.box + 9];

export function heroAt(progress: number): HeroState {
  const at = frameAt(clamp01(progress));
  const pan = FLIGHTS.reduce((n, part) => n + smooth(clamp01((at - (FIRST[part] - 1)) / COUNT[part])), 0);
  const dark = clamp01((at - FIRST.lights) / (COUNT.lights - 1));
  const frame = Math.round(at);
  return { frame, pan, dark, act: SAYS.filter((f) => f <= frame).length - 1 };
}

/** Where in the scroll each scene is at its best: its links jump there. */
const BEST = [0, 4, 8, 11, 15, SCROLL.length];
export const SCENE_AT: readonly number[] = BEST.map((parts, i) => {
  const end = SCROLL.slice(0, parts).reduce((n, [, screens]) => n + screens, 0) / STORY;
  return i === 0 ? 0 : i === BEST.length - 1 ? 1 : end - 0.1 / STORY;
});

/** The flag waves by the clock, not the scroll: one second's worth of frames, round and round. */
export const WAVE_FPS = 14;
const isWave = (f: number): boolean => f >= FIRST.wave && f <= lastOf('wave');
/** Where the wave has got to: `phase` in frames. Asked to leave (the scroll has moved on), it hurries to the point where
    the loop meets the frames on either side of it, unless the scroll is already well past. */
export function wave(phase: number | null, frame: number, seconds: number): { phase: number | null; frame: number } {
  if (isWave(frame)) {
    const next = phase === null ? 0 : (phase + seconds * WAVE_FPS) % COUNT.wave;
    return { phase: next, frame: FIRST.wave + Math.floor(next) };
  }
  const near = frame >= FIRST.wave - 6 && frame <= lastOf('wave') + 6;
  if (phase === null || !near) return { phase: null, frame };
  const next = phase + seconds * WAVE_FPS * 5;
  return next >= COUNT.wave || phase === 0 ? { phase: null, frame } : { phase: next, frame: FIRST.wave + Math.floor(next) };
}

/** The frame whose still pictures lie behind the canvas. The finished van, and the stand while it is set up, are drawn
    whole with nothing behind them; until such a frame has arrived, what was there before stays: the plain van, the empty platform. */
export function backdrop(drawn: number | null, frame: number): number {
  if (drawn !== null) return drawn;
  if (frame <= REST.wrap) return Math.min(frame, FIRST.drive - FINISH - 1);
  return frame >= FIRST.build && frame <= lastOf('build') ? FIRST.build - 1 : frame;
}

/** How far a stand-in may be from the frame it stands in for: further off, the sheet would be in the wrong place. */
export const REACH = 8;
const AHEAD = 100;
const BEHIND = 24;
/** The next frame to fetch: this scene and the one after it, never the whole story at once. Every 8th comes first, then
    the gaps, so an early scroll already has something to show; the nearest go before the far. -1: nothing to do. */
export function nextToLoad(frame: number, done: (n: number) => boolean, count: number): number {
  let best = -1, least = Infinity;
  for (let n = Math.max(0, frame - BEHIND); n <= Math.min(count - 1, frame + AHEAD); n++) {
    if (done(n)) continue;
    const gap = n >= frame ? n - frame : (frame - n) * 3;
    const cost = gap + [8, 4, 2, 1].findIndex((s) => n % s === 0) * 30 - (n === frame ? 1000 : 0);
    if (cost < least) { least = cost; best = n; }
  }
  return best;
}

/** The frames within reach of this one, nearest first and those ahead before those behind. */
export function framesAround(frame: number, reach: number, count: number): number[] {
  const steps = Array.from({ length: reach }, (_, i) => [frame + i + 1, frame - i - 1]).flat();
  return [frame, ...steps].filter((n) => n >= 0 && n < count);
}

/** The frame itself, or the nearest one within reach that has arrived; -1: none. */
export function nearestLoaded(frame: number, has: (n: number) => boolean, count: number): number {
  return framesAround(frame, REACH, count).find(has) ?? -1;
}
