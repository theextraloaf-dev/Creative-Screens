import { messages, type Locale } from '@/i18n';
import { formatCount } from '@/lib/home';
import { mapXY, ROAD_KM, roadD, STOPS, stopAt } from '@/lib/oman-route';
import { SectionHead } from './AgencyPage';

/* Across Oman: a dark panel with the road from our Muscat workshop to Salalah, the six towns on it, and two
   numbers (km of road, happy customers). With motion the road draws and the towns light up as it reaches them. */
export function Coverage({ locale, id = 'oman' }: { locale: Locale; id?: string }) {
  const m = messages(locale); const L = m.light;
  return (
    <section className="ag-oman ag-panel ag-panel--dark" id={id} aria-labelledby={`${id}-t`} data-route>
      <div className="ag-oman__grid">
        <div>
          <SectionHead id={`${id}-t`} label={m.home.coverageLabel} title={L.routeLines.join(' ')} lead={L.routeLead} />
          <ol className="ag-oman__towns">
            {L.cities.map((c, i) => <li key={c} data-city={i} data-at={stopAt[i].toFixed(4)}>{c}</li>)}
          </ol>
          <div className="ag-oman__numbers">
            <p><b className="ltr" data-count={ROAD_KM}>{formatCount(ROAD_KM, locale)}</b><span>{L.km}</span></p>
            <p><b className="ltr"><span data-count="10000">{formatCount(10000, locale)}</span>+</b><span>{L.customers}</span></p>
          </div>
        </div>
        <svg className="ag-oman__map" viewBox="0 0 600 620" aria-hidden="true">
          <path className="ag-oman__ghost" d={roadD} />
          <path className="ag-oman__road" d={roadD} pathLength={1} data-road />
          {STOPS.map((st, i) => {
            const [x, y] = mapXY(st);
            return (
              <g key={i} className="ag-oman__stop" data-stop={i}>
                <rect x={x - 7} y={y - 7} width="14" height="14" />
                <text x={x + 18} y={y + 6}>{L.cities[i]}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
