import type { MetadataRoute } from 'next';
import { site } from '@/config/site';
import { localPath, publicPaths } from '@/lib/seo';

export const dynamic = 'force-static';

/** Every public page in both languages, each naming its twin. */
export default function sitemap(): MetadataRoute.Sitemap {
  const at = (locale: 'en' | 'ar', path: string) => `${site.url}${localPath(locale, path)}`;
  return publicPaths().flatMap((path) => (['en', 'ar'] as const).map((locale) => ({
    url: at(locale, path),
    alternates: { languages: { en: at('en', path), ar: at('ar', path), 'x-default': at('en', path) } },
  })));
}
