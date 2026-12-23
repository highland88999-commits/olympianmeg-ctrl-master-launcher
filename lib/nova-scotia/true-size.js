// lib/nova-scotia/true-size.js — Nova Scotia true-size mirror adapter
// (Dec 23 2026): Nova Scotia complete + REM connected on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. Halifax spawn.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { NOVA_SCOTIA } from './geography.js';
import { NOVA_SCOTIA_REGISTER, NOVA_SCOTIA_REGISTER_META } from './register.js';
import { NOVA_SCOTIA_PLACEMENT_SUMMARY, withPlacement } from './placement.js';
import { makeWaterLayer, makeRoadsLayer, makeRailLayer, crossingsLayer, utilitiesLayer, builtLayer, natureLayer, airportsLayer, lifeLayer, PROVINCE_WRAP_SURFACES, provinceWrapSummary } from '../provinces/true-size-layers.js';
import { NOVA_SCOTIA_ROAD_NETWORK } from './roads-data.js';
import { NOVA_SCOTIA_RAIL_NETWORK } from './rail-data.js';
import { NOVA_SCOTIA_AIRPORTS } from './airports.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

const G = NOVA_SCOTIA;
const meta = NOVA_SCOTIA_REGISTER_META;
const PLACEMENT = NOVA_SCOTIA_PLACEMENT_SUMMARY;
const WATER = makeWaterLayer(G, {
    seaPolygons: G.waterPolygons || [],
    seaAnchors: [
      { name: 'Atlantic Ocean', lat: 43.9, lon: -62.5, priority: 90 },
      { name: 'Bay of Fundy', lat: 45.0, lon: -65.9, priority: 92 },
      { name: 'Gulf of St. Lawrence', lat: 46.9, lon: -62.3, priority: 90 },
      { name: 'Northumberland Strait', lat: 46.05, lon: -63.3, priority: 86 },
      { name: 'Minas Basin', lat: 45.35, lon: -64.2, priority: 84 },
      { name: 'Cabot Strait', lat: 47.0, lon: -60.2, priority: 82 },
      { name: 'Scotian Shelf', lat: 43.6, lon: -61.5, priority: 78 },
      { name: 'Chedabucto Bay', lat: 45.55, lon: -61.0, priority: 76 },
      { name: "St. Margaret's Bay", lat: 44.55, lon: -64.05, priority: 74 },
      { name: 'Mahone Bay', lat: 44.42, lon: -64.25, priority: 74 },
    ],
    waterfalls: [
      { name: 'North River Falls', lat: 46.42, lon: -60.62, heightM: 32, priority: 80 },
      { name: 'Mary Ann Falls', lat: 46.72, lon: -60.42, heightM: 10, priority: 72 },
      { name: 'Beulach Ban Falls', lat: 46.88, lon: -60.72, heightM: 27, priority: 76 },
      { name: 'Egypt Falls', lat: 46.28, lon: -61.05, heightM: 25, priority: 74 },
      { name: 'Uisge Ban Falls', lat: 46.22, lon: -60.82, heightM: 16, priority: 72 },
      { name: 'Economy Falls', lat: 45.42, lon: -63.85, heightM: 19, priority: 72 },
      { name: 'Liscomb Falls', lat: 45.02, lon: -62.08, heightM: 8, priority: 66 },
      { name: 'Moose River Falls', lat: 45.28, lon: -63.05, heightM: 10, priority: 66 },
    ],
    lakeMeta: {
      "Bras d'Or Lake": { kind: 'saltwater inland sea', priority: 96, areaKm2: 1100, note: 'saltwater inland sea, ~1,100 km²' },
      'Lake Ainslie': { kind: 'natural', priority: 84, areaKm2: 57, note: 'largest natural freshwater lake in NS' },
      'Lake Rossignol': { kind: 'reservoir', priority: 82, areaKm2: 169, note: 'Mersey hydro reservoir' },
      'Grand Lake': { kind: 'natural', priority: 78, areaKm2: 42, note: 'Shubenacadie watershed' },
      'Pockwock Lake': { kind: 'reservoir', priority: 74, note: 'Halifax drinking-water source' },
      'Lake Major': { kind: 'reservoir', priority: 72, note: 'Dartmouth drinking-water source' },
    },
    riverMeta: {
      'Shubenacadie River': { lengthKm: 72, widthM: 400, outlet: 'Minas Basin', priority: 88 },
      'St. Marys River': { lengthKm: 96, widthM: 250, outlet: 'Atlantic Ocean', priority: 82 },
      'Margaree River': { lengthKm: 120, widthM: 220, outlet: 'Gulf of St. Lawrence', priority: 84 },
      'LaHave River': { lengthKm: 97, widthM: 300, outlet: 'Atlantic Ocean', priority: 82 },
      'Mersey River': { lengthKm: 90, widthM: 280, outlet: 'Atlantic Ocean', priority: 80 },
      'Annapolis River': { lengthKm: 85, widthM: 350, outlet: 'Bay of Fundy', priority: 82 },
      'Sackville River': { lengthKm: 40, widthM: 120, outlet: 'Bedford Basin', priority: 76 },
    },
  });
