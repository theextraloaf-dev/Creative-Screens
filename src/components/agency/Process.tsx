import { stepsOrdered } from '@/data/made-to-order';
import { hrefFor, messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';
import { BtnChip } from './BtnChip';

/* How an order works: our four steps (sub.steps, shared with the inner pages) as numbered cards. `ordered`: the steps for
   pieces we have made to order rather than in our workshop (src/data/made-to-order.ts). */
export function Process({ locale, id = 'process', href, ordered = false }: { locale: Locale; id?: string; href?: string; ordered?: boolean }) {
  const m = messages(locale); const H = m.home;
  const steps = ordered ? stepsOrdered.map((s) => ({ h: s.title[locale], p: s.text[locale] })) : m.sub.steps;
  return (
    <section className="ag-process ag-panel" id={id} aria-labelledby={`${id}-t`}>
      <SectionHead id={`${id}-t`} label={H.processLabel} title={H.processTitle} split>
        <a className="ag-btn ag-btn--dark" href={href ?? `${hrefFor('home', locale)}#quote`}><BtnChip />{H.hero.quote}</a>
      </SectionHead>
      <ol className="ag-steps">
        {steps.map((s, i) => (
          <li key={s.h} className="ag-step" data-reveal="up" data-delay={i * 0.1}>
            <span className="ag-step__n ltr">//0{i + 1}</span>
            <h3 className="ag-h3">{s.h}</h3>
            <p>{s.p}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
