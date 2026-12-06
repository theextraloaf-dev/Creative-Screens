/* Privacy policy: a placeholder page in the light style, so the footer link has somewhere to go until real text lands. */
import { messages, type Locale } from '@/i18n';
import { LightPage, PageHead } from './light/parts';
import { Shell } from './Shell';

export function PrivacyPage({ locale }: { locale: Locale }) {
  const m = messages(locale);
  const p = m.pages.privacy;

  return (
    <Shell locale={locale} routeKey="privacy">
      <LightPage locale={locale}>
        <PageHead locale={locale} id="pp-title" trail={[{ label: p.title }]} bold={p.eyebrow} lines={[p.title]} lead={p.lead} />
      </LightPage>
    </Shell>
  );
}
