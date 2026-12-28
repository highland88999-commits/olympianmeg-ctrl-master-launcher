// lib/castries/data.js — Castries researched unit config for
// the generic true-size region-world factory (Master World
// Caribbean remainder all-127, Dec 27 2026: rest of world
// built like BC/Canada provinces, USA states and Mexico —
// true-size Layers 0-10 + Airports + register places,
// precision over speed). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { LCC_REGISTER, LCC_REGISTER_META, LCC_PLACEMENT_SUMMARY } from './register.js';
import { LCC_ROAD_NETWORK } from './roads-data.js';
import { LCC_RAIL_NETWORK } from './rail-data.js';
import { LCC_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const CASTRIES_CFG = {
  name: "Castries",
  slug: "castries",
  country: "Saint Lucia",
  regionKind: "quarter",
  registerNoun: 'places',
  flag: "/flags/americas/lc-castries.png",
  accent: "#c9a22d",
  lat0: 13.962,
  layerTitle: "1 unit = 1 metre · Castries complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 13.879, "latMax": 14.044, "lonMin": -61.027, "lonMax": -60.936},
  spawnPlace: "Castries",
  fitAltM: 180000,
  baseElevM: 100,
  apronElevM: 70,
  clusterSeed: 3068,
  highwayPrefix: "LC",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Anse-la-Raye", "short": "ANSE-LA-RAYE", "route": "/anse-la-raye", "kind": "city"},
    {"label": "Gros Islet", "short": "GROS ISLET", "route": "/gros-islet", "kind": "city"},
    {"label": "Dauphin", "short": "DAUPHIN", "route": "/dauphin", "kind": "city"},
    {"label": "Dennery", "short": "DENNERY", "route": "/dennery", "kind": "city"},
    {"label": "Martinique", "short": "MARTINIQUE", "route": "/martinique", "kind": "city"},
    {"label": "Saint Michael", "short": "SAINT MICHAE", "route": "/saint-michael", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Castries", 13.9957, -61.00614, 4, 20),
    P("Bisee", 14.02429, -60.97445, 2, 100),
    P("Ciceron", 13.99009, -61.00806, 1, 100),
    P("Balata", 14.01397, -60.95598, 1, 100),
    P("Bocage", 13.98892, -60.97202, 1, 100),
    P("L’Abbayée", 13.92715, -60.97193, 1, 100),
    P("La Clery", 14.01683, -60.97897, 1, 100),
    P("Morne Doudon", 14.00988, -60.97241, 1, 100),
    P("Cabiche", 14.00402, -60.94778, 1, 100),
    P("Bagatelle", 14.00078, -60.98107, 1, 100),
    P("Bexon", 13.95256, -60.97782, 1, 100),
    P("Entrepôt", 14.00251, -60.97616, 1, 100),
    P("Pavée", 14.00437, -60.99139, 1, 100),
    P("Forestière", 13.95947, -60.96253, 1, 100),
    P("Almondale", 14.0178, -60.96236, 1, 100),
    P("Arundel Hill", 14.00216, -60.98503, 1, 100),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Castries wears in Master World.
  landPolygons: [[[13.987, -61.027], [14.044, -60.98], [14.022, -60.958], [14.018, -60.936], [13.879, -60.961], [13.893, -60.981], [13.965, -60.984], [13.978, -60.992]]],
  islands: [{"name": "Castries coastal label", "lat": 13.9957, "lon": -61.00614, "rLat": 0.02, "rLon": 0.03, "rot": 0.3, "elevM": 20, "priority": 93}],
  waterPolygons: [[[14.044, -60.936], [13.879, -60.936], [13.879, -61.027], [14.044, -61.027], [14.044, -60.936]]],
  seaAnchors: [{"name": "Caribbean Sea", "lat": 13.829, "lon": -61.006, "priority": 96}, {"name": "Castries coast label", "lat": 13.779, "lon": -61.126, "priority": 92}],
  lakes: [{"name": "Deglos Reservoir label", "lat": 13.97615, "lon": -60.9744, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 70, "kind": "lake", "areaKm2": 0.6, "priority": 94, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}, {"name": "Castries Basin label", "lat": 14.01239, "lon": -60.98643, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 70, "kind": "lake", "areaKm2": 0.6, "priority": 93, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}],
  rivers: [{"name": "Marc River label", "lengthKm": 11, "widthM": 70, "outlet": "downstream label", "priority": 96, "points": [[13.9278, -60.97129], [13.9489, -60.97742]]}, {"name": "Cul de Sac River label", "lengthKm": 3, "widthM": 70, "outlet": "downstream label", "priority": 95, "points": [[13.98156, -60.99008], [13.98544, -61.01072]]}],
  waterfalls: [{"name": "Castries cascade label", "lat": 14.01, "lon": -60.99, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Bisee cascade label", "lat": 14.03, "lon": -60.95, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Ciceron cascade label", "lat": 14.0, "lon": -60.99, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Marc River cascade label", "lat": 13.9489, "lon": -60.97742, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Cul de Sac River cascade label", "lat": 13.98544, "lon": -61.01072, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Castries high ground label", "lat": 13.88725, "lon": -60.9633, "elevM": 50, "range": "high ground label (small province: true summits carried by narrow ridges so spawn flattening holds), modelled anchor"}],
  ridges: [[[[13.89399, -60.95875], [13.93399, -60.95875]], 420, 0.05]],
  baseZones: [{"latMin": 13.879, "latMax": 14.044, "lonMin": -61.027, "lonMax": -60.936, "elevM": 100}, {"latMin": 13.961500000000001, "latMax": 14.044, "lonMin": -61.027, "lonMax": -60.936, "elevM": 125}, {"latMin": 13.879, "latMax": 13.961500000000001, "lonMin": -61.027, "lonMax": -60.936, "elevM": 60}],
  forestZones: [{"id": "castries-north", "name": "Castries north mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 14.00275, "lon": -60.9815, "tint": "#2f5d46"}, {"id": "castries-south", "name": "Castries south mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.92025, "lon": -60.9815, "tint": "#3a7a4c"}, {"id": "castries-east", "name": "Castries east mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9615, "lon": -60.95875, "tint": "#7aa95c"}, {"id": "castries-west", "name": "Castries west mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9615, "lon": -61.00425, "tint": "#3a8a5c"}, {"id": "castries-central", "name": "Castries central mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9615, "lon": -60.9815, "tint": "#2f7d4f"}, {"id": "castries-capital gardens", "name": "Castries capital gardens mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9957, "lon": -61.00614, "tint": "#8ab85c"}],
  forestRules: [{"zone": "castries-capital gardens", "latMin": 13.9157, "latMax": 14.0757, "lonMin": -61.08614, "lonMax": -60.926140000000004}, {"zone": "castries-north", "latMin": 13.961500000000001}, {"zone": "castries-south"}],
  crossings: {"namedBridges": [{"name": "Marc River bridge label (Castries)", "from": {"lat": 13.9897, "lon": -61.00614}, "to": {"lat": 14.0017, "lon": -61.00614}, "kind": "river bridge label"}, {"name": "Castries highway bridge label", "from": {"lat": 13.994, "lon": -61.01}, "to": {"lat": 14.006, "lon": -61.01}, "kind": "bridge label"}], "namedTunnels": [{"name": "Castries tunnel label (modelled anchor, not surveyed)", "lat": 13.9957, "lon": -61.00614, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Castries boat terminal label", "lat": 13.9957, "lon": -61.00614, "note": "boat label, modelled"}], "namedPorts": [{"name": "Castries port label", "lat": 14.0, "lon": -61.01, "note": "port label"}], "ferryRoutes": [{"name": "Castries boat label", "operator": "modelled boat label", "points": [[13.9957, -61.00614], [13.97615, -60.9744]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Castries grid label", "lat": 13.9957, "lon": -61.00614, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Castries", "lat": 13.9957, "lon": -61.00614, "voltagesKv": [230]}, {"name": "Bisee", "lat": 14.02429, "lon": -60.97445, "voltagesKv": [69]}], "waterFacilities": [{"name": "Castries water label", "lat": 13.9957, "lon": -61.00614, "kind": "water label"}, {"name": "Castries wastewater label", "lat": 14.0057, "lon": -60.99614, "kind": "wastewater label"}], "underground": [{"name": "Castries aquifer/cave label", "lat": 14.0, "lon": -61.01, "note": "underground label, modelled"}], "corridors": [{"name": "Castries transmission corridor label", "voltageKv": 230, "points": [{"lat": 13.9957, "lon": -61.00614}, {"lat": 14.02429, "lon": -60.97445}]}], "modelledPipes": [{"points": [{"lat": 13.9957, "lon": -61.00614}, {"lat": 13.97615, "lon": -60.9744}]}]},
  built: {"landmarks": [{"name": "Castries label", "lat": 14.0, "lon": -61.01, "kind": "capital label", "heightM": 34, "address": "Castries"}, {"name": "Bisee label", "lat": 14.02, "lon": -60.97, "kind": "register place label", "heightM": 24, "address": "Castries"}, {"name": "Ciceron label", "lat": 13.99, "lon": -61.01, "kind": "register place label", "heightM": 24, "address": "Castries"}, {"name": "Balata label", "lat": 14.01, "lon": -60.96, "kind": "register place label", "heightM": 24, "address": "Castries"}], "tallestTowers": [{"name": "Castries towers (modelled cluster)", "lat": 13.9997, "lon": -61.00214, "heightM": 30}, {"name": "Bisee towers (modelled cluster)", "lat": 14.02729, "lon": -60.97145, "heightM": 25}]},
  nature: {"parks": [{"name": "Forest Reserve label", "lat": 13.91623, "lon": -60.96393, "areaHa": 1000}, {"name": "Castries protected label", "lat": 14.0, "lon": -61.01, "areaHa": 500}, {"name": "Bisee protected label", "lat": 14.02, "lon": -60.97, "areaHa": 500}, {"name": "Ciceron protected label", "lat": 13.99, "lon": -61.01, "areaHa": 500}, {"name": "Balata protected label", "lat": 14.01, "lon": -60.96, "areaHa": 500}], "farms": [{"name": "Castries farm label", "lat": 13.9957, "lon": -61.00614, "crop": "banana and sugarcane label"}, {"name": "Bisee farm label", "lat": 14.02429, "lon": -60.97445, "crop": "banana and sugarcane label"}, {"name": "Ciceron farm label", "lat": 13.99009, "lon": -61.00806, "crop": "banana and sugarcane label"}, {"name": "Balata farm label", "lat": 14.01397, "lon": -60.95598, "crop": "banana and sugarcane label"}], "picnicSites": [{"name": "Forest Reserve picnic label", "lat": 13.91623, "lon": -60.96393, "tablesMin": 4, "tablesMax": 12}, {"name": "Castries protected picnic label", "lat": 14.0, "lon": -61.01, "tablesMin": 4, "tablesMax": 12}, {"name": "Bisee protected picnic label", "lat": 14.02, "lon": -60.97, "tablesMin": 4, "tablesMax": 12}, {"name": "Ciceron protected picnic label", "lat": 13.99, "lon": -61.01, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "SJU", "lat": 18.439, "lon": -66.002}, {"iata": "STT", "lat": 18.337, "lon": -64.973}, {"iata": "STX", "lat": 17.702, "lon": -64.799}, {"iata": "EIS", "lat": 18.445, "lon": -64.543}, {"iata": "AXA", "lat": 18.205, "lon": -63.055}, {"iata": "SXM", "lat": 18.041, "lon": -63.109}, {"iata": "SKB", "lat": 17.311, "lon": -62.719}, {"iata": "ANU", "lat": 17.137, "lon": -61.793}, {"iata": "PTP", "lat": 16.265, "lon": -61.532}, {"iata": "DOM", "lat": 15.547, "lon": -61.3}, {"iata": "FDF", "lat": 14.591, "lon": -61.003}, {"iata": "UVF", "lat": 13.733, "lon": -60.953}, {"iata": "BGI", "lat": 13.075, "lon": -59.492}, {"iata": "SVD", "lat": 13.159, "lon": -61.149}, {"iata": "GND", "lat": 12.004, "lon": -61.786}, {"iata": "POS", "lat": 10.595, "lon": -61.337}, {"iata": "AUA", "lat": 12.501, "lon": -70.015}, {"iata": "CUR", "lat": 12.189, "lon": -68.96}, {"iata": "BON", "lat": 12.131, "lon": -68.269}, {"iata": "GCM", "lat": 19.292, "lon": -81.358}, {"iata": "PLS", "lat": 21.773, "lon": -72.266}, {"iata": "BDA", "lat": 32.364, "lon": -64.679}, {"iata": "MIA", "lat": 25.796, "lon": -80.287}, {"iata": "PTY", "lat": 9.071, "lon": -79.383}], "routes": [{"from": "SLU", "to": "SJU", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "STT", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "STX", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "EIS", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "AXA", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "SXM", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "SKB", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "ANU", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "PTP", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "SLU", "to": "DOM", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}]},
  life: {"animals": [{"species": "Parrot label", "lat": 14.00275, "lon": -60.9815, "habitat": "forest label"}, {"species": "Tree frog label", "lat": 13.92025, "lon": -60.9815, "habitat": "stream label"}, {"species": "Anole label", "lat": 13.9615, "lon": -60.95875, "habitat": "forest label"}, {"species": "Hummingbird label", "lat": 13.9615, "lon": -61.00425, "habitat": "forest label"}, {"species": "Agouti label", "lat": 13.9615, "lon": -60.9815, "habitat": "forest label"}, {"species": "Boa label", "lat": 14.00275, "lon": -60.9815, "habitat": "forest label"}, {"species": "Sea turtle label", "lat": 13.92025, "lon": -60.9815, "habitat": "beach label"}, {"species": "Frigatebird label", "lat": 13.9615, "lon": -60.95875, "habitat": "coast label"}], "climateNormals": [{"place": "Castries", "janMeanC": 23, "julMeanC": 28}, {"place": "Bisee", "janMeanC": 24, "julMeanC": 29}], "boatRoutes": [{"name": "Castries boat label", "speedKn": 12, "speedKmh": 22, "points": [[13.9957, -61.00614], [13.97615, -60.9744]]}]},
  coreRoutes: {"Castries - Vieux Fort Highway": 96, "Unnamed road (OSM)": 95, "Millennium Highway": 94, "Morne Fortune - Cacoa Road": 93, "Allan Bousquet Highway": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: LCC_REGISTER,
  registerMeta: LCC_REGISTER_META,
  placementSummary: LCC_PLACEMENT_SUMMARY,
  roadNetwork: LCC_ROAD_NETWORK,
  railNetwork: LCC_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
CASTRIES_CFG.airports.airports = LCC_AIRPORTS;

CASTRIES_CFG.infoLines = [
  `Register: ${LCC_REGISTER.length} places plotted at true positions — ALL ${LCC_REGISTER_META.registerTotal.toLocaleString()} registered for Castries in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Caribbean remainder 127 Master World units; single-outline gaps PR municipalities, GP/MQ communes, KY/VG districts named; LC Canaries in Anse-la-Raye; Redonda/Dauphin/Praslin 0 register places; admin1 sums reconcile exactly). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: actual quarter flag /flags/americas/lc-castries.png.`,
  `Layer 1 terrain: true-size Castries, spawn Castries flattened to its researched approx elevation 20 m, 1 unit = 1 metre; highest peak label Castries high ground label at 50 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Caribbean remainder 127 Master World units built (PR1 VI3 VG1 AI14 MF1 SX1 KN14 AG8 GP1 DM10 MQ1 LC11 BB11 VC6 GD7 TT16 AW1 CW1 KY1 TC6 BM11 Bonaire1; single-outline and Canaries/Redonda gaps named).`,
  `Layer 2 water: sea coast on the Caribbean Sea, ${CASTRIES_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Deglos Reservoir label), ${CASTRIES_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Marc River label), ${CASTRIES_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Castries outline — ${LCC_PLACEMENT_SUMMARY.inside}/${LCC_PLACEMENT_SUMMARY.total} inside as plotted; ${LCC_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${LCC_ROAD_NETWORK.summary.routes} route/name groups, ${LCC_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${LCC_ROAD_NETWORK.summary.streets} curated named Castries streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${LCC_ROAD_NETWORK.summary.heldStreetsMatched}/${LCC_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Marc River label bridge label at Castries, tunnel label at a modelled anchor, boat/port labels on the coast).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Castries grid label — capacities labelled approx, not audited), substations, Castries water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Castries label, Bisee label, Ciceron label, Balata label), tallest structures as Castries modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Castries streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${CASTRIES_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (banana and sugarcane label), forest zones Caribbean montane forest label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${LCC_AIRPORTS.length} curated airports from OurAirports open data (public domain) — SLU 1,748 m (OurAirports runway row) — honest count, not 16, runways at true length/heading where sourced, ${CASTRIES_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Boeing 737-900ER at 838 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Parrot label, Tree frog label, Anole label, Hummingbird label labels — habitat, not tracked animals), climate normals approx (Castries Jan 23°C/Jul 28°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Saint Lucia complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Saint Lucia / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating Puerto Rico Tren Urbano / Aruba tram / St Kitts scenic railway labelled where service exists, historic/yard elsewhere, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors); parish route clashes country-suffixed (plain saint-andrew/james/mary/thomas are Jamaica); single-outline named gaps Puerto Rico 78 municipalities, Guadeloupe/Martinique communes, Cayman/BVI districts - all register places plotted in the single unit; Saint Lucia Canaries district has no outline, its places plot in neighbouring Anse-la-Raye; Redonda uninhabited and Dauphin/Praslin historic quarters have 0 register places, spawn anchors named; Bonaire built, Saba/Sint Eustatius remaining with Europe/Netherlands; spawns without PPLA named (Barbados Saint George The Glebe, Bermuda parish localities, Turks and Caicos district settlements, Saint Croix Christiansted); flag verified in Master World; all movers modelled, not live.`,
];
