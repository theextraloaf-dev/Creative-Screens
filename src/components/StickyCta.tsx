import { hrefFor, messages, whatsappHref, type Locale } from '@/i18n';
import { site } from '@/config/site';
import { waGreeting } from '@/lib/quote-message';
import './StickyCta.css';

/* Phones: bottom bar after the hero. Desktop: floating WhatsApp button. The chat opens with the page's subject
   (a service page names the service, a job page the job), so the team knows what it is about from the first line. */
export function StickyCta({ locale, waPage }: { locale: Locale; waPage?: { service?: string; job?: string } }) {
  const m = messages(locale);
  const wa = whatsappHref(site.whatsapp, waGreeting(m.wa, waPage));

  return (
    <>
      <div className="cta-bar" data-cta-bar>
        <a className="ag-btn ag-btn--dark" href={`${hrefFor('home', locale)}#quote`}>{m.cta.quote}</a>
        <a className="ag-btn" href={wa} rel="noopener" target="_blank">{m.cta.whatsapp}</a>
      </div>
      {/* back to top: shows after the first screen; its ring fills as the page is read (src/behaviors/toTop.ts) */}
      <a className="ag-totop" href="#main" data-totop aria-label={m.home.backTop}>
        <svg className="ag-totop__ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle className="ag-totop__track" cx="24" cy="24" r="22" />
          <circle className="ag-totop__fill" cx="24" cy="24" r="22" pathLength={1} />
        </svg>
        <svg className="ag-totop__arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
      <a className="wa-float" href={wa} rel="noopener" target="_blank" aria-label={m.cta.whatsapp}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5Z" />
          <path d="M9 9.2c.3 2.6 2.4 4.9 5.8 5.8l1.4-1.5-2.1-1.1-.9.8c-1-.5-1.8-1.4-2.2-2.3l.8-.9-1.1-2.1Z" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </>
  );
}
