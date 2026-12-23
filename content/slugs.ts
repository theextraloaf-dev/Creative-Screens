/* Page addresses. A slug is made once, from the English name, and never changes after that, so links keep working. */
import type { Content, ListItem, ListKind, Range, Service } from './schema.ts';

const MAX = 60;

export function slugify(name: string): string {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, MAX).replace(/^-+|-+$/g, '');
}

/** `base`, or `base-2`, `base-3`… when it is taken. */
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** Gives each item that has an English name but no slug its own; the rest are returned as they are. */
function fill<T extends { slug: string; name: { en: string } }>(items: readonly T[], fallback: string, reserved: Iterable<string> = []): T[] {
  const taken = new Set([...reserved, ...items.map((i) => i.slug).filter(Boolean)]);
  return items.map((item) => {
    if (item.slug || !item.name.en.trim()) return item;
    const slug = uniqueSlug(slugify(item.name.en) || fallback, taken);
    taken.add(slug);
    return { ...item, slug };
  });
}

/** Type slugs are unique across the whole service (they key its photos), the others within their own list. */
export function fillServiceSlugs(service: Service): Service {
  const typeSlugs = new Set(service.ranges.flatMap((r) => r.types.map((t) => t.slug)).filter(Boolean));
  const ranges = fill(service.ranges, 'range').map((r): Range => {
    const types = fill(r.types, 'type', typeSlugs);
    types.forEach((t) => t.slug && typeSlugs.add(t.slug));
    return { ...r, types, products: fill(r.products, 'product') };
  });
  return { ...service, ranges };
}

const titleOf = (kind: ListKind, item: ListItem): string => {
  if (kind === 'work') return (item as Content['work'][number]).title.en;
  if (kind === 'faq') return 'question';
  return (item as Service).name.en;
};

export const newSlug = (kind: ListKind, item: ListItem, taken: ReadonlySet<string>): string =>
  uniqueSlug(slugify(titleOf(kind, item)) || kind, new Set([...taken, 'new']));   // the admin's own address for adding
