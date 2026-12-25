import { brandService } from '@/data/brands';
import { hrefFor, messages, type Locale } from '@/i18n';
import { BrandTiles } from '../light/BrandTiles';
import { SectionHead } from './AgencyPage';
import { BtnChip } from './BtnChip';

/* The gift brands on the homepage: the 16 photo tiles, each opening the brand's page, and a button to all of them. Gone
   while the gifts service is switched off in the admin. Styles: src/styles/agency/brands.css. */
export function Brands({ locale, id = 'brands' }: { locale: Locale; id?: string }) {
  const S = messages(locale).sub;
  if (!brandService) return null;
  return (
    <section className="ag-panel" id={id} aria-labelledby={`${id}-t`}>
      <SectionHead id={`${id}-t`} label={S.brandsLabel} title={S.brandsTitle} lead={S.brandsLead} split>
        <a className="ag-btn ag-btn--dark" href={hrefFor('brands', locale)}><BtnChip />{S.allBrands}</a>
      </SectionHead>
      <BrandTiles locale={locale} />
    </section>
  );
}
