import { messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';

const pad = (n: number) => String(n).padStart(2, '0');

/* The common questions as an accordion (native <details>: opens with Enter or Space, no script needed). The answers
   come from the admin; while any is still a sample the list carries the Sample tag, and they are not published as FAQ data. */
export function FaqList({ locale, id = 'faq' }: { locale: Locale; id?: string }) {
  const m = messages(locale); const S = m.sub;
  return (
    <section className="ag-faq ag-panel" id={id} aria-labelledby={`${id}-t`}>
      <SectionHead id={`${id}-t`} label={m.home.faqLabel} title={S.faqTitle} split>
        {S.faqIsSample && <span className="ag-sample">{S.faqSample}</span>}
      </SectionHead>
      <div className="ag-faq__list" data-reveal="up">
        {S.faq.map((f, i) => (
          <details key={f.q} className="ag-faq__item" name={`${id}-q`}>
            <summary>
              <span className="ag-faq__n ltr">{pad(i + 1)}</span>
              <span className="ag-faq__q">{f.q}</span>
              <span className="ag-faq__mark" aria-hidden="true" />
            </summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
