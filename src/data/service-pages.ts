/* Services whose page differs from the rest. */

/** Small services shown whole on one page: every item under its range's name, and no separate range pages. */
export const ONE_PAGE: ReadonlySet<string> = new Set(['custom-gifts']);

/** Services made for us to order, not in our Muscat workshop: "How an order works" must not say otherwise. */
export const MADE_TO_ORDER: ReadonlySet<string> = new Set(['custom-gifts']);
