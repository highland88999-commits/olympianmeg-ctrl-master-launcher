// lib/provinces/true-size-layers.js — generic true-size layer
// builders shared by Alberta / Saskatchewan / Manitoba (Dec 23
// 2026), genericized from the completed BC stack
// (lib/british-columbia/{water,roads,rail,true-size,wraps}.js).
// BC keeps its own modules untouched; these builders take a
// factory geography (lib/<province>/geography.js) plus generated
// open-data networks and return the exact shapes
// TrueSizeTerrainScene renders: water / roads / rail /
// extraLayers (markers/lines/labels/movers, every surface named
// with a mirrored texture wrap id from the shared inventory).
//
// Honesty law carried from BC: researched geometry is labelled
// simplified/modelled where it is; NRN/NRWN centrelines are
// relative-position mapping data, not survey; streetlights,
// trains, ferries, planes and traffic are modelled at true
// speeds/sizes, never live.

import { BC_WRAP_SURFACES, bcWrapSummary } from '../british-columbia/wraps.js';

const freeze = (o) => Object.freeze(o);
const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
export const distM = (aLat, aLon, bLat, bLon) => Math.hypot(
  (bLat - aLat) * M_PER_DEG_LAT, (bLon - aLon) * mPerDegLon(aLat));
export function pathKm(points) {
  let km = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]; const b = points[i + 1];
    const aLat = Array.isArray(a) ? a[0] : a.lat;
    const aLon = Array.isArray(a) ? a[1] : a.lon;
    const bLat = Array.isArray(b) ? b[0] : b.lat;
    const bLon = Array.isArray(b) ? b[1] : b.lon;
    km += distM(aLat, aLon, bLat, bLon) / 1000;
  }
  return km;
}

// ---- Texture wraps: same 59-surface mirrored inventory as BC ---
export const PROVINCE_WRAP_SURFACES = BC_WRAP_SURFACES;
export const provinceWrapSummary = bcWrapSummary;

// ---- Layer 2 water -------------------------------------------------
export function makeWaterLayer(geo, meta = {}) {
  const lakes = geo.lakes.map((l) => freeze({
    name: l.name, lat: l.lat, lon: l.lon, rLat: l.rLat, rLon: l.rLon,
    rot: l.rot, elevM: l.elevM,
    ...((meta.lakeMeta || {})[l.name] || { kind: 'natural', priority: 62 }),
  }));
  const rivers = geo.rivers.map((r) => freeze({
    name: r.name,
    points: freeze(r.points.map((p) => freeze({ lat: p.lat, lon: p.lon }))),
    ...((meta.riverMeta || {})[r.name]
      || { lengthKm: null, widthM: Math.max(120, (r.width || 3) * 90), outlet: '', priority: 62 }),
  }));
  const seaPolygons = meta.seaPolygons || [];
  const seaAnchors = meta.seaAnchors || [];
  const waterfalls = meta.waterfalls || [];
  const lakeAt = (lat, lon) => {
    for (const lake of lakes) {
      const dLat = lat - lake.lat; const dLon = lon - lake.lon;
      const cos = Math.cos(lake.rot); const sin = Math.sin(lake.rot);
      const a = (dLat * cos + dLon * sin) / lake.rLat;
      const b = (-dLat * sin + dLon * cos) / lake.rLon;
      if (a * a + b * b <= 1) return lake;
    }
    return null;
  };
  const distToRiverM = (lat, lon, river) => {
    let best = Infinity;
    for (let i = 0; i < river.points.length - 1; i++) {
      const a = river.points[i]; const b = river.points[i + 1];
      const kx = mPerDegLon(lat);
      const ax = (a.lon - lon) * kx; const ay = (a.lat - lat) * M_PER_DEG_LAT;
      const bx = (b.lon - lon) * kx; const by = (b.lat - lat) * M_PER_DEG_LAT;
      const dx = bx - ax; const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
      best = Math.min(best, Math.hypot(ax + dx * t, ay + dy * t));
    }
    return best;
  };
  const waterAt = (lat, lon) => {
    const lake = lakeAt(lat, lon);
    if (lake) {
      return freeze({
        kind: lake.kind === 'reservoir' ? 'reservoir' : 'lake',
        name: lake.name, surfaceElevM: lake.elevM,
        areaKm2: lake.areaKm2 || null, note: lake.note || '',
      });
    }
    let nearest = null;
    for (const river of rivers) {
      const d = distToRiverM(lat, lon, river);
      if (!nearest || d < nearest.d) nearest = { river, d };
    }
    if (nearest && nearest.d <= nearest.river.widthM / 2) {
      return freeze({
        kind: 'river', name: nearest.river.name, surfaceElevM: null,
        lengthKm: nearest.river.lengthKm, outlet: nearest.river.outlet,
        distanceM: Math.round(nearest.d),
      });
    }
    if (geo.isWaterLatLon(lat, lon) && seaAnchors.length) {
      let bestSea = null;
      for (const sea of seaAnchors) {
        const d = distM(lat, lon, sea.lat, sea.lon);
        if (!bestSea || d < bestSea.d) bestSea = { sea, d };
      }
      return freeze({ kind: 'sea', name: bestSea.sea.name, surfaceElevM: 0, note: 'sea level' });
    }
    return null;
  };
  return freeze({
    layer: 2, seaPolygons, seaAnchors, lakes: freeze(lakes),
    rivers: freeze(rivers), waterfalls, waterAt,
    summary: freeze({
      seaAnchors: seaAnchors.length, lakes: lakes.length,
      reservoirs: lakes.filter((l) => l.kind === 'reservoir').length,
      rivers: rivers.length, waterfalls: waterfalls.length,
    }),
  });
}

