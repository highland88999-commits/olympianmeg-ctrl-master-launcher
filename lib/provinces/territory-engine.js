// lib/provinces/territory-engine.js — generic true-size territory
// engine (Yukon / Northwest Territories / Nunavut, Dec 23 2026),
// reusing the BC Layer 0-10 + Airports + REM pattern: REM register
// verbatim + cited official patches plotted on 1 unit = 1 metre
// terrain with scale-to-fit zoom, water/ice, placement validation,
// roads/streetlights, rail (honest none where there is none),
// crossings, utilities, built, nature, airports, life, texture
// wraps on every layer (mirrored every edge), REM connected final.
//
// Honest labelling law carries over: modelled vs surveyed is named
// in each territory's infoLines; simplified researched geometry is
// a mirror model, not a survey; movers are modelled at true speeds,
// never live positions. No Google runtime/telemetry/keys.

import { BC_WRAP_SURFACES } from '../british-columbia/wraps.js';

// Northern surfaces added to the shared BC wrap inventory so every
// territory layer wears a named mirrored wrap, no bare materials.
const NORTHERN_WRAPS = Object.freeze([
  { id: 'sea-ice', layer: 2, kind: 'ice', base: '#dceef7', accent: '#8fc3dd', repeat: 40, catalog: null },
  { id: 'tundra-ground', layer: 1, kind: 'terrain', base: '#7a7d52', accent: '#a8a06a', repeat: 160, catalog: null },
  { id: 'diesel-plant', layer: 7, kind: 'tanks', base: '#b87333', accent: '#5f3a1a', repeat: 2, catalog: null },
  { id: 'utilidor', layer: 7, kind: 'pipe', base: '#9aa3ab', accent: '#4a5560', repeat: 6, catalog: null },
  { id: 'sealift-beach', layer: 6, kind: 'containers', base: '#c2a878', accent: '#7a5c33', repeat: 4, catalog: null },
  { id: 'winter-road', layer: 4, kind: 'ice', base: '#e8f2f8', accent: '#9fc6dd', repeat: 30, catalog: null },
  { id: 'gravel-strip', layer: 'airports', kind: 'runway', base: '#8a7f6d', accent: '#e8e4d8', repeat: 3, catalog: null },
  { id: 'inuksuk-stone', layer: 8, kind: 'stone', base: '#8d9299', accent: '#4a4f55', repeat: 2, catalog: null },
]);

export const TERRITORY_WRAP_SURFACES = Object.freeze([
  ...BC_WRAP_SURFACES, ...NORTHERN_WRAPS,
]);

export function territoryWrapSummary() {
  const byLayer = {};
  for (const s of TERRITORY_WRAP_SURFACES) {
    byLayer[s.layer] = (byLayer[s.layer] || 0) + 1;
  }
  return Object.freeze({
    surfaces: TERRITORY_WRAP_SURFACES.length,
    catalog: TERRITORY_WRAP_SURFACES.filter((s) => s.catalog).length,
    procedural: TERRITORY_WRAP_SURFACES.filter((s) => !s.catalog).length,
    dashSymbols: TERRITORY_WRAP_SURFACES.filter((s) => s.kind === 'dash').length,
    byLayer: Object.freeze(byLayer),
  });
}

function inPolygon(lat, lon, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if (((yi > lat) !== (yj > lat))
      && (lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

const distM = (aLat, aLon, bLat, bLon) => {
  const kx = Math.cos(((aLat + bLat) / 2) * Math.PI / 180);
  return Math.hypot((aLat - bLat) * 111190, (aLon - bLon) * 111320 * kx);
};

function segDistM(lat, lon, a, b) {
  const kx = Math.cos(lat * Math.PI / 180);
  const px = lon * kx; const py = lat;
  const ax = a[1] * kx; const ay = a[0];
  const dx = b[1] * kx - ax; const dy = b[0] - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t)) * 111190;
}

function pathKm(points) {
  let km = 0;
  for (let i = 1; i < points.length; i++) {
    km += distM(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]) / 1000;
  }
  return km;
}

