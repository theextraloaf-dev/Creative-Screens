import { hrefFor, messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';
import { BtnChip } from './BtnChip';

/* Why choose us: several suppliers against one team, row by row (facts only). */
export function Compare({ locale, id = 'why' }: { locale: Locale; id?: string }) {
  const H = messages(locale).home; const C = H.compare;
  return (
    <section className="ag-compare ag-panel" aria-labelledby={`${id}-t`}>
      <SectionHead id={`${id}-t`} label={C.label} title={C.title} center />
      <div className="ag-compare__cols">
        <div className="ag-compare__col" data-reveal="up">
          <h3 className="ag-compare__h">{C.them}</h3>
          <ul>{C.rows.map((r) => <li key={r.them}><span className="ag-compare__x" aria-hidden="true">×</span>{r.them}</li>)}</ul>
        </div>
        <div className="ag-compare__col is-us" data-reveal="up" data-delay="0.12">
          <h3 className="ag-compare__h">{C.us}</h3>
          <ul>{C.rows.map((r) => <li key={r.us}><span className="ag-compare__ok" aria-hidden="true">✓</span>{r.us}</li>)}</ul>
        </div>
      </div>
      <p className="ag-compare__cta"><a className="ag-btn ag-btn--dark" href={`${hrefFor('home', locale)}#quote`}><BtnChip />{H.hero.quote}</a></p>
    </section>
  );
}
