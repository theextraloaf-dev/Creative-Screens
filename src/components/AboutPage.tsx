/* "About us" (real copy from the client's company profile): the page head (breadcrumb, the title, the rest of the intro
   and a row of our own pictures), the statement with the confirmed numbers, the workshop film, vision and mission,
   the values as numbered cards, the clients we have worked for, and the closing panel.
   Design: docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md */
import { hrefFor, messages, type Locale } from '@/i18n';
import { ClosingPanel, LightPage, PageHead, WorkshopFilm } from './light/parts';
import { AboutNumbers } from './agency/AboutNumbers';
import { SectionHead } from './agency/AgencyPage';
import { TrustedBy } from './agency/TrustedBy';
import { VisionMission } from './agency/VisionMission';
import { Shell } from './Shell';
import { StructuredData } from './StructuredData';
import { businessLd } from '@/lib/seo';

// the head's pictures: the workshop, the printer, two catalogue pieces
const FAN = [
  { src: '/video/hero-poster.webp', look: 'photo' as const },
  { src: '/subcategories/acrylic-awards/trophy-crop.webp', look: 'object' as const },
  { src: '/services/printer-banner.webp', look: 'photo' as const },
  { src: '/gifts/dallah-set.webp', look: 'object' as const },
];

export function AboutPage({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const p = m.pages.about;
  const L = m.light;
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <Shell locale={locale} routeKey="about">
      <StructuredData data={businessLd(locale)} />
      <LightPage locale={locale}>
        <PageHead locale={locale} id="ap-title" trail={[{ label: m.nav.about }]} label={p.eyebrow}
          lines={[p.titleBold, p.titleMuted]} lead={p.intro[1]} more={p.intro.slice(2)} quoteHref={`${hrefFor('home', locale)}#quote`} tiles={FAN} />

        <AboutNumbers locale={locale} link={false} id="ap-numbers" />
        <WorkshopFilm locale={locale} id="ap-film" />
        <VisionMission locale={locale} id="ap-vm" />

        <section className="ag-panel labout__values" aria-labelledby="ap-values-t">
          <SectionHead id="ap-values-t" label={m.home.valuesLabel} title={p.valuesTitle} split />
          <ol className="ag-steps">
            {p.values.map((v, i) => (
              <li key={v.h} className="ag-step" data-reveal="up" data-delay={(i % 4) * 0.08}>
                <span className="ag-step__n ltr">//{pad(i + 1)}</span>
                <h3 className="ag-h3">{v.h}</h3>
                <p>{v.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <TrustedBy locale={locale} id="ap-trusted" />
        <ClosingPanel locale={locale} />
      </LightPage>
    </Shell>
  );
}
