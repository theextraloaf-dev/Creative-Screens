'use client';

/* The Work page's listing (Biegajaca's works page): filters with counts (All, then each service that has jobs; an even
   grid with every row full, a row of pills to swipe on a phone),
   and the jobs as a grid of portrait cards. Filtering hides cards in place; the filters are toggle buttons.
   Its words come in as props from the (server) Work page, so the browser gets only this page's language. */
import { useState, type CSSProperties } from 'react';
import { jobs } from '@/data/jobs';
import { evenGrid } from '@/lib/even-grid';
import { serviceCounts } from '@/lib/jobs-gallery';
import { GridFill, type FillLabels } from './GridFill';
import { JobCard, type CardLabels } from './JobCard';

export function WorksGrid({ locale, services, labels, fill }: {
  locale: 'en' | 'ar';
  /** every service in the site's order, with its name in this language */
  services: { slug: string; name: string }[];
  labels: CardLabels & { filterLabel: string; all: string };
  /** the panel that closes the last row: its words, its picture for all jobs and for each service, its quote link */
  fill: { labels: FillLabels; any: string; photos: Record<string, string>; quote: string; href: string };
}) {
  const name = (slug: string) => services.find((s) => s.slug === slug)?.name ?? slug;
  const counts = serviceCounts(jobs, services.map((s) => s.slug));
  const [show, setShow] = useState('');
  const wide = evenGrid(counts.length + 1, 4), narrow = evenGrid(counts.length + 1, 3);
  const shape = { '--cols': wide.cols, '--lead': wide.lead, '--cols-s': narrow.cols, '--lead-s': narrow.lead } as CSSProperties;

  return (
    <div className="lworks">
      <div className="lworks__filters" role="group" aria-label={labels.filterLabel} style={shape}>
        <button type="button" className={`lpill${show === '' ? ' is-active' : ''}`} aria-pressed={show === ''} onClick={() => setShow('')}>
          {labels.all} <span className="ltr">{jobs.length}</span>
        </button>
        {counts.map((c) => (
          <button key={c.service} type="button" className={`lpill${show === c.service ? ' is-active' : ''}`} aria-pressed={show === c.service} onClick={() => setShow(c.service)}>
            {name(c.service)} <span className="ltr">{c.n}</span>
          </button>
        ))}
      </div>
      <ul className="lworks__grid" aria-live="polite">
        {jobs.map((j) => <JobCard key={j.slug} job={j} locale={locale} labels={labels} hidden={show !== '' && j.service !== show} />)}
        <GridFill count={show === '' ? jobs.length : jobs.filter((j) => j.service === show).length} photo={fill.photos[show] ?? fill.any} labels={fill.labels}>
          <a className="lproduct__quote" href={fill.href}>{fill.quote} <span className="arrow" aria-hidden="true">→</span></a>
        </GridFill>
      </ul>
    </div>
  );
}
