// the text may be the client's own, so its HTML is escaped before the highlight is added
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** {phrase} in a string becomes a lime marker highlight (one phrase per sentence, never body copy) */
export const hl = (s: string) => escapeHtml(s).replace(/\{(.+?)\}/g, '<mark>$1</mark>');
