import { introBeats, introLogoAt } from '@/data/intro-film';
import { hrefFor, messages, type Locale } from '@/i18n';
import { Crumbs, Kicker } from '../light/parts';
import { BtnChip } from './BtnChip';

/* The Services page's head: our edited film of every line of work, playing across the screen behind the page's title.
   A lime tag names the service on screen, in step with the film's cuts (src/data/intro-film.ts); the title makes way
   while the film shows its own logo card. Muted, looped only while on screen, with a pause button
   (src/scripts/agency/services-film.js). Without motion or JavaScript the poster stands behind the title.
   Styles: src/styles/agency/services-head.css. */
export function ServicesHead({ locale, id }: { locale: Locale; id: string }) {
  const m = messages(locale);
  const p = m.pages.services;
  const names = Object.fromEntries(m.services.items.map((s) => [s.slug, s.name]));
  // a beat whose service the client has hidden or removed stays, unnamed, so the one before it ends on time
  const named = introBeats.filter((b) => names[b.service]);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <section className="ag-panel ag-page-head ag-svh" aria-labelledby={id} data-services-film>
      <figure className="ag-svh__film" aria-hidden="true">
        <picture>
          {/* an upright phone shows only the middle of the poster, so that is all it fetches */}
          <source media="(max-width: 600px) and (max-aspect-ratio: 5/8)" srcSet="/video/intro-poster-tall.webp" width={864} height={1080} />
          <img src="/video/intro-poster.webp" alt="" width={1920} height={1080} decoding="async" fetchPriority="high" />
        </picture>
        <video muted loop playsInline preload="none" data-logo-at={introLogoAt}
          data-src-wide="/video/intro-1080.mp4" data-src-mid="/video/intro-720.mp4" />
      </figure>
      <Crumbs locale={locale} trail={[{ label: m.nav.services }]} />
      <div className="ag-page-head__grid ag-svh__text">
        <div>
          <Kicker bold={p.eyebrow} />
          <h1 id={id} className="ag-h1 ag-page-head__title is-wordy">
            <span className="ag-line">{p.titleBold}</span>{' '}<span className="ag-line is-soft">{p.titleMuted}</span>
          </h1>
        </div>
        <div className="ag-page-head__side">
          <p className="ag-lead">{p.lead}</p>
          <a className="ag-btn ag-btn--dark" href={`${hrefFor('home', locale)}#quote`}><BtnChip />{m.sub.quoteShort}</a>
        </div>
      </div>
      <div className="ag-svh__foot">
        <div className="ag-svh__beats" aria-hidden="true">
          {introBeats.map((b) => !names[b.service] ? <span key={b.service} data-beat={b.at} /> : (
            <span key={b.service} className="ag-svh__beat" data-beat={b.at}>
              <b>{pad(named.indexOf(b) + 1)} / {pad(named.length)}</b>
              <span>{names[b.service]}</span>
            </span>
          ))}
        </div>
        <button type="button" className="ag-svh__pause" data-film-pause data-pause={m.sub.filmPause} data-play={m.sub.filmPlay} aria-label={m.sub.filmPause}>
          <span aria-hidden="true">❚❚</span>
        </button>
      </div>
    </section>
  );
}
