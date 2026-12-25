/* Our gift brands as cards: several of its products in one picture, its logo and what it is known for; each opens the
   brand's own page. On the gifts page (BrandsSection) and on /brands/. Styles: src/styles/agency/brands.css. */
import { brandArt, brandLogo, brands } from '@/data/brands';
import { hrefFor, messages, type Locale } from '@/i18n';
import { Ground, Kicker } from './parts';

export function BrandsGrid({ locale }: { locale: Locale }) {
  const S = messages(locale).sub;
  return (
    <ul className="lsvcs lbrands">
      {brands.map((b, i) => (
        <li key={b.slug} className="lsvcs__item" data-reveal="up" data-delay={(i % 4) * 0.08}>
          <a className="lsvcs__card" href={`${hrefFor('brands', locale)}${b.slug}/`}>
            <span className="lsvcs__art"><img src={brandArt(b.slug)} alt={S.groupAlt.replace('{name}', b.name)} width="1200" height="900" loading="lazy" decoding="async" /></span>
            <h3 className="lbrand__logo"><img src={brandLogo(b.slug)} alt={b.name} loading="lazy" decoding="async" /></h3>
            <p className="lsvcs__line">{b.line[locale]}</p>
            <span className="lsvcs__more">{S.seeRange} <span className="arrow" aria-hidden="true">→</span></span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function BrandsSection({ locale }: { locale: Locale }) {
  const S = messages(locale).sub;
  return (
    <Ground on="cream" id="brands" label="brands-t" className="lbrands-sec">
      <Kicker bold={S.brandsLabel} />
      <h2 id="brands-t" className="lsection-title">{S.brandsTitle}</h2>
      <p className="lbrands-sec__lead">{S.brandsLead}</p>
      <BrandsGrid locale={locale} />
    </Ground>
  );
}
