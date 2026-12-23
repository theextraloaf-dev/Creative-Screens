import { ImagePlus, Upload } from 'lucide-react';
import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type DragEvent } from 'react';
import { api, imageUrl } from '../api.ts';
import { prepare } from '../image.ts';

export function Thumb({ src, whole = false, className = '' }: { src?: string; whole?: boolean; className?: string }) {
  return <span className={`thumb ${whole ? 'thumb--whole' : ''} ${className}`}>{src ? <img src={imageUrl(src)} alt="" loading="lazy" /> : <ImagePlus size={20} aria-label="No photo" />}</span>;
}

/** Told +1 when an upload starts and -1 when it ends, so a form is not saved without its photo. */
export const UploadCount = createContext<(by: 1 | -1) => void>(() => undefined);

/** Chooses, shrinks and uploads, at most `limit` files, one after another in the order they were picked. */
function useUpload(limit: number, onDone: (srcs: string[]) => void) {
  const count = useContext(UploadCount);
  // the newest callback: it carries what was typed while the upload ran
  const latest = useRef(onDone);
  useLayoutEffect(() => { latest.current = onDone; });
  // a field that has gone must not write its old copy of the form back
  const here = useRef(true);
  useLayoutEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const send = async (picked: File[]) => {
    const files = picked.slice(0, limit);
    if (files.length === 0 || busy) return;
    setBusy(true); setError(''); count(1);
    const done: string[] = [];
    try {
      for (const f of files) done.push((await api.upload(await prepare(f))).src);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The photo could not be uploaded. Try again.');
    }
    if (done.length && here.current) latest.current(done);
    setBusy(false); count(-1);
  };
  const drop = {
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => { e.preventDefault(); void send([...e.dataTransfer.files]); },
  };
  return { busy, error, send, drop };
}

function Pick({ label, busy, multiple, tile = false, onFiles }: { label: string; busy: boolean; multiple?: boolean; tile?: boolean; onFiles: (f: File[]) => void }) {
  const id = useId();
  return (
    <>
      <input id={id} className="sr pick" type="file" accept="image/*" multiple={multiple} disabled={busy} onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
      <label htmlFor={id} className={tile ? 'add-tile' : 'btn btn--small'} aria-disabled={busy}>{tile ? <ImagePlus size={24} aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />}{busy ? 'Uploading…' : label}</label>
    </>
  );
}

export function PhotoField({ label, hint, src, whole, onChange, onRemove }: {
  label: string; hint?: string; src?: string; whole?: boolean; onChange: (src: string) => void; onRemove?: () => void;
}) {
  const { busy, error, send, drop } = useUpload(1, ([first]) => onChange(first));
  return (
    <div className="photo" role="group" aria-label={label} {...drop}>
      <Thumb src={src} whole={whole} className="thumb--big" />
      <div>
        <span className="field__label">{label}</span>
        {hint && <p className="hint">{hint}</p>}
        <div className="photo__actions">
          <Pick label={src ? 'Replace photo' : 'Choose photo'} busy={busy} onFiles={(f) => void send(f)} />
          {src && onRemove && <button type="button" className="link" onClick={onRemove}>Remove</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  );
}

export function PhotoList({ label, hint, photos, max, whole, onAdd, onRemove, onFirst }: {
  label: string; hint?: string; photos: { src: string; tag?: string }[]; max: number; whole?: boolean; onAdd: (srcs: string[]) => void; onRemove: (i: number) => void; onFirst?: (i: number) => void;
}) {
  const room = max - photos.length;
  const { busy, error, send, drop } = useUpload(room, onAdd);
  return (
    <div className="field" role="group" aria-label={label} {...drop}>
      <span className="field__label">{label}</span>
      {hint && <p className="hint">{hint}</p>}
      <ul className="photos">
        {photos.map((p, i) => (
          <li key={`${p.src}-${i}`}>
            <Thumb src={p.src} whole={whole} className="thumb--big" />
            {(p.tag || (onFirst && i === 0)) && <span className="photos__tag">{p.tag ?? 'Main photo'}</span>}
            <span className="photos__tools">
              {onFirst && i > 0 && <button type="button" className="link" onClick={() => onFirst(i)}>Make main</button>}
              <button type="button" className="link" aria-label={`Remove photo ${i + 1}`} onClick={() => onRemove(i)}>Remove</button>
            </span>
          </li>
        ))}
        {room > 0 && <li><Pick tile label={photos.length ? 'Add photos' : 'Choose photos'} busy={busy} multiple onFiles={(f) => void send(f)} /><small className="hint">or drop them here</small></li>}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
