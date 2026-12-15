import { clients } from '@/data/clients';
import { hrefFor, messages, type Locale } from '@/i18n';
import { formatCount, homeStats } from '@/lib/home';

/* About + numbers: the opening line of our About copy as a statement, then the four confirmed numbers beside our
   team at work (IMG_9648 at 9.0 s, cropped so no face shows), in black and white. Each number is in the HTML at its final value; with motion it counts up to it. */
export function AboutNumbers({ locale, link = true, id = 'ag-about' }: { locale: Locale; link?: boolean; id?: string }) {
  const m = messages(locale); const H = m.home;
  const stats = homeStats(m.services.items.length, clients.length);
  return (
    <section className="ag-about ag-panel" aria-labelledby={`${id}-t`}>
      <p className="ag-label">{H.about.label}</p>
      <h2 id={`${id}-t`} className="ag-about__statement" data-reveal="up">{m.pages.about.intro[0]}</h2>
      {link && <a className="ag-about__more" href={hrefFor('about', locale)}>{H.about.more} <span aria-hidden="true">→</span></a>}
      <div className="ag-about__grid">
        <div className="ag-about__numbers">
          <p className="ag-about__lead">{H.about.numbersLead}</p>
          <ul className="ag-stats">
            {stats.map((s) => (
              <li key={s.key} className="ag-stat" data-reveal="up">
                <span className="ag-stat__mark" aria-hidden="true" />
                <p className="ag-stat__n ltr"><b data-roll data-count={s.value}>{formatCount(s.value, locale)}</b>{s.suffix}</p>
                <p className="ag-stat__l">{H.stats[s.key]}</p>
              </li>
            ))}
          </ul>
        </div>
        <figure className="ag-about__pic" data-liquid>
          <img src="/services/about-team-fitting.webp" alt="" width={800} height={1000} loading="lazy" decoding="async" />
        </figure>
      </div>
    </section>
  );
}
