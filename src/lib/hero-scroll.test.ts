import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import crops from '../data/hero-crops.json' with { type: 'json' };
import { BEYOND, COUNT, FINISH, FIRST, FRAMES, HERO_SIZE, LIT, PARTS, REST, frameSrc, lastOf, stillSrc, type HeroStill } from '../data/hero-frames.ts';
import { REACH, SCENE_AT, STORY, backdrop, driveOn, framesAround, heroAt, nearestLoaded, nextToLoad, wave } from './hero-scroll.ts';

const steps = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n);

test('the story opens on the printer and ends on the open gift box', () => {
  assert.deepEqual(heroAt(0), { frame: 0, pan: 0, act: 0 });
  assert.deepEqual(heroAt(1), { frame: FRAMES - 1, pan: 5, act: 5 });
});

test('scrolling down only ever moves the story forward, a frame at a time but for the waving flag', () => {
  let before = heroAt(0);
  for (const p of steps(6000)) {
    const now = heroAt(p);
    const step = now.frame - before.frame;
    assert.ok(step >= 0 && (step <= 1 || (before.frame === FIRST.wave && now.frame <= FIRST.go + 1)), `frame at ${p}: ${before.frame} to ${now.frame}`);
    for (const k of ['pan', 'act'] as const) assert.ok(now[k] >= before[k], `${k} at ${p}`);
    assert.ok(now.act - before.act <= 1, `act at ${p}`);
    before = now;
  }
});

test('the places only change while the sheet is in the air', () => {
  const flying = (f: number): boolean => (['fall', 'fly', 'go', 'raise', 'down'] as const).some((p) => f >= FIRST[p] - 1 && f <= lastOf(p) + 1);
  for (const p of steps(2000)) {
    const { frame, pan } = heroAt(p);
    if (!flying(frame) && frame !== FIRST.wave) assert.ok(Number.isInteger(pan), `pan ${pan} at frame ${frame}`);
  }
});

test('each scene has a place to jump to, where its words are up and its place fills the screen', () => {
  assert.equal(SCENE_AT.length, 6);
  SCENE_AT.forEach((p, i) => {
    const { act, pan } = heroAt(p);
    assert.deepEqual([act, pan], [i, i], `scene ${i + 1}`);
  });
  assert.equal(heroAt(SCENE_AT[1]).frame, REST.wrap);
  assert.equal(heroAt(SCENE_AT[4]).frame, lastOf('drop'), 'the screen is clear');
});

test('the LED board comes on once it fills the screen, while the sheet is being pulled off it', () => {
  assert.ok(LIT > FIRST.drop && LIT <= FIRST.drop + COUNT.drop / 4, String(LIT));
  const on = steps(4000).find((p) => heroAt(p).frame >= LIT) ?? 0;
  assert.deepEqual([heroAt(on).pan, heroAt(on).act], [4, 4]);
  assert.ok((SCENE_AT[4] - on) * STORY > 0.2, 'and there is time to look at it');
});

test('the scroll holds on the dark board before the sheet comes off it, and the reveal is not rushed', () => {
  const screens = (from: number, to: number): number => {
    const at = steps(6000).filter((p) => { const { frame } = heroAt(p); return frame >= from && frame <= to; });
    return (at[at.length - 1] - at[0]) * STORY;
  };
  const landed = lastOf('raise');
  assert.ok(screens(landed, landed) >= 0.5, `only ${screens(landed, landed).toFixed(2)} of a screen to read it`);
  assert.ok(screens(FIRST.drop, lastOf('drop') - 1) >= 0.4, 'the sheet leaves at an easy pace');
});

test('once past the flag, scrolling moves the sheet on at once', () => {
  const still = steps(4000).filter((p) => { const { frame } = heroAt(p); return frame >= FIRST.wave && frame < FIRST.go; });
  assert.ok((still[still.length - 1] - still[0]) * STORY < 0.4, 'the wave takes its third of a screen and no more');
});

test('the story is over in about eight and a half screens, so what we make is never far', () => assert.ok(STORY < 8.6 && STORY > 7, String(STORY)));

