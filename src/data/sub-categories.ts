/* The ranges of each service, by slug, in the order of the service's `makes`. From content/services.json. */
import { allServices } from './services.ts';

export const subCategories: Record<string, string[]> =
  Object.fromEntries(allServices.map((s) => [s.slug, s.ranges.map((r) => r.slug)]));
