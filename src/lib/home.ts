/* Small pure helpers for the homepage (src/components/HomePage.tsx), tested in home.test.ts. */
import type { Locale } from '../i18n/index.ts';

export type StatKey = 'years' | 'customers' | 'services' | 'brands';
export interface HomeStat { value: number; suffix: '' | '+'; key: StatKey }

/** The homepage's numbers: only confirmed ones (21 years and 10,000+ customers from the client; the services and
    client counts from the site's own data). The placeholders in src/data/company-stats.ts are never shown. */
export function homeStats(servicesCount: number, clientsCount: number): HomeStat[] {
  return [
    { value: 21, suffix: '', key: 'years' },
    { value: 10000, suffix: '+', key: 'customers' },
    { value: servicesCount, suffix: '', key: 'services' },
    { value: clientsCount, suffix: '+', key: 'brands' },
  ];
}

/** A count with grouped digits. Latin numerals in both languages, as everywhere else on the site. */
export function formatCount(n: number, _locale: Locale): string {
  return Math.round(n).toLocaleString('en-US');
}
