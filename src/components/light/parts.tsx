/* The inner pages' shared parts. Since the agency-grid restyle (docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md)
   they keep their old names and props but render agency markup: styles in src/styles/agency/pages.css, motion in
   src/scripts/agency/. The old light homepage's own parts (Erode, ServicesPinned, JobsGallery) are archived in
   archive/2026-12-06-light-preview/. */
import { Fragment, type ReactNode } from 'react';
import { jobs } from '@/data/jobs';
import { hrefFor, messages, type Locale } from '@/i18n';
import { site } from '@/config/site';
import { scriptJson } from '@/lib/script-json';
import { AgencyPage } from '../agency/AgencyPage';
import { BtnChip } from '../agency/BtnChip';
import { FaqList } from '../agency/FaqList';
import { Film } from '../agency/Film';
import { Process } from '../agency/Process';

export type Ground = 'cream' | 'ochre' | 'sea' | 'peach';
const pad = (n: number) => String(n).padStart(2, '0');

/** A section's small mono label (agency style): the words of the old kicker, in one line. */
export function Kicker({ script, bold, before }: { script?: string; bold?: string; before?: string }) {
  return <p className="ag-label">{[before, script, bold].filter(Boolean).join(' ')}</p>;
}

/** A big uppercase title, one line per entry (later lines in the soft grey, as on the homepage). */
export function Giant({ lines, as: Tag = 'h2', id, className = '' }: { lines: string[]; as?: 'h1' | 'h2'; id?: string; className?: string }) {
  return (
    <Tag id={id} className={`ag-h2 ${className}`}>
      {lines.map((l, i) => <Fragment key={l}>{i > 0 && ' '}<span className={`ag-line${i > 0 ? ' is-soft' : ''}`}>{l}</span></Fragment>)}
    </Tag>
  );
}

/** A page section: a white agency panel (`on`, `from` and `seed` are the old light grounds' and are ignored). */
export function Ground({ on: _on, from: _from, seed: _seed, id, label, className = '', children, ...rest }: {
  on: Ground; from?: Ground; seed?: number; id?: string; label?: string; className?: string; children: ReactNode; [k: `data-${string}`]: unknown;
}) {
  return (
    <section className={`ag-panel ${className}`} id={id} aria-labelledby={label} {...rest}>
      {children}
    </section>
  );
}

/** "See the job": the light lightbox and the jobs data it reads (once per page with a gallery). */
export function JobsDialog({ locale }: { locale: Locale }) {
  const m = messages(locale); const L = m.light;
  const svcName = (slug: string) => m.services.items.find((s) => s.slug === slug)?.name ?? slug;
  const data = jobs.map((j) => ({ slug: j.slug, sample: j.sample, look: j.look, photos: j.photos, ...j[locale], service: svcName(j.service), year: j.year, href: `${hrefFor('work', locale)}${j.slug}/` }));
  return (
    <>
      <dialog className="lbox" data-lightbox aria-labelledby="lbox-title">
        <button type="button" className="lbox__close" data-close aria-label={L.close}>×</button>
        <div className="lbox__strip" data-strip />
        <div className="lbox__text">
          <p className="lcount"><span data-box-meta /> <span className="ag-sample" data-box-sample hidden>{L.sample}</span></p>
          <h2 id="lbox-title" className="lbox__title" data-box-title />
          <p className="lbox__line" data-box-line />
          <a className="ag-btn ag-btn--dark" href={hrefFor('work', locale)} data-box-link>{m.sub.openJob}</a>
        </div>
      </dialog>
      <script type="application/json" id="l-jobs-data" dangerouslySetInnerHTML={{ __html: scriptJson(data) }} />
    </>
  );
}

/** "Made in our workshop": the agency film section (`from` and `seed` are ignored). */
export function WorkshopFilm({ locale, id = 'l-film' }: { locale: Locale; from?: Ground; seed?: number; id?: string }) {
  return <Film locale={locale} id={id} />;
}

/** The closing: a dark panel with a label, a big two-line title and one button (`from`, `seed` and `script` are ignored). */
export function ClosingPanel({ locale, lines, cta, href, id = 'l-quote' }: {
  locale: Locale; from?: Ground; seed?: number; script?: string; lines?: string[]; cta?: string; href?: string; id?: string;
}) {
  const L = messages(locale).light;
  return (
    <section className="ag-panel ag-panel--dark ag-close" id={id} aria-labelledby={`${id}-t`}>
      {/* always "Your turn": the pages' own script words ("Still") were half of a phrase the old style set in script */}
      <p className="ag-label">{L.closingScript}</p>
      <Giant id={`${id}-t`} className="ag-close__title" lines={lines ?? L.closingLines} />
      <a className="ag-btn" href={href ?? `${hrefFor('home', locale)}#quote`}><BtnChip />{cta ?? L.quote}</a>
    </section>
  );
}

/** The Services menu: the giant stacked list, full screen on cream, opened from the menu button in the header pill
    (Header.tsx, .hdr__svc). */
export function ServicesMenu({ locale }: { locale: Locale }) {
  const m = messages(locale); const L = m.light;
  return (
    <>
      <div className="lmenu" data-services role="dialog" aria-modal="true" aria-labelledby="lmenu-title" hidden>
        <button type="button" className="lmenu__close" aria-label={L.menuClose}>×</button>
        <p id="lmenu-title" className="lmenu__kicker ag-label">{L.menu}</p>
        <ul className="lmenu__list">
          {m.services.items.map((s) => <li key={s.slug}><a href={`${hrefFor('services', locale)}${s.slug}/`}>{s.name}</a></li>)}
        </ul>
      </div>
    </>
  );
}

