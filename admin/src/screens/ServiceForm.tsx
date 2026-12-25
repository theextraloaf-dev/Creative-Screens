import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { Range, Service } from '../../../content/schema.ts';
import { linkTo } from '../kinds.ts';
import { move, removeAt } from '../lists.ts';
import { Dialog } from '../ui/Dialog.tsx';
import { Card, Pair, RowTools } from '../ui/Fields.tsx';
import { PhotoField, PhotoList, Thumb } from '../ui/Photo.tsx';

const blankRange = (): Range => ({ slug: '', name: { en: '', ar: '' }, intro: { en: '', ar: '' }, types: [], products: [] });
const countOf = (r: Range) => [r.types.length && `${r.types.length} types`, r.products.length && `${r.products.length} products`].filter(Boolean).join(' · ').replace(/\b1 (type|product)s/g, '1 $1') || 'Empty';

export function ServiceForm({ service: s, id, onChange }: { service: Service; id: string; onChange: (s: Service) => void }) {
  const [removing, setRemoving] = useState<number | null>(null);
  const add = () => {
    onChange({ ...s, ranges: [...s.ranges, blankRange()] });
    window.location.hash = linkTo('services', id, s.ranges.length);
  };
  const remove = () => {
    if (removing !== null) onChange({ ...s, ranges: removeAt(s.ranges, removing) });
    setRemoving(null);
  };
  return (
    <>
      <Card title="The basics">
        <Pair label="Name" value={s.name} onChange={(name) => onChange({ ...s, name })} max={60} />
        <Pair label="Short line" hint="One sentence on what this service is." value={s.line} onChange={(line) => onChange({ ...s, line })} max={300} long />
        <Pair label="Longer text" hint="Optional. Shown at the top of the service's own page in place of the short line." value={s.about ?? { en: '', ar: '' }} onChange={(about) => onChange({ ...s, about })} max={600} long optional />
      </Card>
      <Card title="Photos">
        <PhotoField label="Main photo" hint="Shown on the service's card and at the top of its page. Upright photos work best." src={s.photo?.src} onChange={(src) => onChange({ ...s, photo: { src, look: 'photo' } })} />
        <PhotoList label="More photos" hint="Shown beside the main photo at the top of the page." max={12} photos={s.gallery.map((g) => ({ src: g.src, tag: g.video ? 'Video' : undefined }))}
          onAdd={(srcs) => onChange({ ...s, gallery: [...s.gallery, ...srcs.map((src) => ({ src }))] })} onRemove={(i) => onChange({ ...s, gallery: removeAt(s.gallery, i) })} />
      </Card>
      <Card title="What we make" note="Your ranges. Each has its own page on the website. Open one to change what is in it." action={<button type="button" className="btn btn--small" data-waits onClick={add}><Plus size={16} aria-hidden="true" />Add a range</button>}>
        {s.ranges.length === 0 && <p className="empty">No ranges yet. For example, Signage has "3D letters" and "Lightboxes".</p>}
        <ul className="rows rows--inside">
          {s.ranges.map((r, i) => (
            <li key={r.slug || `new-${i}`} className="row">
              <a className="row__link" href={linkTo('services', id, i)}>
                <Thumb src={r.types.find((t) => t.photo)?.photo?.src ?? r.products.find((p) => p.photo)?.photo?.src} whole={!r.types.some((t) => t.photo)} />
                <span className="row__text"><b>{r.name.en || 'New range'}</b><small>{countOf(r)}</small></span>
              </a>
              <RowTools name={r.name.en || 'range'} i={i} count={s.ranges.length} onMove={(to) => onChange({ ...s, ranges: move(s.ranges, i, to) })} onRemove={() => setRemoving(i)} />
            </li>
          ))}
        </ul>
      </Card>
      {removing !== null && (
        <Dialog title={`Remove ${s.ranges[removing].name.en || 'this range'}?`} onClose={() => setRemoving(null)} actions={<>
          <button type="button" className="btn btn--plain" onClick={() => setRemoving(null)}>Keep it</button>
          <button type="button" className="btn btn--danger" onClick={remove}>Remove</button>
        </>}><p>Everything in it goes too. Nothing is final until you save.</p></Dialog>
      )}
    </>
  );
}
