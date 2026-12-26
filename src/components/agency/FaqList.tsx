import { faqOrdered } from '@/data/made-to-order';
import { messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';

const pad = (n: number) => String(n).padStart(2, '0');

/* The common questions as an accordion (native <details>: opens with Enter or Space, no script needed). The answers
   come from the admin; while any is still a sample the list carries the Sample tag, and they are not published as FAQ data.
   `ordered`: the questions about gifts we have made to order, in place of the workshop's (src/data/made-to-order.ts). */
export function FaqList({ locale, id = 'faq', ordered = false }: { locale: Locale; id?: string; ordered?: boolean }) {
  const m = messages(locale); const S = m.sub;
  const offered = (slug?: string) => !slug || m.services.items.some((s) => s.slug === slug);
  const questions = ordered ? faqOrdered.filter((f) => offered(f.needs)).map((f) => ({ q: f.title[locale], a: f.text[locale] })) : S.faq;
  return (
    <section className="ag-faq ag-panel" id={id} aria-labelledby={`${id}-t`}>
      <SectionHead id={`${id}-t`} label={m.home.faqLabel} title={S.faqTitle} split>
        {!ordered && S.faqIsSample && <span className="ag-sample">{S.faqSample}</span>}
      </SectionHead>
      <div className="ag-faq__list" data-reveal="up">
        {questions.map((f, i) => (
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
