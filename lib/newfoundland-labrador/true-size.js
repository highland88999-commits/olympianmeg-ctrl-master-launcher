// lib/newfoundland-labrador/true-size.js — Newfoundland and Labrador true-size mirror adapter
// (Dec 23 2026): Newfoundland and Labrador complete + REM connected on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. St. John's spawn.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { NEWFOUNDLAND_LABRADOR } from './geography.js';
import { NEWFOUNDLAND_LABRADOR_REGISTER, NEWFOUNDLAND_LABRADOR_REGISTER_META } from './register.js';
import { NEWFOUNDLAND_LABRADOR_PLACEMENT_SUMMARY, withPlacement } from './placement.js';
import { makeWaterLayer, makeRoadsLayer, makeRailLayer, crossingsLayer, utilitiesLayer, builtLayer, natureLayer, airportsLayer, lifeLayer, PROVINCE_WRAP_SURFACES, provinceWrapSummary } from '../provinces/true-size-layers.js';
import { NEWFOUNDLAND_LABRADOR_ROAD_NETWORK } from './roads-data.js';
import { NEWFOUNDLAND_LABRADOR_RAIL_NETWORK } from './rail-data.js';
import { NEWFOUNDLAND_LABRADOR_AIRPORTS } from './airports.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

const G = NEWFOUNDLAND_LABRADOR;
const meta = NEWFOUNDLAND_LABRADOR_REGISTER_META;
const PLACEMENT = NEWFOUNDLAND_LABRADOR_PLACEMENT_SUMMARY;
const WATER = makeWaterLayer(G, {
    seaPolygons: G.waterPolygons || [],
    seaAnchors: [
      { name: 'Atlantic Ocean', lat: 47.5, lon: -51.5, priority: 92 },
      { name: 'Labrador Sea', lat: 56.5, lon: -58.5, priority: 90 },
      { name: 'Gulf of St. Lawrence', lat: 48.5, lon: -61.5, priority: 88 },
      { name: 'Strait of Belle Isle', lat: 51.6, lon: -56.5, priority: 86 },
      { name: 'Bonavista Bay', lat: 48.6, lon: -53.6, priority: 80 },
      { name: 'Notre Dame Bay', lat: 49.55, lon: -54.85, priority: 80 },
      { name: 'White Bay', lat: 49.95, lon: -56.6, priority: 78 },
      { name: 'Hamilton Inlet', lat: 54.1, lon: -58.6, priority: 80 },
      { name: "Ungava Bay", lat: 59.3, lon: -66.5, priority: 78 },
      { name: 'Conception Bay', lat: 47.65, lon: -53.0, priority: 76 },
    ],
    waterfalls: [
      { name: 'Pissing Mare Falls (Western Brook Pond)', lat: 49.78, lon: -57.85, heightM: 350, priority: 88 },
      { name: 'Steady Brook Falls', lat: 48.98, lon: -57.92, heightM: 60, priority: 72 },
      { name: 'Rattling Brook Falls', lat: 49.55, lon: -56.35, heightM: 244, priority: 80 },
      { name: 'Southeast Brook Falls', lat: 49.55, lon: -57.7, heightM: 120, priority: 74 },
    ],
    lakeMeta: {
      'Smallwood Reservoir': { kind: 'reservoir', priority: 94, areaKm2: 6527, note: 'Churchill Falls reservoir' },
      'Grand Lake (Labrador)': { kind: 'natural', priority: 84, note: 'Churchill River widening' },
      'Grand Lake (Newfoundland)': { kind: 'natural', priority: 82, areaKm2: 543, note: 'largest lake on the island' },
      'Red Indian Lake': { kind: 'reservoir', priority: 80, note: 'Exploits hydro' },
      'Gander Lake': { kind: 'natural', priority: 80, areaKm2: 113, note: '' },
    },
    riverMeta: {
      'Churchill River': { lengthKm: 856, widthM: 900, outlet: 'Hamilton Inlet', priority: 96 },
      'Exploits River': { lengthKm: 246, widthM: 450, outlet: 'Bay of Exploits', priority: 88 },
      'Humber River': { lengthKm: 153, widthM: 400, outlet: 'Bay of Islands', priority: 86 },
      'Gander River': { lengthKm: 55, widthM: 300, outlet: 'Gander Bay', priority: 80 },
      'George River': { lengthKm: 563, widthM: 700, outlet: 'Ungava Bay', priority: 84 },
    },
  });
