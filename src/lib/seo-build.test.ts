/* Checks what every built page (out/) tells search engines. Skipped when there is no build. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { site } from '../config/site.ts';
import { localPath, publicPaths } from './seo.ts';

const skip = !fs.existsSync('out/sitemap.xml') && 'no build';
const read = (path: string): string => fs.readFileSync(`out${path}index.html`, 'utf8');
const head = (html: string, re: RegExp): string => html.match(re)?.[1] ?? '';
const all = publicPaths().flatMap((p) => (['en', 'ar'] as const).map((locale) => ({ p, locale, path: localPath(locale, p) })));
const staging = !skip && /name="robots" content="noindex/.test(read('/'));

test('every public page names itself, its twin, and carries a title, description and sharing card', { skip }, () => {
  const titles = new Set<string>(), descriptions = new Set<string>();
  for (const { p, path, locale } of all) {
    const html = read(path);
    assert.equal(head(html, /rel="canonical" href="([^"]+)"/), site.url + path, path);
    for (const [lang, to] of [['en', p], ['ar', localPath('ar', p)], ['x-default', p]]) {
      assert.ok(html.includes(`hrefLang="${lang}" href="${site.url}${to}"`), `${path} ${lang}`);
    }
    assert.equal(html.match(/<h1/g)?.length, 1, `${path}: one main heading`);
    const heading = (html.match(/<h1[\s\S]*?<\/h1>/)?.[0] ?? '').replace(/<[^>]+>/g, '');
    if (!p.includes('custom-gifts')) assert.ok(heading.includes(locale === 'ar' ? 'مسقط' : 'Muscat'), `${path}: the main heading names the city`);
    assert.ok(html.includes(`property="og:url" content="${site.url}${path}"`), `${path} og:url`);
    const picture = head(html, /property="og:image" content="([^"]+)"/).replace(site.url, '');
    assert.ok(picture && fs.existsSync(`out${picture}`), `${path} share picture: ${picture}`);
    if (/^\/(services|brands)\/./.test(p)) assert.notEqual(picture, '/img/share.jpg', `${path}: its own picture`);
    const title = head(html, /<title>([^<]+)/), description = head(html, /name="description" content="([^"]+)"/);
    assert.ok(!titles.has(title), `title twice: ${title}`);
    assert.ok(!descriptions.has(description), `description twice: ${description}`);
    titles.add(title); descriptions.add(description);
  }
});

test('structured data is valid JSON on every public page', { skip }, () => {
  for (const { path } of all) {
    const blocks = [...read(path).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(blocks.length > 0, path);
  }
});

test('the sitemap holds exactly the public pages, and robots.txt points to it', { skip }, () => {
  const listed = [...fs.readFileSync('out/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)/g)].map((m) => m[1]).sort();
  assert.deepEqual(listed, all.map(({ path }) => site.url + path).sort());
  assert.match(fs.readFileSync('out/robots.txt', 'utf8'), /Sitemap: https:\/\/creativescreens\.co\/sitemap\.xml/);
});

test('before launch every page is kept out of search; after it, only the unfinished ones', { skip }, () => {
  const open = new Set(all.map(({ path }) => path));
  const pages = fs.readdirSync('out', { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('index.html'));
  for (const file of pages) {
    const path = `/${file.replace(/index\.html$/, '')}`;
    const hidden = /name="robots" content="noindex/.test(read(path));
    assert.equal(hidden, staging || !open.has(path), path);
  }
});