// ---- Layer 4 roads + streetlights ----------------------------------
export const STREETLIGHT_SPEC = freeze({
  local: freeze({ heightM: 7.6, spacingM: 37, staggered: false }),
  collector: freeze({ heightM: 9.1, spacingM: 55, staggered: true }),
  arterial: freeze({ heightM: 9.1, spacingM: 40, staggered: true }),
  expressway: freeze({ heightM: 11, spacingM: 60, staggered: true }),
  freeway: freeze({ heightM: 11, spacingM: 60, staggered: true }),
});
export const HIGHWAY_LIGHT_NEAR_TOWN_M = 1500;

export function makeRoadsLayer(network, coreRoutes = {}) {
  const highways = network.highways;
  const streets = network.streets;
  const CELL = 0.05;
  let grid = null;
  const segDistM = (lat, lon, a, b) => {
    const kx = mPerDegLon(lat);
    const ax = (a[1] - lon) * kx; const ay = (a[0] - lat) * M_PER_DEG_LAT;
    const bx = (b[1] - lon) * kx; const by = (b[0] - lat) * M_PER_DEG_LAT;
    const dx = bx - ax; const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
    return Math.hypot(ax + dx * t, ay + dy * t);
  };
  const buildGrid = () => {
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
    for (const h of highways) add({ ...h, label: `Hwy ${h.route}` });
    for (const s of streets) add({ ...s, label: `${s.name}, ${s.city}` });
  };
  const nearestRoad = (lat, lon) => {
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
  };
  const routeAnchors = () => {
    const byRoute = new Map();
    for (const h of highways) {
      for (const path of h.paths) {
        const km = pathKm(path);
        const cur = byRoute.get(h.route);
        if (!cur || km > cur.km) {
          const mid = path[Math.floor(path.length / 2)];
          byRoute.set(h.route, { route: h.route, name: h.name, lat: mid[0], lon: mid[1], km });
        }
      }
    }
    return [...byRoute.values()].map((a) => ({ ...a, priority: coreRoutes[a.route] || 64 }));
  };
  const streetAnchor = (street) => {
    let best = null;
    for (const path of street.paths) if (!best || path.length > best.length) best = path;
    const mid = best[Math.floor(best.length / 2)];
    return { lat: mid[0], lon: mid[1] };
  };
  const lightsAlong = (entry, nearTown) => {
    const spec = STREETLIGHT_SPEC[entry.cls] || STREETLIGHT_SPEC.local;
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
            if (distM(lat, lon, p.lat, p.lon) <= HIGHWAY_LIGHT_NEAR_TOWN_M) return true;
          }
        }
      }
      return false;
    };
    const lights = [];
    for (const s of streets) lights.push(...lightsAlong(s, null));
    for (const h of highways) lights.push(...lightsAlong(h, nearTown));
    return lights;
  };
  return freeze({
    summary: freeze({ ...network.summary }), highways, streets,
    nearestRoad, routeAnchors, streetAnchor, streetlights,
    lightSpec: STREETLIGHT_SPEC,
  });
}

