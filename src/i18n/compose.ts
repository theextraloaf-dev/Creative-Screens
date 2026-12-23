/* Puts the client's editable words (content/) into the dictionaries (en.json, ar.json hold the interface's own copy),
   so every component keeps reading one object. */
import type en from './en.json';
import faq from '../../content/faq.json' with { type: 'json' };
import home from '../../content/home.json' with { type: 'json' };
import settings from '../../content/settings.json' with { type: 'json' };
import type { Question } from '../../content/schema.ts';
import { serviceItems } from '../data/services.ts';
import { countTrades, generalQuestions } from './defaults.ts';

type Dictionary = typeof en;
type Locale = 'en' | 'ar';

export function compose(written: Dictionary, locale: Locale) {
  const items = serviceItems(locale);
  const d = countTrades(written, items.length, locale);
  const questions = faq as Question[];
  const tailored: Record<string, unknown> = { ...d.quote.tailored };
  for (const s of items) tailored[s.slug] ??= generalQuestions[locale];
  return {
    ...d,
    services: { ...d.services, items },
    sub: { ...d.sub, faq: questions.map((f) => ({ q: f.question[locale], a: f.answer[locale] })), faqIsSample: questions.some((f) => f.sample) },
    footer: { ...d.footer, hoursValue: settings.hours[locale] },
    quote: { ...d.quote, tailored },
    home: {
      ...d.home, topBar: home.topBar[locale],
      hero: { ...d.home.hero, before: home.headlineStart[locale], after: home.headlineEnd[locale], sub: home.intro[locale] },
    },
  };
}
