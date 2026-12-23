import { addressFor, site } from '@/config/site';
import { messages, whatsappHref, type Locale } from '@/i18n';
import { waGreeting } from '@/lib/quote-message';
import { PhoneLinks } from '../PhoneLinks';
import { QuoteForm } from '../QuoteForm';
import '../QuoteForm.css';

/* The closing contact block: the giant "Let's start your project", the ways to reach us, and the quote form (which
   hands the request to WhatsApp or email). Every "Get a quote" on the site leads here (#quote). */
export function Contact({ locale, service, brief }: { locale: Locale; service?: string; brief?: string }) {
  const m = messages(locale); const C = m.home.contact;
  const services = m.services.items.map((s) => ({ slug: s.slug, name: s.name }));
  return (
    <section className="ag-contact ag-panel" id="quote" aria-labelledby="quote-title">
      <p className="ag-label">{C.label}</p>
      <h2 id="quote-title" className="ag-contact__title ag-h1"><span>{C.line1}</span> <span className="is-soft">{C.line2}</span></h2>
      <div className="ag-contact__grid">
        <div className="ag-contact__info">
          <p className="ag-lead">{C.lead}</p>
          <dl>
            <div><dt>{C.phone}</dt><dd><PhoneLinks /></dd></div>
            <div><dt>{C.whatsapp}</dt><dd><a className="ltr" href={whatsappHref(site.whatsapp, waGreeting(m.wa))} target="_blank" rel="noopener">{site.whatsappDisplay}</a></dd></div>
            <div><dt>{C.email}</dt><dd><a className="ltr" href={`mailto:${site.email}`}>{site.email}</a></dd></div>
            <div><dt>{C.address}</dt><dd>{addressFor(locale)}</dd></div>
          </dl>
        </div>
        <QuoteForm copy={m.quote} services={services} whatsapp={site.whatsapp} email={site.email} preset={service} brief={brief} />
      </div>
    </section>
  );
}
