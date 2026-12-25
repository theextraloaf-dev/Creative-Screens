import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { serviceItems } from '../data/services.ts';
import { subCategories } from '../data/sub-categories.ts';
import { subCategoryProducts } from '../data/sub-category-products.ts';
import { ranges } from '../data/ranges.ts';
import { rangePhotos } from '../data/range-photos.ts';
import { MADE_TO_ORDER, ONE_PAGE } from '../data/service-pages.ts';

test('every range has its label in both languages, and every catalogue photo exists', () => {
  for (const [cat, subs] of Object.entries(subCategories)) {
    const e = serviceItems('en').find((s) => s.slug === cat);
    const a = serviceItems('ar').find((s) => s.slug === cat);
    assert.equal(e?.makes.length, subs.length, `${cat}: English range names`);
    assert.equal(a?.makes.length, subs.length, `${cat}: Arabic range names`);
    for (const sub of subs) {
      for (const p of subCategoryProducts[`${cat}/${sub}`] ?? []) assert.ok(fs.existsSync(path.join('public', p.image)), `${cat}/${sub}: ${p.image} exists`);
    }
  }
});

test('every range has a page: an explanation, and types (or catalogue pieces) named and explained in both languages', () => {
  const keys = Object.entries(subCategories).flatMap(([cat, subs]) => subs.map((sub) => `${cat}/${sub}`));
  assert.deepEqual(Object.keys(ranges).sort(), [...keys].sort(), 'one entry per range, no strays');
  for (const key of keys) {
    const info = ranges[key];
    assert.ok(info.intro.en && info.intro.ar && info.intro.en !== info.intro.ar, `${key}: explanation in both languages`);
    assert.ok(info.types.length > 0 || (subCategoryProducts[key] ?? []).length > 0, `${key}: has types or catalogue pieces`);
    for (const ty of info.types) {
      for (const f of ['name', 'line'] as const) assert.ok(ty[f].en && ty[f].ar && ty[f].en !== ty[f].ar, `${key}/${ty.slug}: ${f} in both languages`);
    }
  }
});

test('type slugs are unique within a service (they name its photos)', () => {
  for (const cat of Object.keys(subCategories)) {
    const slugs = Object.entries(ranges).filter(([k]) => k.startsWith(`${cat}/`)).flatMap(([, v]) => v.types.map((ty) => ty.slug));
    assert.equal(new Set(slugs).size, slugs.length, `${cat}: ${slugs.join(', ')}`);
  }
});

test('every type photo exists, belongs to a type, and says where it came from if it is a stock photo', () => {
  const typeKeys = new Set(Object.entries(ranges).flatMap(([k, v]) => v.types.map((ty) => `${k.split('/')[0]}/${ty.slug}`)));
  for (const [key, ph] of Object.entries(rangePhotos)) {
    assert.ok(typeKeys.has(key), `${key} is a type`);
    assert.ok(fs.existsSync(path.join('public', ph.src)), `${key}: ${ph.src} exists`);
    if (ph.source) assert.ok(['Unsplash', 'Pexels', 'Pixabay'].includes(ph.site ?? '') && /^https:\/\/(unsplash\.com|www\.pexels\.com|pixabay\.com)\//.test(ph.source), `${key}: free stock source`);
  }
});

test('a design render is never credited as a stock photo', () => {
  const renders = Object.entries(rangePhotos).filter(([, ph]) => ph.render);
  assert.ok(renders.length > 0);
  for (const [key, ph] of renders) assert.ok(!ph.source && !ph.site, key);
});

test('a service with a longer text opens its page with it; the others keep their short line', { skip: !fs.existsSync('out/services/signage') && 'no build' }, () => {
  for (const [locale, dir] of [['en', 'out/services'], ['ar', 'out/ar/services']] as const) {
    const items = serviceItems(locale);
    assert.ok(items.some((s) => s.about) && items.some((s) => !s.about));
    for (const s of items) {
      const lead = fs.readFileSync(`${dir}/${s.slug}/index.html`, 'utf8').match(/<p class="ag-lead">([^<]*)<\/p>/)?.[1];
      assert.equal(lead, s.about ?? s.line, s.slug);
    }
  }
});

test('a type shown with a design render is labelled on its page, in both languages', { skip: !fs.existsSync('out/services/signage') && 'no build' }, () => {
  for (const [dir, label] of [['out/services', 'Design render'], ['out/ar/services', 'تصميم ثلاثي الأبعاد']] as const) {
    for (const s of Object.keys(subCategories)) {
      // a service shown whole has every range on its own page
      const shown = ONE_PAGE.has(s) ? [{ page: s, list: subCategories[s] }] : subCategories[s].map((r) => ({ page: `${s}/${r}`, list: [r] }));
      for (const { page, list } of shown) {
        const renders = list.flatMap((r) => ranges[`${s}/${r}`].types).filter((ty) => rangePhotos[`${s}/${ty.slug}`]?.render);
        const html = fs.readFileSync(`${dir}/${page}/index.html`, 'utf8');
        const labels = html.slice(0, html.indexOf('</main>')).split(`ltype__tag">${label}`).length - 1;
        assert.equal(labels, renders.length, page);
      }
    }
  }
});

test("LED screens carry FineLED's screen types as five ranges, every type with its photo", () => {
  assert.deepEqual(subCategories['led-screens'], ['indoor-outdoor', 'creative-led', 'rental-events', 'led-signs', 'installation']);
  const types = subCategories['led-screens'].flatMap((sub) => ranges[`led-screens/${sub}`].types);
  assert.equal(types.length, 12);
  for (const ty of types) assert.ok(rangePhotos[`led-screens/${ty.slug}`], `${ty.slug} has a photo`);
});

test('customised gifts are a service of their own, on one page, that never says they are made in Muscat', { skip: !fs.existsSync('out/services/custom-gifts') && 'no build' }, () => {
  for (const slug of [...ONE_PAGE, ...MADE_TO_ORDER]) assert.ok(subCategories[slug], `${slug} is a service`);
  for (const [dir, workshop] of [['out/services', /We make it in Muscat|our own workshop|in Muscat\./], ['out/ar/services', /نصنعه في مسقط|في مسقط\./]] as const) {
    const html = fs.readFileSync(`${dir}/custom-gifts/index.html`, 'utf8');
    const body = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const types = subCategories['custom-gifts'].flatMap((r) => ranges[`custom-gifts/${r}`].types);
    for (const ty of types) assert.ok(body.includes(rangePhotos[`custom-gifts/${ty.slug}`].src), ty.slug);
    assert.doesNotMatch(body, workshop);
    assert.ok(!fs.existsSync(`${dir}/custom-gifts/keychains`), 'no separate range pages');
  }
});
