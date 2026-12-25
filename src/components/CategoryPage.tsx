/* One service's own page (e.g. /services/signage/), after biegajaca-sztuka.pl's commission pages: the subpage head
   (breadcrumb, the service's giant name, its line, a quote button that drops to the form below, and a fan of what it
   makes); on ochre, "What we make": its ranges as cards (photo, what the range is, how many types), each opening
   the range's own page (RangePage, after dlxprint.com's range pages), or, for a small service, every item under its
   range's name (src/data/service-pages.ts); this service's finished jobs; how an order
   works and the common questions; the quote form already set to this service; and the previous and next services.
   Rendered on the server; only the form runs in the browser.
   Design: docs/superpowers/specs/2026-11-20-light-style-sitewide-design.md */
import { notFound } from 'next/navigation';
import { jobs } from '@/data/jobs';
import { hrefFor, messages, otherLocale, type Locale } from '@/i18n';
import { subCategories } from '@/data/sub-categories';
import { subCategoryProducts } from '@/data/sub-category-products';
import { ranges as rangeInfo } from '@/data/ranges';
import { rangePhotos } from '@/data/range-photos';
import { serviceCover } from '@/data/service-media';
import { MADE_TO_ORDER, ONE_PAGE } from '@/data/service-pages';
import { fillPhoto } from '@/data/fill-photos';
import { serviceHeading, serviceLd } from '@/lib/seo';
import { pickTiles, rangeTiles, serviceTiles } from '@/lib/head-tiles';
import { Faq, Ground, JobsDialog, Kicker, LightPage, PageHead, Steps, type FanItem } from './light/parts';
import { GridFill, fillLabels } from './light/GridFill';
import { QuoteLink } from './light/QuoteLink';
import { TypesGrid } from './light/TypesGrid';
import { JobCard, cardLabels } from './light/JobCard';
import { QuoteSection } from './QuoteSection';
import { Shell } from './Shell';
import { StructuredData } from './StructuredData';

