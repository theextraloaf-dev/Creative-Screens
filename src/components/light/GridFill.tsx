/* The panel that closes a grid's last row: a wide picture of the trade and a quote button, exactly as wide as the cells
   left empty at each screen size, and gone where the row is already full (.gfill in pages.css). */
import type { CSSProperties, ReactNode } from 'react';
import type { Messages } from '@/i18n';
import { spareCells } from '@/lib/even-grid';

export type FillLabels = { title: string; line: string; tag: string };
export const fillLabels = (m: Messages): FillLabels => ({ title: m.sub.fillTitle, line: m.sub.fillLine, tag: m.sub.illustration });

const COLS = [2, 3, 4, 5];

/** count: how many cells come before it; children: the quote link */
export function GridFill({ count, photo, labels, children }: { count: number; photo: string; labels: FillLabels; children: ReactNode }) {
  const spare = COLS.map((cols) => ({ cols, n: spareCells(count, cols) }));
  const style = Object.fromEntries(spare.map((s) => [`--s${s.cols}`, Math.max(1, s.n)])) as CSSProperties;
  const full = spare.filter((s) => s.n === 0).map((s) => ` is-full-${s.cols}`).join('');
  return (
    <li className={`gfill${full}`} style={style}>
      <div className="gfill__in">
        <img src={photo} alt="" width={1400} height={940} loading="lazy" decoding="async" />
        <span className="ag-sample gfill__tag">{labels.tag}</span>
        <div className="gfill__text">
          <p className="gfill__title">{labels.title}</p>
          <p className="gfill__line">{labels.line}</p>
          {children}
        </div>
      </div>
    </li>
  );
}
