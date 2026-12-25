import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { brandArt, brandLogo, brandPaths, brandPieces, brands, brandsOf } from '../data/brands.ts';
import { GIFTS } from './nav.ts';

const LOCALES = ['en', 'ar'] as const;
const dir = (locale: 'en' | 'ar') => (locale === 'ar' ? 'out/ar' : 'out');
const skip = !fs.existsSync(`out/services/${GIFTS}`) || !fs.existsSync('out/brands') ? 'no build with gifts' : false;

test('every brand has its words in both languages, its logo, its group picture and at least four pieces', () => {
  assert.equal(new Set(brands.map((b) => b.slug)).size, brands.length);
  for (const b of brands) {
    for (const f of ['heading', 'line', 'about'] as const) assert.ok(b[f].en && b[f].ar && b[f].en !== b[f].ar, `${b.slug}: ${f}`);
    for (const src of [brandLogo(b.slug), brandArt(b.slug)]) assert.ok(fs.existsSync(`public${src}`), src);
    assert.ok(b.products.length >= 4, b.slug);
    assert.equal(new Set(b.products.map((p) => p.slug)).size, b.products.length, `${b.slug}: a piece twice`);
    for (const p of brandPieces(b, 'ar')) assert.ok(p.label && fs.existsSync(`public${p.image}`), p.image);
  }
});

test('each gift section lists its own brands, and other services list none', () => {
  for (const b of brands) assert.ok(b.ranges.some((r) => brandsOf(GIFTS, r).includes(b)), b.slug);
  assert.ok(brandsOf(GIFTS, 'uniforms').some((b) => b.slug === 'stormtech'));
  assert.deepEqual(brandsOf('signage', 'shop-fronts'), []);
});

test('the brands are gifts: with gifts switched off in the admin their pages leave search', () => {
  assert.equal(brandPaths(['signage', GIFTS]).length, brands.length + 1);
  assert.deepEqual(brandPaths(['signage']), []);
});

test('every brand has a page in both languages, linked from the gifts page, with its pieces and a quote form', { skip }, () => {
  for (const locale of LOCALES) {
    const base = locale === 'ar' ? '/ar' : '';
    const gifts = fs.readFileSync(`${dir(locale)}/services/${GIFTS}/index.html`, 'utf8');
    const list = fs.readFileSync(`${dir(locale)}/brands/index.html`, 'utf8');
    for (const b of brands) {
      const href = `href="${base}/brands/${b.slug}/"`;
      assert.ok(gifts.includes(href) && list.includes(href), `${locale} ${b.slug} is linked`);
      const html = fs.readFileSync(`${dir(locale)}/brands/${b.slug}/index.html`, 'utf8');
      for (const p of b.products) assert.ok(html.includes(`/gifts/items/${p.slug}.webp`), `${b.slug}: ${p.slug}`);
      assert.ok(html.includes('id="quote"'), b.slug);
    }
  }
});
