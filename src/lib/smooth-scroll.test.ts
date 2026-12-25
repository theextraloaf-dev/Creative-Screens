/* Source checks that keep scrolling smooth. Each one was measured as a cause of late frames on 2026-12-25. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const read = (path: string): string => fs.readFileSync(`src/${path}`, 'utf8');
const hero = read('styles/agency/hero.css');
const agency = read('scripts/agency/index.js');

test('what moves with the scroll is set on the part that moves, not as a variable its whole section inherits', () => {
  assert.ok(!/var\(--(pan|dark|at|p|best)\b/.test(hero), 'hero.css reads no scroll variable');
  assert.ok(!/root\.style\.setProperty/.test(read('scripts/agency/hero.js')), 'hero.js sets none on the section');
  assert.ok(!/'--(x|shift)'/.test(agency), 'nor do the work panels and the values band');
});

test('the big word behind the hero pictures has a layer of its own, so the pictures are not redrawn as it slides', () => {
  assert.match(hero, /\.is-live \.ag-hero__giant\s*\{[^}]*will-change:\s*translate/);
});

test('a later hero picture is held back only until it is due (hero-pictures.test.ts has the order)', () => {
  assert.match(hero, /html\.motion \.ag-hero__scene:not\(\.ag-hero__scene--print\) picture:not\(\.is-due\)\s*\{\s*display:\s*none/);
  assert.equal(read('scripts/agency/hero.js').match(/holdNothingBack\(root\)/g)?.length, 2, 'let go where the story can not run, and where it gives up');
  assert.match(read('scripts/motion.js'), /\[data-hero\] picture[^\n]*is-due/, 'and where its script fails');
});

test('moving bands rest while off screen', () => {
  const home = read('styles/agency/home.css');
  assert.match(agency, /querySelectorAll\('\.ag-trusted, \.ag-ticker'\)/);
  assert.match(agency, /const undo = \[[^\n]*restOffScreen\(\)/);
  assert.match(home, /\.ag-trusted:is\(\.is-paused, \.is-off\) \.ag-marquee__belt\s*\{[^}]*paused/);
  assert.match(home, /\.ag-ticker\.is-off \.ag-ticker__row\s*\{[^}]*paused/);
});

test('letters of a risen title do not keep a layer each', () => {
  assert.ok(!/\.ag-ch\s*\{[^}]*will-change/.test(read('styles/agency/pages.css')));
});

test('the liquid photos and their 3D library load only when one is about to show', () => {
  assert.match(agency, /whenNear\('\[data-liquid\]'/);
  assert.match(read('scripts/agency/liquid.js'), /createImageBitmap\(await \(await fetch/, 'and a picture is unpacked from its file, away from the page');
});

test('each Latin font has a stand-in that takes the same room while it loads, and leaves Arabic letters alone', () => {
  const faces = [...read('styles/fonts.css').matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  const tokens = read('styles/tokens.css');
  assert.equal(faces.length, 3);
  for (const face of faces) {
    const name = face.match(/font-family:\s*'([^']+)'/)?.[1] ?? '';
    assert.match(tokens, new RegExp(`'${name.replace(' stand-in', '')}[^']*', '${name}'`), `${name} comes right after its font`);
    const spans = [...(face.match(/unicode-range:([^;]+)/)?.[1] ?? '').matchAll(/U\+([0-9A-F]+)-([0-9A-F]+)/gi)].map(([, a, b]) => [parseInt(a, 16), parseInt(b, 16)]);
    assert.ok(spans.length > 0, 'a range is given');
    assert.ok(spans.every(([a, b]) => b < 0x600 || a > 0x6ff), 'none of it Arabic');
  }
});
