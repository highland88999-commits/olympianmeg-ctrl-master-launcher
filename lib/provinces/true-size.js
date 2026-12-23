// lib/provinces/true-size.js — Layer 1: landmass + terrain at
// TRUE SIZE (Merlin, Dec 22 2026: "Stop current approach restart
// layer by layer start landmass terrain true size").
//
// 1 scene unit = 1 metre. No compression. Coordinates are metres
// east/north of a province origin (its spawn city) on a local
// tangent plane derived from WGS84 degree lengths:
//   1° latitude  ≈ 111,190 m
//   1° longitude ≈ 111,320 × cos(latitude) m
// (same public geodetic math behind Google Maps Web Mercator
// ground resolution 156543.03392×cos(lat)/2^z m/px; no Google
// tiles, imagery or account used — see TRUE-SCALE.md).
// Edmonton→Calgary is 281,000 of these units. Terrain streams in
// chunks around the player with a floating origin (player stays
// at render 0,0) so float precision holds at province scale.

export const METRES_PER_DEG_LAT = 111190;
export const metresPerDegLon = (lat) =>
  111320 * Math.cos((lat * Math.PI) / 180);

/** lat/lon -> metres east (x) / south (z) of origin. North = -z. */
export function latLonToMetres(lat, lon, origin) {
  return {
    x: (lon - origin.lon) * metresPerDegLon(origin.lat),
    z: -(lat - origin.lat) * METRES_PER_DEG_LAT,
  };
}
/** Metres east/south of origin -> lat/lon (exact inverse). */
export function metresToLatLon(x, z, origin) {
  return {
    lat: origin.lat - z / METRES_PER_DEG_LAT,
    lon: origin.lon + x / metresPerDegLon(origin.lat),
  };
}
/** Great-circle true distance in metres (haversine, R=6,371 km). */
export function trueDistanceM(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat); const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
/** Province true span in metres from its lat/lon bounds. */
export function trueSpanM(bounds) {
  const midLat = (bounds.latMin + bounds.latMax) / 2;
  return {
    widthM: (bounds.lonMax - bounds.lonMin) * metresPerDegLon(midLat),
    heightM: (bounds.latMax - bounds.latMin) * METRES_PER_DEG_LAT,
  };
}
export const TERRAIN = Object.freeze({
  chunkM: 16000, // terrain patch around player, metres
  segments: 128, // 125 m vertex spacing
  regenM: 2000, // rebuild after moving this far
});

// ---- Scale-to-fit zoom (Merlin, Dec 22 2026 23:59 CST) ----------
// "You can scale down to fit, think zoom... in a 3d space, we can
// do better than any other maps program in earth right now."
// The world never scales (1 unit = 1 m); the VIEW does. Camera
// altitude in true metres drives the zoom band, terrain chunk
// size/spacing, grid spacing, and which municipality labels show.
export const ZOOM = Object.freeze({
  minAltM: 8, // standing on a street
  maxAltM: 3800000, // whole province/territory + apron fits (Nunavut scale)
  groundAltM: 60, // at/below: character + joystick take over
});
export const ZOOM_BANDS = Object.freeze([
  // name, max altitude m, min labelPriority shown, grid spacing m
  Object.freeze({ name: 'Province', maxAltM: 3800000, minPriority: 65, gridM: 100000 }),
  Object.freeze({ name: 'Region', maxAltM: 450000, minPriority: 55, gridM: 50000 }),
  Object.freeze({ name: 'City', maxAltM: 90000, minPriority: 45, gridM: 10000 }),
  Object.freeze({ name: 'Neighbourhood', maxAltM: 14000, minPriority: 30, gridM: 1000 }),
  Object.freeze({ name: 'Street', maxAltM: 2200, minPriority: 0, gridM: 1000 }),
  Object.freeze({ name: 'Ground', maxAltM: 220, minPriority: 0, gridM: 1000 }),
]);
export function bandForAltM(altM) {
  const a = Math.max(ZOOM.minAltM, Math.min(ZOOM.maxAltM, altM || ZOOM.minAltM));
  // Bands listed high->low; pick the tightest band whose ceiling
  // still covers the altitude, else the widest (Province).
  let best = ZOOM_BANDS[0];
  for (const b of ZOOM_BANDS) if (a <= b.maxAltM) best = b;
  return best;
}
/** Approximate ground width the screen covers at this altitude. */
export const viewWidthM = (altM) => Math.max(12, (altM || 0) * 2.2);
/** Terrain chunk for an altitude: wider + coarser as you pull back. */
export function chunkForAltM(altM) {
  const sizeM = Math.round(Math.max(16000, Math.min(3400000, (altM || 0) * 3.4)));
  const segments = 128;
  return { sizeM, segments, spacingM: sizeM / segments };
}
/** Honest scale bar: a round true distance <= quarter screen. */
export function scaleBarForAltM(altM) {
  const quarter = viewWidthM(altM) / 4;
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000,
    20000, 50000, 100000, 200000, 500000];
  let barM = steps[0];
  for (const s of steps) if (s <= quarter) barM = s;
  return { barM, fraction: barM / viewWidthM(altM) };
}
export function formatDistanceM(m) {
  if (!Number.isFinite(m)) return '—';
  if (m < 1000) return `${Math.round(m)} m`;
  if (m < 10000) return `${(m / 1000).toFixed(1)} km`;
  return `${Math.round(m / 1000).toLocaleString('en-CA')} km`;
}
/** Straight-line ETA label (Map Node pattern; roads are Layer 4,
 *  so this is labelled an estimate, never a road route). */
export function etaLabel(distanceM, speedKmh = 90) {
  const hours = distanceM / 1000 / speedKmh;
  if (hours < 1) return `~${Math.max(1, Math.round(hours * 60))} min at ${speedKmh} km/h straight-line`;
  return `~${hours.toFixed(1)} h at ${speedKmh} km/h straight-line`;
}
