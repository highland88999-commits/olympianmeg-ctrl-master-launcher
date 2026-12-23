// lib/british-columbia/true-size.js — British Columbia Layer 0+1+2+3+4+5:
// REM register plotted on true-size landmass/terrain with
// scale-to-fit zoom (Merlin, Dec 22-23 2026). This true version
// overwrites the compressed/cluttered /british-columbia route;
// this adapter feeds the shared TrueSizeProvincePage/Scene with
// BC's researched geography (lib/british-columbia/geography.js)
// plus the Layer 0 register (lib/rem/bc-register.js: REM 115
// verbatim + 46 official patches = all 161 municipalities).

import {
  BC_BOUNDS, BC_PLACES, BC_FOREST_ZONES, BC_PORTALS, placeByName,
  elevationLatLon, isBcLandLatLon, isWaterLatLon, forestZoneAt,
} from './geography.js';
import { BC_REGISTER, BC_REGISTER_META } from '../rem/bc-register.js';
import { BC_WATER } from './water.js';
import { BC_ROADS } from './roads.js';
import { BC_RAIL } from './rail.js';
import { BC_CROSSINGS } from './crossings.js';
import { BC_UTILITIES } from './utilities.js';
import { BC_BUILT } from './built.js';
import { BC_NATURE } from './nature.js';
import { BC_AIRPORT_LAYER } from './airports.js';
import { BC_LIFE } from './life.js';
import { BC_PLACEMENT_SUMMARY, withBcPlacement } from '../rem/bc-placement.js';
import { BC_WRAP_SURFACES, bcWrapSummary } from './wraps.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

function bcCrossingsLayer() {
  const C = BC_CROSSINGS;
  const markers = [];
  for (const b of C.highwayBridges) {
    const [a, z] = b.path;
    markers.push({ lat: (a[0] + z[0]) / 2, lon: (a[1] + z[1]) / 2, w: 14, d: Math.max(14, b.lengthM), h: 7, color: '#d8dee6', wrap: 'bridge-steel' });
  }
  for (const t of C.highwayTunnels) markers.push({ lat: t.path[0][0], lon: t.path[0][1], w: 22, d: 22, h: 10, color: '#5b4a68', wrap: 'tunnel-portal' });
  for (const t of C.ferryTerminals) markers.push({ lat: t.lat, lon: t.lon, w: 180, d: 90, h: 16, color: '#1d7fb8', wrap: 'ferry-terminal' });
  for (const p of C.portFacilities) markers.push({ lat: p.lat, lon: p.lon, w: 90, d: 60, h: 14, color: '#8a6d3b', wrap: 'port-containers' });
  const lines = [];
  for (const b of C.namedBridges) lines.push({ points: [[b.from.lat, b.from.lon], [b.to.lat, b.to.lon]], color: '#f5c542', lift: 26, wrap: 'named-bridge-line' });
  for (const r of C.ferryRoutes) lines.push({ points: C.routePath(r), color: '#39c2d7', lift: 4, opacity: 0.55, wrap: 'ferry-route' });
  const labels = [];
  for (const b of C.namedBridges) labels.push({ lat: (b.from.lat + b.to.lat) / 2, lon: (b.from.lon + b.to.lon) / 2, text: b.name, sub: b.kind, priority: 88, lift: 60 });
  for (const t of C.namedTunnels) labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: `${t.kind} tunnel · ${t.lengthKm} km`, priority: 84, lift: 50 });
  for (const t of C.ferryTerminals) labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: t.routes || t.kind, priority: 80, lift: 60 });
  for (const p of C.namedPorts) labels.push({ lat: p.lat, lon: p.lon, text: p.name, sub: 'port', priority: 86, lift: 70 });
  const movers = C.ferryRoutes.map((r) => {
    const pts = C.routePath(r);
    const km = C.pathKm(pts);
    return { points: pts, speedKmh: Math.max(8, km / Math.max(0.2, (r.crossingMin || 60) / 60)), w: 32, d: 150, h: 22, lift: 12, color: '#eaf6ff', wrap: 'ferry-hull', label: r.name, sub: `${r.operator} · modelled sailing, not live`, maxAlt: 500000 };
  });
  return { id: 'crossings', color: '#39c2d7', markers, lines, labels, movers };
}

