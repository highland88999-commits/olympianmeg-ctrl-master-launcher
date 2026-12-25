// lib/venus-wifi/guidance.js
// Professional GPS, map and guidance helpers for Venus Wi-Fi
// (Merlin, Dec 24 2026: "GPS, maps and a visual display,
// professional grade"). Pure functions, no I/O, plain English out.

/** Coordinates the way a person reads them: 53.95015° N, 113.11161° W. */
export function formatCoordinates(lat, lng) {
  const la = Number(lat);
  const lo = Number(lng);
  if (lat == null || lng == null || !Number.isFinite(la) || !Number.isFinite(lo)) return 'place unknown';
  const ns = la >= 0 ? 'N' : 'S';
  const ew = lo >= 0 ? 'E' : 'W';
  return `${Math.abs(la).toFixed(5)}° ${ns}, ${Math.abs(lo).toFixed(5)}° ${ew}`;
}

/**
 * Plain words for how good a GPS fix is. accuracyM is the radius in
 * metres the device says the true place sits inside.
 */
export function gpsAccuracyWords(accuracyM) {
  const m = Number(accuracyM);
  if (!Number.isFinite(m) || m <= 0) return null;
  const rounded = m < 10 ? Math.round(m) : Math.round(m / 5) * 5;
  const grade =
    m <= 10 ? 'Excellent GPS' :
    m <= 30 ? 'Good GPS' :
    m <= 100 ? 'Fair GPS' : 'Weak GPS';
  return `${grade}, within about ${rounded} m`;
}

/** Walking time in plain words. Assumes a steady 5 km an hour. */
export function walkingEtaWords(distanceKm) {
  const km = Number(distanceKm);
  if (!Number.isFinite(km) || km < 0) return null;
  if (km <= 0.025) return 'You are here';
  const minutes = (km / 5) * 60;
  if (minutes < 1) return 'Less than a minute on foot';
  if (minutes < 60) return `About ${Math.round(minutes)} minutes on foot`;
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes - hours * 60);
  return rest
    ? `About ${hours} hour${hours === 1 ? '' : 's'} ${rest} minutes on foot`
    : `About ${hours} hour${hours === 1 ? '' : 's'} on foot`;
}

/**
 * Which way to turn, in plain words. relDeg is the target direction
 * relative to where the person faces: 0 straight ahead, 90 right,
 * 180 behind, 270 left.
 */
export function turnWords(relDeg) {
  const r = ((Number(relDeg) % 360) + 360) % 360;
  if (!Number.isFinite(r)) return null;
  if (r <= 20 || r >= 340) return 'Straight ahead';
  if (r < 65) return 'Slightly to your right';
  if (r < 115) return 'To your right';
  if (r < 160) return 'Behind you to the right';
  if (r <= 200) return 'Behind you';
  if (r < 245) return 'Behind you to the left';
  if (r < 295) return 'To your left';
  return 'Slightly to your left';
}

/** Arrival bands for guidance, by distance in kilometres. */
export function guidanceBand(distanceKm) {
  const km = Number(distanceKm);
  if (!Number.isFinite(km)) return 'unknown';
  if (km <= 0.025) return 'arrived';
  if (km <= 0.1) return 'very-close';
  if (km <= 0.5) return 'close';
  return 'walking';
}

// Map zoom steps, pixels per kilometre. Index 4 is the street-level
// view the page opens with; lower shows a town, higher a block.
export const MAP_ZOOMS = [60, 120, 240, 480, 900, 1800, 3600, 7200];
export const DEFAULT_ZOOM_INDEX = 4;

export function clampZoomIndex(i) {
  const n = Math.round(Number(i));
  if (!Number.isFinite(n)) return DEFAULT_ZOOM_INDEX;
  return Math.min(MAP_ZOOMS.length - 1, Math.max(0, n));
}

/** Zoom step that fits a target distanceKm away inside viewportPx. */
export function fitZoomIndex(distanceKm, viewportPx = 360) {
  const km = Math.max(0.02, Number(distanceKm) || 0);
  let best = 0;
  for (let i = 0; i < MAP_ZOOMS.length; i++) {
    if (km * MAP_ZOOMS[i] <= viewportPx * 0.42) best = i;
  }
  return best;
}

/**
 * A true scale bar for the map: a round distance whose bar lands
 * near 100 pixels at this zoom. Returns { km, px, label }.
 */
export function scaleBar(scalePxPerKm) {
  const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10];
  let chosen = steps[0];
  for (const s of steps) {
    if (s * scalePxPerKm <= 130) chosen = s;
  }
  const label = chosen < 1 ? `${Math.round(chosen * 1000)} m` : `${chosen} km`;
  return { km: chosen, px: chosen * scalePxPerKm, label };
}

/** Grid spacing in km that keeps map grid lines 60 to 170 px apart. */
export function gridStepKm(scalePxPerKm) {
  const steps = [0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10];
  for (const s of steps) {
    if (s * scalePxPerKm >= 60) return s;
  }
  return 10;
}

/** Directions link for the phone's own maps app. */
export function mapsDirectionsUrl(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${Number(lat)},${Number(lng)}`;
}
