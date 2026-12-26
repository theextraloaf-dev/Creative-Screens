/* What search engines are told: titles, descriptions, the list of public pages, and the structured data.
   Everything is worked out from the content, so a service added in the admin is covered without touching code. */
import settings from '../../content/settings.json' with { type: 'json' };
import { site } from '../config/site.ts';
import { brandPaths } from '../data/brands.ts';
import { jobs } from '../data/jobs.ts';
import { searchTerms } from '../data/search-terms.ts';
import { MADE_TO_ORDER } from '../data/service-pages.ts';
import { allServices } from '../data/services.ts';
import { DEFAULT_SHARE } from './share-pictures.ts';

export type Locale = 'en' | 'ar';

/** Search results cut titles and descriptions at about these lengths. */
const TITLE_MAX = 62;
const DESCRIPTION_MAX = 160;

const WORDS = {
  en: { place: ' in Muscat, Oman', city: ' in Muscat', brand: ' | Creative Screens', from: ' | Creative Screens, Muscat', by: ' Creative Screens, Muscat: get a quote on WhatsApp.' },
  ar: { place: ' في مسقط، عُمان', city: ' في مسقط', brand: ' | كرييتف سكرينز', from: ' | كرييتف سكرينز، مسقط', by: ' كرييتف سكرينز، مسقط: اطلب عرض سعر عبر واتساب.' },
} as const;

/** What the service is + where + who, dropping the country and then the company name when it runs long. For pieces made
    to order the city stands with our name, not with the piece: they are not made there. */
export function serviceTitle(locale: Locale, service: string, range?: string, name = ''): string {
  const what = searchTerms[range ? `${service}/${range}` : service]?.[locale] || name;
  return MADE_TO_ORDER.has(service) ? what + WORDS[locale].from : placeTitle(locale, what);
}

/** The same for any page named by what it offers (a gift brand). */
export function placeTitle(locale: Locale, what: string): string {
  const w = WORDS[locale];
  const options = [what + w.place + w.brand, what + w.city + w.brand];
  return options.find((t) => t.length <= TITLE_MAX) ?? what + w.city;
}

/** A service page's main heading in its two tones: what people search for, then the city. `madeElsewhere`: no city, as we
    have those made to order and not in the Muscat workshop. */
export function serviceHeading(locale: Locale, service: string, range: string | undefined, name: string, madeElsewhere?: { comma: string; ending: string }): [string, string] {
  const what = searchTerms[range ? `${service}/${range}` : service]?.[locale] || name;
  return madeElsewhere ? [what + madeElsewhere.comma, madeElsewhere.ending] : placeHeading(locale, what);
}

export const placeHeading = (locale: Locale, what: string): [string, string] => [what, `${WORDS[locale].city.trim()}.`];

/** The page's own opening line, with who and where after it when there is room. */
export function pageDescription(locale: Locale, line: string): string {
  const full = line + WORDS[locale].by;
  if (full.length <= DESCRIPTION_MAX) return full;
  if (line.length <= DESCRIPTION_MAX) return line;
  return `${line.slice(0, DESCRIPTION_MAX - 1).replace(/\s+\S*$/, '')}…`;
}

/** The address of a page (given by its English path) in one language. */
export const localPath = (locale: Locale, path: string): string => (locale === 'ar' ? `/ar${path}` : path);

/** Finished jobs are kept out of search while they are samples; the list of them, while it holds nothing else. */
export const realJobs = jobs.filter((j) => !j.sample);

/** Every page meant for search, by its English path. The unfinished privacy page is not. */
export function publicPaths(): string[] {
  const services = allServices.flatMap((s) => [
    `/services/${s.slug}/`,
    ...s.ranges.map((r) => `/services/${s.slug}/${r.slug}/`),
  ]);
  const work = realJobs.length ? ['/work/', ...realJobs.map((j) => `/work/${j.slug}/`)] : [];
  return ['/', '/services/', ...services, ...brandPaths(allServices.map((s) => s.slug)), ...work, '/about/'];
}

const BUSINESS_ID = `${site.url}/#business`;
const COUNTRY = { '@type': 'Country', name: 'Oman' } as const;

/** The company. Opening hours and the map position are left out until the client confirms them. */
export function businessLd(locale: Locale) {
  const sameAs = Object.values(site.socials).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': BUSINESS_ID,
    name: site.name,
    alternateName: 'كرييتف سكرينز',
    url: `${site.url}${localPath(locale, '/')}`,
    image: `${site.url}${SHARE_IMAGE.url}`,
    logo: `${site.url}/icon.svg`,
    telephone: site.phones[0]?.tel ?? `+${site.whatsapp}`,
    email: site.email,
    foundingDate: '2005',
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address[locale] || settings.address.en,
      addressLocality: 'Muscat',
      addressCountry: 'OM',
    },
    areaServed: COUNTRY,
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export const websiteLd = () => ({
  '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, alternateName: 'كرييتف سكرينز', url: `${site.url}/`,
  inLanguage: ['en', 'ar'], publisher: { '@id': BUSINESS_ID },
});

export const serviceLd = (locale: Locale, { name, description, path }: { name: string; description: string; path: string }) => ({
  '@context': 'https://schema.org', '@type': 'Service', name, description,
  url: `${site.url}${localPath(locale, path)}`, areaServed: COUNTRY, provider: { '@id': BUSINESS_ID },
});

/** The picture shown when a link to the site is shared, on a page without its own (share-pictures.ts). */
export const SHARE_IMAGE = { url: DEFAULT_SHARE, width: 1200, height: 630 } as const;
