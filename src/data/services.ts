/* The services, from content/services.json (edited in the admin), in each language. */
import services from '../../content/services.json' with { type: 'json' };
import type { Service } from '../../content/schema.ts';

export type { Service } from '../../content/schema.ts';
export const allServices = services as Service[];

export interface ServiceItem { slug: string; name: string; line: string; makes: string[] }

export const serviceItems = (locale: 'en' | 'ar'): ServiceItem[] =>
  allServices.map((s) => ({ slug: s.slug, name: s.name[locale], line: s.line[locale], makes: s.ranges.map((r) => r.name[locale]) }));