export function CategoryPage({ locale, category }: { locale: Locale; category: string }) {
  const m = messages(locale);
  const L = m.light;
  const S = m.sub;
  const servicesHref = hrefFor('services', locale);
  const items = m.services.items;
  const at = items.findIndex((s) => s.slug === category);
  const cat = items[at];
  if (!cat) notFound();

  const subs = subCategories[category] ?? [];
  const prev = items[(at - 1 + items.length) % items.length];
  const next = items[(at + 1) % items.length];
  const ownJobs = jobs.filter((j) => j.service === category);
  const cover = serviceCover[category];
  const whole = ONE_PAGE.has(category);
  // each range as a card: its first type photo, else its first catalogue piece, else the service's cover
  const ranges = subs.map((sb, j) => {
    const info = rangeInfo[`${category}/${sb}`];
    const types = info?.types ?? [];
    const products = subCategoryProducts[`${category}/${sb}`] ?? [];
    const photo = types.map((ty) => rangePhotos[`${category}/${ty.slug}`]).find(Boolean);
    const art: FanItem | undefined = photo ? { src: photo.src, look: 'photo', tag: photo.render ? S.render : undefined }
      : products[0] ? { src: products[0].image, look: products[0].look ?? 'object' }
      : cover ? { src: cover.src, look: cover.look, tag: cover.render ? S.render : undefined } : undefined;
    return {
      types: types.map((ty) => ({ ...ty, photo: rangePhotos[`${category}/${ty.slug}`] })),
      slug: sb, name: cat.makes[j] ?? sb, intro: info?.intro[locale] ?? '', art, own: !!photo || !!products[0],
      count: types.length ? S.typesCount.replace('{n}', String(types.length)) : S.piecesCount.replace('{n}', String(products.length)),
    };
  });

  // the head's pictures: the service's key image first, then its own footage, its jobs, and more of its own range
  // photos (types the cards below don't lead with); never a picture the cards already show, never another trade's
  const inCards = new Set(whole ? [] : ranges.map((rg) => rg.art?.src));
  const more = subs.flatMap((sb) => rangeTiles(category, sb, S.render));
  const tiles = pickTiles(serviceTiles(category, S.render).filter((it, k) => k === 0 || !inCards.has(it.src)), more.filter((it) => !inCards.has(it.src)), more);
  const fill = (count: number) => (
    <GridFill count={count} photo={fillPhoto(category)} labels={fillLabels(m)}>
      <QuoteLink service={category} brief={S.rangeBrief.replace('{name}', cat.name)}>{S.quoteShort} <span className="arrow" aria-hidden="true">→</span></QuoteLink>
    </GridFill>
  );

  return (
    <Shell locale={locale} routeKey="services" alt={`${hrefFor('services', otherLocale(locale))}${category}/`} waPage={{ service: cat.name }}>
      <StructuredData data={serviceLd(locale, { name: cat.name, description: cat.line, path: `/services/${category}/` })} />
      <LightPage locale={locale}>
        <PageHead locale={locale} id="cat-title" className="lcat__head" trail={[{ label: m.nav.services, href: servicesHref }, { label: cat.name }]}
          label={L.categoryScript} lines={serviceHeading(locale, category, undefined, cat.name, MADE_TO_ORDER.has(category) ? { comma: S.comma, ending: S.yourWay } : undefined)} lead={cat.about ?? cat.line} quoteHref="#quote" tiles={tiles} />

        <Ground on="ochre" from="cream" seed={31} className="lcat__body">
          <div className="lcat__layout">
            <h2 className="lsection-title">{S.whatTitle}</h2>
            {whole && ranges.map((rg, i) => (
              <section key={rg.slug} className="lgroup" aria-labelledby={`group-${rg.slug}`}>
                <h3 id={`group-${rg.slug}`} className="lgroup__title">{rg.name}</h3>
                <p className="lgroup__intro">{rg.intro}</p>
                <TypesGrid locale={locale} category={category} name={rg.name} types={rg.types} fill={fill(rg.types.length)}
                  heading="h4" from={ranges.slice(0, i).reduce((n, r) => n + r.types.length, 0)} />
              </section>
            ))}
          </div>
          {!whole && <ol className="lsvcs lsvcs--ranges">
            {ranges.map((rg, i) => (
              <li key={rg.slug} className="lsvcs__item" data-reveal="up" data-delay={(i % 3) * 0.08}>
                <a className="lsvcs__card" href={`${servicesHref}${category}/${rg.slug}/`}>
                  <span className="lsvcs__art">
                    {rg.art && <img className={`is-${rg.art.look}`} src={rg.art.src} alt="" loading="lazy" decoding="async" />}
                    {rg.art?.tag && <span className="ag-sample ltype__tag">{rg.art.tag}</span>}
                  </span>
                  <span className="lsvcs__num"><span className="ltr" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span> · {rg.count}</span>
                  <h3 className="lsvcs__name">{rg.name}</h3>
                  <p className="lsvcs__line">{rg.intro}</p>
                  <span className="lsvcs__more">{S.seeRange} <span className="arrow" aria-hidden="true">→</span></span>
                </a>
              </li>
            ))}
            {fill(ranges.length)}
          </ol>}
        </Ground>

        {ownJobs.length > 0 && (
          <Ground on="cream" label="cat-jobs-t" className="lsub-jobs">
            <Kicker script={L.jobsScript} bold={L.jobsKicker} />
            <h2 id="cat-jobs-t" className="lsection-title">{S.jobsTitle}</h2>
            <ul className="lworks__grid">{ownJobs.map((j) => <JobCard key={j.slug} job={j} locale={locale} labels={cardLabels(m)} />)}{fill(ownJobs.length)}</ul>
          </Ground>
        )}
        <Steps locale={locale} ordered={MADE_TO_ORDER.has(category)} />
        <Faq locale={locale} />
        <QuoteSection locale={locale} service={category} />

        <nav className="lsvc-nav" aria-label={m.nav.services}>
          <a href={`${servicesHref}${prev.slug}/`} rel="prev"><small>{S.prevService}</small><b>{prev.name}</b></a>
          <a href={`${servicesHref}${next.slug}/`} rel="next"><small>{S.nextService}</small><b>{next.name}</b></a>
        </nav>
      </LightPage>
      <JobsDialog locale={locale} />
    </Shell>
  );
}
