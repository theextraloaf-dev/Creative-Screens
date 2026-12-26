/* The gifts we have manufactured to order: their own pages, and what those must never say. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import specs from '../data/made-to-order.json' with { type: 'json' };
import { faqOrdered, madeToOrder, stepsOrdered, whyOrdered } from '../data/made-to-order.ts';
import { rangePhotos } from '../data/range-photos.ts';
import { ranges } from '../data/ranges.ts';
import { rangeCovers } from '../data/service-media.ts';
import { MADE_TO_ORDER } from '../data/service-pages.ts';
import { subCategories } from '../data/sub-categories.ts';

const SERVICE = 'custom-gifts';
/* the client can take the service, or any of its ranges, away in the admin */
const list = subCategories[SERVICE] ?? [];
const locales = ['en', 'ar'] as const;
const skip = !fs.existsSync(`out/services/${SERVICE}`) && 'no build';
const file = (locale: 'en' | 'ar', path: string): string => fs.readFileSync(`out/${locale === 'ar' ? 'ar/' : ''}${path}index.html`, 'utf8');
const page = (locale: 'en' | 'ar', path: string): string => {
  const html = file(locale, `services/${SERVICE}/${path}`);
  return html.slice(html.indexOf('<main'), html.indexOf('</main>'));
};
const words = (html: string): string => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replaceAll('&#x27;', "'").replaceAll('&amp;', '&');

test('the ranges say what they can be made of, how the brand goes on and who they suit, in both languages', () => {
  assert.ok(MADE_TO_ORDER.has(SERVICE));
  for (const key of Object.keys(specs)) {
    const spec = madeToOrder(SERVICE, key);
    assert.ok(spec, key);
    for (const part of [spec.materials, spec.branding, spec.suits]) {
      assert.ok(part.en.length >= 3 && part.en.length === part.ar.length, key);
      for (const word of [...part.en, ...part.ar]) assert.ok(word.trim(), key);
      part.ar.forEach((word) => assert.match(word, /[\u0600-\u06ff]/, `${key}: ${word}`));
    }
  }
  assert.equal(madeToOrder('signage', '3d-letters'), undefined);
});

test('every range has a group picture and every piece its own photo, all on disk and used once', () => {
  const pictures = list.flatMap((r) => [rangeCovers[`${SERVICE}/${r}`], ...ranges[`${SERVICE}/${r}`].types.map((t) => rangePhotos[`${SERVICE}/${t.slug}`]?.src)]);
  for (const src of pictures) assert.ok(src && fs.existsSync(`public${src}`), String(src));
  assert.equal(new Set(pictures).size, pictures.length);
});

test('the reasons, the steps and the answers are written in both languages', () => {
  for (const { title, text } of [...whyOrdered, ...stepsOrdered, ...faqOrdered]) for (const locale of locales) {
    assert.ok(title[locale].trim() && text[locale].trim());
    assert.ok(title.en !== title.ar && text.en !== text.ar);
  }
  for (const { image } of whyOrdered) assert.ok(fs.existsSync(`public${image}`), image);
});

test('the main page leads to every range and shows the reasons, the steps and the answers', { skip }, () => {
  for (const locale of locales) {
    const html = page(locale, '');
    for (const r of list) assert.ok(html.includes(`/services/${SERVICE}/${r}/"`), r);
    const text = words(html);
    for (const { title } of [...whyOrdered, ...stepsOrdered]) assert.ok(text.includes(title[locale]), title[locale]);
    for (const { title, needs } of faqOrdered) assert.equal(text.includes(title[locale]), !needs || needs in subCategories, title[locale]);
    assert.equal(html.includes('/services/gifts-apparel/"'), 'gifts-apparel' in subCategories, 'a way to the ready-made gifts');
  }
});

test('a range page shows its pieces and lists, says the names on them are examples, and leaves the other services alone', { skip }, () => {
  for (const locale of locales) for (const r of list) {
    const html = page(locale, `${r}/`);
    for (const t of ranges[`${SERVICE}/${r}`].types) assert.ok(html.includes(rangePhotos[`${SERVICE}/${t.slug}`].src), t.slug);
    assert.equal(html.includes('class="lspecs"'), r in specs, r);
    assert.ok(html.includes('ltypes__note'), r);
  }
  const sign = fs.readFileSync('out/services/signage/3d-letters/index.html', 'utf8');
  assert.ok(!sign.includes('class="lspecs"'));
});

test('no page about them says they are made in Muscat, or names a price', { skip }, () => {
  const workshop = { en: /We make it in Muscat|our own workshop|in Muscat\./, ar: /نصنعه في مسقط|في ورشتنا|في مسقط\./ };
  for (const locale of locales) for (const path of ['', ...list.map((r) => `${r}/`)]) {
    const text = words(page(locale, path));
    assert.doesNotMatch(text, workshop[locale], path);
    assert.doesNotMatch(text, /\b(OMR|AED|USD)\b|\$\d/, path);
  }
});

test('no page that shows them names the country they come from, not even to a search engine', { skip }, () => {
  const country = /\bchin(a|ese)\b|الصين(?!ية)|صيني(?!ة)/i;
  for (const locale of locales) for (const path of ['', 'services/', 'about/', `services/${SERVICE}/`, ...list.map((r) => `services/${SERVICE}/${r}/`)]) {
    assert.doesNotMatch(file(locale, path), country, `${locale} ${path}`);
  }
});
