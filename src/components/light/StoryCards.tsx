/* A row of cards, each a picture and a few words: a brand's reasons and collections, and why to have a gift made to order.
   Styles: .lstory in src/styles/agency/brands.css. */
import type { CSSProperties, ReactNode } from 'react';
import { cardColumns } from '@/lib/even-grid';

export interface StoryItem { title: string; text: string; src: string; look?: 'photo' | 'object' }

/** `action`: what stands under each card's words */
export function StoryCards({ cards, className, action }: { cards: StoryItem[]; className: string; action?: (card: StoryItem) => ReactNode }) {
  const cols = cardColumns(cards.length);
  return (
    <ul className={`lstory ${className}${cards.length % 2 ? ' is-odd' : ''}`} style={{ '--cols': cols } as CSSProperties}>
      {cards.map((card, i) => (
        <li key={card.title} className="lstory__card" data-reveal="up" data-delay={(i % cols) * 0.08}>
          <span className={`lstory__art is-${card.look ?? 'photo'}`}>
            <img src={card.src} alt="" loading="lazy" decoding="async" />
          </span>
          <div className="lstory__words">
            <h3 className="lstory__title">{card.title}</h3>
            <p>{card.text}</p>
            {action?.(card)}
          </div>
        </li>
      ))}
    </ul>
  );
}
