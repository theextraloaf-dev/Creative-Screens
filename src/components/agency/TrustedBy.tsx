import type { CSSProperties } from 'react';
import { clients } from '@/data/clients';
import { messages, type Locale } from '@/i18n';
import { beltRow } from '@/lib/clients';
import { ClientsToggle } from '../light/ClientsToggle';

/* "Trusted by": one strip across the screen, a label cell ("// Trusted by brands across Oman", with the pause
   button) and the 26 real client logos rolling past in hairline cells, greyscale until hovered. Without motion
   it is a static, wrapped row of the clients once. Data: src/data/clients.ts. */
export function TrustedBy({ locale, id = 'ag-trusted' }: { locale: Locale; id?: string }) {
  const m = messages(locale);
  const row = beltRow(clients, 26);
  const items = (copy: number) => row.map(({ item: c, repeat, key }) => (
    <li key={`${copy}-${key}`} className={`ag-logo${repeat ? ' is-repeat' : ''}`} aria-hidden={copy > 0 || repeat ? true : undefined}>
      {c.logo
        ? <img src={c.logo} alt={c.name[locale]} loading="lazy" decoding="async" width={400} height={200} />
        : <span className="ag-logo__name">{c.name[locale]}</span>}
    </li>
  ));
  return (
    <section className="ag-trusted ag-panel ag-panel--flush" data-marquee aria-labelledby={`${id}-t`}>
      <div className="ag-trusted__label">
        <h2 id={`${id}-t`} className="ag-trusted__t"><span aria-hidden="true">//</span>{m.home.trusted}</h2>
        <ClientsToggle pause={m.light.clientsPause} play={m.light.clientsPlay} />
      </div>
      <div className="ag-marquee" style={{ '--n': row.length } as CSSProperties}>
        <div className="ag-marquee__belt">
          <ul className="ag-marquee__row" aria-label={m.light.clientsList}>{items(0)}</ul>
          <ul className="ag-marquee__row" aria-hidden="true">{items(1)}</ul>
        </div>
      </div>
    </section>
  );
}
