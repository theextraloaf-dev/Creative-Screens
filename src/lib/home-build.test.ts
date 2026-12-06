/* Checks the built homepages (out/, from `npm run build`); node can't load the TSX components themselves.
   Skipped when there is no build. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import en from '../i18n/en.json' with { type: 'json' };
import ar from '../i18n/ar.json' with { type: 'json' };

for (const page of ['out/index.html', 'out/ar/index.html']) {
  test(`${page}: the agency homepage, with true numbers and the real clients`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    assert.ok(html.includes('data-agency'), 'agency root');
    assert.ok(html.includes('data-count="10000">10,000<'), 'counter renders its final value without JS');
    assert.ok(html.includes('id="quote"'), 'quote form');
    assert.ok(html.includes('/clients/lulu.webp'), 'real client logos');
    assert.ok(!html.includes('1,200'), 'no placeholder numbers');
  });
}

for (const [page, copy] of [['out/index.html', en], ['out/ar/index.html', ar]] as const) {
  test(`${page}: the hero heading reads as one sentence, its two halves apart`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '';
    const text = h1.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    assert.equal(text, `${copy.home.hero.before} ${copy.home.hero.after}`);
  });
}
