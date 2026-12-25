import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { brandTile, brands } from '../data/brands.ts';
import { brandPhotos, brandStory, cardImage } from '../data/brand-stories.ts';
import ar from '../i18n/ar.json' with { type: 'json' };
import en from '../i18n/en.json' with { type: 'json' };
import { cardColumns } from './even-grid.ts';
import { GIFTS } from './nav.ts';

const LOCALES = ['en', 'ar'] as const;
const WORDS = { en, ar };
const read = (locale: 'en' | 'ar', page: string) => fs.readFileSync(path.join(locale === 'ar' ? 'out/ar' : 'out', page, 'index.html'), 'utf8');
const skip = !fs.existsSync(`out/services/${GIFTS}`) || !fs.existsSync('out/brands') ? 'no build with gifts' : false;
const text = (html: string) => html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&');

test('every brand says why to choose it: three or four reasons, in both languages, each with a picture', () => {
  for (const b of brands) {
    const story = brandStory(b.slug);
    assert.ok(story.reasons.length === 3 || story.reasons.length === 4, `${b.slug}: ${story.reasons.length} reasons`);
    for (const c of [...story.reasons, ...story.collection]) {
      assert.ok(c.text.en && c.text.ar && c.text.en !== c.text.ar, `${b.slug}: ${c.title.en}`);
      assert.ok(c.title.en && c.title.ar, `${b.slug}: a card without a title`);
      assert.ok(fs.existsSync(`public${cardImage(b.slug, c)}`), cardImage(b.slug, c));
    }
    for (const src of [brandTile(b.slug), ...brandPhotos(b.slug)]) assert.ok(fs.existsSync(`public${src}`), src);
    const shown = [...brandPhotos(b.slug), ...[...story.reasons, ...story.collection].map((c) => cardImage(b.slug, c))];
    assert.equal(new Set(shown).size, shown.length, `${b.slug}: a picture twice on its page`);
  }
});

test('no brand picture lies unused in the folder', () => {
  for (const b of brands) {
    const used = [brandTile(b.slug), ...brandPhotos(b.slug), ...[...brandStory(b.slug).reasons, ...brandStory(b.slug).collection].map((c) => cardImage(b.slug, c))];
    for (const f of fs.readdirSync(`public/gifts/brands/${b.slug}`)) assert.ok(used.includes(`/gifts/brands/${b.slug}/${f}`), `${b.slug}/${f}`);
  }
});

test("the stories leave out the supplier's own name, its terms and famous people", () => {
  const words = JSON.stringify([brands, brands.map((b) => brandStory(b.slug))]);
  assert.doesNotMatch(words, /jasani|damon|president|obama|minimum order|weeks|dubai|\bUAE\b/i);
});

test('a row of cards is always full: the columns divide the count', () => {
  for (const b of brands) for (const { length } of [brandStory(b.slug).reasons, brandStory(b.slug).collection]) {
    assert.equal(length && length % cardColumns(length), 0, `${b.slug}: ${length} cards leave a gap`);
  }
  assert.deepEqual([2, 3, 4, 5, 6, 8].map(cardColumns), [2, 3, 4, 5, 3, 4]);
});

test('the photo tiles are on the home page, the gifts page and /brands/, and lead to every brand', { skip }, () => {
  for (const locale of LOCALES) {
    const base = locale === 'ar' ? '/ar' : '';
    for (const page of ['', `services/${GIFTS}`, 'brands']) {
      const html = read(locale, page);
      const at = brands.map((b) => html.indexOf(`class="lbtile" href="${base}/brands/${b.slug}/"`));
      assert.ok(at.every((i) => i >= 0), `${locale} /${page}: ${brands.filter((_, i) => at[i] < 0).map((b) => b.slug)}`);
      assert.deepEqual([...at].sort((a, z) => a - z), at, `${locale} /${page}: in order`);
      for (const b of brands) assert.ok(text(html).includes(`src="${brandTile(b.slug)}" alt="${b.name}"`), `${b.slug}: its tile, named`);
    }
  }
});

test("each brand's page tells its reasons, and its collection has a quote button for every piece", { skip }, () => {
  for (const locale of LOCALES) for (const b of brands) {
    const html = text(read(locale, `brands/${b.slug}`));
    const story = brandStory(b.slug);
    for (const c of [...story.reasons, ...story.collection]) assert.ok(html.includes(c.title[locale]) && html.includes(c.text[locale]), `${locale} ${b.slug}: ${c.title.en}`);
    const list = html.split('<ul class="lstory is-collection').slice(1).map((s) => s.split('</ul>')[0]).join('');
    const buttons = [...list.matchAll(/<a [^>]*class="lproduct__quote"[^>]*>/g)].map((m) => m[0]);
    assert.equal(buttons.length, story.collection.length, `${locale} ${b.slug}: one quote button per card`);
    story.collection.forEach((c, i) => assert.ok(buttons[i].includes(`aria-label="${WORDS[locale].sub.quoteFor.replace('{name}', c.title[locale])}"`), `${locale} ${b.slug}: ${buttons[i]}`));
  }
});
