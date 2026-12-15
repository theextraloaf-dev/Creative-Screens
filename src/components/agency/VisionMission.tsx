import { messages, type Locale } from '@/i18n';

/* Vision, mission and the seven values (our existing About copy, which matches the company profile).
   The values are an index read by scrolling (src/scripts/agency/index.js, values()): the one in the middle of the
   screen lights up and the rest dim back; a sticky side panel counts through them (03 / 07) with a lime bar. Each row
   draws its rule and lifts its name as it arrives. Without motion every row is simply shown in full. */
const pad = (n: number) => String(n).padStart(2, '0');

/* A statement split into words for the scroll fill (index.js, vision()); its last few words, the promise, are the key
   phrase a lime marker sweeps under once the fill reaches it. Spaces stay real text, so it reads as one sentence. */
function Words({ text, keep = 4 }: { text: string; keep?: number }) {
  const words = text.split(/\s+/);
  const cut = Math.max(0, words.length - keep);
  const w = (s: string, i: number) => <span key={i} className="ag-vm__w">{s}</span>;
  return (
    <>
      {words.slice(0, cut).map((s, i) => <span key={i}>{w(s, i)} </span>)}
      <mark className="ag-vm__key">{words.slice(cut).map((s, i) => <span key={i}>{w(s, cut + i)}{i < words.length - cut - 1 ? ' ' : ''}</span>)}</mark>
    </>
  );
}

export function VisionMission({ locale, id = 'ag-vm' }: { locale: Locale; id?: string }) {
  const m = messages(locale); const A = m.pages.about;
  return (
    <section className="ag-vm ag-panel" aria-labelledby={`${id}-t`}>
      <p className="ag-label" id={`${id}-t`}>{m.home.vm.label}</p>
      {/* vision and mission, one statement at a time: on wide screens the stage pins while the page scrolls, each
          statement fills in word by word, a lime marker sweeps under its promise, then the next one takes over and the
          counter rolls 01 → 02 (src/scripts/agency/index.js, vision()). Phones: the two stack, each filling as it
          passes. Without motion: both shown in full. */}
      <div className="ag-vm__scene" data-vm>
        <div className="ag-vm__stage">
          <div className="ag-vm__rail" aria-hidden="true">
            <span className="ag-vm__count ltr">
              <span className="ag-vm__roll"><span data-vm-strip><b>01</b><b>02</b></span></span>
              <span className="ag-vm__of">/ 02</span>
            </span>
            <span className="ag-vm__bar"><i data-vm-bar /></span>
          </div>
          <div className="ag-vm__slides">
            {[A.vision, A.mission].map((b, i) => (
              <div key={b.h} className="ag-vm__slide" data-vm-slide>
                <h3 className="ag-vm__h"><span className="ag-vm__n ltr" aria-hidden="true">{pad(i + 1)}</span>{b.h}</h3>
                <p className="ag-vm__say"><Words text={b.body} /></p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ag-values" data-values>
        <div className="ag-values__side">
          <h3 className="ag-label">{A.valuesTitle}</h3>
          <p className="ag-values__count ltr" aria-hidden="true">
            <span className="ag-values__roll"><span data-values-strip>{A.values.map((_, i) => <b key={i}>{pad(i + 1)}</b>)}</span></span>
            <span className="ag-values__of">/ {pad(A.values.length)}</span>
          </p>
          <span className="ag-values__bar" aria-hidden="true"><i data-values-bar /></span>
        </div>
        <ol className="ag-values__list">
          {A.values.map((v, i) => (
            <li key={v.h} className="ag-value" data-value>
              <span className="ag-value__n ltr" aria-hidden="true">{pad(i + 1)}</span>
              <h4 className="ag-value__name"><span>{v.h}</span></h4>
              <p className="ag-value__body">{v.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
