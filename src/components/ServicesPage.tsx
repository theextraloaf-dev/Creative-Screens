/* "Services": the page head (breadcrumb, big title, lead, the quote button and a row of our own pictures), the nine
   trades as the homepage's numbered cards (each leads to its page), the clients we have worked for, how an order works, the common questions, and the
   closing panel. Design: docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md */
import { hrefFor, messages, type Locale } from '@/i18n';
import { ClosingPanel, Faq, LightPage, PageHead, Steps } from './light/parts';
import { ServiceCards } from './agency/ServiceCards';
import { TrustedBy } from './agency/TrustedBy';
import { Shell } from './Shell';

// the head's row: the team's own job footage (the cards below lead with each trade's key image, so no repeats)
const FAN = [
  { src: '/video/svc/print-stationery.webp', look: 'photo' as const },
  { src: '/video/svc/graphics.webp', look: 'photo' as const },
  { src: '/video/svc/signage.webp', look: 'photo' as const },
  { src: '/services/led-building.webp', look: 'photo' as const },
];

export function ServicesPage({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const p = m.pages.services;
  const S = m.sub;

  return (
    <Shell locale={locale} routeKey="services">
      <LightPage locale={locale}>
        <PageHead locale={locale} id="svp-title" trail={[{ label: m.nav.services }]} bold={p.eyebrow}
          lines={[p.titleBold, p.titleMuted]} lead={p.lead} cta={{ label: p.bottomCta, href: `${hrefFor('home', locale)}#quote` }} fan={FAN} />

        <ServiceCards locale={locale} head={false} id="svp-list" cardHeading="h2" />
        <TrustedBy locale={locale} id="svp-trusted" />
        <Steps locale={locale} />
        <Faq locale={locale} />

        <ClosingPanel locale={locale} from="cream" seed={23} script={S.servicesClose.script} lines={S.servicesClose.lines} cta={S.servicesClose.cta} />
      </LightPage>
    </Shell>
  );
}
