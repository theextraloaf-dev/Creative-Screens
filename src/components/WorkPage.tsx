/* "Our work" (after biegajaca-sztuka.pl's Works page): the subpage head with the jobs' count raised after the title
   and a fan of jobs, then on ochre the filter pills (All and each service, with counts) and the jobs as portrait
   cards (ink strokes and "Quick view" under the pointer, each leading to the job's own page), then the closing panel.
   The jobs are src/data/jobs.ts (Sample placeholders until the client's jobs arrive); the homepage keeps the gallery.
   Design: docs/superpowers/specs/2026-11-20-light-style-sitewide-design.md */
import { jobs } from '@/data/jobs';
import { FILL_ANY, fillPhoto } from '@/data/fill-photos';
import { hrefFor, messages, type Locale } from '@/i18n';
import { ClosingPanel, Ground, JobsDialog, LightPage, PageHead } from './light/parts';
import { fillLabels } from './light/GridFill';
import { WorksGrid } from './light/WorksGrid';
import { Ticker } from './agency/Ticker';
import { cardLabels } from './light/JobCard';
import { Shell } from './Shell';

// the head's row: the team at work (the finished jobs follow straight below, so no repeats)
const TILES = ['/services/about-team-fitting.webp', '/video/svc/print-stationery.webp', '/video/svc/signage.webp', '/video/svc/graphics.webp'].map((src) => ({ src }));

export function WorkPage({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const L = m.light;
  const S = m.sub;

  return (
    <Shell locale={locale} routeKey="work">
      <LightPage locale={locale}>
        <PageHead locale={locale} id="wp-title" trail={[{ label: m.nav.work }]} label={`${L.jobsScript} ${L.jobsKicker}`}
          lines={[S.workHead.titleBold, S.workHead.titleMuted]} lead={L.workLead} quoteHref={`${hrefFor('home', locale)}#quote`} tiles={TILES} />
        <Ground on="ochre" from="cream" seed={41} className="lworks-sec">
          <WorksGrid locale={locale} services={m.services.items.map((s) => ({ slug: s.slug, name: s.name }))}
            labels={{ ...cardLabels(m), filterLabel: S.filterLabel, all: S.all }}
            fill={{ labels: fillLabels(m), any: FILL_ANY, photos: Object.fromEntries(m.services.items.map((s) => [s.slug, fillPhoto(s.slug)])), quote: S.quoteShort, href: `${hrefFor('home', locale)}#quote` }} />
        </Ground>
        <Ticker locale={locale} />
        <ClosingPanel locale={locale} from="ochre" seed={43} lines={S.workClose.lines} cta={S.workClose.cta} href={`${hrefFor('home', locale)}#quote`} />
      </LightPage>
      <JobsDialog locale={locale} />
    </Shell>
  );
}
