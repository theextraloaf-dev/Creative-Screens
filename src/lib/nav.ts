/* The links of the main menu, in the header and on phones. Gifts are one of our best sellers, so they have a place of
   their own beside the services. */
import { hrefFor, type RouteKey } from '../i18n/links.ts';

type Locale = 'en' | 'ar';

/** the slug of the service the Gifts link opens */
export const GIFTS = 'gifts-apparel';

export interface NavLink { label: string; href: string; current: boolean; featured?: boolean }
interface NavInput {
  locale: Locale; routeKey: RouteKey;
  /** the same page in the other language, given by the pages inside a section */
  alt?: string;
  labels: Record<'home' | 'services' | 'gifts' | 'work' | 'about' | 'contact', string>;
  /** the services on the site: without the gifts one there is no link to it */
  slugs: readonly string[];
}

const giftsHref = (locale: Locale): string => `${hrefFor('services', locale)}${GIFTS}/`;

export function navLinks({ locale, routeKey, alt, labels, slugs }: NavInput): NavLink[] {
  const other = locale === 'ar' ? 'en' : 'ar';
  // the brands are gift brands, so their pages belong to it too
  const inGifts = !!alt && [giftsHref(other), hrefFor('brands', other)].some((h) => alt.startsWith(h));
  const page = (key: 'home' | 'services' | 'work' | 'about'): NavLink =>
    ({ label: labels[key], href: hrefFor(key, locale), current: key === routeKey && !inGifts });
  return [
    page('home'),
    page('services'),
    ...(slugs.includes(GIFTS) ? [{ label: labels.gifts, href: giftsHref(locale), current: inGifts, featured: true }] : []),
    page('work'),
    page('about'),
    { label: labels.contact, href: `${hrefFor('home', locale)}#quote`, current: false },
  ];
}
