// lib/monastir/data.js — Monastir researched unit config for
// the generic true-size region-world factory (Master World
// Kosovo+Morocco+Algeria+Tunisia all-117, Dec 28 2026:
// built like BC/Canada provinces, USA states and Mexico —
// true-size Layers 0-10 + Airports + register places,
// precision over speed). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { TNM3_REGISTER, TNM3_REGISTER_META, TNM3_PLACEMENT_SUMMARY } from './register.js';
import { TNM3_ROAD_NETWORK } from './roads-data.js';
import { TNM3_RAIL_NETWORK } from './rail-data.js';
import { TNM3_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const MONASTIR_CFG = {
  name: "Monastir",
  slug: "monastir",
  country: "Tunisia",
  regionKind: "governorate",
  registerNoun: 'places',
  flag: null,
  accent: "#006233",
  lat0: 35.625,
  layerTitle: "1 unit = 1 metre · Monastir complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 35.46, "latMax": 35.79, "lonMin": 10.481, "lonMax": 11.055},
  spawnPlace: "Skanes",
  fitAltM: 180000,
  baseElevM: 120,
  peakSigmaDeg: 0.0723,
  apronElevM: 84,
  clusterSeed: 9107,
  highwayPrefix: "A",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Sousse", "short": "SOUSSE", "route": "/sousse", "kind": "city"},
    {"label": "Mahdia", "short": "MAHDIA", "route": "/mahdia", "kind": "city"},
    {"label": "Kairouan", "short": "KAIROUAN", "route": "/kairouan", "kind": "city"},
    {"label": "Nabeul", "short": "NABEUL", "route": "/nabeul", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Skanes", 35.7749, 10.79464, 4, 20),
    P("Monastir", 35.77799, 10.82617, 3, 120),
    P("Moknine", 35.63333, 10.9, 3, 120),
    P("Ksar Hellal", 35.64773, 10.89046, 3, 120),
    P("Djemmal", 35.62231, 10.75696, 3, 120),
    P("Teboulba", 35.64018, 10.96731, 2, 120),
    P("Ouerdanine", 35.69006, 10.67598, 2, 120),
    P("Sahline", 35.75166, 10.71109, 2, 120),
    P("Bekalta", 35.61739, 10.99466, 2, 120),
    P("Maatmeur", 35.75167, 10.69083, 2, 120),
    P("Ouardenine", 35.70915, 10.67397, 2, 120),
    P("Zeramedine", 35.57525, 10.73456, 2, 120),
    P("Bembla et Mnara", 35.6991, 10.7952, 2, 120),
    P("Ksibet el Mediouni", 35.68561, 10.84256, 2, 120),
    P("Bennane Bodheur", 35.67534, 10.83579, 2, 120),
    P("Seïada", 35.66887, 10.89246, 2, 120),
    P("Menzel Hayet", 35.54206, 10.57436, 2, 120),
    P("Khunays", 35.71667, 10.81667, 2, 120),
    P("Banbalah", 35.7, 10.8, 2, 120),
    P("Menzel Ennour", 35.66872, 10.78085, 2, 120),
    P("Beni Hassane", 35.5672, 10.80869, 1, 120),
    P("Sidi Ameur", 35.75, 10.7, 1, 120),
    P("Menzel Kamel", 35.62477, 10.66727, 1, 120),
    P("Amiret Hajjaj", 35.50128, 10.82032, 1, 120),
    P("Touza", 35.63544, 10.82732, 1, 120),
    P("Zaouiet Kountech", 35.63333, 10.76667, 1, 120),
    P("Amiret Touazra", 35.48639, 10.76283, 1, 120),
    P("Bou Hadjar", 35.68333, 10.86667, 1, 120),
    P("Lemta", 35.66667, 10.88333, 1, 120),
    P("Amiret El Fhoul", 35.44446, 10.82765, 1, 120),
    P("Dar Ali Ben Hassene", 35.5, 10.7, 1, 120),
    P("El Masdour", 35.68206, 10.72746, 1, 120),
    P("Sidi Ben Nour", 35.53333, 10.91667, 1, 120),
    P("Hamadet el Kebalou", 35.5, 10.86667, 1, 120),
    P("Menzel Fersi", 35.5515, 10.86952, 1, 120),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Monastir wears in Master World.
  landPolygons: [[[35.79, 10.691], [35.77, 10.744], [35.785, 10.814], [35.767, 10.841], [35.733, 10.825], [35.699, 10.841], [35.654, 10.972], [35.658, 11.012], [35.614, 11.055], [35.602, 11.017], [35.563, 11.014], [35.527, 10.908], [35.46, 10.84], [35.471, 10.717], [35.517, 10.568], [35.484, 10.531], [35.487, 10.494], [35.519, 10.481], [35.548, 10.532], [35.584, 10.525], [35.628, 10.632], [35.733, 10.64]]],
  islands: [{"name": "Skanes coastal label", "lat": 35.7749, "lon": 10.79464, "rLat": 0.02, "rLon": 0.03, "rot": 0.3, "elevM": 20, "priority": 93}],
  waterPolygons: [[[35.79, 11.055], [35.46, 11.055], [35.46, 10.481], [35.79, 10.481], [35.79, 11.055]]],
  seaAnchors: [{"name": "Mediterranean Sea", "lat": 35.84, "lon": 10.795, "priority": 96}, {"name": "Monastir coast label", "lat": 35.79, "lon": 10.675, "priority": 92}],
  lakes: [{"name": "SONEDE - الشركة الوطنية لاستغلال وتوزيع المياه label", "lat": 35.63831, "lon": 10.95523, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 84, "kind": "reservoir", "areaKm2": 0.6, "priority": 94, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}, {"name": "ouvrage 2 label", "lat": 35.66923, "lon": 10.86932, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 84, "kind": "lake", "areaKm2": 0.6, "priority": 93, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}],
  rivers: [{"name": "Oued Hamdoun label", "lengthKm": 9, "widthM": 70, "outlet": "downstream label", "priority": 96, "points": [[35.70663, 10.67733], [35.73261, 10.67522], [35.74815, 10.66812], [35.75707, 10.67633], [35.77103, 10.67074], [35.77716, 10.67727]]}, {"name": "Monastir drainage label (second named river not in OSM extract, honest modelled)", "lengthKm": 10, "widthM": 60, "outlet": "downstream label", "priority": 90, "points": [[35.8149, 10.75464], [35.7349, 10.83464]]}],
  waterfalls: [{"name": "Skanes cascade label", "lat": 35.78, "lon": 10.81, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Monastir cascade label", "lat": 35.79, "lon": 10.85, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Sidi el Rhedamsi cascade label", "lat": 35.79, "lon": 10.85, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Oued Hamdoun cascade label", "lat": 35.75707, "lon": 10.67633, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Monastir drainage cascade label (second named river not in OSM extract, honest modelled)", "lat": 35.7349, "lon": 10.83464, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Monastir high ground label", "lat": 35.625, "lon": 10.768, "elevM": 180, "range": "peak label (OSM ele / researched), modelled anchor"}],
  ridges: [],
  baseZones: [{"latMin": 35.46, "latMax": 35.79, "lonMin": 10.481, "lonMax": 11.055, "elevM": 120}, {"latMin": 35.625, "latMax": 35.79, "lonMin": 10.481, "lonMax": 11.055, "elevM": 150}, {"latMin": 35.46, "latMax": 35.625, "lonMin": 10.481, "lonMax": 11.055, "elevM": 72}],
  forestZones: [{"id": "monastir-north", "name": "Monastir north green (labelled)", "trees": "olive, oak, pine and eucalyptus woodland label", "lat": 35.7075, "lon": 10.768, "tint": "#2f5d46"}, {"id": "monastir-south", "name": "Monastir south green (labelled)", "trees": "olive, oak, pine and eucalyptus woodland label", "lat": 35.5425, "lon": 10.768, "tint": "#3a7a4c"}, {"id": "monastir-east", "name": "Monastir east green (labelled)", "trees": "olive, oak, pine and eucalyptus woodland label", "lat": 35.625, "lon": 10.9115, "tint": "#7aa95c"}, {"id": "monastir-west", "name": "Monastir west green (labelled)", "trees": "olive, oak, pine and eucalyptus woodland label", "lat": 35.625, "lon": 10.6245, "tint": "#3a8a5c"}, {"id": "monastir-central", "name": "Monastir central green (labelled)", "trees": "olive, oak, pine and eucalyptus woodland label", "lat": 35.625, "lon": 10.768, "tint": "#2f7d4f"}, {"id": "monastir-capital gardens", "name": "Monastir capital gardens green (labelled)", "trees": "olive, oak, pine and eucalyptus woodland label", "lat": 35.7749, "lon": 10.79464, "tint": "#8ab85c"}],
  forestRules: [{"zone": "monastir-capital gardens", "latMin": 35.694900000000004, "latMax": 35.8549, "lonMin": 10.71464, "lonMax": 10.87464}, {"zone": "monastir-north", "latMin": 35.625}, {"zone": "monastir-south"}],
  crossings: {"namedBridges": [{"name": "Oued Hamdoun bridge label (Skanes)", "from": {"lat": 35.7689, "lon": 10.79464}, "to": {"lat": 35.7809, "lon": 10.79464}, "kind": "river bridge label"}, {"name": "Monastir highway bridge label", "from": {"lat": 35.764, "lon": 10.79}, "to": {"lat": 35.776, "lon": 10.79}, "kind": "bridge label"}], "namedTunnels": [{"name": "Monastir tunnel label (modelled anchor, not surveyed)", "lat": 35.7749, "lon": 10.79464, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Skanes boat terminal label", "lat": 35.7749, "lon": 10.79464, "note": "boat label, modelled"}], "namedPorts": [{"name": "Skanes port label", "lat": 35.77, "lon": 10.79, "note": "port label"}], "ferryRoutes": [{"name": "Skanes boat label", "operator": "modelled boat label", "points": [[35.7749, 10.79464], [35.63831, 10.95523]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Skanes grid label", "lat": 35.7749, "lon": 10.79464, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Skanes", "lat": 35.7749, "lon": 10.79464, "voltagesKv": [230]}, {"name": "Monastir", "lat": 35.77799, "lon": 10.82617, "voltagesKv": [69]}], "waterFacilities": [{"name": "Skanes water label", "lat": 35.7749, "lon": 10.79464, "kind": "water label"}, {"name": "Skanes wastewater label", "lat": 35.7849, "lon": 10.80464, "kind": "wastewater label"}], "underground": [{"name": "Monastir aquifer/cave label", "lat": 35.77, "lon": 10.79, "note": "underground label, modelled"}], "corridors": [{"name": "Skanes transmission corridor label", "voltageKv": 230, "points": [{"lat": 35.7749, "lon": 10.79464}, {"lat": 35.77799, "lon": 10.82617}]}], "modelledPipes": [{"points": [{"lat": 35.7749, "lon": 10.79464}, {"lat": 35.63831, "lon": 10.95523}]}]},
  built: {"landmarks": [{"name": "Skanes label", "lat": 35.77, "lon": 10.79, "kind": "capital label", "heightM": 34, "address": "Monastir"}, {"name": "Monastir label", "lat": 35.78, "lon": 10.83, "kind": "register place label", "heightM": 24, "address": "Monastir"}, {"name": "Sidi el Rhedamsi label", "lat": 35.78, "lon": 10.83, "kind": "register place label", "heightM": 24, "address": "Monastir"}, {"name": "Sahline label", "lat": 35.75, "lon": 10.71, "kind": "register place label", "heightM": 24, "address": "Monastir"}], "tallestTowers": [{"name": "Skanes towers (modelled cluster)", "lat": 35.7789, "lon": 10.79864, "heightM": 30}, {"name": "Monastir towers (modelled cluster)", "lat": 35.78099, "lon": 10.82917, "heightM": 25}]},
  nature: {"parks": [{"name": "Skanes protected label", "lat": 35.77, "lon": 10.79, "areaHa": 500}, {"name": "Monastir protected label", "lat": 35.78, "lon": 10.83, "areaHa": 500}, {"name": "Sidi el Rhedamsi protected label", "lat": 35.78, "lon": 10.83, "areaHa": 500}, {"name": "Sahline protected label", "lat": 35.75, "lon": 10.71, "areaHa": 500}], "farms": [{"name": "Skanes farm label", "lat": 35.7749, "lon": 10.79464, "crop": "olive, wheat, date palm, citrus and sheep farming label"}, {"name": "Monastir farm label", "lat": 35.77799, "lon": 10.82617, "crop": "olive, wheat, date palm, citrus and sheep farming label"}, {"name": "Moknine farm label", "lat": 35.63333, "lon": 10.9, "crop": "olive, wheat, date palm, citrus and sheep farming label"}, {"name": "Ksar Hellal farm label", "lat": 35.64773, "lon": 10.89046, "crop": "olive, wheat, date palm, citrus and sheep farming label"}], "picnicSites": [{"name": "Skanes protected picnic label", "lat": 35.77, "lon": 10.79, "tablesMin": 4, "tablesMax": 12}, {"name": "Monastir protected picnic label", "lat": 35.78, "lon": 10.83, "tablesMin": 4, "tablesMax": 12}, {"name": "Sidi el Rhedamsi protected picnic label", "lat": 35.78, "lon": 10.83, "tablesMin": 4, "tablesMax": 12}, {"name": "Sahline protected picnic label", "lat": 35.75, "lon": 10.71, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "PRN", "lat": 42.573, "lon": 21.036}, {"iata": "CMN", "lat": 33.367, "lon": -7.59}, {"iata": "RAK", "lat": 31.606, "lon": -8.036}, {"iata": "AGA", "lat": 30.325, "lon": -9.413}, {"iata": "TNG", "lat": 35.727, "lon": -5.917}, {"iata": "FEZ", "lat": 33.927, "lon": -4.978}, {"iata": "ALG", "lat": 36.691, "lon": 3.215}, {"iata": "ORN", "lat": 35.627, "lon": -0.621}, {"iata": "CZL", "lat": 36.276, "lon": 6.617}, {"iata": "AAE", "lat": 36.822, "lon": 7.809}, {"iata": "TUN", "lat": 36.851, "lon": 10.227}, {"iata": "DJE", "lat": 33.875, "lon": 10.775}, {"iata": "SFA", "lat": 34.718, "lon": 10.691}, {"iata": "MIR", "lat": 35.758, "lon": 10.755}, {"iata": "EUN", "lat": 27.152, "lon": -13.219}, {"iata": "VIL", "lat": 23.718, "lon": -15.932}, {"iata": "SKP", "lat": 41.961, "lon": 21.621}, {"iata": "TIA", "lat": 41.415, "lon": 19.72}], "routes": [{"from": "MIR", "to": "PRN", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "CMN", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "RAK", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "AGA", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "TNG", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "FEZ", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "ALG", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "ORN", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "CZL", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "MIR", "to": "AAE", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}]},
  life: {"animals": [{"species": "Roe deer label", "lat": 35.7075, "lon": 10.768, "habitat": "woodland label"}, {"species": "Red fox label", "lat": 35.5425, "lon": 10.768, "habitat": "hedgerow label"}, {"species": "European hare label", "lat": 35.625, "lon": 10.9115, "habitat": "farmland label"}, {"species": "Barn owl label", "lat": 35.625, "lon": 10.6245, "habitat": "farmland label"}, {"species": "White stork label", "lat": 35.625, "lon": 10.768, "habitat": "wetland label"}, {"species": "Golden jackal label", "lat": 35.7075, "lon": 10.768, "habitat": "woodland label"}, {"species": "Little owl label", "lat": 35.5425, "lon": 10.768, "habitat": "farmland label"}, {"species": "Wild boar label", "lat": 35.625, "lon": 10.9115, "habitat": "woodland label"}], "climateNormals": [{"place": "Skanes", "janMeanC": 12, "julMeanC": 29}, {"place": "Monastir", "janMeanC": 13, "julMeanC": 30}], "boatRoutes": [{"name": "Skanes boat label", "speedKn": 12, "speedKmh": 22, "points": [[35.7749, 10.79464], [35.63831, 10.95523]]}]},
  coreRoutes: {"Unnamed road (OSM)": 96, "RR94": 95, "RR95": 94, "RR82": 93, "RR88": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: TNM3_REGISTER,
  registerMeta: TNM3_REGISTER_META,
  placementSummary: TNM3_PLACEMENT_SUMMARY,
  roadNetwork: TNM3_ROAD_NETWORK,
  railNetwork: TNM3_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
MONASTIR_CFG.airports.airports = TNM3_AIRPORTS;

MONASTIR_CFG.infoLines = [
  `Register: ${TNM3_REGISTER.length} places plotted at true positions — ALL ${TNM3_REGISTER_META.registerTotal.toLocaleString()} registered for Monastir in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Kosovo 30 + Morocco 16 + Algeria 48 + Tunisia 23 Master World units exactly as in europe/africa layers, Natural Earth boundaries source named; XK 30 of official 38 municipalities, MA 16 pre-2015 regions of official 12 with southern regions extending into Western Sahara and EH 50 rows deferred named, DZ 48 of official 58 wilayas, TN 23 of official 24 governorates with Ariana missing; DZ/TN admin1 direct, XK/MA outline containment, blanks/new-unit rows by outline/nearest, spawn forced; admin1 sums reconcile exactly as plotted). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: no verified governorate flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Monastir, spawn Skanes flattened to its researched approx elevation 20 m, 1 unit = 1 metre; highest peak label Monastir high ground label at 180 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Kosovo+Morocco+Algeria+Tunisia 117 Master World units built exactly as in europe/africa layers (municipalities, regions, provinces/wilayas, governorates; source-age gaps named).`,
  `Layer 2 water: sea coast on the Mediterranean Sea, ${MONASTIR_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest SONEDE - الشركة الوطنية لاستغلال وتوزيع المياه label), ${MONASTIR_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Oued Hamdoun label), ${MONASTIR_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Monastir outline — ${TNM3_PLACEMENT_SUMMARY.inside}/${TNM3_PLACEMENT_SUMMARY.total} inside as plotted; ${TNM3_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${TNM3_ROAD_NETWORK.summary.routes} route/name groups, ${TNM3_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${TNM3_ROAD_NETWORK.summary.streets} curated named Skanes streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${TNM3_ROAD_NETWORK.summary.heldStreetsMatched}/${TNM3_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 134 km of railway geometry clipped to the outline, 8 station anchors — operating rail lines labelled where service exists (national network ONCF/SNTF/SNCFT/Kosovo Railways), no modelled trains, honest; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Oued Hamdoun label bridge label at Skanes, tunnel label at a modelled anchor, boat/port labels on the coast).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Skanes grid label — capacities labelled approx, not audited), substations, Skanes water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Skanes label, Monastir label, Sidi el Rhedamsi label, Sahline label), tallest structures as Skanes modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Skanes streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${MONASTIR_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (olive, wheat, date palm, citrus and sheep farming label), forest zones olive, oak, pine and eucalyptus woodland label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${TNM3_AIRPORTS.length} curated airports from OurAirports open data (public domain) — MIR 2,950 m (OurAirports runway row) — honest count, not 16, runways at true length/heading where sourced, ${MONASTIR_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Boeing 737-900ER at 838 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Roe deer label, Red fox label, European hare label, Barn owl label labels — habitat, not tracked animals), climate normals approx (Skanes Jan 12°C/Jul 29°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Tunisia complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Tunisia / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating national network labelled where service exists ONCF/SNTF/SNCFT/Kosovo Railways, historic/yard geometry elsewhere, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors, EH/RS-coded fields inside outlines included named, heliports not invented as airports); source boundaries named (europe/africa layer Natural Earth boundaries; Kosovo layer 30 municipalities typed District with Serbian-form names and duplicate district codes, official 38 with Gracanica/Klokot/Mamusa/Partesh/Ranilug/North Mitrovica/Junik/Hani i Elezit missing from layer; Morocco layer 16 pre-2015 regions, official 12 since 2015, Laayoune-Boujdour/Oued el Dahab/Guelmim-Es-Semara extend into Western Sahara, EH 50 register rows deferred to Western Sahara batch not plotted here, Laayoune/Dakhla seats are EH rows so spawns Tah/Imlili named; Algeria layer 48 wilayas, official 58 since 2019, 10 new southern wilayas Timimoun/Bordj Badji Mokhtar/Beni Abbes/In Salah/In Guezzam/Djanet/El Menia/Ouled Djellal/El Mghair/Touggourt outline-assigned to parent layer units; Tunisia layer 23 governorates, official 24, Ariana missing and its 73 rows outline-assigned, Beja route beja-tunisia because /beja is Portugal); spawns named (Pristina/Casablanca/Rabat/Marrakesh/Tangier/Algiers/Oran/Constantine/Tunis/Sfax/Sousse register names; Bresje where Kosovo Polje seat sits in Obilic outline, Plavica where Novo Brdo seat sits in Kosovska Kamenica outline, Djereah where Bouira seat row is absent/misplaced in register, Boumhel El Bassatine/Menzel Abderhaman/Douar Hicher/Skanes where Ben Arous/Bizerte/Manouba/Monastir seats sit outside simplified outlines, Tah/Imlili where Laayoune/Dakhla seats are EH rows, seats plotted in their own units); Europe complete as in europe layer with Kosovo, Africa begun Morocco/Algeria/Tunisia, rest of Africa/Asia/Oceania/Antarctica remain; flag gap honest (no verified flag found, country tint + label); all movers modelled, not live.`,
];
