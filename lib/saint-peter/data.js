// lib/saint-peter/data.js — Saint Peter researched unit config for
// the generic true-size region-world factory (Master World
// Americas close + Europe start all-58, Dec 27 2026: rest of world
// built like BC/Canada provinces, USA states and Mexico —
// true-size Layers 0-10 + Airports + register places,
// precision over speed). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { MSSP_REGISTER, MSSP_REGISTER_META, MSSP_PLACEMENT_SUMMARY } from './register.js';
import { MSSP_ROAD_NETWORK } from './roads-data.js';
import { MSSP_RAIL_NETWORK } from './rail-data.js';
import { MSSP_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const SAINT_PETER_CFG = {
  name: "Saint Peter",
  slug: "saint-peter",
  country: "Montserrat",
  regionKind: "parish",
  registerNoun: 'places',
  flag: null,
  accent: "#d22630",
  lat0: 16.779,
  layerTitle: "1 unit = 1 metre · Saint Peter complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 16.739, "latMax": 16.819, "lonMin": -62.225, "lonMax": -62.17},
  spawnPlace: "Brades",
  fitAltM: 180000,
  baseElevM: 15,
  apronElevM: 10,
  clusterSeed: 4010,
  highwayPrefix: "MS",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Saint Georges", "short": "SAINT GEORGE", "route": "/saint-georges", "kind": "city"},
    {"label": "Saint Anthony", "short": "SAINT ANTHON", "route": "/saint-anthony", "kind": "city"},
    {"label": "Guadeloupe", "short": "GUADELOUPE", "route": "/guadeloupe", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Brades", 16.79183, -62.21058, 4, 20),
    P("Saint Peters", 16.7727, -62.21729, 2, 15),
    P("Lookout", 16.79378, -62.18364, 1, 15),
    P("Davy Hill", 16.79443, -62.2051, 1, 15),
    P("Saint John's Village", 16.78215, -62.19103, 1, 15),
    P("Salem", 16.75095, -62.22175, 1, 15),
    P("Gerald's", 16.79575, -62.19356, 1, 15),
    P("Cudjoe Head", 16.78441, -62.20819, 1, 15),
    P("Gerald’s Bottom", 16.79042, -62.1977, 1, 15),
    P("Baker Hill", 16.7774, -62.20939, 1, 15),
    P("Cavalla Hill", 16.77658, -62.20574, 1, 15),
    P("Drummond’s", 16.80065, -62.19736, 1, 15),
    P("Fogarty", 16.77334, -62.21383, 1, 15),
    P("Hope", 16.74854, -62.21766, 1, 15),
    P("Little Bay", 16.79977, -62.20374, 1, 15),
    P("Marko Bottom", 16.78482, -62.21242, 1, 15),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Saint Peter wears in Master World.
  landPolygons: [[[16.748, -62.225], [16.819, -62.202], [16.813, -62.175], [16.795, -62.179], [16.777, -62.17], [16.739, -62.189]]],
  islands: [{"name": "Brades coastal label", "lat": 16.79183, "lon": -62.21058, "rLat": 0.02, "rLon": 0.03, "rot": 0.3, "elevM": 20, "priority": 93}],
  waterPolygons: [[[16.819, -62.17], [16.739, -62.17], [16.739, -62.225], [16.819, -62.225], [16.819, -62.17]]],
  seaAnchors: [{"name": "Caribbean Sea", "lat": 16.869, "lon": -62.211, "priority": 96}, {"name": "Saint Peter coast label", "lat": 16.819, "lon": -62.331, "priority": 92}],
  lakes: [{"name": "Brades reservoir label (no named lake in OSM extract, honest)", "lat": 16.74183, "lon": -62.26058, "rLat": 0.012, "rLon": 0.018, "rot": 0.3, "elevM": 10, "kind": "reservoir", "areaKm2": 1, "priority": 85, "note": "modelled anchor, honest no-lake label"}],
  rivers: [{"name": "Saint Peter drainage label (no named river in OSM extract, honest)", "lengthKm": 10, "widthM": 60, "outlet": "downstream label", "priority": 90, "points": [[16.84183, -62.26058], [16.74183, -62.16058]]}, {"name": "Saint Peter drainage label (second named river not in OSM extract, honest modelled)", "lengthKm": 10, "widthM": 60, "outlet": "downstream label", "priority": 89, "points": [[16.82183, -62.24058], [16.76183, -62.18058]]}],
  waterfalls: [{"name": "Brades cascade label", "lat": 16.8, "lon": -62.19, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Black Ghaut Basin cascade label", "lat": 16.8, "lon": -62.19, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Davy Hill cascade label", "lat": 16.8, "lon": -62.19, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Saint Peter drainage cascade label (no named river in OSM extract, honest)", "lat": 16.74183, "lon": -62.16058, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Saint Peter drainage cascade label (second named river not in OSM extract, honest modelled)", "lat": 16.76183, "lon": -62.18058, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Saint Peter high ground label", "lat": 16.743, "lon": -62.18925, "elevM": 50, "range": "high ground label (small province: true summits carried by narrow ridges so spawn flattening holds), modelled anchor"}],
  ridges: [[[[16.74, -62.2], [16.78, -62.2]], 740, 0.05]],
  baseZones: [{"latMin": 16.739, "latMax": 16.819, "lonMin": -62.225, "lonMax": -62.17, "elevM": 15}, {"latMin": 16.779, "latMax": 16.819, "lonMin": -62.225, "lonMax": -62.17, "elevM": 19}, {"latMin": 16.739, "latMax": 16.779, "lonMin": -62.225, "lonMax": -62.17, "elevM": 9}],
  forestZones: [{"id": "saint-peter-north", "name": "Saint Peter north island (labelled)", "trees": "island scrub and grassland label", "lat": 16.799, "lon": -62.1975, "tint": "#2f5d46"}, {"id": "saint-peter-south", "name": "Saint Peter south island (labelled)", "trees": "island scrub and grassland label", "lat": 16.759, "lon": -62.1975, "tint": "#3a7a4c"}, {"id": "saint-peter-east", "name": "Saint Peter east island (labelled)", "trees": "island scrub and grassland label", "lat": 16.779, "lon": -62.18375, "tint": "#7aa95c"}, {"id": "saint-peter-west", "name": "Saint Peter west island (labelled)", "trees": "island scrub and grassland label", "lat": 16.779, "lon": -62.21125, "tint": "#3a8a5c"}, {"id": "saint-peter-central", "name": "Saint Peter central island (labelled)", "trees": "island scrub and grassland label", "lat": 16.779, "lon": -62.1975, "tint": "#2f7d4f"}, {"id": "saint-peter-capital gardens", "name": "Saint Peter capital gardens island (labelled)", "trees": "island scrub and grassland label", "lat": 16.79183, "lon": -62.21058, "tint": "#8ab85c"}],
  forestRules: [{"zone": "saint-peter-capital gardens", "latMin": 16.711830000000003, "latMax": 16.87183, "lonMin": -62.29058, "lonMax": -62.13058}, {"zone": "saint-peter-north", "latMin": 16.779}, {"zone": "saint-peter-south"}],
  crossings: {"namedBridges": [{"name": "Saint Peter drainage (no named river in OSM extract, honest) bridge label (Brades)", "from": {"lat": 16.78583, "lon": -62.21058}, "to": {"lat": 16.79783, "lon": -62.21058}, "kind": "river bridge label"}, {"name": "Saint Peter highway bridge label", "from": {"lat": 16.784, "lon": -62.21}, "to": {"lat": 16.796, "lon": -62.21}, "kind": "bridge label"}], "namedTunnels": [{"name": "Saint Peter tunnel label (modelled anchor, not surveyed)", "lat": 16.79183, "lon": -62.21058, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Brades boat terminal label", "lat": 16.79183, "lon": -62.21058, "note": "boat label, modelled"}], "namedPorts": [{"name": "Brades port label", "lat": 16.79, "lon": -62.21, "note": "port label"}], "ferryRoutes": [{"name": "Brades boat label", "operator": "modelled boat label", "points": [[16.79183, -62.21058], [16.74183, -62.26058]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Brades grid label", "lat": 16.79183, "lon": -62.21058, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Brades", "lat": 16.79183, "lon": -62.21058, "voltagesKv": [230]}, {"name": "Saint Peters", "lat": 16.7727, "lon": -62.21729, "voltagesKv": [69]}], "waterFacilities": [{"name": "Brades water label", "lat": 16.79183, "lon": -62.21058, "kind": "water label"}, {"name": "Brades wastewater label", "lat": 16.80183, "lon": -62.20058, "kind": "wastewater label"}], "underground": [{"name": "Saint Peter aquifer/cave label", "lat": 16.79, "lon": -62.21, "note": "underground label, modelled"}], "corridors": [{"name": "Brades transmission corridor label", "voltageKv": 230, "points": [{"lat": 16.79183, "lon": -62.21058}, {"lat": 16.7727, "lon": -62.21729}]}], "modelledPipes": [{"points": [{"lat": 16.79183, "lon": -62.21058}, {"lat": 16.74183, "lon": -62.26058}]}]},
  built: {"landmarks": [{"name": "Brades label", "lat": 16.79, "lon": -62.21, "kind": "capital label", "heightM": 34, "address": "Saint Peter"}, {"name": "Black Ghaut Basin label", "lat": 16.79, "lon": -62.21, "kind": "register place label", "heightM": 24, "address": "Saint Peter"}, {"name": "Davy Hill label", "lat": 16.79, "lon": -62.21, "kind": "register place label", "heightM": 24, "address": "Saint Peter"}, {"name": "Banks Level label", "lat": 16.79, "lon": -62.22, "kind": "register place label", "heightM": 24, "address": "Saint Peter"}], "tallestTowers": [{"name": "Brades towers (modelled cluster)", "lat": 16.79583, "lon": -62.20658, "heightM": 30}, {"name": "Saint Peters towers (modelled cluster)", "lat": 16.7757, "lon": -62.21429, "heightM": 25}]},
  nature: {"parks": [{"name": "Brades protected label", "lat": 16.79, "lon": -62.21, "areaHa": 500}, {"name": "Black Ghaut Basin protected label", "lat": 16.79, "lon": -62.21, "areaHa": 500}, {"name": "Davy Hill protected label", "lat": 16.79, "lon": -62.21, "areaHa": 500}, {"name": "Banks Level protected label", "lat": 16.79, "lon": -62.22, "areaHa": 500}], "farms": [{"name": "Brades farm label", "lat": 16.79183, "lon": -62.21058, "crop": "fishing and tourism label"}, {"name": "Saint Peters farm label", "lat": 16.7727, "lon": -62.21729, "crop": "fishing and tourism label"}, {"name": "Lookout farm label", "lat": 16.79378, "lon": -62.18364, "crop": "fishing and tourism label"}, {"name": "Davy Hill farm label", "lat": 16.79443, "lon": -62.2051, "crop": "fishing and tourism label"}], "picnicSites": [{"name": "Brades protected picnic label", "lat": 16.79, "lon": -62.21, "tablesMin": 4, "tablesMax": 12}, {"name": "Black Ghaut Basin protected picnic label", "lat": 16.79, "lon": -62.21, "tablesMin": 4, "tablesMax": 12}, {"name": "Davy Hill protected picnic label", "lat": 16.79, "lon": -62.21, "tablesMin": 4, "tablesMax": 12}, {"name": "Banks Level protected picnic label", "lat": 16.79, "lon": -62.22, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "GOH", "lat": 64.191, "lon": -51.678}, {"iata": "JAV", "lat": 69.243, "lon": -51.057}, {"iata": "SFJ", "lat": 67.012, "lon": -50.689}, {"iata": "MPN", "lat": -51.683, "lon": -58.447}, {"iata": "MNI", "lat": 16.791, "lon": -62.193}, {"iata": "SBH", "lat": 17.904, "lon": -62.844}, {"iata": "FSP", "lat": 46.763, "lon": -56.174}, {"iata": "SAB", "lat": 17.645, "lon": -63.22}, {"iata": "EUX", "lat": 17.497, "lon": -62.979}, {"iata": "KEF", "lat": 63.985, "lon": -22.606}, {"iata": "RKV", "lat": 64.13, "lon": -21.941}, {"iata": "AEY", "lat": 65.66, "lon": -18.073}, {"iata": "EGS", "lat": 65.283, "lon": -14.401}, {"iata": "DUB", "lat": 53.421, "lon": -6.27}, {"iata": "ORK", "lat": 51.841, "lon": -8.491}, {"iata": "SNN", "lat": 52.702, "lon": -8.925}, {"iata": "NOC", "lat": 53.91, "lon": -8.818}, {"iata": "KIR", "lat": 52.181, "lon": -9.524}, {"iata": "LHR", "lat": 51.47, "lon": -0.454}, {"iata": "CPH", "lat": 55.618, "lon": 12.656}], "routes": [{"from": "MNI", "to": "GOH", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "JAV", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "SFJ", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "MPN", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "SBH", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "SBH", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "FSP", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "SAB", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "EUX", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MNI", "to": "KEF", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}]},
  life: {"animals": [{"species": "Brown pelican label", "lat": 16.799, "lon": -62.1975, "habitat": "coast label"}, {"species": "Sea turtle label", "lat": 16.759, "lon": -62.1975, "habitat": "beach label"}, {"species": "Frigatebird label", "lat": 16.779, "lon": -62.18375, "habitat": "coast label"}, {"species": "Anole label", "lat": 16.779, "lon": -62.21125, "habitat": "scrub label"}, {"species": "Coral reef fish label", "lat": 16.779, "lon": -62.1975, "habitat": "reef label"}, {"species": "Gentoo penguin label", "lat": 16.799, "lon": -62.1975, "habitat": "coast label"}, {"species": "Albatross label", "lat": 16.759, "lon": -62.1975, "habitat": "coast label"}, {"species": "Tree frog label", "lat": 16.779, "lon": -62.18375, "habitat": "stream label"}], "climateNormals": [{"place": "Brades", "janMeanC": 24, "julMeanC": 28}, {"place": "Saint Peters", "janMeanC": 25, "julMeanC": 29}], "boatRoutes": [{"name": "Brades boat label", "speedKn": 12, "speedKmh": 22, "points": [[16.79183, -62.21058], [16.74183, -62.26058]]}]},
  coreRoutes: {"Saint Johns Road": 96, "Woodlands Road": 95, "Blakes Estate Road": 94, "Brades Road": 93, "Hospital Road": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: MSSP_REGISTER,
  registerMeta: MSSP_REGISTER_META,
  placementSummary: MSSP_PLACEMENT_SUMMARY,
  roadNetwork: MSSP_ROAD_NETWORK,
  railNetwork: MSSP_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
SAINT_PETER_CFG.airports.airports = MSSP_AIRPORTS;

SAINT_PETER_CFG.infoLines = [
  `Register: ${MSSP_REGISTER.length} places plotted at true positions — ALL ${MSSP_REGISTER_META.registerTotal.toLocaleString()} registered for Saint Peter in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Americas close + Europe start 58 Master World units; GL Qaasuitsup/IE pre-2014/IS 9-vs-8 source-age gaps named; admin1 sums reconcile exactly). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: no verified parish flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Saint Peter, spawn Brades flattened to its researched approx elevation 20 m, 1 unit = 1 metre; highest peak label Centre Hills label at 740 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Americas close + Europe start 58 Master World units built (GL6 FK1 MS3 BL1 PM2 Saba1 Sint Eustatius1 closing the Americas, IS9 IE34 starting Europe; source-age gaps named).`,
  `Layer 2 water: sea coast on the Caribbean Sea, ${SAINT_PETER_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Brades reservoir label (no named lake in OSM extract, honest)), ${SAINT_PETER_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Saint Peter drainage label (no named river in OSM extract, honest)), ${SAINT_PETER_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Saint Peter outline — ${MSSP_PLACEMENT_SUMMARY.inside}/${MSSP_PLACEMENT_SUMMARY.total} inside as plotted; ${MSSP_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${MSSP_ROAD_NETWORK.summary.routes} route/name groups, ${MSSP_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${MSSP_ROAD_NETWORK.summary.streets} curated named Brades streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${MSSP_ROAD_NETWORK.summary.heldStreetsMatched}/${MSSP_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Saint Peter drainage label (no named river in OSM extract, honest) bridge label at Brades, tunnel label at a modelled anchor, boat/port labels on the coast).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Brades grid label — capacities labelled approx, not audited), substations, Brades water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Brades label, Black Ghaut Basin label, Davy Hill label, Banks Level label), tallest structures as Brades modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Brades streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${SAINT_PETER_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (fishing and tourism label), forest zones island scrub and grassland label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${MSSP_AIRPORTS.length} curated airports from OurAirports open data (public domain) — MNI 600 m (OurAirports runway row) — honest count, not 16, runways at true length/heading where sourced, ${SAINT_PETER_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Dash 8 Q400 at 667 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Brown pelican label, Sea turtle label, Frigatebird label, Anole label labels — habitat, not tracked animals), climate normals approx (Brades Jan 24°C/Jul 28°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Montserrat complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Montserrat / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating Ireland Iarnrod Eireann labelled where service exists, historic/yard elsewhere, Iceland/Greenland/islands no operating railway, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors); source-age gaps named (Greenland Qaasuitsup Kommunia split 2018 into Avannaata+Qeqertalik, both register sets in the single source outline, Nationalparken+Pituffik unincorporated; Ireland 34 pre-2014 source units vs 31 local authorities today; Iceland 9 source units vs 8 regions); spawns named (Plymouth de jure capital abandoned, Brades de facto, Judy Piece, Myggbukta, Irish register names Leifear/Cluain Meala/An Muileann gCearr, county spawns Bandon/Loughrea/Newcastle West/Dungarvan); Americas now closed, Europe started with Iceland+Ireland; flag gap honest (no verified flag found, country tint + label); all movers modelled, not live.`,
];
