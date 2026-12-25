import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import type { Bi } from '../../../content/schema.ts';

export function Card({ title, note, children, action }: { title: string; note?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card" data-section={title} tabIndex={-1}>
      <header className="card__head"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>
      {children}
    </section>
  );
}

export function Text({ label, hint, value, onChange, max = 160, type = 'text', placeholder }: {
  label: string; hint?: string; value: string; onChange: (v: string) => void; max?: number; type?: 'text' | 'email' | 'tel' | 'url'; placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} maxLength={max} placeholder={placeholder} aria-describedby={hint ? `${id}-h` : undefined} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="hint" id={`${id}-h`}>{hint}</p>}
    </div>
  );
}

const COUNT_FROM = 0.8;   // how full a text is before its length is shown

/** One text in both languages, side by side. An empty side says so. */
/** `optional`: both boxes may stay empty, but not only one of them. */
export function Pair({ label, hint, value, onChange, max = 160, long = false, arabicOptional = false, optional = false }: {
  label: string; hint?: string; value: Bi; onChange: (v: Bi) => void; max?: number; long?: boolean; arabicOptional?: boolean; optional?: boolean;
}) {
  const id = useId();
  const box = (lang: 'en' | 'ar') => {
    const props = {
      id: `${id}-${lang}`, value: value[lang], maxLength: max, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', 'aria-describedby': hint ? `${id}-h` : undefined,
      onChange: (e: { target: { value: string } }) => onChange({ ...value, [lang]: e.target.value }),
    } as const;
    const missing = !value[lang].trim() && !(lang === 'ar' && arabicOptional) && !(optional && !value.en.trim() && !value.ar.trim());
    return (
      <div className={`pair__side${missing ? ' is-missing' : ''}`}>
        <label htmlFor={props.id}><span className="sr">{label}, </span>{lang === 'en' ? 'English' : 'Arabic'}{lang === 'ar' && arabicOptional && ' (optional)'}{missing && <em>needed</em>}{value[lang].length >= max * COUNT_FROM && <small>{value[lang].length} of {max}</small>}</label>
        {long ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
      </div>
    );
  };
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field__label" aria-hidden="true">{label}</span>
      <div className="pair">{box('en')}{box('ar')}</div>
      {hint && <p className="hint" id={`${id}-h`}>{hint}</p>}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle__track" aria-hidden="true" />
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
    </label>
  );
}

export function Choice({ label, hint, value, options, onChange }: { label: string; hint?: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

/** Up, down and remove for one line of a list. */
export function RowTools({ name, i, count, onMove, onRemove }: { name: string; i: number; count: number; onMove: (to: number) => void; onRemove?: () => void }) {
  return (
    <span className="tools" data-waits>
      <button type="button" className="tool" disabled={i === 0} aria-label={`Move ${name} up`} title="Move up" onClick={() => onMove(i - 1)}><ArrowUp size={18} aria-hidden="true" /></button>
      <button type="button" className="tool" disabled={i === count - 1} aria-label={`Move ${name} down`} title="Move down" onClick={() => onMove(i + 1)}><ArrowDown size={18} aria-hidden="true" /></button>
      {onRemove && <button type="button" className="tool tool--danger" aria-label={`Remove ${name}`} title="Remove" onClick={onRemove}><X size={18} aria-hidden="true" /></button>}
    </span>
  );
}
