// Contact details, from content/settings.json (edited in the admin). The Footer skips any social link left empty.
import settings from '../../content/settings.json' with { type: 'json' };
import { fullNumber } from '../../content/phones.ts';

export const site = {
  name: 'Creative Screens',
  url: 'https://creativescreens.co', // confirmed: matches the company profile
  whatsapp: fullNumber(settings.whatsapp),
  whatsappDisplay: settings.whatsapp,
  phones: settings.phones.map((display) => ({ display, tel: `+${fullNumber(display)}` })),
  email: settings.email,
  hours: settings.hours,
  socials: settings.socials,
};

/** The address in this language; English until there is an Arabic one. */
export const addressFor = (locale: 'en' | 'ar'): string => settings.address[locale] || settings.address.en;

// Staging is noindex until NEXT_PUBLIC_STAGING=false is set at launch.
export const isStaging = process.env.NEXT_PUBLIC_STAGING !== 'false';
