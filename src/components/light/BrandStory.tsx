/* A gift brand's story on its own page: why to choose it (its logo, a few words, then the reasons, each with a picture) and,
   where it has them, the collections it is known for, each with its own quote button. Words and pictures:
   src/data/brand-stories.json; styles: src/styles/agency/brands.css. */
import { brandStory, cardImage, cardLook, type StoryCard } from '@/data/brand-stories';
import { brandLogo, brandService, type Brand } from '@/data/brands';
import { messages, type Locale } from '@/i18n';
import { QuoteLink } from './QuoteLink';
import { StoryCards, type StoryItem } from './StoryCards';

interface StoryProps { locale: Locale; brand: Brand }

const items = (slug: string, cards: StoryCard[], locale: Locale): StoryItem[] =>
  cards.map((c) => ({ title: c.title[locale], text: c.text[locale], src: cardImage(slug, c), look: cardLook(c) }));

export function WhyBrand({ locale, brand }: StoryProps) {
  return (
    <section aria-labelledby="why-t">
      <h2 id="why-t" className="lsection-title">{messages(locale).sub.brandWhy.replace('{name}', brand.name)}</h2>
      <div className="lwhy">
        <span className="lwhy__logo"><img src={brandLogo(brand.slug)} alt="" loading="lazy" decoding="async" /></span>
        <p className="lwhy__about">{brand.about[locale]}</p>
      </div>
      <StoryCards cards={items(brand.slug, brandStory(brand.slug).reasons, locale)} className="is-reasons" />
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
      <StoryCards cards={items(brand.slug, collection, locale)} className="is-collection" action={(card) => (
        <QuoteLink service={brandService} brief={S.rangeBrief.replace('{name}', `${brand.name} – ${card.title}`)} label={S.quoteFor.replace('{name}', card.title)}>
          {S.quoteShort} <span className="arrow" aria-hidden="true">→</span>
        </QuoteLink>
      )} />
    </section>
  );
}