function bcUtilitiesLayer() {
  const U = BC_UTILITIES;
  const markers = [];
  for (const g of U.generating) markers.push({ lat: g.lat, lon: g.lon, w: 220, d: 140, h: 42, color: '#f5c542', wrap: 'generating-dam' });
  for (const d of U.storageDams) markers.push({ lat: d.lat, lon: d.lon, w: 260, d: 60, h: 36, color: '#b8c4c9', wrap: 'storage-dam' });
  for (const s of U.substations) markers.push({ lat: s.lat, lon: s.lon, w: 120, d: 90, h: 18, color: '#e86a92', wrap: 'substation' });
  for (const w of U.waterFacilities) markers.push({ lat: w.lat, lon: w.lon, w: 150, d: 110, h: 20, color: '#2e9db8', wrap: 'water-facility' });
  for (const u of U.underground) markers.push({ lat: u.lat, lon: u.lon, w: 90, d: 90, h: 14, lift: -70, color: '#7a5c3e', wrap: 'underground-rock' });
  const lines = [];
  for (const c of U.corridors) lines.push({ points: c.points.map((p) => [p.lat, p.lon]), color: c.voltageKv >= 500 ? '#ffdf6b' : c.voltageKv >= 230 ? '#f5c542' : '#d9a441', lift: 55, opacity: 0.8, wrap: 'transmission-line' });
  for (const p of U.modelledPipes) lines.push({ points: p.points.map((q) => [q.lat, q.lon]), color: '#39c2d7', lift: -45, opacity: 0.7, wrap: 'pipe-line' });
  const labels = [];
  for (const g of U.generating) labels.push({ lat: g.lat, lon: g.lon, text: g.name, sub: `${g.mw.toLocaleString()} MW · ${g.operator}`, priority: g.priority || 80, lift: 90 });
  for (const s of U.substations) labels.push({ lat: s.lat, lon: s.lon, text: `${s.name} Substation`, sub: `${s.voltagesKv.join('/')} kV`, priority: s.priority || 70, lift: 60 });
  for (const w of U.waterFacilities) labels.push({ lat: w.lat, lon: w.lon, text: w.name, sub: w.kind, priority: w.priority || 66, lift: 60 });
  for (const u of U.underground) labels.push({ lat: u.lat, lon: u.lon, text: u.name, sub: 'underground', priority: u.priority || 64, lift: 40 });
  return { id: 'utilities', color: '#f5c542', markers, lines, labels, movers: [] };
}

function bcBuiltLayer() {
  const B = BC_BUILT;
  const markers = [];
  for (const l of B.landmarks) markers.push({ lat: l.lat, lon: l.lon, w: 60, d: 60, h: l.heightM || 40, color: '#e8e4d8', wrap: 'landmark-stone' });
  for (const t of B.tallestTowers) markers.push({ lat: t.lat, lon: t.lon, w: 42, d: 42, h: t.heightM, color: '#c9d2d9', wrap: 'tower-windows' });
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (const c of B.clusters) {
    const n = Math.min(260, Math.round(c.buildings / 16));
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd()) * c.radiusM;
      const h = Math.max(6, Math.min(c.maxHeightM, 7 + Math.pow(rnd(), 3) * c.maxHeightM));
      markers.push({ lat: c.lat + (Math.cos(ang) * rad) / 111320, lon: c.lon + (Math.sin(ang) * rad) / (111320 * Math.cos(c.lat * Math.PI / 180)), w: 16 + rnd() * 26, d: 16 + rnd() * 26, h, color: h > 60 ? '#c9d2d9' : h > 20 ? '#d8cfc0' : '#e6ddcb', wrap: 'cluster-buildings' });
    }
  }
  const labels = [];
  for (const l of B.landmarks) labels.push({ lat: l.lat, lon: l.lon, text: l.name, sub: l.address || l.kind, priority: 90, lift: (l.heightM || 40) + 30 });
  for (const t of B.tallestTowers) labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: `${t.heightM} m`, priority: 92, lift: t.heightM + 30 });
  for (const c of B.clusters) labels.push({ lat: c.lat, lon: c.lon, text: c.place, sub: `${c.buildings.toLocaleString()} modelled buildings`, priority: 60 + c.tier * 6, lift: c.maxHeightM + 60 });
  return { id: 'built', color: '#e8e4d8', markers, lines: [], labels, movers: [] };
}

