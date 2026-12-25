import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { publicPaths } from './seo.ts';
import { DEFAULT_SHARE, shareImage, sharePictures } from './share-pictures.ts';

test('every service, range and brand page shares a picture of its own subject, and that picture exists', () => {
  const pictures = sharePictures();
  assert.equal(new Set(pictures.map((p) => p.path)).size, pictures.length);
  assert.equal(new Set(pictures.map((p) => p.file)).size, pictures.length);
  for (const p of pictures) assert.ok(p.src.startsWith('/media/') || fs.existsSync(`public${p.src}`), `${p.path}: ${p.src}`);
  for (const path of publicPaths().filter((p) => /^\/(services|brands)\/.+/.test(p))) assert.notEqual(shareImage(path), DEFAULT_SHARE, path);
});

test('only our own group pictures are cut from just above the products; any other picture around its busiest part', () => {
  const by = (path: string) => sharePictures().find((p) => p.path === path);
  assert.equal(by('/brands/cross/')?.group, true);
  for (const p of sharePictures()) assert.equal(p.group, /^\/gifts\/(groups|brands)\//.test(p.src), p.path);
});

test('a page without one shares the company picture', () => {
  for (const path of ['/', '/about/', '/services/nope/']) assert.equal(shareImage(path), DEFAULT_SHARE);
  const [own] = sharePictures();
  assert.equal(shareImage(own.path), own.file);
  assert.equal(own.file, `/img/share/${own.path.slice(1, -1).replaceAll('/', '-')}.jpg`);
});
