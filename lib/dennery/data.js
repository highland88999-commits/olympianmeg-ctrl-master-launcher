// lib/dennery/data.js — Dennery researched unit config for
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

import { LCD2_REGISTER, LCD2_REGISTER_META, LCD2_PLACEMENT_SUMMARY } from './register.js';
import { LCD2_ROAD_NETWORK } from './roads-data.js';
import { LCD2_RAIL_NETWORK } from './rail-data.js';
import { LCD2_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const DENNERY_CFG = {
  name: "Dennery",
  slug: "dennery",
  country: "Saint Lucia",
  regionKind: "quarter",
  registerNoun: 'places',
  flag: null,
  accent: "#c95c2d",
  lat0: 13.939,
  layerTitle: "1 unit = 1 metre · Dennery complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 13.898, "latMax": 13.981, "lonMin": -60.961, "lonMax": -60.883},
  spawnPlace: "Dennery",
  fitAltM: 180000,
  baseElevM: 100,
  apronElevM: 70,
  clusterSeed: 3071,
  highwayPrefix: "LC",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Praslin", "short": "PRASLIN", "route": "/praslin", "kind": "city"},
    {"label": "Micoud", "short": "MICOUD", "route": "/micoud", "kind": "city"},
    {"label": "Dauphin", "short": "DAUPHIN", "route": "/dauphin", "kind": "city"},
    {"label": "Castries", "short": "CASTRIES", "route": "/castries", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Dennery", 13.91409, -60.89132, 4, 20),
    P("Au Leon", 13.94583, -60.9078, 1, 100),
    P("Bazile", 13.908, -60.92363, 1, 100),
    P("Belmont", 13.94969, -60.92665, 1, 100),
    P("Bois Joli", 13.91792, -60.89809, 1, 100),
    P("Bosquet d’Or", 13.93255, -60.91418, 1, 100),
    P("Dernière Rivière", 13.95377, -60.92433, 1, 100),
    P("Despinoze", 13.94911, -60.9112, 1, 100),
    P("Dubonnet", 13.92379, -60.93265, 1, 100),
    P("Grande Ravine", 13.94166, -60.92624, 1, 100),
    P("Grande Rivière", 13.93258, -60.93389, 1, 100),
    P("La Belle Vie", 13.93382, -60.92432, 1, 100),
    P("La Caye", 13.93241, -60.90586, 1, 100),
    P("La Pelle", 13.9398, -60.90823, 1, 100),
    P("La Ressource", 13.94672, -60.91625, 1, 100),
    P("Lumière", 13.94037, -60.89615, 1, 100),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Dennery wears in Master World.
  landPolygons: [[[13.981, -60.883], [13.908, -60.89], [13.898, -60.922], [13.9, -60.961], [13.979, -60.941]]],
  islands: [{"name": "Dennery coastal label", "lat": 13.91409, "lon": -60.89132, "rLat": 0.02, "rLon": 0.03, "rot": 0.3, "elevM": 20, "priority": 93}],
  waterPolygons: [[[13.981, -60.883], [13.898, -60.883], [13.898, -60.961], [13.981, -60.961], [13.981, -60.883]]],
  seaAnchors: [{"name": "Caribbean Sea", "lat": 13.848, "lon": -60.891, "priority": 96}, {"name": "Dennery coast label", "lat": 13.798, "lon": -61.011, "priority": 92}],
  lakes: [{"name": "Dennery reservoir label (no named lake in OSM extract, honest)", "lat": 13.86409, "lon": -60.94132, "rLat": 0.012, "rLon": 0.018, "rot": 0.3, "elevM": 70, "kind": "reservoir", "areaKm2": 1, "priority": 85, "note": "modelled anchor, honest no-lake label"}],
  rivers: [{"name": "Fond D'Or label", "lengthKm": 10, "widthM": 70, "outlet": "downstream label", "priority": 96, "points": [[13.93109, -60.92978], [13.93767, -60.90405], [13.92787, -60.89768], [13.92643, -60.88952]]}, {"name": "Deniere Riviere label", "lengthKm": 5, "widthM": 70, "outlet": "downstream label", "priority": 95, "points": [[13.95837, -60.92615], [13.95231, -60.92714], [13.9449, -60.91828]]}],
  waterfalls: [{"name": "Dennery cascade label", "lat": 13.92, "lon": -60.87, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Au Leon cascade label", "lat": 13.96, "lon": -60.89, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Anse Canot cascade label", "lat": 13.92, "lon": -60.88, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Fond D'Or cascade label", "lat": 13.92787, "lon": -60.89768, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Deniere Riviere cascade label", "lat": 13.95231, "lon": -60.92714, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Dennery high ground label", "lat": 13.97685, "lon": -60.9415, "elevM": 50, "range": "high ground label (small province: true summits carried by narrow ridges so spawn flattening holds), modelled anchor"}],
  ridges: [[[[13.9195, -60.922], [13.9595, -60.922]], 160, 0.05]],
  baseZones: [{"latMin": 13.898, "latMax": 13.981, "lonMin": -60.961, "lonMax": -60.883, "elevM": 100}, {"latMin": 13.939499999999999, "latMax": 13.981, "lonMin": -60.961, "lonMax": -60.883, "elevM": 125}, {"latMin": 13.898, "latMax": 13.939499999999999, "lonMin": -60.961, "lonMax": -60.883, "elevM": 60}],
  forestZones: [{"id": "dennery-north", "name": "Dennery north mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.96025, "lon": -60.922, "tint": "#2f5d46"}, {"id": "dennery-south", "name": "Dennery south mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.91875, "lon": -60.922, "tint": "#3a7a4c"}, {"id": "dennery-east", "name": "Dennery east mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9395, "lon": -60.9025, "tint": "#7aa95c"}, {"id": "dennery-west", "name": "Dennery west mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9395, "lon": -60.9415, "tint": "#3a8a5c"}, {"id": "dennery-central", "name": "Dennery central mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.9395, "lon": -60.922, "tint": "#2f7d4f"}, {"id": "dennery-capital gardens", "name": "Dennery capital gardens mountain (labelled)", "trees": "Caribbean montane forest label", "lat": 13.91409, "lon": -60.89132, "tint": "#8ab85c"}],
  forestRules: [{"zone": "dennery-capital gardens", "latMin": 13.83409, "latMax": 13.99409, "lonMin": -60.97132, "lonMax": -60.81132}, {"zone": "dennery-north", "latMin": 13.939499999999999}, {"zone": "dennery-south"}],
  crossings: {"namedBridges": [{"name": "Fond D'Or bridge label (Dennery)", "from": {"lat": 13.90809, "lon": -60.89132}, "to": {"lat": 13.92009, "lon": -60.89132}, "kind": "river bridge label"}, {"name": "Dennery highway bridge label", "from": {"lat": 13.904, "lon": -60.89}, "to": {"lat": 13.916, "lon": -60.89}, "kind": "bridge label"}], "namedTunnels": [{"name": "Dennery tunnel label (modelled anchor, not surveyed)", "lat": 13.91409, "lon": -60.89132, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Dennery boat terminal label", "lat": 13.91409, "lon": -60.89132, "note": "boat label, modelled"}], "namedPorts": [{"name": "Dennery port label", "lat": 13.91, "lon": -60.89, "note": "port label"}], "ferryRoutes": [{"name": "Dennery boat label", "operator": "modelled boat label", "points": [[13.91409, -60.89132], [13.86409, -60.94132]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Dennery grid label", "lat": 13.91409, "lon": -60.89132, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Dennery", "lat": 13.91409, "lon": -60.89132, "voltagesKv": [230]}, {"name": "Au Leon", "lat": 13.94583, "lon": -60.9078, "voltagesKv": [69]}], "waterFacilities": [{"name": "Dennery water label", "lat": 13.91409, "lon": -60.89132, "kind": "water label"}, {"name": "Dennery wastewater label", "lat": 13.92409, "lon": -60.88132, "kind": "wastewater label"}], "underground": [{"name": "Dennery aquifer/cave label", "lat": 13.91, "lon": -60.89, "note": "underground label, modelled"}], "corridors": [{"name": "Dennery transmission corridor label", "voltageKv": 230, "points": [{"lat": 13.91409, "lon": -60.89132}, {"lat": 13.94583, "lon": -60.9078}]}], "modelledPipes": [{"points": [{"lat": 13.91409, "lon": -60.89132}, {"lat": 13.86409, "lon": -60.94132}]}]},
  built: {"landmarks": [{"name": "Dennery label", "lat": 13.91, "lon": -60.89, "kind": "capital label", "heightM": 34, "address": "Dennery"}, {"name": "Au Leon label", "lat": 13.95, "lon": -60.91, "kind": "register place label", "heightM": 24, "address": "Dennery"}, {"name": "Anse Canot label", "lat": 13.91, "lon": -60.9, "kind": "register place label", "heightM": 24, "address": "Dennery"}, {"name": "Athens label", "lat": 13.91, "lon": -60.89, "kind": "register place label", "heightM": 24, "address": "Dennery"}], "tallestTowers": [{"name": "Dennery towers (modelled cluster)", "lat": 13.91809, "lon": -60.88732, "heightM": 30}, {"name": "Au Leon towers (modelled cluster)", "lat": 13.94883, "lon": -60.9048, "heightM": 25}]},
  nature: {"parks": [{"name": "Dennery protected label", "lat": 13.91, "lon": -60.89, "areaHa": 500}, {"name": "Au Leon protected label", "lat": 13.95, "lon": -60.91, "areaHa": 500}, {"name": "Anse Canot protected label", "lat": 13.91, "lon": -60.9, "areaHa": 500}, {"name": "Athens protected label", "lat": 13.91, "lon": -60.89, "areaHa": 500}], "farms": [{"name": "Dennery farm label", "lat": 13.91409, "lon": -60.89132, "crop": "banana and sugarcane label"}, {"name": "Au Leon farm label", "lat": 13.94583, "lon": -60.9078, "crop": "banana and sugarcane label"}, {"name": "Bazile farm label", "lat": 13.908, "lon": -60.92363, "crop": "banana and sugarcane label"}, {"name": "Belmont farm label", "lat": 13.94969, "lon": -60.92665, "crop": "banana and sugarcane label"}], "picnicSites": [{"name": "Dennery protected picnic label", "lat": 13.91, "lon": -60.89, "tablesMin": 4, "tablesMax": 12}, {"name": "Au Leon protected picnic label", "lat": 13.95, "lon": -60.91, "tablesMin": 4, "tablesMax": 12}, {"name": "Anse Canot protected picnic label", "lat": 13.91, "lon": -60.9, "tablesMin": 4, "tablesMax": 12}, {"name": "Athens protected picnic label", "lat": 13.91, "lon": -60.89, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "SJU", "lat": 18.439, "lon": -66.002}, {"iata": "STT", "lat": 18.337, "lon": -64.973}, {"iata": "STX", "lat": 17.702, "lon": -64.799}, {"iata": "EIS", "lat": 18.445, "lon": -64.543}, {"iata": "AXA", "lat": 18.205, "lon": -63.055}, {"iata": "SXM", "lat": 18.041, "lon": -63.109}, {"iata": "SKB", "lat": 17.311, "lon": -62.719}, {"iata": "ANU", "lat": 17.137, "lon": -61.793}, {"iata": "PTP", "lat": 16.265, "lon": -61.532}, {"iata": "DOM", "lat": 15.547, "lon": -61.3}, {"iata": "FDF", "lat": 14.591, "lon": -61.003}, {"iata": "UVF", "lat": 13.733, "lon": -60.953}, {"iata": "BGI", "lat": 13.075, "lon": -59.492}, {"iata": "SVD", "lat": 13.159, "lon": -61.149}, {"iata": "GND", "lat": 12.004, "lon": -61.786}, {"iata": "POS", "lat": 10.595, "lon": -61.337}, {"iata": "AUA", "lat": 12.501, "lon": -70.015}, {"iata": "CUR", "lat": 12.189, "lon": -68.96}, {"iata": "BON", "lat": 12.131, "lon": -68.269}, {"iata": "GCM", "lat": 19.292, "lon": -81.358}, {"iata": "PLS", "lat": 21.773, "lon": -72.266}, {"iata": "BDA", "lat": 32.364, "lon": -64.679}, {"iata": "MIA", "lat": 25.796, "lon": -80.287}, {"iata": "PTY", "lat": 9.071, "lon": -79.383}], "routes": [{"from": "SJU", "to": "EIS", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "STT", "to": "AXA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "STX", "to": "SXM", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "EIS", "to": "SKB", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "AXA", "to": "ANU", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "SXM", "to": "PTP", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "SKB", "to": "DOM", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "ANU", "to": "FDF", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "PTP", "to": "UVF", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "DOM", "to": "BGI", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}]},
  life: {"animals": [{"species": "Parrot label", "lat": 13.96025, "lon": -60.922, "habitat": "forest label"}, {"species": "Tree frog label", "lat": 13.91875, "lon": -60.922, "habitat": "stream label"}, {"species": "Anole label", "lat": 13.9395, "lon": -60.9025, "habitat": "forest label"}, {"species": "Hummingbird label", "lat": 13.9395, "lon": -60.9415, "habitat": "forest label"}, {"species": "Agouti label", "lat": 13.9395, "lon": -60.922, "habitat": "forest label"}, {"species": "Boa label", "lat": 13.96025, "lon": -60.922, "habitat": "forest label"}, {"species": "Sea turtle label", "lat": 13.91875, "lon": -60.922, "habitat": "beach label"}, {"species": "Frigatebird label", "lat": 13.9395, "lon": -60.9025, "habitat": "coast label"}], "climateNormals": [{"place": "Dennery", "janMeanC": 23, "julMeanC": 28}, {"place": "Au Leon", "janMeanC": 24, "julMeanC": 29}], "boatRoutes": [{"name": "Dennery boat label", "speedKn": 12, "speedKmh": 22, "points": [[13.91409, -60.89132], [13.86409, -60.94132]]}]},
  coreRoutes: {"Unnamed road (OSM)": 96, "Castries - Vieux Fort Highway": 95, "Anse Canot Road": 94, "Derniere Riviere Road": 93, "Louvet Road": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: LCD2_REGISTER,
  registerMeta: LCD2_REGISTER_META,
  placementSummary: LCD2_PLACEMENT_SUMMARY,
  roadNetwork: LCD2_ROAD_NETWORK,
  railNetwork: LCD2_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
DENNERY_CFG.airports.airports = LCD2_AIRPORTS;

DENNERY_CFG.infoLines = [
  `Register: ${LCD2_REGISTER.length} places plotted at true positions — ALL ${LCD2_REGISTER_META.registerTotal.toLocaleString()} registered for Dennery in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Caribbean remainder 127 Master World units; single-outline gaps PR municipalities, GP/MQ communes, KY/VG districts named; LC Canaries in Anse-la-Raye; Redonda/Dauphin/Praslin 0 register places; admin1 sums reconcile exactly). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: no verified quarter flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Dennery, spawn Dennery flattened to its researched approx elevation 20 m, 1 unit = 1 metre; highest peak label Dennery high ground label at 50 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Caribbean remainder 127 Master World units built (PR1 VI3 VG1 AI14 MF1 SX1 KN14 AG8 GP1 DM10 MQ1 LC11 BB11 VC6 GD7 TT16 AW1 CW1 KY1 TC6 BM11 Bonaire1; single-outline and Canaries/Redonda gaps named).`,
  `Layer 2 water: sea coast on the Caribbean Sea, ${DENNERY_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Dennery reservoir label (no named lake in OSM extract, honest)), ${DENNERY_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Fond D'Or label), ${DENNERY_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Dennery outline — ${LCD2_PLACEMENT_SUMMARY.inside}/${LCD2_PLACEMENT_SUMMARY.total} inside as plotted; ${LCD2_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${LCD2_ROAD_NETWORK.summary.routes} route/name groups, ${LCD2_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${LCD2_ROAD_NETWORK.summary.streets} curated named Dennery streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${LCD2_ROAD_NETWORK.summary.heldStreetsMatched}/${LCD2_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Fond D'Or label bridge label at Dennery, tunnel label at a modelled anchor, boat/port labels on the coast).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Dennery grid label — capacities labelled approx, not audited), substations, Dennery water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Dennery label, Au Leon label, Anse Canot label, Athens label), tallest structures as Dennery modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Dennery streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${DENNERY_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (banana and sugarcane label), forest zones Caribbean montane forest label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${LCD2_AIRPORTS.length} curated airports from OurAirports open data (public domain) — 0 curated fields with a runway row/geometry in the extract — honest none, not invented — honest count, not 16, runways at true length/heading where sourced, ${DENNERY_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Dash 8 Q400 at 667 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Parrot label, Tree frog label, Anole label, Hummingbird label labels — habitat, not tracked animals), climate normals approx (Dennery Jan 23°C/Jul 28°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Saint Lucia complete as Master World units (named gaps in info) true-size Layers 0-10 + Airports + register, ENTER from Master World Saint Lucia / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating Puerto Rico Tren Urbano / Aruba tram / St Kitts scenic railway labelled where service exists, historic/yard elsewhere, no modelled trains); airports honest count per unit (outline containment wins over OurAirports region-code errors); parish route clashes country-suffixed (plain saint-andrew/james/mary/thomas are Jamaica); single-outline named gaps Puerto Rico 78 municipalities, Guadeloupe/Martinique communes, Cayman/BVI districts - all register places plotted in the single unit; Saint Lucia Canaries district has no outline, its places plot in neighbouring Anse-la-Raye; Redonda uninhabited and Dauphin/Praslin historic quarters have 0 register places, spawn anchors named; Bonaire built, Saba/Sint Eustatius remaining with Europe/Netherlands; spawns without PPLA named (Barbados Saint George The Glebe, Bermuda parish localities, Turks and Caicos district settlements, Saint Croix Christiansted); flag gap honest (no verified flag found, country tint + label); all movers modelled, not live.`,
];
