import { serviceCover } from '@/data/service-media';
import { hrefFor, messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';

const pad = (n: number) => String(n).padStart(2, '0');

/* The nine services as big numbered cards: a faded numeral, the cover picture, the name, the first few things it
   makes, and the way into its page. On the homepage (with its own head) and on /services/ (under the page head). */
export function ServiceCards({ locale, head = true, id = 'services' }: { locale: Locale; head?: boolean; id?: string }) {
  const m = messages(locale); const H = m.home;
  const base = hrefFor('services', locale);
  return (
    <section className="ag-services ag-panel" id={id} aria-labelledby={head ? `${id}-t` : undefined} aria-label={head ? undefined : H.servicesTitle}>
      {head && (
        <SectionHead id={`${id}-t`} label={H.servicesLabel} title={H.servicesTitle} lead={m.light.servicesLead} split />
      )}
      <ol className="ag-cards">
        {m.services.items.map((s, i) => {
          const cover = serviceCover[s.slug];
          return (
            <li key={s.slug} className="ag-card" data-reveal="up" data-delay={(i % 3) * 0.1}>
              <a href={`${base}${s.slug}/`} className="ag-card__link">
                <span className="ag-card__n ltr" aria-hidden="true">{pad(i + 1)}</span>
                {cover && (
                  <span className={`ag-card__pic is-${cover.look}`}>
                    <img src={cover.src} alt="" loading="lazy" decoding="async" />
                  </span>
                )}
                <h3 className="ag-h3">{s.name}</h3>
                <ul className="ag-card__makes">{s.makes.slice(0, 4).map((k) => <li key={k}>{k}</li>)}</ul>
                <span className="ag-card__go">{H.servicesSee} <span aria-hidden="true">→</span></span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
