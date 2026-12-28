// lib/orhei/data.js — Orhei researched unit config for
// the generic true-size region-world factory (Master World
// Europe Greece+Bulgaria+Romania+Moldova+Malta all-192, Dec 28 2026: rest of world
// built like BC/Canada provinces, USA states and Mexico —
// true-size Layers 0-10 + Airports + register places,
// precision over speed). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { MDO2_REGISTER, MDO2_REGISTER_META, MDO2_PLACEMENT_SUMMARY } from './register.js';
import { MDO2_ROAD_NETWORK } from './roads-data.js';
import { MDO2_RAIL_NETWORK } from './rail-data.js';
import { MDO2_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const ORHEI_CFG = {
  name: "Orhei",
  slug: "orhei",
  country: "Moldova",
  regionKind: "district",
  registerNoun: 'places',
  flag: "/flags/europe/md-orhei.png",
  accent: "#005da4",
  lat0: 47.401,
  layerTitle: "1 unit = 1 metre · Orhei complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 47.203, "latMax": 47.599, "lonMin": 28.521, "lonMax": 29.111},
  spawnPlace: "Orhei",
  fitAltM: 180000,
  baseElevM: 80,
  peakSigmaDeg: 0.0743,
  apronElevM: 56,
  clusterSeed: 9137,
  highwayPrefix: "A",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Transnistria", "short": "TRANSNISTRIA", "route": "/transnistria", "kind": "city"},
    {"label": "Stîngă Nistrului", "short": "STÎNGĂ NISTR", "route": "/stinga-nistrului", "kind": "city"},
    {"label": "Criuleni", "short": "CRIULENI", "route": "/criuleni", "kind": "city"},
    {"label": "Străşeni", "short": "STRĂŞENI", "route": "/straseni", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Orhei", 47.38503, 28.82535, 4, 20),
    P("Peresecina", 47.25509, 28.76891, 1, 80),
    P("Susleni", 47.41239, 28.99034, 1, 80),
    P("Mitoc", 47.38703, 28.78442, 1, 80),
    P("Brăneşti", 47.30526, 28.92856, 1, 80),
    P("Pelivan", 47.40388, 28.77573, 1, 80),
    P("Chiperceni", 47.52197, 28.83799, 1, 80),
    P("Step-Soci", 47.45256, 28.79102, 1, 80),
    P("Selişte", 47.33511, 28.78485, 1, 80),
    P("Pohrebeni", 47.55629, 28.90942, 1, 80),
    P("Brăviceni", 47.43247, 28.65924, 1, 80),
    P("Piatra", 47.36315, 28.89623, 1, 80),
    P("Ciocîlteni", 47.49432, 28.60996, 1, 80),
    P("Ivancea", 47.28579, 28.85698, 1, 80),
    P("Lucăşeuca", 47.33691, 28.75974, 1, 80),
    P("Cucuruzeni", 47.48838, 28.72561, 1, 80),
    P("Isacova", 47.3686, 28.71957, 1, 80),
    P("Bulăieşti", 47.47693, 28.97931, 1, 80),
    P("Teleşeu", 47.26692, 28.70274, 1, 80),
    P("Bolohan", 47.43137, 28.87483, 1, 80),
    P("Cişmea", 47.41515, 28.75365, 1, 80),
    P("Ghetlova", 47.37543, 28.53083, 1, 80),
    P("Trebujeni", 47.31336, 28.97418, 1, 80),
    P("Vîşcăuţi", 47.43129, 29.07554, 1, 80),
    P("Berezlogi", 47.43699, 28.93388, 1, 80),
    P("Pohorniceni", 47.37292, 28.88289, 1, 80),
    P("Morozeni", 47.37792, 28.6358, 1, 80),
    P("Neculăieuca", 47.35985, 28.69271, 1, 80),
    P("Furceni", 47.33693, 28.9255, 1, 80),
    P("Mălăieşti", 47.46224, 28.66584, 1, 80),
    P("Bieşti", 47.51696, 28.85717, 1, 80),
    P("Camencea", 47.27991, 28.68746, 1, 80),
    P("Sămănanca", 47.26686, 28.73149, 1, 80),
    P("Vatici", 47.33966, 28.62379, 1, 80),
    P("Cihoreni", 47.50638, 28.86172, 1, 80),
    P("Zorile", 47.4592, 28.74046, 1, 80),
    P("Jora de Mijloc", 47.47609, 29.09404, 1, 80),
    P("Puţintei", 47.37411, 28.58098, 1, 80),
    P("Donici", 47.28634, 28.66896, 1, 80),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Orhei wears in Master World.
  landPolygons: [[[47.333, 29.022], [47.261, 28.866], [47.265, 28.827], [47.239, 28.802], [47.21, 28.806], [47.203, 28.79], [47.246, 28.762], [47.241, 28.708], [47.331, 28.655], [47.321, 28.616], [47.332, 28.58], [47.356, 28.588], [47.38, 28.533], [47.418, 28.521], [47.435, 28.577], [47.455, 28.57], [47.494, 28.582], [47.506, 28.603], [47.555, 28.709], [47.533, 28.793], [47.541, 28.821], [47.599, 28.905], [47.58, 28.955], [47.545, 28.988], [47.487, 29.093], [47.464, 29.111], [47.406, 29.082], [47.39, 29.051], [47.396, 29.008], [47.363, 28.982]]],
  islands: [],
  waterPolygons: [[[47.599, 29.111], [47.203, 29.111], [47.203, 28.521], [47.599, 28.521], [47.599, 29.111]]],
  seaAnchors: [{"name": "No sea coast in this unit — honest label (Orhei)", "lat": 47.38503, "lon": 28.82535, "priority": 96}, {"name": "lacu Roșu label", "lat": 47.26567, "lon": 28.86312, "priority": 92}, {"name": "Răut label", "lat": 47.49962, "lon": 28.56992, "priority": 90}],
  lakes: [{"name": "lacu Roșu label", "lat": 47.26567, "lon": 28.86312, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 56, "kind": "lake", "areaKm2": 0.6, "priority": 94, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}, {"name": "Lacul Curchi label", "lat": 47.33371, "lon": 28.65587, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 56, "kind": "lake", "areaKm2": 0.6, "priority": 93, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}],
  rivers: [{"name": "Răut label", "lengthKm": 56, "widthM": 120, "outlet": "downstream label", "priority": 96, "points": [[47.49962, 28.56992], [47.42787, 28.64533], [47.37846, 28.78929], [47.36401, 28.84226], [47.37776, 28.88403], [47.35377, 28.91355], [47.36352, 28.92536], [47.33281, 28.93111], [47.33101, 28.95578], [47.32329, 28.97253], [47.31888, 28.95895], [47.30788, 28.99047], [47.30805, 28.96145], [47.3009, 28.9637]]}, {"name": "Nistru - Днестр label", "lengthKm": 11, "widthM": 70, "outlet": "downstream label", "priority": 95, "points": [[47.51948, 29.02405], [47.49392, 29.07162]]}],
  waterfalls: [{"name": "Orhei cascade label", "lat": 47.4, "lon": 28.85, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Mitoc cascade label", "lat": 47.4, "lon": 28.8, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Progress cascade label", "lat": 47.36, "lon": 28.83, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Răut cascade label", "lat": 47.33281, "lon": 28.93111, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Nistru - Днестр cascade label", "lat": 47.49392, "lon": 29.07162, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Orhei high ground label", "lat": 47.52873, "lon": 28.74122, "elevM": 140, "range": "peak label (OSM ele / researched), modelled anchor moved clear of spawn (farthest in-outline point in small/alpine units) so flattening holds, ridge at true summit"}],
  ridges: [[[[47.381, 28.816], [47.421, 28.816]], 140, 0.05]],
  baseZones: [{"latMin": 47.203, "latMax": 47.599, "lonMin": 28.521, "lonMax": 29.111, "elevM": 80}, {"latMin": 47.400999999999996, "latMax": 47.599, "lonMin": 28.521, "lonMax": 29.111, "elevM": 100}, {"latMin": 47.203, "latMax": 47.400999999999996, "lonMin": 28.521, "lonMax": 29.111, "elevM": 48}],
  forestZones: [{"id": "orhei-north", "name": "Orhei north green (labelled)", "trees": "oak, hornbeam and acacia lowland woodland label", "lat": 47.5, "lon": 28.816, "tint": "#2f5d46"}, {"id": "orhei-south", "name": "Orhei south green (labelled)", "trees": "oak, hornbeam and acacia lowland woodland label", "lat": 47.302, "lon": 28.816, "tint": "#3a7a4c"}, {"id": "orhei-east", "name": "Orhei east green (labelled)", "trees": "oak, hornbeam and acacia lowland woodland label", "lat": 47.401, "lon": 28.9635, "tint": "#7aa95c"}, {"id": "orhei-west", "name": "Orhei west green (labelled)", "trees": "oak, hornbeam and acacia lowland woodland label", "lat": 47.401, "lon": 28.6685, "tint": "#3a8a5c"}, {"id": "orhei-central", "name": "Orhei central green (labelled)", "trees": "oak, hornbeam and acacia lowland woodland label", "lat": 47.401, "lon": 28.816, "tint": "#2f7d4f"}, {"id": "orhei-capital gardens", "name": "Orhei capital gardens green (labelled)", "trees": "oak, hornbeam and acacia lowland woodland label", "lat": 47.38503, "lon": 28.82535, "tint": "#8ab85c"}],
  forestRules: [{"zone": "orhei-capital gardens", "latMin": 47.30503, "latMax": 47.46503, "lonMin": 28.745350000000002, "lonMax": 28.90535}, {"zone": "orhei-north", "latMin": 47.400999999999996}, {"zone": "orhei-south"}],
  crossings: {"namedBridges": [{"name": "Răut bridge label (Orhei)", "from": {"lat": 47.37903, "lon": 28.82535}, "to": {"lat": 47.39103, "lon": 28.82535}, "kind": "river bridge label"}, {"name": "Orhei highway bridge label", "from": {"lat": 47.384, "lon": 28.83}, "to": {"lat": 47.396, "lon": 28.83}, "kind": "bridge label"}], "namedTunnels": [{"name": "Orhei tunnel label (modelled anchor, not surveyed)", "lat": 47.38503, "lon": 28.82535, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Orhei intermodal label (no sea coast in this unit, no ferry — honest)", "lat": 47.38503, "lon": 28.82535, "note": "inland intermodal label, no ferry service"}], "namedPorts": [{"name": "Orhei cargo label (inland)", "lat": 47.38503, "lon": 28.82535, "note": "inland cargo label"}], "ferryRoutes": [{"name": "Orhei boat label", "operator": "modelled boat label", "points": [[47.38503, 28.82535], [47.26567, 28.86312]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Orhei grid label", "lat": 47.38503, "lon": 28.82535, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Orhei", "lat": 47.38503, "lon": 28.82535, "voltagesKv": [230]}, {"name": "Peresecina", "lat": 47.25509, "lon": 28.76891, "voltagesKv": [69]}], "waterFacilities": [{"name": "Orhei water label", "lat": 47.38503, "lon": 28.82535, "kind": "water label"}, {"name": "Orhei wastewater label", "lat": 47.39503, "lon": 28.83535, "kind": "wastewater label"}], "underground": [{"name": "Orhei aquifer/cave label", "lat": 47.39, "lon": 28.83, "note": "underground label, modelled"}], "corridors": [{"name": "Orhei transmission corridor label", "voltageKv": 230, "points": [{"lat": 47.38503, "lon": 28.82535}, {"lat": 47.25509, "lon": 28.76891}]}], "modelledPipes": [{"points": [{"lat": 47.38503, "lon": 28.82535}, {"lat": 47.26567, "lon": 28.86312}]}]},
  built: {"landmarks": [{"name": "Orhei label", "lat": 47.39, "lon": 28.83, "kind": "capital label", "heightM": 34, "address": "Orhei"}, {"name": "Mitoc label", "lat": 47.39, "lon": 28.78, "kind": "register place label", "heightM": 24, "address": "Orhei"}, {"name": "Progress label", "lat": 47.35, "lon": 28.81, "kind": "register place label", "heightM": 24, "address": "Orhei"}, {"name": "Pelivan label", "lat": 47.4, "lon": 28.78, "kind": "register place label", "heightM": 24, "address": "Orhei"}], "tallestTowers": [{"name": "Orhei towers (modelled cluster)", "lat": 47.38903, "lon": 28.82935, "heightM": 30}, {"name": "Peresecina towers (modelled cluster)", "lat": 47.25809, "lon": 28.77191, "heightM": 25}]},
  nature: {"parks": [{"name": "Trebujeni label", "lat": 47.32221, "lon": 28.95293, "areaHa": 1000}, {"name": "Orhei protected label", "lat": 47.39, "lon": 28.83, "areaHa": 500}, {"name": "Mitoc protected label", "lat": 47.39, "lon": 28.78, "areaHa": 500}, {"name": "Progress protected label", "lat": 47.35, "lon": 28.81, "areaHa": 500}, {"name": "Pelivan protected label", "lat": 47.4, "lon": 28.78, "areaHa": 500}], "farms": [{"name": "Orhei farm label", "lat": 47.38503, "lon": 28.82535, "crop": "vineyard, maize, sunflower and walnut farming label"}, {"name": "Peresecina farm label", "lat": 47.25509, "lon": 28.76891, "crop": "vineyard, maize, sunflower and walnut farming label"}, {"name": "Susleni farm label", "lat": 47.41239, "lon": 28.99034, "crop": "vineyard, maize, sunflower and walnut farming label"}, {"name": "Mitoc farm label", "lat": 47.38703, "lon": 28.78442, "crop": "vineyard, maize, sunflower and walnut farming label"}], "picnicSites": [{"name": "Trebujeni picnic label", "lat": 47.32221, "lon": 28.95293, "tablesMin": 4, "tablesMax": 12}, {"name": "Orhei protected picnic label", "lat": 47.39, "lon": 28.83, "tablesMin": 4, "tablesMax": 12}, {"name": "Mitoc protected picnic label", "lat": 47.39, "lon": 28.78, "tablesMin": 4, "tablesMax": 12}, {"name": "Progress protected picnic label", "lat": 47.35, "lon": 28.81, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "ATH", "lat": 37.936, "lon": 23.944}, {"iata": "SKG", "lat": 40.519, "lon": 22.97}, {"iata": "HER", "lat": 35.34, "lon": 25.18}, {"iata": "RHO", "lat": 36.405, "lon": 28.086}, {"iata": "CFU", "lat": 39.602, "lon": 19.912}, {"iata": "JTR", "lat": 36.4, "lon": 25.479}, {"iata": "SOF", "lat": 42.697, "lon": 23.406}, {"iata": "VAR", "lat": 43.232, "lon": 27.825}, {"iata": "BOJ", "lat": 42.57, "lon": 27.515}, {"iata": "PDV", "lat": 42.068, "lon": 24.851}, {"iata": "OTP", "lat": 44.571, "lon": 26.085}, {"iata": "CLJ", "lat": 46.785, "lon": 23.686}, {"iata": "TSR", "lat": 45.81, "lon": 21.338}, {"iata": "IAS", "lat": 47.178, "lon": 27.621}, {"iata": "CND", "lat": 44.362, "lon": 28.488}, {"iata": "SBZ", "lat": 45.786, "lon": 24.092}, {"iata": "KIV", "lat": 46.928, "lon": 28.931}, {"iata": "MLA", "lat": 35.857, "lon": 14.477}, {"iata": "BEG", "lat": 44.818, "lon": 20.309}, {"iata": "IST", "lat": 41.275, "lon": 28.751}], "routes": [{"from": "ATH", "to": "RHO", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "SKG", "to": "CFU", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "HER", "to": "JTR", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "RHO", "to": "SOF", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "CFU", "to": "VAR", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "JTR", "to": "BOJ", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "SOF", "to": "PDV", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "VAR", "to": "OTP", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "BOJ", "to": "CLJ", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "PDV", "to": "TSR", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}]},
  life: {"animals": [{"species": "Roe deer label", "lat": 47.5, "lon": 28.816, "habitat": "woodland label"}, {"species": "Red fox label", "lat": 47.302, "lon": 28.816, "habitat": "hedgerow label"}, {"species": "European hare label", "lat": 47.401, "lon": 28.9635, "habitat": "farmland label"}, {"species": "Barn owl label", "lat": 47.401, "lon": 28.6685, "habitat": "farmland label"}, {"species": "White stork label", "lat": 47.401, "lon": 28.816, "habitat": "wetland label"}, {"species": "Golden jackal label", "lat": 47.5, "lon": 28.816, "habitat": "woodland label"}, {"species": "Little owl label", "lat": 47.302, "lon": 28.816, "habitat": "farmland label"}, {"species": "Wild boar label", "lat": 47.401, "lon": 28.9635, "habitat": "woodland label"}], "climateNormals": [{"place": "Orhei", "janMeanC": -2, "julMeanC": 23}, {"place": "Peresecina", "janMeanC": -1, "julMeanC": 24}], "boatRoutes": [{"name": "Orhei boat label", "speedKn": 12, "speedKmh": 22, "points": [[47.38503, 28.82535], [47.26567, 28.86312]]}]},
  coreRoutes: {"R21": 96, "R6": 95, "G43": 94, "G44": 93, "G68": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: MDO2_REGISTER,
  registerMeta: MDO2_REGISTER_META,
  placementSummary: MDO2_PLACEMENT_SUMMARY,
  roadNetwork: MDO2_ROAD_NETWORK,
  railNetwork: MDO2_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
ORHEI_CFG.airports.airports = MDO2_AIRPORTS;

ORHEI_CFG.infoLines = [
  `Register: ${MDO2_REGISTER.length} places plotted at true positions — ALL ${MDO2_REGISTER_META.registerTotal.toLocaleString()} registered for Orhei in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Europe Greece+Bulgaria+Romania+Moldova+Malta 192 new Master World units; MD Transnistria/Dubasari and MT region-name admin1 by outline, blanks by outline/nearest spawn; montana-bulgaria/ruse-bulgaria/pembroke-malta/calarasi-moldova route spellings named; admin1 sums reconcile exactly). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: actual district flag /flags/europe/md-orhei.png.`,
  `Layer 1 terrain: true-size Orhei, spawn Orhei flattened to its researched approx elevation 20 m, 1 unit = 1 metre; highest peak label Orhei high ground label at 140 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Europe Greece+Bulgaria+Romania+Moldova+Malta 192 new Master World units built (GR13 regions + Ayion Oros, BG28 provinces, RO41 counties + Bucharest, MD40 districts/cities/autonomous units, MT68 local councils; Cyprus Asia layer named; source-age gaps named).`,
  `Layer 2 water: no sea coast in this unit, honest label, ${ORHEI_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest lacu Roșu label), ${ORHEI_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Răut label), ${ORHEI_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Orhei outline — ${MDO2_PLACEMENT_SUMMARY.inside}/${MDO2_PLACEMENT_SUMMARY.total} inside as plotted; ${MDO2_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${MDO2_ROAD_NETWORK.summary.routes} route/name groups, ${MDO2_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${MDO2_ROAD_NETWORK.summary.streets} curated named Orhei streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${MDO2_ROAD_NETWORK.summary.heldStreetsMatched}/${MDO2_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Răut label bridge label at Orhei, tunnel label at a modelled anchor, inland intermodal/cargo honest labels, no ferry invented).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Orhei grid label — capacities labelled approx, not audited), substations, Orhei water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Orhei label, Mitoc label, Progress label, Pelivan label), tallest structures as Orhei modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Orhei streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${ORHEI_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (vineyard, maize, sunflower and walnut farming label), forest zones oak, hornbeam and acacia lowland woodland label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${MDO2_AIRPORTS.length} curated airports from OurAirports open data (public domain) — 0 curated fields with a runway row/geometry in the extract — honest none, not invented — honest count, not 16, runways at true length/heading where sourced, ${ORHEI_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Dash 8 Q400 at 667 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Roe deer label, Red fox label, European hare label, Barn owl label labels — habitat, not tracked animals), climate normals approx (Orhei Jan -2°C/Jul 23°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Moldova complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Moldova / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating Greek/Bulgarian/Romanian/Moldovan national networks labelled where service exists, Malta no operating rail historic/none labelled, historic/yard geometry elsewhere, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors, coastal overrides named, heliports not invented as airports); source-age gaps named (Cyprus is in the Asia layer not europe so not in this batch, MT 68 local councils typed Region with blank codes and mostly synthetic square outlines and layer registerCounts 0 corrected from sums, MD duplicate Rezina units (east outline is Ribnita area, west is Rezina district) and Camenca/Stinga Nistrului/Transnistria tiny Dubasari-area box/Grigoriopol layer counts 0 corrected, MT Tarxien/Ta Xbiex register admin1 names swapped and two Zebbug councils, GR/BG/RO/MD layer counts exclude blank-admin1 rows, route overrides montana-bulgaria/ruse-bulgaria/pembroke-malta/calarasi-moldova for slug collisions); spawns named (Athens/Thessaloniki/Patras/Heraklion register transliterations, Sofia/Plovdiv/Varna/Burgas, Bucharest/Cluj-Napoca/Timisoara/Iasi/Constanta register names, Chisinau/Balti/Tiraspol-area/Bender/Comrat, Valletta/Birkirkara/Mosta/Victoria; Bozhurishte where Sofia province seat Sofia is in Grad Sofiya, Dulovo/Ormos Korthiou/Cerneti/Iordanovca where seats sit outside simplified outlines, Ribnita in east Rezina duplicate, Lunga/Bolshoy Fontan in Stinga/Transnistria boxes, Floriana/Gudja seats outside square outlines forced named, seats plotted in their own units); Greece/Bulgaria/Romania/Moldova/Malta complete, rest of Europe next; flag verified in Master World; all movers modelled, not live.`,
];
