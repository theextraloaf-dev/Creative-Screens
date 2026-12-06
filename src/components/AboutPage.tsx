/* "About us" (real copy from the client's company profile): the page head (breadcrumb, the title, the rest of the intro
   and a row of our own pictures), the statement with the confirmed numbers, the workshop film, vision and mission,
   the values as numbered cards, the clients we have worked for, and the closing panel.
   Design: docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md */
import { hl, messages, type Locale } from '@/i18n';
import { ClosingPanel, Crumbs, Fan, Kicker, LightPage, WorkshopFilm } from './light/parts';
import { AboutNumbers } from './agency/AboutNumbers';
import { SectionHead } from './agency/AgencyPage';
import { TrustedBy } from './agency/TrustedBy';
import { VisionMission } from './agency/VisionMission';
import { Shell } from './Shell';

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
      <LightPage locale={locale}>
        <section className="ag-panel ag-page-head labout__head" aria-labelledby="ap-title">
          <Crumbs locale={locale} trail={[{ label: m.nav.about }]} />
          <div className="ag-page-head__grid">
            <div>
              <Kicker bold={p.eyebrow} />
              <h1 id="ap-title" className="ag-h2 ag-page-head__title is-sentence" dangerouslySetInnerHTML={{ __html: hl(p.title) }} />
            </div>
            <div className="ag-page-head__side" data-reveal="up">
              {p.intro.slice(1).map((para, i) => <p key={i} className="ag-lead">{para}</p>)}
            </div>
          </div>
          <Fan items={FAN} />
        </section>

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