const ROADS = makeRoadsLayer(NOVA_SCOTIA_ROAD_NETWORK, { '101': 96, '102': 98, '103': 94, '104': 98, '105': 96, '107': 88, '1': 84, '3': 82, '7': 82, '2': 80 });
const RAIL = makeRailLayer(NOVA_SCOTIA_RAIL_NETWORK, [
    { name: 'VIA Ocean (Halifax–Montreal)', kind: 'passenger', operator: 'Canadian National', subdivisions: ['Bedford', 'Springhill'], speedKmh: 97, cars: 8, color: '#f5c542' },
    { name: 'CN freight (Halifax–Moncton)', kind: 'freight', operator: 'Canadian National', subdivisions: ['Bedford', 'Springhill'], speedKmh: 64, cars: 60, color: '#d43d2a' },
    { name: 'CBNS freight (Truro–Sydney)', kind: 'freight', operator: 'Cape Breton & Central Nova Scotia Railway', subdivisions: ['Hopewell', 'Sydney'], speedKmh: 40, cars: 30, color: '#2e7db8' },
    { name: 'Sydney Coal Railway', kind: 'freight', operator: 'Sydney Coal Railway', subdivisions: ['Victoria'], speedKmh: 40, cars: 25, color: '#3a3a3a' },
  ]);
