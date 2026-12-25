/* The kinds of thing in a range as cards: photo (or its number), name, line and its own quote button. On the range pages,
   and on the page of a service shown whole (src/data/service-pages.ts). `from`: the number before the first card's;
   `heading`: h4 where the cards sit under a range's own h3. */
import type { ReactNode } from 'react';
import type { RangePhoto } from '@/data/range-photos';
import type { RangeType } from '@/data/ranges';
import { messages, type Locale } from '@/i18n';
import { QuoteLink } from './QuoteLink';

interface TypesGridProps { locale: Locale; category: string; name: string; types: (RangeType & { photo?: RangePhoto })[]; fill?: ReactNode; from?: number; heading?: 'h3' | 'h4' }

const pad = (n: number): string => String(n).padStart(2, '0');

export function TypesGrid({ locale, category, name, types, fill, from = 0, heading: Name = 'h3' }: TypesGridProps) {
  const S = messages(locale).sub;
  return (
    <ol className="ltypes">
      {types.map((ty, i) => (
        <li key={ty.slug} className="ltype">
          <span className={`ltype__art${ty.photo ? '' : ' is-text'}`} aria-hidden={ty.photo ? undefined : true}>
            {ty.photo
              ? <img src={ty.photo.src} alt={ty.name[locale]} width="800" height="800" loading="lazy" decoding="async" />
              : <b className="ltr">{pad(from + i + 1)}</b>}
            {ty.photo?.render && <span className="ag-sample ltype__tag">{S.render}</span>}
          </span>
          <span className="ltype__num ltr" aria-hidden="true">{pad(from + i + 1)}</span>
          <Name className="ltype__name">{ty.name[locale]}</Name>
          <p className="ltype__line">{ty.line[locale]}</p>
          <QuoteLink service={category} brief={S.rangeBrief.replace('{name}', `${name} – ${ty.name[locale]}`)} label={S.quoteFor.replace('{name}', ty.name[locale])}>
            {S.quoteShort} <span className="arrow" aria-hidden="true">→</span>
          </QuoteLink>
        </li>
      ))}
      {fill}
    </ol>
  );
}
