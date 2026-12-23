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
import { BC_PLACEMENT_SUMMARY, withBcPlacement } from '../rem/bc-placement.js';

function bcCrossingsLayer() {
  const C = BC_CROSSINGS;
  const markers = [];
  for (const b of C.highwayBridges) {
    const [a, z] = b.path;
    markers.push({ lat: (a[0] + z[0]) / 2, lon: (a[1] + z[1]) / 2, w: 14, d: Math.max(14, b.lengthM), h: 7, color: '#d8dee6' });
  }
  for (const t of C.highwayTunnels) markers.push({ lat: t.path[0][0], lon: t.path[0][1], w: 22, d: 22, h: 10, color: '#5b4a68' });
  for (const t of C.ferryTerminals) markers.push({ lat: t.lat, lon: t.lon, w: 180, d: 90, h: 16, color: '#1d7fb8' });
  for (const p of C.portFacilities) markers.push({ lat: p.lat, lon: p.lon, w: 90, d: 60, h: 14, color: '#8a6d3b' });
  const lines = [];
  for (const b of C.namedBridges) lines.push({ points: [[b.from.lat, b.from.lon], [b.to.lat, b.to.lon]], color: '#f5c542', lift: 26 });
  for (const r of C.ferryRoutes) lines.push({ points: C.routePath(r), color: '#39c2d7', lift: 4, opacity: 0.55 });
  const labels = [];
  for (const b of C.namedBridges) labels.push({ lat: (b.from.lat + b.to.lat) / 2, lon: (b.from.lon + b.to.lon) / 2, text: b.name, sub: b.kind, priority: 88, lift: 60 });
  for (const t of C.namedTunnels) labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: `${t.kind} tunnel · ${t.lengthKm} km`, priority: 84, lift: 50 });
  for (const t of C.ferryTerminals) labels.push({ lat: t.lat, lon: t.lon, text: t.name, sub: t.routes || t.kind, priority: 80, lift: 60 });
  for (const p of C.namedPorts) labels.push({ lat: p.lat, lon: p.lon, text: p.name, sub: 'port', priority: 86, lift: 70 });
  const movers = C.ferryRoutes.map((r) => {
    const pts = C.routePath(r);
    const km = C.pathKm(pts);
    return { points: pts, speedKmh: Math.max(8, km / Math.max(0.2, (r.crossingMin || 60) / 60)), w: 32, d: 150, h: 22, lift: 12, color: '#eaf6ff', label: r.name, sub: `${r.operator} · modelled sailing, not live`, maxAlt: 500000 };
  });
  return { id: 'crossings', color: '#39c2d7', markers, lines, labels, movers };
}

export const BC_TRUE_SIZE = Object.freeze({
  name: 'British Columbia',
  layerTitle: '1 unit = 1 metre · Layer 6 bridges + tunnels + ferries + ports',
  layerHeading: 'Layers 0–6: REM register, water, validated placement, roads, streetlights, rail, trains, bridges, tunnels, ferries and ports on true-size terrain.',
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
  extraLayers: [bcCrossingsLayer()],
  register: BC_REGISTER.map(withBcPlacement), // Layer 3 validated placement
  placementSummary: BC_PLACEMENT_SUMMARY,
  registerMeta: BC_REGISTER_META,
  introDescent: true, // Map Node world->you: fit BC, descend to spawn
  fitAltM: 1450000, // whole province on screen
});
