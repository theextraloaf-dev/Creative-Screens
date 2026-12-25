import { Plus } from 'lucide-react';
import type { Bi, Product, Range, RangeType, Service } from '../../../content/schema.ts';
import { RANGE_PHOTOS } from '../../../content/schema.ts';
import { ONE_PAGE } from '../../../src/data/service-pages.ts';
import { move, removeAt, replaceAt } from '../lists.ts';
import { Card, Pair, Toggle } from '../ui/Fields.tsx';
import { Part } from '../ui/Part.tsx';
import { PhotoField, PhotoList } from '../ui/Photo.tsx';
import { useKeys } from '../ui/useKeys.ts';

const empty = () => ({ en: '', ar: '' });
const both = (b: Bi) => b.en.trim() !== '' && b.ar.trim() !== '';

export function RangeForm({ service, at, onChange }: { service: Service; at: number; onChange: (s: Service) => void }) {
  const r = service.ranges[at];
  const gallery = r.gallery ?? [];
  const ownPage = !ONE_PAGE.has(service.slug); // else its types show on the service's page, with no top photos or products
  const types = useKeys(r.types.length), products = useKeys(r.products.length);
  const set = (next: Partial<Range>) => onChange({ ...service, ranges: replaceAt(service.ranges, at, { ...r, ...next }) });
  const setType = (i: number, next: RangeType) => set({ types: replaceAt(r.types, i, next) });
  const setProduct = (i: number, next: Product) => set({ products: replaceAt(r.products, i, next) });
  const addType = <button type="button" className="btn btn--small" onClick={() => set({ types: [...r.types, { slug: '', name: empty(), line: empty() }] })}><Plus size={16} aria-hidden="true" />Add a type</button>;
  const addProduct = <button type="button" className="btn btn--small" onClick={() => set({ products: [...r.products, { slug: '', name: empty() }] })}><Plus size={16} aria-hidden="true" />Add a product</button>;

  return (
    <>
      <Card title="The basics">
        <Pair label="Name" value={r.name} onChange={(name) => set({ name })} max={60} />
        <Pair label="Explanation" hint="One or two sentences on what this range covers." value={r.intro} onChange={(intro) => set({ intro })} max={600} long />
        {ownPage && <Pair label="Longer text" hint="Optional. Good to know before ordering, shown further down the range's own page." value={r.about ?? empty()} onChange={(about) => set({ about })} max={600} long optional />}
      </Card>
      {ownPage && <Card title="Photos">
        <PhotoField label="Main picture" hint="Optional. One picture for the whole range, such as several products together. It shows on the range's card and first on its page." src={r.cover} onChange={(cover) => set({ cover })} onRemove={() => set({ cover: undefined })} />
        <PhotoList label="Photos for the top of the page" hint="Optional. Up to four of your own photos of this range, in the order they show." max={RANGE_PHOTOS} photos={gallery.map((g) => ({ src: g.src, tag: g.video ? 'Video' : undefined }))}
          onAdd={(srcs) => set({ gallery: [...gallery, ...srcs.map((src) => ({ src }))] })} onRemove={(i) => set({ gallery: removeAt(gallery, i) })} onFirst={(i) => set({ gallery: move(gallery, i, 0) })} />
      </Card>}
      <Card title="Types" note="The kinds of thing in this range. Open one to change its photo or words." action={addType}>
        {r.types.length === 0 && <p className="empty">No types yet. For example, "3D letters" has acrylic letters and metal letters.</p>}
        <ul className="parts">
          {r.types.map((t, i) => (
            <Part key={types.keys[i]} name={t.name.en || 'New type'} note={t.line.en} src={t.photo?.src} unfinished={!both(t.name) || !both(t.line)} startOpen={!t.slug} i={i} count={r.types.length}
              onMove={(to) => { types.moveKey(i, to); set({ types: move(r.types, i, to) }); }} onRemove={() => { types.dropKey(i); set({ types: removeAt(r.types, i) }); }}>
              <PhotoField label="Photo" hint={t.photo?.source ? 'This is a stock photo. Your own will look better.' : t.photo?.render ? 'This is a design render, labelled as one. A photo of your own work will look better.' : 'Square photos work best. Without one, the type shows as text.'} src={t.photo?.src} onChange={(src) => setType(i, { ...t, photo: { src } })} onRemove={() => setType(i, { slug: t.slug, name: t.name, line: t.line })} />
              <Pair label="Name" value={t.name} onChange={(name) => setType(i, { ...t, name })} max={60} />
              <Pair label="Short line" value={t.line} onChange={(line) => setType(i, { ...t, line })} max={300} long />
            </Part>
          ))}
        </ul>
      </Card>
      {ownPage && <Card title="Products" note="Single items with just a name and a photo, such as a mug or a trophy." action={addProduct}>
        {r.products.length === 0 && <p className="empty">No products in this range.</p>}
        <ul className="parts">
          {r.products.map((p, i) => (
            <Part key={products.keys[i]} name={p.name.en || 'New product'} src={p.photo?.src} whole={p.photo?.look === 'object'} unfinished={!p.name.en.trim() || !p.photo} startOpen={!p.slug} i={i} count={r.products.length}
              onMove={(to) => { products.moveKey(i, to); set({ products: move(r.products, i, to) }); }} onRemove={() => { products.dropKey(i); set({ products: removeAt(r.products, i) }); }}>
              <PhotoField label="Photo" src={p.photo?.src} whole={p.photo?.look === 'object'} onChange={(src) => setProduct(i, { ...p, photo: { src, look: p.photo?.look ?? 'object' } })} />
              {p.photo && <Toggle label="Show the whole product" hint="Best for a product on a white background. Off: the photo fills the frame." checked={p.photo.look === 'object'} onChange={(on) => p.photo && setProduct(i, { ...p, photo: { ...p.photo, look: on ? 'object' : 'photo' } })} />}
              <Pair label="Name" value={p.name} onChange={(name) => setProduct(i, { ...p, name })} max={80} arabicOptional />
            </Part>
          ))}
        </ul>
      </Card>}
    </>
  );
}
