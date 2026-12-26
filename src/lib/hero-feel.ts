/* What the hand feels while the home hero's story is scrolled on a phone that can vibrate (src/scripts/agency/hero-feel.js):
   the sheet rips off, thread by thread with the finger, and lands with a soft tap. */
import { FIRST, lastOf, type StoryPart } from '../data/hero-frames.ts';
import { FLIGHTS } from './hero-scroll.ts';

/** One rip, a pulse for each frame it takes, in milliseconds: a hard snag, uneven threads, the last one letting go.
    Phones only know on and off, so a longer pulse is what feels stronger: below some 25 the motor hardly gets going. */
export const RIP: readonly number[] = [60, 30, 45, 25, 50, 30, 40, 90];
const TAP = 35;

/** Where the sheet comes off something: the printer, the flagpole, the booth, the LED board. */
const RIPS: readonly StoryPart[] = ['fall', 'go', 'peel', 'drop'];

/** What each frame feels like; most feel like nothing. The sheet lands at the end of each flight; at the very end the lid comes off. */
const FELT: ReadonlyMap<number, number> = new Map([
  ...[...FLIGHTS.map(lastOf), FIRST.open].map((frame) => [frame, TAP] as const),
  ...RIPS.flatMap((part) => RIP.map((ms, i) => [FIRST[part] + i, ms] as const)),
]);

/** More frames than this at once is the page jumping, not a finger. */
const JUMP = 40;

/** The pulses passed on the way from one frame to a later one. Scrolling back feels like nothing: a sheet does not un-rip. */
export function teeth(from: number, to: number): number[] {
  if (to <= from || to - from > JUMP) return [];
  return Array.from({ length: to - from }, (_, i) => FELT.get(from + 1 + i)).filter((ms) => ms !== undefined);
}

/** Still for this long between two pulses, or they run into one buzz. */
const GAP = 25;
/** The most pulses at once: after a fast flick the phone must not go on ripping when the sheet is long gone. With the gaps
    that makes nine steps; browsers may drop what comes after the tenth. */
const MOST = 5;

/** Pulses as the browser wants them: on, off, on... Too many keep the first, which is the snag, and the last ones. */
export function pattern(pulses: readonly number[]): number[] {
  const kept = pulses.length > MOST ? [pulses[0], ...pulses.slice(1 - MOST)] : pulses;
  return kept.flatMap((ms, i) => (i ? [GAP, ms] : [ms]));
}

/** Plays what the story passes. A new vibration cuts off the one before it, so pulses wait until the phone is still again. */
export function feeler(vibrate: (pulses: number[]) => void) {
  let waiting: readonly number[] = [];
  let busyUntil = 0;
  let clock = 0;
  return {
    passed(from: number, to: number): void { waiting = [...waiting, ...teeth(from, to)]; },
    /** Call it for every frame the browser draws; `now` in milliseconds. */
    beat(now: number): void {
      clock = now;
      if (!waiting.length || now < busyUntil) return;
      const next = pattern(waiting);
      waiting = [];
      busyUntil = now + next.reduce((a, b) => a + b, GAP);
      vibrate(next);
    },
    /** Forgets what is waiting, and stops the phone if it is in the middle of something. */
    still(): void {
      waiting = [];
      if (clock >= busyUntil) return;
      busyUntil = 0;
      vibrate([0]);
    },
  };
}