const ROADS = makeRoadsLayer(NEWFOUNDLAND_LABRADOR_ROAD_NETWORK, { '1': 98, '430': 92, '500': 92, '510': 90, '520': 82, '410': 84, '340': 82, '330': 82, '230': 82, '210': 82, '360': 82, '480': 80 });
const RAIL = makeRailLayer(NEWFOUNDLAND_LABRADOR_RAIL_NETWORK, [
    { name: 'Tshiuetin passenger (Labrador City–Schefferville)', kind: 'passenger', operator: 'Tshiuetin Rail Transportation Inc', subdivisions: [], speedKmh: 64, cars: 6, color: '#f5c542' },
    { name: 'QNS&L iron-ore freight', kind: 'freight', operator: 'Quebec North Shore and Labrador Railway Compagny', subdivisions: [], speedKmh: 64, cars: 120, color: '#d43d2a' },
    { name: 'Bloom Lake Railway freight', kind: 'freight', operator: 'Bloom Lake Railway', subdivisions: [], speedKmh: 40, cars: 80, color: '#2e7db8' },
    { name: 'Wabush Lake Railway', kind: 'freight', operator: 'Wabush Lake Railway Company', subdivisions: ['Wabush Lake'], speedKmh: 40, cars: 60, color: '#3a7d44' },
  ]);
