/* One type or product inside a range: a single line until it is opened. */
import { ChevronDown } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { RowTools } from './Fields.tsx';
import { Thumb } from './Photo.tsx';

export function Part({ name, note, src, whole, unfinished, startOpen, i, count, onMove, onRemove, children }: {
  name: string; note?: string; src?: string; whole?: boolean; unfinished: boolean; startOpen: boolean; i: number; count: number; onMove: (to: number) => void; onRemove: () => void; children: ReactNode;
}) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  return (
    <li className={`part${open ? ' is-open' : ''}`}>
      <div className="part__head">
        <button type="button" className="part__toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <ChevronDown size={18} aria-hidden="true" />
          <Thumb src={src} whole={whole} />
          <span className="row__text"><b>{name}</b>{note && !open && <small>{note}</small>}</span>
          {unfinished && <span className="tag tag--warn">Unfinished</span>}
        </button>
        <RowTools name={name} i={i} count={count} onMove={onMove} onRemove={onRemove} />
      </div>
      <div className="part__body" id={id} hidden={!open}>{children}</div>
    </li>
  );
}
