import { messages, type Locale } from '@/i18n';

/* Two rows of our values running in opposite directions (still, and wrapped, without motion). Decorative: the
   values themselves are listed in Vision & mission, so the rows are hidden from screen readers. */
export function Ticker({ locale }: { locale: Locale }) {
  const values = messages(locale).pages.about.values.map((v) => v.h);
  const row = (dir: 1 | -1, start: number) => {
    const words = [...values.slice(start), ...values.slice(0, start)];
    return (
      <div className={`ag-ticker__row${dir < 0 ? ' is-back' : ''}`} data-ticker data-dir={dir}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="ag-ticker__set">
            {words.map((w) => <li key={w}>{w}</li>)}
          </ul>
        ))}
      </div>
    );
  };
  return (
    <section className="ag-ticker" aria-hidden="true">
      {row(1, 0)}
      {row(-1, 3)}
    </section>
  );
}