export function makeTerritory(cfg) {
  const register = cfg.register.map((e) => Object.freeze({ ...e }));
  const places = register.map((e) => Object.freeze({
    name: e.name, lat: e.lat, lon: e.lon, elevM: e.elevM || 30,
    tier: e.pop > 20000 ? 5 : e.pop > 5000 ? 4 : e.pop > 1500 ? 3
      : e.pop > 400 ? 2 : 1,
  }));
  const placeByName = (name) => places.find((p) => p.name === name) || places[0];

  const isProvinceLand = (lat, lon) =>
    cfg.landPolygons.some((poly) => inPolygon(lat, lon, poly));
  const lakes = (cfg.water && cfg.water.lakes) || [];
  const inLake = (lat, lon) => lakes.find((l) => {
    const dLat = (lat - l.lat) / l.rLat;
    const dLon = (lon - l.lon) / l.rLon;
    return dLat * dLat + dLon * dLon < 1;
  }) || null;
  const isWaterLatLon = (lat, lon) => {
    if (inLake(lat, lon)) return true;
    if (isProvinceLand(lat, lon)) return false;
    return (cfg.seaPolygons || []).some((poly) => inPolygon(lat, lon, poly));
  };

  // Terrain: base relief by latitude + gaussian ridges along real
  // range lines + named summits at true elevation, flattened toward
  // each community's real elevation so towns sit on their ground.
  // Interpolated relief between researched anchors, not a DEM.
  const elevationLatLon = (lat, lon) => {
    if (isWaterLatLon(lat, lon) && !inLake(lat, lon)) return -18;
    const b = cfg.baseElev;
    const t = Math.max(0, Math.min(1,
      (lat - b.latSouth) / Math.max(1, b.latNorth - b.latSouth)));
    let h = b.elevSouth + (b.elevNorth - b.elevSouth) * t;
    const kx = Math.cos(lat * Math.PI / 180);
    for (const r of cfg.ridges || []) {
      let d = Infinity;
      for (let i = 0; i < r.points.length - 1; i++) {
        d = Math.min(d, segDistM(lat, lon, r.points[i], r.points[i + 1]) / 111190);
      }
      const sigma = (r.widthDeg || 0.8) * 0.34;
      h = Math.max(h, r.heightM * Math.exp(-(d * d) / (2 * sigma * sigma)));
    }
    for (const p of cfg.peaks || []) {
      const d = Math.hypot(lat - p.lat, (lon - p.lon) * kx);
      h = Math.max(h, p.elevM * Math.exp(-(d * d) / (2 * 0.14 * 0.14)));
    }
    const lake = inLake(lat, lon);
    if (lake) h = Math.min(h, lake.elevM - 6);
    for (const p of places) {
      const d = distM(lat, lon, p.lat, p.lon);
      if (d < 9000) {
        const w = Math.max(0, 1 - d / 9000);
        h = h * (1 - w * w) + p.elevM * w * w;
      }
    }
    return Math.max(isProvinceLand(lat, lon) ? 1.5 : -18, h);
  };

  const forestZoneAt = (lat, lon, elevM) => {
    if (elevM > 2100) return 'alpine';
    if (elevM > 1350 && cfg.zones.some((z) => z.id === 'subalpine')) return 'subalpine';
    for (const band of cfg.zoneBands || []) {
      if (lat <= band.maxLat) return band.id;
    }
    return cfg.zones[cfg.zones.length - 1].id;
  };

  let water = null;
  if (cfg.water) {
    const W = cfg.water;
    water = Object.freeze({
      seaPolygons: cfg.seaPolygons || [],
      seaAnchors: W.seaAnchors || [],
      lakes: W.lakes || [],
      rivers: (W.rivers || []).map((r) => ({
        ...r, points: r.points.map(([lat, lon]) => ({ lat, lon })),
      })),
      waterfalls: W.waterfalls || [],
      summary: W.summary,
      waterAt: (lat, lon) => {
        const lake = inLake(lat, lon);
        if (lake) return { name: lake.name, surfaceElevM: lake.elevM };
        for (const r of W.rivers || []) {
          for (let i = 0; i < r.points.length - 1; i++) {
            if (segDistM(lat, lon, r.points[i], r.points[i + 1]) < (r.widthM || 400)) {
              return { name: r.name, surfaceElevM: null };
            }
          }
        }
        if (!isProvinceLand(lat, lon)
          && (cfg.seaPolygons || []).some((p) => inPolygon(lat, lon, p))) {
          let best = null; let bestD = Infinity;
          for (const s of W.seaAnchors || []) {
            const d = distM(lat, lon, s.lat, s.lon);
            if (d < bestD) { bestD = d; best = s; }
          }
          return { name: best ? best.name : 'Arctic Ocean', surfaceElevM: 0 };
        }
        return null;
      },
    });
  }

  let roads = null;
  if (cfg.roads) {
    const R = cfg.roads;
    const highways = R.highways || [];
    const streets = R.streets || [];
    roads = Object.freeze({
      highways, streets, summary: R.summary,
      routeAnchors: () => highways.flatMap((h) => {
        const pts = h.paths[0];
        const picks = [0.18, 0.5, 0.82].map((f) =>
          pts[Math.min(pts.length - 1, Math.floor(f * pts.length))]);
        return picks.map(([lat, lon]) => ({
          lat, lon, route: h.route, name: h.name, priority: 78,
        }));
      }),
      streetAnchor: (st) => {
        const pts = st.paths[0];
        const [lat, lon] = pts[Math.floor(pts.length / 2)];
        return { lat, lon };
      },
      // Modelled streetlights: northern practice is lit streets in
      // communities, unlit highways between them (named in INFO).
      streetlights: () => {
        const lights = [];
        for (const st of streets) {
          for (const path of st.paths) {
            for (let i = 0; i < path.length - 1; i++) {
              const a = path[i]; const b = path[i + 1];
              const segM = distM(a[0], a[1], b[0], b[1]);
              const n = Math.max(1, Math.floor(segM / 45));
              const headingRad = Math.atan2(
                (b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]);
              for (let k = 0; k < n; k++) {
                const t = k / n;
                lights.push({
                  lat: a[0] + (b[0] - a[0]) * t,
                  lon: a[1] + (b[1] - a[1]) * t,
                  heightM: 7.6, headingRad,
                });
              }
            }
          }
        }
        return lights;
      },
      nearestRoad: (lat, lon) => {
        let best = null; let bestD = Infinity;
        const scan = (entry, name) => {
          for (const path of entry.paths) {
            for (let i = 0; i < path.length - 1; i++) {
              const d = segDistM(lat, lon, path[i], path[i + 1]);
              if (d < bestD) { bestD = d; best = { name, distM: Math.round(d) }; }
            }
          }
        };
        for (const h of highways) scan(h, `Hwy ${h.route} ${h.name}`);
        for (const st of streets) scan(st, `${st.name}, ${st.city}`);
        return bestD < 60000 ? best : null;
      },
    });
  }

  let rail = null;
  if (cfg.rail) {
    const RL = cfg.rail;
    rail = Object.freeze({
      lines: RL.lines || [],
      stations: RL.stations || [],
      summary: RL.summary,
      anchors: () => (RL.lines || []).map((l) => {
        const pts = l.paths[0];
        const [lat, lon] = pts[Math.floor(pts.length / 2)];
        return {
          lat, lon, label: l.label || l.operator,
          km: Math.round(pathKm(pts)), priority: 74,
        };
      }),
      stationPriority: (st) => (st.type === 'Passenger Station' ? 86 : 72),
      trainRuns: () => (RL.services || []).map((s) => ({
        service: s, path: s.path,
      })),
      nearestStation: (lat, lon) => {
        let best = null; let bestD = Infinity;
        for (const st of RL.stations || []) {
          const d = distM(lat, lon, st.lat, st.lon);
          if (d < bestD) { bestD = d; best = { name: st.name, distM: Math.round(d) }; }
        }
        return bestD < 80000 ? best : null;
      },
    });
  }

  return Object.freeze({
    name: cfg.name,
    layerTitle: cfg.layerTitle,
    layerHeading: cfg.layerHeading,
    slug: cfg.slug,
    accent: cfg.accent,
    bounds: cfg.bounds,
    spawnPlace: cfg.spawnPlace,
    places, placeByName,
    forestZones: cfg.zones,
    forestZoneAt,
    elevationLatLon,
    isProvinceLand,
    isWaterLatLon,
    portals: Object.freeze([
      { label: 'Omega Tower Elevator', short: 'ELEVATOR', route: '/skyscraper', kind: 'elevator' },
      { label: 'British Columbia True Size', short: 'BC', route: '/british-columbia', kind: 'city' },
      ...(cfg.portals || []),
    ]),
    water, roads, rail,
    extraLayers: cfg.extraLayers || [],
    register,
    placementSummary: cfg.placementSummary || null,
    registerMeta: cfg.registerMeta,
    wraps: TERRITORY_WRAP_SURFACES,
    wrapSummary: territoryWrapSummary(),
    infoLines: cfg.infoLines || [],
    introDescent: true,
    fitAltM: cfg.fitAltM,
  });
}
