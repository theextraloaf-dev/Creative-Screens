import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newSlug } from '../../content/slugs.ts';
import { imageUrl } from '../src/api.ts';
import { fitWithin, seeThrough } from '../src/image.ts';
import { linkTo, pageOf, summary } from '../src/kinds.ts';
import { move, removeAt, replaceAt } from '../src/lists.ts';
import { parse } from '../src/route.ts';

test('list edits return new lists', () => {
  const list = ['a', 'b', 'c'];
  assert.deepEqual(move(list, 2, 0), ['c', 'a', 'b']);
  assert.deepEqual(move(list, 0, 1), ['b', 'a', 'c']);
  assert.deepEqual(move(list, 0, -1), list);
  assert.deepEqual([removeAt(list, 1), replaceAt(list, 1, 'x')], [['a', 'c'], ['a', 'x', 'c']]);
  assert.deepEqual(list, ['a', 'b', 'c']);
});

test('photos shrink to fit, keep their shape, and are never enlarged', () => {
  assert.deepEqual(fitWithin(4000, 3000), { w: 1600, h: 1200 });
  assert.deepEqual(fitWithin(800, 600), { w: 800, h: 600 });
  assert.deepEqual(fitWithin(10_000, 2), { w: 1600, h: 1 });
});

test('see-through pictures are recognised', () => {
  assert.equal(seeThrough(new Uint8ClampedArray([0, 0, 0, 255, 9, 9, 9, 255])), false);
  assert.equal(seeThrough(new Uint8ClampedArray([0, 0, 0, 255, 9, 9, 9, 0])), true);
});

test('an item called New does not take the address of the add form', () => {
  assert.equal(newSlug('clients', { slug: '', visible: true, name: { en: 'New', ar: '' }, logo: '' }, new Set()), 'new-2');
});

test('a list says what is inside each item', () => {
  const range = (en: string) => ({ slug: en, name: { en, ar: '' }, intro: { en: '', ar: '' }, types: [], products: [] });
  const service = (names: string[]) => ({ slug: 's', visible: true, name: { en: 'S', ar: '' }, line: { en: '', ar: '' }, gallery: [], ranges: names.map(range) });
  const content = { services: [] } as unknown as Parameters<typeof summary>[2];
  assert.equal(summary('services', service(['A', 'B', 'C', 'D', 'E']), content), 'A, B and 3 more');
  assert.equal(summary('services', service(['A', 'B', 'C']), content), 'A, B, C');
  assert.equal(summary('services', service([]), content), 'No ranges yet');
});

test('addresses go there and back', () => {
  assert.deepEqual(parse(linkTo('services', 'signage', 2)), { screen: 'services', id: 'signage', sub: '2' });
  assert.deepEqual(parse(linkTo('home', 'main')), { screen: 'home' });
  assert.deepEqual(parse(''), { screen: 'overview' });
  assert.deepEqual(parse('#/work/%E0%A4%A'), { screen: 'work' });
  assert.equal(pageOf('work', 'x'), '/work/x/');
  assert.equal(imageUrl('/media/a.webp'), '/media/a.webp');
  assert.equal(imageUrl('/gifts/cap.webp'), '/site/gifts/cap.webp');
});
