import type { Product, Range, RangeType, Service } from '../../../content/schema.ts';
import { move, removeAt, replaceAt } from '../lists.ts';
import { Card, Pair, RowTools, Toggle } from '../ui/Fields.tsx';
import { PhotoField } from '../ui/Photo.tsx';

const empty = () => ({ en: '', ar: '' });

export function RangeForm({ service, at, onChange }: { service: Service; at: number; onChange: (s: Service) => void }) {
  const r = service.ranges[at];
  const set = (next: Partial<Range>) => onChange({ ...service, ranges: replaceAt(service.ranges, at, { ...r, ...next }) });
  const setType = (i: number, next: RangeType) => set({ types: replaceAt(r.types, i, next) });
  const setProduct = (i: number, next: Product) => set({ products: replaceAt(r.products, i, next) });

  return (
    <>
      <Card title="The basics">
        <Pair label="Name" value={r.name} onChange={(name) => set({ name })} max={60} />
        <Pair label="Explanation" hint="One or two sentences on what this range covers." value={r.intro} onChange={(intro) => set({ intro })} max={600} long />
      </Card>
      <Card title="Types" note="The kinds of thing in this range, each with a photo and a line." action={<button type="button" className="btn btn--small" onClick={() => set({ types: [...r.types, { slug: '', name: empty(), line: empty() }] })}>Add a type</button>}>
        <ul className="parts">
          {r.types.map((t, i) => (
            <li key={t.slug || `new-${i}`} className="part">
              <header><b>{t.name.en || 'New type'}</b><RowTools name={t.name.en || 'type'} i={i} count={r.types.length} onMove={(to) => set({ types: move(r.types, i, to) })} onRemove={() => set({ types: removeAt(r.types, i) })} /></header>
              <PhotoField label="Photo" hint={t.photo?.source ? 'This is a stock photo. Your own will look better.' : 'Square photos work best. Without one, the type shows as text.'} src={t.photo?.src} onChange={(src) => setType(i, { ...t, photo: { src } })} onRemove={() => setType(i, { slug: t.slug, name: t.name, line: t.line })} />
              <Pair label="Name" value={t.name} onChange={(name) => setType(i, { ...t, name })} max={60} />
              <Pair label="Short line" value={t.line} onChange={(line) => setType(i, { ...t, line })} max={300} long />
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Products" note="Single items with just a name and a photo, such as a mug or a trophy." action={<button type="button" className="btn btn--small" onClick={() => set({ products: [...r.products, { slug: '', name: empty() }] })}>Add a product</button>}>
        <ul className="parts">
          {r.products.map((p, i) => (
            <li key={p.slug || `new-${i}`} className="part">
              <header><b>{p.name.en || 'New product'}</b><RowTools name={p.name.en || 'product'} i={i} count={r.products.length} onMove={(to) => set({ products: move(r.products, i, to) })} onRemove={() => set({ products: removeAt(r.products, i) })} /></header>
              <PhotoField label="Photo" src={p.photo?.src} whole={p.photo?.look === 'object'} onChange={(src) => setProduct(i, { ...p, photo: { src, look: p.photo?.look ?? 'object' } })} />
              {p.photo && <Toggle label="Show the whole product" hint="Best for a product on a white background. Off: the photo fills the frame." checked={p.photo.look === 'object'} onChange={(on) => p.photo && setProduct(i, { ...p, photo: { ...p.photo, look: on ? 'object' : 'photo' } })} />}
              <Pair label="Name" value={p.name} onChange={(name) => setProduct(i, { ...p, name })} max={80} arabicOptional />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
