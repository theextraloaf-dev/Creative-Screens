/* The first screen: what can be changed, how a change reaches the website, and what is still waiting. */
import { ArrowRight, Plus } from 'lucide-react';
import { KINDS, type Kind, type ListItem, type ListKind } from '../../../content/schema.ts';
import type { Shared } from '../App.tsx';
import { KIND_TITLES, linkTo, LISTS } from '../kinds.ts';
import { KIND_ICONS } from '../ui/icons.ts';

const ABOUT = {
  services: 'Names, photos and everything you make',
  work: 'Photos of finished jobs',
  clients: 'Logos under "Trusted by"',
  faq: 'Common questions and their answers',
  home: 'The headline and the strip at the top',
  settings: 'Phone, WhatsApp, address and hours',
} as const;

const STEPS = [
  ['Edit', 'Choose a section, open an item and change it.'],
  ['Save', 'Your change is kept here. Visitors do not see it yet.'],
  ['Publish', 'Everything you saved goes to the website together.'],
] as const;

const QUICK: ListKind[] = ['services', 'work', 'clients'];

export function Overview({ state }: Shared) {
  const { content, changes, issues } = state;
  const now = (kind: Kind) => {
    if (kind === 'home') return `“${content.home.headlineStart.en} ${content.home.headlineEnd.en}”`;
    if (kind === 'settings') return content.settings.whatsapp;
    const items = content[kind] as ListItem[], hidden = items.filter((x) => !x.visible).length;
    return `${items.length - hidden} on the website${hidden ? `, ${hidden} hidden` : ''}`;
  };
  return (
    <>
      <header className="page-head">
        <div><h1>What would you like to change?</h1><p>Pick a section below. You can always undo or go back to an earlier version.</p></div>
      </header>

      <ul className="tiles">
        {KINDS.map((kind) => {
          const Icon = KIND_ICONS[kind], waiting = changes.filter((c) => c.kind === kind).length;
          return (
            <li key={kind}>
              <a className="tile" href={linkTo(kind)}>
                <span className="tile__icon"><Icon size={22} aria-hidden="true" /></span>
                <b>{KIND_TITLES[kind]}</b>
                <span>{ABOUT[kind]}</span>
                <small>{waiting ? <em>{waiting} not published yet</em> : now(kind)}<ArrowRight size={18} aria-hidden="true" /></small>
              </a>
            </li>
          );
        })}
      </ul>

      <section className="quick" aria-label="Add something new">
        <h2>Add something new</h2>
        <div>{QUICK.map((kind) => <a key={kind} className="btn btn--plain" href={linkTo(kind, 'new')}><Plus size={18} aria-hidden="true" />Add a {LISTS[kind].one}</a>)}</div>
      </section>

      {issues.length > 0 && (
        <section className="banner"><b>Finish these before you publish</b>
          <ul>{issues.map((x) => <li key={`${x.kind}/${x.id}/${x.message}`}><a href={linkTo(x.kind, x.id, x.range)}>{x.item}</a>: {x.message}</li>)}</ul>
        </section>
      )}

      <section className="how" aria-label="How it works">
        <h2>How a change reaches the website</h2>
        <ol>{STEPS.map(([title, text], i) => <li key={title}><i aria-hidden="true">{i + 1}</i><div><b>{title}</b><p>{text}</p></div></li>)}</ol>
      </section>
    </>
  );
}
