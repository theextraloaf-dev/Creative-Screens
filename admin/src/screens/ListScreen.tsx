import { ArrowUpDown, Check, ChevronRight, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { itemName } from '../../../content/diff.ts';
import type { ListItem, ListKind } from '../../../content/schema.ts';
import { api } from '../api.ts';
import type { Shared } from '../App.tsx';
import { LISTS, linkTo, summary, thumbOf } from '../kinds.ts';
import { move } from '../lists.ts';
import { RowTools } from '../ui/Fields.tsx';
import { Thumb } from '../ui/Photo.tsx';
import { Status, whereIs } from '../ui/Status.tsx';

const SEARCH_FROM = 10;
const showsWhole = (kind: ListKind, item: ListItem) => kind === 'clients' || ('look' in item && item.look === 'object');

export function ListScreen({ kind, state, reload }: Shared & { kind: ListKind }) {
  const info = LISTS[kind];
  const [moved, setMoved] = useState<ListItem[] | null>(null);   // shown at once while the new order is being saved
  const [ordering, setOrdering] = useState(false);
  const orderButton = useRef<HTMLButtonElement>(null), switched = useRef(false);
  useEffect(() => { if (switched.current) orderButton.current?.focus(); }, [ordering]);
  const order = (on: boolean) => { switched.current = true; setFind(''); setOrdering(on); };
  const [find, setFind] = useState('');
  const [error, setError] = useState('');
  const items = moved ?? (state.content[kind] as ListItem[]);
  const wanted = find.trim().toLowerCase();
  const shown = items.filter((item) => !wanted || itemName(kind, item).toLowerCase().includes(wanted));

  const reorder = async (from: number, to: number) => {
    if (moved) return;
    const next = move(items, from, to);
    setMoved(next); setError('');
    try { await api.order(kind, next.map((x) => x.slug)); await reload(); } catch (e) { setError((e as Error).message); }
    setMoved(null);
  };

  const card = (item: ListItem) => {
    const line = summary(kind, item, state.content);
    const change = state.changes.find((c) => c.kind === kind && c.id === item.slug);
    const unfinished = state.issues.some((x) => x.kind === kind && x.id === item.slug);
    return (
      <li key={item.slug}>
        <a className={`item${item.visible ? '' : ' is-hidden'}`} href={linkTo(kind, item.slug)}>
          {kind !== 'faq' && <Thumb src={thumbOf(item)} whole={showsWhole(kind, item)} className="item__photo" />}
          <span className="item__text"><b>{itemName(kind, item)}</b>{line && <small>{line}</small>}</span>
          <span className="item__foot">
            <Status where={whereIs(item.visible, state.shown.includes(`${kind}/${item.slug}`), unfinished)} />
            {change?.what === 'edited' && <span className="tag">Edited, not published</span>}
            <span className="item__go">Edit<ChevronRight size={16} aria-hidden="true" /></span>
          </span>
        </a>
      </li>
    );
  };

  return (
    <>
      <header className="page-head">
        <div><h1>{info.title}</h1><p>{ordering ? 'Use the arrows to move an item. The first one shows first on the website. Each move is saved.' : info.intro}</p></div>
        <div className="page-head__actions">
          {ordering
            ? <button ref={orderButton} className="btn" disabled={moved !== null} onClick={() => order(false)}><Check size={18} aria-hidden="true" />Done</button>
            : <>
              {items.length > 1 && <button ref={orderButton} className="btn btn--plain" onClick={() => order(true)}><ArrowUpDown size={18} aria-hidden="true" />Change order</button>}
              <a className="btn" href={linkTo(kind, 'new')}><Plus size={18} aria-hidden="true" />Add a {info.one}</a>
            </>}
        </div>
      </header>
      {error && <p className="banner banner--bad" role="alert">{error}</p>}
      {!ordering && items.length >= SEARCH_FROM && (
        <div className="search"><Search size={18} aria-hidden="true" /><input type="search" placeholder={`Find a ${info.one}`} aria-label={`Find a ${info.one}`} value={find} onChange={(e) => setFind(e.target.value)} /></div>
      )}
      {items.length === 0 && <div className="empty empty--big"><p>Nothing here yet.</p><a className="btn" href={linkTo(kind, 'new')}><Plus size={18} aria-hidden="true" />Add your first {info.one}</a></div>}
      {ordering ? (
        <ol className="rows">
          {items.map((item, i) => (
            <li key={item.slug} className="row row--order">
              <i className="row__n" aria-hidden="true">{i + 1}</i>
              {kind !== 'faq' && <Thumb src={thumbOf(item)} whole={showsWhole(kind, item)} />}
              <span className="row__text"><b>{itemName(kind, item)}</b></span>
              <RowTools name={itemName(kind, item)} i={i} count={items.length} onMove={(to) => void reorder(i, to)} />
            </li>
          ))}
        </ol>
      ) : <ul className={`items items--${kind}`}>{shown.map(card)}</ul>}
      {wanted && shown.length === 0 && <p className="empty">Nothing found for "{find}".</p>}
    </>
  );
}
