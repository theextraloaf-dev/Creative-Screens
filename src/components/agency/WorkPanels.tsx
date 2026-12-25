import { jobs } from '@/data/jobs';
import { hrefFor, messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';
import { BtnChip } from './BtnChip';

/* Our work as a slider of case-study panels (swipe, or the arrows; src/behaviors/slider.ts). On wide screens with motion the section pins and the page scroll
   carries the panels sideways (workScroll in src/scripts/agency/index.js). Each panel: the picture on one side; the title, its line and client / place / service /
   year on the other, and "See the job" opening the shared lightbox. The pictures are liquid (src/scripts/agency/liquid.js). The jobs are still samples (tagged) until the
   client sends real ones (src/data/jobs.ts). */
const pad = (n: number) => String(n).padStart(2, '0');

export function WorkPanels({ locale, count = 5, id = 'work' }: { locale: Locale; count?: number; id?: string }) {
  const m = messages(locale); const H = m.home; const L = m.light;
  const shown = jobs.slice(0, count);
  const svcName = (slug: string) => m.services.items.find((s) => s.slug === slug)?.name ?? slug;
  return (
    <section className="ag-work ag-panel" id={id} aria-labelledby={`${id}-t`} data-work-scroll>
      <div className="ag-work__stage">
      <SectionHead id={`${id}-t`} label={H.workLabel} title={H.workTitle} lead={L.jobsLead} split>
        <a className="ag-btn" href={hrefFor('work', locale)}>{H.workAll}</a>
      </SectionHead>
      <div className="ag-slider" data-slider data-reveal="up">
        <ol className="ag-cases ag-slider__track" data-track tabIndex={0} aria-label={H.workTitle}>
          {shown.map((j, i) => (
            <li key={j.slug} className="ag-case" aria-label={`${i + 1} / ${shown.length}`}>
              <button type="button" className="ag-case__pic" data-liquid data-see={j.slug} aria-label={`${L.see}: ${j[locale].title}`}>
                <img src={j.photos[0]} alt={j[locale].title} loading="lazy" decoding="async" width={1280} height={800} />
                {j.sample && <span className="ag-sample">{L.sample}</span>}
              </button>
              <div className="ag-case__text">
                <span className="ag-case__n ltr" aria-hidden="true">//0{i + 1}</span>
                <h3 className="ag-h3 ag-case__title">{j[locale].title}</h3>
                <p className="ag-case__line">{j[locale].line}</p>
                <dl className="ag-case__facts">
                  <div><dt>{m.sub.labels.client}</dt><dd>{j[locale].client}</dd></div>
                  <div><dt>{m.sub.labels.place}</dt><dd>{j[locale].place}</dd></div>
                  <div><dt>{m.sub.labels.service}</dt><dd>{svcName(j.service)}</dd></div>
                </dl>
                <button type="button" className="ag-btn ag-btn--dark ag-btn--sm" data-see={j.slug}><BtnChip />{L.see}</button>
              </div>
            </li>
          ))}
        </ol>
        <div className="ag-slider__nav">
          <p className="ag-slider__count ltr"><b data-slide-n>01</b> / {pad(shown.length)}</p>
          <span className="ag-slider__bar" aria-hidden="true"><i data-slide-bar /></span>
          <button type="button" className="ag-round" data-prev aria-label={L.prev}><span aria-hidden="true">←</span></button>
          <button type="button" className="ag-round" data-next aria-label={L.next}><span aria-hidden="true">→</span></button>
        </div>
      </div>
      </div>
    </section>
  );
}
