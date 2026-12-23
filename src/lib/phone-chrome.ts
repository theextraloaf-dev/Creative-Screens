/* When the phone's floating controls show: the bottom quote bar and the back-to-top button. Pure, so it can be tested. */

interface Box { top: number; bottom: number }

/** The quote section fills the screen: from its top rising into view until its end has passed the middle. */
export function quoteOnScreen(quote: Box | null, viewport: number): boolean {
  return quote !== null && quote.top < viewport * 0.85 && quote.bottom > viewport * 0.5;
}

/** Back to top, after the first screen. On phones it covers what is being read, so there it waits until the reader
    scrolls back up, and stays away from the quote form. */
export function showToTop(s: { y: number; viewport: number; phone: boolean; goingUp: boolean; atQuote: boolean }): boolean {
  if (s.y <= s.viewport * 0.8) return false;
  return !s.phone || (s.goingUp && !s.atQuote);
}
