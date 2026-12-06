import { messages, type Locale } from '@/i18n';

/* Vision, mission and the seven values (our existing About copy, which matches the company profile). */
export function VisionMission({ locale, id = 'ag-vm' }: { locale: Locale; id?: string }) {
  const m = messages(locale); const A = m.pages.about;
  return (
    <section className="ag-vm ag-panel" aria-labelledby={`${id}-t`}>
      <p className="ag-label" id={`${id}-t`}>{m.home.vm.label}</p>
      <div className="ag-vm__cols">
        {[A.vision, A.mission].map((b, i) => (
          <div key={b.h} className="ag-vm__col" data-reveal="up" data-delay={i * 0.12}>
            <span className="ag-vm__n ltr" aria-hidden="true">0{i + 1}</span>
            <h3 className="ag-h2">{b.h}</h3>
            <p className="ag-lead">{b.body}</p>
          </div>
        ))}
      </div>
      <div className="ag-vm__values">
        <h3 className="ag-label">{A.valuesTitle}</h3>
        <ul>{A.values.map((v, i) => <li key={v.h} data-reveal="up" data-delay={(i % 4) * 0.08}><b>{v.h}</b><span>{v.body}</span></li>)}</ul>
      </div>
    </section>
  );
}
