/* The GoDaddy (Apache) package: its rules follow vercel.json and public/_headers. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { htaccess, rewriteRules, siteHeaders } from './godaddy.mjs';

const redirects: { source: string; destination: string }[] = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).redirects;
const headers = fs.readFileSync('public/_headers', 'utf8');
const rules = (rewriteRules(redirects) as string[]).map((r) => {
  const [, from, to] = r.trim().split(' ');
  return { from: new RegExp(from), to };
});
/** Apache matches a folder's rules without the leading slash. */
const go = (url: string) => rules.find((r) => r.from.test(url.slice(1)))?.to;

test('old addresses go where they go on the current host, with or without a closing slash', () => {
  for (const { source, destination } of redirects) {
    const base = source.replace('/(.*)', '');
    for (const url of [base, `${base}/`, `${base}/x/y`]) assert.equal(go(url), destination, url);
  }
});

test('real pages are not redirected', () => {
  for (const url of ['/', '/ar/', '/services/', '/ar/services/', '/work/', '/labels/']) assert.equal(go(url), undefined, url);
});

test('a redirect it cannot translate stops the packing', () => {
  assert.throws(() => rewriteRules([{ source: '/a/:id', destination: '/' }]));
});

test('the security headers and picture types are carried over', () => {
  assert.equal(siteHeaders(headers).length, 4);
  const file = htaccess(redirects, headers);
  assert.match(file, /X-Content-Type-Options "nosniff"/);
  assert.match(file, /AddType image\/avif \.avif/);
  assert.match(file, /ErrorDocument 404 \/404\.html/);
});
