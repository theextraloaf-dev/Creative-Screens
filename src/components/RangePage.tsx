/* One range of a service (e.g. /services/signage/3d-letters/), after dlxprint.com's range pages: the subpage head
   (breadcrumb Services › Signage › 3D letters, the range's big name, what the range is and a quote button); then every type in the range with its photo (a free stock photo of that kind of product, said
   so under the grid), its line and its own "Get a quote"; the catalogue pieces where the range has them (gifts,
   awards); for gifts made to order, what they can be made of;
   what is good to know before ordering; the gift brands in it; the service's other ranges; the quote form set to this service and range; previous and next range.
   Copy: src/data/ranges.ts. Photos: src/data/range-photos.ts. */
import { notFound } from 'next/navigation';
import { hrefFor, messages, otherLocale, type Locale } from '@/i18n';
import { brandsOf } from '@/data/brands';
import { ranges } from '@/data/ranges';
import { rangeCovers } from '@/data/service-media';
import { rangePhotos } from '@/data/range-photos';
import { subCategories } from '@/data/sub-categories';
import { subCategoryProducts } from '@/data/sub-category-products';
import { fillPhoto } from '@/data/fill-photos';
import { MADE_TO_ORDER } from '@/data/service-pages';
import { serviceHeading, serviceLd } from '@/lib/seo';
import { rangeHead } from '@/lib/head-tiles';
import { Ground, LightPage, PageHead } from './light/parts';
import { EventStory } from './light/EventStory';
import { GridFill, fillLabels } from './light/GridFill';
import { GoodToKnow } from './light/GoodToKnow';
import { OrderSpecs } from './light/MadeToOrder';
import { PillsNav } from './light/PillsNav';
import { ProductsGrid } from './light/ProductsGrid';
import { QuoteLink } from './light/QuoteLink';
import { TypesGrid } from './light/TypesGrid';
import { QuoteSection } from './QuoteSection';
import { Shell } from './Shell';
import { StructuredData } from './StructuredData';

/** Ranges whose first types are also told as a scroll story: one piece after another arrives as the reader scrolls. */
const STORIES = new Set(['event-setup/event-branding']);
const STORY_LENGTH = 6;

export function RangePage({ locale, category, range }: { locale: Locale; category: string; range: string }) {
  const m = messages(locale);
  const S = m.sub;
  const cat = m.services.items.find((s) => s.slug === category);
  const subs = subCategories[category] ?? [];
  const at = subs.indexOf(range);
  const info = ranges[`${category}/${range}`];
  if (!cat || at < 0 || !info) notFound();

  const servicesHref = hrefFor('services', locale);
  const inRange = brandsOf(category, range);
  const serviceHref = `${servicesHref}${category}/`;
  const name = cat.makes[at] ?? range;
  const ordered = MADE_TO_ORDER.has(category);
  const types = info.types.map((ty) => ({ ...ty, photo: rangePhotos[`${category}/${ty.slug}`] }));
  const pieces = (subCategoryProducts[`${category}/${range}`] ?? []).map((pr) => ({ ...pr, label: locale === 'ar' && pr.nameAr ? pr.nameAr : pr.name }));
  const brief = (what: string) => S.rangeBrief.replace('{name}', what);

  const fill = (count: number) => (
    <GridFill count={count} photo={fillPhoto(category)} labels={fillLabels(m)}>
      <QuoteLink service={category} brief={brief(`${cat.name}: ${name}`)}>{S.quoteShort} <span className="arrow" aria-hidden="true">→</span></QuoteLink>
    </GridFill>
  );

  const prev = subs[(at - 1 + subs.length) % subs.length];
  const next = subs[(at + 1) % subs.length];

  return (
    <Shell locale={locale} routeKey="services" alt={`${hrefFor('services', otherLocale(locale))}${category}/${range}/`} waPage={{ service: `${cat.name}: ${name}` }}>
      <StructuredData data={serviceLd(locale, { name, description: info.intro[locale], path: `/services/${category}/${range}/` })} />
      <LightPage locale={locale}>
        <PageHead locale={locale} id="range-title" className="lcat__head"
          trail={[{ label: m.nav.services, href: servicesHref }, { label: cat.name, href: serviceHref }, { label: name }]}
          label={cat.name} lines={serviceHeading(locale, category, range, name, ordered ? { comma: S.comma, ending: S.yourWay } : undefined)} lead={info.intro[locale]} quoteHref="#quote" tiles={rangeHead(category, range, S.render)}
          tilesAlt={rangeCovers[`${category}/${range}`] && S.groupAlt.replace('{name}', name)} />

        {STORIES.has(`${category}/${range}`) && (
          <EventStory label={S.storyLabel} title={S.storyTitle}
            items={types.flatMap((ty) => (ty.photo ? [{ slug: ty.slug, name: ty.name[locale], line: ty.line[locale], src: ty.photo.src, tag: ty.photo.render ? S.render : ty.photo.source ? S.illustration : undefined }] : [])).slice(0, STORY_LENGTH)} />
        )}

        <Ground on="ochre" from="cream" seed={33} className="lcat__body">
          <div className="lcat__layout">
            {types.length > 0 && (
              <section className="ltypes-sec" aria-labelledby="types-t">
                <h2 id="types-t" className="lsection-title">{ordered ? S.orderedTitle : S.typesTitle}</h2>
                <TypesGrid locale={locale} category={category} name={name} types={types} fill={fill(types.length)} />
                {ordered && <p className="ltypes__note">{S.orderedNote}</p>}
                {!ordered && types.some((ty) => ty.photo?.source || ty.photo?.render) && (
                  <p className="ltypes__note">{S.stockNote} <a href={hrefFor('work', locale)}>{S.stockLink}</a></p>
                )}
              </section>
            )}

            {pieces.length > 0 && (
              <section className="ltypes-sec" aria-labelledby="pieces-t">
                <h2 id="pieces-t" className="lsection-title">{types.length ? S.piecesTitle : S.whatTitle}</h2>
                <ProductsGrid locale={locale} service={category} name={name} pieces={pieces} fill={fill(pieces.length)} />
              </section>
            )}

            <OrderSpecs locale={locale} category={category} range={range} />
            {info.about && <GoodToKnow title={S.aboutTitle} text={info.about[locale]} />}
            <PillsNav title={S.brandsIn} links={inRange.length === 0 ? [] : [
              ...inRange.map((b) => ({ href: `${hrefFor('brands', locale)}${b.slug}/`, label: b.name })),
              { href: hrefFor('brands', locale), label: S.allBrands },
            ]} />
            <PillsNav title={S.otherRanges.replace('{name}', cat.name)}
              links={subs.map((sb, j) => ({ href: `${serviceHref}${sb}/`, label: cat.makes[j], current: sb === range }))} />
          </div>
        </Ground>

        <QuoteSection locale={locale} service={category} brief={brief(name)} />

        <nav className="lsvc-nav" aria-label={cat.name}>
          <a href={`${serviceHref}${prev}/`} rel="prev"><small>{S.prevRange}</small><b>{cat.makes[subs.indexOf(prev)]}</b></a>
          <a href={`${serviceHref}${next}/`} rel="next"><small>{S.nextRange}</small><b>{cat.makes[subs.indexOf(next)]}</b></a>
        </nav>
      </LightPage>
    </Shell>
  );
}
