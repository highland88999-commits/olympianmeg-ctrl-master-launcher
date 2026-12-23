// lib/british-columbia/crossings.js — BC Layer 6: bridges +
// tunnels + ferries + ports on the true-size world (Merlin,
// Dec 23 2026: "Next layer"). Data module only; scene wiring is
// the parent round's job.
//
// Real geometry, lawful open data (generated crossings-data.js by
// gen_bc_crossings.py, Open Government Licence - British Columbia):
// - MOT Road Structures (BMIS): all 7,778 records fetched; the
//   4,003 OPEN/IN USE bridges, 362 tunnels/snowsheds/underpasses
//   and 35 marine (ferry landing) structures keep geometry.
//   Culverts/retaining walls/sign bridges are counted, not drawn.
//   BMIS is provincial-highway structures only: municipal bridges
//   (Burrard, Granville…) are NOT in it — the researched named
//   bridges/tunnels/ports in geography.js stay the landmark set.
//   Duplicate BMIS rows are separate carriageways/spans.
// - BC Ports and Terminals: all 184 facilities (94 ports,
//   67 terminals, 15 harbours, 8 shipyards; DFO Small Craft
//   Harbours + Harbour Authorities + BC Ports Handbook lineage).
//   Canada Port Authorities in BC are only four (Vancouver Fraser,
//   Prince Rupert, Nanaimo, Port Alberni) — labelled as such.
//
// Ferries: BC Ferries' 25 designated routes (Coastal Ferry
// Services Contract route list) between terminals, plus the 14
// free provincial inland ferries (NOT BC Ferries — Ministry of
// Transportation highway ferries). Terminal anchors held in
// geography.js are reused; added terminals are approximate
// anchors (approx:true), never surveyed berths. Route paths are
// schematic legs through named channels/passes (via points on the
// major routes), not navigation tracks. Vessels are modelled at
// published service speeds, not live positions or timetables;
// crossingMin is the published/typical crossing time, approx on
// multi-stop loops. Lasqueti Island's passenger-only contracted
// service is not a designated route and is not modelled.

import { BC_CROSSINGS_DATA } from './crossings-data.js';
import {
  BC_BRIDGES, BC_TUNNELS, BC_FERRY_TERMINALS, BC_PORTS,
} from './geography.js';

const freeze = (o) => Object.freeze(o);

export const BC_CROSSINGS_SUMMARY = freeze({ ...BC_CROSSINGS_DATA.summary });
export const BC_HIGHWAY_BRIDGES = BC_CROSSINGS_DATA.bridges;
export const BC_MARINE_STRUCTURES = BC_CROSSINGS_DATA.marine;
export const BC_PORT_FACILITIES = BC_CROSSINGS_DATA.ports;

// BMIS "TUNNEL" mixes real road tunnels with snowsheds and
// cattle/pedestrian/wildlife underpasses — classify honestly.
export function bcTunnelClass(t) {
  const n = t.name.toUpperCase();
  if (/SHED/.test(n)) return 'snowshed';
  if (/PED|CATTLE|CTL|WILDLIFE|FARM|WEIGH|BCR|COAL/.test(n) || t.lengthM < 25) {
    return 'underpass';
  }
  return 'road-tunnel';
}
export const BC_HIGHWAY_TUNNELS = freeze(BC_CROSSINGS_DATA.tunnels.map(
  (t) => freeze({ ...t, cls: bcTunnelClass(t) })));
export const BC_TUNNEL_CLASS_COUNTS = freeze(BC_HIGHWAY_TUNNELS.reduce(
  (acc, t) => ({ ...acc, [t.cls]: (acc[t.cls] || 0) + 1 }), {}));

// Researched landmark sets held in geography.js (named, labelled).
export const BC_NAMED_BRIDGES = BC_BRIDGES;
export const BC_NAMED_TUNNELS = BC_TUNNELS;
export const BC_NAMED_PORTS = BC_PORTS;

export const BC_PORT_AUTHORITIES = freeze([
  'Vancouver Fraser Port Authority (Port of Vancouver)',
  'Prince Rupert Port Authority',
  'Nanaimo Port Authority',
  'Port Alberni Port Authority',
]);

