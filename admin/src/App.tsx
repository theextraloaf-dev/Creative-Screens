import { Check, ExternalLink, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isKind, isListKind } from '../../content/schema.ts';
import { api, type AdminState } from './api.ts';
import { KIND_TITLES } from './kinds.ts';
import { useRoute } from './route.ts';
import { Editor } from './screens/Editor.tsx';
import { History } from './screens/History.tsx';
import { ListScreen } from './screens/ListScreen.tsx';
import { Overview } from './screens/Overview.tsx';
import { PublishBar } from './screens/PublishBar.tsx';
import { Dialog } from './ui/Dialog.tsx';
import { HistoryIcon, KIND_ICONS, OverviewIcon } from './ui/icons.ts';

const MENU = [
  { title: 'Content', kinds: ['services', 'work', 'clients', 'faq'] },
  { title: 'Whole website', kinds: ['home', 'settings'] },
] as const;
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
    // on a phone the menu is a strip that scrolls sideways: keep the current section in sight
    const nav = document.querySelector<HTMLElement>('.side nav'), here = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && here) nav.scrollLeft = here.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;
  }, [place, ready]);

  if (!state) return <div className="splash"><img src="/icon.svg" alt="" width={56} height={56} />{error ? <><p role="alert">{error}</p><button className="btn" onClick={() => void reload()}>Try again</button></> : <p>Opening…</p>}</div>;

  const shared: Shared = { state, reload, say: setToast };
  const { screen, id, sub } = route;
  const waiting = (kind: string) => state.changes.filter((c) => c.kind === kind).length;

  const link = (to: string, label: string, Icon: LucideIcon) => {
    const n = waiting(to);
    return (
      <li key={to}><a href={`#/${to}`} aria-current={screen === to ? 'page' : undefined}><Icon size={19} aria-hidden="true" /><span>{label}</span>
        {n > 0 && <span className="count" title="Not published yet">{n}<span className="sr"> not published yet</span></span>}</a></li>
    );
  };

  const page = () => {
    if (screen === 'overview') return <Overview {...shared} />;
    if (screen === 'history') return <History {...shared} />;
    if (!isKind(screen)) return <p>This page does not exist. <a href="#/overview">Go to the overview</a></p>;
    if (isListKind(screen) && !id) return <ListScreen key={screen} kind={screen} {...shared} />;
    return <Editor key={`${screen}/${id ?? 'main'}`} kind={screen} id={id ?? 'main'} sub={sub} onDirty={setDirty} {...shared} />;
  };

  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <aside className="side">
        <a className="side__brand" href="#/overview"><img src="/logo.svg" alt="Creative Screens" width={176} height={12} /><small>Website admin</small></a>
        <nav aria-label="Main">
          <ul>{link('overview', 'Overview', OverviewIcon)}</ul>
          {MENU.map((group) => (
            <div key={group.title}>
              <p className="side__group">{group.title}</p>
              <ul>{group.kinds.map((kind) => link(kind, KIND_TITLES[kind], KIND_ICONS[kind]))}</ul>
            </div>
          ))}
          <div>
            <ul>{link('history', 'History', HistoryIcon)}</ul>
          </div>
        </nav>
        <div className="side__foot">
          <a className="side__site" href={state.siteUrl} target="_blank" rel="noopener noreferrer">Open the website<ExternalLink size={16} aria-hidden="true" /></a>
          <p>Signed in as {state.user}</p>
        </div>
      </aside>
      <div className="main">
        <PublishBar {...shared} dirty={dirty} />
        {error && <p className="banner banner--bad" role="alert">{error} <button className="link" onClick={() => void reload()}>Try again</button></p>}
        <main id="main" tabIndex={-1}>{page()}</main>
      </div>
      <p className={`toast${toast ? ' is-on' : ''}`} role="status">{toast && <Check size={18} aria-hidden="true" />}{toast}</p>
      {asked && (
        <Dialog title="Leave without saving?" onClose={stay} actions={<>
          <button className="btn btn--plain" onClick={() => { setDirty(false); leave(); }}>Leave, lose my changes</button>
          <button className="btn" data-first onClick={stay}>Keep editing</button>
        </>}><p>You have changes on this page that are not saved yet.</p></Dialog>
      )}
    </div>
  );
}