test('the van drives off before the page pans to the flag, a good part of a screen of scrolling after its words', () => {
  const driving = steps(4000).filter((p) => { const { frame } = heroAt(p); return frame >= FIRST.drive && frame <= lastOf('drive'); });
  assert.ok(driving.length > 0);
  for (const p of driving) assert.deepEqual([Math.round(heroAt(p).pan), heroAt(p).act], [1, 1]);
  assert.ok((driving[driving.length - 1] - driving[0]) * STORY > 0.8, 'slow enough to watch the wheels turn');
});

test('the van always clears the screen edge: where the page goes on past the picture it is slid on too', () => {
  const last = lastOf('drive');
  assert.equal(driveOn(last, 1920, 2040), 0, 'already past the edge');
  assert.equal(driveOn(last, 2477, 2040), 437, 'its last bit of shadow is just off the page');
  assert.equal(driveOn(FIRST.drive - 1, 2477, 2040), 0, 'it stands still until it drives');
  assert.equal(driveOn(FIRST.fly, 2477, 2040), 0, 'and the sheet after it is where it was drawn');
  const way = Array.from({ length: COUNT.drive }, (_, i) => driveOn(FIRST.drive + i, 2477, 2040));
  way.forEach((x, i) => assert.ok(x > (way[i - 1] ?? 0), `on and on, never back: ${i}`));
});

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

test('the renderer and the page agree on how the van is drawn', () => {
  const [, beyond, finish] = fs.readFileSync('3d/hero/render.py', 'utf8').match(/^AWAY, BEYOND, FINISH = .*, (\d+), (\d+)$/m) ?? [];
  assert.deepEqual([Number(beyond), Number(finish)], [BEYOND, FINISH]);
  for (const kind of ['wide', 'tall'] as const) {
    const [x, , w] = crops[kind][lastOf('drive')];
    assert.ok(x > HERO_SIZE[kind].width / 2 && w > 100, `${kind}: the van is still drawn as it leaves, far to the right: ${x}, ${w}`);
  }
});

test('every picture the hero asks for is there, in both shapes, and each set stays light', () => {
  assert.equal(PARTS.reduce((n, p) => n + COUNT[p], 0), FRAMES);
  const stills: HeroStill[] = ['printer', 'parked', 'van', 'hills', 'flag', 'hall', 'stand', 'board', 'shine', 'box', 'open'];
  const size = (f: string): number => fs.statSync(`public${f.split('?')[0]}`).size;
  assert.ok(FINISH < COUNT.wrap);
  for (const kind of ['wide', 'tall'] as const) {
    for (const s of [...stills, ...Object.values(REST)]) for (const sharp of [false, true]) assert.ok(size(stillSrc(kind, s, sharp)) > 0);
    const frames = Array.from({ length: FRAMES }, (_, n) => size(frameSrc(kind, n)));
    const mb = frames.reduce((a, b) => a + b, 0) / 1e6;
    assert.ok(mb < (kind === 'wide' ? 7.5 : 5.5), `${kind}: ${mb.toFixed(1)} MB`);
    assert.equal(crops[kind].length, FRAMES);
    const { width, height } = HERO_SIZE[kind];
    crops[kind].forEach(([x, y, w, h], n) => {
      const right = n >= FIRST.drive && n <= lastOf('drive') ? width + BEYOND : width;      // only the van goes on past the picture
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= right && y + h <= height, `${kind} ${n}`);
    });
  }
});

test('what is drawn whole has nothing behind it, and until it has arrived the place is not left empty', () => {
  const bare = FIRST.build - 1;
  assert.equal(backdrop(FIRST.build, FIRST.build), FIRST.build, 'the stand is drawn, so its empty platform goes');
  for (let n = FIRST.build; n <= lastOf('build'); n++) assert.equal(backdrop(null, n), bare, `frame ${n} has not arrived: the empty platform stays`);
  assert.equal(backdrop(null, FIRST.peel), FIRST.peel, 'the finished stand is a still');
  assert.equal(backdrop(null, REST.wrap), FIRST.drive - FINISH - 1, 'the plain van stays until the finished one has arrived');
  assert.equal(backdrop(null, 3), 3);
  assert.equal(backdrop(5, 9), 5, 'the pictures go with the frame that is drawn, not with the one on its way');
});
