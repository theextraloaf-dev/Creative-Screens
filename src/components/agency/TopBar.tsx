import { hl, messages, type Locale } from '@/i18n';

/* The thin ink strip above the header on every page: one factual line, its key words on a lime highlight. */
export function TopBar({ locale }: { locale: Locale }) {
  const H = messages(locale).home;
  return (
    <div className="ag-topbar">
      <span className="ag-topbar__mark" aria-hidden="true" />
      <p dangerouslySetInnerHTML={{ __html: hl(H.topBar) }} />
      <span className="ag-topbar__mark" aria-hidden="true" />
    </div>
  );
}
