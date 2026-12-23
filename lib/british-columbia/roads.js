// lib/british-columbia/roads.js — BC Layer 4: roads + streetlights
// on the true-size world (Merlin, Dec 23 2026: "Next layer").
//
// Real centrelines from Statistics Canada National Road Network
// (Open Government Licence - Canada), generated into roads-data.js
// by gen_bc_roads.py: every numbered provincial highway segment
// (69 route numbers, 13,628 km of centreline — dual carriageways
// count twice, so centreline km exceed route km; Hwy 97 official
// route length 2,081 km vs 2,144 km of NRN centreline), the 83
// researched named streets in 12 cities matched 83/83 to NRN
// geometry, plus Fraser Lake's full named village grid (+58).
// BC Digital Road Atlas was NOT copied: its catalogue licence is
// access-only/Crown Copyright in secondary sources, not clearly
// open — NRN is the lawful geometry. NRN is relative-position
// mapping data, not survey/engineering; chains simplified
// (highways 320 m, streets 10 m tolerance), widths representative
// by class (freeway 22 m, expressway 11 m, arterial 10 m,
// collector 9 m, local 8 m), not surveyed cross-sections.
//
// Streetlights are MODELLED placement, not a fixture inventory:
// spacing/heights from BC municipal practice (Mission MMCD table:
// local 7.6 m pole/37 m one-side, collector 9.1 m/55 m staggered,
// arterial 9.1 m/37-40 m staggered; BC Hydro Fernie: 9 m preferred,
// 45-50 m pole spacing, LED). Highways lit only near municipalities
// (decision areas), never continuous rural province — rural BC
// highways are mostly unlit, and the build says so.

import { BC_ROAD_NETWORK } from './roads-data.js';

const freeze = (o) => Object.freeze(o);

export const BC_ROAD_SUMMARY = freeze({ ...BC_ROAD_NETWORK.summary });
export const BC_HIGHWAYS = BC_ROAD_NETWORK.highways;
export const BC_ROAD_STREETS = BC_ROAD_NETWORK.streets;

// Modelled streetlight spec by road class (evidence ledger).
export const BC_STREETLIGHT_SPEC = freeze({
  local: freeze({ heightM: 7.6, spacingM: 37, staggered: false }),
  collector: freeze({ heightM: 9.1, spacingM: 55, staggered: true }),
  arterial: freeze({ heightM: 9.1, spacingM: 40, staggered: true }),
  expressway: freeze({ heightM: 11, spacingM: 60, staggered: true }),
  freeway: freeze({ heightM: 11, spacingM: 60, staggered: true }),
});
export const HIGHWAY_LIGHT_NEAR_TOWN_M = 1500;

const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
function segDistM(lat, lon, a, b) {
  const kx = mPerDegLon(lat);
  const ax = (a[1] - lon) * kx; const ay = (a[0] - lat) * M_PER_DEG_LAT;
  const bx = (b[1] - lon) * kx; const by = (b[0] - lat) * M_PER_DEG_LAT;
  const dx = bx - ax; const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return Math.hypot(ax + dx * t, ay + dy * t);
}