const infoLines = [
  `Register: ${meta.registerTotal} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots), covering ${meta.officialTotal} official municipalities. Representative points + population (GeoNames vintage): GeoNames CA dump, CC BY 4.0. Footprint discs are population-tier symbols, not boundaries. Search, target-lock and FLY THERE work on every entry. ` + (meta.registerTotal > meta.officialTotal ? 'Register holds more entries than the official total — the extra REM-only entries are kept verbatim and flagged in their notes, not hidden.' : ''),
  `Terrain: island of Newfoundland + mainland Labrador at 1 unit = 1 metre, scale-to-fit zoom province to street — the largest Atlantic province, St. John's to Torngat. Mount Caubvick 1,652 m (Torngat, Labrador–Quebec boundary; alternate figure 1,646 m flagged), island high The Cabox 814 m, Gros Morne 806 m. Coast simplified researched geometry through real anchors with peninsula bumps so coastal towns plot on land, elevation interpolated — a labelled mirror model, not a surveyed DEM. Register note: 42 REM + 233 official patches = 275 entries covering 274 official municipalities (3 cities, 266 towns, 5 Inuit community governments); REM entry Dildo is not in the current official incorporated list — kept verbatim and flagged. Other frames cite 276/277 municipalities; the 274 list used here is named in the evidence ledger.`,
  `Layer 2 water: Atlantic + Labrador Sea + Gulf of St. Lawrence + Strait of Belle Isle, Churchill River 856 km, Smallwood Reservoir, Exploits/Humber/Gander rivers, Pissing Mare Falls ~350 m. Lake shorelines simplified ellipses, river widths representative true metres, waterfall heights researched approximate.`,
`Water plotted: ${WATER.summary.seaAnchors} named seas/bays, ${WATER.summary.lakes} lakes (${WATER.summary.reservoirs} reservoirs) at researched surface elevations, ${WATER.summary.rivers} rivers, ${WATER.summary.waterfalls} waterfalls. HUD names the water under screen centre.`,
`Layer 3 placement validation: ${PLACEMENT.inside}/${PLACEMENT.total} register points inside the province land polygon, ${PLACEMENT.corrected} corrected to the nearest in-polygon point${PLACEMENT.worstCorrection ? ` (worst ${PLACEMENT.worstCorrection}, ${(PLACEMENT.worstCorrectionM / 1000).toFixed(1)} km)` : ''}. Basis labelled honestly: ${PLACEMENT.basis}. Signposts name + REM type on every entry.`,
`Layer 4 roads: ${ROADS.summary.routes} numbered routes, ${ROADS.summary.highwayKm.toLocaleString()} km of highway centreline + ${ROADS.summary.streets} named streets in ${ROADS.summary.streetCities} communities (${ROADS.summary.streetKm} km) from Statistics Canada National Road Network (Open Government Licence – Canada), simplified 320 m / 10 m, widths representative by class (freeway 22 m … local 8 m). NRN is relative-position mapping data, not survey. Streetlights modelled at true spec heights/spacings (local 7.6 m/37 m … freeway 11 m/60 m staggered), highways lit near towns.`,
`Layer 5 rail: ${RAIL.summary.trackKm.toLocaleString()} km of track (${RAIL.summary.mainKm.toLocaleString()} km main) + ${RAIL.summary.stations} stations from the National Railway Network FEB2020 extract (Open Government Licence – Canada) — operators ${RAIL.summary.operators.join(', ')}. Trains modelled at true speeds (passenger 97 km/h, freight 64, shortline 40), never live.`,
  `Layer 5 rail: island Newfoundland Railway abandoned 1988 — honest none operating on the island, no island trains drawn. Labrador rail only from NRWN FEB2020: QNS&L iron-ore, Tshiuetin passenger Labrador City–Schefferville, Bloom Lake + Wabush Lake railways. Trains modelled at true speeds, never live.`,
  `Layer 6 crossings: Sir Robert Bond Bridge, Churchill River Bridge at Muskrat Falls, Humber/Exploits/Gander river bridges; honest none for major road tunnels — NL has none drawn. Ferries Marine Atlantic Port aux Basques + Argentia seasonal, Blanc-Sablon–St. Barbe, Bell Island, Fogo/Change Islands, coastal Labrador; ports St. John's to Voisey's Bay. Movers modelled, not live.`,
  `Layer 7 utilities: Churchill Falls 5,428 MW + Muskrat Falls 824 MW + Bay d'Espoir 613 MW (604 MW in some sources, flagged) + Cat Arm 134 + Holyrood thermal 490; Twin Falls 225 MW labelled non-operating. Labrador-Island Link + Maritime Link corridors modelled. Underground mines Voisey's Bay to Bell Island + Churchill Falls powerhouse 300 m down. Corridors modelled, not surveyed.`,
  `Layer 8 built: Signal Hill/Cabot Tower, Cape Spear easternmost Canada, L'Anse aux Meadows UNESCO, Basilica, Fogo Island Inn, Battle Harbour; modelled building clusters sized by place tier (labelled modelled counts); address plaques on curated streets with representative ranges — NRN carries no address ranges, labelled representative, never surveyed.`,
  `Layer 9 nature: Gros Morne + Terra Nova + Torngat 960,000 ha + Mealy Mountains, Mistaken Point fossils, Witless Bay puffins; park discs are simplified area-equivalent circles, not surveyed boundaries. Codroy/Humber valley farms, boreal + tundra zones named. Picnic tables true 1.8 m, counts labelled estimates.`,
  `Airports: St. John's YYT longest runway 2,591 m, Gander YQX 3,109 m, Goose Bay YYR 3,368 m at true length, Deer Lake, Stephenville, Wabush, coastal Labrador strips; modelled routes to Halifax, Toronto, Montreal + coastal Twin Otter at true cruise speeds/sizes — not live, not timetables, not navigation data.`,
  `Layer 10 life: puffins + humpbacks Witless Bay, moose central, caribou Mealy, polar bears Torngat coast, iceberg alley — habitat patterns, not tracked animals. Climate normals St. John's to Nain labelled, not live weather. Modelled traffic Trans-Canada + Trans-Labrador at posted-class speeds, modelled vessels — never live positions.`,
  `Texture wraps: every layer surface carries a mirrored texture wrap from the shared 60-surface inventory (catalog art for sea/tunnel-portal/underground/landmark, procedural rest, dashed symbol centrelines), mirrored in every edge, light animating on wraps, no magenta, zero bare materials — proven by the wraps test.`,
  `REM connected: REM orb opens the full 275 register (42 REM originals gold incl. flagged Dildo + 233 official patches cyan), type filter, search, tap target-lock at true position, FLY THERE. Map Node pattern on open data — no Google runtime, telemetry or keys; MAP SEARCH is REM's cross-check link only.`,
`Built counts: modelled building clusters + ${G.addressPlaques.length} address plaques on ${G.streets.length} curated streets in ${G.streetCities.length} communities.`,
`Nature counts: ${G.parks.length} parks, ${G.farms.length} farm regions, ${G.forestZones.length} forest zones, ${G.picnicSites.length} picnic sites.`,
];

