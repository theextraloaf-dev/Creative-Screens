import type { Metadata } from 'next';
import { site, isStaging } from '@/config/site';
import { hrefFor, type Locale, type RouteKey } from '@/i18n';
import { SHARE_IMAGE, localPath } from '@/lib/seo';
import { shareImage } from '@/lib/share-pictures';

interface PageMeta {
  title: string;
  description: string;
  noindex?: boolean;
}

/** A page's title, description, official address, its twin in the other language, and its sharing card.
    `path` is the page's English address. */
export function metadataAt(path: string, locale: Locale, { title, description, noindex = false }: PageMeta): Metadata {
  const hidden = noindex || isStaging;
  const url = localPath(locale, path);
  const picture = shareImage(path);
  return {
    metadataBase: new URL(site.url),
    title,
    description,
    robots: hidden ? { index: false, follow: noindex && !isStaging } : { index: true, follow: true, 'max-image-preview': 'large' },
    alternates: {
      canonical: url,
      languages: { en: localPath('en', path), ar: localPath('ar', path), 'x-default': localPath('en', path) },
    },
    openGraph: {
      type: 'website', siteName: site.name, title, description, url,
      locale: locale === 'ar' ? 'ar_OM' : 'en_GB', images: [{ ...SHARE_IMAGE, url: picture, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [picture] },
  };
}

export const pageMetadata = (routeKey: RouteKey, locale: Locale, meta: PageMeta): Metadata =>
  metadataAt(hrefFor(routeKey, 'en'), locale, meta);
