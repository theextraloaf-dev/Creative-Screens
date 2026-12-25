import type { Metadata } from 'next';
import { brandService, brands } from '@/data/brands';
import { jobs } from '@/data/jobs';
import { ranges } from '@/data/ranges';
import { subCategories } from '@/data/sub-categories';
import { messages, type Locale } from '@/i18n';
import { metadataAt } from '@/lib/meta';
import { pageDescription, placeTitle, serviceTitle } from '@/lib/seo';

export function categoryMetadata(locale: Locale, category: string): Metadata {
  const cat = messages(locale).services.items.find((s) => s.slug === category);
  if (!cat) return {};
  return metadataAt(`/services/${category}/`, locale, {
    title: serviceTitle(locale, category, undefined, cat.name), description: pageDescription(locale, cat.line),
  });
}

export function rangeMetadata(locale: Locale, category: string, range: string): Metadata {
  const cat = messages(locale).services.items.find((s) => s.slug === category);
  const at = subCategories[category]?.indexOf(range) ?? -1;
  if (!cat || at < 0) return {};
  return metadataAt(`/services/${category}/${range}/`, locale, {
    title: serviceTitle(locale, category, range, cat.makes[at]),
    description: pageDescription(locale, ranges[`${category}/${range}`]?.intro[locale] || cat.line),
  });
}

export function brandMetadata(locale: Locale, slug: string): Metadata {
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) return {};
  return metadataAt(`/brands/${slug}/`, locale, { title: placeTitle(locale, brand.heading[locale]), description: pageDescription(locale, brand.line[locale]), noindex: !brandService });
}

export function brandsMetadata(locale: Locale): Metadata {
  const S = messages(locale).sub;
  return metadataAt('/brands/', locale, { title: placeTitle(locale, S.brandsHeading), description: pageDescription(locale, S.brandsLead), noindex: !brandService });
}

/** A sample job stays out of search until the client's real one replaces it. */
export function jobMetadata(locale: Locale, slug: string): Metadata {
  const job = jobs.find((j) => j.slug === slug);
  if (!job) return {};
  const brand = locale === 'ar' ? 'كرييتف سكرينز' : 'Creative Screens';
  return metadataAt(`/work/${slug}/`, locale, {
    title: `${job[locale].title} | ${brand}`, description: pageDescription(locale, job[locale].line), noindex: job.sample,
  });
}
