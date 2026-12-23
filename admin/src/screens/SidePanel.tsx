/* Beside every form: is it on the website, what is still needed, and quick ways around the page. */
import { ArrowUpRight, CircleCheck, ListChecks } from 'lucide-react';
import type { Issue } from '../../../content/checks.ts';
import type { Kind, ListItem, Service } from '../../../content/schema.ts';
import { ONE_PAGE } from '../../../src/data/service-pages.ts';
import { linkTo } from '../kinds.ts';
import { Toggle } from '../ui/Fields.tsx';
import { Status, whereIs } from '../ui/Status.tsx';

const SECTIONS: Partial<Record<Kind, string[]>> = {
  services: ['The basics', 'Photos', 'What we make'],
  work: ['Photos', 'About the job'],
  home: ['Top strip', 'Opening headline'],
  settings: ['Phone and email', 'Address and hours', 'Social media'],
};
const RANGE_SECTIONS = ['The basics', 'Photos', 'Types', 'Products'];
const ONE_PAGE_SECTIONS = ['The basics', 'Types'];

const jump = (title: string) => {
  const card = document.querySelector<HTMLElement>(`[data-section="${title}"]`);
  card?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  card?.focus({ preventScroll: true });
};

export function SidePanel({ kind, id, item, service, at, issues, onSite, isNew, pageUrl, onVisible }: {
  kind: Kind; id: string; item: ListItem | null; service: Service | null; at?: number; issues: Issue[]; onSite: boolean; isNew: boolean; pageUrl: string | null; onVisible: (v: boolean) => void;
}) {
  const inRange = at !== undefined;
  const sections = inRange ? (service && ONE_PAGE.has(service.slug) ? ONE_PAGE_SECTIONS : RANGE_SECTIONS) : SECTIONS[kind];
  return (
    <aside className="panel" aria-label="Status and shortcuts">
      {item && !inRange && (
        <section className="panel__box">
          {!isNew && <Status where={whereIs(item.visible, onSite, issues.length > 0)} />}
          <Toggle label="Show on the website" hint={item.visible ? 'Turn off to hide it without deleting.' : 'Only you can see it.'} checked={item.visible} onChange={onVisible} />
          {pageUrl && <a className="link" href={pageUrl} target="_blank" rel="noopener noreferrer">See it on the website<ArrowUpRight size={16} aria-hidden="true" /></a>}
        </section>
      )}
      {!item && pageUrl && <section className="panel__box"><a className="link" href={pageUrl} target="_blank" rel="noopener noreferrer">See it on the website<ArrowUpRight size={16} aria-hidden="true" /></a></section>}

      <section className={`panel__box panel__needs${issues.length && !isNew ? ' has-needs' : ''}`} aria-live="polite">
        {issues.length === 0
          ? <p><CircleCheck size={18} aria-hidden="true" />Nothing is missing</p>
          : <>
            <p><ListChecks size={18} aria-hidden="true" />{isNew ? 'What it needs to go live' : `${issues.length === 1 ? '1 thing' : `${issues.length} things`} still needed`}</p>
            <ul>{issues.map((x) => <li key={x.message}>{x.range !== undefined && x.range !== at ? <a href={linkTo(kind, id, x.range)}>{x.message}</a> : x.message}</li>)}</ul>
          </>}
      </section>

      {sections && (
        <nav className="panel__box panel__jump" aria-label="On this page">
          <h2>On this page</h2>
          <ul>{sections.map((s) => <li key={s}><button type="button" onClick={() => jump(s)}>{s}</button></li>)}</ul>
        </nav>
      )}
      {inRange && service && service.ranges.length > 1 && (
        <nav className="panel__box panel__jump" aria-label={`Ranges in ${service.name.en}`}>
          <h2>Ranges in {service.name.en || 'this service'}</h2>
          <ul>{service.ranges.map((r, i) => <li key={r.slug || `new-${i}`}><a href={linkTo('services', id, i)} aria-current={i === at ? 'page' : undefined}>{r.name.en || 'New range'}</a></li>)}</ul>
        </nav>
      )}
    </aside>
  );
}
