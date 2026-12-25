import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { mediaFiles, publishIssues, visibleOnly } from './checks.ts';
import { changes, same } from './diff.ts';
import { fullNumber, isPhone } from './phones.ts';
import { contentSchema, entrySchemas, IMAGE_PATH, KINDS, type Content, type Service } from './schema.ts';
import { fillServiceSlugs, newSlug, slugify, uniqueSlug } from './slugs.ts';

const seed = (): Content => contentSchema.parse(Object.fromEntries(KINDS.map((k) => [k, JSON.parse(fs.readFileSync(`content/${k}.json`, 'utf8'))])));
const newService = (over: Partial<Service> = {}): Service => ({
  slug: 'neon', visible: true, name: { en: 'Neon', ar: 'نيون' }, line: { en: 'Neon signs.', ar: 'لوحات نيون.' }, photo: { src: '/services/signage.webp', look: 'photo' }, gallery: [],
  ranges: [{ slug: 'letters', name: { en: 'Letters', ar: 'حروف' }, intro: { en: 'Bent glass.', ar: 'زجاج.' }, types: [{ slug: 'open', name: { en: 'Open', ar: 'مفتوح' }, line: { en: 'An open sign.', ar: 'لوحة.' } }], products: [] }],
  ...over,
});

test('the content in the repository is valid, complete, and every picture it names exists', () => {
  const c = seed();
  assert.deepEqual(publishIssues(c), []);
  const paths = [...JSON.stringify(c).matchAll(/"(\/(?:services|subcategories|gifts|clients|video|img)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(paths.length > 100);
  for (const p of paths) assert.ok(fs.existsSync(path.join('public', p)), p);
});

test('slugs of every list are unique', () => {
  const c = seed();
  for (const list of [c.services, c.work, c.clients, c.faq] as { slug: string }[][]) assert.equal(new Set(list.map((x) => x.slug)).size, list.length);
});

test('drafts may be incomplete, but nothing unknown or unsafe is accepted', () => {
  assert.ok(entrySchemas.services.safeParse(newService({ name: { en: '', ar: '' }, photo: undefined, ranges: [] })).success);
  assert.ok(!entrySchemas.services.safeParse({ ...newService(), extra: 1 }).success);
  for (const bad of ['https://evil.example/a.webp', '/media/../secret.webp', '/media/a.svg', '//evil.example/a.png', '/etc/a.png', '/media/a.webp?x']) assert.ok(!IMAGE_PATH.test(bad), bad);
  assert.ok(IMAGE_PATH.test('/subcategories/signage/3d-letters.webp'));
  const s = seed().settings;
  assert.ok(!entrySchemas.settings.safeParse({ ...s, socials: { ...s.socials, instagram: 'javascript:alert(1)' } }).success);
  assert.ok(entrySchemas.settings.safeParse({ ...s, socials: { ...s.socials, instagram: 'https://instagram.com/x' } }).success);
});

test('publishing asks for both languages, and only for what is shown', () => {
  const c = seed();
  const bare = newService({ name: { en: 'Neon', ar: '' } });
  assert.deepEqual(publishIssues({ ...c, services: [...c.services, bare] }).map((i) => [i.id, i.message]), [['neon', 'Name is missing in Arabic']]);
  assert.deepEqual(publishIssues({ ...c, services: [...c.services, { ...bare, visible: false }] }), []);
});

test('the longer text of a service is optional, but never in one language only', () => {
  const c = seed();
  const withAbout = (about: Service['about']) => publishIssues({ ...c, services: [...c.services, newService({ about })] }).map((i) => i.message);
  assert.deepEqual(withAbout(undefined), []);
  assert.deepEqual(withAbout({ en: '', ar: '' }), []);
  assert.deepEqual(withAbout({ en: 'We bend glass.', ar: 'نثني الزجاج.' }), []);
  assert.deepEqual(withAbout({ en: 'We bend glass.', ar: '' }), ['Longer text is missing in Arabic']);
});

test('a problem inside a range says which range', () => {
  const c = seed(), s = newService();
  const broken = newService({ ranges: [s.ranges[0], { slug: '', name: { en: 'Tubes', ar: '' }, intro: { en: 'x', ar: 'س' }, types: [], products: [{ slug: '', name: { en: '', ar: '' } }] }] });
  const issues = publishIssues({ ...c, services: [...c.services, broken] });
  assert.ok(issues.every((i) => i.range === 1));
  assert.deepEqual(issues.map((i) => i.message), ['Tubes: name is missing in Arabic', 'Tubes, product 1: name is missing in English', 'Tubes, product 1: photo is missing']);
});

test('a job needs a photo and a service that is shown', () => {
  const c = seed();
  const work = [{ ...c.work[0], photos: [], service: 'nope' }, { ...c.work[1], service: 'neon' }];
  assert.deepEqual(publishIssues({ ...c, services: [...c.services, newService({ visible: false })], work }).map((i) => i.message),
    ['Add at least one photo', 'Choose a service', 'Its service, Neon, is hidden. Show the service, or hide this job']);
});

test('contact details and empty lists are checked', () => {
  const c = seed();
  const messages = publishIssues({ ...c, faq: [], clients: c.clients.map((x) => ({ ...x, visible: false })), settings: { ...c.settings, whatsapp: '12', phones: ['+968 9'], email: 'nope' } }).map((i) => i.message);
  assert.equal(messages.filter((m) => m.startsWith('The site needs')).length, 2);
  assert.equal(messages.filter((m) => /complete|right/.test(m)).length, 3);
});

test('hidden items never leave the admin; uploads are found', () => {
  const file = '0f8fad5b-d9cb-469f-a165-70867728950e.webp';
  const c = { ...seed(), services: [newService({ photo: { src: `/media/${file}`, look: 'photo' } }), newService({ slug: 'b', visible: false })] };
  assert.deepEqual(visibleOnly(c).services.map((s) => s.slug), ['neon']);
  assert.deepEqual(mediaFiles(c), [file]);
});

test('slugs: from English names, unique, and fixed once made', () => {
  assert.equal(slugify('  Café & Bar Signs! '), 'cafe-and-bar-signs');
  assert.equal(slugify('لوحات'), '');
  assert.equal(uniqueSlug('a', new Set(['a', 'a-2'])), 'a-3');
  assert.equal(newSlug('services', newService({ name: { en: 'لوحات', ar: '' } }), new Set()), 'services');
  assert.equal(newSlug('work', seed().work[0], new Set()), slugify(seed().work[0].title.en));
  const s = newService();
  const filled = fillServiceSlugs({ ...s, ranges: [
    { ...s.ranges[0], name: { en: 'Renamed', ar: 'x' }, types: [...s.ranges[0].types, { slug: '', name: { en: 'Open', ar: '' }, line: { en: '', ar: '' } }] },
    { ...s.ranges[0], slug: '', name: { en: 'Renamed', ar: 'x' }, types: [{ slug: '', name: { en: 'Open', ar: '' }, line: { en: '', ar: '' } }] },
  ] });
  assert.deepEqual(filled.ranges.map((r) => r.slug), ['letters', 'renamed']);
  assert.deepEqual(filled.ranges.map((r) => r.types.map((t) => t.slug)), [['open', 'open-2'], ['open-3']]);
});

test('phone numbers dial in full however they are written', () => {
  assert.equal(fullNumber('9578 1216'), '96895781216');
  assert.equal(fullNumber('+968 9578 1216'), '96895781216');
  assert.equal(fullNumber('00968 95781216'), '96895781216');
  assert.ok(isPhone('9578 1216') && !isPhone('957'));
});

test('changes: added, edited, removed and reordered, whatever the key order', () => {
  const live = seed();
  assert.deepEqual(changes(seed(), live), []);
  assert.ok(same({ a: 1, b: [1] }, { b: [1], a: 1, c: undefined }) && !same([1, 2], [2, 1]) && !same({ a: 1 }, null));
  const [first, second, ...rest] = live.clients;
  const draft: Content = { ...live, services: [...live.services, newService()], clients: [second, first, ...rest.slice(1)], home: { ...live.home, topBar: { en: 'New', ar: 'جديد' } } };
  assert.deepEqual(changes(draft, live).map((c) => [c.kind, c.what]), [['services', 'added'], ['clients', 'removed'], ['clients', 'reordered'], ['home', 'edited']]);
});

test("a range's group picture and longer text are optional, and the text is never in one language only", () => {
  const c = seed(), s = newService();
  const range = (over: object): Service => newService({ ranges: [{ ...s.ranges[0], ...over }] });
  const messages = (over: object) => publishIssues({ ...c, services: [...c.services, range(over)] }).map((i) => [i.range, i.message]);
  assert.ok(entrySchemas.services.safeParse(range({ cover: '/gifts/groups/drinkware.webp', about: { en: 'x', ar: 'س' } })).success);
  assert.ok(!entrySchemas.services.safeParse(range({ cover: 'https://evil.example/a.webp' })).success);
  assert.deepEqual(messages({}), []);
  assert.deepEqual(messages({ about: { en: '', ar: '' } }), []);
  assert.deepEqual(messages({ about: { en: 'Bent by hand.', ar: '' } }), [[0, 'Letters: longer text is missing in Arabic']]);
});

test('no range lists a product twice, and every product is named in both languages', () => {
  for (const s of seed().services) for (const r of s.ranges) {
    assert.equal(new Set(r.products.map((p) => p.slug)).size, r.products.length, `${s.slug}/${r.slug}: a product twice`);
    for (const p of r.products) assert.ok(p.name.en && p.name.ar, `${s.slug}/${r.slug}/${p.slug}`);
  }
});
