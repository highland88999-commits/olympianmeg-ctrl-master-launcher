// lib/prince-edward-island/true-size.js — Prince Edward Island true-size mirror adapter
// (Dec 23 2026): Prince Edward Island complete + REM connected on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. Charlottetown spawn.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { PRINCE_EDWARD_ISLAND } from './geography.js';
import { PRINCE_EDWARD_ISLAND_REGISTER, PRINCE_EDWARD_ISLAND_REGISTER_META } from './register.js';
import { PRINCE_EDWARD_ISLAND_PLACEMENT_SUMMARY, withPlacement } from './placement.js';
import { makeWaterLayer, makeRoadsLayer, crossingsLayer, utilitiesLayer, builtLayer, natureLayer, airportsLayer, lifeLayer, PROVINCE_WRAP_SURFACES, provinceWrapSummary } from '../provinces/true-size-layers.js';
import { PRINCE_EDWARD_ISLAND_ROAD_NETWORK } from './roads-data.js';
import { PRINCE_EDWARD_ISLAND_AIRPORTS } from './airports.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

const G = PRINCE_EDWARD_ISLAND;
const meta = PRINCE_EDWARD_ISLAND_REGISTER_META;
const PLACEMENT = PRINCE_EDWARD_ISLAND_PLACEMENT_SUMMARY;
const WATER = makeWaterLayer(G, {
    seaPolygons: G.waterPolygons || [],
    seaAnchors: [
      { name: 'Gulf of St. Lawrence', lat: 46.75, lon: -63.2, priority: 92 },
      { name: 'Northumberland Strait', lat: 46.0, lon: -63.4, priority: 90 },
      { name: 'Hillsborough Bay', lat: 46.13, lon: -63.08, priority: 82 },
      { name: 'Malpeque Bay', lat: 46.55, lon: -63.75, priority: 80 },
      { name: 'Bedeque Bay', lat: 46.33, lon: -63.87, priority: 78 },
      { name: 'Cardigan Bay', lat: 46.13, lon: -62.42, priority: 78 },
      { name: 'Egmont Bay', lat: 46.45, lon: -64.08, priority: 76 },
      { name: 'Cascumpec Bay', lat: 46.82, lon: -64.08, priority: 76 },
      { name: 'St. Peters Bay', lat: 46.46, lon: -62.55, priority: 76 },
      { name: 'Tracadie Bay', lat: 46.42, lon: -63.05, priority: 74 },
    ],
    waterfalls: [],
    lakeMeta: {},
    riverMeta: {
      'Hillsborough River': { lengthKm: 45, widthM: 350, outlet: 'Hillsborough Bay', priority: 86 },
      'Morell River': { lengthKm: 30, widthM: 150, outlet: 'St. Peters Bay', priority: 78 },
      'Dunk River': { lengthKm: 25, widthM: 140, outlet: 'Bedeque Bay', priority: 76 },
      'West River': { lengthKm: 30, widthM: 200, outlet: 'Northumberland Strait', priority: 78 },
    },
  });
