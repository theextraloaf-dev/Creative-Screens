/* The lime square with an arrow that leads a dark pill button (.ag-btn__chip in src/styles/agency/base.css).
   The arrow points the reading direction: base.css mirrors it for Arabic. */
export function BtnChip() {
  return (
    <span className="ag-btn__chip" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
        <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
      </svg>
    </span>
  );
}