// ---- Layer 5 rail + stations + trains -------------------------------
export const TRAIN_SPEEDS_KMH = freeze({
  freight: 64, passenger: 97, tourist: 40, shortline: 40, lrt: 80,
});
export const OPERATOR_LABEL = freeze({
  'Canadian National': 'CN',
  'Canadian Pacific': 'CPKC',
  'Hudson Bay Railway': 'Hudson Bay Railway',
  'Keewatin Railway': 'Keewatin Railway',
});
export const operatorLabel = (op) => OPERATOR_LABEL[op] || op;

export function makeRailLayer(network, services = []) {
  const lines = network.lines;
  const stations = network.stations;
  const trainPath = (service) => {
    let best = null;
    for (const line of lines) {
      if (service.operator && line.operator !== service.operator) continue;
      if (service.subdivisions && service.subdivisions.length
        && !service.subdivisions.includes(line.subdivision)) continue;
      if (line.cls !== 'Main' && line.cls !== 'Connecting') continue;
      for (const path of line.paths) {
        const km = pathKm(path);
        if (!best || km > best.km) best = { path, km, line };
      }
    }
    return best;
  };
  const trainRuns = () => services.map((service) => {
    const found = trainPath(service);
    return found ? { service, path: found.path, km: found.km, line: found.line } : null;
  }).filter(Boolean);
  const anchors = () => {
    const bySub = new Map();
    for (const line of lines) {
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
    return [...bySub.values()].map((a) => ({
      ...a, priority: 62, label: `${operatorLabel(a.operator)} ${a.subdivision} Sub`,
    }));
  };
  const stationPriority = (station) => {
    if ((station.users || []).some((u) => /VIA/i.test(u))) return 92;
    if (station.type === 'Passenger Station') return 84;
    if (station.type === 'Mixed') return 76;
    if (station.type === 'Intermodal') return 72;
    return 48;
  };
  const nearestStation = (lat, lon) => {
    let best = null;
    for (const s of stations) {
      const d = distM(lat, lon, s.lat, s.lon);
      if (!best || d < best.distM) best = { ...s, distM: Math.round(d) };
    }
    return best && best.distM <= 40000 ? best : null;
  };
  return freeze({
    summary: freeze({ ...network.summary }), lines, stations,
    services: freeze(services), speedsKmh: TRAIN_SPEEDS_KMH,
    operatorLabel, anchors, trainRuns, nearestStation, stationPriority,
  });
}

// ---- Layers 6-10 + airports extraLayers -----------------------------
export function crossingsLayer(geo, meta = {}) {
  const markers = []; const lines = []; const labels = []; const movers = [];
  for (const b of geo.bridges) {
    const lat = (b.from.lat + b.to.lat) / 2;
    const lon = (b.from.lon + b.to.lon) / 2;
    const lengthM = Math.max(30, distM(b.from.lat, b.from.lon, b.to.lat, b.to.lon));
    markers.push({ lat, lon, w: 14, d: lengthM, h: 9, color: '#d8dee6', wrap: 'bridge-steel' });
    lines.push({ points: [[b.from.lat, b.from.lon], [b.to.lat, b.to.lon]], color: '#f5c542', lift: 26, wrap: 'named-bridge-line' });
    labels.push({ lat, lon, text: b.name, sub: b.note || b.kind, priority: 88, lift: 70 });
  }
  for (const t of geo.tunnels) {
    markers.push({ lat: t.lat, lon: t.lon, w: 24, d: 24, h: 11, color: '#5b4a68', wrap: 'tunnel-portal' });
    labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: `${t.kind} · ${t.lengthKm} km`, priority: 84, lift: 55 });
  }
  for (const c of geo.caves || []) {
    markers.push({ lat: c.lat, lon: c.lon, w: 30, d: 30, h: 8, lift: -25, color: '#4a3b2c', wrap: 'underground-rock' });
    labels.push({ lat: c.lat, lon: c.lon, text: c.name, sub: c.note || 'cave', priority: 70, lift: 45 });
  }
  for (const t of geo.ferryTerminals) {
    markers.push({ lat: t.lat, lon: t.lon, w: 150, d: 80, h: 14, color: '#1d7fb8', wrap: 'ferry-terminal' });
    labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: t.routes || t.kind, priority: 78, lift: 55 });
  }
  for (const f of geo.ferries) {
    const pts = [[f.from.lat, f.from.lon], [f.to.lat, f.to.lon]];
    const km = pathKm(pts);
    lines.push({ points: pts, color: '#39c2d7', lift: 4, opacity: 0.55, wrap: 'ferry-route' });
    movers.push({
      points: pts, speedKmh: meta.ferrySpeedKmh || 12, w: 18, d: 60, h: 10, lift: 6,
      color: '#eaf6ff', wrap: 'ferry-hull', label: f.name,
      sub: `modelled crossing · ${km.toFixed(1)} km · not live`, maxAlt: 500000,
    });
  }
  for (const p of geo.ports) {
    markers.push({ lat: p.lat, lon: p.lon, w: 160, d: 110, h: 18, color: '#8a6d3b', wrap: 'port-containers' });
    labels.push({ lat: p.lat, lon: p.lon, text: p.name, sub: p.note || 'port', priority: 86, lift: 75 });
  }
  return { id: 'crossings', color: '#39c2d7', markers, lines, labels, movers };
}

