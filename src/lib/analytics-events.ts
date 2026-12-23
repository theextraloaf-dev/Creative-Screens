/* What counts as a visitor getting in touch, for Google Analytics. Kept apart from the browser code so it can be tested. */
export type ContactEvent = 'whatsapp_click' | 'phone_click' | 'email_click';

/** The event a link stands for, or null when it is an ordinary link. */
export function contactEvent(href: string): ContactEvent | null {
  if (/^https:\/\/wa\.me\//.test(href)) return 'whatsapp_click';
  if (href.startsWith('tel:')) return 'phone_click';
  if (href.startsWith('mailto:')) return 'email_click';
  return null;
}

/** A well-formed GA4 measurement ID, or '' (measurement stays off). */
export const measurementId = (value: string | undefined): string => (/^G-[A-Z0-9]{4,}$/.test(value ?? '') ? value! : '');