const ROADS = makeRoadsLayer(PRINCE_EDWARD_ISLAND_ROAD_NETWORK, { '1': 98, '2': 96, '1A': 88, '3': 84, '4': 84, '6': 82, '11': 82, '12': 82, '14': 80, '16': 80 });
const infoLines = [
  `Register: ${meta.registerTotal} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots), covering ${meta.officialTotal} official municipalities. Representative points + population (GeoNames vintage): GeoNames CA dump, CC BY 4.0. Footprint discs are population-tier symbols, not boundaries. Search, target-lock and FLY THERE work on every entry. ` + (meta.registerTotal > meta.officialTotal ? 'Register holds more entries than the official total — the extra REM-only entries are kept verbatim and flagged in their notes, not hidden.' : ''),
  `Terrain: the whole island North Cape to East Point at 1 unit = 1 metre, scale-to-fit zoom island to street. Springton Peak 142 m is the high point — Canada's lowest provincial summit. Red sandstone coast simplified researched geometry through real anchors, elevation interpolated — a labelled mirror model, not a surveyed DEM. Smallest province, ~224 km tip to tip.`,
  `Layer 2 water: Gulf of St. Lawrence north, Northumberland Strait south, Hillsborough/Malpeque/Bedeque/Cardigan bays, Hillsborough + Morell + Dunk + West rivers, small ponds. Honest none for significant waterfalls — PEI has no notable falls, so none are drawn. Estuary shorelines simplified, river widths representative true metres.`,
`Water plotted: ${WATER.summary.seaAnchors} named seas/bays, ${WATER.summary.lakes} lakes (${WATER.summary.reservoirs} reservoirs) at researched surface elevations, ${WATER.summary.rivers} rivers, ${WATER.summary.waterfalls} waterfalls. HUD names the water under screen centre.`,
`Layer 3 placement validation: ${PLACEMENT.inside}/${PLACEMENT.total} register points inside the province land polygon, ${PLACEMENT.corrected} corrected to the nearest in-polygon point${PLACEMENT.worstCorrection ? ` (worst ${PLACEMENT.worstCorrection}, ${(PLACEMENT.worstCorrectionM / 1000).toFixed(1)} km)` : ''}. Basis labelled honestly: ${PLACEMENT.basis}. Signposts name + REM type on every entry.`,
`Layer 4 roads: ${ROADS.summary.routes} numbered routes, ${ROADS.summary.highwayKm.toLocaleString()} km of highway centreline + ${ROADS.summary.streets} named streets in ${ROADS.summary.streetCities} communities (${ROADS.summary.streetKm} km) from Statistics Canada National Road Network (Open Government Licence – Canada), simplified 320 m / 10 m, widths representative by class (freeway 22 m … local 8 m). NRN is relative-position mapping data, not survey. Streetlights modelled at true spec heights/spacings (local 7.6 m/37 m … freeway 11 m/60 m staggered), highways lit near towns.`,
  `Layer 5 rail — honest none: Prince Edward Island has no operating railway. The island railway was abandoned in 1989 and the National Railway Network extract confirms 0 track segments, 0 stations. No trains are drawn. The former rail lines live on as the Confederation Trail (~273 km tip to tip Tignish–Elmira, ~450 km with branches), labelled in nature/crossings instead of faked as rail.`,
  `Layer 6 crossings: Confederation Bridge 12.9 km (opened 31 May 1997, Borden-Carleton to Cape Jourimain NB, longest bridge over ice-covered water, 250 m main spans, 60 m navigation clearance) at true length, Hillsborough Bridge, North River Causeway; honest none for road tunnels — PEI has none. Ferries Wood Islands–Caribou + Souris–Magdalen Islands modelled, ports Charlottetown to North Lake. Movers modelled, not live.`,
  `Layer 7 utilities: Maritime Electric island grid, wind at East Point + Hermanville (~30 MW each) + North Cape, Charlottetown thermal standby, Summerside solar + storage; honest none for major hydro dams — PEI has no significant hydro. Imports from New Brunswick via subsea cables + bridge corridor modelled. Substations at host-place positions, water/wastewater researched. Corridors modelled, not surveyed.`,
  `Layer 8 built: Province House (Confederation birthplace 1864), Green Gables, St. Dunstan's Basilica 61 m, Confederation Centre, Point Prim + East Point lighthouses; modelled building clusters sized by place tier (labelled modelled counts); address plaques on curated streets with representative ranges — NRN carries no address ranges, labelled representative, never surveyed.`,
  `Layer 9 nature: PEI National Park Cavendish + Greenwich dunes, Basin Head singing sands, Confederation Trail on the old rail lines; park discs are simplified area-equivalent circles, not surveyed boundaries. Potato country, Malpeque oysters, hedgerow farmland + Acadian mixedwood zones. Picnic tables true 1.8 m, counts labelled estimates.`,
  `Airports: Charlottetown YYG runway 03/21 2,134 m at true length, Summerside former CFB, Souris small field; modelled routes to Halifax, Toronto, Montreal, Ottawa at true cruise speeds/sizes — not live, not timetables, not navigation data.`,
  `Layer 10 life: red foxes in hedgerows, piping plovers on Cavendish dunes, Malpeque oysters, North Lake bluefin tuna — habitat patterns, not tracked animals. Climate normals labelled, not live weather. Modelled traffic on Routes 1/2 at posted-class speeds, modelled ferries — never live positions.`,
  `Texture wraps: every layer surface carries a mirrored texture wrap from the shared 60-surface inventory (catalog art for sea/tunnel-portal/underground/landmark, procedural rest, dashed symbol centrelines), mirrored in every edge, light animating on wraps, no magenta, zero bare materials — proven by the wraps test.`,
  `REM connected: REM orb opens the full 57 register (29 REM originals gold + 28 official patches cyan), type filter, search, tap target-lock at true position, FLY THERE. Map Node pattern on open data — no Google runtime, telemetry or keys; MAP SEARCH is REM's cross-check link only.`,
`Built counts: modelled building clusters + ${G.addressPlaques.length} address plaques on ${G.streets.length} curated streets in ${G.streetCities.length} communities.`,
`Nature counts: ${G.parks.length} parks, ${G.farms.length} farm regions, ${G.forestZones.length} forest zones, ${G.picnicSites.length} picnic sites.`,
];

