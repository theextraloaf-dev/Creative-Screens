import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import crops from '../data/hero-crops.json' with { type: 'json' };
import { COUNT, FIRST, FRAMES, HERO_SIZE, PARTS, REST, frameSrc, lastOf, stillSrc, type HeroStill } from '../data/hero-frames.ts';
import { REACH, SCENE_AT, STORY, framesAround, heroAt, nearestLoaded, nextToLoad, wave } from './hero-scroll.ts';

const steps = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n);

test('the story opens on the printer and ends on the open gift box', () => {
  assert.deepEqual(heroAt(0), { frame: 0, pan: 0, dark: 0, act: 0 });
  assert.deepEqual(heroAt(1), { frame: FRAMES - 1, pan: 4, dark: 1, act: 5 });
});

test('scrolling down only ever moves the story forward, a frame at a time but for the waving flag', () => {
  let before = heroAt(0);
  for (const p of steps(6000)) {
    const now = heroAt(p);
    const step = now.frame - before.frame;
    assert.ok(step >= 0 && (step <= 1 || (before.frame === FIRST.wave && now.frame <= FIRST.go + 1)), `frame at ${p}: ${before.frame} to ${now.frame}`);
    for (const k of ['pan', 'dark', 'act'] as const) assert.ok(now[k] >= before[k], `${k} at ${p}`);
    assert.ok(now.act - before.act <= 1, `act at ${p}`);
    before = now;
  }
});

test('the places only change while the sheet is in the air, and the lights only on the stand', () => {
  const flying = (f: number): boolean => (['fall', 'fly', 'go', 'down'] as const).some((p) => f >= FIRST[p] - 1 && f <= lastOf(p) + 1);
  for (const p of steps(2000)) {
    const { frame, pan, dark } = heroAt(p);
    if (!flying(frame) && frame !== FIRST.wave) assert.ok(Number.isInteger(pan), `pan ${pan} at frame ${frame}`);
    if (dark > 0 && dark < 1) assert.equal(pan, 3);
  }
});

test('each scene has a place to jump to, where its words are up and its place fills the screen', () => {
  const places = [0, 1, 2, 3, 3, 4];
  assert.equal(SCENE_AT.length, 6);
  SCENE_AT.forEach((p, i) => {
    const { act, pan, dark } = heroAt(p);
    assert.deepEqual([act, pan], [i, places[i]], `scene ${i + 1}`);
    assert.equal(dark, i > 3 ? 1 : 0);
  });
  assert.equal(heroAt(SCENE_AT[1]).frame, REST.wrap);
  assert.equal(heroAt(SCENE_AT[4]).frame, lastOf('drop'), 'the screen is clear');
});

test('once past the flag, scrolling moves the sheet on at once', () => {
  const still = steps(4000).filter((p) => { const { frame } = heroAt(p); return frame >= FIRST.wave && frame < FIRST.go; });
  assert.ok((still[still.length - 1] - still[0]) * STORY < 0.56, 'the wave takes its half screen and no more');
});

test('the story is under ten screens long', () => assert.ok(STORY < 10.3 && STORY > 7, String(STORY)));

test('odd progress is safe', () => {
  assert.deepEqual(heroAt(-1), heroAt(0));
  assert.deepEqual(heroAt(4), heroAt(1));
  assert.deepEqual(heroAt(Number.NaN), heroAt(0));
});

test('the flag waves by the clock while the scroll rests on it, and goes round', () => {
  assert.deepEqual(wave(null, FIRST.wave, 0), { phase: 0, frame: FIRST.wave });
  let s = wave(null, FIRST.wave, 0);
  const seen = new Set<number>();
  for (let i = 0; i < 300; i++) { s = wave(s.phase, FIRST.wave, 1 / 60); seen.add(s.frame); }
  assert.equal(seen.size, COUNT.wave);
  assert.ok([...seen].every((f) => f >= FIRST.wave && f <= lastOf('wave')));
});

test('leaving the flag, the wave runs on to where the next frames join it, and is dropped if the scroll is far past', () => {
  let s = wave(5, FIRST.go, 1 / 60);
  assert.ok(s.phase !== null && s.phase > 5, 'still finishing');
  for (let i = 0; i < 40 && s.phase !== null; i++) s = wave(s.phase, FIRST.go, 1 / 60);
  assert.deepEqual(s, { phase: null, frame: FIRST.go });
  assert.deepEqual(wave(5, 0, 1 / 60), { phase: null, frame: 0 });
  assert.deepEqual(wave(null, 12, 1 / 60), { phase: null, frame: 12 });
});

test('frames load round where the visitor is: the one on show, then thinly ahead, then the gaps, and not the far end', () => {
  const done = new Set<number>();
  const order: number[] = [];
  for (let n = nextToLoad(0, (k) => done.has(k), FRAMES); n >= 0; n = nextToLoad(0, (k) => done.has(k), FRAMES)) { done.add(n); order.push(n); }
  assert.equal(order[0], 0);
  assert.equal(new Set(order).size, order.length);
  assert.ok(order.slice(1, 5).every((n) => n % 8 === 0), 'thinly first');
  assert.ok(Math.max(...order) < FIRST.wave, 'later scenes wait');
  assert.equal(nextToLoad(200, (k) => done.has(k), FRAMES), 200);
  assert.equal(nextToLoad(0, () => true, FRAMES), -1);
});

test('a frame that has not arrived falls back to the nearest that has, but never one from another part of the story', () => {
  const has = new Set([0, 8, 16]);
  const at = (f: number): number => nearestLoaded(f, (n) => has.has(n), FRAMES);
  assert.deepEqual([at(8), at(10), at(15), at(16 + REACH), at(60)], [8, 8, 16, 16, -1]);
  assert.deepEqual(framesAround(10, 2, FRAMES), [10, 11, 9, 12, 8]);
  assert.deepEqual(framesAround(FRAMES - 1, 2, FRAMES), [FRAMES - 1, FRAMES - 2, FRAMES - 3]);
});

test('every picture the hero asks for is there, in both shapes, and each set stays light', () => {
  assert.equal(PARTS.reduce((n, p) => n + COUNT[p], 0), FRAMES);
  const stills: HeroStill[] = ['printer', 'parked', 'van', 'flag', 'hall', 'stand', 'shine', 'box', 'open'];
  const size = (f: string): number => fs.statSync(`public${f}`).size;
  for (const kind of ['wide', 'tall'] as const) {
    for (const s of [...stills, ...Object.values(REST)]) for (const sharp of [false, true]) assert.ok(size(stillSrc(kind, s, sharp)) > 0);
    const frames = Array.from({ length: FRAMES }, (_, n) => size(frameSrc(kind, n)));
    const mb = frames.reduce((a, b) => a + b, 0) / 1e6;
    assert.ok(mb < (kind === 'wide' ? 7.5 : 5.5), `${kind}: ${mb.toFixed(1)} MB`);
    assert.equal(crops[kind].length, FRAMES);
    for (const [x, y, w, h] of crops[kind]) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= HERO_SIZE[kind].width && y + h <= HERO_SIZE[kind].height);
  }
});
