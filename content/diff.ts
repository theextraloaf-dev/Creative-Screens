/* What is different between the drafts and the published version, for the "changes waiting" list. */
import { LIST_KINDS, SINGLE_KINDS, type Content, type Kind, type ListItem } from './schema.ts';

export interface Change { kind: Kind; id: string; item: string; what: 'added' | 'edited' | 'removed' | 'reordered' }

export function itemName(kind: Kind, item: ListItem): string {
  if ('title' in item) return item.title.en || 'New job';
  if ('question' in item) return item.question.en || 'New question';
  return item.name.en || (kind === 'services' ? 'New service' : 'New client');
}

/** Same content whatever order the keys were written in. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

export function changes(draft: Content, live: Content): Change[] {
  const out: Change[] = [];
  for (const kind of LIST_KINDS) {
    const now = draft[kind] as ListItem[], before = live[kind] as ListItem[];
    const old = new Map(before.map((x) => [x.slug, x])), kept = new Set(now.map((x) => x.slug));
    for (const x of now) {
      const was = old.get(x.slug);
      if (!was) out.push({ kind, id: x.slug, item: itemName(kind, x), what: 'added' });
      else if (!same(x, was)) out.push({ kind, id: x.slug, item: itemName(kind, x), what: 'edited' });
    }
    for (const x of before) if (!kept.has(x.slug)) out.push({ kind, id: x.slug, item: itemName(kind, x), what: 'removed' });
    const a = now.filter((x) => old.has(x.slug)).map((x) => x.slug), b = before.filter((x) => kept.has(x.slug)).map((x) => x.slug);
    if (!same(a, b)) out.push({ kind, id: '', item: 'The order of the list', what: 'reordered' });
  }
  for (const kind of SINGLE_KINDS) {
    if (!same(draft[kind], live[kind])) out.push({ kind, id: 'main', item: kind === 'home' ? 'Home page' : 'Contact details', what: 'edited' });
  }
  return out;
}
