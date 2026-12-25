/* Our gift brands (/brands/): the subpage head, every brand as a photo tile, and the quote form set to gifts. */
import { brandArt, brandService, brands } from '@/data/brands';
import { hrefFor, messages, otherLocale, type Locale } from '@/i18n';
import { GIFTS } from '@/lib/nav';
import { placeHeading } from '@/lib/seo';
import type { HeadTile } from '@/lib/head-tiles';
import { BrandTiles } from './light/BrandTiles';
import { Ground, LightPage, PageHead } from './light/parts';
import { QuoteSection } from './QuoteSection';
import { Shell } from './Shell';

/** the Services › Gifts part of the breadcrumb; without the gifts service, just Services */
export function giftsTrail(locale: Locale): { label: string; href: string }[] {
  const m = messages(locale);
  const services = hrefFor('services', locale);
  const gifts = m.services.items.find((s) => s.slug === GIFTS);
  return [{ label: m.nav.services, href: services }, ...(gifts ? [{ label: gifts.name, href: `${services}${GIFTS}/` }] : [])];
}

export function BrandsPage({ locale }: { locale: Locale }) {
  const S = messages(locale).sub;
  const tiles = brands.slice(0, 4).map((b): HeadTile => ({ src: brandArt(b.slug), look: 'photo' }));
  return (
    <Shell locale={locale} routeKey="brands" alt={hrefFor('brands', otherLocale(locale))} waPage={{ service: S.brandsWord }}>
      <LightPage locale={locale}>
        <PageHead locale={locale} id="brands-title" className="lcat__head" trail={[...giftsTrail(locale), { label: S.brandsWord }]}
          label={S.brandsLabel} lines={placeHeading(locale, S.brandsHeading)} lead={S.brandsLead} quoteHref="#quote" tiles={tiles} />
        <Ground on="ochre" from="cream" className="lcat__body">
          <h2 className="lsection-title">{S.brandsTitle}</h2>
          <BrandTiles locale={locale} lines />
        </Ground>
        <QuoteSection locale={locale} service={brandService} />
      </LightPage>
    </Shell>
  );
}
