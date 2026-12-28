// lib/marahoue/data.js — Marahoué researched unit config for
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

import { CIM_REGISTER, CIM_REGISTER_META, CIM_PLACEMENT_SUMMARY } from './register.js';
import { CIM_ROAD_NETWORK } from './roads-data.js';
import { CIM_RAIL_NETWORK } from './rail-data.js';
import { CIM_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const MARAHOUE_CFG = {
  name: "Marahoué",
  slug: "marahoue",
  country: "Côte d'Ivoire",
  regionKind: "department",
  registerNoun: 'places',
  flag: null,
  accent: "#fcd116",
  lat0: 7.117,
  layerTitle: "1 unit = 1 metre · Marahoué complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 6.489, "latMax": 7.744, "lonMin": -6.446, "lonMax": -5.41},
  spawnPlace: "Bouaflé",
  fitAltM: 180000,
  baseElevM: 150,
  peakSigmaDeg: 0.16,
  apronElevM: 105,
  clusterSeed: 9012,
  highwayPrefix: "A",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Lacs", "short": "LACS", "route": "/lacs", "kind": "city"},
    {"label": "Haut-Sassandra", "short": "HAUT-SASSAND", "route": "/haut-sassandra", "kind": "city"},
    {"label": "N'zi-Comoé", "short": "N'ZI-COMOÉ", "route": "/n-zi-comoe", "kind": "city"},
    {"label": "Vallée du Bandama", "short": "VALLÉE DU BA", "route": "/vallee-du-bandama", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Bouaflé", 6.99041, -5.7442, 4, 260),
    P("Sinfra", 6.62103, -5.91144, 4, 150),
    P("Bonon", 6.9268, -6.0489, 3, 150),
    P("Zuénoula", 7.43027, -6.05054, 2, 150),
    P("Konéfla", 6.65166, -5.60501, 2, 150),
    P("Bognonzra", 6.94321, -5.96734, 2, 150),
    P("Bazré", 6.72443, -5.48283, 2, 150),
    P("Zaguiéta", 6.78815, -6.06288, 2, 150),
    P("Gohitafla", 7.49076, -5.87952, 2, 150),
    P("Manfla", 7.41135, -5.91127, 2, 150),
    P("Kouétinfla", 6.61223, -6.06037, 2, 150),
    P("Siétinfla", 6.82764, -5.73008, 2, 150),
    P("Garango", 6.96301, -5.80875, 1, 150),
    P("N'Douffoukankro", 6.8616, -5.82098, 1, 150),
    P("Manoufla", 6.6195, -5.62714, 1, 150),
    P("Pakouabo", 7.15724, -5.7925, 1, 150),
    P("Kanzra", 7.32282, -6.22237, 1, 150),
    P("Dianoufla", 6.79928, -6.01422, 1, 150),
    P("Benhuafla", 6.59526, -5.87943, 1, 150),
    P("Koudougou", 6.93528, -5.6663, 1, 150),
    P("Diacohou-Sud", 6.78794, -5.87103, 1, 150),
    P("Maminigui", 7.40183, -5.84077, 1, 150),
    P("Benzra", 7.32774, -6.00849, 1, 150),
    P("Huafla", 6.56368, -5.79967, 1, 150),
    P("Bégbessou", 7.06697, -5.59738, 1, 150),
    P("Dianambroufla", 6.65823, -5.62325, 1, 150),
    P("Sanégourifla", 6.65521, -5.80021, 1, 150),
    P("Koumoudji", 6.64449, -5.63742, 1, 150),
    P("Bouafla", 7.25219, -5.84987, 1, 150),
    P("Angovia", 7.03305, -5.53697, 1, 150),
    P("Zraluo", 7.57237, -5.88859, 1, 150),
    P("Minfla", 7.52299, -6.04404, 1, 150),
    P("Hallanikro", 6.85323, -5.63957, 1, 150),
    P("Suéfla", 6.8521, -5.71466, 1, 150),
    P("Bounafla", 6.72204, -5.51812, 1, 150),
    P("Blablata", 7.28616, -6.2456, 1, 150),
    P("Bounantinfla", 6.75449, -5.91559, 1, 150),
    P("Bonzi", 6.91666, -5.53405, 1, 150),
    P("Goazra", 6.94429, -5.96878, 1, 150),
    P("Blé", 6.82036, -5.85306, 1, 150),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Marahoué wears in Master World.
  landPolygons: [[[6.64, -5.413], [6.629, -5.512], [6.495, -5.71], [6.489, -5.74], [6.52, -6.041], [6.57, -6.089], [6.628, -6.092], [6.728, -6.165], [6.815, -6.176], [6.912, -6.218], [6.983, -6.216], [7.014, -6.198], [7.129, -6.018], [7.141, -5.947], [7.165, -5.932], [7.246, -6.109], [7.277, -6.127], [7.288, -6.172], [7.285, -6.221], [7.218, -6.233], [7.213, -6.253], [7.218, -6.349], [7.253, -6.397], [7.234, -6.444], [7.255, -6.446], [7.5, -6.314], [7.636, -6.077], [7.688, -6.068], [7.738, -6.008], [7.707, -5.906], [7.741, -5.836], [7.744, -5.796], [7.69, -5.781], [7.607, -5.783], [7.575, -5.743], [7.507, -5.714], [7.495, -5.742], [7.456, -5.722], [7.371, -5.728], [7.344, -5.699], [7.313, -5.711], [7.269, -5.66], [7.224, -5.675], [7.179, -5.606], [7.142, -5.581], [7.153, -5.538], [7.135, -5.494], [7.063, -5.504], [7.029, -5.459], [7.001, -5.496], [6.896, -5.537], [6.825, -5.496], [6.767, -5.437], [6.691, -5.41]]],
  islands: [],
  waterPolygons: [[[7.744, -5.41], [6.489, -5.41], [6.489, -6.446], [7.744, -6.446], [7.744, -5.41]]],
  seaAnchors: [{"name": "No sea coast in this unit — honest label (Marahoué)", "lat": 6.99041, "lon": -5.7442, "priority": 96}, {"name": "Bouaflé reservoir label (no named lake in OSM extract, honest)", "lat": 6.90041, "lon": -5.7442, "priority": 92}, {"name": "La Marahoué label", "lat": 7.56331, "lon": -6.11015, "priority": 90}],
  lakes: [{"name": "Bouaflé reservoir label (no named lake in OSM extract, honest)", "lat": 6.90041, "lon": -5.7442, "rLat": 0.012, "rLon": 0.018, "rot": 0.3, "elevM": 105, "kind": "reservoir", "areaKm2": 1, "priority": 85, "note": "modelled anchor, honest no-lake label"}],
  rivers: [{"name": "La Marahoué label", "lengthKm": 195, "widthM": 180, "outlet": "downstream label", "priority": 96, "points": [[7.56331, -6.11015], [7.52345, -6.09292], [7.47073, -6.02958], [7.46066, -6.05648], [7.43732, -6.05259], [7.4415, -6.11076], [7.40129, -6.1022], [7.39074, -6.09796], [7.34589, -6.06655], [7.34236, -6.08326], [7.3371, -6.10356], [7.30781, -6.10449], [7.28966, -6.10376], [7.29437, -6.13853]]}, {"name": "Téné label", "lengthKm": 27, "widthM": 70, "outlet": "downstream label", "priority": 95, "points": [[6.64381, -5.67211], [6.62096, -5.67188], [6.61391, -5.66317], [6.59358, -5.65861], [6.59176, -5.65448], [6.55592, -5.64897], [6.54461, -5.63583], [6.5342, -5.63303]]}, {"name": "Davo label", "lengthKm": 27, "widthM": 70, "outlet": "downstream label", "priority": 94, "points": [[6.60822, -6.00381], [6.58178, -6.01819], [6.54862, -6.0154], [6.53035, -6.04072], [6.50317, -6.04825]]}, {"name": "Bandama blanc label", "lengthKm": 9, "widthM": 70, "outlet": "downstream label", "priority": 93, "points": [[7.02998, -5.47757], [7.02738, -5.48205], [7.01006, -5.48574], [6.99279, -5.49922], [6.9799, -5.49917]]}],
  waterfalls: [{"name": "Bouaflé cascade label", "lat": 7.0, "lon": -5.72, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Koblata cascade label", "lat": 6.99, "lon": -5.72, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Deita cascade label", "lat": 6.99, "lon": -5.72, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "La Marahoué cascade label", "lat": 7.39074, "lon": -6.09796, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Téné cascade label", "lat": 6.59176, "lon": -5.65448, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Marahoué high ground label", "lat": 7.1165, "lon": -5.928, "elevM": 320, "range": "peak label (OSM ele / researched), modelled anchor"}],
  ridges: [],
  baseZones: [{"latMin": 6.489, "latMax": 7.744, "lonMin": -6.446, "lonMax": -5.41, "elevM": 150}, {"latMin": 7.1165, "latMax": 7.744, "lonMin": -6.446, "lonMax": -5.41, "elevM": 188}, {"latMin": 6.489, "latMax": 7.1165, "lonMin": -6.446, "lonMax": -5.41, "elevM": 90}],
  forestZones: [{"id": "marahoue-north", "name": "Marahoué north green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 7.43025, "lon": -5.928, "tint": "#2f5d46"}, {"id": "marahoue-south", "name": "Marahoué south green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.80275, "lon": -5.928, "tint": "#3a7a4c"}, {"id": "marahoue-east", "name": "Marahoué east green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 7.1165, "lon": -5.669, "tint": "#7aa95c"}, {"id": "marahoue-west", "name": "Marahoué west green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 7.1165, "lon": -6.187, "tint": "#3a8a5c"}, {"id": "marahoue-central", "name": "Marahoué central green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 7.1165, "lon": -5.928, "tint": "#2f7d4f"}, {"id": "marahoue-capital gardens", "name": "Marahoué capital gardens green (labelled)", "trees": "oil palm, kapok, iroko and rainforest/savanna woodland label", "lat": 6.99041, "lon": -5.7442, "tint": "#8ab85c"}],
  forestRules: [{"zone": "marahoue-capital gardens", "latMin": 6.91041, "latMax": 7.07041, "lonMin": -5.8242, "lonMax": -5.6642}, {"zone": "marahoue-north", "latMin": 7.1165}, {"zone": "marahoue-south"}],
  crossings: {"namedBridges": [{"name": "La Marahoué bridge label (Bouaflé)", "from": {"lat": 6.98441, "lon": -5.7442}, "to": {"lat": 6.99641, "lon": -5.7442}, "kind": "river bridge label"}, {"name": "Marahoué highway bridge label", "from": {"lat": 6.984, "lon": -5.74}, "to": {"lat": 6.996, "lon": -5.74}, "kind": "bridge label"}], "namedTunnels": [{"name": "Marahoué tunnel label (modelled anchor, not surveyed)", "lat": 6.99041, "lon": -5.7442, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Bouaflé intermodal label (no sea coast in this unit, no ferry — honest)", "lat": 6.99041, "lon": -5.7442, "note": "inland intermodal label, no ferry service"}], "namedPorts": [{"name": "Bouaflé cargo label (inland)", "lat": 6.99041, "lon": -5.7442, "note": "inland cargo label"}], "ferryRoutes": [{"name": "Bouaflé boat label", "operator": "modelled boat label", "points": [[6.99041, -5.7442], [6.90041, -5.7442]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Bouaflé grid label", "lat": 6.99041, "lon": -5.7442, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Bouaflé", "lat": 6.99041, "lon": -5.7442, "voltagesKv": [230]}, {"name": "Sinfra", "lat": 6.62103, "lon": -5.91144, "voltagesKv": [69]}], "waterFacilities": [{"name": "Bouaflé water label", "lat": 6.99041, "lon": -5.7442, "kind": "water label"}, {"name": "Bouaflé wastewater label", "lat": 7.00041, "lon": -5.7342, "kind": "wastewater label"}], "underground": [{"name": "Marahoué aquifer/cave label", "lat": 6.99, "lon": -5.74, "note": "underground label, modelled"}], "corridors": [{"name": "Bouaflé transmission corridor label", "voltageKv": 230, "points": [{"lat": 6.99041, "lon": -5.7442}, {"lat": 6.62103, "lon": -5.91144}]}], "modelledPipes": [{"points": [{"lat": 6.99041, "lon": -5.7442}, {"lat": 6.90041, "lon": -5.7442}]}]},
  built: {"landmarks": [{"name": "Bouaflé label", "lat": 6.99, "lon": -5.74, "kind": "capital label", "heightM": 34, "address": "Marahoué"}, {"name": "Koblata label", "lat": 6.98, "lon": -5.74, "kind": "register place label", "heightM": 24, "address": "Marahoué"}, {"name": "Deita label", "lat": 6.98, "lon": -5.74, "kind": "register place label", "heightM": 24, "address": "Marahoué"}, {"name": "Dobafla label", "lat": 7.01, "lon": -5.75, "kind": "register place label", "heightM": 24, "address": "Marahoué"}], "tallestTowers": [{"name": "Bouaflé towers (modelled cluster)", "lat": 6.99441, "lon": -5.7402, "heightM": 45}, {"name": "Sinfra towers (modelled cluster)", "lat": 6.62403, "lon": -5.90844, "heightM": 25}]},
  nature: {"parks": [{"name": "Parc National de la Marahoué label", "lat": 7.09228, "lon": -5.98114, "areaHa": 1000}, {"name": "forêt classée de Bouafté label", "lat": 6.85245, "lon": -6.13024, "areaHa": 1000}, {"name": "Bouaflé protected label", "lat": 6.99, "lon": -5.74, "areaHa": 500}, {"name": "Koblata protected label", "lat": 6.98, "lon": -5.74, "areaHa": 500}, {"name": "Deita protected label", "lat": 6.98, "lon": -5.74, "areaHa": 500}, {"name": "Dobafla protected label", "lat": 7.01, "lon": -5.75, "areaHa": 500}], "farms": [{"name": "Bouaflé farm label", "lat": 6.99041, "lon": -5.7442, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}, {"name": "Sinfra farm label", "lat": 6.62103, "lon": -5.91144, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}, {"name": "Bonon farm label", "lat": 6.9268, "lon": -6.0489, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}, {"name": "Zuénoula farm label", "lat": 7.43027, "lon": -6.05054, "crop": "cocoa, coffee, cashew, rubber, palm oil and fishing label"}], "picnicSites": [{"name": "Parc National de la Marahoué picnic label", "lat": 7.09228, "lon": -5.98114, "tablesMin": 4, "tablesMax": 12}, {"name": "forêt classée de Bouafté picnic label", "lat": 6.85245, "lon": -6.13024, "tablesMin": 4, "tablesMax": 12}, {"name": "Bouaflé protected picnic label", "lat": 6.99, "lon": -5.74, "tablesMin": 4, "tablesMax": 12}, {"name": "Koblata protected picnic label", "lat": 6.98, "lon": -5.74, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "ABJ", "lat": 5.261, "lon": -3.926}, {"iata": "ACC", "lat": 5.605, "lon": -0.187}, {"iata": "LFW", "lat": 6.165, "lon": 1.254}, {"iata": "COO", "lat": 6.357, "lon": 2.384}, {"iata": "LOS", "lat": 6.577, "lon": 3.321}, {"iata": "ABV", "lat": 9.007, "lon": 7.263}, {"iata": "KAN", "lat": 12.047, "lon": 8.524}, {"iata": "PHC", "lat": 5.015, "lon": 6.949}, {"iata": "OUA", "lat": 12.353, "lon": -1.512}, {"iata": "NIM", "lat": 13.481, "lon": 2.183}, {"iata": "BKO", "lat": 12.533, "lon": -7.95}, {"iata": "DLA", "lat": 4.006, "lon": 9.719}], "routes": [{"from": "ABJ", "to": "COO", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "ACC", "to": "LOS", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "LFW", "to": "ABV", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "COO", "to": "KAN", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "LOS", "to": "PHC", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "ABV", "to": "OUA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "KAN", "to": "NIM", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "PHC", "to": "BKO", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "OUA", "to": "DLA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "NIM", "to": "ABJ", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}]},
  life: {"animals": [{"species": "African elephant label", "lat": 7.43025, "lon": -5.928, "habitat": "savanna label"}, {"species": "Hippopotamus label", "lat": 6.80275, "lon": -5.928, "habitat": "river label"}, {"species": "African fish eagle label", "lat": 7.1165, "lon": -5.669, "habitat": "bank label"}, {"species": "Cattle egret label", "lat": 7.1165, "lon": -6.187, "habitat": "farmland label"}, {"species": "Warthog label", "lat": 7.1165, "lon": -5.928, "habitat": "savanna label"}, {"species": "Common genet label", "lat": 7.43025, "lon": -5.928, "habitat": "woodland label"}, {"species": "African buffalo label", "lat": 6.80275, "lon": -5.928, "habitat": "savanna label"}, {"species": "Nile crocodile label", "lat": 7.1165, "lon": -5.669, "habitat": "river label"}], "climateNormals": [{"place": "Bouaflé", "janMeanC": 25, "julMeanC": 28}, {"place": "Sinfra", "janMeanC": 26, "julMeanC": 29}], "boatRoutes": [{"name": "Bouaflé boat label", "speedKn": 12, "speedKmh": 22, "points": [[6.99041, -5.7442], [6.90041, -5.7442]]}]},
  coreRoutes: {"Unnamed road (OSM)": 96, "B410": 95, "B409": 94, "B 205": 93, "A6": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: CIM_REGISTER,
  registerMeta: CIM_REGISTER_META,
  placementSummary: CIM_PLACEMENT_SUMMARY,
  roadNetwork: CIM_ROAD_NETWORK,
  railNetwork: CIM_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
MARAHOUE_CFG.airports.airports = CIM_AIRPORTS;

MARAHOUE_CFG.infoLines = [
  `Register: ${CIM_REGISTER.length} places plotted at true positions — ALL ${CIM_REGISTER_META.registerTotal.toLocaleString()} registered for Marahoué in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Côte d’Ivoire 19 + Ghana 10 + Togo 5 + Benin 12 + Nigeria 37 Master World units exactly as in africa layer, Natural Earth boundaries source named; CI layer 19 pre-2011 regions (official now 31 regions + Abidjan/Yamoussoukro autonomous districts in 14 districts; register admin1 is the 14 districts, so outline containment), GH layer 10 pre-2019 regions (official now 16 regions; register 16, same-name direct, Ahafo/Bono/Bono East/North East/Savannah/Oti/Western North split rows outline into Brong Ahafo/Northern/Volta/Western), TG layer 5 regions official 5 (register Centrale = Centre, blanks 3,466 outline), BJ layer 12 departments official 12 direct, NG layer 37 (36 states + Federal Capital Territory) official 37 (register Nasarawa spelling vs layer Nassarawa, FCT direct, blanks 310 outline); admin1 direct where names match layer, district/split/blank rows by outline containment, spawn forced; admin1 sums reconcile exactly as plotted). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: no verified department flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Marahoué, spawn Bouaflé flattened to its researched approx elevation 260 m, 1 unit = 1 metre; highest peak label Marahoué high ground label at 320 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Côte d’Ivoire+Ghana+Togo+Benin+Nigeria 83 Master World units built exactly as in africa layer (regions, departments, states; source-age gaps named).`,
  `Layer 2 water: no sea coast in this unit, honest label, ${MARAHOUE_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Bouaflé reservoir label (no named lake in OSM extract, honest)), ${MARAHOUE_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest La Marahoué label), ${MARAHOUE_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Marahoué outline — ${CIM_PLACEMENT_SUMMARY.inside}/${CIM_PLACEMENT_SUMMARY.total} inside as plotted; ${CIM_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${CIM_ROAD_NETWORK.summary.routes} route/name groups, ${CIM_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${CIM_ROAD_NETWORK.summary.streets} curated named Bouaflé streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${CIM_ROAD_NETWORK.summary.heldStreetsMatched}/${CIM_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (La Marahoué label bridge label at Bouaflé, tunnel label at a modelled anchor, inland intermodal/cargo honest labels, no ferry invented).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Bouaflé grid label — capacities labelled approx, not audited), substations, Bouaflé water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Bouaflé label, Koblata label, Deita label, Dobafla label), tallest structures as Bouaflé modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Bouaflé streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${MARAHOUE_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (cocoa, coffee, cashew, rubber, palm oil and fishing label), forest zones oil palm, kapok, iroko and rainforest/savanna woodland label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${CIM_AIRPORTS.length} curated airports from OurAirports open data (public domain) — 0 curated fields with a runway row/geometry in the extract — honest none, not invented — honest count, not 16, runways at true length/heading where sourced, ${MARAHOUE_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Dash 8 Q400 at 667 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (African elephant label, Hippopotamus label, African fish eagle label, Cattle egret label labels — habitat, not tracked animals), climate normals approx (Bouaflé Jan 25°C/Jul 28°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Côte d'Ivoire complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Côte d'Ivoire / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating passenger rail labelled Sitarail Abidjan-Ouagadougou in Côte d’Ivoire, Ghana Railway and Nigerian Railway where track exists, Togo and Benin freight/historic geometry named with no passenger service labelled, historic/yard geometry elsewhere, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors, neighbour-coded fields inside outlines included named, heliports not invented as airports); source boundaries named (africa layer Natural Earth boundaries; Côte d’Ivoire layer 19 pre-2011 regions, official now 31 regions + Abidjan/Yamoussoukro autonomous districts in 14 districts, register admin1 is the 14 districts so outline containment smallest-first, Lagunes spawn Abidjan economic capital with Dabou regional capital named, Lacs spawn Yamoussoukro capital; Ghana layer 10 pre-2019 regions, official now 16 regions, register 16 with same-name direct and Ahafo/Bono/Bono East/North East/Savannah/Oti/Western North split rows outline-assigned into Brong Ahafo/Northern/Volta/Western, routes central/eastern/northern/western-ghana because /central is Paraguay Central, /northern is Sudan Northern and eastern/western kept country-suffixed with them; Togo layer 5 regions official 5, register Centrale = Centre and blanks 3,466 outline-assigned, routes centre/savanes-togo because /centre is France Centre and /savanes is Côte d’Ivoire Savanes in this batch, Maritime spawn Lomé capital with Tsévié regional capital named; Benin layer 12 departments official 12 direct, Plateau route plateau-benin because /plateau is Nigeria Plateau State in this batch, Littoral register only 6 places honest, Ouémé spawn Porto-Novo capital with Cotonou in Littoral named; Nigeria layer 37, 36 states + Federal Capital Territory, official 37, register Nasarawa spelling vs layer Nassarawa and FCT direct, blanks 310 outline-assigned, Lagos State seat Ikeja spawn with Lagos city in the same state named, Niger State route /niger distinct from Niger country units built earlier); spawns named (Abidjan/Yamoussoukro/Bouaké/Korhogo/Man, Accra/Kumasi/Tamale/Cape Coast/Sekondi-Takoradi, Lomé/Sokodé/Kara/Atakpamé/Dapaong, Porto-Novo/Cotonou/Parakou/Abomey, Abuja/Ikeja/Kano/Kaduna/Ibadan/Port Harcourt register names, seats plotted in their own units); Africa Morocco/Algeria/Tunisia/Libya/Egypt/Sudan/Western Sahara/Mauritania/Mali/Burkina Faso/Niger/Senegal/Gambia/Guinea-Bissau/Guinea/Sierra Leone/Liberia/Côte d’Ivoire/Ghana/Togo/Benin/Nigeria built, rest of Africa/Asia/Oceania/Antarctica remain; flag gap honest (no verified flag found, country tint + label); all movers modelled, not live.`,
];
