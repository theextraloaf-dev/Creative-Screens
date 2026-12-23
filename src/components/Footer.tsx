import { ConsentLink } from './Consent';
import { hrefFor, messages, otherLocale, whatsappHref, type Locale, type RouteKey } from '@/i18n';
import { addressFor, isStaging, site } from '@/config/site';
import { waGreeting } from '@/lib/quote-message';
import { PhoneLinks } from './PhoneLinks';
import './Footer.css';

interface Props { locale: Locale; routeKey: RouteKey; alt?: string; waPage?: { service?: string; job?: string } }

/* The footer: a dark ink panel at the foot of the frame: the pages, the ways to reach us, the language switch,
   and the wordmark set across the full width. Socials appear once site.ts has them. */
export function Footer({ locale, routeKey, alt, waPage }: Props) {
  const m = messages(locale);
  const other = otherLocale(locale);
  const home = hrefFor('home', locale);
  const socials = Object.entries(site.socials).filter(([, href]) => href);
  const pages = [
    { label: m.nav.home, href: home },
    { label: m.nav.about, href: hrefFor('about', locale) },
    { label: m.nav.services, href: hrefFor('services', locale) },
    { label: m.nav.work, href: hrefFor('work', locale) },
    { label: m.nav.contact, href: `${home}#quote` },
    { label: m.footer.privacy, href: hrefFor('privacy', locale) },
  ];

  return (
    <footer className="ftr" id="contact">
      <div className="ftr__inner">
        <div className="ftr__grid">
          <div className="ftr__intro">
            <span className="ftr__logo" role="img" aria-label={site.name}></span>
            <p className="ftr__city">{addressFor(locale) || m.footer.city}</p>
            {socials.length > 0 && (
              <ul className="ftr__socials">
                {socials.map(([key, href]) => (
                  <li key={key}><a href={href} target="_blank" rel="noopener noreferrer">{key[0].toUpperCase() + key.slice(1)}</a></li>
                ))}
              </ul>
            )}
          </div>
          <nav className="ftr__pages" aria-label={m.nav.primary}>
            {pages.map((p) => <a key={p.href} href={p.href}>{p.label}</a>)}
          </nav>
          <dl className="ftr__list">
            <div><dt>{m.footer.phone}</dt><dd><PhoneLinks /></dd></div>
            <div><dt>{m.footer.whatsapp}</dt><dd><a className="ltr" href={whatsappHref(site.whatsapp, waGreeting(m.wa, waPage))} target="_blank" rel="noopener">{site.whatsappDisplay}</a></dd></div>
            <div><dt>{m.footer.email}</dt><dd><a className="ltr" href={`mailto:${site.email}`}>{site.email}</a></dd></div>
            <div><dt>{m.footer.hours}</dt><dd>{m.footer.hoursValue}</dd></div>
          </dl>
        </div>
        <div className="ftr__base">
          <span>© {new Date().getFullYear()} {locale === 'ar' ? 'كرييتف سكرينز' : 'Creative Screens'}. {m.footer.rights}.</span>
          {isStaging && <span>{locale === 'ar' ? 'محتوى مؤقت قيد الإعداد' : 'Staging build: placeholder content'}</span>}
          <a className="ftr__lang" href={alt ?? hrefFor(routeKey, other)} hrefLang={other} lang={other} data-lang-switch={other}>{m.lang.label}</a>
          <a className="ftr__top" href="#main">{messages(locale).home.backTop} <span aria-hidden="true">↑</span></a>
          <ConsentLink locale={locale} />
        </div>
        <div className="ftr__word" aria-hidden="true"></div>
      </div>
    </footer>
  );
}
