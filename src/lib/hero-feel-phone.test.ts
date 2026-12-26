/* The browser's side of the story's vibrations (src/scripts/agency/hero-feel.js), run against a pretend phone. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { afterEach, test } from 'node:test';
import { FIRST, HERO_PHONE } from '../data/hero-frames.ts';
import { heroFeel } from '../scripts/agency/hero-feel.js';
import { RIP, pattern } from './hero-feel.ts';

const NAMES = ['navigator', 'document', 'matchMedia', 'sessionStorage', 'addEventListener', 'removeEventListener'] as const;
const before = NAMES.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
afterEach(() => before.forEach(([name, own]) => (own ? Object.defineProperty(globalThis, name, own) : Reflect.deleteProperty(globalThis, name))));

/** One page on a phone: what it was told to vibrate, and ways to touch it. */
function phone({ vibrates = true, small = true, tapped = false, saved = new Map<string, string>() } = {}) {
  const felt: (number | number[])[] = [];
  const seen = { active: tapped };
  const on = new EventTarget();
  const attributes = new Map([['aria-pressed', 'false']]);
  const button = {
    hidden: true,
    contains: (el: unknown) => el === button,
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: unknown) => { attributes.set(name, String(value)); },
  };
  const fakes = {
    navigator: { ...(vibrates && { vibrate: (p: number | number[]) => felt.push(p) }), userActivation: { get hasBeenActive() { return seen.active; } } },
    document: on,
    matchMedia: (query: string) => ({ matches: query === HERO_PHONE && small }),
    sessionStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v), removeItem: (k: string) => saved.delete(k) },
    addEventListener: on.addEventListener.bind(on),
    removeEventListener: on.removeEventListener.bind(on),
  };
  Object.entries(fakes).forEach(([name, value]) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }));
  const hand = heroFeel({ querySelector: () => button });
  let now = 0;
  return {
    felt, hand, button, saved,
    pressed: () => attributes.get('aria-pressed'),
    swipe: () => on.dispatchEvent(new Event('touchmove')),
    /** a tap is what lets a page vibrate, and it ends in a click */
    tap(target: unknown = null) {
      seen.active = true;
      on.dispatchEvent(Object.defineProperty(new Event('click'), 'target', { value: target }));
    },
    unlock() { seen.active = true; },
    /** scrolls the story over its first rip, one frame at a time */
    rip() {
      RIP.forEach((_, i) => { hand.passed(FIRST.fall - 1 + i, FIRST.fall + i); hand.beat((now += 100)); });
      return felt.splice(0).flat();
    },
  };
}

test('swiping over the rip is felt, once the page has been tapped', () => {
  const p = phone();
  p.swipe();
  assert.deepEqual(p.rip(), [], 'Chrome would refuse, and complain');
  p.tap();
  p.swipe();
  assert.deepEqual(p.rip(), [...RIP]);
});

test('the button shows where the page can vibrate, gives a taste when tapped, and stops it when tapped again', () => {
  const p = phone();
  assert.equal(p.button.hidden, false);
  assert.equal(p.pressed(), 'false');
  p.tap(p.button);
  assert.equal(p.pressed(), 'true');
  assert.deepEqual(p.felt.splice(0), [pattern(RIP)]);
  p.tap(p.button);
  assert.equal(p.pressed(), 'false');
  assert.deepEqual(p.felt.splice(0), [0], 'at once');
  p.swipe();
  assert.deepEqual(p.rip(), []);
});

test('turned off, it stays off for the rest of the visit, until the button is tapped again', () => {
  const first = phone();
  first.tap(first.button);
  first.tap(first.button);
  const next = phone({ saved: first.saved });
  next.tap();
  next.swipe();
  assert.equal(next.pressed(), 'false');
  assert.deepEqual(next.rip(), []);
  next.tap(next.button);
  next.felt.splice(0);
  next.swipe();
  assert.deepEqual(next.rip(), [...RIP]);
  const after = phone({ saved: next.saved, tapped: true });
  after.swipe();
  assert.deepEqual(after.rip(), [...RIP]);
});

test('a link that scrolls the page past the rip is not felt', () => {
  const p = phone({ tapped: true });
  p.swipe();
  p.tap();
  assert.deepEqual(p.rip(), []);
  p.swipe();
  p.hand.still(); // the page was laid out anew, as when the phone is turned
  assert.deepEqual(p.rip(), []);
});

test('the button never says off while the phone vibrates', () => {
  const p = phone();
  p.unlock(); // by something other than a click, such as a long press
  p.swipe();
  assert.deepEqual(p.rip(), [...RIP]);
  assert.equal(p.pressed(), 'true');
});

test('a screen that has no room for the button does not vibrate either', () => {
  const p = phone({ small: false, tapped: true });
  p.swipe();
  assert.deepEqual(p.rip(), []);
  assert.ok(fs.readFileSync('src/styles/agency/hero.css', 'utf8').includes(`@media ${HERO_PHONE} {`), 'hero.css shows it by the same query');
});

test('without vibration, as on an iPhone, the button stays hidden and nothing listens', () => {
  const p = phone({ vibrates: false });
  p.tap(p.button);
  p.swipe();
  assert.deepEqual(p.rip(), []);
  assert.deepEqual([p.button.hidden, p.pressed()], [true, 'false']);
});

test('when the story ends its run, the button goes and nothing is felt any more', () => {
  const p = phone({ tapped: true });
  p.swipe();
  p.hand.stop();
  p.swipe();
  assert.deepEqual(p.rip(), []);
  assert.equal(p.button.hidden, true);
});

test('the story tells it each frame that passes, and each beat of the clock', () => {
  const story = fs.readFileSync('src/scripts/agency/hero.js', 'utf8');
  assert.match(story, /const before = state\.frame;\s*state = heroAt\(progress\);\s*hand\.passed\(before, state\.frame\);/);
  assert.match(story, /const tick = \(time, delta\) => \{[^}]*hand\.beat\(time \* 1000\);/);
  assert.match(story, /gsap\.ticker\.add\(tick\)/);
});
