import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import en from '../i18n/en.json' with { type: 'json' };
import ar from '../i18n/ar.json' with { type: 'json' };
import { countTrades, generalQuestions } from '../i18n/defaults.ts';
import { hl } from './highlight.ts';
import { scriptJson } from './script-json.ts';
import { heroTiles } from '../data/hero-tiles.ts';
import { formatCount, homeStats } from './home.ts';

test('home stats are the four confirmed numbers', () => {
  assert.deepEqual(homeStats(9, 26).map((s) => [s.key, s.value, s.suffix]),
    [['years', 21, ''], ['customers', 10000, '+'], ['services', 9, ''], ['brands', 26, '+']]);
});

test('counts are grouped with Latin digits in both languages', () => {
  assert.equal(formatCount(10000, 'en'), '10,000');
  assert.equal(formatCount(10000, 'ar'), '10,000');
  assert.equal(formatCount(21, 'ar'), '21');
});

test('every hero tile picture (and clip) exists, with alt text in both languages', () => {
  assert.ok(heroTiles.length >= 3);
  for (const t of heroTiles) {
    assert.ok(fs.existsSync(path.join('public', t.src)), t.src);
    if (t.video) assert.ok(fs.existsSync(path.join('public', t.video)), t.video);
    assert.ok(t.alt.en && t.alt.ar && t.alt.en !== t.alt.ar, `${t.src}: alt in both languages`);
  }
});

test('the Services page title counts the services truly', () => {
  const copy = { a: 'Nine trades,', b: ['One workshop, nine trades.'], n: 1 };
  assert.equal(countTrades(copy, 9, 'en'), copy);
  assert.deepEqual(countTrades(copy, 10, 'en'), { a: 'Ten trades,', b: ['One workshop, ten trades.'], n: 1 });
  assert.equal(countTrades('Nine trades,', 40, 'en'), 'Every trade,');
  assert.equal(countTrades('ورشة واحدة وتسع حِرَف.', 10, 'ar'), 'ورشة واحدة وعشر حِرَف.');
  assert.equal(countTrades('تسع حِرَف،', 11, 'ar'), 'حِرَف كثيرة،');
  assert.deepEqual(generalQuestions.en.fields.map((f) => f.key), generalQuestions.ar.fields.map((f) => f.key));
});

test("the client's text cannot break out into the page's HTML", () => {
  assert.equal(hl('21 years {Now <b>booking</b>} & more'), '21 years <mark>Now &lt;b&gt;booking&lt;/b&gt;</mark> &amp; more');
  const json = scriptJson({ t: '</script><script>alert(1)</script>' });
  assert.ok(!json.includes('<'));
  assert.deepEqual(JSON.parse(json), { t: '</script><script>alert(1)</script>' });
});

/** walks two copies of the same copy tree: same keys, same list lengths, every leaf a translated, non-empty string */
function sameShape(a: unknown, b: unknown, at: string) {
  if (typeof a === 'string') {
    assert.equal(typeof b, 'string', `${at}: a string in both`);
    assert.ok(a.trim() && (b as string).trim(), `${at}: not empty`);
    // numbers, brand names and the like may read the same in both languages; real sentences may not
    if (/[a-z]{3}/i.test(a)) assert.notEqual(a, b, `${at}: translated`);
    return;
  }
  if (Array.isArray(a)) {
    assert.ok(Array.isArray(b) && a.length === b.length, `${at}: same length`);
    a.forEach((x, i) => sameShape(x, (b as unknown[])[i], `${at}[${i}]`));
    return;
  }
  const ka = Object.keys(a as object).sort(), kb = Object.keys(b as object).sort();
  assert.deepEqual(ka, kb, `${at}: same keys`);
  ka.forEach((k) => sameShape((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`));
}

test('the homepage copy has every section, in the same shape in both languages', () => {
  for (const k of ['hero', 'trusted', 'about', 'stats', 'vm', 'servicesLabel', 'servicesTitle', 'workLabel', 'workTitle',
    'coverageLabel', 'processLabel', 'processTitle', 'valuesLabel', 'compare', 'faqLabel', 'contact'] as const) {
    assert.ok(k in en.home, `home.${k}`);
  }
  assert.equal(en.home.compare.rows.length, 6);
  sameShape(en.home, ar.home, 'home');
});
