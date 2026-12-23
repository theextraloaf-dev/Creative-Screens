/* Small list edits that always return a new list. */
export const replaceAt = <T>(list: readonly T[], i: number, item: T): T[] => list.map((x, k) => (k === i ? item : x));
export const removeAt = <T>(list: readonly T[], i: number): T[] => list.filter((_, k) => k !== i);
export const move = <T>(list: readonly T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length || from === to) return [...list];
  const rest = removeAt(list, from);
  return [...rest.slice(0, to), list[from], ...rest.slice(to)];
};
