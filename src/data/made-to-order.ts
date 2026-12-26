/* What the pages of gifts we have made to order add to the usual ones (/services/custom-gifts/ and its ranges).
   made-to-order.json: for each range, what it can be made of, how a brand goes on it and who it suits.
   made-to-order-page.json: why to have a gift made, how such an order works and the common questions. The facts, among them
   the smallest orders and the times, come from our supplier's pages (docs/stock-photo-shortlist.md); the words are ours. */
import page from './made-to-order-page.json' with { type: 'json' };
import specs from './made-to-order.json' with { type: 'json' };
import type { Bi } from '../../content/schema.ts';
import { MADE_TO_ORDER } from './service-pages.ts';

export interface Words { en: string[]; ar: string[] }
export interface Spec { materials: Words; branding: Words; suits: Words }
export interface Note { title: Bi; text: Bi }
export interface Reason extends Note { image: string }
/** needs: the service its answer sends people to; without that service the question is left out */
export interface Question extends Note { needs?: string }

export const whyOrdered: readonly Reason[] = page.why;
export const stepsOrdered: readonly Note[] = page.steps;
export const faqOrdered: readonly Question[] = page.faq;

const byRange: Readonly<Record<string, Spec | undefined>> = specs;

/** A range's three lists; none for other services, or for a range added in the admin that has none yet. */
export const madeToOrder = (service: string, range: string): Spec | undefined => (MADE_TO_ORDER.has(service) ? byRange[range] : undefined);
