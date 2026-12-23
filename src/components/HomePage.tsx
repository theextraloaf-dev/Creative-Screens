/* The homepage (also served at /preview/), in the agency-grid style the client picked:
   docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md. Sections: src/components/agency/; styles:
   src/styles/agency/home.css; motion: src/scripts/agency/index.js. */
import type { Locale } from '@/i18n';
import { JobsDialog } from './light/parts';
import { Shell } from './Shell';
import { StructuredData } from './StructuredData';
import { businessLd, websiteLd } from '@/lib/seo';
import { AboutNumbers } from './agency/AboutNumbers';
import { AgencyPage } from './agency/AgencyPage';
import { Compare } from './agency/Compare';
import { Contact } from './agency/Contact';
import { Coverage } from './agency/Coverage';
import { FaqList } from './agency/FaqList';
import { Film } from './agency/Film';
import { Hero } from './agency/Hero';
import { Process } from './agency/Process';
import { ServiceCards } from './agency/ServiceCards';
import { Ticker } from './agency/Ticker';
import { TrustedBy } from './agency/TrustedBy';
import { VisionMission } from './agency/VisionMission';
import { WorkPanels } from './agency/WorkPanels';

export function HomePage({ locale, routeKey = 'home' }: { locale: Locale; routeKey?: 'home' | 'preview' }) {
  return (
    <Shell locale={locale} routeKey={routeKey}>
      <StructuredData data={[websiteLd(), businessLd(locale)]} />
      {/* the loader (chrome.css) plays on every fresh load and reload of this page. It is skipped (html.ag-seen) only
          when the visitor came here from another page of the site, by a link or the back button. The check runs
          inline, before paint, so a skipped loader never flashes. */}
      <script dangerouslySetInnerHTML={{ __html: "try{var d=document.documentElement,n=performance.getEntriesByType('navigation')[0],r=document.referrer;n&&n.type!=='reload'&&r&&new URL(r).origin===location.origin&&d.classList.add('ag-seen')}catch(e){}" }} />
      <div className="ag-load" data-agency-load aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => <span key={n} className="ag-load__band" />)}
        <div className="ag-load__in">
          <div className="ag-load__mark">{[1, 2, 3, 4, 5, 6].map((n) => <b key={n} />)}<b className="ag-load__tear" /><b className="ag-load__tear ag-load__tear--lime" /></div>
          <div className="ag-load__row"><span className="ag-load__bar" /><span className="ag-load__num" /></div>
        </div>
      </div>
      <AgencyPage locale={locale}>
        <Hero locale={locale} />
        <AboutNumbers locale={locale} />
        <VisionMission locale={locale} />
        <ServiceCards locale={locale} />
        <Film locale={locale} />
        <WorkPanels locale={locale} />
        <Coverage locale={locale} />
        <Process locale={locale} />
        <Ticker locale={locale} />
        <Compare locale={locale} />
        <TrustedBy locale={locale} />
        <FaqList locale={locale} />
        <Contact locale={locale} />
      </AgencyPage>
      <JobsDialog locale={locale} />
    </Shell>
  );
}