const infoLines = [
  `Register: ${meta.registerTotal} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots), covering ${meta.officialTotal} official municipalities. Representative points + population (GeoNames vintage): GeoNames CA dump, CC BY 4.0. Footprint discs are population-tier symbols, not boundaries. Search, target-lock and FLY THERE work on every entry. ` + (meta.registerTotal > meta.officialTotal ? 'Register holds more entries than the official total — the extra REM-only entries are kept verbatim and flagged in their notes, not hidden.' : ''),
  `Terrain: Nova Scotia peninsula + Cape Breton Island + Sable Island at 1 unit = 1 metre, scale-to-fit zoom province to street. White Hill 535 m is the high point (Cape Breton Highlands; some sources say 533 m). Coastline is simplified researched geometry through real anchors, elevation interpolated between researched anchors — a labelled mirror model, not a surveyed DEM. ~5,400 lakes province-wide; the named researched set is plotted.`,
  `Layer 2 water: Atlantic Ocean, Bay of Fundy (world's highest tides, ~16 m at Burntcoat Head), Gulf of St. Lawrence, Northumberland Strait, Minas Basin, Cabot Strait, Scotian Shelf; Bras d'Or Lake saltwater inland sea ~1,100 km², Lake Ainslie, Lake Rossignol; Shubenacadie, St. Marys, Margaree, LaHave, Mersey, Annapolis rivers; 8 waterfalls at researched approximate heights. Lake shorelines are simplified ellipses, river widths representative true metres.`,
`Water plotted: ${WATER.summary.seaAnchors} named seas/bays, ${WATER.summary.lakes} lakes (${WATER.summary.reservoirs} reservoirs) at researched surface elevations, ${WATER.summary.rivers} rivers, ${WATER.summary.waterfalls} waterfalls. HUD names the water under screen centre.`,
`Layer 3 placement validation: ${PLACEMENT.inside}/${PLACEMENT.total} register points inside the province land polygon, ${PLACEMENT.corrected} corrected to the nearest in-polygon point${PLACEMENT.worstCorrection ? ` (worst ${PLACEMENT.worstCorrection}, ${(PLACEMENT.worstCorrectionM / 1000).toFixed(1)} km)` : ''}. Basis labelled honestly: ${PLACEMENT.basis}. Signposts name + REM type on every entry.`,
`Layer 4 roads: ${ROADS.summary.routes} numbered routes, ${ROADS.summary.highwayKm.toLocaleString()} km of highway centreline + ${ROADS.summary.streets} named streets in ${ROADS.summary.streetCities} communities (${ROADS.summary.streetKm} km) from Statistics Canada National Road Network (Open Government Licence – Canada), simplified 320 m / 10 m, widths representative by class (freeway 22 m … local 8 m). NRN is relative-position mapping data, not survey. Streetlights modelled at true spec heights/spacings (local 7.6 m/37 m … freeway 11 m/60 m staggered), highways lit near towns.`,
`Layer 5 rail: ${RAIL.summary.trackKm.toLocaleString()} km of track (${RAIL.summary.mainKm.toLocaleString()} km main) + ${RAIL.summary.stations} stations from the National Railway Network FEB2020 extract (Open Government Licence – Canada) — operators ${RAIL.summary.operators.join(', ')}. Trains modelled at true speeds (passenger 97 km/h, freight 64, shortline 40), never live.`,
  `Layer 6 crossings: Macdonald + MacKay harbour bridges, Canso Causeway (1,385 m, 1955), Seal Island + Barra Strait bridges, St. Peters Canal swing bridge; honest none for road tunnels — Nova Scotia has no major road tunnel (a Halifax harbour tunnel is proposed, not built, so it is not drawn). Ferries modelled at true-size hulls: Caribou–Wood Islands, North Sydney–Port aux Basques/Argentia, Yarmouth–Bar Harbor, Digby–Saint John, Halifax–Dartmouth, cable ferries. Ports Halifax to Louisbourg. Movers modelled, not live.`,
  `Layer 7 utilities: Nova Scotia Power fleet at researched nameplate MW — Lingan 607, Tufts Cove 462, Trenton 304, Wreck Cove hydro 212, Point Aconi 168, Point Tupper 150; Annapolis Royal tidal 20 MW labelled out of service since 2019, not counted as generating. Maritime Link corridor from Newfoundland modelled. Substations at host-place positions, water/wastewater plants researched, underground coal workings + Wreck Cove powerhouse + Citadel tunnels below grade. Corridors/pipes modelled, not surveyed.`,
  `Layer 8 built: Halifax Citadel, Peggy's Cove lighthouse, Old Town Lunenburg UNESCO, Grand-Pré, Fortress of Louisbourg, Joggins Fossil Cliffs, Fenwick Tower 98 m; modelled building clusters sized by place tier (labelled modelled counts, not a building census); address plaques on curated streets with representative ranges — NRN carries no address ranges, so ranges are labelled representative, never surveyed.`,
  `Layer 9 nature: Kejimkujik 40,400 ha, Cape Breton Highlands 94,800 ha, Sable Island wild horses; park discs are simplified area-equivalent circles, not surveyed boundaries. Annapolis Valley orchards, Oxford wild blueberries. Acadian Forest zones named with their trees. Picnic tables at true 1.8 m size; counts are labelled estimates where no exact count was researched.`,
  `Airports: Halifax Stanfield YHZ runways 05/23 3,200 m + 14/32 2,347 m at true length, Sydney YQY, Yarmouth YQI, CFB Greenwood + Shearwater, Port Hawkesbury; modelled routes to Toronto, Montreal, Ottawa, St. John's, Charlottetown, Boston at true cruise speeds/sizes — not live, not timetables, not navigation data.`,
  `Layer 10 life: people markers at researched places, right whales in Fundy, puffins at Bird Islands, Sable Island horses + grey seals, Highlands moose — habitat patterns, not tracked animals. Climate normals labelled, not live weather. Modelled traffic on Highways 101/102/103/104/105 at posted-class speeds, modelled vessels — never live positions.`,
  `Texture wraps: every layer surface carries a mirrored texture wrap from the shared 60-surface inventory (catalog art for sea/tunnel-portal/underground/landmark, procedural rest, dashed symbol centrelines for rivers/roads/rail/ferry/air/transmission/pipe lines), mirrored in every edge, light animating on wraps, no magenta, zero bare materials — proven by the wraps test.`,
  `REM connected: REM orb opens the full 49 register (45 REM originals gold + 4 official patches cyan), type filter, search, tap target-lock at true position, FLY THERE. Map Node pattern on open data — no Google runtime, telemetry or keys; MAP SEARCH is REM's cross-check link only.`,
`Built counts: modelled building clusters + ${G.addressPlaques.length} address plaques on ${G.streets.length} curated streets in ${G.streetCities.length} communities.`,
`Nature counts: ${G.parks.length} parks, ${G.farms.length} farm regions, ${G.forestZones.length} forest zones, ${G.picnicSites.length} picnic sites.`,
];

