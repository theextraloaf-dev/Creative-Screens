/* "Services": the page head (breadcrumb, big title, lead and the quote button over our film of every service), the
   trades as the homepage's numbered cards (each leads to its page), the clients we have worked for, how an order works, the common questions, and the
   closing panel. Design: docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md */
import { messages, type Locale } from '@/i18n';
import { ClosingPanel, Faq, LightPage, Steps } from './light/parts';
import { ServiceCards } from './agency/ServiceCards';
import { ServicesHead } from './agency/ServicesHead';
import { TrustedBy } from './agency/TrustedBy';
import { Shell } from './Shell';

export function ServicesPage({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const S = m.sub;

  return (
    <Shell locale={locale} routeKey="services">
      <LightPage locale={locale}>
        <ServicesHead locale={locale} id="svp-title" />

        <ServiceCards locale={locale} head={false} id="svp-list" cardHeading="h2" />
        <TrustedBy locale={locale} id="svp-trusted" />
        <Steps locale={locale} />
        <Faq locale={locale} />

        <ClosingPanel locale={locale} from="cream" seed={23} script={S.servicesClose.script} lines={S.servicesClose.lines} cta={S.servicesClose.cta} />
      </LightPage>
    </Shell>
  );
}
