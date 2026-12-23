import { useState } from 'react';
import { itemName } from '../../../content/diff.ts';
import type { ListItem, ListKind } from '../../../content/schema.ts';
import { api } from '../api.ts';
import type { Shared } from '../App.tsx';
import { LISTS, linkTo, thumbOf } from '../kinds.ts';
import { move } from '../lists.ts';
import { RowTools } from '../ui/Fields.tsx';
import { Thumb } from '../ui/Photo.tsx';

const SEARCH_FROM = 12;

function subtitle(kind: ListKind, item: ListItem, state: Shared['state']): string {
  if ('ranges' in item) return `${item.ranges.length} ${item.ranges.length === 1 ? 'range' : 'ranges'}`;
  if ('photos' in item) return `${state.content.services.find((s) => s.slug === item.service)?.name.en ?? 'No service'} · ${item.year}`;
  return 'answer' in item ? item.answer.en : kind === 'clients' && 'name' in item ? item.name.ar : '';
}

export function ListScreen({ kind, state, reload, say }: Shared & { kind: ListKind }) {
  const info = LISTS[kind];
  const [moved, setMoved] = useState<ListItem[] | null>(null);   // shown at once while the new order is being saved
  const [find, setFind] = useState('');
  const [error, setError] = useState('');
  const items = moved ?? (state.content[kind] as ListItem[]);
  const wanted = find.trim().toLowerCase();
  const shown = items.map((item, i) => ({ item, i })).filter(({ item }) => !wanted || itemName(kind, item).toLowerCase().includes(wanted));

  const reorder = async (from: number, to: number) => {
    if (moved) return;
    const next = move(items, from, to);
    setMoved(next); setError('');
    try { await api.order(kind, next.map((x) => x.slug)); await reload(); say('Order saved'); } catch (e) { setError((e as Error).message); }
    setMoved(null);
  };

  return (
    <>
      <header className="page-head">
        <div><h1>{info.title}</h1><p>{info.intro}</p></div>
        <a className="btn" href={linkTo(kind, 'new')}>Add a {info.one}</a>
      </header>
      {error && <p className="banner banner--bad" role="alert">{error}</p>}
      {items.length >= SEARCH_FROM && <input className="search" type="search" placeholder={`Find a ${info.one}`} aria-label={`Find a ${info.one}`} value={find} onChange={(e) => setFind(e.target.value)} />}
      {items.length === 0 && <p className="empty">Nothing here yet. Add your first {info.one}.</p>}
      <ul className="rows">
        {shown.map(({ item, i }) => {
          const name = itemName(kind, item), change = state.changes.find((c) => c.kind === kind && c.id === item.slug);
          const needs = state.issues.some((x) => x.kind === kind && x.id === item.slug);
          return (
            <li key={item.slug} className={`row${item.visible ? '' : ' is-hidden'}`}>
              <a className="row__link" href={linkTo(kind, item.slug)}>
                {kind !== 'faq' && <Thumb src={thumbOf(item)} whole={kind === 'clients' || ('look' in item && item.look === 'object')} />}
                <span className="row__text"><b>{name}</b><small dir="auto">{subtitle(kind, item, state)}</small></span>
                {!item.visible && <span className="tag">Hidden</span>}
                {needs && <span className="tag tag--warn">Unfinished</span>}
                {change && <span className="tag tag--new">{change.what === 'added' ? 'New' : 'Edited'}</span>}
              </a>
              {!wanted && <RowTools name={name} i={i} count={items.length} onMove={(to) => void reorder(i, to)} />}
            </li>
          );
        })}
      </ul>
      {wanted && shown.length === 0 && <p className="empty">Nothing found for "{find}".</p>}
    </>
  );
}