// Coarse grid index over every centreline segment for HUD lookup.
const CELL = 0.05;
let grid = null;
function buildGrid() {
  grid = new Map();
  const add = (entry) => {
    for (const path of entry.paths) {
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i]; const b = path[i + 1];
        const key = `${Math.floor(((a[0] + b[0]) / 2) / CELL)},${Math.floor(((a[1] + b[1]) / 2) / CELL)}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push({ entry, a, b });
      }
    }
  };
  for (const h of BC_HIGHWAYS) add({ ...h, label: `Hwy ${h.route}` });
  for (const s of BC_ROAD_STREETS) add({ ...s, label: `${s.name}, ${s.city}` });
}

/** Nearest named road centreline to a point, or null beyond ~25 km. */
export function bcNearestRoad(lat, lon) {
  if (!grid) buildGrid();
  const ci = Math.floor(lat / CELL); const cj = Math.floor(lon / CELL);
  let best = null;
  for (let ring = 0; ring <= 4; ring++) {
    for (let i = ci - ring; i <= ci + ring; i++) {
      for (let j = cj - ring; j <= cj + ring; j++) {
        if (ring > 0 && Math.abs(i - ci) !== ring && Math.abs(j - cj) !== ring) continue;
        for (const seg of grid.get(`${i},${j}`) || []) {
          const d = segDistM(lat, lon, seg.a, seg.b);
          if (!best || d < best.distM) {
            best = {
              name: seg.entry.label, cls: seg.entry.cls, distM: Math.round(d),
              route: seg.entry.route || null, city: seg.entry.city || null,
            };
          }
        }
      }
    }
    if (best && best.distM < ring * CELL * M_PER_DEG_LAT * 0.8) break;
  }
  return best && best.distM <= 25000 ? best : null;
}

/** Route label anchors: midpoint of each route's longest chain. */
export function bcRouteAnchors() {
  const byRoute = new Map();
  for (const h of BC_HIGHWAYS) {
    for (const path of h.paths) {
      let km = 0;
      for (let i = 0; i < path.length - 1; i++) {
        km += Math.hypot((path[i + 1][0] - path[i][0]) * M_PER_DEG_LAT,
          (path[i + 1][1] - path[i][1]) * mPerDegLon(path[i][0])) / 1000;
      }
      const cur = byRoute.get(h.route);
      if (!cur || km > cur.km) {
        const mid = path[Math.floor(path.length / 2)];
        byRoute.set(h.route, { route: h.route, name: h.name, lat: mid[0], lon: mid[1], km });
      }
    }
  }
  const core = { 1: 95, 97: 95, 16: 92, 5: 90, 99: 90, 3: 88, 19: 88, 7: 80, 37: 82, 95: 78, 93: 78, 20: 76, 101: 76 };
  return [...byRoute.values()].map((a) => ({
    ...a, priority: core[a.route] || 64,
  }));
}

/** Street label anchor: midpoint of the street's longest chain. */
export function bcStreetAnchor(street) {
  let best = null;
  for (const path of street.paths) {
    if (!best || path.length > best.length) best = path;
  }
  const mid = best[Math.floor(best.length / 2)];
  return { lat: mid[0], lon: mid[1] };
}

function lightsAlong(entry, nearTown) {
  const spec = BC_STREETLIGHT_SPEC[entry.cls] || BC_STREETLIGHT_SPEC.local;
  const out = [];
  let side = 1;
  for (const path of entry.paths) {
    let carry = spec.spacingM / 2;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i]; const b = path[i + 1];
      const kx = mPerDegLon(a[0]);
      const dx = (b[1] - a[1]) * kx; const dy = (b[0] - a[0]) * M_PER_DEG_LAT;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const ux = dx / len; const uy = dy / len;
      let d = carry;
      while (d < len) {
        const t = d / len;
        const lat = a[0] + (b[0] - a[0]) * t;
        const lon = a[1] + (b[1] - a[1]) * t;
        if (!nearTown || nearTown(lat, lon)) {
          const off = (entry.widthM / 2 + 1.2) * side;
          out.push({
            lat: lat + (-uy * off) / M_PER_DEG_LAT,
            lon: lon + (ux * off) / kx,
            heightM: spec.heightM, cls: entry.cls,
            headingRad: Math.atan2(uy * side, ux * side),
          });
          if (spec.staggered) side = -side;
        }
        d += spec.spacingM;
      }
      carry = d - len;
    }
  }
  return out;
}

/**
 * Modelled streetlights: every built street lit to municipal
 * spacing; highways lit only within HIGHWAY_LIGHT_NEAR_TOWN_M of a
 * register municipality. register = [{lat, lon}].
 */
export function bcStreetlights(register = []) {
  const townGrid = new Map();
  for (const p of register) {
    const key = `${Math.floor(p.lat / CELL)},${Math.floor(p.lon / CELL)}`;
    if (!townGrid.has(key)) townGrid.set(key, []);
    townGrid.get(key).push(p);
  }
  const nearTown = (lat, lon) => {
    const ci = Math.floor(lat / CELL); const cj = Math.floor(lon / CELL);
    for (let i = ci - 1; i <= ci + 1; i++) {
      for (let j = cj - 1; j <= cj + 1; j++) {
        for (const p of townGrid.get(`${i},${j}`) || []) {
          const d = Math.hypot((p.lat - lat) * M_PER_DEG_LAT,
            (p.lon - lon) * mPerDegLon(lat));
          if (d <= HIGHWAY_LIGHT_NEAR_TOWN_M) return true;
        }
      }
    }
    return false;
  };
  const lights = [];
  for (const s of BC_ROAD_STREETS) lights.push(...lightsAlong(s, null));
  for (const h of BC_HIGHWAYS) lights.push(...lightsAlong(h, nearTown));
  return lights;
}

export const BC_ROADS = freeze({
  summary: BC_ROAD_SUMMARY,
  highways: BC_HIGHWAYS,
  streets: BC_ROAD_STREETS,
  nearestRoad: bcNearestRoad,
  routeAnchors: bcRouteAnchors,
  streetAnchor: bcStreetAnchor,
  streetlights: bcStreetlights,
  lightSpec: BC_STREETLIGHT_SPEC,
});
