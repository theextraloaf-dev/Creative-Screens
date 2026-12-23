/* The words and starting values for each kind of content, in the client's language, not ours. */
import type { Client, Content, Kind, ListItem, ListKind, Question, Service, Work } from '../../content/schema.ts';

const empty = () => ({ en: '', ar: '' });

interface ListInfo { title: string; intro: string; one: string; blank: (c: Content) => ListItem }
export const LISTS: Record<ListKind, ListInfo> = {
  services: {
    title: 'Services', one: 'service', intro: 'What you offer. The order here is the order on the website.',
    blank: (): Service => ({ slug: '', visible: true, name: empty(), line: empty(), gallery: [], ranges: [] }),
  },
  work: {
    title: 'Our work', one: 'job', intro: 'Finished jobs. The first five also show on the home page.',
    blank: (c): Work => ({ slug: '', visible: true, service: c.services[0]?.slug ?? '', year: new Date().getFullYear(), sample: false, look: 'photo', photos: [], title: empty(), client: empty(), place: empty(), line: empty() }),
  },
  clients: {
    title: 'Clients', one: 'client', intro: 'The moving row of logos under "Trusted by".',
    blank: (): Client => ({ slug: '', visible: true, name: empty(), logo: '' }),
  },
  faq: {
    title: 'Questions', one: 'question', intro: 'Common questions, shown on the home page and every service page.',
    blank: (): Question => ({ slug: '', visible: true, sample: false, question: empty(), answer: empty() }),
  },
};

export const KIND_TITLES: Record<Kind, string> = {
  services: LISTS.services.title, work: LISTS.work.title, clients: LISTS.clients.title, faq: LISTS.faq.title, home: 'Home page', settings: 'Contact details',
};

export const thumbOf = (item: ListItem): string | undefined => {
  if ('photos' in item) return item.photos[0];
  if ('logo' in item) return item.logo || undefined;
  return 'photo' in item ? item.photo?.src : undefined;
};

const NAMED = 2;
const list = (names: string[]) => (names.length > NAMED + 1 ? `${names.slice(0, NAMED).join(', ')} and ${names.length - NAMED} more` : names.join(', '));

/** The line under an item's name in its list: what is inside it, in the client's own words. */
export function summary(kind: ListKind, item: ListItem, c: Content): string {
  if ('ranges' in item) return list(item.ranges.map((r) => r.name.en).filter(Boolean)) || 'No ranges yet';
  if ('photos' in item) return `${c.services.find((s) => s.slug === item.service)?.name.en ?? 'No service'}, ${item.year}`;
  if ('answer' in item) return item.answer.en;
  return kind === 'clients' && 'logo' in item && !item.logo ? 'No logo, the name shows instead' : '';
}

export const linkTo = (kind: Kind, id = '', range?: number): string =>
  `#/${kind}${id && id !== 'main' ? `/${encodeURIComponent(id)}` : ''}${range !== undefined ? `/${range}` : ''}`;

/** The item's page on the public site, for "See it on the website". */
export const pageOf = (kind: Kind, id: string): string => {
  if (kind === 'services') return `/services/${id}/`;
  return kind === 'work' ? `/work/${id}/` : '/';
};
