import { serviceCover } from '@/data/service-media';
import { hrefFor, messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';

const pad = (n: number) => String(n).padStart(2, '0');

/* The services as tall columns across the screen, edge to edge with hairlines between: the service's name on a
   dark tag, a big faded number, and the first few things it makes over a ruled list. Hover, focus or (on touch
   screens) scrolling a column to the middle lifts a white cover off its picture: the text turns light, the
   service's one-line description and the arrow appear (src/styles/agency/home.css, src/scripts/agency/index.js).
   On the homepage (with its centred head) and on /services/ (under the page head). */
/** `cardHeading`: h2 where the columns sit straight under a page's h1 (the Services page), h3 under a section title. */
export function ServiceCards({ locale, head = true, id = 'services', cardHeading: CardTitle = 'h3' }: { locale: Locale; head?: boolean; id?: string; cardHeading?: 'h2' | 'h3' }) {
  const m = messages(locale); const H = m.home;
  const base = hrefFor('services', locale);
  return (
    <section className="ag-services ag-panel ag-panel--flush" id={id} aria-labelledby={head ? `${id}-t` : undefined} aria-label={head ? undefined : H.servicesTitle}>
      {head && (
        <div className="ag-services__head">
          <SectionHead id={`${id}-t`} label={H.servicesLabel} title={H.servicesTitle} lead={m.light.servicesLead} center />
        </div>
      )}
      <ol className="ag-svc">
        {m.services.items.map((s, i) => {
          const cover = serviceCover[s.slug];
          return (
            <li key={s.slug} className={`ag-svc__item${cover ? ` is-${cover.look}` : ''}`} data-svc data-reveal="up" data-delay={(i % 3) * 0.1}>
              <a href={`${base}${s.slug}/`} className="ag-svc__link">
                {cover && (
                  <span className="ag-svc__pic" aria-hidden="true">
                    <img src={cover.src} alt={s.name} loading="lazy" decoding="async" />
                  </span>
                )}
                <span className="ag-svc__top">
                  <CardTitle className="ag-svc__tag">{s.name}</CardTitle>
                  <span className="ag-svc__line">{s.line}</span>
                </span>
                <span className="ag-svc__n ltr" aria-hidden="true">{pad(i + 1)}</span>
                <span className="ag-svc__foot">
                  <ul className="ag-svc__makes">{s.makes.slice(0, 4).map((k) => <li key={k}>{k}</li>)}</ul>
                  <span className="ag-svc__go">
                    <span className="sr-only">{H.servicesSee}</span>
                    <svg viewBox="0 0 10 18" width="10" height="18" aria-hidden="true"><path d="M1 1l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
