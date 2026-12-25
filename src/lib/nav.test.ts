import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { GIFTS, navLinks } from './nav.ts';

const labels = { home: 'Home', services: 'Services', gifts: 'Gifts', work: 'Our Work', about: 'About us', contact: 'Contact us' };
const slugs = [GIFTS, 'signage'];
const current = (links: ReturnType<typeof navLinks>) => links.filter((l) => l.current).map((l) => l.label);

test('gifts have their own place in the menu, right after the services', () => {
  const links = navLinks({ locale: 'en', routeKey: 'home', labels, slugs });
  assert.deepEqual(links.map((l) => l.label), ['Home', 'Services', 'Gifts', 'Our Work', 'About us', 'Contact us']);
  assert.equal(links[2].href, `/services/${GIFTS}/`);
  assert.equal(navLinks({ locale: 'ar', routeKey: 'home', labels, slugs })[2].href, `/ar/services/${GIFTS}/`);
});

test('the menu marks one place: gifts on the gift pages, services on every other service', () => {
  const at = (alt?: string) => current(navLinks({ locale: 'en', routeKey: 'services', alt, labels, slugs }));
  assert.deepEqual(at(), ['Services']);
  assert.deepEqual(at('/ar/services/signage/'), ['Services']);
  assert.deepEqual(at(`/ar/services/${GIFTS}/`), ['Gifts']);
  assert.deepEqual(at(`/ar/services/${GIFTS}/drinkware/`), ['Gifts']);
  assert.deepEqual(at('/ar/brands/cross/'), ['Gifts']);
  assert.deepEqual(current(navLinks({ locale: 'ar', routeKey: 'services', alt: `/services/${GIFTS}/`, labels, slugs })), ['Gifts']);
  assert.deepEqual(current(navLinks({ locale: 'en', routeKey: 'home', labels, slugs })), ['Home']);
});

test('the gifts link goes when the client hides or removes that service', () => {
  assert.ok(!navLinks({ locale: 'en', routeKey: 'home', labels, slugs: ['signage'] }).some((l) => l.label === 'Gifts'));
});

test('every built page has the gifts link in its header and its phone menu', { skip: !fs.existsSync(`out/services/${GIFTS}`) && 'no build, or the service is hidden' }, () => {
  for (const [page, href] of [['out/index.html', `/services/${GIFTS}/`], ['out/about/index.html', `/services/${GIFTS}/`], ['out/ar/index.html', `/ar/services/${GIFTS}/`]] as const) {
    const html = fs.readFileSync(page, 'utf8');
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    assert.equal(header.split(`href="${href}"`).length - 1, 2, page);
    assert.ok(fs.existsSync(`out${href}index.html`), href);
  }
});
