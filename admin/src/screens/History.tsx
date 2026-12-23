import { useEffect, useState } from 'react';
import { api, type Version } from '../api.ts';
import type { Shared } from '../App.tsx';
import { Dialog } from '../ui/Dialog.tsx';

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export function History({ state, reload, say }: Shared) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [chosen, setChosen] = useState<Version | null>(null);
  const [error, setError] = useState('');
  const latest = state.published.id;
  useEffect(() => { api.versions().then((r) => setVersions(r.versions)).catch((e: Error) => setError(e.message)); }, [latest]);

  const restore = async (v: Version) => {
    setChosen(null); setError('');
    try { await api.restore(v.id); await reload(); say(v.id === latest ? 'Unpublished changes removed' : `Version ${v.id} is back. Publish to put it on the website.`); } catch (e) { setError((e as Error).message); }
  };

  return (
    <>
      <header className="page-head"><div><h1>History</h1><p>Every time you published. Going back is safe: nothing reaches the website until you publish again.</p></div></header>
      {error && <p className="banner banner--bad" role="alert">{error}</p>}
      {!versions && !error && <p>Loading…</p>}
      <ul className="rows">
        {versions?.map((v) => (
          <li key={v.id} className="row row--flat">
            <span className="row__text"><b>Version {v.id}{v.id === latest && ' (latest)'}</b><small>{when(v.created_at)} · {v.created_by}</small></span>
            {v.id !== latest && <button className="btn btn--small btn--plain" onClick={() => setChosen(v)}>Go back to this</button>}
            {v.id === latest && state.changes.length > 0 && <button className="btn btn--small btn--plain" onClick={() => setChosen(v)}>Undo unpublished changes</button>}
          </li>
        ))}
      </ul>
      {chosen && (
        <Dialog title={chosen.id === latest ? 'Undo unpublished changes?' : `Go back to version ${chosen.id}?`} onClose={() => setChosen(null)} actions={<>
          <button className="btn btn--plain" onClick={() => setChosen(null)}>Cancel</button>
          <button className="btn" onClick={() => void restore(chosen)}>{chosen.id === latest ? 'Undo them' : 'Go back'}</button>
        </>}>
          <p>Everything in the admin will be as it was on {when(chosen.created_at)}.{state.changes.length > 0 && ` Your ${state.changes.length} unpublished ${state.changes.length === 1 ? 'change' : 'changes'} will be lost.`} The website itself does not change until you publish.</p>
        </Dialog>
      )}
    </>
  );
}
