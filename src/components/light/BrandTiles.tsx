/* Our gift brands as photo tiles, each with the brand's logo in the middle; the whole tile opens the brand's page. On the
   home page (agency/Brands.tsx), the gifts page (BrandsSection) and /brands/, there with a line on each brand.
   Styles: src/styles/agency/brands.css. */
import { brandTile, brands } from '@/data/brands';
import { hrefFor, messages, type Locale } from '@/i18n';
import { Ground, Kicker } from './parts';

const ROW = 4;

export function BrandTiles({ locale, lines = false }: { locale: Locale; lines?: boolean }) {
  return (
    <ul className="lbtiles">
      {brands.map((b, i) => (
        <li key={b.slug} data-reveal="up" data-delay={(i % ROW) * 0.08}>
          <a className="lbtile" href={`${hrefFor('brands', locale)}${b.slug}/`}>
            <img src={brandTile(b.slug)} alt={b.name} width="1000" height="666" loading="lazy" decoding="async" />
            <span className="lbtile__go" aria-hidden="true"><span className="arrow">→</span></span>
          </a>
          {lines && <p className="lbtiles__line">{b.line[locale]}</p>}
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
      <BrandTiles locale={locale} />
    </Ground>
  );
}