// ---- Ferry terminals: held anchors + researched additions ------
const slug = (name) => name.toLowerCase()
  .replace(/ ferry terminal.*$/, '').replace(/ \(.*\)$/, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const HELD_ID = {
  'Tsawwassen Ferry Terminal': 'tsawwassen',
  'Swartz Bay Ferry Terminal': 'swartz-bay',
  'Horseshoe Bay Ferry Terminal': 'horseshoe-bay',
  'Departure Bay Ferry Terminal (Nanaimo)': 'departure-bay',
  'Duke Point Ferry Terminal (Nanaimo)': 'duke-point',
  'Langdale Ferry Terminal': 'langdale',
  'Earls Cove Ferry Terminal': 'earls-cove',
  'Saltery Bay Ferry Terminal': 'saltery-bay',
  'Powell River (Westview) Ferry Terminal': 'powell-river',
  'Comox (Little River) Ferry Terminal': 'comox',
  'Port Hardy (Bear Cove) Ferry Terminal': 'port-hardy',
  'Prince Rupert Ferry Terminal': 'prince-rupert',
  'Skidegate Ferry Terminal (Haida Gwaii)': 'skidegate',
  'Bella Bella (McLoughlin Bay) Ferry Terminal': 'bella-bella',
  'Bella Coola Ferry Terminal': 'bella-coola',
  'Crofton Ferry Terminal': 'crofton',
  'Vesuvius Bay Ferry Terminal (Salt Spring)': 'vesuvius',
  'Brentwood Bay Ferry Terminal': 'brentwood-bay',
  'Mill Bay Ferry Terminal': 'mill-bay',
  'Snug Cove Ferry Terminal (Bowen Island)': 'snug-cove',
  'Campbell River Ferry Terminal': 'campbell-river',
  'Balfour Ferry Terminal (Kootenay Lake)': 'balfour',
  'Kootenay Bay Ferry Terminal': 'kootenay-bay',
  'Shelter Bay Ferry Terminal (Upper Arrow Lake)': 'shelter-bay',
  'Galena Bay Ferry Terminal (Upper Arrow Lake)': 'galena-bay',
  'Francois Lake Ferry Terminal': 'francois-lake',
  'Southbank Ferry Terminal (Francois Lake)': 'southbank',
  'Needles Ferry (Lower Arrow Lake)': 'needles',
};
const added = (id, name, lat, lon, kind = 'coastal') => freeze({
  id, name, lat, lon, kind, approx: true, routes: '',
});
export const BC_FERRY_TERMINALS_ALL = freeze([
  ...BC_FERRY_TERMINALS.map((t) => freeze({
    id: HELD_ID[t.name] || slug(t.name), name: t.name,
    lat: t.lat, lon: t.lon, kind: t.kind, approx: false, routes: t.routes,
  })),
  // Southern Gulf Islands + minor coastal terminals
  added('fulford-harbour', 'Fulford Harbour Ferry Terminal (Salt Spring)', 48.77, -123.45),
  added('village-bay', 'Village Bay Ferry Terminal (Mayne Island)', 49.055, -123.685),
  added('sturdies-bay', 'Sturdies Bay Ferry Terminal (Galiano Island)', 48.88, -123.33),
  added('lyall-harbour', 'Lyall Harbour Ferry Terminal (Saturna Island)', 48.79, -123.18),
  added('otter-bay', 'Otter Bay Ferry Terminal (North Pender Island)', 48.79, -123.31),
  added('long-harbour', 'Long Harbour Ferry Terminal (Salt Spring)', 48.86, -123.47),
  added('keats-landing', 'Keats Landing (Keats Island, passenger only)', 49.40, -123.45),
  added('gambier-new-brighton', 'New Brighton (Gambier Island, passenger only)', 49.45, -123.50),
  added('blubber-bay', 'Blubber Bay Ferry Terminal (Texada Island)', 49.78, -124.58),
  added('nanaimo-harbour', 'Nanaimo Harbour Ferry Terminal', 49.165, -123.94),
  added('descanso-bay', 'Descanso Bay Ferry Terminal (Gabriola Island)', 49.155, -123.85),
  added('chemainus', 'Chemainus Ferry Terminal', 48.92, -123.72),
  added('thetis-preedy', 'Preedy Harbour Ferry Terminal (Thetis Island)', 48.98, -123.67),
  added('penelakut-telegraph', 'Telegraph Harbour Ferry Terminal (Penelakut Island)', 48.97, -123.655),
  added('buckley-bay', 'Buckley Bay Ferry Terminal', 49.53, -124.85),
  added('denman-west', 'Denman West Ferry Terminal (Denman Island)', 49.53, -124.80),
  added('gravelly-bay', 'Gravelly Bay Ferry Terminal (Denman Island East)', 49.57, -124.68),
  added('shingle-spit', 'Shingle Spit Ferry Terminal (Hornby Island)', 49.52, -124.63),
  added('quathiaski-cove', 'Quathiaski Cove Ferry Terminal (Quadra Island)', 50.03, -125.22),
  added('heriot-bay', 'Heriot Bay Ferry Terminal (Quadra Island)', 50.10, -125.22),
  added('whaletown', 'Whaletown Ferry Terminal (Cortes Island)', 50.11, -124.98),
  added('port-mcneill', 'Port McNeill Ferry Terminal', 50.59, -127.09),
  added('alert-bay', 'Alert Bay Ferry Terminal (Cormorant Island)', 50.58, -126.93),
  added('sointula', 'Sointula Ferry Terminal (Malcolm Island)', 50.63, -127.02),
  added('alliford-bay', 'Alliford Bay Ferry Terminal (Moresby Island)', 53.20, -132.00),
  added('ocean-falls', 'Ocean Falls Ferry Terminal', 52.35, -127.69),
  added('shearwater', 'Shearwater Ferry Terminal', 52.15, -128.08),
  added('klemtu', 'Klemtu Ferry Terminal', 52.59, -128.52),
  // Inland free-ferry landings (Ministry of Transportation)
  added('fauquier', 'Fauquier Ferry Landing (Lower Arrow Lake)', 49.87, -118.07, 'inland'),
  added('harrop', 'Harrop Cable Ferry Landing', 49.606, -117.06, 'inland'),
  added('glade', 'Glade Cable Ferry Landing', 49.435, -117.41, 'inland'),
  added('adams-lake', 'Adams Lake Cable Ferry Landing', 50.87, -119.595, 'inland'),
  added('barnston-island', 'Barnston Island Ferry Landing', 49.20, -122.68, 'inland'),
  added('big-bar', 'Big Bar Reaction Ferry Landing (Fraser River)', 51.32, -122.13, 'inland'),
  added('lytton', 'Lytton Reaction Ferry Landing (Fraser River)', 50.23, -121.58, 'inland'),
  added('little-fort', 'Little Fort Reaction Ferry Landing (North Thompson River)', 51.42, -120.20, 'inland'),
  added('mclure', 'McLure Reaction Ferry Landing (North Thompson River)', 51.02, -120.05, 'inland'),
  added('usk', 'Usk Reaction Ferry Landing (Skeena River)', 54.63, -128.40, 'inland'),
  added('arrow-park', 'Arrow Park Cable Ferry Landing (Lower Arrow Lake)', 49.68, -117.99, 'inland'),
]);
export const bcTerminalById = (id) => BC_FERRY_TERMINALS_ALL.find((t) => t.id === id) || null;

// ---- Vessel specs (published class figures, modelled service) --
// maxKnots is the published maximum/service figure named in the
// evidence ledger; serviceKmh is the modelled cruising speed.
export const BC_FERRY_VESSELS = freeze({
  spirit: freeze({ name: 'Spirit class (Spirit of BC / Spirit of Vancouver Island)', lengthM: 167.5, beamM: 27.1, vehicles: 358, passengers: 2100, maxKnots: 19.5, serviceKmh: 33 }),
  coastal: freeze({ name: 'Coastal class (Coastal Renaissance/Inspiration/Celebration)', lengthM: 160, beamM: 28.2, vehicles: 310, passengers: 1604, maxKnots: 23, serviceKmh: 33 }),
  cClass: freeze({ name: 'C class (Queen of Oak Bay / Surrey / Cowichan / Coquitlam / Alberni)', lengthM: 139.3, beamM: 27.6, vehicles: 362, passengers: 1466, maxKnots: 22, serviceKmh: 33 }),
  salish: freeze({ name: 'Salish class (Eagle/Orca/Raven/Heron)', lengthM: 107.2, beamM: 23.5, vehicles: 138, passengers: 600, maxKnots: 15.5, serviceKmh: 28.7 }),
  island: freeze({ name: 'Island class (diesel-electric hybrid)', lengthM: 80.8, beamM: 17, vehicles: 47, passengers: 300, maxKnots: 14, serviceKmh: 24 }),
  northern: freeze({ name: 'Northern Adventure / Northern Expedition', lengthM: 117, beamM: 20, vehicles: 87, passengers: 600, maxKnots: 20.5, serviceKmh: 33 }),
  minor: freeze({ name: 'Minor class representative (K/T/I class, e.g. Queen of Cumberland)', lengthM: 85, beamM: 18, vehicles: 85, passengers: 462, maxKnots: 12.5, serviceKmh: 20 }),
  osprey: freeze({ name: 'MV Osprey 2000 (Kootenay Lake, free)', lengthM: 71, beamM: 16, vehicles: 80, passengers: 250, maxKnots: 9, serviceKmh: 15 }),
  inlandFree: freeze({ name: 'Inland free-running ferry representative (Upper Arrow/Francois)', lengthM: 60, beamM: 15, vehicles: 52, passengers: 145, maxKnots: 8, serviceKmh: 13 }),
  cable: freeze({ name: 'Cable ferry representative (Harrop/Glade/Adams Lake/Arrow Park)', lengthM: 30, beamM: 10, vehicles: 24, passengers: 48, maxKnots: 4, serviceKmh: 6 }),
  reaction: freeze({ name: 'Reaction ferry representative (Big Bar/Lytton/Usk, river current)', lengthM: 18, beamM: 8, vehicles: 2, passengers: 12, maxKnots: 3, serviceKmh: 5 }),
});

// ---- Ferry routes between terminals -----------------------------
// via: schematic channel/pass waypoints between first/last stops.
const route = (id, routeNo, name, stops, vessel, crossingMin, extra = {}) => freeze({
  id, routeNo, name, stops: freeze(stops), vessel, crossingMin,
  operator: extra.operator || 'BC Ferries',
  kind: extra.kind || 'coastal', free: !!extra.free,
  via: freeze(extra.via || []), note: extra.note || '',
});
const INLAND = { operator: 'BC Ministry of Transportation (free inland ferry)', kind: 'inland', free: true };
export const BC_FERRY_ROUTES = freeze([
  route('route-1', 1, 'Route 1 · Tsawwassen – Swartz Bay', ['tsawwassen', 'swartz-bay'], 'spirit', 95,
    { via: [[48.95, -123.15], [48.86, -123.32]], note: 'via Active Pass; 24 nautical miles' }),
  route('route-2', 2, 'Route 2 · Horseshoe Bay – Departure Bay (Nanaimo)', ['horseshoe-bay', 'departure-bay'], 'coastal', 100,
    { via: [[49.35, -123.45], [49.30, -123.70]] }),
  route('route-3', 3, 'Route 3 · Horseshoe Bay – Langdale', ['horseshoe-bay', 'langdale'], 'cClass', 40,
    { via: [[49.42, -123.40]] }),
  route('route-4', 4, 'Route 4 · Swartz Bay – Fulford Harbour (Salt Spring)', ['swartz-bay', 'fulford-harbour'], 'minor', 35),
  route('route-5', 5, 'Route 5 · Swartz Bay – Southern Gulf Islands loop', ['swartz-bay', 'village-bay', 'sturdies-bay', 'lyall-harbour', 'otter-bay'], 'salish', 300,
    { note: 'multi-stop loop, order varies by sailing; crossing time approx for the loop' }),
  route('route-6', 6, 'Route 6 · Crofton – Vesuvius (Salt Spring)', ['crofton', 'vesuvius'], 'minor', 35),
  route('route-7', 7, 'Route 7 · Earls Cove – Saltery Bay', ['earls-cove', 'saltery-bay'], 'minor', 50),
  route('route-8', 8, 'Route 8 · Horseshoe Bay – Snug Cove (Bowen Island)', ['horseshoe-bay', 'snug-cove'], 'minor', 20),
  route('route-9', 9, 'Route 9 · Tsawwassen – Southern Gulf Islands', ['tsawwassen', 'long-harbour', 'village-bay', 'sturdies-bay', 'lyall-harbour', 'otter-bay'], 'salish', 300,
    { via: [[48.95, -123.20]], note: 'multi-stop, order varies by sailing; crossing time approx' }),
  route('route-10', 10, 'Route 10 · Port Hardy – Bella Bella – Klemtu – Prince Rupert (Inside Passage)', ['port-hardy', 'bella-bella', 'klemtu', 'prince-rupert'], 'northern', 900,
    { via: [[51.6, -127.9]], note: 'Inside Passage; ~15 h, seasonal schedule varies' }),
  route('route-11', 11, 'Route 11 · Prince Rupert – Skidegate (Haida Gwaii)', ['prince-rupert', 'skidegate'], 'northern', 420,
    { via: [[54.15, -131.3]], note: 'Hecate Strait crossing, ~7 h' }),
  route('route-12', 12, 'Route 12 · Brentwood Bay – Mill Bay', ['brentwood-bay', 'mill-bay'], 'minor', 25),
  route('route-13', 13, 'Route 13 · Langdale – Keats – Gambier (passenger only)', ['langdale', 'keats-landing', 'gambier-new-brighton'], 'minor', 40,
    { note: 'passenger-only water taxi service, no vehicles' }),
  route('route-17', 17, 'Route 17 · Comox (Little River) – Powell River (Westview)', ['comox', 'powell-river'], 'salish', 80,
    { via: [[49.75, -124.75]] }),
  route('route-18', 18, 'Route 18 · Powell River (Westview) – Blubber Bay (Texada)', ['powell-river', 'blubber-bay'], 'island', 40),
  route('route-19', 19, 'Route 19 · Nanaimo Harbour – Descanso Bay (Gabriola)', ['nanaimo-harbour', 'descanso-bay'], 'island', 20),
  route('route-20', 20, 'Route 20 · Chemainus – Thetis – Penelakut', ['chemainus', 'thetis-preedy', 'penelakut-telegraph'], 'minor', 60,
    { note: 'multi-stop; crossing time approx for the loop' }),
  route('route-21', 21, 'Route 21 · Buckley Bay – Denman West', ['buckley-bay', 'denman-west'], 'minor', 10),
  route('route-22', 22, 'Route 22 · Gravelly Bay (Denman East) – Shingle Spit (Hornby)', ['gravelly-bay', 'shingle-spit'], 'minor', 10),
  route('route-23', 23, 'Route 23 · Campbell River – Quathiaski Cove (Quadra)', ['campbell-river', 'quathiaski-cove'], 'island', 10),
  route('route-24', 24, 'Route 24 · Heriot Bay (Quadra) – Whaletown (Cortes)', ['heriot-bay', 'whaletown'], 'island', 45),
  route('route-25', 25, 'Route 25 · Port McNeill – Alert Bay – Sointula', ['port-mcneill', 'alert-bay', 'sointula'], 'island', 60,
    { note: 'multi-stop; crossing time approx for the loop' }),
  route('route-26', 26, 'Route 26 · Skidegate – Alliford Bay (Haida Gwaii)', ['skidegate', 'alliford-bay'], 'minor', 20),
  route('route-28', 28, 'Route 28 · Port Hardy – Ocean Falls – Shearwater – Bella Bella – Bella Coola (Central Coast)', ['port-hardy', 'ocean-falls', 'shearwater', 'bella-bella', 'bella-coola'], 'northern', 600,
    { via: [[51.6, -127.9]], note: 'Central Coast connector, seasonal; crossing time approx' }),
  route('route-30', 30, 'Route 30 · Tsawwassen – Duke Point (Nanaimo)', ['tsawwassen', 'duke-point'], 'coastal', 120,
    { via: [[49.05, -123.55], [49.12, -123.75]] }),
  // 14 free inland highway ferries (not BC Ferries)
  route('inland-kootenay-lake', null, 'Kootenay Lake Ferry · Balfour – Kootenay Bay (Hwy 3A, free)', ['balfour', 'kootenay-bay'], 'osprey', 35,
    { ...INLAND, note: 'longest free ferry in BC, ~9 km; MV Osprey 2000 + MV Balfour' }),
  route('inland-upper-arrow', null, 'Upper Arrow Lake Ferry · Shelter Bay – Galena Bay (Hwy 23, free)', ['shelter-bay', 'galena-bay'], 'inlandFree', 20, INLAND),
  route('inland-needles', null, 'Needles Ferry · Needles – Fauquier (Hwy 6, free)', ['needles', 'fauquier'], 'inlandFree', 10, INLAND),
  route('inland-francois-lake', null, 'Francois Lake Ferry · Francois Lake – Southbank (Hwy 35, free)', ['francois-lake', 'southbank'], 'inlandFree', 15, INLAND),
  route('inland-harrop', null, 'Harrop Cable Ferry (Hwy 3A, free)', ['harrop', 'harrop'], 'cable', 5,
    { ...INLAND, note: 'single landing anchor; crossing is to the opposite bank at Harrop/Procter' }),
  route('inland-glade', null, 'Glade Cable Ferry (free)', ['glade', 'glade'], 'cable', 3,
    { ...INLAND, note: 'single landing anchor; crossing is to the opposite bank' }),
  route('inland-adams-lake', null, 'Adams Lake Cable Ferry (free)', ['adams-lake', 'adams-lake'], 'cable', 6,
    { ...INLAND, note: 'single landing anchor; crossing is to the opposite bank' }),
  route('inland-barnston', null, 'Barnston Island Ferry (free)', ['barnston-island', 'barnston-island'], 'cable', 5,
    { ...INLAND, note: 'single landing anchor; Fraser River crossing to Barnston Island' }),
  route('inland-big-bar', null, 'Big Bar Reaction Ferry (Fraser River, free)', ['big-bar', 'big-bar'], 'reaction', 10,
    { ...INLAND, note: 'single landing anchor; reaction ferry across the Fraser River' }),
  route('inland-lytton', null, 'Lytton Reaction Ferry (Fraser River, free)', ['lytton', 'lytton'], 'reaction', 5,
    { ...INLAND, note: 'single landing anchor; reaction ferry across the Fraser River' }),
  route('inland-little-fort', null, 'Little Fort Reaction Ferry (North Thompson River, free)', ['little-fort', 'little-fort'], 'reaction', 5,
    { ...INLAND, note: 'single landing anchor; reaction ferry across the river' }),
  route('inland-mclure', null, 'McLure Reaction Ferry (North Thompson River, free)', ['mclure', 'mclure'], 'reaction', 5,
    { ...INLAND, note: 'single landing anchor; reaction ferry across the river' }),
  route('inland-usk', null, 'Usk Reaction Ferry (Skeena River, free)', ['usk', 'usk'], 'reaction', 10,
    { ...INLAND, note: 'single landing anchor; reaction ferry across the Skeena River' }),
  route('inland-arrow-park', null, 'Arrow Park Cable Ferry (Lower Arrow Lake, free)', ['arrow-park', 'arrow-park'], 'cable', 5,
    { ...INLAND, note: 'single landing anchor; crossing is to the opposite bank' }),
]);

const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
export function bcPathKm(path) {
  let km = 0;
  for (let i = 0; i < path.length - 1; i++) {
    km += Math.hypot((path[i + 1][0] - path[i][0]) * M_PER_DEG_LAT,
      (path[i + 1][1] - path[i][1]) * mPerDegLon(path[i][0])) / 1000;
  }
  return km;
}

/** Schematic route path: first stop, via points, remaining stops. */
export function bcFerryRoutePath(r) {
  const stops = r.stops.map((id) => bcTerminalById(id)).filter(Boolean);
  if (stops.length < 2) return [];
  const pts = [[stops[0].lat, stops[0].lon], ...r.via,
    ...stops.slice(1).map((t) => [t.lat, t.lon])];
  return pts;
}

/** Modelled ferry position: ping-pong at vessel service speed
 * along the schematic path (crossingMin stays the published
 * crossing time; coarse terminal anchors make short-leg
 * schematic distances differ from surveyed route lengths). */
export function bcFerryPosition(r, elapsedMin) {
  const path = bcFerryRoutePath(r);
  const totalKm = bcPathKm(path);
  if (!path.length || totalKm === 0) {
    const t = bcTerminalById(r.stops[0]);
    return t ? { lat: t.lat, lon: t.lon, km: 0, speedKmh: 0, headingDeg: 0 } : null;
  }
  const vessel = BC_FERRY_VESSELS[r.vessel];
  const oneWayMin = (totalKm / vessel.serviceKmh) * 60;
  const cycle = 2 * oneWayMin;
  const phase = ((elapsedMin % cycle) + cycle) % cycle;
  const frac = phase <= oneWayMin
    ? phase / oneWayMin : 2 - phase / oneWayMin;
  let target = frac * totalKm;
  for (let i = 0; i < path.length - 1; i++) {
    const segKm = bcPathKm([path[i], path[i + 1]]);
    if (target <= segKm || i === path.length - 2) {
      const f = segKm ? Math.min(1, target / segKm) : 0;
      const lat = path[i][0] + (path[i + 1][0] - path[i][0]) * f;
      const lon = path[i][1] + (path[i + 1][1] - path[i][1]) * f;
      const headingDeg = (Math.atan2(
        (path[i + 1][1] - path[i][1]) * mPerDegLon(lat),
        (path[i + 1][0] - path[i][0]) * M_PER_DEG_LAT) * 180) / Math.PI;
      return {
        lat, lon, km: totalKm,
        speedKmh: vessel.serviceKmh,
        headingDeg: phase <= oneWayMin ? headingDeg : headingDeg + 180,
      };
    }
    target -= segKm;
  }
  return null;
}

/** Label anchors: named bridges/tunnels/ports + major terminals. */
export function bcCrossingAnchors() {
  const anchors = [];
  for (const b of BC_NAMED_BRIDGES) {
    anchors.push({
      label: b.name, kind: 'bridge', priority: 88,
      lat: (b.from.lat + b.to.lat) / 2, lon: (b.from.lon + b.to.lon) / 2,
    });
  }
  for (const t of BC_NAMED_TUNNELS) {
    anchors.push({ label: t.name, kind: 'tunnel', priority: 82, lat: t.lat, lon: t.lon });
  }
  for (const p of BC_NAMED_PORTS) {
    anchors.push({ label: p.name, kind: 'port', priority: 86, lat: p.lat, lon: p.lon });
  }
  for (const t of BC_FERRY_TERMINALS_ALL) {
    anchors.push({
      label: t.name, kind: 'ferry-terminal',
      priority: t.kind === 'inland' ? 70 : 78, lat: t.lat, lon: t.lon,
    });
  }
  return anchors;
}

/** Nearest port facility to a point, or null beyond ~40 km. */
export function bcNearestPort(lat, lon) {
  let best = null;
  for (const p of BC_PORT_FACILITIES) {
    const d = Math.hypot((p.lat - lat) * M_PER_DEG_LAT,
      (p.lon - lon) * mPerDegLon(lat));
    if (!best || d < best.distM) best = { ...p, distM: Math.round(d) };
  }
  return best && best.distM <= 40000 ? best : null;
}

export const BC_CROSSINGS = freeze({
  summary: BC_CROSSINGS_SUMMARY,
  highwayBridges: BC_HIGHWAY_BRIDGES,
  highwayTunnels: BC_HIGHWAY_TUNNELS,
  tunnelClassCounts: BC_TUNNEL_CLASS_COUNTS,
  marineStructures: BC_MARINE_STRUCTURES,
  portFacilities: BC_PORT_FACILITIES,
  namedBridges: BC_NAMED_BRIDGES,
  namedTunnels: BC_NAMED_TUNNELS,
  namedPorts: BC_NAMED_PORTS,
  portAuthorities: BC_PORT_AUTHORITIES,
  ferryTerminals: BC_FERRY_TERMINALS_ALL,
  ferryRoutes: BC_FERRY_ROUTES,
  ferryVessels: BC_FERRY_VESSELS,
  terminalById: bcTerminalById,
  routePath: bcFerryRoutePath,
  ferryPosition: bcFerryPosition,
  anchors: bcCrossingAnchors,
  nearestPort: bcNearestPort,
  pathKm: bcPathKm,
});