function bcNatureLayer() {
  const N = BC_NATURE;
  const markers = [];
  for (const p of N.parks) markers.push({ lat: p.lat, lon: p.lon, w: Math.min(60000, p.radiusM * 1.4), d: Math.min(60000, p.radiusM * 1.4), h: 6, lift: 2, color: '#2f7d4f', wrap: 'park-canopy' });
  for (const f of N.farms) markers.push({ lat: f.lat, lon: f.lon, w: 9000, d: 9000, h: 5, lift: 2, color: (f.palette && f.palette[0]) || '#7fae4c', wrap: 'farm-rows' });
  for (const z of N.forests) markers.push({ lat: z.lat, lon: z.lon, w: 14000, d: 14000, h: (z.heightM && z.heightM[1]) || 30, color: z.tint || '#3d6b3a', wrap: 'forest-canopy' });
  for (const s of N.picnicSites) {
    const n = Math.min(40, s.tablesMax || s.tables || 6);
    for (let i = 0; i < n; i++) markers.push({ lat: s.lat + ((i % 8) - 3.5) * 0.00012, lon: s.lon + (Math.floor(i / 8) - 2) * 0.00016, w: 1.8, d: 1.5, h: 0.75, color: '#8a5a33', wrap: 'picnic-wood' });
  }
  const labels = [];
  for (const p of N.parks) labels.push({ lat: p.lat, lon: p.lon, text: p.name, sub: `${p.areaHa.toLocaleString()} ha · simplified disc, not surveyed boundary`, priority: 86, lift: 300 });
  for (const f of N.farms) labels.push({ lat: f.lat, lon: f.lon, text: f.name, sub: f.crop, priority: 72, lift: 200 });
  for (const z of N.forests) labels.push({ lat: z.lat, lon: z.lon, text: z.name, sub: z.trees, priority: 70, lift: 200 });
  for (const s of N.picnicSites) labels.push({ lat: s.lat, lon: s.lon, text: s.name, sub: s.exact ? `${s.tables} picnic tables (researched)` : `${s.tablesMin}–${s.tablesMax} picnic tables (labelled estimate)`, priority: 64, lift: 30 });
  return { id: 'nature', color: '#2f7d4f', markers, lines: [], labels, movers: [] };
}

function bcAirportsLayer() {
  const A = BC_AIRPORT_LAYER;
  const markers = [];
  const lines = [];
  const labels = [];
  for (const a of A.airports) {
    for (const r of a.runways || []) {
      const half = r.lengthM / 2;
      const rad = (r.headingDeg || 90) * Math.PI / 180;
      const dLat = Math.cos(rad) * half / 111320;
      const dLon = Math.sin(rad) * half / (111320 * Math.cos(a.lat * Math.PI / 180));
      lines.push({ points: [[a.lat - dLat, a.lon - dLon], [a.lat + dLat, a.lon + dLon]], color: '#eaf6ff', lift: 3, wrap: 'runway-centreline' });
      markers.push({ lat: a.lat, lon: a.lon, w: r.widthM || 45, d: r.lengthM, h: 1.2, heading: rad, color: '#3a4048', wrap: 'runway' });
    }
    markers.push({ lat: a.lat, lon: a.lon, w: a.type === 'large' ? 320 : 140, d: 90, h: a.type === 'large' ? 34 : 18, color: '#d8dee6', wrap: 'airport-terminal' });
    labels.push({ lat: a.lat, lon: a.lon, text: `${a.iata || a.icao} · ${a.name}`, sub: `longest runway ${a.longestRunwayM.toLocaleString()} m`, priority: a.type === 'large' ? 96 : a.type === 'regional' ? 84 : 70, lift: 120 });
  }
  const byCode = (code) => A.airportByCode(code) || A.externalGateways.find((g) => g.iata === code);
  const movers = [];
  for (const r of A.routes) {
    const from = byCode(r.from); const to = byCode(r.to);
    if (!from || !to) continue;
    const plane = A.planeById(r.planeId);
    lines.push({ points: [[from.lat, from.lon], [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2], [to.lat, to.lon]], color: '#7dd3fc', lift: r.cruiseAltM, opacity: 0.35, wrap: 'air-route' });
    movers.push({ points: [[from.lat, from.lon], [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2], [to.lat, to.lon]], speedKmh: r.cruiseKmh, w: plane ? plane.wingspanM : 36, d: plane ? plane.lengthM : 40, h: 6, lift: r.cruiseAltM, color: '#ffffff', wrap: 'aircraft', label: `${r.from} → ${r.to} · ${r.planeName}`, sub: `${r.cruiseKmh} km/h cruise · modelled, not live`, maxAlt: 1600000 });
  }
  return { id: 'airports', color: '#7dd3fc', markers, lines, labels, movers };
}