export const PRINCE_EDWARD_ISLAND_TRUE_SIZE = withPopulationTraffic(Object.freeze({
  name: 'Prince Edward Island',
  layerTitle: '1 unit = 1 metre · Prince Edward Island complete + REM connected',
  layerHeading: 'Layers 0–10 + Airports + REM: the whole province, alive and connected, on true-size terrain.',
  slug: 'prince-edward-island',
  accent: '#f472b6',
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
  extraLayers: [crossingsLayer(G, { ferrySpeedKmh: 22 }), utilitiesLayer(G, { underground: [
    { name: 'Confederation Bridge utility corridor', lat: 46.2, lon: -63.78, note: 'power + fibre corridor in bridge · underground/subsea' },
    { name: 'NB–PEI subsea power cables', lat: 46.18, lon: -63.82, note: 'subsea cables to New Brunswick · underground' },
  ] }), builtLayer(G, {
    seed: 20261224,
    landmarkHeights: { 'Province House National Historic Site': 24, "St. Dunstan's Basilica": 61, 'Confederation Centre of the Arts': 30, 'Point Prim Lighthouse': 18, 'East Point Lighthouse': 19, 'North Cape Lighthouse': 17 },
    towers: [
      { name: 'Holman Grand Hotel (Charlottetown)', lat: 46.234, lon: -63.127, heightM: 40 },
      { name: 'Delta Prince Edward (Charlottetown)', lat: 46.233, lon: -63.123, heightM: 38 },
    ],
  }), natureLayer(G, { parkAreasHa: {
    'Prince Edward Island National Park (Cavendish)': 1800, 'Prince Edward Island National Park (Greenwich)': 700,
    'Basin Head Provincial Park': 130, 'Brudenell River Provincial Park': 550,
    'Mill River Provincial Park': 180, 'Jacques Cartier Provincial Park': 140,
    'Cabot Beach Provincial Park': 280, 'Chelton Beach Provincial Park': 90,
    'Northumberland Provincial Park': 220, 'Argyle Shore Provincial Park': 60,
    'Bonshaw Hills Provincial Park': 240, 'Strathgartney Provincial Park': 130,
    "Kings Castle Provincial Park": 70, 'Panmure Island Provincial Park': 140,
    'Red Point Provincial Park': 110, 'Linkletter Provincial Park': 80,
    'Green Park Provincial Park': 100, 'Confederation Trail': 1200,
  } }), airportsLayer(PRINCE_EDWARD_ISLAND_AIRPORTS), lifeLayer(G, {
    animals: [
      { species: 'Red fox', habitat: 'hedgerow farmland', lat: 46.4, lon: -63.5 },
      { species: 'Piping plover', habitat: 'Cavendish dunes', lat: 46.49, lon: -63.38 },
      { species: 'American lobster', habitat: 'Northumberland Strait', lat: 46.05, lon: -63.3 },
      { species: 'Malpeque oyster', habitat: 'Malpeque Bay', lat: 46.55, lon: -63.75 },
      { species: 'Bluefin tuna', habitat: 'North Lake', lat: 46.46, lon: -62.03 },
      { species: 'Great blue heron', habitat: 'estuary wetlands', lat: 46.42, lon: -62.68 },
      { species: 'Bald eagle', habitat: 'Hillsborough River', lat: 46.35, lon: -63.08 },
      { species: 'Harbour seal', habitat: 'Cardigan Bay', lat: 46.13, lon: -62.42 },
    ],
    climateNormals: [
      { place: 'Charlottetown', janMeanC: -7.3, julMeanC: 18.8 },
      { place: 'Summerside', janMeanC: -7.6, julMeanC: 18.5 },
      { place: 'Souris', janMeanC: -6.8, julMeanC: 17.9 },
    ],
    boatRoutes: [
      { name: 'MV Confederation (Wood Islands–Caribou)', from: { lat: 45.95, lon: -62.75 }, to: { lat: 45.7333, lon: -62.6833 }, speedKmh: 26, speedKn: 14 },
      { name: 'CTMA ferry (Souris–Magdalen Islands)', from: { lat: 46.3553, lon: -62.2536 }, to: { lat: 47.3833, lon: -61.8667 }, speedKmh: 37, speedKn: 20 },
    ],
  })],
  register: PRINCE_EDWARD_ISLAND_REGISTER.map(withPlacement),
  placementSummary: PRINCE_EDWARD_ISLAND_PLACEMENT_SUMMARY,
  registerMeta: PRINCE_EDWARD_ISLAND_REGISTER_META,
  wraps: PROVINCE_WRAP_SURFACES,
  wrapSummary: provinceWrapSummary(),
  introDescent: true,
  fitAltM: 380000,
}));
