// lib/provinces/true-size-factory.js — generic true-size province
// engine (Merlin, Dec 23 2026: Ontario / Quebec / New Brunswick
// layer by layer, same as completed BC). BC was built layer by
// layer with province-specific modules; this factory genericizes
// that proven shape so each new province is researched DATA
// (lib/<slug>/data.js) + generated register/roads/rail, feeding
// the same TrueSizeProvincePage / TrueSizeTerrainScene contract
// BC uses. 1 unit = 1 metre underneath, scale-to-fit zoom on top.
//
// Honest modelled-vs-surveyed law, carried from BC: land/water
// polygons, lake ellipses and river polylines are researched
// simplified geometry (not survey extraction); elevation between
// researched anchors (peaks at true height, towns flattened to
// true elevation, lake surfaces at researched levels) is
// interpolated relief, not a DEM; roads/rail are real NRN/NRWN
// centrelines (simplified chains, representative widths);
// streetlights, trains, ferries, planes, building clusters,
// transmission corridors and pipes are modelled placement at
// true speeds/spacing, labelled modelled in INFO, never live.

import {
  PROVINCE_WRAP_SURFACES, provinceWrapSummary,
} from './wraps.js';

const freeze = (o) => Object.freeze(o);
const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
const smoothstep = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function inPolygon(lat, lon, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [latI, lonI] = poly[i];
    const [latJ, lonJ] = poly[j];
    if ((latI > lat) !== (latJ > lat)
      && lon < ((lonJ - lonI) * (lat - latI)) / (latJ - latI) + lonI)
      inside = !inside;
  }
  return inside;
}

/**
 * Normalize a points list to [lat, lon] pairs. Region CFGs carry
 * two shapes: researched batches use [lat, lon] arrays, template
 * batches copied BC's { lat, lon } objects. The scene destructures
 * pairs and threw "object is not iterable" (/olancho, Dec 28 2026).
 * Restored Dec 28 after a Master World batch overwrote this export
 * (build-region-data.mjs imports it; peakSigmaDeg preserved).
 */
export function normalizeLatLonPoints(points) {
  if (!Array.isArray(points)) return [];
  const out = [];
  for (const p of points) {
    const lat = Array.isArray(p) ? p[0] : p && p.lat;
    const lon = Array.isArray(p) ? p[1] : p && p.lon;
    if (Number.isFinite(lat) && Number.isFinite(lon)) out.push([lat, lon]);
  }
  return out;
}

export function pathKm(points) {
  let km = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]; const b = points[i + 1];
    const la = Array.isArray(a) ? a[0] : a.lat; const lo = Array.isArray(a) ? a[1] : a.lon;
    const lb = Array.isArray(b) ? b[0] : b.lat; const lob = Array.isArray(b) ? b[1] : b.lon;
    km += Math.hypot((lb - la) * M_PER_DEG_LAT, (lob - lo) * mPerDegLon(la)) / 1000;
  }
  return km;
}

