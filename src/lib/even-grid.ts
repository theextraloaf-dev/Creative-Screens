/* The shape of a grid of n cells with no gap at the end of its last row: how many columns, and how many of them the
   first cell takes. Of the shapes that fit, the one with the narrowest first cell wins, then the one with more columns. */
export function evenGrid(n: number, max: number): { cols: number; lead: number } {
  const widest = Math.min(Math.max(n, 1), max);
  const shapes = Array.from({ length: widest }, (_, i) => widest - i)
    .filter((cols) => cols > 1 || widest === 1)
    .map((cols) => ({ cols, lead: 1 + spareCells(n, cols) }));
  return shapes.reduce((best, s) => (s.lead < best.lead ? s : best));
}

/** How many columns a row of picture cards takes on a wide screen. Two to six cards, and eight, fill their rows. */
export const cardColumns = (n: number): number => evenGrid(n, 5).cols;

/** How many cells n items leave empty at the end of the last row of a grid that many columns wide. */
export const spareCells = (n: number, cols: number): number => (cols - (n % cols)) % cols;

/** Which fields of a two-column form run across: the wide ones, and any short one that would sit alone in its row. */
export function acrossRows(wide: boolean[]): boolean[] {
  const startsRow = wide.reduce<boolean[]>((seen, w, i) => [...seen, i === 0 || w || wide[i - 1] || !seen[i - 1]], []);
  return wide.map((w, i) => w || (startsRow[i] && (i === wide.length - 1 || wide[i + 1])));
}
