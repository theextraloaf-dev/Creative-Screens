/* What must be right before content goes live, said in words the client understands. Hidden items are not checked. */
import type { Bi, Content, Kind, Service, Work } from './schema.ts';
import { isPhone } from './phones.ts';

export interface Issue { kind: Kind; id: string; item: string; message: string; range?: number }

type Add = (message: string, range?: number) => void;
const has = (s: string) => s.trim() !== '';

function needBoth(value: Bi, label: string, add: Add, range?: number) {
  if (!has(value.en)) add(`${label} is missing in English`, range);
  if (!has(value.ar)) add(`${label} is missing in Arabic`, range);
}

function duplicates(names: string[]): string[] {
  const seen = new Set<string>(), twice = new Set<string>();
  for (const n of names.map((x) => x.trim().toLowerCase()).filter(Boolean)) (seen.has(n) ? twice : seen).add(n);
  return [...twice];
}

function checkService(s: Service, add: Add) {
  needBoth(s.name, 'Name', add);
  needBoth(s.line, 'Short line', add);
  if (s.about && (has(s.about.en) || has(s.about.ar))) needBoth(s.about, 'Longer text', add);
  if (!s.photo) add('Main photo is missing');
  if (s.ranges.length === 0) add('Add at least one range');
  for (const d of duplicates(s.ranges.map((r) => r.name.en))) add(`Two ranges are both called "${d}"`);
  s.ranges.forEach((r, i) => {
    const name = r.name.en.trim() || `Range ${i + 1}`;
    needBoth(r.name, `${name}: name`, add, i);
    needBoth(r.intro, `${name}: explanation`, add, i);
    if (r.about && (has(r.about.en) || has(r.about.ar))) needBoth(r.about, `${name}: longer text`, add, i);
    if (r.types.length + r.products.length === 0) add(`${name}: add at least one type or product`, i);
    r.types.forEach((t, k) => {
      const type = `${name}, ${t.name.en.trim() || `type ${k + 1}`}`;
      needBoth(t.name, `${type}: name`, add, i);
      needBoth(t.line, `${type}: short line`, add, i);
    });
    r.products.forEach((p, k) => {
      const product = `${name}, ${p.name.en.trim() || `product ${k + 1}`}`;
      if (!has(p.name.en)) add(`${product}: name is missing in English`, i);
      if (!p.photo) add(`${product}: photo is missing`, i);
    });
  });
}

function checkWork(w: Work, services: readonly Service[], add: Add) {
  needBoth(w.title, 'Title', add);
  needBoth(w.client, 'Client', add);
  needBoth(w.place, 'Place', add);
  needBoth(w.line, 'Short line', add);
  if (w.photos.length === 0) add('Add at least one photo');
  const s = services.find((x) => x.slug === w.service);
  if (!s) add('Choose a service');
  else if (!s.visible) add(`Its service, ${s.name.en}, is hidden. Show the service, or hide this job`);
}

export function publishIssues(c: Content): Issue[] {
  const issues: Issue[] = [];
  const adder = (kind: Kind, id: string, item: string): Add => (message, range) =>
    void issues.push({ kind, id, item, message, ...(range !== undefined && { range }) });

  for (const s of c.services.filter((x) => x.visible)) checkService(s, adder('services', s.slug, s.name.en || 'New service'));
  for (const w of c.work.filter((x) => x.visible)) checkWork(w, c.services, adder('work', w.slug, w.title.en || 'New job'));
  for (const k of c.clients.filter((x) => x.visible)) needBoth(k.name, 'Name', adder('clients', k.slug, k.name.en || 'New client'));
  for (const q of c.faq.filter((x) => x.visible)) {
    const add = adder('faq', q.slug, q.question.en || 'New question');
    needBoth(q.question, 'Question', add);
    needBoth(q.answer, 'Answer', add);
  }

  const lists: [Kind, string, number][] = [['services', 'Services', c.services.filter((x) => x.visible).length], ['work', 'Our work', c.work.filter((x) => x.visible).length],
    ['clients', 'Clients', c.clients.filter((x) => x.visible).length], ['faq', 'Questions', c.faq.filter((x) => x.visible).length]];
  for (const [kind, label, n] of lists) if (n === 0) adder(kind, '', label)('The site needs at least one to show');

  const home = adder('home', 'main', 'Home page');
  needBoth(c.home.topBar, 'Top strip', home);
  needBoth(c.home.headlineStart, 'Headline, first line', home);
  needBoth(c.home.headlineEnd, 'Headline, second line', home);
  needBoth(c.home.intro, 'Text under the headline', home);

  const settings = adder('settings', 'main', 'Contact details');
  if (!isPhone(c.settings.whatsapp)) settings('WhatsApp number does not look complete');
  if (c.settings.phones.length === 0) settings('Add at least one phone number');
  c.settings.phones.forEach((p) => { if (!isPhone(p)) settings(`Phone number "${p}" does not look complete`); });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.settings.email)) settings('Email address does not look right');
  if (!has(c.settings.address.en)) settings('Address is missing in English');
  needBoth(c.settings.hours, 'Opening hours', settings);
  return issues;
}

/** What leaves the admin: only what is shown. */
export const visibleOnly = (c: Content): Content => ({
  ...c, services: c.services.filter((x) => x.visible), work: c.work.filter((x) => x.visible),
  clients: c.clients.filter((x) => x.visible), faq: c.faq.filter((x) => x.visible),
});

/** Every uploaded photo the content uses, e.g. "3f…c1.webp". */
export function mediaFiles(c: Content): string[] {
  const found = JSON.stringify(c).matchAll(/"\/media\/([^"/]+)"/g);
  return [...new Set([...found].map((m) => m[1]))].sort();
}
