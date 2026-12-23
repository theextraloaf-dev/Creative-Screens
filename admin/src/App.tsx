import { useCallback, useEffect, useRef, useState } from 'react';
import { isKind, isListKind } from '../../content/schema.ts';
import { api, type AdminState } from './api.ts';
import { KIND_TITLES } from './kinds.ts';
import { useRoute } from './route.ts';
import { Editor } from './screens/Editor.tsx';
import { History } from './screens/History.tsx';
import { ListScreen } from './screens/ListScreen.tsx';
import { PublishBar } from './screens/PublishBar.tsx';
import { Dialog } from './ui/Dialog.tsx';

const MENU = [['services', 'work', 'clients', 'faq'], ['home', 'settings']] as const;
const TOAST_MS = 4000;

export interface Shared { state: AdminState; reload: () => Promise<void>; say: (message: string) => void }

export function App() {
  const [state, setState] = useState<AdminState | null>(null);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState('');
  const { route, asked, stay, leave } = useRoute(dirty);

  const reload = useCallback(async () => {
    try { setState(await api.state()); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'The admin could not be opened.'); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  // a new screen: say so in the title, and start keyboard and screen-reader users at its top
  const place = `${route.screen}/${route.id ?? ''}/${route.sub ?? ''}`, ready = state !== null;
  const shown = useRef('');
  useEffect(() => {
    if (!ready) return;
    document.title = `${document.querySelector('main h1')?.textContent ?? 'Website'} | Creative Screens admin`;
    if (shown.current && shown.current !== place) document.getElementById('main')?.focus({ preventScroll: true });
    shown.current = place;
  }, [place, ready]);

  if (!state) return <div className="splash">{error ? <><p role="alert">{error}</p><button className="btn" onClick={() => void reload()}>Try again</button></> : <p>Opening…</p>}</div>;

  const shared: Shared = { state, reload, say: setToast };
  const { screen, id, sub } = route;
  const waiting = (kind: string) => state.changes.filter((c) => c.kind === kind).length;

  const page = () => {
    if (screen === 'history') return <History {...shared} />;
    if (!isKind(screen)) return <p>This page does not exist. <a href="#/services">Go to Services</a></p>;
    if (isListKind(screen) && !id) return <ListScreen key={screen} kind={screen} {...shared} />;
    return <Editor key={`${screen}/${id ?? 'main'}`} kind={screen} id={id ?? 'main'} sub={sub} onDirty={setDirty} {...shared} />;
  };

  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <aside className="side">
        <p className="side__brand">Creative Screens<small>Website admin</small></p>
        <nav aria-label="Main">
          {MENU.map((group, i) => (
            <ul key={i}>
              {group.map((kind) => (
                <li key={kind}><a href={`#/${kind}`} aria-current={screen === kind ? 'page' : undefined}>{KIND_TITLES[kind]}{waiting(kind) > 0 && <span className="count" title="Changes waiting">{waiting(kind)}<span className="sr"> changes waiting</span></span>}</a></li>
              ))}
            </ul>
          ))}
          <ul><li><a href="#/history" aria-current={screen === 'history' ? 'page' : undefined}>History</a></li></ul>
        </nav>
        <p className="side__user">{state.user}<a href={state.siteUrl} target="_blank" rel="noopener noreferrer">Open the website ↗</a></p>
      </aside>
      <div className="main">
        <PublishBar {...shared} dirty={dirty} />
        {error && <p className="banner banner--bad" role="alert">{error} <button className="link" onClick={() => void reload()}>Try again</button></p>}
        <main id="main" tabIndex={-1}>{page()}</main>
      </div>
      <p className={`toast${toast ? ' is-on' : ''}`} role="status">{toast}</p>
      {asked && (
        <Dialog title="Leave without saving?" onClose={stay} actions={<>
          <button className="btn btn--plain" onClick={() => { setDirty(false); leave(); }}>Leave, lose my changes</button>
          <button className="btn" data-first onClick={stay}>Keep editing</button>
        </>}><p>You have changes on this page that are not saved yet.</p></Dialog>
      )}
    </div>
  );
}
