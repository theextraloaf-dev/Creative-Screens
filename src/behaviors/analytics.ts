/* Google Analytics 4. Nothing is loaded and nothing is sent until the visitor agrees in the consent card
   (src/components/Consent.tsx), and never without NEXT_PUBLIC_GA_ID. No names, numbers or messages are sent. */
import { contactEvent, measurementId } from '@/lib/analytics-events';

export const GA_ID = measurementId(process.env.NEXT_PUBLIC_GA_ID);
const CHOICE = 'cs-analytics';

type Gtag = (...args: unknown[]) => void;
type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

const readChoice = (): string | null => {
  try { return localStorage.getItem(CHOICE); } catch { return null; } // storage blocked: treated as not answered
};

function load(): void {
  const w = window as GtagWindow;
  if (!GA_ID || w.gtag) return;
  const layer: unknown[] = (w.dataLayer = w.dataLayer ?? []);
  // Google's tag only understands the arguments object itself, not an array
  w.gtag = function gtag() { layer.push(arguments); }; // eslint-disable-line prefer-rest-params
  w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.gtag('js', new Date());
  w.gtag('config', GA_ID);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(tag);
}

/** Taking the consent back: Google's cookies go, and a fresh page starts without its script. */
function stop(): void {
  for (const name of document.cookie.split('; ').map((c) => c.split('=')[0]).filter((n) => n.startsWith('_ga'))) {
    for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) {
      document.cookie = `${name}=; max-age=0; path=/${domain}`;
    }
  }
  location.reload();
}

/** Counts something the visitor did; does nothing unless they agreed. */
export function track(event: string, params: Record<string, string> = {}): void {
  (window as GtagWindow).gtag?.('event', event, params);
}

export function initAnalytics(): () => void {
  const card = document.querySelector<HTMLElement>('[data-consent]');
  if (!GA_ID || !card) return () => {};
  const choice = readChoice();
  if (choice === 'yes') load();
  else if (choice === null) card.hidden = false;

  const onClick = (e: MouseEvent) => {
    const at = e.target as Element | null;
    if (at?.closest('[data-consent-open]')) { card.hidden = false; card.querySelector('button')?.focus(); return; }
    const answer = at?.closest<HTMLElement>('[data-consent-answer]')?.dataset.consentAnswer;
    if (answer) {
      try { localStorage.setItem(CHOICE, answer); } catch { /* storage blocked: the answer holds for this page only */ }
      card.hidden = true;
      if (answer === 'yes') load();
      else if ((window as GtagWindow).gtag) stop();
      return;
    }
    const event = contactEvent(at?.closest('a')?.getAttribute('href') ?? '');
    if (event) track(event);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
