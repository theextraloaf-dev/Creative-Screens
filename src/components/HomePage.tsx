/* The homepage (also served at /preview/), in the agency-grid style the client picked:
   docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md. Sections: src/components/agency/; styles:
   src/styles/agency/home.css; motion: src/scripts/agency/index.js. */
import type { Locale } from '@/i18n';
import { JobsDialog } from './light/parts';
import { Shell } from './Shell';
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
      {/* first visit only: the inline check runs before paint so a returning visitor never sees the loader flash. A
          first visit with motion (the loader plays, chrome.css) is remembered here, not when the loader ends: the
          script chunks may arrive after it has gone. */}
      <script dangerouslySetInnerHTML={{ __html: "try{var d=document.documentElement,k='cs-agency-loader';localStorage.getItem(k)?d.classList.add('ag-seen'):d.classList.contains('motion')&&localStorage.setItem(k,'1')}catch(e){}" }} />
      <div className="ag-load" data-agency-load aria-hidden="true"><i /><i /><i /><i /><i /><i /><b /></div>
      <AgencyPage locale={locale}>
        <Hero locale={locale} />
        <TrustedBy locale={locale} />
        <AboutNumbers locale={locale} />
        <VisionMission locale={locale} />
        <ServiceCards locale={locale} />
        <Film locale={locale} />
        <WorkPanels locale={locale} />
        <Coverage locale={locale} />
        <Process locale={locale} />
        <Ticker locale={locale} />
        <Compare locale={locale} />
        <FaqList locale={locale} />
        <Contact locale={locale} />
      </AgencyPage>
      <JobsDialog locale={locale} />
    </Shell>
  );
}