function distToSegDeg(lat, lon, a, b, kx) {
  const px = lon * kx; const py = lat;
  const ax = a[1] * kx; const ay = a[0];
  const dx = b[1] * kx - ax; const dy = b[0] - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

/**
 * Build the TrueSizeProvincePage data object from researched
 * province config. See lib/ontario/data.js for the schema in use.
 */
export function buildTrueSizeProvince(cfg) {
  const kx = Math.cos((cfg.lat0 * Math.PI) / 180);
  // Peak gaussian width: province-scale default; small
  // municipality units (SI/MK) pass a narrower sigma so a
  // true-height summit does not bury the spawn flattening.
  const peakSigma = cfg.peakSigmaDeg || 0.16;
  const places = cfg.places.map((p) => freeze({ ...p }));
  const placeByName = (name) => places.find((p) => p.name === name) || null;

  const isProvinceLand = (lat, lon) => {
    for (const poly of cfg.landPolygons) if (inPolygon(lat, lon, poly)) return true;
    for (const isl of cfg.islands || []) {
      const dLat = (lat - isl.lat) / isl.rLat;
      const dLon = (lon - isl.lon) / isl.rLon;
      if (dLat * dLat + dLon * dLon <= 1) return true;
    }
    return false;
  };
  const lakeAt = (lat, lon) => {
    for (const lake of cfg.lakes) {
      const dLat = lat - lake.lat; const dLon = lon - lake.lon;
      const cos = Math.cos(lake.rot || 0); const sin = Math.sin(lake.rot || 0);
      const a = (dLat * cos + dLon * sin) / lake.rLat;
      const b = (-dLat * sin + dLon * cos) / lake.rLon;
      if (a * a + b * b <= 1) return lake;
    }
    return null;
  };
  const isWaterLatLon = (lat, lon) => {
    if (lakeAt(lat, lon)) return true;
    if (isProvinceLand(lat, lon)) return false;
    return (cfg.waterPolygons || []).some((poly) => inPolygon(lat, lon, poly));
  };

  const forestZoneAt = (lat, lon, elevM) => {
    for (const rule of cfg.forestRules) {
      if (rule.maxElevM !== undefined && elevM > rule.maxElevM) continue;
      if (rule.minElevM !== undefined && elevM < rule.minElevM) continue;
      if (rule.latMin !== undefined && lat < rule.latMin) continue;
      if (rule.latMax !== undefined && lat > rule.latMax) continue;
      if (rule.lonMin !== undefined && lon < rule.lonMin) continue;
      if (rule.lonMax !== undefined && lon > rule.lonMax) continue;
      return rule.zone;
    }
    return cfg.forestZones[0].id;
  };

  const ridgeHeight = (lat, lon) => {
    let h = 0;
    for (const [points, heightM, width] of cfg.ridges || []) {
      let d = Infinity;
      for (let i = 0; i < points.length - 1; i++)
        d = Math.min(d, distToSegDeg(lat, lon, points[i], points[i + 1], kx));
      const sigma = width * 0.34;
      h = Math.max(h, heightM * Math.exp(-(d * d) / (2 * sigma * sigma)));
    }
    for (const m of cfg.peaks || []) {
      const d = Math.hypot(lat - m.lat, (lon - m.lon) * kx);
      h = Math.max(h, m.elevM * Math.exp(-(d * d) / (2 * peakSigma * peakSigma)));
    }
    return h;
  };

  const elevationLatLon = (lat, lon) => {
    const lake = lakeAt(lat, lon);
    if (lake) return lake.elevM;
    if (isWaterLatLon(lat, lon)) return -60; // bed under Layer 2 surface
    const inProv = isProvinceLand(lat, lon);
    let base = inProv ? cfg.baseElevM : (cfg.apronElevM ?? 220);
    for (const zone of cfg.baseZones || []) {
      if (lat >= zone.latMin && lat <= zone.latMax
        && lon >= zone.lonMin && lon <= zone.lonMax) base = zone.elevM;
    }
    base = Math.max(4, base);
    let elev = Math.max(base, ridgeHeight(lat, lon));
    for (const r of cfg.rivers) {
      let d = Infinity;
      for (let i = 0; i < r.points.length - 1; i++)
        d = Math.min(d, distToSegDeg(lat, lon, r.points[i], r.points[i + 1], kx));
      if (d < 0.09) elev = Math.min(elev, base * 0.55 + (elev - base * 0.55) * (d / 0.09));
    }
    elev += 26 * Math.sin(lat * 21.7 + lon * 13.1) * Math.cos(lon * 17.3 - lat * 9.2);
    elev += 11 * Math.sin(lat * 47.0) * Math.sin(lon * 39.0);
    elev = Math.max(3, elev);
    let nearest = null;
    for (const p of places) {
      const d = Math.hypot(lat - p.lat, (lon - p.lon) * kx);
      if (!nearest || d < nearest.d) nearest = { p, d };
    }
    if (nearest && nearest.d < 0.17) {
      const t = smoothstep(0.045, 0.17, nearest.d);
      elev = nearest.p.elevM + (elev - nearest.p.elevM) * t;
    }
    for (const m of cfg.peaks || []) {
      const d = Math.hypot(lat - m.lat, (lon - m.lon) * kx);
      elev = Math.max(elev, m.elevM * Math.exp(-(d * d) / (2 * peakSigma * peakSigma)));
    }
    return elev;
  };

  // ---- Layer 2 water ----
  const rivers = cfg.rivers.map((r) => freeze({
    ...r,
    points: freeze(r.points.map(([lat, lon]) => freeze({ lat, lon }))),
  }));
  const distanceToRiverM = (lat, lon, river) => {
    const k = mPerDegLon(lat);
    const px = lon * k; const py = lat * M_PER_DEG_LAT;
    let best = Infinity;
    for (let i = 0; i < river.points.length - 1; i++) {
      const a = river.points[i]; const b = river.points[i + 1];
      const ax = a.lon * k; const ay = a.lat * M_PER_DEG_LAT;
      const dx = b.lon * k - ax; const dy = b.lat * M_PER_DEG_LAT - ay;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      best = Math.min(best, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
    }
    return best;
  };
  const waterAt = (lat, lon) => {
    const lake = lakeAt(lat, lon);
    if (lake) return freeze({
      kind: lake.kind === 'reservoir' ? 'reservoir' : 'lake',
      name: lake.name, surfaceElevM: lake.elevM,
      areaKm2: lake.areaKm2 || null, note: lake.note || '',
    });
    let nearestRiver = null;
    for (const river of rivers) {
      const d = distanceToRiverM(lat, lon, river);
      if (!nearestRiver || d < nearestRiver.d) nearestRiver = { river, d };
    }
    if (nearestRiver && nearestRiver.d <= nearestRiver.river.widthM / 2) {
      return freeze({
        kind: 'river', name: nearestRiver.river.name, surfaceElevM: null,
        lengthKm: nearestRiver.river.lengthKm, outlet: nearestRiver.river.outlet,
        distanceM: Math.round(nearestRiver.d),
      });
    }
    if (isWaterLatLon(lat, lon)) {
      let nearestSea = null;
      for (const sea of cfg.seaAnchors) {
        const d = Math.hypot((lat - sea.lat) * M_PER_DEG_LAT,
          (lon - sea.lon) * mPerDegLon(lat));
        if (!nearestSea || d < nearestSea.d) nearestSea = { sea, d };
      }
      return freeze({ kind: 'sea', name: nearestSea.sea.name, surfaceElevM: 0, note: 'sea level' });
    }
    return null;
  };
  const water = freeze({
    layer: 2,
    seaPolygons: cfg.waterPolygons,
    seaAnchors: cfg.seaAnchors,
    lakes: cfg.lakes,
    rivers,
    waterfalls: cfg.waterfalls,
    waterAt,
    summary: freeze({
      seaAnchors: cfg.seaAnchors.length,
      lakes: cfg.lakes.length,
      reservoirs: cfg.lakes.filter((l) => l.kind === 'reservoir').length,
      rivers: rivers.length,
      waterfalls: cfg.waterfalls.length,
    }),
  });

  // ---- Layer 4 roads + modelled streetlights ----
  const roadNetwork = cfg.roadNetwork;
  const CELL = 0.05;
  let roadGrid = null;
  const segDistM = (lat, lon, a, b) => {
    const k = mPerDegLon(lat);
    const ax = (a[1] - lon) * k; const ay = (a[0] - lat) * M_PER_DEG_LAT;
    const bx = (b[1] - lon) * k; const by = (b[0] - lat) * M_PER_DEG_LAT;
    const dx = bx - ax; const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
    return Math.hypot(ax + dx * t, ay + dy * t);
  };
  const nearestRoad = (lat, lon) => {
    if (!roadGrid) {
      roadGrid = new Map();
      const add = (entry) => {
        for (const path of entry.paths) {
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i]; const b = path[i + 1];
            const key = `${Math.floor(((a[0] + b[0]) / 2) / CELL)},${Math.floor(((a[1] + b[1]) / 2) / CELL)}`;
            if (!roadGrid.has(key)) roadGrid.set(key, []);
            roadGrid.get(key).push({ entry, a, b });
          }
        }
      };
      for (const h of roadNetwork.highways)
        add({ ...h, label: `${cfg.highwayPrefix || 'Hwy'} ${h.route}` });
      for (const s of roadNetwork.streets) add({ ...s, label: `${s.name}, ${s.city}` });
    }
    const ci = Math.floor(lat / CELL); const cj = Math.floor(lon / CELL);
    let best = null;
    for (let ring = 0; ring <= 4; ring++) {
      for (let i = ci - ring; i <= ci + ring; i++) {
        for (let j = cj - ring; j <= cj + ring; j++) {
          if (ring > 0 && Math.abs(i - ci) !== ring && Math.abs(j - cj) !== ring) continue;
          for (const seg of roadGrid.get(`${i},${j}`) || []) {
            const d = segDistM(lat, lon, seg.a, seg.b);
            if (!best || d < best.distM) {
              best = { name: seg.entry.label, cls: seg.entry.cls, distM: Math.round(d),
                       route: seg.entry.route || null, city: seg.entry.city || null };
            }
          }
        }
      }
      if (best && best.distM < ring * CELL * M_PER_DEG_LAT * 0.8) break;
    }
    return best && best.distM <= 25000 ? best : null;
  };
  const routeAnchors = () => {
    const byRoute = new Map();
    for (const h of roadNetwork.highways) {
      for (const path of h.paths) {
        const km = pathKm(path);
        const cur = byRoute.get(h.route);
        if (!cur || km > cur.km) {
          const mid = path[Math.floor(path.length / 2)];
          byRoute.set(h.route, { route: h.route, name: h.name, lat: mid[0], lon: mid[1], km });
        }
      }
    }
    const core = cfg.coreRoutes || {};
    return [...byRoute.values()].map((a) => ({ ...a, priority: core[a.route] || 64 }));
  };
  const streetAnchor = (street) => {
    let best = null;
    for (const path of street.paths) if (!best || path.length > best.length) best = path;
    const mid = best[Math.floor(best.length / 2)];
    return { lat: mid[0], lon: mid[1] };
  };
  // Modelled streetlight spec by road class (BC municipal practice,
  // carried as the modelled standard; labelled modelled in INFO).
  const lightSpec = freeze({
    local: freeze({ heightM: 7.6, spacingM: 37, staggered: false }),
    collector: freeze({ heightM: 9.1, spacingM: 55, staggered: true }),
    arterial: freeze({ heightM: 9.1, spacingM: 40, staggered: true }),
    expressway: freeze({ heightM: 11, spacingM: 60, staggered: true }),
    freeway: freeze({ heightM: 11, spacingM: 60, staggered: true }),
  });
  const lightsAlong = (entry, nearTown) => {
    const spec = lightSpec[entry.cls] || lightSpec.local;
    const out = [];
    let side = 1;
    for (const path of entry.paths) {
      let carry = spec.spacingM / 2;
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i]; const b = path[i + 1];
        const k = mPerDegLon(a[0]);
        const dx = (b[1] - a[1]) * k; const dy = (b[0] - a[0]) * M_PER_DEG_LAT;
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
              lon: lon + (ux * off) / k,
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
  };
  const streetlights = (register = []) => {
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
            if (d <= 1500) return true;
          }
        }
      }
      return false;
    };
    const lights = [];
    for (const s of roadNetwork.streets) lights.push(...lightsAlong(s, null));
    for (const h of roadNetwork.highways) lights.push(...lightsAlong(h, nearTown));
    return lights;
  };
  const roads = freeze({
    summary: freeze({ ...roadNetwork.summary }),
    highways: roadNetwork.highways,
    streets: roadNetwork.streets,
    nearestRoad, routeAnchors, streetAnchor, streetlights, lightSpec,
  });

  // ---- Layer 5 rail + stations + modelled trains ----
  const railNetwork = cfg.railNetwork;
  const operatorLabel = (op) => (cfg.operatorLabels || {})[op] || op;
  const trainPath = (service) => {
    let best = null;
    for (const line of railNetwork.lines) {
      if (line.operator !== service.operator) continue;
      if (service.subdivisions.length
        && !service.subdivisions.includes(line.subdivision)) continue;
      if (line.cls !== 'Main' && line.cls !== 'Connecting') continue;
      for (const path of line.paths) {
        const km = pathKm(path);
        if (!best || km > best.km) best = { path, km, line };
      }
    }
    return best;
  };
  const trainRuns = () => cfg.trainServices.map((service) => {
    const found = trainPath(service);
    return found ? { service, path: found.path, km: found.km, line: found.line } : null;
  }).filter(Boolean);
  const railAnchors = () => {
    const bySub = new Map();
    for (const line of railNetwork.lines) {
      if (!line.subdivision || line.cls !== 'Main') continue;
      for (const path of line.paths) {
        const km = pathKm(path);
        const cur = bySub.get(line.subdivision);
        if (!cur || km > cur.km) {
          const mid = path[Math.floor(path.length / 2)];
          bySub.set(line.subdivision, {
            subdivision: line.subdivision, operator: line.operator,
            lat: mid[0], lon: mid[1], km,
          });
        }
      }
    }
    const core = cfg.coreSubdivisions || {};
    return [...bySub.values()].map((a) => ({
      ...a, priority: core[a.subdivision] || 62,
      label: `${operatorLabel(a.operator)} ${a.subdivision} Sub`,
    }));
  };
  const stationPriority = (station) => {
    if (station.users.some((u) => /VIA|GO Transit|exo|Amtrak/i.test(u))) return 92;
    if (station.type === 'Passenger Station') return 84;
    if (station.type === 'Mixed') return 76;
    if (station.type === 'Intermodal') return 72;
    return 48;
  };
  const nearestStation = (lat, lon) => {
    let best = null;
    for (const s of railNetwork.stations) {
      const d = Math.hypot((s.lat - lat) * M_PER_DEG_LAT,
        (s.lon - lon) * mPerDegLon(lat));
      if (!best || d < best.distM) best = { ...s, distM: Math.round(d) };
    }
    return best && best.distM <= 40000 ? best : null;
  };
  const rail = freeze({
    summary: freeze({ ...railNetwork.summary }),
    lines: railNetwork.lines,
    stations: railNetwork.stations,
    services: cfg.trainServices,
    speedsKmh: cfg.trainSpeedsKmh,
    operatorLabel,
    anchors: railAnchors,
    trainRuns,
    nearestStation,
    stationPriority,
  });

  // ---- Layers 6+ extraLayers (same shapes BC adapters emit) ----
  const crossingsLayer = () => {
    const C = cfg.crossings;
    const markers = []; const lines = []; const labels = [];
    for (const b of C.namedBridges) {
      markers.push({ lat: (b.from.lat + b.to.lat) / 2, lon: (b.from.lon + b.to.lon) / 2,
        w: 16, d: Math.max(60, pathKm([[b.from.lat, b.from.lon], [b.to.lat, b.to.lon]]) * 1000),
        h: 9, color: '#d8dee6', wrap: 'bridge-steel' });
      lines.push({ points: [[b.from.lat, b.from.lon], [b.to.lat, b.to.lon]],
        color: '#f5c542', lift: 26, wrap: 'named-bridge-line' });
      labels.push({ lat: (b.from.lat + b.to.lat) / 2, lon: (b.from.lon + b.to.lon) / 2,
        text: b.name, sub: b.kind, priority: 88, lift: 60 });
    }
    for (const t of C.namedTunnels) {
      markers.push({ lat: t.lat, lon: t.lon, w: 24, d: 24, h: 11, color: '#5b4a68', wrap: 'tunnel-portal' });
      labels.push({ lat: t.lat, lon: t.lon, text: t.name,
        sub: `${t.kind} tunnel${t.lengthKm ? ` · ${t.lengthKm} km` : ''}`, priority: 84, lift: 50 });
    }
    for (const t of C.ferryTerminals) {
      markers.push({ lat: t.lat, lon: t.lon, w: 180, d: 90, h: 16, color: '#1d7fb8', wrap: 'ferry-terminal' });
      labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: t.routes || t.kind, priority: 80, lift: 60 });
    }
    for (const p of C.namedPorts) {
      markers.push({ lat: p.lat, lon: p.lon, w: 120, d: 80, h: 16, color: '#8a6d3b', wrap: 'port-containers' });
      labels.push({ lat: p.lat, lon: p.lon, text: p.name, sub: p.note || 'port', priority: 86, lift: 70 });
    }
    const movers = C.ferryRoutes.map((r) => {
      const pts = normalizeLatLonPoints(r.points);
      const km = pathKm(pts);
      return { points: pts, speedKmh: Math.max(8, km / Math.max(0.2, (r.crossingMin || 60) / 60)),
        w: 30, d: 140, h: 20, lift: 12, color: '#eaf6ff', wrap: 'ferry-hull',
        label: r.name, sub: `${r.operator} · modelled sailing, not live`, maxAlt: 500000 };
    });
    for (const r of C.ferryRoutes)
      lines.push({ points: normalizeLatLonPoints(r.points), color: '#39c2d7', lift: 4, opacity: 0.55, wrap: 'ferry-route' });
    return { id: 'crossings', color: '#39c2d7', markers, lines, labels, movers };
  };

  const utilitiesLayer = () => {
    const U = cfg.utilities;
    const markers = []; const lines = []; const labels = [];
    for (const g of U.generating) {
      markers.push({ lat: g.lat, lon: g.lon, w: 240, d: 150, h: 44, color: '#f5c542', wrap: 'generating-dam' });
      labels.push({ lat: g.lat, lon: g.lon, text: g.name,
        sub: `${g.mw.toLocaleString()} MW · ${g.operator}`, priority: g.priority || 82, lift: 90 });
    }
    for (const d of U.storageDams || [])
      markers.push({ lat: d.lat, lon: d.lon, w: 260, d: 60, h: 36, color: '#b8c4c9', wrap: 'storage-dam' });
    for (const s of U.substations) {
      markers.push({ lat: s.lat, lon: s.lon, w: 120, d: 90, h: 18, color: '#e86a92', wrap: 'substation' });
      labels.push({ lat: s.lat, lon: s.lon, text: `${s.name} Substation`,
        sub: `${s.voltagesKv.join('/')} kV`, priority: s.priority || 70, lift: 60 });
    }
    for (const w of U.waterFacilities) {
      markers.push({ lat: w.lat, lon: w.lon, w: 150, d: 110, h: 20, color: '#2e9db8', wrap: 'water-facility' });
      labels.push({ lat: w.lat, lon: w.lon, text: w.name, sub: w.kind, priority: w.priority || 66, lift: 60 });
    }
    for (const u of U.underground) {
      markers.push({ lat: u.lat, lon: u.lon, w: 90, d: 90, h: 14, lift: -70, color: '#7a5c3e', wrap: 'underground-rock' });
      labels.push({ lat: u.lat, lon: u.lon, text: u.name, sub: u.note || 'underground', priority: u.priority || 64, lift: 40 });
    }
    for (const c of U.corridors)
      lines.push({ points: normalizeLatLonPoints(c.points), color: c.voltageKv >= 500 ? '#ffdf6b' : c.voltageKv >= 230 ? '#f5c542' : '#d9a441',
        lift: 55, opacity: 0.8, wrap: 'transmission-line' });
    for (const p of U.modelledPipes || [])
      lines.push({ points: normalizeLatLonPoints(p.points), color: '#39c2d7', lift: -45, opacity: 0.7, wrap: 'pipe-line' });
    return { id: 'utilities', color: '#f5c542', markers, lines, labels, movers: [] };
  };

  const builtLayer = () => {
    const B = cfg.built;
    const markers = []; const labels = [];
    for (const l of B.landmarks) {
      markers.push({ lat: l.lat, lon: l.lon, w: 60, d: 60, h: l.heightM || 40, color: '#e8e4d8', wrap: 'landmark-stone' });
      labels.push({ lat: l.lat, lon: l.lon, text: l.name, sub: l.address || l.kind,
        priority: 90, lift: (l.heightM || 40) + 30 });
    }
    for (const t of B.tallestTowers) {
      markers.push({ lat: t.lat, lon: t.lon, w: 42, d: 42, h: t.heightM, color: '#c9d2d9', wrap: 'tower-windows' });
      labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: `${t.heightM} m`,
        priority: 92, lift: t.heightM + 30 });
    }
    // Modelled building clusters by place tier (archetypes at true
    // scale, deterministic seed — never footprint extracts).
    let seed = cfg.clusterSeed || 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const tierSpec = { 5: [4200, 2600, 220], 4: [2600, 1900, 150], 3: [1500, 1400, 90],
                       2: [700, 950, 45], 1: [260, 650, 24] };
    for (const p of places) {
      const [buildings, radiusM, maxHeightM] = tierSpec[p.tier] || tierSpec[1];
      const n = Math.min(260, Math.round(buildings / 16));
      for (let i = 0; i < n; i++) {
        const ang = rnd() * Math.PI * 2;
        const rad = Math.sqrt(rnd()) * radiusM;
        const h = Math.max(6, Math.min(maxHeightM, 7 + Math.pow(rnd(), 3) * maxHeightM));
        markers.push({
          lat: p.lat + (Math.cos(ang) * rad) / 111320,
          lon: p.lon + (Math.sin(ang) * rad) / (111320 * Math.cos(p.lat * Math.PI / 180)),
          w: 16 + rnd() * 26, d: 16 + rnd() * 26, h,
          color: h > 60 ? '#c9d2d9' : h > 20 ? '#d8cfc0' : '#e6ddcb',
          wrap: 'cluster-buildings',
        });
      }
      labels.push({ lat: p.lat, lon: p.lon, text: p.name,
        sub: `${buildings.toLocaleString()} modelled buildings`,
        priority: 60 + p.tier * 6, lift: maxHeightM + 60 });
    }
    // Address plaques: modelled odd/even pattern on curated streets
    // (real street geometry from NRN; numbers are the held range
    // pattern, not a civic-address extract — labelled in INFO).
    for (const s of roadNetwork.streets) {
      if (!s.range) continue;
      const anchor = streetAnchor(s);
      labels.push({ lat: anchor.lat, lon: anchor.lon,
        text: `${s.name}, ${s.city}`,
        sub: `addresses ${s.range[0]}–${s.range[1]} (modelled odd/even pattern)`,
        priority: 58, lift: 40 });
    }
    return { id: 'built', color: '#e8e4d8', markers, lines: [], labels, movers: [] };
  };

  const natureLayer = () => {
    const N = cfg.nature;
    const markers = []; const labels = [];
    for (const p of N.parks) {
      const radiusM = Math.sqrt((p.areaHa * 10000) / Math.PI);
      markers.push({ lat: p.lat, lon: p.lon, w: Math.min(90000, radiusM * 1.4),
        d: Math.min(90000, radiusM * 1.4), h: 6, lift: 2, color: '#2f7d4f', wrap: 'park-canopy' });
      labels.push({ lat: p.lat, lon: p.lon, text: p.name,
        sub: `${p.areaHa.toLocaleString()} ha · simplified disc, not surveyed boundary`,
        priority: 86, lift: 300 });
    }
    for (const f of N.farms) {
      markers.push({ lat: f.lat, lon: f.lon, w: 9000, d: 9000, h: 5, lift: 2,
        color: (f.palette && f.palette[0]) || '#7fae4c', wrap: 'farm-rows' });
      labels.push({ lat: f.lat, lon: f.lon, text: f.name, sub: f.crop, priority: 72, lift: 200 });
    }
    for (const z of cfg.forestZones) {
      markers.push({ lat: z.lat, lon: z.lon, w: 14000, d: 14000, h: 28,
        color: z.tint, wrap: 'forest-canopy' });
      labels.push({ lat: z.lat, lon: z.lon, text: z.name, sub: z.trees, priority: 70, lift: 200 });
    }
    for (const s of N.picnicSites) {
      const n = Math.min(40, s.tablesMax || s.tables || 6);
      for (let i = 0; i < n; i++)
        markers.push({ lat: s.lat + ((i % 8) - 3.5) * 0.00012,
          lon: s.lon + (Math.floor(i / 8) - 2) * 0.00016,
          w: 1.8, d: 1.5, h: 0.75, color: '#8a5a33', wrap: 'picnic-wood' });
      labels.push({ lat: s.lat, lon: s.lon, text: s.name,
        sub: s.exact ? `${s.tables} picnic tables (researched)`
          : `${s.tablesMin}–${s.tablesMax} picnic tables (labelled estimate)`,
        priority: 64, lift: 30 });
    }
    return { id: 'nature', color: '#2f7d4f', markers, lines: [], labels, movers: [] };
  };

  const airportsLayer = () => {
    const A = cfg.airports;
    const markers = []; const lines = []; const labels = []; const movers = [];
    for (const a of A.airports) {
      for (const r of a.runways || []) {
        const half = r.lengthM / 2;
        const rad = (r.headingDeg || 90) * Math.PI / 180;
        const dLat = Math.cos(rad) * half / 111320;
        const dLon = Math.sin(rad) * half / (111320 * Math.cos(a.lat * Math.PI / 180));
        lines.push({ points: [[a.lat - dLat, a.lon - dLon], [a.lat + dLat, a.lon + dLon]],
          color: '#eaf6ff', lift: 3, wrap: 'runway-centreline' });
        markers.push({ lat: a.lat, lon: a.lon, w: r.widthM || 45, d: r.lengthM, h: 1.2,
          heading: rad, color: '#3a4048', wrap: 'runway' });
      }
      markers.push({ lat: a.lat, lon: a.lon, w: a.type === 'large' ? 320 : 140, d: 90,
        h: a.type === 'large' ? 34 : 18, color: '#d8dee6', wrap: 'airport-terminal' });
      labels.push({ lat: a.lat, lon: a.lon, text: `${a.iata || a.icao} · ${a.name}`,
        sub: `longest runway ${a.longestRunwayM.toLocaleString()} m`,
        priority: a.type === 'large' ? 96 : a.type === 'regional' ? 84 : 70, lift: 120 });
    }
    const byCode = (code) => A.airports.find((a) => a.iata === code)
      || (A.externalGateways || []).find((g) => g.iata === code);
    for (const r of A.routes) {
      const from = byCode(r.from); const to = byCode(r.to);
      if (!from || !to) continue;
      const plane = (A.planes || []).find((p) => p.id === r.planeId);
      const pts = [[from.lat, from.lon], [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2], [to.lat, to.lon]];
      lines.push({ points: pts, color: '#7dd3fc', lift: r.cruiseAltM, opacity: 0.35, wrap: 'air-route' });
      movers.push({ points: pts, speedKmh: r.cruiseKmh,
        w: plane ? plane.wingspanM : 36, d: plane ? plane.lengthM : 40, h: 6,
        lift: r.cruiseAltM, color: '#ffffff', wrap: 'aircraft',
        label: `${r.from} → ${r.to} · ${r.planeName}`,
        sub: `${r.cruiseKmh} km/h cruise · modelled, not live`, maxAlt: 1600000 });
    }
    return { id: 'airports', color: '#7dd3fc', markers, lines, labels, movers };
  };

  const lifeLayer = () => {
    const L = cfg.life;
    const markers = []; const labels = []; const movers = [];
    for (const p of places)
      markers.push({ lat: p.lat, lon: p.lon, w: 60 + p.tier * 40, d: 60 + p.tier * 40,
        h: 8 + p.tier * 4, color: '#e8b88a', wrap: 'people-cloth' });
    for (const a of L.animals) {
      markers.push({ lat: a.lat, lon: a.lon, w: 26, d: 12, h: 7, color: '#6b8e5a', wrap: 'animal-fur' });
      labels.push({ lat: a.lat, lon: a.lon, text: a.species,
        sub: `${a.habitat} · habitat pattern, not tracked`, priority: 68, lift: 60 });
    }
    for (const c of L.climateNormals) {
      const anchor = places.find((q) => c.place.startsWith(q.name)) || places[0];
      labels.push({ lat: anchor.lat, lon: anchor.lon, text: c.place,
        sub: `Jan ${c.janMeanC}°C · Jul ${c.julMeanC}°C · normals, not live weather`,
        priority: 62, lift: 160 });
    }
    for (const r of L.boatRoutes)
      movers.push({ points: normalizeLatLonPoints(r.points), speedKmh: r.speedKmh, w: 30, d: 150, h: 20, lift: 10,
        color: '#ffffff', wrap: 'vessel-hull', label: r.name,
        sub: `${r.speedKn} kn · modelled sailing, not live`, maxAlt: 600000 });
    return { id: 'life', color: '#e8b88a', markers, lines: [], labels, movers };
  };

  return freeze({
    name: cfg.name,
    // Generic region-world fields (Master World expansion):
    // Canada provinces default in the page; US states and later
    // countries set these in their data config.
    country: cfg.country || 'Canada',
    regionKind: cfg.regionKind || 'province',
    registerNoun: cfg.registerNoun || 'municipalities',
    flag: cfg.flag || null,
    layerTitle: cfg.layerTitle,
    layerHeading: cfg.layerHeading,
    slug: cfg.slug,
    accent: cfg.accent,
    bounds: cfg.bounds,
    spawnPlace: cfg.spawnPlace,
    places,
    placeByName,
    forestZones: cfg.forestZones,
    forestZoneAt,
    elevationLatLon,
    isProvinceLand,
    isWaterLatLon,
    portals: cfg.portals,
    water,
    roads,
    rail,
    extraLayers: [crossingsLayer(), utilitiesLayer(), builtLayer(),
                  natureLayer(), airportsLayer(), lifeLayer()],
    register: cfg.register,
    placementSummary: cfg.placementSummary,
    registerMeta: cfg.registerMeta,
    wraps: PROVINCE_WRAP_SURFACES,
    wrapSummary: provinceWrapSummary(),
    infoLines: cfg.infoLines,
    introDescent: true,
    fitAltM: cfg.fitAltM,
  });
}
