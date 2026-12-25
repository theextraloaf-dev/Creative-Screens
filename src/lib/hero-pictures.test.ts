/* The order the hero's pictures are fetched in, run on stand-in elements. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchInTurn, fetchPictures, holdNothingBack } from '../scripts/agency/hero-pictures.js';

interface FakeImage extends EventTarget { complete: boolean; loading: string; fetchPriority: string }

const picture = (name: string, still = false) => {
  const img: FakeImage = Object.assign(new EventTarget(), { complete: false, loading: 'lazy', fetchPriority: 'auto' });
  const classes = new Set<string>();
  return {
    name, still, img,
    classList: { add: (c: string) => classes.add(c) },
    querySelector: () => img,
    due: () => classes.has('is-due'),
    end: (how: 'load' | 'error') => { img.complete = true; img.dispatchEvent(new Event(how)); },
  };
};
type Fake = ReturnType<typeof picture>;
const scene = (...pictures: Fake[]) => ({ querySelectorAll: (which: string) => pictures.filter((p) => (which === '[data-rest]' ? p.still : which === 'picture' || !p.still)) });
const settle = () => new Promise((done) => { setTimeout(done, 0); });

const story = () => {
  const all = { print: picture('print'), printStill: picture('printStill', true), van: picture('van'), vanStill: picture('vanStill', true), hills: picture('hills'), flag: picture('flag'), flagStill: picture('flagStill', true) };
  return { all, scenes: [scene(all.print, all.printStill), scene(all.van, all.vanStill), scene(all.hills, all.flag, all.flagStill)], due: () => Object.values(all).filter((p) => p.due()).map((p) => p.name) };
};

test('each scene waits for the one before it, and a sharp still for the scene after its own', async () => {
  const { all, scenes, due } = story();
  const done = fetchInTurn(scenes);
  assert.deepEqual(due(), ['print']);
  assert.deepEqual([all.print.img.loading, all.print.img.fetchPriority], ['eager', 'low'], 'sharing the line with the frames');
  all.print.end('load'); await settle();
  assert.deepEqual(due(), ['print', 'van']);
  all.van.end('load'); await settle();
  assert.deepEqual(due(), ['print', 'printStill', 'van']);
  all.printStill.end('load'); await settle();
  assert.deepEqual(due(), ['print', 'printStill', 'van', 'hills', 'flag']);
  all.hills.end('load'); await settle();
  assert.ok(!all.vanStill.due(), 'the flag is still on its way');
  all.flag.end('load'); await settle();
  all.vanStill.end('load'); await settle();
  all.flagStill.end('load');
  await done;
  assert.equal(due().length, 7);
});

test('a reader who scrolls ahead does not stop the rest from coming', async () => {
  const { all, scenes, due } = story();
  void fetchInTurn(scenes);
  void fetchPictures(scenes[0]);
  void fetchPictures(scenes[1], { priority: 'high' });
  assert.equal(all.van.img.fetchPriority, 'high', 'needed before the frames');
  all.print.end('load'); all.van.end('load'); await settle();
  all.printStill.end('load'); await settle();
  assert.ok(due().includes('hills'));
});

test('a picture that fails does not hold up the ones after it', async () => {
  const { all, scenes, due } = story();
  void fetchInTurn(scenes);
  all.print.end('error'); await settle();
  assert.ok(due().includes('van'));
});

test('without the story every picture may show, and still loads only as it comes near', () => {
  const { all, scenes, due } = story();
  scenes.forEach((s) => holdNothingBack(s));
  assert.equal(due().length, 7);
  assert.equal(all.hills.img.loading, 'lazy');
});
