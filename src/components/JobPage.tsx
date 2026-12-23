/* One finished job's own page (e.g. /work/staff-caps/): the same head as every inner page, its row holding the job's
   photos (the first tagged Sample until real jobs arrive; topped up from its service, tagged, when there are few); the facts (client, place, service, year) and any photos past
   the fourth; more jobs, its own service first; then the quote form already set to this service with a first line of
   brief ("Something like: ..."). */
import { notFound } from 'next/navigation';
import { jobs } from '@/data/jobs';
import { hrefFor, messages, otherLocale, type Locale } from '@/i18n';
import { fillPhoto } from '@/data/fill-photos';
import { TILES, jobHead } from '@/lib/head-tiles';
import { moreJobs } from '@/lib/jobs-gallery';
import { Fan, Ground, JobsDialog, Kicker, LightPage, PageHead } from './light/parts';
import { GridFill, fillLabels } from './light/GridFill';
import { JobCard, cardLabels } from './light/JobCard';
import { QuoteSection } from './QuoteSection';
import { Shell } from './Shell';

export function JobPage({ locale, slug }: { locale: Locale; slug: string }) {
  const m = messages(locale);
  const L = m.light;
  const S = m.sub;
  const job = jobs.find((j) => j.slug === slug);
  if (!job) notFound();
  const c = job[locale];
  const svc = m.services.items.find((s) => s.slug === job.service);
  const workHref = hrefFor('work', locale);
  const facts = [
    { dt: S.labels.client, dd: c.client },
    { dt: S.labels.place, dd: c.place },
    { dt: S.labels.service, dd: svc ? <a href={`${hrefFor('services', locale)}${svc.slug}/`}>{svc.name}</a> : job.service },
    { dt: S.labels.year, dd: <span className="ltr">{job.year}</span> },
  ];

  const more = moreJobs(jobs, job.slug, 4);

  return (
    <Shell locale={locale} routeKey="work" alt={`${hrefFor('work', otherLocale(locale))}${job.slug}/`} waPage={{ service: svc?.name, job: c.title }}>
      <LightPage locale={locale}>
        <PageHead locale={locale} id="job-title" trail={[{ label: m.nav.work, href: workHref }, { label: c.title }]} label={svc?.name ?? m.nav.work}
          lines={[`${c.title}${S.comma}`, `${c.place}.`]} lead={c.line} quoteHref="#quote" tiles={jobHead(job, { sample: L.sample, illustration: S.illustration, render: S.render })} />

        <section className="ag-panel ljob" aria-label={c.title}>
          {job.sample && <p className="sr-only">{L.sample}</p>}
          <dl className="ljob__facts">
            {facts.map((f) => <div key={f.dt}><dt>{f.dt}</dt><dd>{f.dd}</dd></div>)}
          </dl>
          {job.photos.length > TILES && <Fan items={job.photos.slice(TILES).map((src) => ({ src, look: job.look }))} />}
        </section>

        <Ground on="ochre" label="more-t" className="lsub-jobs lmore">
          <Kicker script={L.jobsScript} bold={L.jobsKicker} />
          <h2 id="more-t" className="lsection-title">{S.moreJobs}</h2>
          <ul className="lworks__grid">
            {more.map((j) => <JobCard key={j.slug} job={j} locale={locale} labels={cardLabels(m)} />)}
            <GridFill count={more.length} photo={fillPhoto(job.service)} labels={fillLabels(m)}>
              <a className="lproduct__quote" href="#quote">{S.quoteShort} <span className="arrow" aria-hidden="true">→</span></a>
            </GridFill>
          </ul>
        </Ground>
        <QuoteSection locale={locale} service={job.service} brief={S.askBrief.replace('{title}', c.title)} />
      </LightPage>
      <JobsDialog locale={locale} />
    </Shell>
  );
}
