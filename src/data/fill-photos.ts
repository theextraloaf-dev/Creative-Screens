/* The wide picture for the panel that closes a grid's last row (GridFill), one per service. All are free Pexels photos,
   shown as "For illustration" (docs/stock-photo-shortlist.md). A service without one shows its own cover. */
import { serviceCover } from './service-media.ts';

const OWN = new Set(['gifts-apparel', 'graphics', 'print-stationery', 'signage', 'flags-banners', 'exhibitions-events', 'event-setup', 'led-screens', 'acrylic-awards']);

/** on pages about every service */
export const FILL_ANY = '/fill/print-stationery.webp';
/** services that share another's */
const SHARED: Record<string, string> = { 'custom-gifts': 'gifts-apparel' };
export const fillPhoto = (service: string): string => (SHARED[service] ? `/fill/${SHARED[service]}.webp` : OWN.has(service) ? `/fill/${service}.webp` : serviceCover[service]?.src ?? FILL_ANY);
