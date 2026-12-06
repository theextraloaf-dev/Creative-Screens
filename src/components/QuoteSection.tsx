import type { Locale } from '@/i18n';
import { Contact } from './agency/Contact';

/* The one place every call to action leads (#quote): the agency contact panel, with the quote form that hands the
   request to WhatsApp or email, already set to a service and a first line of brief where the page knows them. */
export function QuoteSection({ locale, service, brief }: { locale: Locale; service?: string; brief?: string }) {
  return <Contact locale={locale} service={service} brief={brief} />;
}
