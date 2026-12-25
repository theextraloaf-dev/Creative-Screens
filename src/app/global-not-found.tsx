/* Shown for a wrong address (out/404.html, which every host we use serves by itself). One file answers for both
   languages, so it holds both, and the script in its head shows the one the address was in. */
import type { Metadata } from 'next';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/manrope/wght.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@/styles/fonts.css';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/agency/base.css';
import '@/styles/not-found.css';
import { site } from '@/config/site';
import { dirOf, hrefFor, messages, type Locale } from '@/i18n';
import { GIFTS } from '@/lib/nav';

// the title is in both languages too: React puts back whatever a script changes it to
export const metadata: Metadata = { title: `${messages('en').notFound.title} | ${messages('ar').notFound.title} | ${site.name}`, robots: { index: false, follow: true } };

const LANGUAGE_SCRIPT = `(function () {
  var d = document.documentElement, ar = /^\\/ar(\\/|$)/.test(location.pathname);
  d.classList.add(ar ? 'nf-ar' : 'nf-en');
  if (ar) { d.lang = 'ar'; d.dir = 'rtl'; }
})();`;

function Part({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const N = m.notFound;
  const home = hrefFor('home', locale);
  const services = hrefFor('services', locale);
  return (
    <section className="nf__part" lang={locale} dir={dirOf(locale)}>
      <a className="nf__logo" href={home}><img src="/img/logo-wordmark.svg" alt={site.name} width="997" height="66" /></a>
      <p className="ag-label ltr">404</p>
      <h1 className="ag-h1"><span className="ag-line">{N.lines[0]}</span>{' '}<span className="ag-line is-soft">{N.lines[1]}</span></h1>
      <p className="ag-lead">{N.lead}</p>
      <nav className="nf__links" aria-label={m.nav.primary}>
        <a className="ag-btn ag-btn--dark" href={home}>{N.home}</a>
        <a href={services}>{m.nav.services}</a>
        {m.services.items.some((s) => s.slug === GIFTS) && <a href={`${services}${GIFTS}/`}>{m.nav.gifts}</a>}
        <a href={`${home}#quote`}>{m.cta.quote}</a>
      </nav>
    </section>
  );
}

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: LANGUAGE_SCRIPT }} /></head>
      <body>
        <main className="nf"><Part locale="en" /><Part locale="ar" /></main>
      </body>
    </html>
  );
}