export function utilitiesLayer(geo, meta = {}) {
  const markers = []; const lines = []; const labels = [];
  for (const d of geo.dams) {
    markers.push({ lat: d.lat, lon: d.lon, w: 240, d: 90, h: 38, color: '#f5c542', wrap: 'generating-dam' });
    labels.push({
      lat: d.lat, lon: d.lon, text: d.name,
      sub: d.mw ? `${d.mw.toLocaleString()} MW · ${d.reservoir || ''}` : (d.reservoir || 'dam'),
      priority: 84, lift: 95,
    });
  }
  for (const line of geo.powerLines) {
    lines.push({
      points: line.points.map((p) => [p.lat, p.lon]),
      color: '#ffdf6b', lift: 55, opacity: 0.8, wrap: 'transmission-line',
    });
    const mid = line.points[Math.floor(line.points.length / 2)];
    labels.push({ lat: mid.lat, lon: mid.lon, text: line.name, sub: 'transmission corridor · modelled', priority: 74, lift: 110 });
  }
  for (const s of geo.substations || []) {
    // Held geography lists substations by host place name.
    const host = typeof s === 'string' ? geo.placeByName(s) : s;
    if (!host || typeof host.lat !== 'number') continue;
    const lat = host.lat; const lon = host.lon;
    const sName = typeof s === 'string' ? `${s} Substation` : s.name;
    markers.push({ lat, lon, w: 120, d: 90, h: 18, color: '#e86a92', wrap: 'substation' });
    labels.push({ lat, lon, text: sName, sub: (typeof s === 'object' && s.note) || 'substation · host-place position, modelled', priority: 70, lift: 60 });
  }
  for (const w of geo.waterSystems) {
    markers.push({ lat: w.lat, lon: w.lon, w: 150, d: 110, h: 20, color: '#2e9db8', wrap: 'water-facility' });
    labels.push({ lat: w.lat, lon: w.lon, text: w.name, sub: `${w.kind} · ${w.note || ''}`, priority: 72, lift: 65 });
    // Modelled underground pipe stub toward the nearest place.
    let best = null;
    for (const p of geo.places) {
      const d = distM(w.lat, w.lon, p.lat, p.lon);
      if (!best || d < best.d) best = { p, d };
    }
    if (best && best.d > 400 && best.d < 60000) {
      lines.push({
        points: [[w.lat, w.lon], [best.p.lat, best.p.lon]],
        color: '#39c2d7', lift: -45, opacity: 0.65, wrap: 'pipe-line',
      });
    }
  }
  for (const u of meta.underground || []) {
    markers.push({ lat: u.lat, lon: u.lon, w: 90, d: 90, h: 14, lift: -70, color: '#7a5c3e', wrap: 'underground-rock' });
    labels.push({ lat: u.lat, lon: u.lon, text: u.name, sub: u.note || 'underground', priority: 68, lift: 45 });
  }
  return { id: 'utilities', color: '#f5c542', markers, lines, labels, movers: [] };
}

