/* Cloudflare Pages reads public/_redirects, Vercel reads vercel.json: the old addresses must go to the same place on both. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const cloudflare = fs.readFileSync('public/_redirects', 'utf8').split('\n')
  .filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
const vercel: { source: string; destination: string }[] = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).redirects;

test('both hosts send the same old addresses to the same pages, with and without a closing slash', () => {
  const expected = vercel.flatMap(({ source, destination }) => {
    const base = source.replace('/(.*)', '');
    return [`${base} ${destination} 301`, `${base}/* ${destination} 301`];
  });
  assert.deepEqual(cloudflare.map((r) => r.join(' ')).sort(), expected.sort());
});
