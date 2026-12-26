import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allServices } from '../data/services.ts';
import { site } from '../config/site.ts';
import { businessLd, pageDescription, publicPaths, serviceHeading, serviceLd, serviceTitle } from './seo.ts';

const locales = ['en', 'ar'] as const;
const ranges = allServices.flatMap((s) => s.ranges.map((r) => ({ service: s.slug, range: r.slug })));
const pages = [...allServices.map((s) => ({ service: s.slug, range: undefined })), ...ranges];

test('every service page title names the place, fits a search result and is unlike any other', () => {
  for (const locale of locales) {
    const titles = pages.map((p) => serviceTitle(locale, p.service, p.range));
    for (const t of titles) {
      assert.ok(t.includes(locale === 'ar' ? 'مسقط' : 'Muscat'), t);
      assert.ok(t.length <= 65, `${t.length}: ${t}`);
    }
    assert.equal(new Set(titles).size, titles.length, 'duplicate title');
  }
});

test('a made-to-order page\'s title puts the city with our name, never with the piece', () => {
  assert.equal(serviceTitle('en', 'custom-gifts'), 'Custom-Manufactured Gifts | Creative Screens, Muscat');
  assert.equal(serviceTitle('ar', 'custom-gifts'), 'هدايا تُصنَّع حسب الطلب | كرييتف سكرينز، مسقط');
  for (const { service, range } of pages.filter((p) => p.service === 'custom-gifts')) {
    assert.doesNotMatch(serviceTitle('en', service, range), / in Muscat/);
    assert.doesNotMatch(serviceTitle('ar', service, range), / في مسقط/);
  }
});

test('a service page\'s main heading says what people search for and where', () => {
  assert.deepEqual(serviceHeading('en', 'signage', 'lightboxes', 'Light boxes'), ['Light Box Signs', 'in Muscat.']);
  assert.deepEqual(serviceHeading('ar', 'print-stationery', undefined, 'الطباعة'), ['مطبعة وخدمات طباعة', 'في مسقط.']);
  assert.deepEqual(serviceHeading('en', 'neon', undefined, 'Neon Signs'), ['Neon Signs', 'in Muscat.']);
  assert.deepEqual(serviceHeading('en', 'neon', undefined, 'Badges', { comma: ',', ending: 'your way.' }), ['Badges,', 'your way.']);
});

test('a service added in the admin gets a title from its own name', () => {
  assert.equal(serviceTitle('en', 'neon', undefined, 'Neon Signs'), 'Neon Signs in Muscat, Oman | Creative Screens');
  assert.equal(serviceTitle('en', 'long', undefined, 'A Very Long Name Of A Service The Client Typed'), 'A Very Long Name Of A Service The Client Typed in Muscat');
});

test('descriptions keep the page\'s own words, add who and where when there is room, and never run on', () => {
  assert.equal(pageDescription('en', 'Short line.'), 'Short line. Creative Screens, Muscat: get a quote on WhatsApp.');
  const long = 'word '.repeat(60).trim();
  const cut = pageDescription('en', long);
  assert.ok(cut.length <= 160 && cut.endsWith('…') && !cut.includes('wor…'), cut);
});

test('the sitemap lists every service and range once, and nothing kept out of search', () => {
  const paths = publicPaths();
  assert.equal(new Set(paths).size, paths.length);
  for (const s of allServices) assert.ok(paths.includes(`/services/${s.slug}/`), s.slug);
  assert.ok(paths.includes('/services/signage/3d-letters/'));
  assert.ok(paths.includes('/services/custom-gifts/water-bottles/'));
  for (const hidden of ['/lab/', '/preview/', '/privacy/']) assert.ok(!paths.includes(hidden), hidden);
});

test('the business details come from the settings, and unconfirmed ones stay out', () => {
  const ld = businessLd('en');
  assert.equal(ld['@id'], `${site.url}/#business`);
  assert.equal(ld.address.addressCountry, 'OM');
  assert.ok(ld.telephone.startsWith('+968'));
  assert.ok(!JSON.stringify(ld).includes('to confirm'));
  assert.ok(!('sameAs' in ld) || ld.sameAs!.length > 0);
});

test('a service names its provider and its own address', () => {
  const ld = serviceLd('ar', { name: 'الحروف البارزة', description: 'x', path: '/services/signage/3d-letters/' });
  assert.equal(ld.url, `${site.url}/ar/services/signage/3d-letters/`);
  assert.deepEqual(ld.provider, { '@id': `${site.url}/#business` });
});