export function builtLayer(geo, meta = {}) {
  const markers = []; const labels = [];
  for (const l of geo.landmarks) {
    const h = (meta.landmarkHeights || {})[l.name] || 42;
    markers.push({ lat: l.lat, lon: l.lon, w: 70, d: 70, h, color: '#e8e4d8', wrap: 'landmark-stone' });
    labels.push({ lat: l.lat, lon: l.lon, text: l.name, sub: l.kind || 'landmark', priority: 90, lift: h + 35 });
  }
  for (const t of meta.towers || []) {
    markers.push({ lat: t.lat, lon: t.lon, w: 42, d: 42, h: t.heightM, color: '#c9d2d9', wrap: 'tower-windows' });
    labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: `${t.heightM} m`, priority: 92, lift: t.heightM + 35 });
  }
  // Modelled building clusters at researched places, sized by tier.
  let seed = meta.seed || 11;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  let modelled = 0;
  for (const p of geo.places) {
    const tier = p.tier || 3;
    const buildings = Math.round(240 * Math.pow(3.1, Math.max(0, tier - 1)));
    modelled += buildings;
    const n = Math.min(240, Math.round(buildings / 14));
    const radiusM = 500 + (tier - 1) * 900;
    const maxH = tier >= 5 ? 150 : tier === 4 ? 70 : tier === 3 ? 36 : 18;
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd()) * radiusM;
      const h = Math.max(6, Math.min(maxH, 7 + Math.pow(rnd(), 3) * maxH));
      markers.push({
        lat: p.lat + (Math.cos(ang) * rad) / M_PER_DEG_LAT,
        lon: p.lon + (Math.sin(ang) * rad) / mPerDegLon(p.lat),
        w: 16 + rnd() * 26, d: 16 + rnd() * 26, h,
        color: h > 60 ? '#c9d2d9' : h > 20 ? '#d8cfc0' : '#e6ddcb',
        wrap: 'cluster-buildings',
      });
    }
    labels.push({
      lat: p.lat, lon: p.lon, text: p.name,
      sub: `${buildings.toLocaleString()} modelled buildings`, priority: 58 + tier * 5, lift: maxH + 70,
    });
  }
  // Address plaques: gold number markers at researched street blocks.
  for (const s of geo.streets) {
    const city = geo.placeByName(s.city);
    if (!city) continue;
    labels.push({
      lat: city.lat, lon: city.lon, text: s.label,
      sub: `${s.from.toLocaleString()}–${s.to.toLocaleString()} · ${s.city} · addresses rise ${s.rises}`,
      priority: 52, lift: 120,
    });
  }
  return {
    id: 'built', color: '#e8e4d8', markers, lines: [], labels, movers: [],
    summary: { modelledBuildings: modelled, plaques: geo.addressPlaques.length },
  };
}

