import { heroTiles } from '@/data/hero-tiles';
import { hrefFor, messages, type Locale } from '@/i18n';
import { BtnChip } from './BtnChip';

/* The hero: the giant headline split around a rounded photo tile of our own work (src/data/hero-tiles.ts), which
   cross-fades between its pictures (src/scripts/agency/index.js; the first picture alone without motion). The tile
   sits inside the heading for the layout, so it is hidden from screen readers: the heading reads "We make brands seen". */
export function Hero({ locale }: { locale: Locale }) {
  const H = messages(locale).home.hero;
  const home = hrefFor('home', locale);
  return (
    <section className="ag-hero ag-panel" id="start" aria-labelledby="ag-hero-t">
      <span className="ag-pixels ag-pixels--start" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <span className="ag-pixels ag-pixels--end" aria-hidden="true"><i /><i /><i /></span>
      <p className="ag-label ag-hero__label">{H.label}</p>
      <h1 id="ag-hero-t" className="ag-hero__title ag-h1">
        <span className="ag-hero__word" data-hero-word>{H.before}</span>{' '}
        {/* the space keeps the heading's spoken name "We make brands seen" (grid layout ignores it) */}
        <span className="ag-hero__tile" data-tiles aria-hidden="true">
          {heroTiles.map((t, i) => (
            <span key={t.src} className={`ag-hero__pic${i === 0 ? ' is-on' : ''}`} data-tile>
              <img src={t.src} alt="" width={800} height={1000} decoding="async"
                {...(i === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
              {t.video && <video muted loop playsInline preload="none" data-src={t.video} />}
            </span>
          ))}
        </span>{' '}
        <span className="ag-hero__word" data-hero-word>{H.after}</span>
      </h1>
      <p className="ag-lead ag-hero__sub" data-reveal="up" data-delay="0.6">{H.sub}</p>
      <div className="ag-btns ag-hero__btns" data-reveal="up" data-delay="0.7">
        <a className="ag-btn ag-btn--dark" href={`${home}#quote`}><BtnChip />{H.quote}</a>
        <a className="ag-btn" href={hrefFor('services', locale)}>{H.services}</a>
      </div>
    </section>
  );
}