export const NOVA_SCOTIA_TRUE_SIZE = withPopulationTraffic(Object.freeze({
  name: 'Nova Scotia',
  layerTitle: '1 unit = 1 metre · Nova Scotia complete + REM connected',
  layerHeading: 'Layers 0–10 + Airports + REM: the whole province, alive and connected, on true-size terrain.',
  slug: 'nova-scotia',
  accent: '#38bdf8',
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
  extraLayers: [crossingsLayer(G, { ferrySpeedKmh: 18 }), utilitiesLayer(G, { underground: [
    { name: 'Sydney coal mines (undersea)', lat: 46.2, lon: -60.05, note: 'undersea coal workings · underground' },
    { name: 'Springhill coal mine', lat: 45.65, lon: -64.07, note: 'historic coal mine · underground' },
    { name: 'Stellarton coal mines', lat: 45.57, lon: -62.65, note: 'historic coal workings · underground' },
    { name: 'Donkin coal mine', lat: 46.17, lon: -59.85, note: 'undersea coal mine · underground' },
    { name: 'Wreck Cove powerhouse', lat: 46.53, lon: -60.44, note: 'underground powerhouse cavern' },
    { name: 'Halifax Citadel tunnels', lat: 44.6475, lon: -63.5803, note: 'fortress casemates + tunnels' },
    { name: 'River Hebert coal workings', lat: 45.72, lon: -64.38, note: 'historic coal · underground' },
  ] }), builtLayer(G, {
    seed: 20261223,
    landmarkHeights: { 'Halifax Citadel National Historic Site': 30, "Peggy's Cove Lighthouse": 15, 'Fortress of Louisbourg': 24, 'Cape Forchu Lighthouse': 23, 'Bluenose II': 39 },
    towers: [
      { name: 'Fenwick Tower (Halifax)', lat: 44.638, lon: -63.579, heightM: 98 },
      { name: 'Purdy\'s Wharf Tower 2 (Halifax)', lat: 44.652, lon: -63.572, heightM: 88 },
      { name: 'Maritime Centre (Halifax)', lat: 44.644, lon: -63.573, heightM: 78 },
      { name: 'Cogswell Tower (Halifax)', lat: 44.65, lon: -63.577, heightM: 74 },
      { name: '1809 Barrington (Halifax)', lat: 44.649, lon: -63.574, heightM: 66 },
    ],
  }), natureLayer(G, { parkAreasHa: {
    'Kejimkujik National Park': 40400, 'Cape Breton Highlands National Park': 94800,
    'Sable Island National Park Reserve': 3400, 'Kejimkujik Seaside': 2200,
    'Cape Chignecto Provincial Park': 4200, 'Blomidon Provincial Park': 187,
    'Five Islands Provincial Park': 400, 'Taylor Head Provincial Park': 950,
    'Dollar Lake Provincial Park': 1250, 'Porters Lake Provincial Park': 1900,
    'Laurie Provincial Park': 60, 'Graves Island Provincial Park': 39,
    'Rissers Beach Provincial Park': 163, 'Thomas Raddall Provincial Park': 640,
    'Ellenwood Lake Provincial Park': 145, 'Mira River Provincial Park': 223,
    'Caribou-Munroes Island Provincial Park': 200, 'Melmerby Beach Provincial Park': 90,
    'Pomquet Beach Provincial Park': 190, 'Battery Provincial Park': 160,
    'Whycocomagh Provincial Park': 108, 'Point Pleasant Park': 75, 'Shubie Park': 40,
  } }), airportsLayer(NOVA_SCOTIA_AIRPORTS), lifeLayer(G, {
    animals: [
      { species: 'North Atlantic right whale', habitat: 'Bay of Fundy', lat: 44.85, lon: -66.3 },
      { species: 'Humpback whale', habitat: 'Brier Island / Fundy', lat: 44.25, lon: -66.35 },
      { species: 'Atlantic puffin', habitat: 'Bird Islands, Cape Breton', lat: 46.42, lon: -60.35 },
      { species: 'Grey seal', habitat: 'Sable Island', lat: 43.93, lon: -59.92 },
      { species: 'Wild horses of Sable Island', habitat: 'Sable Island', lat: 43.94, lon: -60.0 },
      { species: 'Moose', habitat: 'Cape Breton Highlands', lat: 46.85, lon: -60.65 },
      { species: 'White-tailed deer', habitat: 'Acadian mixedwood', lat: 45.2, lon: -63.2 },
      { species: 'Bald eagle', habitat: 'Annapolis Valley', lat: 45.05, lon: -64.6 },
      { species: 'Atlantic salmon', habitat: 'Margaree River', lat: 46.5, lon: -61.05 },
      { species: 'American lobster', habitat: 'South Shore', lat: 43.6, lon: -65.3 },
    ],
    climateNormals: [
      { place: 'Halifax', janMeanC: -3.6, julMeanC: 19.1 },
      { place: 'Sydney', janMeanC: -5.9, julMeanC: 18.2 },
      { place: 'Yarmouth', janMeanC: -2.8, julMeanC: 17.4 },
      { place: 'Truro', janMeanC: -6.2, julMeanC: 19.8 },
    ],
    boatRoutes: [
      { name: 'MV Fundy Rose (Digby–Saint John)', from: { lat: 44.6228, lon: -65.7561 }, to: { lat: 45.2667, lon: -66.0667 }, speedKmh: 37, speedKn: 20 },
      { name: 'MV Confederation (Caribou–Wood Islands)', from: { lat: 45.7333, lon: -62.6833 }, to: { lat: 45.95, lon: -62.75 }, speedKmh: 26, speedKn: 14 },
      { name: 'The Cat (Yarmouth–Bar Harbor)', from: { lat: 43.8375, lon: -66.1174 }, to: { lat: 44.3876, lon: -68.2039 }, speedKmh: 67, speedKn: 36 },
      { name: 'Bluenose II (Lunenburg)', from: { lat: 44.3772, lon: -64.3108 }, to: { lat: 44.3, lon: -64.2 }, speedKmh: 20, speedKn: 11 },
    ],
  })],
  register: NOVA_SCOTIA_REGISTER.map(withPlacement),
  placementSummary: NOVA_SCOTIA_PLACEMENT_SUMMARY,
  registerMeta: NOVA_SCOTIA_REGISTER_META,
  wraps: PROVINCE_WRAP_SURFACES,
  wrapSummary: provinceWrapSummary(),
  introDescent: true,
  fitAltM: 700000,
}));
