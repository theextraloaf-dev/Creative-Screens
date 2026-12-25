/* Checks on every built page (out/): links that go nowhere, pictures without a description, the not-found page. Skipped
   when there is no build. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { ONE_PAGE } from '../data/service-pages.ts';
import { ranges } from '../data/ranges.ts';
import { rangeCovers } from '../data/service-media.ts';
import { subCategories } from '../data/sub-categories.ts';

const skip = !fs.existsSync('out/brands') && 'no build';
const pages = skip ? [] : fs.readdirSync('out', { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('index.html'));
const read = (f: string): string => fs.readFileSync(`out/${f}`, 'utf8');
const decode = (s: string): string => s.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"');

test('no link on any page jumps to a place that is not there', { skip }, () => {
  const ids = new Map(pages.map((f) => [`/${f.replace(/index\.html$/, '')}`, new Set([...read(f).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));
  const dead = pages.flatMap((f) => [...read(f).matchAll(/<a [^>]*href="([^"]*)#([^"]+)"/g)]
    .filter(([, page, id]) => !page.startsWith('http') && !ids.get(page || `/${f.replace(/index\.html$/, '')}`)?.has(id)).map(([, page, id]) => `${f}: ${page}#${id}`));
  assert.deepEqual([...new Set(dead)], []);
});

test('no page links to a page of ours that does not exist', { skip }, () => {
  const known = new Set(pages.map((f) => `/${f.replace(/index\.html$/, '')}`));
  const dead = pages.flatMap((f) => [...read(f).matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].filter(([, to]) => to.endsWith('/') && !known.has(to)).map(([, to]) => `${f}: ${to}`));
  assert.deepEqual([...new Set(dead)], []);
});

test('every product, type, section and job picture says what it shows', { skip }, () => {
  for (const f of pages) {
    const cards = [...read(f).matchAll(/<(?:span|div) class="(?:lproduct__art|ltype__art|lsvcs__art|ag-svc__pic|lwork__media|ag-story__pic|lbrand__logo)[^>]*>(?:<a [^>]*>)?<img [^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(cards.filter((c) => !/ alt="[^"]+"/.test(c)), [], f);
  }
});

test('a section with a group picture shows it on its card and first on its own page, and says so to a screen reader', { skip }, () => {
  for (const base of ['', 'ar/']) for (const [key, cover] of Object.entries(rangeCovers)) {
    const [service] = key.split('/');
    if (ONE_PAGE.has(service)) continue;
    for (const page of [service, key]) assert.match(read(`${base}services/${page}/index.html`), new RegExp(`src="${cover}" alt="[^"]+"`), `${base}${page}`);
    const first = read(`${base}services/${key}/index.html`).match(/<div class="ag-tiles [^>]*><span [^>]*>/)?.[0] ?? '';
    assert.ok(first && !first.includes('aria-hidden'), key);
  }
});

test('every range page carries its own longer text', { skip }, () => {
  for (const [service, list] of Object.entries(subCategories).filter(([s]) => !ONE_PAGE.has(s))) for (const r of list) {
    const about = ranges[`${service}/${r}`].about;
    if (!about) continue;
    assert.ok(decode(read(`services/${service}/${r}/index.html`)).includes(about.en), r);
    assert.ok(decode(read(`ar/services/${service}/${r}/index.html`)).includes(about.ar), r);
  }
});

test('a service page shows what we make, not jobs: those are on the work page', { skip }, () => {
  for (const base of ['', 'ar/']) for (const service of Object.keys(subCategories)) {
    assert.doesNotMatch(read(`${base}services/${service}/index.html`), /lworks__grid|data-job=|id="cat-jobs-t"/, `${base}${service}`);
  }
  assert.match(read('work/index.html'), /lworks__grid/);
});

test('a wrong address gets a page of ours in both languages, with ways back', { skip }, () => {
  const html = fs.readFileSync('out/404.html', 'utf8');
  for (const part of ['lang="en"', 'lang="ar"', 'href="/"', 'href="/ar/"', 'href="/services/"', 'href="/ar/services/"', 'noindex']) assert.ok(html.includes(part), part);
});
