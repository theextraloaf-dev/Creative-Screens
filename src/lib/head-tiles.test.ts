import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { subCategories } from '../data/sub-categories.ts';
import { jobs } from '../data/jobs.ts';
import { rangeCovers, rangeMedia, serviceCover, serviceMedia } from '../data/service-media.ts';
import { jobHead, oneOfEach, pickTiles, rangeHead, rangeTiles, serviceTiles, titleSize } from './head-tiles.ts';

test('a head shows at most four pictures, each once, in the order given', () => {
  const t = (src: string) => ({ src });
  assert.deepEqual(pickTiles([t('a'), t('b')], [t('b'), t('c')], [t('d'), t('e')]).map((x) => x.src), ['a', 'b', 'c', 'd']);
  assert.deepEqual(pickTiles([], []), []);
});

test('a service row takes one picture from each range before a second from any', () => {
  const firsts = subCategories.signage.map((r) => rangeTiles('signage', r, 'Render')[0].src);
  assert.deepEqual(oneOfEach('signage', 'Render').slice(0, firsts.length).map((t) => t.src), firsts);
  assert.deepEqual(oneOfEach('nope', 'Render'), []);
});

test('every range fills its row, leading with its own picture', () => {
  for (const [service, list] of Object.entries(subCategories)) for (const range of list) {
    const tiles = rangeHead(service, range, 'Render');
    assert.equal(tiles.length, 4, `${service}/${range}`);
    const first = rangeCovers[`${service}/${range}`] ?? rangeMedia[`${service}/${range}`]?.[0].still ?? rangeTiles(service, range, 'Render')[0]?.src;
    if (first) assert.equal(tiles[0].src, first, `${service}/${range}`);
  }
});

test('a design render says so wherever its range is shown; stock and own photos do not', () => {
  const tag = (tiles: { src: string; tag?: string }[], name: string) => tiles.find((t) => t.src === `/subcategories/${name}.webp`)?.tag;
  const signs = rangeTiles('signage', 'shop-fronts', 'Render');
  assert.equal(tag(signs, 'signage/pylon-sign'), 'Render');
  assert.equal(tag(signs, 'signage/unlit-3d'), undefined);
  assert.equal(tag(rangeHead('exhibitions-events', 'fabrication', 'Render'), 'exhibitions-events/kiosks'), 'Render');
});

test('the vehicle page opens with our own clips of the job, each with its still', () => {
  const clips = rangeHead('graphics', 'fleet-wraps', 'Render').filter((t) => t.video?.startsWith('/video/svc/vehicle-'));
  assert.equal(clips.length, 3);
  for (const t of clips) assert.ok(fs.existsSync(`public${t.video}`) && fs.existsSync(`public${t.src}`), t.src);
});

test("a job's row shows its own photos first; every other picture says what it is", () => {
  const labels = { sample: 'Sample', illustration: 'For illustration', render: 'Render' };
  const booth = { ...jobs[0], slug: 'booth', service: 'exhibitions-events', photos: ['/own.webp'] };
  for (const job of [...jobs, booth]) {
    const tiles = jobHead(job, labels);
    assert.equal(tiles.length, 4, job.slug);
    assert.deepEqual(tiles.slice(0, job.photos.length).map((t) => t.src), job.photos.slice(0, 4), job.slug);
    assert.ok(tiles.every((t) => job.photos.includes(t.src) !== [labels.illustration, labels.render].includes(t.tag ?? '')), job.slug);
  }
  assert.equal(jobHead(booth, labels)[1].tag, labels.render, 'a design visual never passes for a photo');
});

test('a service or range page never opens with a job photo: only the job and work pages show those', () => {
  const ofJobs = new Set(jobs.flatMap((j) => j.photos));
  for (const [service, list] of Object.entries(subCategories)) {
    // the service's own cover, footage and range pictures may stand in a job too: those are the service's
    const own = new Set([serviceCover[service]?.src, ...(serviceMedia[service] ?? []).map((m) => m.still), ...list.flatMap((r) => rangeTiles(service, r, 'Render')).map((t) => t.src)]);
    const heads = [serviceTiles(service, 'Render'), ...list.map((r) => rangeHead(service, r, 'Render'))].flat();
    assert.deepEqual(heads.map((t) => t.src).filter((src) => ofJobs.has(src) && !own.has(src)), [], service);
  }
});

test('long titles are set a size down', () => {
  assert.equal(titleSize(['Nine trades,', 'one workshop in Muscat.']), '');
  assert.equal(titleSize(['Signage', 'in Muscat.']), '');
  assert.match(titleSize(['Customised Acrylic Works & Custom Awards', 'in Muscat.']), /is-wordy/);
  assert.match(titleSize(['Branded caps for a staff day,', 'Sohar.']), /is-wordy/);
  assert.match(titleSize(['Promotional print,', 'your way.']), /is-long/);
});

const inner = fs.existsSync('out')
  ? fs.readdirSync('out', { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/'))
    .filter((f) => /^(ar\/)?(services|work|about|privacy)\/(.*\/)?index\.html$/.test(f))
  : [];

test('every inner page opens the same way: breadcrumb, label, two-tone title, line, quote button, pictures', { skip: !inner.length && 'no build' }, () => {
  const parts: [string, RegExp][] = [
    ['breadcrumb', /class="ag-crumbs"/], ['label', /class="ag-label/], ['two-tone title', /<h1[^>]*ag-page-head__title[\s\S]*?is-soft[\s\S]*?<\/h1>/],
    ['line', /class="ag-lead"/], ['round quote button', /class="ag-btn ag-btn--dark"/], ['pictures', /class="ag-tiles |class="ag-svh__film"/],
  ];
  const missing = inner.flatMap((f) => {
    const html = fs.readFileSync(`out/${f}`, 'utf8');
    const from = html.indexOf('ag-page-head ');
    const head = from < 0 ? '' : html.slice(from, html.indexOf('</section>', from));
    return parts.filter(([, re]) => !re.test(head)).map(([name]) => `${f}: ${name}`);
  });
  assert.deepEqual(missing, []);
});
