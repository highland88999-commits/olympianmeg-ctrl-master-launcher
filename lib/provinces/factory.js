// lib/provinces/factory.js — shared exact-mirror province engine
// (Merlin, Dec 22 2026: Alberta, Saskatchewan, Manitoba same as
// British Columbia). Each province supplies researched raw lat/lon
// config; this builds the same data shape the BC scene renders:
// true relative positions, north = -z, east = +x, compressed so a
// whole province is walkable/flyable. Honest scaled mirror, not a
// survey. Config tuples:
//  places [name,lat,lon,tier,elevM,extra?]
//  mountains [name,lat,lon,elevM,range] ranges/regions [name,lat,lon,kind?]
//  forestZones [{id,name,trees,lat,lon,tint}] + forestAt(lat,lon,elev)
//  lakes [name,lat,lon,rLat,rLon,rot,elevM]
//  rivers [name,[[lat,lon]..],width?] roads/railways/powerLines
//    [id,name,[[lat,lon]..],extra?] ferries [name,from,to]
//  bridges [name,from,to,kind,note] dams [name,lat,lon,mw,reservoir]
//  ports/parks/farms/landmarks/caves [name,lat,lon,note/kind]
//  tunnels [name,lat,lon,kind,lengthKm,note]
//  waterSystems [name,lat,lon,kind,note]
//  ferryTerminals [name,lat,lon,routes,kind?]
//  trainStations [name,lat,lon,service]
//  picnicSites [name,lat,lon,{tables|tablesMin/Max,benches,exact,source,basis}]
//  streets [city,name,type,orientation,from,to,offset,span,extra?]
//  compass [[code,label,placeOrItemName]..] portals [{label,short,route,kind}]
//  landPolygons [[[lat,lon]..]..] waterPolygons likewise (optional)
//  baseElevation(lat,lon) metres; ridges [[[lat,lon]..],heightM,widthDeg]

export const ELEV_UNITS_PER_M = 0.012;
const STREET_SUFFIX = {
  road: 'Rd', street: 'St', avenue: 'Ave', crescent: 'Cres',
  drive: 'Dr', boulevard: 'Blvd', trail: 'Trail', way: 'Way',
};

