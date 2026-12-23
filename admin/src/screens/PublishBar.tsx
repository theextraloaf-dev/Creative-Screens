/* Always at the top: is everything live, is something waiting, is the website updating. */
import { CircleCheck, Clock, LoaderCircle, Send, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Deploy } from '../api.ts';
import type { Shared } from '../App.tsx';
import { KIND_TITLES, linkTo } from '../kinds.ts';
import { Dialog } from '../ui/Dialog.tsx';

const CHECK_MS = 10_000;
const GIVE_UP_MS = 15 * 60_000;
const WORDS = { added: 'New', edited: 'Edited', removed: 'Deleted', reordered: 'Moved' } as const;

type Progress = 'idle' | 'updating' | 'late' | 'failed' | 'not-connected';

export function PublishBar({ state, reload, say, dirty }: Shared & { dirty: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<Progress>('idle');
  const { changes, issues, published } = state;
  const n = changes.length, some = `${n} ${n === 1 ? 'change' : 'changes'}`;

  useEffect(() => {
    // on opening the admin: is the last publish still on its way?
    api.live().then(({ version }) => { if (version !== null && version < published.id) setProgress((p) => (p === 'idle' ? 'updating' : p)); }).catch(() => undefined);
  }, [published.id]);

  useEffect(() => {
    if (progress !== 'updating') return undefined;
    const since = Date.now();
    const timer = setInterval(() => {
      api.live().then(({ version }) => {
        if (version !== null && version >= published.id) { setProgress('idle'); say('Your changes are live on the website'); }
        else if (Date.now() - since > GIVE_UP_MS) setProgress('late');
      }).catch(() => undefined);   // a missed check is simply tried again
    }, CHECK_MS);
    return () => clearInterval(timer);
  }, [progress, published.id, say]);

  const after = (deploy: Deploy) => setProgress(deploy === 'started' ? 'updating' : deploy);

  const publish = async () => {
    setBusy(true); setError('');
    try { after((await api.publish()).deploy); await reload(); setOpen(false); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const retry = async () => { try { after((await api.deploy()).deploy); } catch (e) { say((e as Error).message); } };

  const status = {
    idle: n ? `${some} saved, not on the website yet` : 'The website is up to date',
    updating: 'The website is updating. This usually takes 1 to 3 minutes.',
    late: 'The website has not updated yet. The current one is still up.',
    failed: 'Published, but the website update did not start.',
    'not-connected': 'Published here. This admin is not connected to the website yet.',
  }[progress];

  const Icon = progress === 'updating' ? LoaderCircle : progress === 'late' || progress === 'failed' ? TriangleAlert : n ? Clock : CircleCheck;

  return (
    <div className={`bar bar--${progress}${n ? ' has-changes' : ''}`}>
      <p role="status"><Icon size={18} aria-hidden="true" />{status}</p>
      {(progress === 'late' || progress === 'failed') && <button className="link" onClick={() => void retry()}>Try again</button>}
      {n > 0 && <button className="btn btn--go" onClick={() => { setError(''); setOpen(true); }}><Send size={17} aria-hidden="true" />Publish</button>}
      {open && (
        <Dialog title={issues.length ? 'A few things to finish first' : `Publish ${some}?`} onClose={() => setOpen(false)} actions={<>
          <button className="btn btn--plain" onClick={() => setOpen(false)}>{issues.length ? 'Close' : 'Not yet'}</button>
          {issues.length === 0 && <button className="btn btn--go" disabled={busy} onClick={() => void publish()}>{busy ? 'Publishing…' : 'Publish now'}</button>}
        </>}>
          {dirty && <p className="banner">The page you are on has changes you have not saved. They are not included.</p>}
          {issues.length > 0 ? (
            <>
              <p>Finish these, or turn off "Show on the website" for the item, then publish.</p>
              <ul className="changes">{issues.map((x) => <li key={`${x.kind}/${x.id}/${x.message}`}><a href={linkTo(x.kind, x.id, x.range)} onClick={() => setOpen(false)}><b>{x.item}</b> {x.message}</a></li>)}</ul>
            </>
          ) : (
            <>
            <p>These go to the website together. It takes a few minutes.</p>
            <ul className="changes">{changes.map((x) => <li key={`${x.kind}/${x.id}/${x.what}`}><span className="tag tag--new">{WORDS[x.what]}</span> <b>{x.item}</b> <small>{KIND_TITLES[x.kind]}</small></li>)}</ul>
            </>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </Dialog>
      )}
    </div>
  );
}