/** Every inner page's frame: the agency page root (agency motion, the job lightbox and the Services menu). */
export function LightPage({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <AgencyPage locale={locale}>{children}</AgencyPage>;
}

/* ---------------------------------------------------------------- subpages (after biegajaca-sztuka.pl's)
   Every subpage opens the same way: a breadcrumb, the giant title (with a count on a listing), a lead, one action
   and a fanned stack of pictures; sections below are set apart by rules, the order steps and the questions are
   shared, and a listing's cards answer the pointer with two broad ink strokes. */

/** The breadcrumb at the top of a subpage (Home / Services / Signage), with its structured data. */
export function Crumbs({ locale, trail }: { locale: Locale; trail: { label: string; href?: string }[] }) {
  const S = messages(locale).sub;
  const items = [{ label: S.home, href: hrefFor('home', locale) }, ...trail];
  const ld = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, ...(it.href ? { item: `${site.url}${it.href}` } : {}) })),
  };
  return (
    <nav className="ag-crumbs" aria-label={locale === 'ar' ? 'مسار التنقل' : 'Breadcrumb'}>
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {it.href && i < items.length - 1 ? <a href={it.href}>{it.label}</a> : <span aria-current="page">{it.label}</span>}
        </Fragment>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(ld) }} />
    </nav>
  );
}

/** A fan card: a picture, or a short muted loop (video) with the picture as its still; tag labels it (e.g. a render). */
export type FanItem = { src: string; look?: 'photo' | 'object'; video?: string; tag?: string };

/** The head's pictures: a straight row of rounded tiles (photos fill their tile, catalogue pieces sit on white); a clip
    plays while it is on screen (src/scripts/agency/index.js; its still with reduced motion). */
export function Fan({ items }: { items: FanItem[] }) {
  return (
    <div className={`ag-tiles is-${Math.min(items.length, 4)}`} aria-hidden="true">
      {items.slice(0, 4).map((it, i) => (
        <span key={`${it.src}-${i}`} className={`ag-tiles__tile is-${it.look ?? 'photo'}`} data-reveal="up" data-delay={i * 0.08}>
          {it.video
            ? <video muted loop playsInline preload="none" poster={it.src} data-autoplay data-src={it.video} />
            : <img src={it.src} alt="" decoding="async" />}
          {it.tag && <span className="ag-sample ag-tiles__tag">{it.tag}</span>}
        </span>
      ))}
    </div>
  );
}

/** A subpage's head: a white panel with the breadcrumb, the label, the big title (a listing adds its count, raised
    after the last word), the lead, one action, and the row of picture tiles under it. */
export function PageHead({ locale, id, trail, script, bold, lines, count, lead, cta, fan, className = '', children }: {
  locale: Locale; id: string; trail: { label: string; href?: string }[]; script?: string; bold?: string; lines: string[];
  count?: string; lead?: string; cta?: { label: string; href: string; topic?: string }; fan?: FanItem[]; fanFirst?: boolean; className?: string; children?: ReactNode;
}) {
  // a word of ten letters or more (PROMOTIONAL, INSTALLATION) sets the title a size down on the narrowest phones
  const long = lines.join(' ').split(/\s+/).some((w) => w.length >= 10);
  return (
    <section className={`ag-panel ag-page-head ${className}`} aria-labelledby={id}>
      <Crumbs locale={locale} trail={trail} />
      <div className="ag-page-head__grid">
        <div>
          {(script || bold) && <Kicker script={script} bold={bold} />}
          <h1 id={id} className={`ag-h1 ag-page-head__title${long ? ' is-long' : ''}`}>
            {lines.map((l, i) => (
              <Fragment key={l}>
                {i > 0 && ' '}
                <span className={`ag-line${i > 0 ? ' is-soft' : ''}`}>
                  {l}{count && i === lines.length - 1 && <sup className="ag-page-head__count ltr">{` ${count}`}</sup>}
                </span>
              </Fragment>
            ))}
          </h1>
        </div>
        {(lead || children || cta) && (
          <div className="ag-page-head__side" data-reveal="up">
            {lead && <p className="ag-lead">{lead}</p>}
            {children}
            {cta && (cta.topic
              /* a quote for one service: a two-line block (a small "Get a quote for" over the service's name) so a long
                 name sets as a title instead of wrapping inside a pill */
              ? <a className="ag-quote" href={cta.href} data-magnet><span className="ag-quote__text"><small>{cta.label}</small><b><span data-text={cta.topic}>{cta.topic}</span></b></span><BtnChip /></a>
              : <a className="ag-btn ag-btn--dark" href={cta.href}><BtnChip />{cta.label}</a>)}
          </div>
        )}
      </div>
      {fan && fan.length > 0 && <Fan items={fan} />}
    </section>
  );
}

/** "How an order works": the agency process cards, its button leading to this page's own quote form. */
export function Steps({ locale }: { locale: Locale }) {
  return <Process locale={locale} id="steps" href="#quote" />;
}

/** The common questions: the agency accordion (Sample-tagged until the client confirms the answers). */
export function Faq({ locale }: { locale: Locale }) {
  return <FaqList locale={locale} id="faq" />;
}
