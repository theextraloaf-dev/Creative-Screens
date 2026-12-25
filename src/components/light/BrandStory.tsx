/* A gift brand's story on its own page: why to choose it (its logo, a few words, then the reasons, each with a picture) and,
   where it has them, the collections it is known for, each with its own quote button. Words and pictures:
   src/data/brand-stories.json; styles: src/styles/agency/brands.css. */
import type { CSSProperties, ReactNode } from 'react';
import { brandStory, cardImage, cardLook, type StoryCard } from '@/data/brand-stories';
import { brandLogo, brandService, type Brand } from '@/data/brands';
import { messages, type Locale } from '@/i18n';
import { cardColumns } from '@/lib/even-grid';
import { QuoteLink } from './QuoteLink';

interface StoryProps { locale: Locale; brand: Brand }

/** `action`: what stands under each card's words */
function StoryCards({ locale, slug, cards, className, action }: {
  locale: Locale; slug: string; cards: StoryCard[]; className: string; action?: (card: StoryCard) => ReactNode;
}) {
  const cols = cardColumns(cards.length);
  return (
    <ul className={`lstory ${className}${cards.length % 2 ? ' is-odd' : ''}`} style={{ '--cols': cols } as CSSProperties}>
      {cards.map((card, i) => (
        <li key={card.title.en} className="lstory__card" data-reveal="up" data-delay={(i % cols) * 0.08}>
          <span className={`lstory__art is-${cardLook(card)}`}>
            <img src={cardImage(slug, card)} alt="" loading="lazy" decoding="async" />
          </span>
          <div className="lstory__words">
            <h3 className="lstory__title">{card.title[locale]}</h3>
            <p>{card.text[locale]}</p>
            {action?.(card)}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function WhyBrand({ locale, brand }: StoryProps) {
  return (
    <section aria-labelledby="why-t">
      <h2 id="why-t" className="lsection-title">{messages(locale).sub.brandWhy.replace('{name}', brand.name)}</h2>
      <div className="lwhy">
        <span className="lwhy__logo"><img src={brandLogo(brand.slug)} alt="" loading="lazy" decoding="async" /></span>
        <p className="lwhy__about">{brand.about[locale]}</p>
      </div>
      <StoryCards locale={locale} slug={brand.slug} cards={brandStory(brand.slug).reasons} className="is-reasons" />
    </section>
  );
}

export function BrandCollection({ locale, brand }: StoryProps) {
  const S = messages(locale).sub;
  const { collection } = brandStory(brand.slug);
  if (!collection.length) return null;
  return (
    <section className="lsec" aria-labelledby="collection-t">
      <h2 id="collection-t" className="lsection-title">{S.brandCollection}</h2>
      <StoryCards locale={locale} slug={brand.slug} cards={collection} className="is-collection" action={(card) => (
        <QuoteLink service={brandService} brief={S.rangeBrief.replace('{name}', `${brand.name} – ${card.title[locale]}`)} label={S.quoteFor.replace('{name}', card.title[locale])}>
          {S.quoteShort} <span className="arrow" aria-hidden="true">→</span>
        </QuoteLink>
      )} />
    </section>
  );
}