export function makeProvince(cfg) {
  const lat0 = cfg.lat0; const lon0 = cfg.lon0;
  const units = cfg.unitsPerDegLat || 128;
  const cosLat0 = Math.cos((lat0 * Math.PI) / 180);
  const project = (lat, lon) => ({
    x: (lon - lon0) * cosLat0 * units, z: -(lat - lat0) * units,
  });
  const unproject = (x, z) => ({
    lat: lat0 - z / units, lon: lon0 + x / (cosLat0 * units),
  });
  const unitsToKm = (u) => u * (111.19 / units);
  // True-size scale derivation (Merlin, Dec 22 2026): WGS84 degree
  // lengths + Google Maps Web-Mercator ground resolution formula
  // (public formula, no Google tiles/account used — see
  // TRUE-SCALE.md). 1 degree latitude ~111.19 km at province
  // latitudes; 1 degree longitude ~111.32*cos(lat) km. Our
  // projection is locally true-shaped (x scaled by cos(lat0)) at
  // a uniform compression: metresPerUnit below. A literal 1:1
  // province (1 unit = 1 m) would span trueSizeKm — stated
  // honestly in INFO instead of faking it.
  const metresPerUnit = (111190 / units);
  const scale = Object.freeze({
    metresPerUnit,
    kmPerUnit: metresPerUnit / 1000,
    denominator: Math.round(metresPerUnit), // 1 unit read as 1 m
    unitsPerDegLat: units,
    degLatKm: 111.19,
    degLonKmAtLat0: 111.32 * cosLat0,
    // Google Maps zoom whose metres-per-pixel equals our
    // metres-per-unit at lat0: mpp = 156543.03392*cos(lat)/2^z.
    googleZoomEquivalent: Math.log2((156543.03392 * cosLat0) / metresPerUnit),
    trueWidthKm: (cfg.bounds.lonMax - cfg.bounds.lonMin) * 111.32 * cosLat0,
    trueHeightKm: (cfg.bounds.latMax - cfg.bounds.latMin) * 111.19,
    // East-west scale error vs true at a latitude (projection
    // fixes cos at lat0): ratio cos(lat)/cos(lat0).
    eastWestRatioAt: (lat) => Math.cos((lat * Math.PI) / 180) / cosLat0,
  });
  // Great-circle (haversine, R=6371 km) true distance — the same
  // straight-line measure Google Maps/Earth ruler reports.
  const distanceKm = (a, b) => {
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat); const dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2
      + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  };
  const pt = ([lat, lon]) => Object.freeze({ lat, lon, ...project(lat, lon) });
  const line = ([id, name, points, extra = {}]) => Object.freeze({
    id, name, ...extra, points: Object.freeze(points.map(pt)),
  });

  const places = Object.freeze(cfg.places.map(
    ([name, lat, lon, tier, elevM, extra = {}]) => Object.freeze({
      name, lat, lon, tier, elevM, ...project(lat, lon), ...extra,
    })));
  const placeByName = (name) => places.find((p) => p.name === name) || null;
  const mountains = Object.freeze(cfg.mountains.map(
    ([name, lat, lon, elevM, range]) => Object.freeze({
      name, lat, lon, elevM, range, ...project(lat, lon),
    })));
  const named = (rows, key) => Object.freeze(rows.map(
    ([name, lat, lon, v]) => Object.freeze({
      name, lat, lon, [key]: v, ...project(lat, lon),
    })));
  const ranges = named(cfg.ranges, 'kind');
  const regions = named(cfg.regions, 'kind');
  const forestZones = Object.freeze(cfg.forestZones.map(
    (z) => Object.freeze({ ...z, ...project(z.lat, z.lon) })));
  const forestZoneById = (id) => forestZones.find((z) => z.id === id) || null;
  const lakes = Object.freeze(cfg.lakes.map(
    ([name, lat, lon, rLat, rLon, rot, elevM]) => Object.freeze({
      name, lat, lon, rLat, rLon, rot, elevM, ...project(lat, lon),
    })));
  const rivers = Object.freeze(cfg.rivers.map(([name, points, width = 3.2]) => Object.freeze({
    name, width, points: Object.freeze(points.map(pt)),
  })));
  const roads = Object.freeze(cfg.roads.map(line));
  const railways = Object.freeze(cfg.railways.map(line));
  const powerLines = Object.freeze((cfg.powerLines || []).map(line));
  const ferries = Object.freeze(cfg.ferries.map(([name, from, to]) => Object.freeze({
    name, from: pt(from), to: pt(to),
  })));
  const bridges = Object.freeze(cfg.bridges.map(([name, from, to, kind, note]) => Object.freeze({
    name, kind, note, from: pt(from), to: pt(to),
  })));
  const dams = Object.freeze(cfg.dams.map(([name, lat, lon, mw, reservoir]) => Object.freeze({
    name, lat, lon, mw, reservoir, ...project(lat, lon),
  })));
  const ports = named(cfg.ports, 'note');
  const parks = named(cfg.parks, 'kind');
  const farms = named(cfg.farms, 'crop');
  const landmarks = named(cfg.landmarks, 'kind');
  const caves = named(cfg.caves, 'note');
  const tunnels = Object.freeze(cfg.tunnels.map(
    ([name, lat, lon, kind, lengthKm, note]) => Object.freeze({
      name, lat, lon, kind, lengthKm, note, ...project(lat, lon),
    })));
  const waterSystems = Object.freeze(cfg.waterSystems.map(
    ([name, lat, lon, kind, note]) => Object.freeze({
      name, lat, lon, kind, note, ...project(lat, lon),
    })));
  const ferryTerminals = Object.freeze(cfg.ferryTerminals.map(
    ([name, lat, lon, routes, kind = 'inland']) => Object.freeze({
      name, lat, lon, routes, kind, ...project(lat, lon),
    })));
  const trainStations = Object.freeze(cfg.trainStations.map(
    ([name, lat, lon, service]) => Object.freeze({
      name, lat, lon, service, ...project(lat, lon),
    })));
  const picnicSites = Object.freeze(cfg.picnicSites.map(([name, lat, lon, o]) => Object.freeze({
    name, lat, lon,
    tables: o.tables ?? null,
    tablesMin: o.tablesMin ?? o.tables ?? null,
    tablesMax: o.tablesMax ?? o.tables ?? null,
    benches: o.benches ?? 0,
    exact: Boolean(o.exact), source: o.source || '', basis: o.basis || '',
    label: o.exact
      ? `${name} — ${o.tables} picnic tables (researched)`
      : `${name} — est. ${o.tablesMin}–${o.tablesMax} picnic tables (estimate)`,
    ...project(lat, lon),
  })));

  function streetBlockNumbers(s) {
    const round = (v) => Math.max(1, Math.round(v / 100) * 100);
    const a = s.from < 100 ? s.from : round(s.from);
    const b = round(s.from + (s.to - s.from) / 2);
    const c = s.to < 100 ? s.to : round(s.to);
    const mid = Math.min(Math.max(b, a + 100), c - 100);
    return Object.freeze([a, s.to - s.from > 200 ? mid : Math.floor((a + c) / 2), c]);
  }
  const streetAddressAt = (s, t) => Math.round(
    s.from + (s.to - s.from) * Math.max(0, Math.min(1, t)));
  const streets = Object.freeze(cfg.streets.map(
    ([city, name, type, orientation, from, to, offset, span, extra = {}]) => {
      const label = extra.label || `${name} ${STREET_SUFFIX[type] || ''}`.trim();
      const rises = {
        NS: 'south', EW: 'east', diag: 'southeast', curve: 'around the crescent',
      }[orientation];
      const entry = {
        city, name, type, orientation, from, to, offset, span,
        along: extra.along || 0, label, rises, note: extra.note || '',
        rangeLabel: `${from}–${to} ${label}`,
      };
      entry.blocks = streetBlockNumbers(entry);
      return Object.freeze(entry);
    }));
  const streetCities = Object.freeze([...new Set(streets.map((s) => s.city))]);
  function streetPoints(s) {
    const city = placeByName(s.city);
    const dir = { NS: [0, 1], EW: [1, 0], diag: [0.707, 0.707], curve: [1, 0] }[s.orientation];
    const perp = { NS: [1, 0], EW: [0, 1], diag: [0.707, -0.707], curve: [0, 1] }[s.orientation];
    const cx = city.x + perp[0] * s.offset + dir[0] * s.along;
    const cz = city.z + perp[1] * s.offset + dir[1] * s.along;
    const pts = [];
    const n = s.orientation === 'curve' ? 9 : 2;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      const bulge = s.orientation === 'curve' ? Math.cos(t * Math.PI) * s.span * 0.22 : 0;
      pts.push(Object.freeze({
        x: cx + dir[0] * t * s.span + perp[0] * bulge,
        z: cz + dir[1] * t * s.span + perp[1] * bulge,
      }));
    }
    return Object.freeze(pts);
  }
  function streetPointAt(s, t, side = 0, sideDist = 0) {
    const pts = streetPoints(s);
    const f = Math.max(0, Math.min(1, t)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const a = pts[i]; const b = pts[i + 1]; const u = f - i;
    let dx = b.x - a.x; let dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    return {
      x: a.x + (b.x - a.x) * u - dz * side * sideDist,
      z: a.z + (b.z - a.z) * u + dx * side * sideDist,
      heading: Math.atan2(dx, dz),
    };
  }
  const addressPlaques = Object.freeze(streets.flatMap((s) => {
    const plaques = [];
    for (let i = 0; i < 6; i++) {
      const t = 0.08 + i * 0.168;
      const side = i % 2 === 0 ? -1 : 1;
      let number = streetAddressAt(s, t);
      if (side < 0 && number % 2 === 0) number += 1;
      if (side > 0 && number % 2 === 1) number += 1;
      const pointSide = (s.orientation === 'EW' || s.orientation === 'curve') ? side : -side;
      const p = streetPointAt(s, t, pointSide, 2.3);
      plaques.push(Object.freeze({
        city: s.city, street: s.label, type: s.type, number, side,
        address: `${number} ${s.label}`, x: p.x, z: p.z, heading: p.heading,
      }));
    }
    return plaques;
  }));

  const allNamed = [...places, ...mountains, ...regions, ...lakes, ...dams,
    ...ports, ...parks, ...landmarks, ...bridges.map((b) => ({
      name: b.name, x: (b.from.x + b.to.x) / 2, z: (b.from.z + b.to.z) / 2,
    }))];
  const compassSights = Object.freeze(cfg.compass.map(([code, label, ref]) => {
    const item = typeof ref === 'string'
      ? allNamed.find((i) => i.name === ref) : ref;
    return Object.freeze({ code, label, x: item.x, z: item.z });
  }));
  const portals = Object.freeze(cfg.portals.map((p) => Object.freeze({ ...p })));

  function inPolygon(lat, lon, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [latI, lonI] = poly[i]; const [latJ, lonJ] = poly[j];
      if ((latI > lat) !== (latJ > lat)
        && lon < ((lonJ - lonI) * (lat - latI)) / (latJ - latI) + lonI) inside = !inside;
    }
    return inside;
  }
  const isProvinceLand = (lat, lon) => (cfg.landPolygons || [])
    .some((poly) => inPolygon(lat, lon, poly));
  const isWaterLatLon = (lat, lon) => {
    if (isProvinceLand(lat, lon)) return false;
    return (cfg.waterPolygons || []).some((poly) => inPolygon(lat, lon, poly));
  };
  const isLandXZ = (x, z) => {
    const { lat, lon } = unproject(x, z);
    return !isWaterLatLon(lat, lon);
  };
  function lakeAt(lat, lon) {
    for (const lake of lakes) {
      const dLat = lat - lake.lat; const dLon = lon - lake.lon;
      const cos = Math.cos(lake.rot); const sin = Math.sin(lake.rot);
      const a = (dLat * cos + dLon * sin) / lake.rLat;
      const b = (-dLat * sin + dLon * cos) / lake.rLon;
      if (a * a + b * b <= 1) return lake;
    }
    return null;
  }
  function distToSegDeg(lat, lon, a, b) {
    const px = lon * cosLat0; const py = lat;
    const ax = a[1] * cosLat0; const ay = a[0];
    const dx = b[1] * cosLat0 - ax; const dy = b[0] - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }
  const smoothstep = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function elevationLatLon(lat, lon) {
    if (isWaterLatLon(lat, lon)) return -40;
    const lake = lakeAt(lat, lon);
    if (lake) return lake.elevM;
    let base = cfg.baseElevation(lat, lon, isProvinceLand(lat, lon));
    let elev = base;
    for (const [points, heightM, width] of cfg.ridges || []) {
      let d = Infinity;
      for (let i = 0; i < points.length - 1; i++)
        d = Math.min(d, distToSegDeg(lat, lon, points[i], points[i + 1]));
      const sigma = width * 0.34;
      elev = Math.max(elev, heightM * Math.exp(-(d * d) / (2 * sigma * sigma)));
    }
    for (const r of rivers) {
      let d = Infinity;
      for (let i = 0; i < r.points.length - 1; i++) {
        const a = r.points[i]; const b = r.points[i + 1];
        d = Math.min(d, distToSegDeg(lat, lon, [a.lat, a.lon], [b.lat, b.lon]));
      }
      if (d < 0.09) elev = Math.min(elev, base * 0.82 + (elev - base * 0.82) * (d / 0.09));
    }
    elev += (cfg.reliefM ?? 26) * Math.sin(lat * 21.7 + lon * 13.1)
      * Math.cos(lon * 17.3 - lat * 9.2);
    elev += 10 * Math.sin(lat * 47.0) * Math.sin(lon * 39.0);
    elev = Math.max(4, elev);
    let nearest = null;
    for (const p of places) {
      const d = Math.hypot(lat - p.lat, (lon - p.lon) * cosLat0);
      if (!nearest || d < nearest.d) nearest = { p, d };
    }
    if (nearest && nearest.d < 0.17) {
      const t = smoothstep(0.045, 0.17, nearest.d);
      elev = nearest.p.elevM + (elev - nearest.p.elevM) * t;
    }
    for (const m of mountains) {
      const d = Math.hypot(lat - m.lat, (lon - m.lon) * cosLat0);
      elev = Math.max(elev, m.elevM * Math.exp(-(d * d) / (2 * 0.16 * 0.16)));
    }
    // Mountain towns (Banff/Jasper) sit in valleys under the peaks:
    // re-flatten tight around the townsite so clusters stand level.
    if (nearest && nearest.d < 0.08) {
      const t = smoothstep(0.02, 0.08, nearest.d);
      elev = nearest.p.elevM + (elev - nearest.p.elevM) * t;
    }
    return elev;
  }
  const groundHeightXZ = (x, z) => {
    const { lat, lon } = unproject(x, z);
    const elev = elevationLatLon(lat, lon);
    return elev < 0 ? elev * ELEV_UNITS_PER_M
      : Math.max(0.35, elev * ELEV_UNITS_PER_M);
  };
  function nearestPlace(x, z) {
    let best = null;
    for (const p of places) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (!best || d < best.distUnits)
        best = { place: p, distUnits: d, distKm: unitsToKm(d) };
    }
    return best;
  }
  const summary = () => ({
    places: places.length, mountains: mountains.length, ranges: ranges.length,
    regions: regions.length, forestZones: forestZones.length, lakes: lakes.length,
    rivers: rivers.length, roads: roads.length, railways: railways.length,
    bridges: bridges.length, dams: dams.length, powerLines: powerLines.length,
    ports: ports.length, parks: parks.length, farms: farms.length,
    landmarks: landmarks.length, ferries: ferries.length, tunnels: tunnels.length,
    waterSystems: waterSystems.length, caves: caves.length,
    ferryTerminals: ferryTerminals.length, trainStations: trainStations.length,
    picnicSites: picnicSites.length, streets: streets.length,
    streetCities: streetCities.length, addressPlaques: addressPlaques.length,
    portals: portals.length, compassSights: compassSights.length,
  });

  // Terrain extent from bounds so the whole province + apron fits.
  const corners = [
    project(cfg.bounds.latMin, cfg.bounds.lonMin),
    project(cfg.bounds.latMax, cfg.bounds.lonMax),
  ];
  const terrain = Object.freeze({
    w: Math.abs(corners[1].x - corners[0].x) + 260,
    h: Math.abs(corners[1].z - corners[0].z) + 260,
    cx: (corners[0].x + corners[1].x) / 2,
    cz: (corners[0].z + corners[1].z) / 2,
  });

  return Object.freeze({
    name: cfg.name, slug: cfg.slug, accent: cfg.accent, seed: cfg.seed || 20261222,
    spawnPlace: cfg.spawn, bounds: cfg.bounds, terrain,
    intro: cfg.intro || '', notes: cfg.notes || [],
    places, mountains, ranges, regions, forestZones, lakes, rivers, roads,
    railways, ferries, bridges, dams, powerLines,
    substations: Object.freeze(cfg.substations || []),
    ports, parks, farms, landmarks, tunnels, waterSystems, caves,
    ferryTerminals, trainStations, picnicSites, streets, streetCities,
    landPolygons: cfg.landPolygons || [], waterPolygons: cfg.waterPolygons || [],
    addressPlaques, compassSights, portals,
    project, unproject, unitsToKm, scale, distanceKm, placeByName, nearestPlace,
    groundHeightXZ, elevationLatLon, isLandXZ, isWaterLatLon, isProvinceLand,
    forestZoneAt: cfg.forestAt, forestZoneById, streetPoints, streetPointAt,
    streetBlockNumbers, streetAddressAt, summary, ELEV_UNITS_PER_M,
    unitsPerDegLat: units, cosLat0,
  });
}
