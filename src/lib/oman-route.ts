/* "Across Oman": the road from the Muscat workshop out to Salalah through the six towns we fit in, with the
   kilometres along it (haversine between the waypoints) and the map's drawing coordinates. Moved out of the
   retired LightPreview.tsx for the homepage's coverage section (src/components/agency/Coverage.tsx). */
type LonLat = [number, number];

export const STOPS: LonLat[] = [[58.383, 23.588], [56.75, 24.3], [57.53, 22.93], [59.45, 22.52], [57.7, 19.66], [54.09, 17.02]];
const ROAD: LonLat[] = [[58.383, 23.588], [58.2, 23.54], [57.9, 23.56], [57.45, 23.72], [57.0, 23.98], [56.75, 24.3],
  [57.2, 23.45], [57.53, 22.93], [58.1, 22.7], [58.53, 22.69], [59.1, 22.62], [59.45, 22.52], [59.4, 22.35], [59.1, 21.95],
  [58.6, 21.5], [58.0, 21.0], [57.65, 20.3], [57.7, 19.66], [56.6, 19.1], [55.3, 18.3], [54.4, 17.6], [54.09, 17.02]];

const km = (a: LonLat, b: LonLat) => {
  const r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLon = (b[0] - a[0]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const along = ROAD.slice(1).reduce((acc, p, i) => [...acc, acc[i] + km(ROAD[i], p)], [0]);

export const ROAD_KM = Math.round(along[along.length - 1]);
/** where each stop sits along the road, 0..1 */
export const stopAt = STOPS.map((st) => along[ROAD.findIndex((p) => p[0] === st[0] && p[1] === st[1])] / along[along.length - 1]);
export const mapXY = ([lon, lat]: LonLat) => [40 + ((lon - 53.8) / 6.0) * 520 * 0.93, 30 + ((24.6 - lat) / 7.8) * 560] as const;
export const roadD = `M${ROAD.map((p) => mapXY(p).map((v) => v.toFixed(1)).join(',')).join(' L')}`;
