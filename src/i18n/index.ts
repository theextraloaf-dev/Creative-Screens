import en from './en.json';
import ar from './ar.json';
import { compose } from './compose';

export type Locale = 'en' | 'ar';
export const locales: Locale[] = ['en', 'ar'];

export type Messages = ReturnType<typeof compose>;
const dictionaries: Record<Locale, Messages> = { en: compose(en, 'en'), ar: compose(ar, 'ar') };

export const messages = (locale: Locale): Messages => dictionaries[locale];
export const dirOf = (locale: Locale) => (locale === 'ar' ? 'rtl' : 'ltr');
export const otherLocale = (locale: Locale): Locale => (locale === 'ar' ? 'en' : 'ar');

// addresses and contact links live apart from the dictionaries (client components import them directly)
export { routes, hrefFor, whatsappHref, type RouteKey } from './links';

export { hl } from '../lib/highlight';
