/* The Services page's film: its files, its cut list, and the built page's head. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { introBeats, introLogoAt } from '../data/intro-film.ts';
import { allServices } from '../data/services.ts';

test('the film and its poster exist, and its cuts run in order up to the logo card', () => {
  for (const f of ['intro-1080.mp4', 'intro-720.mp4', 'intro-poster.webp', 'intro-poster-tall.webp']) assert.ok(fs.existsSync(`public/video/${f}`), f);
  assert.equal(introBeats[0].at, 0);
  introBeats.forEach((b, i) => assert.ok(b.at < (introBeats[i + 1]?.at ?? introLogoAt), b.service));
});

test('every cut names a service we have, each once', () => {
  const slugs = allServices.map((s) => s.slug);
  for (const b of introBeats) assert.ok(slugs.includes(b.service), b.service);
  assert.equal(new Set(introBeats.map((b) => b.service)).size, introBeats.length);
});

for (const [file, pause] of [['services', 'Pause the film'], ['ar/services', 'إيقاف الفيلم مؤقتاً']]) {
  const page = `out/${file}/index.html`;
  test(`${file}: the film opens the page, can be paused, and is on no other page`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    assert.match(html, /data-src-wide="\/video\/intro-1080\.mp4"/);
    assert.ok(html.includes(`aria-label="${pause}"`));
    assert.equal(html.match(/<h1/g)?.length, 1);
    assert.ok(!fs.readFileSync('out/index.html', 'utf8').includes('intro-1080.mp4'));
  });
}
