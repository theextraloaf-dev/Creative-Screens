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
    const why = html.indexOf('id="why-t"'), trusted = html.indexOf('id="ag-trusted-t"');
    assert.ok(why > 0 && trusted > why, 'the client logos come after "Why choose Creative Screens"');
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

const builtPages = (dir = 'out'): string[] => fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('index.html')).map((f) => `${dir}/${f}`)
  : [];

test('every built title keeps a space between its lines and before its count (screen readers read it as text)', { skip: !fs.existsSync('out') && 'no build' }, () => {
  const glued: string[] = [];
  for (const page of builtPages()) {
    const html = fs.readFileSync(page, 'utf8');
    if (/<\/span><span class="ag-line/.test(html)) glued.push(`${page}: lines`);
    if (/<sup class="ag-page-head__count[^"]*">\S/.test(html)) glued.push(`${page}: count`);
  }
  assert.deepEqual(glued, []);
});

test('out/index.html: the first visit with motion is remembered before any script chunk loads', { skip: !fs.existsSync('out/index.html') && 'no build' }, () => {
  const html = fs.readFileSync('out/index.html', 'utf8');
  const code = html.match(/<script>([^<]*cs-agency-loader[^<]*)<\/script>/)?.[1];
  assert.ok(code, 'pre-paint loader script');
  const run = (stored: string | null, motion: boolean) => {
    const set: string[] = [];
    const cls = new Set(motion ? ['motion'] : []);
    const localStorage = { getItem: () => stored, setItem: (k: string, v: string) => set.push(`${k}=${v}`) };
    const document = { documentElement: { classList: { add: (c: string) => cls.add(c), contains: (c: string) => cls.has(c) } } };
    new Function('localStorage', 'document', code)(localStorage, document);
    return { set, seen: cls.has('ag-seen') };
  };
  assert.deepEqual(run(null, true), { set: ['cs-agency-loader=1'], seen: false }, 'first visit: plays, and is remembered');
  assert.deepEqual(run('1', true), { set: [], seen: true }, 'return visit: skipped');
  assert.deepEqual(run(null, false), { set: [], seen: false }, 'no motion: the loader never showed, nothing to remember');
});
