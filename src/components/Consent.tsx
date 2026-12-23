import { hrefFor, type Locale } from '@/i18n';
import { measurementId } from '@/lib/analytics-events';

const COPY = {
  en: { label: 'Visitor statistics', text: 'May we count visits with Google Analytics, to see which pages help? Google may process this outside Oman.', more: 'Privacy policy', yes: 'Yes, fine', no: 'No thanks' },
  ar: { label: 'إحصاءات الزوار', text: 'هل تسمح لنا بإحصاء الزيارات عبر Google Analytics لنعرف أي الصفحات تفيدك؟ قد تعالج Google هذه البيانات خارج عُمان.', more: 'سياسة الخصوصية', yes: 'نعم، موافق', no: 'لا، شكراً' },
} as const;

/** Brings the question back, so an answer can be changed (footer). */
export function ConsentLink({ locale }: { locale: Locale }) {
  if (!measurementId(process.env.NEXT_PUBLIC_GA_ID)) return null;
  return <button type="button" className="ag-consent-open" data-consent-open>{COPY[locale].label}</button>;
}

/** Asks once before Google Analytics runs. Not on the page at all until the site has a measurement ID. */
export function Consent({ locale }: { locale: Locale }) {
  if (!measurementId(process.env.NEXT_PUBLIC_GA_ID)) return null;
  const c = COPY[locale];
  return (
    <section className="ag-consent" data-consent hidden aria-label={c.label}>
      <p>{c.text} <a href={hrefFor('privacy', locale)}>{c.more}</a></p>
      <div className="ag-consent__answers">
        <button type="button" data-consent-answer="no">{c.no}</button>
        <button type="button" data-consent-answer="yes">{c.yes}</button>
      </div>
    </section>
  );
}
