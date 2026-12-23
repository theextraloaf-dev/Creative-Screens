import { useEffect, useRef, type ReactNode } from 'react';

export function Dialog({ title, children, actions, onClose }: { title: string; children: ReactNode; actions: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); d?.querySelector<HTMLElement>('[data-first]')?.focus(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2>{title}</h2>
      <div className="dialog__body">{children}</div>
      <footer>{actions}</footer>
    </dialog>
  );
}
