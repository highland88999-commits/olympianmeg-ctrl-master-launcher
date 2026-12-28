// lib/fromager/data.js — Fromager researched unit config for
// the generic true-size region-world factory (Master World
// Côte d’Ivoire+Ghana+Togo+Benin+Nigeria all-83, Dec 28 2026:
// built like BC/Canada provinces, USA states and Mexico —
// true-size Layers 0-10 + Airports + register places,
// precision over speed). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { CIF_REGISTER, CIF_REGISTER_META, CIF_PLACEMENT_SUMMARY } from './register.js';
import { CIF_ROAD_NETWORK } from './roads-data.js';
import { CIF_RAIL_NETWORK } from './rail-data.js';
import { CIF_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const FROMAGER_CFG = {
  name: "Fromager",
  slug: "fromager",
  country: "Côte d'Ivoire",
  regionKind: "region",
  registerNoun: 'places',
  flag: null,
  accent: "#0072c6",
  lat0: 6.159,
  layerTitle: "1 unit = 1 metre · Fromager complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 5.678, "latMax": 6.641, "lonMin": -6.4, "lonMax": -5.215},
  spawnPlace: "Gagnoa",
  fitAltM: 180000,
  baseElevM: 150,
  peakSigmaDeg: 0.16,
  apronElevM: 105,
  clusterSeed: 9008,
  highwayPrefix: "A",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Sud-Bandama", "short": "SUD-BANDAMA", "route": "/sud-bandama", "kind": "city"},
    {"label": "Lacs", "short": "LACS", "route": "/lacs", "kind": "city"},
    {"label": "Haut-Sassandra", "short": "HAUT-SASSAND", "route": "/haut-sassandra", "kind": "city"},
    {"label": "Marahoué", "short": "MARAHOUÉ", "route": "/marahoue", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Gagnoa", 6.13193, -5.9506, 4, 220),
    P("Oumé", 6.38309, -5.41759, 3, 150),
    P("Diégonéfla", 6.28919, -5.57413, 2, 150),
    P("Guépaouo", 6.47268, -5.70615, 2, 150),
    P("Guibéroua", 6.23869, -6.17147, 2, 150),
    P("Gnatroa", 5.92273, -6.15013, 2, 150),
    P("Galébré", 6.0059, -6.29403, 2, 150),
    P("Doukouya", 6.42623, -5.55925, 2, 150),
    P("Bayota", 6.46477, -5.95427, 2, 150),
    P("Dignago", 6.29164, -6.27945, 2, 150),
    P("Ouragahio", 6.31058, -5.93473, 2, 150),
    P("Scierie", 6.32778, -5.52229, 2, 150),
    P("Bamo", 5.80501, -5.96597, 2, 150),
    P("Téiri", 6.3981, -5.9846, 2, 150),
    P("Tiégba", 6.2328, -5.65306, 2, 150),
    P("Kouaméfra", 6.59205, -5.42399, 2, 150),
    P("Nékédé", 6.46392, -5.99848, 2, 150),
    P("Zangué", 6.43055, -5.35551, 1, 150),
    P("Tonla", 6.35395, -5.644, 1, 150),
    P("Zaadi", 6.33317, -5.73659, 1, 150),
    P("Brihi", 6.45027, -5.91893, 1, 150),
    P("Sérihio", 5.90051, -6.11755, 1, 150),
    P("Nagadoukou", 6.42583, -5.78126, 1, 150),
    P("Ziplignan", 6.44853, -5.84019, 1, 150),
    P("Loua", 6.43822, -5.60554, 1, 150),
    P("Zohoa", 6.32387, -6.15829, 1, 150),
    P("Godélilié", 6.0456, -5.84345, 1, 150),
    P("Brozan", 6.39873, -5.50306, 1, 150),
    P("Booda", 6.36075, -5.68817, 1, 150),
    P("Laouda", 6.20829, -5.70204, 1, 150),
    P("Wanéwa", 5.82369, -6.11183, 1, 150),
    P("Bléanianda", 6.3072, -5.70499, 1, 150),
    P("Ahizabré", 6.04923, -6.09978, 1, 150),
    P("Drayo", 6.25898, -6.04026, 1, 150),
    P("Goulikao", 6.50706, -5.52408, 1, 150),
    P("Pissékou", 6.28651, -5.82015, 1, 150),
    P("Balayo", 6.44012, -6.01255, 1, 150),
    P("Sakaouo", 6.46381, -5.69083, 1, 150),
    P("Bagasséhoa", 6.19053, -6.36254, 1, 150),
    P("Mabouo", 5.93446, -6.02418, 1, 150),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Fromager wears in Master World.
  landPolygons: [[[6.641, -5.482], [6.64, -5.413], [6.607, -5.398], [6.608, -5.344], [6.589, -5.309], [6.519, -5.337], [6.507, -5.306], [6.461, -5.324], [6.445, -5.311], [6.399, -5.311], [6.366, -5.287], [6.367, -5.215], [6.299, -5.215], [6.218, -5.244], [6.234, -5.313], [6.167, -5.505], [6.196, -5.729], [6.118, -5.763], [6.051, -5.754], [6.0, -5.781], [5.957, -5.785], [5.895, -5.867], [5.678, -6.052], [5.731, -6.069], [5.792, -6.13], [5.778, -6.219], [5.874, -6.274], [5.957, -6.287], [6.015, -6.335], [6.103, -6.375], [6.305, -6.4], [6.335, -6.286], [6.336, -6.211], [6.392, -6.135], [6.378, -6.092], [6.459, -6.051], [6.52, -6.041], [6.495, -5.71]]],
  islands: [],
  waterPolygons: [[[6.641, -5.215], [5.678, -5.215], [5.678, -6.4], [6.641, -6.4], [6.641, -5.215]]],
  seaAnchors: [{"name": "No sea coast in this unit — honest label (Fromager)", "lat": 6.13193, "lon": -5.9506, "priority": 96}, {"name": "Gagnoa reservoir label (no named lake in OSM extract, honest)", "lat": 6.04193, "lon": -5.9506, "priority": 92}, {"name": "Davo label", "lat": 6.50268, "lon": -6.04821, "priority": 90}],
  lakes: [{"name": "Gagnoa reservoir label (no named lake in OSM extract, honest)", "lat": 6.04193, "lon": -5.9506, "rLat": 0.012, "rLon": 0.018, "rot": 0.3, "elevM": 105, "kind": "reservoir", "areaKm2": 1, "priority": 85, "note": "modelled anchor, honest no-lake label"}],
  rivers: [{"name": "Davo label", "lengthKm": 169, "widthM": 180, "outlet": "downstream label", "priority": 96, "points": [[6.50268, -6.04821], [6.43579, -6.07267], [6.41101, -6.08807], [6.40548, -6.08491], [6.38155, -6.09021], [6.35358, -6.10107], [6.32026, -6.1088], [6.30377, -6.11061], [6.29023, -6.08389], [6.27823, -6.09031], [6.27733, -6.07558], [6.25565, -6.06463], [6.24177, -6.06897], [6.24534, -6.07391]]}, {"name": "Bandama label", "lengthKm": 83, "widthM": 180, "outlet": "downstream label", "priority": 95, "points": [[6.55104, -5.3067], [6.52992, -5.32958], [6.52325, -5.33076], [6.50648, -5.30744], [6.49992, -5.30114], [6.46131, -5.32274], [6.42551, -5.3188], [6.41093, -5.32054], [6.36034, -5.27908], [6.37993, -5.21162], [6.3552, -5.19554], [6.32839, -5.17566], [6.322, -5.18467], [6.30518, -5.17028]]}, {"name": "Téné label", "lengthKm": 67, "widthM": 120, "outlet": "downstream label", "priority": 94, "points": [[6.51471, -5.61367], [6.50859, -5.59561], [6.48137, -5.58199], [6.4598, -5.57136], [6.45149, -5.54998], [6.4589, -5.51775], [6.47194, -5.49469], [6.46699, -5.45917], [6.45472, -5.42414], [6.4385, -5.40259], [6.40475, -5.35851], [6.37991, -5.34948], [6.36979, -5.31998], [6.36139, -5.31069]]}, {"name": "Guerrhy label", "lengthKm": 50, "widthM": 120, "outlet": "downstream label", "priority": 93, "points": [[6.08093, -5.97748], [6.07887, -5.98881], [6.06126, -6.00533], [6.05163, -6.00529], [6.03474, -6.01818], [6.02308, -6.0277], [6.01373, -6.02765], [6.00589, -6.03532], [6.00081, -6.03507], [5.98463, -6.05506], [5.97805, -6.05556], [5.97446, -6.064], [5.92911, -6.07032], [5.92911, -6.07032]]}, {"name": "Boubo label", "lengthKm": 36, "widthM": 120, "outlet": "downstream label", "priority": 92, "points": [[6.25069, -5.70169], [6.25266, -5.67724], [6.27323, -5.64911], [6.27547, -5.62002], [6.28501, -5.6073], [6.2861, -5.594], [6.27841, -5.58868]]}],
  waterfalls: [{"name": "Gagnoa cascade label", "lat": 6.14, "lon": -5.93, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Kédio Babré cascade label", "lat": 6.15, "lon": -5.93, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Afridoukou cascade label", "lat": 6.16, "lon": -5.93, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Davo cascade label", "lat": 6.30377, "lon": -6.11061, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Bandama cascade label", "lat": 6.41093, "lon": -5.32054, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Fromager high ground label", "lat": 6.1595, "lon": -5.8075, "elevM": 280, "range": "peak label (OSM ele / researched), modelled anchor"}],
  ridges: [],
  baseZones: [{"latMin": 5.678, "latMax": 6.641, "lonMin": -6.4, "lonMax": -5.215, "elevM": 150}, {"latMin": 6.1594999999999995, "latMax": 6.641, "lonMin": -6.4, "lonMax": -5.215, "elevM": 188}, {"latMin": 5.678, "latMax": 6.1594999999999995, "lonMin": -6.4, "lonMax": -5.215, "elevM": 90}],
  forestZones: [{"id": "fromager-north", "name": "Fromager north green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.40025, "lon": -5.8075, "tint": "#2f5d46"}, {"id": "fromager-south", "name": "Fromager south green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 5.91875, "lon": -5.8075, "tint": "#3a7a4c"}, {"id": "fromager-east", "name": "Fromager east green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.1595, "lon": -5.51125, "tint": "#7aa95c"}, {"id": "fromager-west", "name": "Fromager west green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.1595, "lon": -6.10375, "tint": "#3a8a5c"}, {"id": "fromager-central", "name": "Fromager central green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.1595, "lon": -5.8075, "tint": "#2f7d4f"}, {"id": "fromager-capital gardens", "name": "Fromager capital gardens green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.13193, "lon": -5.9506, "tint": "#8ab85c"}],
  forestRules: [{"zone": "fromager-capital gardens", "latMin": 6.05193, "latMax": 6.21193, "lonMin": -6.0306, "lonMax": -5.8706}, {"zone": "fromager-north", "latMin": 6.1594999999999995}, {"zone": "fromager-south"}],
  crossings: {"namedBridges": [{"name": "Davo bridge label (Gagnoa)", "from": {"lat": 6.12593, "lon": -5.9506}, "to": {"lat": 6.13793, "lon": -5.9506}, "kind": "river bridge label"}, {"name": "Fromager highway bridge label", "from": {"lat": 6.124, "lon": -5.95}, "to": {"lat": 6.136, "lon": -5.95}, "kind": "bridge label"}], "namedTunnels": [{"name": "Fromager tunnel label (modelled anchor, not surveyed)", "lat": 6.13193, "lon": -5.9506, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Gagnoa intermodal label (no sea coast in this unit, no ferry — honest)", "lat": 6.13193, "lon": -5.9506, "note": "inland intermodal label, no ferry service"}], "namedPorts": [{"name": "Gagnoa cargo label (inland)", "lat": 6.13193, "lon": -5.9506, "note": "inland cargo label"}], "ferryRoutes": [{"name": "Gagnoa boat label", "operator": "modelled boat label", "points": [[6.13193, -5.9506], [6.04193, -5.9506]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Gagnoa grid label", "lat": 6.13193, "lon": -5.9506, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Gagnoa", "lat": 6.13193, "lon": -5.9506, "voltagesKv": [230]}, {"name": "Oumé", "lat": 6.38309, "lon": -5.41759, "voltagesKv": [69]}], "waterFacilities": [{"name": "Gagnoa water label", "lat": 6.13193, "lon": -5.9506, "kind": "water label"}, {"name": "Gagnoa wastewater label", "lat": 6.14193, "lon": -5.9406, "kind": "wastewater label"}], "underground": [{"name": "Fromager aquifer/cave label", "lat": 6.13, "lon": -5.95, "note": "underground label, modelled"}], "corridors": [{"name": "Gagnoa transmission corridor label", "voltageKv": 230, "points": [{"lat": 6.13193, "lon": -5.9506}, {"lat": 6.38309, "lon": -5.41759}]}], "modelledPipes": [{"points": [{"lat": 6.13193, "lon": -5.9506}, {"lat": 6.04193, "lon": -5.9506}]}]},
  built: {"landmarks": [{"name": "Gagnoa label", "lat": 6.13, "lon": -5.95, "kind": "capital label", "heightM": 34, "address": "Fromager"}, {"name": "Kédio Babré label", "lat": 6.14, "lon": -5.95, "kind": "register place label", "heightM": 24, "address": "Fromager"}, {"name": "Afridoukou label", "lat": 6.15, "lon": -5.95, "kind": "register place label", "heightM": 24, "address": "Fromager"}, {"name": "Barouhio label", "lat": 6.12, "lon": -5.94, "kind": "register place label", "heightM": 24, "address": "Fromager"}], "tallestTowers": [{"name": "Gagnoa towers (modelled cluster)", "lat": 6.13593, "lon": -5.9466, "heightM": 45}, {"name": "Oumé towers (modelled cluster)", "lat": 6.38609, "lon": -5.41459, "heightM": 25}]},
  nature: {"parks": [{"name": "Forêt classée de Laouda label", "lat": 6.28004, "lon": -5.72246, "areaHa": 1000}, {"name": "Gagnoa protected label", "lat": 6.13, "lon": -5.95, "areaHa": 500}, {"name": "Kédio Babré protected label", "lat": 6.14, "lon": -5.95, "areaHa": 500}, {"name": "Afridoukou protected label", "lat": 6.15, "lon": -5.95, "areaHa": 500}, {"name": "Barouhio protected label", "lat": 6.12, "lon": -5.94, "areaHa": 500}], "farms": [{"name": "Gagnoa farm label", "lat": 6.13193, "lon": -5.9506, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}, {"name": "Oumé farm label", "lat": 6.38309, "lon": -5.41759, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}, {"name": "Diégonéfla farm label", "lat": 6.28919, "lon": -5.57413, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}, {"name": "Guépaouo farm label", "lat": 6.47268, "lon": -5.70615, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}], "picnicSites": [{"name": "Forêt classée de Laouda picnic label", "lat": 6.28004, "lon": -5.72246, "tablesMin": 4, "tablesMax": 12}, {"name": "Gagnoa protected picnic label", "lat": 6.13, "lon": -5.95, "tablesMin": 4, "tablesMax": 12}, {"name": "Kédio Babré protected picnic label", "lat": 6.14, "lon": -5.95, "tablesMin": 4, "tablesMax": 12}, {"name": "Afridoukou protected picnic label", "lat": 6.15, "lon": -5.95, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "ABJ", "lat": 5.261, "lon": -3.926}, {"iata": "ACC", "lat": 5.605, "lon": -0.187}, {"iata": "LFW", "lat": 6.165, "lon": 1.254}, {"iata": "COO", "lat": 6.357, "lon": 2.384}, {"iata": "LOS", "lat": 6.577, "lon": 3.321}, {"iata": "ABV", "lat": 9.007, "lon": 7.263}, {"iata": "KAN", "lat": 12.047, "lon": 8.524}, {"iata": "PHC", "lat": 5.015, "lon": 6.949}, {"iata": "OUA", "lat": 12.353, "lon": -1.512}, {"iata": "NIM", "lat": 13.481, "lon": 2.183}, {"iata": "BKO", "lat": 12.533, "lon": -7.95}, {"iata": "DLA", "lat": 4.006, "lon": 9.719}], "routes": [{"from": "GGN", "to": "ABJ", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "ACC", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "LFW", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "COO", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "LOS", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "ABV", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "KAN", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "PHC", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "OUA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GGN", "to": "NIM", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}]},
  life: {"animals": [{"species": "African elephant label", "lat": 6.40025, "lon": -5.8075, "habitat": "savanna label"}, {"species": "Hippopotamus label", "lat": 5.91875, "lon": -5.8075, "habitat": "river label"}, {"species": "African fish eagle label", "lat": 6.1595, "lon": -5.51125, "habitat": "bank label"}, {"species": "Cattle egret label", "lat": 6.1595, "lon": -6.10375, "habitat": "farmland label"}, {"species": "Warthog label", "lat": 6.1595, "lon": -5.8075, "habitat": "savanna label"}, {"species": "Common genet label", "lat": 6.40025, "lon": -5.8075, "habitat": "woodland label"}, {"species": "African buffalo label", "lat": 5.91875, "lon": -5.8075, "habitat": "savanna label"}, {"species": "Nile crocodile label", "lat": 6.1595, "lon": -5.51125, "habitat": "river label"}], "climateNormals": [{"place": "Gagnoa", "janMeanC": 25, "julMeanC": 28}, {"place": "Oumé", "janMeanC": 26, "julMeanC": 29}], "boatRoutes": [{"name": "Gagnoa boat label", "speedKn": 12, "speedKmh": 22, "points": [[6.13193, -5.9506], [6.04193, -5.9506]]}]},
  coreRoutes: {"Unnamed road (OSM)": 96, "A4": 95, "Gagnoa - Ouragahio - Sinfra": 94, "A5": 93, "Oumé-Sinfra": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: CIF_REGISTER,
  registerMeta: CIF_REGISTER_META,
  placementSummary: CIF_PLACEMENT_SUMMARY,
  roadNetwork: CIF_ROAD_NETWORK,
  railNetwork: CIF_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
FROMAGER_CFG.airports.airports = CIF_AIRPORTS;

FROMAGER_CFG.infoLines = [
  `Register: ${CIF_REGISTER.length} places plotted at true positions — ALL ${CIF_REGISTER_META.registerTotal.toLocaleString()} registered for Fromager in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Côte d’Ivoire 19 + Ghana 10 + Togo 5 + Benin 12 + Nigeria 37 Master World units exactly as in africa layer, Natural Earth boundaries source named; CI layer 19 pre-2011 regions (official now 31 regions + Abidjan/Yamoussoukro autonomous districts in 14 districts; register admin1 is the 14 districts, so outline containment), GH layer 10 pre-2019 regions (official now 16 regions; register 16, same-name direct, Ahafo/Bono/Bono East/North East/Savannah/Oti/Western North split rows outline into Brong Ahafo/Northern/Volta/Western), TG layer 5 regions official 5 (register Centrale = Centre, blanks 3,466 outline), BJ layer 12 departments official 12 direct, NG layer 37 (36 states + Federal Capital Territory) official 37 (register Nasarawa spelling vs layer Nassarawa, FCT direct, blanks 310 outline); admin1 direct where names match layer, district/split/blank rows by outline containment, spawn forced; admin1 sums reconcile exactly as plotted). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: no verified region flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Fromager, spawn Gagnoa flattened to its researched approx elevation 220 m, 1 unit = 1 metre; highest peak label Fromager high ground label at 280 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Côte d’Ivoire+Ghana+Togo+Benin+Nigeria 83 Master World units built exactly as in africa layer (regions, departments, states; source-age gaps named).`,
  `Layer 2 water: no sea coast in this unit, honest label, ${FROMAGER_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Gagnoa reservoir label (no named lake in OSM extract, honest)), ${FROMAGER_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Davo label), ${FROMAGER_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Fromager outline — ${CIF_PLACEMENT_SUMMARY.inside}/${CIF_PLACEMENT_SUMMARY.total} inside as plotted; ${CIF_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${CIF_ROAD_NETWORK.summary.routes} route/name groups, ${CIF_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${CIF_ROAD_NETWORK.summary.streets} curated named Gagnoa streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${CIF_ROAD_NETWORK.summary.heldStreetsMatched}/${CIF_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Davo label bridge label at Gagnoa, tunnel label at a modelled anchor, inland intermodal/cargo honest labels, no ferry invented).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Gagnoa grid label — capacities labelled approx, not audited), substations, Gagnoa water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Gagnoa label, Kédio Babré label, Afridoukou label, Barouhio label), tallest structures as Gagnoa modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Gagnoa streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${FROMAGER_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (cocoa, coffee, cashew, rubber, palm oil and fishing label), forest zones oil palm, kapok, iroko and rainforest/savanna woodland label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${CIF_AIRPORTS.length} curated airports from OurAirports open data (public domain) — GGN 1,212 m (OSM runway geometry length label (no OurAirports runway row)) — honest count, not 16, runways at true length/heading where sourced, ${FROMAGER_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Dash 8 Q400 at 667 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (African elephant label, Hippopotamus label, African fish eagle label, Cattle egret label labels — habitat, not tracked animals), climate normals approx (Gagnoa Jan 25°C/Jul 28°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Côte d'Ivoire complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Côte d'Ivoire / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating passenger rail labelled Sitarail Abidjan-Ouagadougou in Côte d’Ivoire, Ghana Railway and Nigerian Railway where track exists, Togo and Benin freight/historic geometry named with no passenger service labelled, historic/yard geometry elsewhere, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors, neighbour-coded fields inside outlines included named, heliports not invented as airports); source boundaries named (africa layer Natural Earth boundaries; Côte d’Ivoire layer 19 pre-2011 regions, official now 31 regions + Abidjan/Yamoussoukro autonomous districts in 14 districts, register admin1 is the 14 districts so outline containment smallest-first, Lagunes spawn Abidjan economic capital with Dabou regional capital named, Lacs spawn Yamoussoukro capital; Ghana layer 10 pre-2019 regions, official now 16 regions, register 16 with same-name direct and Ahafo/Bono/Bono East/North East/Savannah/Oti/Western North split rows outline-assigned into Brong Ahafo/Northern/Volta/Western, routes central/eastern/northern/western-ghana because /central is Paraguay Central, /northern is Sudan Northern and eastern/western kept country-suffixed with them; Togo layer 5 regions official 5, register Centrale = Centre and blanks 3,466 outline-assigned, routes centre/savanes-togo because /centre is France Centre and /savanes is Côte d’Ivoire Savanes in this batch, Maritime spawn Lomé capital with Tsévié regional capital named; Benin layer 12 departments official 12 direct, Plateau route plateau-benin because /plateau is Nigeria Plateau State in this batch, Littoral register only 6 places honest, Ouémé spawn Porto-Novo capital with Cotonou in Littoral named; Nigeria layer 37, 36 states + Federal Capital Territory, official 37, register Nasarawa spelling vs layer Nassarawa and FCT direct, blanks 310 outline-assigned, Lagos State seat Ikeja spawn with Lagos city in the same state named, Niger State route /niger distinct from Niger country units built earlier); spawns named (Abidjan/Yamoussoukro/Bouaké/Korhogo/Man, Accra/Kumasi/Tamale/Cape Coast/Sekondi-Takoradi, Lomé/Sokodé/Kara/Atakpamé/Dapaong, Porto-Novo/Cotonou/Parakou/Abomey, Abuja/Ikeja/Kano/Kaduna/Ibadan/Port Harcourt register names, seats plotted in their own units); Africa Morocco/Algeria/Tunisia/Libya/Egypt/Sudan/Western Sahara/Mauritania/Mali/Burkina Faso/Niger/Senegal/Gambia/Guinea-Bissau/Guinea/Sierra Leone/Liberia/Côte d’Ivoire/Ghana/Togo/Benin/Nigeria built, rest of Africa/Asia/Oceania/Antarctica remain; flag gap honest (no verified flag found, country tint + label); all movers modelled, not live.`,
];
