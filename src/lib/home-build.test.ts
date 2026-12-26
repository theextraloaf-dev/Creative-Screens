/* Checks the built homepages (out/, from `npm run build`); node can't load the TSX components themselves.
   Skipped when there is no build. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import copy from '../../content/home.json' with { type: 'json' };
import { REST, stillSrc, type HeroStill } from '../data/hero-frames.ts';

for (const page of ['out/index.html', 'out/ar/index.html']) {
  test(`${page}: the agency homepage, with true numbers and the real clients`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    assert.ok(html.includes('data-agency'), 'agency root');
    assert.ok(html.includes('data-count="10000">10,000<'), 'counter renders its final value without JS');
    assert.ok(html.includes('id="quote"'), 'quote form');
    assert.ok(html.includes('/clients/lulu.webp'), 'real client logos');
    assert.ok(!html.includes('1,200'), 'no placeholder numbers');
    const why = html.indexOf('id="why-t"'), trusted = html.indexOf('id="ag-trusted-t"');
    assert.ok(why > 0 && trusted > why, 'the client logos come after "Why choose Creative Screens"');
  });
}

for (const [page, locale] of [['out/index.html', 'en'], ['out/ar/index.html', 'ar']] as const) {
  test(`${page}: the hero heading says what we do and where, then the headline, its two halves apart`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '';
    const text = h1.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    assert.ok(text.endsWith(` ${copy.headlineStart[locale]} ${copy.headlineEnd[locale]}`), text);
    assert.match(text, locale === 'ar' ? /^طباعة.*مسقط/ : /^Printing.*Muscat/);
  });
  test(`${page}: the hero's six scenes stand on their own without JavaScript, and their links lead somewhere`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    const hero = html.match(/<section class="ag-hero"[\s\S]*?<\/section>/)?.[0] ?? '';
    for (const pic of ['printer', 'van', 'hills', 'flag', 'stand', 'board', 'shine', 'open', ...Object.values(REST)]) {
      for (const kind of ['wide', 'tall'] as const) assert.ok(hero.includes(stillSrc(kind, pic as HeroStill)), `${kind} ${pic}`);
    }
    assert.equal(hero.match(/data-hero-scene/g)?.length, 6);
    assert.equal(hero.match(/<h2/g)?.length, 5, 'each scene after the first has its heading');
    const links = [...hero.matchAll(/href="([^"#]+)/g)].map((m) => m[1]);
    assert.ok(links.length >= 10, String(links.length));
    for (const href of links) assert.ok(fs.existsSync(`out${href}index.html`), href);
  });
  test(`${page}: what we make comes straight after the story, before anything about us, and the skip link leads there`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const html = fs.readFileSync(page, 'utf8');
    const sections = [...html.matchAll(/<section class="(ag-[a-z]+)[^"]*"[^>]*>/g)].map((m) => m[1]);
    assert.deepEqual(sections.slice(0, 2), ['ag-hero', 'ag-services']);
    assert.ok(sections.includes('ag-about') && sections.includes('ag-vm'));
    assert.match(html, /class="ag-hero__skip" href="#services"/);
    assert.equal(html.match(/id="services"/g)?.length, 1, 'one place to land');
  });

  test(`${page}: the button to feel the story waits, hidden and off, for a phone that can vibrate`, { skip: !fs.existsSync(page) && 'no build' }, () => {
    const [button] = fs.readFileSync(page, 'utf8').match(/<button[^>]*data-hero-feel[^>]*>/) ?? [''];
    assert.match(button, / hidden/);
    assert.match(button, /aria-pressed="false"/);
  });
}

const builtPages = (dir = 'out'): string[] => fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('index.html')).map((f) => `${dir}/${f}`)
  : [];

test('every built title keeps a space between its lines (screen readers read it as text)', { skip: !fs.existsSync('out') && 'no build' }, () => {
  const glued: string[] = [];
  for (const page of builtPages()) {
    const html = fs.readFileSync(page, 'utf8');
    if (/<\/span><span class="ag-line/.test(html)) glued.push(`${page}: lines`);
  }
  assert.deepEqual(glued, []);
});

test('out/index.html: the loader plays on a fresh load or reload, not when coming from another page of the site', { skip: !fs.existsSync('out/index.html') && 'no build' }, () => {
  const html = fs.readFileSync('out/index.html', 'utf8');
  const code = html.match(/<script>([^<]*ag-seen[^<]*)<\/script>/)?.[1];
  assert.ok(code, 'pre-paint loader script');
  const skipped = (type: string, referrer: string) => {
    const cls = new Set<string>();
    const performance = { getEntriesByType: () => [{ type }] };
    const document = { referrer, documentElement: { classList: { add: (c: string) => cls.add(c) } } };
    const location = { origin: 'https://creativescreens.example' };
    new Function('performance', 'document', 'location', code)(performance, document, location);
    return cls.has('ag-seen');
  };
  assert.equal(skipped('navigate', ''), false, 'typed or bookmarked: plays');
  assert.equal(skipped('navigate', 'https://www.google.com/'), false, 'from another site: plays');
  assert.equal(skipped('reload', 'https://creativescreens.example/services/'), false, 'reload: plays');
  assert.equal(skipped('navigate', 'https://creativescreens.example/services/'), true, 'link from our own page: skipped');
  assert.equal(skipped('back_forward', 'https://creativescreens.example/work/'), true, 'back to the home page: skipped');
});
