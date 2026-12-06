/* Cut from src/components/light/parts.tsx on 2026-12-06: the light homepage's own parts (LightPreview.tsx). Kept for reference; not built. */

/** An eroded paper edge (as on the Expedia pages): `from` (the section above) wears away into this section along a
    ragged coastline, with islands of it floating below and specks of this section showing through. */
export function Erode({ seed, from = 'cream', flip = false }: { seed: number; from?: Ground; flip?: boolean }) {
  const { edge, islands } = erodePath(1440, 240, seed);
  return (
    <svg className={`lerode${flip ? ' lerode--up' : ''}`} style={{ '--from': `var(--${from})` } as CSSProperties}
      viewBox="0 0 1440 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <path d={edge} fillRule="evenodd" />
      {islands.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}


/** The services as a pinned giant list: the scroll moves the live row; its picture and counter follow. */
export function ServicesPinned({ locale, from, seed, id = 'l-services', script, kicker, lead }: {
  locale: Locale; from?: Ground; seed?: number; id?: string; script: string; kicker: string; lead: string;
}) {
  const services = messages(locale).services.items;
  return (
    <Ground on="ochre" from={from} seed={seed} id={id} label={`${id}-t`} className="lsvc">
      <div className="lsvc__pin" data-services-list>
        <div className="lsvc__side">
          <Kicker script={script} />
          <h2 id={`${id}-t`} className="lsvc__kicker">{kicker}</h2>
          <p className="lsvc__lead">{lead}</p>
          <p className="lcount"><b className="ltr" data-svc-count>01</b> <span className="ltr">/ {pad(services.length)}</span></p>
          <div className="lsvc__photo" aria-hidden="true">
            {services.map((s, i) => {
              const cover = serviceCover[s.slug];
              return cover && <img key={s.slug} src={cover.src} alt="" loading="lazy" decoding="async" data-svc-photo={i} className={`is-${cover.look}${i === 0 ? ' is-live' : ''}`} />;
            })}
          </div>
        </div>
        <ol className="lsvc__list lgiant">
          {services.map((s, i) => (
            <li key={s.slug} data-svc={i} className={i === 0 ? 'is-live' : ''}>
              <a href={`${hrefFor('services', locale)}${s.slug}/`}>{s.name}</a>
            </li>
          ))}
        </ol>
      </div>
    </Ground>
  );
}

/** The finished jobs as Biegajaca's pinned sideways gallery (needs <JobsDialog> once on the page). */
export function JobsGallery({ locale, from, seed, on = 'cream', id = 'l-work', titleAs: T = 'h2' }: {
  locale: Locale; from?: Ground; seed?: number; on?: Ground; id?: string; titleAs?: 'h1' | 'h2';
}) {
  const m = messages(locale); const L = m.light;
  const svcName = (slug: string) => m.services.items.find((s) => s.slug === slug)?.name ?? slug;
  const meta = (j: Job) => [j[locale].client, j[locale].place, svcName(j.service), String(j.year)].join(' · ');
  return (
    <Ground on={on} from={from} seed={seed} id={id} label={`${id}-t`} className="ljobs" data-gallery>
      <div className="ljobs__pin">
        <div className="ljobs__col">
          <Kicker script={L.jobsScript} bold={L.jobsKicker} />
          <T id={`${id}-t`} className="ljobs__title">{L.jobsTitle}</T>
          <p className="ljobs__lead">{L.jobsLead}</p>
          <div className="ljobs__now" aria-live="polite">
            <span className="ljobs__progress" aria-hidden="true"><i data-job-progress /></span>
            <p className="lcount"><b className="ltr" data-job-count>01</b> <span className="ltr">/ {pad(jobs.length)}</span>
              {jobs[0].sample && <span className="lsample" data-sample>{L.sample}</span>}</p>
            <h3 className="ljobs__job" data-job-title>{jobs[0][locale].title}</h3>
            <p className="ljobs__meta" data-job-meta>{meta(jobs[0])}</p>
          </div>
          <div className="ljobs__ctl">
            <button type="button" className="lround" data-prev aria-label={L.prev}><span aria-hidden="true">←</span></button>
            <button type="button" className="lround" data-next aria-label={L.next}><span aria-hidden="true">→</span></button>
            <button type="button" className="lbtn" data-see-active>{L.see}</button>
          </div>
        </div>
        <div className="ljobs__viewport">
          {/* where the job at the front sits; the WebGL row (gallery-gl.js) measures it */}
          <div className="ljobs__frame" aria-hidden="true" />
          <ol className="ljobs__track" data-track>
            {jobs.map((j, i) => (
              <li key={j.slug} className={`ljobs__card is-${j.look}`} data-card={i} data-slug={j.slug}>
                <button type="button" className="ljobs__open" data-see={j.slug} aria-label={`${L.see}: ${j[locale].title}`}>
                  <img src={j.photos[0]} alt="" loading="lazy" width={1280} height={800} />
                </button>
                {j.sample && <span className="lsample lsample--card">{L.sample}</span>}
                <div className="ljobs__cap"><h3>{j[locale].title}</h3><p>{meta(j)}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Ground>
  );
}

