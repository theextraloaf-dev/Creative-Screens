/* Privacy policy: a placeholder page in the light style, so the footer link has somewhere to go until real text lands. */
import { hrefFor, messages, type Locale } from '@/i18n';
import { LightPage, PageHead } from './light/parts';
import { Shell } from './Shell';

// the workshop at work
const TILES = ['/video/hero-poster.webp', '/video/svc/print-stationery.webp', '/services/about-team-fitting.webp', '/services/printer-banner.webp'].map((src) => ({ src }));

export function PrivacyPage({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const p = m.pages.privacy;

  return (
    <Shell locale={locale} routeKey="privacy">
      <LightPage locale={locale}>
        <PageHead locale={locale} id="pp-title" trail={[{ label: p.title }]} label={p.eyebrow}
          lines={[p.titleBold, p.titleMuted]} lead={p.lead} quoteHref={`${hrefFor('home', locale)}#quote`} tiles={TILES} />
      </LightPage>
    </Shell>
  );
}
