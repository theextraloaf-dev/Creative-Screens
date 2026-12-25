/* One gift brand (e.g. /brands/cross/): the subpage head with its photos, why to choose it, the collections it is known
   for and every piece, each with its own "Get a quote", the gift sections it belongs in, the other brands, and the quote
   form set to gifts and this brand. Words and pieces: src/data/brands.json and brand-stories.json. */
import { notFound } from 'next/navigation';
import { brandPhotos } from '@/data/brand-stories';
import { brandArt, brandPieces, brandService, brands } from '@/data/brands';
import { fillPhoto } from '@/data/fill-photos';
import { subCategories } from '@/data/sub-categories';
import { hrefFor, messages, otherLocale, type Locale } from '@/i18n';
import { GIFTS } from '@/lib/nav';
import { placeHeading, serviceLd } from '@/lib/seo';
import { pickTiles, type HeadTile } from '@/lib/head-tiles';
import { giftsTrail } from './BrandsPage';
import { BrandCollection, WhyBrand } from './light/BrandStory';
import { GridFill, fillLabels } from './light/GridFill';
import { Ground, LightPage, PageHead } from './light/parts';
import { PillsNav } from './light/PillsNav';
import { ProductsGrid } from './light/ProductsGrid';
import { QuoteLink } from './light/QuoteLink';
import { QuoteSection } from './QuoteSection';
import { Shell } from './Shell';
import { StructuredData } from './StructuredData';

export function BrandPage({ locale, slug }: { locale: Locale; slug: string }) {
  const m = messages(locale);
  const S = m.sub;
  const at = brands.findIndex((b) => b.slug === slug);
  const brand = brands[at];
  if (!brand) notFound();

  const home = hrefFor('brands', locale);
  const pieces = brandPieces(brand, locale);
  const brief = S.rangeBrief.replace('{name}', brand.name);
  const prev = brands[(at - 1 + brands.length) % brands.length];
  const next = brands[(at + 1) % brands.length];
  const sections = subCategories[GIFTS] ?? [];
  const makes = m.services.items.find((s) => s.slug === GIFTS)?.makes ?? [];
  // its own photos first; the picture of several pieces together, then single pieces, where it has fewer than four
  const photos = [...brandPhotos(slug), brandArt(slug)].map((src): HeadTile => ({ src, look: 'photo' }));
  const tiles = pickTiles(photos, pieces.map((p) => ({ src: p.image, look: p.look })));

  return (
    <Shell locale={locale} routeKey="brands" alt={`${hrefFor('brands', otherLocale(locale))}${slug}/`} waPage={{ service: brand.name }}>
      <StructuredData data={serviceLd(locale, { name: brand.heading[locale], description: brand.line[locale], path: `/brands/${slug}/` })} />
      <LightPage locale={locale}>
        <PageHead locale={locale} id="brand-title" className="lcat__head"
          trail={[...giftsTrail(locale), { label: S.brandsWord, href: home }, { label: brand.name }]}
          label={S.brandsLabel} lines={placeHeading(locale, brand.heading[locale])} lead={brand.line[locale]} quoteHref="#quote" tiles={tiles}
          tilesAlt={photos.length > 1 ? brand.heading[locale] : S.groupAlt.replace('{name}', brand.name)} />

        <Ground on="ochre" from="cream" className="lcat__body">
          <WhyBrand locale={locale} brand={brand} />
          <BrandCollection locale={locale} brand={brand} />
          <section className="lsec" aria-labelledby="pieces-t">
            <h2 id="pieces-t" className="lsection-title">{S.brandPieces}</h2>
            <ProductsGrid locale={locale} service={brandService} name={brand.name} pieces={pieces} fill={(
              <GridFill count={pieces.length} photo={fillPhoto(GIFTS)} labels={fillLabels(m)}>
                <QuoteLink service={brandService} brief={brief}>{S.quoteShort} <span className="arrow" aria-hidden="true">→</span></QuoteLink>
              </GridFill>
            )} />
          </section>
          <PillsNav title={S.brandRanges.replace('{name}', brand.name)} links={brand.ranges.filter((r) => sections.includes(r))
            .map((r) => ({ href: `${hrefFor('services', locale)}${GIFTS}/${r}/`, label: makes[sections.indexOf(r)] ?? r }))} />
          <PillsNav title={S.otherBrands} links={brands.map((b) => ({ href: `${home}${b.slug}/`, label: b.name, current: b.slug === slug }))} />
        </Ground>

        <QuoteSection locale={locale} service={brandService} brief={brief} />

        <nav className="lsvc-nav" aria-label={S.brandsWord}>
          <a href={`${home}${prev.slug}/`} rel="prev"><small>{S.prevBrand}</small><b>{prev.name}</b></a>
          <a href={`${home}${next.slug}/`} rel="next"><small>{S.nextBrand}</small><b>{next.name}</b></a>
        </nav>
      </LightPage>
    </Shell>
  );
}
