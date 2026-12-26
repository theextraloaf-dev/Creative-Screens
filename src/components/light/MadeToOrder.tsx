/* The two parts only the made-to-order gifts have: why to have a gift made (on the service's page), and on each range's
   page what the piece can be made of, how your brand goes on it and who it suits.
   Words: src/data/made-to-order.ts; styles: src/styles/agency/made-to-order.css. */
import { madeToOrder, whyOrdered } from '@/data/made-to-order';
import { hrefFor, messages, type Locale } from '@/i18n';
import { GIFTS } from '@/lib/nav';
import { StoryCards } from './StoryCards';

export function WhyOrdered({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const S = m.sub;
  const readyMade = m.services.items.some((s) => s.slug === GIFTS);
  return (
    <section className="ag-panel" aria-labelledby="why-t">
      <h2 id="why-t" className="lsection-title">{S.orderedWhy}</h2>
      <StoryCards className="is-reasons" cards={whyOrdered.map(({ title, text, image }) => ({ title: title[locale], text: text[locale], src: image }))} />
      {readyMade && (
        <p className="lready">{S.readyMade} <a href={`${hrefFor('services', locale)}${GIFTS}/`}>{S.readyMadeLink} <span className="arrow" aria-hidden="true">→</span></a></p>
      )}
    </section>
  );
}

export function OrderSpecs({ locale, category, range }: { locale: Locale; category: string; range: string }) {
  const S = messages(locale).sub;
  const spec = madeToOrder(category, range);
  if (!spec) return null;
  const lists = [
    { title: S.specMaterials, words: spec.materials },
    { title: S.specBranding, words: spec.branding },
    { title: S.specSuits, words: spec.suits },
  ];
  return (
    <section className="lspecs-sec" aria-labelledby="specs-t">
      <h2 id="specs-t" className="lsection-title">{S.specsTitle}</h2>
      <div className="lspecs">
        {lists.map(({ title, words }, i) => (
          <div key={title} className="lspecs__list" data-reveal="up" data-delay={i * 0.08}>
            <h3 className="lspecs__title">{title}</h3>
            <ul>{words[locale].map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        ))}
      </div>
    </section>
  );
}
