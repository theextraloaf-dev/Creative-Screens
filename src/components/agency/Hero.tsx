import type { CSSProperties, ReactNode } from 'react';
import { FINISH, FIRST, HERO_SIZE, HERO_SIZES, HERO_WIDE, LIT, REST, SHARP, stillSrc, type HeroKind, type HeroStill } from '@/data/hero-frames';
import { ranges } from '@/data/ranges';
import { allServices } from '@/data/services';
import { hrefFor, messages, type Locale } from '@/i18n';
import { STORY } from '@/lib/hero-scroll';
import { BtnChip } from './BtnChip';

/* The hero: one lime sheet, six places. A printer feeds it out, it wraps a van, which drives off; it flies as a flag, pulls tight as the screen
   of an exhibition booth, covers a big LED board until that comes on, and wraps a box of gifts. The stage sticks
   while the page scrolls and src/scripts/agency/hero.js plays the sheet's frames on one canvas over all of them; styles
   in src/styles/agency/hero.css, timing in src/lib/hero-scroll.ts, pictures rendered by 3d/hero/render.py. Without motion
   or JavaScript the six scenes simply stand one above the other, each with its sheet as a still picture.
   The headline glitches in as the loader lifts: its halves carry their text in data-text for the split-colour slices. */

interface PictureProps {
  name: HeroStill | number;
  className?: string;
  first?: boolean;
  /** the frames it goes with, for a picture that only stands behind part of its scene */
  from?: number;
  to?: number;
}

function Picture({ name, className, first = false, from, to }: PictureProps) {
  const set = (kind: HeroKind): string => {
    const { width } = HERO_SIZE[kind];
    return `${stillSrc(kind, name)} ${width}w, ${stillSrc(kind, name, true)} ${width * SHARP}w`;
  };
  const part = from !== undefined || to !== undefined;
  return (
    <picture className={className} data-show={part ? '' : undefined} data-from={from} data-to={to} data-rest={typeof name === 'number' ? name : undefined}>
      <source media={HERO_WIDE} srcSet={set('wide')} sizes={HERO_SIZES.wide} {...HERO_SIZE.wide} />
      <img src={stillSrc('tall', name)} srcSet={set('tall')} sizes={HERO_SIZES.tall} alt="" {...HERO_SIZE.tall} decoding="async"
        loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} />
    </picture>
  );
}

interface SceneProps {
  kind: string;
  word: string;
  pictures: ReactNode;
  children: ReactNode;
}

function Scene({ kind, word, pictures, children }: SceneProps) {
  return (
    <div className={`ag-hero__scene ag-hero__scene--${kind}`} data-hero-scene>
      <span className="ag-hero__giant" aria-hidden="true">{word}</span>
      <div className="ag-hero__shot" aria-hidden="true">{pictures}</div>
      <div className="ag-hero__text">{children}</div>
    </div>
  );
}

const STILL = 'ag-hero__still';
const LIVE = 'ag-hero__live'; // only there while the story runs, and not fetched before

/** The scenes after the first: their pictures, and the services their buttons lead to. */
const SCENES = [
  { key: 'wrap', links: ['graphics/fleet-wraps'], pictures: <><Picture name="van" className={LIVE} to={FIRST.drive - FINISH - 1} /><Picture name={REST.wrap} className={STILL} /></> },
  { key: 'fly', links: ['flags-banners'], pictures: <><Picture name="hills" className="ag-hero__hills" /><Picture name="flag" /><Picture name={REST.fly} className={STILL} /></> },
  {
    key: 'build', links: ['exhibitions-events', 'event-setup'],
    pictures: <><Picture name="hall" className={LIVE} to={FIRST.build - 1} /><Picture name="stand" from={FIRST.peel} /><Picture name={REST.build} className={STILL} /></>,
  },
  { key: 'shine', links: ['led-screens', 'signage'], pictures: <><Picture name="board" className={LIVE} to={LIT - 1} /><Picture name="shine" from={LIT} /></> },
  {
    key: 'give', links: ['custom-gifts', 'acrylic-awards'],
    pictures: <><Picture name="box" className={LIVE} to={FIRST.open - 1} /><Picture name="open" from={FIRST.open} /><Picture name={REST.give} className={STILL} /></>,
  },
] as const;

export function Hero({ locale }: { locale: Locale }) {
  const H = messages(locale).home.hero;
  const services = hrefFor('services', locale);
  const quote = `${hrefFor('home', locale)}#quote`;
  // the client can take a service or a range off the site in the admin: then its button opens all services
  const hrefOf = (path: string): string => (ranges[path] || allServices.some((s) => s.slug === path) ? `${services}${path}/` : services);
  const words = [H.print, ...SCENES.map(({ key }) => H[key].word)];
  return (
    <section className="ag-hero" id="start" data-hero aria-labelledby="ag-hero-t" style={{ '--story': STORY.toFixed(2) } as CSSProperties}>
      <div className="ag-hero__stage">
        <nav className="ag-hero__nav" aria-label={H.nav}>
          {words.map((word, i) => (
            <button key={word} type="button" className="ag-hero__mark" data-hero-go={i}><i /><span>0{i + 1} {word}</span></button>
          ))}
          <a className="ag-hero__skip" href="#services">{H.skip}</a>
        </nav>
        {/* only shown on phones that can vibrate: src/scripts/agency/hero-feel.js */}
        <button type="button" className="ag-hero__feel" data-hero-feel aria-pressed="false" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
            <path d="M8 4h8v16H8zM4.5 8.5v7M19.5 8.5v7M1.5 10.5v3M22.5 10.5v3" />
          </svg>
          <span>{H.feel}</span>
        </button>
        <Scene kind="print" word={H.print} pictures={<>
          <Picture name="printer" first />
          <Picture name={REST.print} className={STILL} first />
          <Picture name="parked" className={LIVE} from={FIRST.fall} />
        </>}>
          <h1 id="ag-hero-t" className="ag-hero__title ag-h1">
            <span className="ag-label ag-hero__label">{H.label}</span>{' '}
            <span className="ag-hero__word" data-text={H.before}>{H.before}</span>{' '}
            <span className="ag-hero__word" data-text={H.after}>{H.after}</span>
          </h1>
          <p className="ag-lead ag-hero__sub">{H.sub}</p>
          <div className="ag-btns ag-hero__btns">
            <a className="ag-btn" href={quote}><BtnChip />{H.quote}</a>
            <a className="ag-btn ag-hero__line-btn" href={services}>{H.services}</a>
          </div>
        </Scene>
        {SCENES.map(({ key, links, pictures }, i) => (
          <Scene key={key} kind={key} word={H[key].word} pictures={pictures}>
            <p className="ag-label ag-hero__label">0{i + 2} / {H[key].word}</p>
            <h2 className="ag-hero__title ag-h1">{H[key].title}</h2>
            <p className="ag-lead ag-hero__sub">{H[key].line}</p>
            <div className="ag-btns ag-hero__btns">
              {key === 'give' && <a className="ag-btn" href={quote}><BtnChip />{H.quote}</a>}
              {links.map((path, n) => <a key={path} className="ag-btn ag-hero__line-btn" href={hrefOf(path)}>{H[key].links[n]}</a>)}
            </div>
          </Scene>
        ))}
        <div className="ag-hero__sheet" aria-hidden="true">
          <div className="ag-hero__shot"><canvas data-hero-canvas /></div>
        </div>
      </div>
    </section>
  );
}
