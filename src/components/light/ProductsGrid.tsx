/* Catalogue pieces as cards: picture, name and a quote button that fills in the form below. On the range pages and the
   gift brand pages. */
import type { ReactNode } from 'react';
import type { Piece } from '@/data/brands';
import { messages, type Locale } from '@/i18n';
import { QuoteLink } from './QuoteLink';

/** `name`: the range or brand the pieces belong to, for the first line of the request */
interface ProductsGridProps { locale: Locale; service: string; name: string; pieces: Piece[]; fill?: ReactNode }

export function ProductsGrid({ locale, service, name, pieces, fill }: ProductsGridProps) {
  const S = messages(locale).sub;
  return (
    <ul className="lproducts">
      {pieces.map((pr) => (
        <li key={pr.slug} className="lproduct">
          <span className="lproduct__art"><img className={`is-${pr.look ?? 'object'}`} src={pr.image} alt={pr.label} width="600" height="600" loading="lazy" decoding="async" /></span>
          <span className="lproduct__name">{pr.label}</span>
          <QuoteLink service={service} brief={S.rangeBrief.replace('{name}', `${name} – ${pr.label}`)} label={S.quoteFor.replace('{name}', pr.label)}>
            {S.quoteShort} <span className="arrow" aria-hidden="true">→</span>
          </QuoteLink>
        </li>
      ))}
      {fill}
    </ul>
  );
}