export const NEWFOUNDLAND_LABRADOR_TRUE_SIZE = withPopulationTraffic(Object.freeze({
  name: 'Newfoundland and Labrador',
  layerTitle: '1 unit = 1 metre · Newfoundland and Labrador complete + REM connected',
  layerHeading: 'Layers 0–10 + Airports + REM: the whole province, alive and connected, on true-size terrain.',
  slug: 'newfoundland-labrador',
  accent: '#fb923c',
  bounds: G.bounds,
  spawnPlace: G.spawnPlace,
  places: G.places,
  placeByName: G.placeByName,
  forestZones: G.forestZones,
  forestZoneAt: G.forestZoneAt,
  elevationLatLon: G.elevationLatLon,
  isProvinceLand: G.isProvinceLand,
  isWaterLatLon: G.isWaterLatLon,
  portals: G.portals,
  infoLines,
  water: WATER,
  roads: ROADS,
  rail: RAIL,
  extraLayers: [crossingsLayer(G, { ferrySpeedKmh: 28 }), utilitiesLayer(G, { underground: [
    { name: "Voisey's Bay nickel mine", lat: 56.33, lon: -62.1, note: 'nickel mine · underground/open pit' },
    { name: 'Labrador City iron mines', lat: 52.95, lon: -66.92, note: 'iron ore · open pit + underground' },
    { name: 'Buchans mine', lat: 48.82, lon: -56.87, note: 'historic zinc-lead-copper · underground' },
    { name: 'St. Lawrence fluorspar mine', lat: 46.92, lon: -55.4, note: 'fluorspar · underground' },
    { name: 'Bell Island iron mines', lat: 47.65, lon: -52.95, note: 'undersea iron workings · underground' },
    { name: 'Churchill Falls powerhouse', lat: 53.53, lon: -64.02, note: 'underground powerhouse 300 m below surface' },
    { name: 'Duck Pond mine', lat: 48.65, lon: -56.5, note: 'copper-zinc · underground' },
    { name: 'Rambler mine', lat: 49.95, lon: -56.18, note: 'copper-gold · underground' },
  ] }), builtLayer(G, {
    seed: 20261225,
    landmarkHeights: { 'Signal Hill / Cabot Tower': 20, 'Cape Spear Lighthouse': 14, "Basilica of St. John the Baptist": 46, 'The Rooms': 30, 'Point Amour Lighthouse': 33, 'Cape Bonavista Lighthouse': 14 },
    towers: [
      { name: 'Fortis Place (St. John\'s)', lat: 47.562, lon: -52.71, heightM: 55 },
      { name: 'Scotia Centre (St. John\'s)', lat: 47.561, lon: -52.712, heightM: 52 },
      { name: 'Delta St. John\'s', lat: 47.56, lon: -52.714, heightM: 48 },
    ],
  }), natureLayer(G, { parkAreasHa: {
    'Gros Morne National Park': 180500, 'Terra Nova National Park': 40000,
    'Torngat Mountains National Park': 960000, 'Mealy Mountains National Park Reserve': 1076000,
    "L'Anse aux Meadows National Historic Site": 800, 'Mistaken Point Ecological Reserve': 560,
    'Red Bay National Historic Site': 100, 'Signal Hill National Historic Site': 100,
    'Cape Spear National Historic Site': 65, 'Witless Bay Ecological Reserve': 170,
    'Salmonier Nature Park': 1500, 'Butter Pot Provincial Park': 2800,
    'Barachois Pond Provincial Park': 3500, 'Dildo Run Provincial Park': 330,
    'Notre Dame Provincial Park': 110, 'Pistolet Bay Provincial Park': 900,
    'Pinware River Provincial Park': 68, "Frenchman's Cove Provincial Park": 51,
  } }), airportsLayer(NEWFOUNDLAND_LABRADOR_AIRPORTS), lifeLayer(G, {
    animals: [
      { species: 'Atlantic puffin', habitat: 'Witless Bay', lat: 47.25, lon: -52.78 },
      { species: 'Humpback whale', habitat: 'Witless Bay / Avalon', lat: 47.3, lon: -52.6 },
      { species: 'Moose', habitat: 'central Newfoundland', lat: 48.9, lon: -55.7 },
      { species: 'Woodland caribou', habitat: 'Mealy Mountains', lat: 53.6, lon: -58.5 },
      { species: 'Polar bear', habitat: 'Torngat coast', lat: 58.8, lon: -63.5 },
      { species: 'Atlantic salmon', habitat: 'Exploits River', lat: 48.93, lon: -55.67 },
      { species: 'Northern cod', habitat: 'Grand Banks', lat: 46.8, lon: -52.8 },
      { species: 'Harp seal', habitat: 'Labrador coast', lat: 55.45, lon: -60.0 },
      { species: 'Icebergs (seasonal)', habitat: 'Iceberg Alley', lat: 49.65, lon: -54.7 },
    ],
    climateNormals: [
      { place: "St. John's", janMeanC: -4.5, julMeanC: 16.1 },
      { place: 'Corner Brook', janMeanC: -5.8, julMeanC: 17.8 },
      { place: 'Gander', janMeanC: -7.7, julMeanC: 16.9 },
      { place: 'Labrador City', janMeanC: -22.2, julMeanC: 13.4 },
      { place: 'Happy Valley-Goose Bay', janMeanC: -16.4, julMeanC: 16.4 },
      { place: 'Nain', janMeanC: -17.7, julMeanC: 10.6 },
    ],
    boatRoutes: [
      { name: 'MV Atlantic Vision (Port aux Basques–North Sydney)', from: { lat: 47.5667, lon: -59.15 }, to: { lat: 46.2167, lon: -60.25 }, speedKmh: 37, speedKn: 20 },
      { name: 'MV Kamutik W (coastal Labrador)', from: { lat: 53.32, lon: -60.32 }, to: { lat: 56.55, lon: -61.68 }, speedKmh: 26, speedKn: 14 },
      { name: 'MV Apollo (Blanc-Sablon–St. Barbe)', from: { lat: 51.4167, lon: -57.1167 }, to: { lat: 51.2, lon: -56.7667 }, speedKmh: 28, speedKn: 15 },
    ],
  })],
  register: NEWFOUNDLAND_LABRADOR_REGISTER.map(withPlacement),
  placementSummary: NEWFOUNDLAND_LABRADOR_PLACEMENT_SUMMARY,
  registerMeta: NEWFOUNDLAND_LABRADOR_REGISTER_META,
  wraps: PROVINCE_WRAP_SURFACES,
  wrapSummary: provinceWrapSummary(),
  introDescent: true,
  fitAltM: 1600000,
}));
