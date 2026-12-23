import { introBeats, introLogoAt } from '@/data/intro-film';
import { hrefFor, messages, type Locale } from '@/i18n';
import { BtnChip } from './BtnChip';

/* The hero: one full screen, the intro film playing behind (src/data/intro-film.ts) under a dark scrim, the giant
   headline, the line under it and the two buttons on top in white. The headline glitches in as the loader lifts, and
   glitches again at every cut of the film (src/scripts/agency/index.js, heroFilm()): its two halves carry their text
   in data-text for the split-colour slices (home.css, "glitch"). */
export function Hero({ locale }: { locale: Locale }) {
  const H = messages(locale).home.hero;
  const home = hrefFor('home', locale);
  const services = Object.fromEntries(messages(locale).services.items.map((s) => [s.slug, s.name]));
  // a beat whose service the client has hidden or removed stays, unnamed, so the one before it ends on time
  const named = introBeats.filter((b) => services[b.service]);
  return (
    <section className="ag-hero ag-panel" id="start" aria-labelledby="ag-hero-t">
      <span className="ag-pixels ag-pixels--start" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <p className="ag-label ag-hero__label">{H.label}</p>
      <h1 id="ag-hero-t" className="ag-hero__title ag-h1">
        <span className="ag-hero__word" data-text={H.before}>{H.before}</span>{' '}
        <span className="ag-hero__word" data-text={H.after}>{H.after}</span>
      </h1>
      <p className="ag-lead ag-hero__sub">{H.sub}</p>
      <div className="ag-btns ag-hero__btns">
        <a className="ag-btn" href={`${home}#quote`}><BtnChip />{H.quote}</a>
        <a className="ag-btn ag-btn--ghost" href={hrefFor('services', locale)}>{H.services}</a>
      </div>
      {/* the intro film behind it all: one beat for each line of work, ending on the logo (cut in DaVinci Resolve from
          the team's job footage). Muted, looped only while on screen (src/scripts/agency/index.js); the poster alone
          without motion. The whole hero comes in as one CSS sequence (home.css, "the hero's entrance"). */}
      <figure className="ag-hero__film" aria-hidden="true">
        <img src="/video/intro-poster.webp" alt="" width={1280} height={720} decoding="async" />
        <video muted loop playsInline preload="none" data-hero-film
          data-src-wide="/video/intro-1080.mp4" data-src-mid="/video/intro-720.mp4" data-logo-at={introLogoAt} />
        {/* the name of the service on screen, switched in step with the film (only while it plays) */}
        <span className="ag-hero__beats">
          {introBeats.map((b) => !services[b.service] ? <span key={b.service} data-beat={b.at} /> : (
            <span key={b.service} className="ag-hero__beat" data-beat={b.at}>
              <b>{String(named.indexOf(b) + 1).padStart(2, '0')} / {String(named.length).padStart(2, '0')}</b>
              <span>{services[b.service]}</span>
            </span>
          ))}
        </span>
      </figure>
    </section>
  );
}
