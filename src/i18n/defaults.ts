/* What the site says by itself when the client adds or removes a service. */

/** The quote form's questions for a service that has none of its own in the dictionaries (quote.tailored). */
export const generalQuestions = {
  en: {
    hint: 'A rough idea is enough. We will ask about the rest.', detailsPh: 'What is it for, and what should it look like?', where: 'site',
    fields: [{ key: 'quantity', kind: 'text', label: 'Quantity' }, { key: 'size', kind: 'size', label: 'Size (if you know it)' }],
  },
  ar: {
    hint: 'تكفي فكرة تقريبية، وسنسألك عن الباقي.', detailsPh: 'ما الغرض منه، وكيف تريد أن يبدو؟', where: 'site',
    fields: [{ key: 'quantity', kind: 'text', label: 'الكمية' }, { key: 'size', kind: 'size', label: 'المقاس (إن كنت تعرفه)' }],
  },
} as const;

const EN = ['', 'One trade', 'Two trades', 'Three trades', 'Four trades', 'Five trades', 'Six trades', 'Seven trades', 'Eight trades', 'Nine trades',
  'Ten trades', 'Eleven trades', 'Twelve trades', 'Thirteen trades', 'Fourteen trades', 'Fifteen trades'];
const AR = ['', 'حِرفة واحدة', 'حِرفتان', 'ثلاث حِرَف', 'أربع حِرَف', 'خمس حِرَف', 'ست حِرَف', 'سبع حِرَف', 'ثماني حِرَف', 'تسع حِرَف', 'عشر حِرَف'];

/** The dictionaries say "nine trades" in several lines. This keeps every one of them true to the number of services. */
export function countTrades<T>(copy: T, count: number, locale: 'en' | 'ar'): T {
  if (count === 9) return copy;
  if (typeof copy === 'string') {
    const phrase = locale === 'ar' ? AR[count] || 'حِرَف كثيرة' : EN[count] || 'Every trade';
    return copy.replaceAll('تسع حِرَف', phrase).replaceAll('Nine trades', phrase).replaceAll('nine trades', phrase.toLowerCase()) as T;
  }
  if (Array.isArray(copy)) return copy.map((x) => countTrades(x, count, locale)) as T;
  if (copy && typeof copy === 'object') return Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, countTrades(v, count, locale)])) as T;
  return copy;
}