function bcLifeLayer() {
  const L = BC_LIFE;
  const markers = [];
  const labels = [];
  for (const p of L.peoplePlaces) markers.push({ lat: p.lat, lon: p.lon, w: 60 + p.tier * 40, d: 60 + p.tier * 40, h: 8 + p.tier * 4, color: '#e8b88a', wrap: 'people-cloth' });
  for (const a of L.animals) { markers.push({ lat: a.lat, lon: a.lon, w: 26, d: 12, h: 7, color: '#6b8e5a', wrap: 'animal-fur' }); labels.push({ lat: a.lat, lon: a.lon, text: a.species, sub: `${a.habitat} · habitat pattern, not tracked`, priority: 68, lift: 60 }); }
  for (const c of L.climateNormals) { const anchor = L.peoplePlaces.find((q) => c.place.startsWith(q.place)) || L.peoplePlaces[0]; labels.push({ lat: anchor.lat, lon: anchor.lon, text: c.place, sub: `Jan ${c.janMeanC}°C · Jul ${c.julMeanC}°C · normals, not live weather`, priority: 62, lift: 160 }); }
  const movers = [];
  for (const r of L.boatRoutes) movers.push({ points: [[r.from.lat, r.from.lon], [r.to.lat, r.to.lon]], speedKmh: r.speedKmh, w: 30, d: 150, h: 20, lift: 10, color: '#ffffff', wrap: 'vessel-hull', label: r.name, sub: `${r.speedKn} kn · modelled sailing, not live`, maxAlt: 600000 });
  return { id: 'life', color: '#e8b88a', markers, lines: [], labels, movers };
}

export const BC_TRUE_SIZE = withPopulationTraffic(Object.freeze({
  name: 'British Columbia',
  layerTitle: '1 unit = 1 metre · BC complete + REM connected',
  layerHeading: 'Layers 0–10 + Airports + REM: the whole province, alive and connected, on true-size terrain.',
  slug: 'british-columbia',
  accent: '#2dd4bf',
  bounds: BC_BOUNDS,
  spawnPlace: 'Vancouver',
  // Terrain flattening / nearest-town HUD use the researched
  // 31-place geography; register places plot as dots + labels.
  places: BC_PLACES,
  placeByName,
  forestZones: BC_FOREST_ZONES,
  forestZoneAt,
  elevationLatLon,
  isProvinceLand: isBcLandLatLon,
  isWaterLatLon,
  portals: BC_PORTALS,
  water: BC_WATER, // Layer 2: sea/lakes/rivers/waterfalls
  roads: BC_ROADS, // Layer 4: NRN highways/streets + modelled streetlights
  rail: BC_RAIL, // Layer 5: NRWN track/stations + modelled trains
  extraLayers: [bcCrossingsLayer(), bcUtilitiesLayer(), bcBuiltLayer(), bcNatureLayer(), bcAirportsLayer(), bcLifeLayer()],
  register: BC_REGISTER.map(withBcPlacement), // Layer 3 validated placement
  placementSummary: BC_PLACEMENT_SUMMARY,
  registerMeta: BC_REGISTER_META,
  wraps: BC_WRAP_SURFACES, // every layer texture-wrapped mirrored
  wrapSummary: bcWrapSummary(),
  introDescent: true, // Map Node world->you: fit BC, descend to spawn
  fitAltM: 1450000, // whole province on screen
}));