export function natureLayer(geo, meta = {}) {
  const markers = []; const labels = [];
  for (const p of geo.parks) {
    const area = (meta.parkAreasHa || {})[p.name];
    const radiusM = area ? Math.sqrt((area * 10000) / Math.PI) : 12000;
    markers.push({
      lat: p.lat, lon: p.lon, w: Math.min(70000, radiusM * 1.4),
      d: Math.min(70000, radiusM * 1.4), h: 6, lift: 2, color: '#2f7d4f', wrap: 'park-canopy',
    });
    labels.push({
      lat: p.lat, lon: p.lon, text: p.name,
      sub: area ? `${area.toLocaleString()} ha · simplified disc, not surveyed boundary` : (p.kind || 'park'),
      priority: 86, lift: 320,
    });
  }
  for (const f of geo.farms) {
    markers.push({ lat: f.lat, lon: f.lon, w: 9000, d: 9000, h: 5, lift: 2, color: '#7fae4c', wrap: 'farm-rows' });
    labels.push({ lat: f.lat, lon: f.lon, text: f.name, sub: f.crop || 'farmland', priority: 72, lift: 210 });
  }
  for (const z of geo.forestZones) {
    markers.push({ lat: z.lat, lon: z.lon, w: 16000, d: 16000, h: 26, color: z.tint || '#3d6b3a', wrap: 'forest-canopy' });
    labels.push({ lat: z.lat, lon: z.lon, text: z.name, sub: z.trees, priority: 70, lift: 220 });
  }
  let tablesMin = 0; let tablesMax = 0; let exact = 0;
  for (const s of geo.picnicSites) {
    if (s.exact) exact += 1;
    tablesMin += s.tablesMin || 0; tablesMax += s.tablesMax || 0;
    const n = Math.min(40, s.tablesMax || s.tables || 6);
    for (let i = 0; i < n; i++) {
      markers.push({
        lat: s.lat + ((i % 8) - 3.5) * 0.00012,
        lon: s.lon + (Math.floor(i / 8) - 2) * 0.00016,
        w: 1.8, d: 1.5, h: 0.75, color: '#8a5a33', wrap: 'picnic-wood',
      });
    }
    labels.push({
      lat: s.lat, lon: s.lon, text: s.name,
      sub: s.exact ? `${s.tables} picnic tables (researched)`
        : `${s.tablesMin}–${s.tablesMax} picnic tables (labelled estimate)`,
      priority: 64, lift: 32,
    });
  }
  return {
    id: 'nature', color: '#2f7d4f', markers, lines: [], labels, movers: [],
    summary: { picnicSites: geo.picnicSites.length, exact, tablesMin, tablesMax },
  };
}

export function airportsLayer(data) {
  const markers = []; const lines = []; const labels = []; const movers = [];
  for (const a of data.airports) {
    for (const r of a.runways || []) {
      const half = r.lengthM / 2;
      const rad = ((r.headingDeg || 90) * Math.PI) / 180;
      const dLat = (Math.cos(rad) * half) / M_PER_DEG_LAT;
      const dLon = (Math.sin(rad) * half) / mPerDegLon(a.lat);
      lines.push({ points: [[a.lat - dLat, a.lon - dLon], [a.lat + dLat, a.lon + dLon]], color: '#eaf6ff', lift: 3, wrap: 'runway-centreline' });
      markers.push({ lat: a.lat, lon: a.lon, w: r.widthM || 45, d: r.lengthM, h: 1.2, heading: rad, color: '#3a4048', wrap: 'runway' });
    }
    markers.push({
      lat: a.lat, lon: a.lon, w: a.type === 'large_airport' ? 320 : 150, d: 95,
      h: a.type === 'large_airport' ? 34 : 18, color: '#d8dee6', wrap: 'airport-terminal',
    });
    labels.push({
      lat: a.lat, lon: a.lon, text: `${a.iata || a.icao} · ${a.name}`,
      sub: `longest runway ${(a.longestRunwayM || 0).toLocaleString()} m`,
      priority: a.type === 'large_airport' ? 96 : a.type === 'medium_airport' ? 84 : 70, lift: 130,
    });
  }
  const byCode = (code) => data.airports.find((a) => a.iata === code)
    || (data.externalGateways || []).find((g) => g.iata === code);
  for (const r of data.routes || []) {
    const from = byCode(r.from); const to = byCode(r.to);
    if (!from || !to) continue;
    const mid = [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2];
    lines.push({ points: [[from.lat, from.lon], mid, [to.lat, to.lon]], color: '#7dd3fc', lift: r.cruiseAltM, opacity: 0.35, wrap: 'air-route' });
    movers.push({
      points: [[from.lat, from.lon], mid, [to.lat, to.lon]], speedKmh: r.cruiseKmh,
      w: r.wingspanM || 36, d: r.lengthM || 40, h: 6, lift: r.cruiseAltM,
      color: '#ffffff', wrap: 'aircraft', label: `${r.from} → ${r.to} · ${r.planeName}`,
      sub: `${r.cruiseKmh} km/h cruise · modelled, not live`, maxAlt: 1600000,
    });
  }
  return { id: 'airports', color: '#7dd3fc', markers, lines, labels, movers };
}

export function lifeLayer(geo, meta = {}) {
  const markers = []; const labels = []; const movers = [];
  for (const p of geo.places) {
    const tier = p.tier || 3;
    markers.push({
      lat: p.lat, lon: p.lon, w: 60 + tier * 45, d: 60 + tier * 45,
      h: 8 + tier * 5, color: '#e8b88a', wrap: 'people-cloth',
    });
  }
  for (const a of meta.animals || []) {
    markers.push({ lat: a.lat, lon: a.lon, w: 26, d: 12, h: 7, color: '#6b8e5a', wrap: 'animal-fur' });
    labels.push({ lat: a.lat, lon: a.lon, text: a.species, sub: `${a.habitat} · habitat pattern, not tracked`, priority: 68, lift: 65 });
  }
  for (const c of meta.climateNormals || []) {
    const anchor = geo.placeByName(c.place) || geo.places[0];
    labels.push({
      lat: anchor.lat, lon: anchor.lon, text: c.place,
      sub: `Jan ${c.janMeanC}°C · Jul ${c.julMeanC}°C · normals, not live weather`,
      priority: 62, lift: 170,
    });
  }
  for (const r of meta.boatRoutes || []) {
    movers.push({
      points: [[r.from.lat, r.from.lon], [r.to.lat, r.to.lon]], speedKmh: r.speedKmh,
      w: 24, d: 90, h: 16, lift: 8, color: '#ffffff', wrap: 'vessel-hull',
      label: r.name, sub: `${r.speedKn} kn · modelled sailing, not live`, maxAlt: 600000,
    });
  }
  // Modelled traffic: movers on researched highway polylines at
  // posted-speed-class true speeds (labelled modelled, not live).
  for (const road of geo.roads.slice(0, 8)) {
    const pts = road.points.map((p) => [p.lat, p.lon]);
    if (pts.length < 2) continue;
    movers.push({
      points: pts, speedKmh: road.speedKmh || 100, w: 2, d: 5, h: 1.6, lift: 2,
      color: '#f5c542', wrap: 'people-cloth', label: road.name,
      sub: `${road.speedKmh || 100} km/h · modelled traffic, not live`, maxAlt: 120000,
    });
  }
  return { id: 'life', color: '#e8b88a', markers, lines: [], labels, movers };
}
