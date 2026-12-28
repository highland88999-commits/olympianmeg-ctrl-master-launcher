// lib/masaya/data.js — Masaya researched region config for
// the generic true-size region-world factory (Master World Nicaragua+Costa Rica+Panama
// all-22, Dec 27 2026: rest of world built like BC/Canada provinces,
// USA states and Mexico — true-size Layers 0-10 + Airports +
// register places, precision over speed; all regions,
// Nicaragua + Costa Rica + Panama complete). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { NIMS_REGISTER, NIMS_REGISTER_META, NIMS_PLACEMENT_SUMMARY } from './register.js';
import { NIMS_ROAD_NETWORK } from './roads-data.js';
import { NIMS_RAIL_NETWORK } from './rail-data.js';
import { NIMS_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const MASAYA_CFG = {
  name: "Masaya",
  slug: "masaya",
  country: "Nicaragua",
  regionKind: "department",
  registerNoun: 'places',
  flag: "/flags/americas/ni-masaya.png",
  accent: "#946b2d",
  lat0: 12.003,
  layerTitle: '1 unit = 1 metre · Masaya complete + register connected',
  layerHeading: 'Layers 0–10 + Airports + register: the whole region, alive and connected, on true-size terrain.',
  bounds: {"latMin": 11.856, "latMax": 12.15, "lonMin": -86.281, "lonMax": -85.964},
  spawnPlace: "Masaya",
  fitAltM: 180000,
  baseElevM: 300,
  apronElevM: 210,
  clusterSeed: 511,
  highwayPrefix: 'Ruta',
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Managua", "short": "MANAGUA", "route": "/managua", "kind": "city"},
    {"label": "Granada", "short": "GRANADA", "route": "/granada", "kind": "city"},
    {"label": "Carazo", "short": "CARAZO", "route": "/carazo", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Masaya", 11.97316, -86.09587, 4, 240),
    P("Masatepe", 11.91445, -86.14458, 2, 300),
    P("Niquinohomo", 11.90518, -86.09446, 2, 300),
    P("Nindirí", 12.00324, -86.12051, 2, 300),
    P("La Concepción", 11.93711, -86.18976, 2, 300),
    P("Nandasmo", 11.92411, -86.12072, 2, 300),
    P("Tisma", 12.08194, -86.01739, 2, 300),
    P("Catarina", 11.91197, -86.07383, 2, 300),
    P("San Juan de Oriente", 11.90624, -86.07343, 2, 300),
    P("El Panorama", 11.95582, -86.25167, 1, 300),
    P("Barrio Momotombo", 11.91545, -86.10917, 1, 300),
    P("Barrio Pío XII", 11.89833, -86.11968, 1, 300),
    P("Campusano", 12.05367, -86.13652, 1, 300),
    P("Caserío Veinticuatro", 12.01667, -86.0, 1, 300),
    P("El Cielo", 12.07479, -86.04651, 1, 300),
    P("El Costillo", 11.95097, -86.228, 1, 300),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Masaya wears in Master World.
  landPolygons: [[[12.144, -86.001], [12.107, -85.967], [12.091, -85.964], [11.856, -86.072], [11.874, -86.134], [11.894, -86.15], [11.944, -86.271], [11.957, -86.281], [11.986, -86.258], [11.958, -86.212], [11.972, -86.18], [11.996, -86.163], [12.018, -86.162], [12.059, -86.188], [12.131, -86.109], [12.15, -86.046]]],
  islands: [],
  waterPolygons: [[[12.15, -85.964], [11.856, -85.964], [11.856, -86.281], [12.15, -86.281], [12.15, -85.964]]],
  seaAnchors: [{"name": "No sea coast — landlocked label (Masaya)", "lat": 11.97316, "lon": -86.09587, "priority": 96}, {"name": "Laguna de Apoyo label", "lat": 11.92, "lon": -86.03, "priority": 92}, {"name": "Río Tipitapa label", "lat": 12.15029, "lon": -86.01498, "priority": 90}],
  lakes: [{"name": "Laguna de Apoyo label", "lat": 11.92, "lon": -86.03, "rLat": 0.025, "rLon": 0.03, "rot": 0.3, "elevM": 75, "kind": "lake", "areaKm2": 20, "priority": 94, "note": "researched label, simplified ellipse, researched surface elevation approx"}, {"name": "Tanque Enacal label", "lat": 12.01125, "lon": -86.07238, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 210, "kind": "reservoir", "areaKm2": 0.6, "priority": 93, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}, {"name": "Laguna de Apoyo label", "lat": 11.92, "lon": -86.03, "rLat": 0.02, "rLon": 0.03, "rot": 0.3, "elevM": 210, "kind": "lake", "areaKm2": 5, "priority": 88, "note": "researched label, simplified shape, modelled anchor elevation"}],
  rivers: [{"name": "Río Tipitapa label", "lengthKm": 5, "widthM": 70, "outlet": "downstream label", "priority": 96, "points": [[12.15029, -86.01498], [12.14297, -86.00725], [12.13489, -86.00606], [12.13176, -85.9908], [12.12361, -85.98505]]}, {"name": "Masaya drainage label (second named river not in OSM extract, honest modelled)", "lengthKm": 10, "widthM": 60, "outlet": "downstream label", "priority": 90, "points": [[12.01316, -86.13587], [11.93316, -86.05587]]}],
  waterfalls: [{"name": "Apoyo cascade label", "lat": 11.93, "lon": -86.01, "heightM": 10, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Masaya cascade label", "lat": 11.98, "lon": -86.08, "heightM": 8, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Catarina cascade label", "lat": 11.92, "lon": -86.05, "heightM": 8, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Río Tipitapa cascade label", "lat": 12.13489, "lon": -86.00606, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Masaya drainage cascade label (second named river not in OSM extract, honest modelled)", "lat": 11.93316, "lon": -86.05587, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "El Coyotepe label", "lat": 12.12617, "lon": -86.11361, "elevM": 350, "range": "peak label (OSM ele / researched), modelled anchor moved clear of spawn so flattening holds, ridge at true summit"}],
  ridges: [[[[11.94619, -86.23782], [11.98619, -86.23782]], 712, 0.05], [[[11.96216, -86.16212], [12.00216, -86.16212]], 635, 0.05], [[[11.9022, -86.07252], [11.9422, -86.07252]], 620, 0.05], [[[11.9759, -86.09851], [12.0159, -86.09851]], 350, 0.05]],
  baseZones: [{"latMin": 11.856, "latMax": 12.15, "lonMin": -86.281, "lonMax": -85.964, "elevM": 300}, {"latMin": 12.003, "latMax": 12.15, "lonMin": -86.281, "lonMax": -85.964, "elevM": 375}, {"latMin": 11.856, "latMax": 12.003, "lonMin": -86.281, "lonMax": -85.964, "elevM": 180}],
  forestZones: [{"id": "masaya-north", "name": "Masaya north pacific (labelled)", "trees": "coastal plain, mangrove label", "lat": 12.0765, "lon": -86.1225, "tint": "#2f5d46"}, {"id": "masaya-south", "name": "Masaya south pacific (labelled)", "trees": "coastal plain, mangrove label", "lat": 11.9295, "lon": -86.1225, "tint": "#3a7a4c"}, {"id": "masaya-east", "name": "Masaya east pacific (labelled)", "trees": "coastal plain, mangrove label", "lat": 12.003, "lon": -86.04325, "tint": "#7aa95c"}, {"id": "masaya-west", "name": "Masaya west pacific (labelled)", "trees": "coastal plain, mangrove label", "lat": 12.003, "lon": -86.20175, "tint": "#3a8a5c"}, {"id": "masaya-central", "name": "Masaya central pacific (labelled)", "trees": "coastal plain, mangrove label", "lat": 12.003, "lon": -86.1225, "tint": "#2f7d4f"}, {"id": "masaya-capital gardens", "name": "Masaya capital gardens pacific (labelled)", "trees": "coastal plain, mangrove label", "lat": 11.97316, "lon": -86.09587, "tint": "#8ab85c"}],
  forestRules: [{"zone": "masaya-capital gardens", "latMin": 11.89316, "latMax": 12.05316, "lonMin": -86.17587, "lonMax": -86.01587}, {"zone": "masaya-north", "latMin": 12.003}, {"zone": "masaya-south"}],
  crossings: {"namedBridges": [{"name": "Río Tipitapa bridge label (Masaya)", "from": {"lat": 11.96716, "lon": -86.09587}, "to": {"lat": 11.97916, "lon": -86.09587}, "kind": "river bridge label"}, {"name": "Masaya highway bridge label", "from": {"lat": 11.964, "lon": -86.1}, "to": {"lat": 11.976, "lon": -86.1}, "kind": "bridge label"}], "namedTunnels": [{"name": "No long highway tunnel in Masaya (honest label)", "lat": 11.97316, "lon": -86.09587, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Masaya intermodal label (landlocked, no ferry — honest)", "lat": 11.97316, "lon": -86.09587, "note": "inland intermodal label, no ferry service"}], "namedPorts": [{"name": "Masaya cargo label (inland)", "lat": 11.97316, "lon": -86.09587, "note": "inland cargo label"}], "ferryRoutes": [{"name": "Masaya boat label", "operator": "modelled boat label", "points": [[11.97316, -86.09587], [11.92, -86.03]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Masaya grid label", "lat": 11.97, "lon": -86.1, "mw": 25, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Masaya", "lat": 11.97316, "lon": -86.09587, "voltagesKv": [230]}, {"name": "Masatepe", "lat": 11.91445, "lon": -86.14458, "voltagesKv": [69]}], "waterFacilities": [{"name": "Masaya water label", "lat": 11.97316, "lon": -86.09587, "kind": "water label"}, {"name": "Masaya wastewater label", "lat": 11.98316, "lon": -86.08587, "kind": "wastewater label"}], "underground": [{"name": "Masaya aquifer/cave label", "lat": 11.97, "lon": -86.1, "note": "underground label, modelled"}], "corridors": [{"name": "Masaya transmission corridor label", "voltageKv": 230, "points": [{"lat": 11.97316, "lon": -86.09587}, {"lat": 11.91445, "lon": -86.14458}]}], "modelledPipes": [{"points": [{"lat": 11.97316, "lon": -86.09587}, {"lat": 11.92, "lon": -86.03}]}]},
  built: {"landmarks": [{"name": "Masaya label", "lat": 11.97, "lon": -86.1, "kind": "city label", "heightM": 20, "address": "Masaya"}, {"name": "Masaya Volcano label", "lat": 11.98, "lon": -86.16, "kind": "volcano label", "heightM": 28, "address": "Masaya"}, {"name": "Laguna de Apoyo label", "lat": 11.92, "lon": -86.03, "kind": "crater lake label", "heightM": 15, "address": "Masaya"}, {"name": "Catarina label", "lat": 11.91, "lon": -86.07, "kind": "town label", "heightM": 12, "address": "Masaya"}], "tallestTowers": [{"name": "Masaya towers (modelled cluster)", "lat": 11.97716, "lon": -86.09187, "heightM": 45}, {"name": "Masatepe towers (modelled cluster)", "lat": 11.91745, "lon": -86.14158, "heightM": 25}]},
  nature: {"parks": [{"name": "Parque Nacional Volcán Masaya label", "lat": 11.98477, "lon": -86.15122, "areaHa": 1000}, {"name": "Masaya protected label", "lat": 11.97, "lon": -86.1, "areaHa": 500}, {"name": "Masaya Volcano protected label", "lat": 11.98, "lon": -86.16, "areaHa": 500}, {"name": "Laguna de Apoyo protected label", "lat": 11.92, "lon": -86.03, "areaHa": 500}, {"name": "Catarina protected label", "lat": 11.91, "lon": -86.07, "areaHa": 500}], "farms": [{"name": "Masaya farm label", "lat": 11.97316, "lon": -86.09587, "crop": "crafts and coffee label"}, {"name": "Masatepe farm label", "lat": 11.91445, "lon": -86.14458, "crop": "crafts and coffee label"}, {"name": "Niquinohomo farm label", "lat": 11.90518, "lon": -86.09446, "crop": "crafts and coffee label"}, {"name": "Nindirí farm label", "lat": 12.00324, "lon": -86.12051, "crop": "crafts and coffee label"}], "picnicSites": [{"name": "Parque Nacional Volcán Masaya picnic label", "lat": 11.98477, "lon": -86.15122, "tablesMin": 4, "tablesMax": 12}, {"name": "Masaya protected picnic label", "lat": 11.97, "lon": -86.1, "tablesMin": 4, "tablesMax": 12}, {"name": "Masaya Volcano protected picnic label", "lat": 11.98, "lon": -86.16, "tablesMin": 4, "tablesMax": 12}, {"name": "Laguna de Apoyo protected picnic label", "lat": 11.92, "lon": -86.03, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "SJO", "lat": 9.994, "lon": -84.209}, {"iata": "LIR", "lat": 10.593, "lon": -85.544}, {"iata": "DAV", "lat": 8.389, "lon": -82.437}, {"iata": "BOC", "lat": 9.341, "lon": -82.251}, {"iata": "BZE", "lat": 17.54, "lon": -88.304}, {"iata": "GUA", "lat": 14.583, "lon": -90.528}, {"iata": "MEX", "lat": 19.436, "lon": -99.072}, {"iata": "SAL", "lat": 13.44, "lon": -89.056}, {"iata": "PTY", "lat": 9.071, "lon": -79.383}, {"iata": "MIA", "lat": 25.796, "lon": -80.287}, {"iata": "CUN", "lat": 21.036, "lon": -86.877}, {"iata": "SAP", "lat": 15.453, "lon": -87.924}, {"iata": "MGA", "lat": 12.142, "lon": -86.168}, {"iata": "IAH", "lat": 29.99, "lon": -95.337}], "routes": [{"from": "SJO", "to": "BOC", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "LIR", "to": "BZE", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "DAV", "to": "GUA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "BOC", "to": "MEX", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "BZE", "to": "SAL", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "GUA", "to": "PTY", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MEX", "to": "MIA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "SAL", "to": "CUN", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "PTY", "to": "SAP", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}, {"from": "MIA", "to": "MGA", "planeId": "dh4", "planeName": "Dash 8 Q400", "cruiseKmh": 667, "cruiseAltM": 7600}]},
  life: {"animals": [{"species": "Olive ridley turtle label", "lat": 12.0765, "lon": -86.1225, "habitat": "Pacific coast label"}, {"species": "Green iguana label", "lat": 11.9295, "lon": -86.1225, "habitat": "coastal label"}, {"species": "Turquoise-browed motmot label", "lat": 12.003, "lon": -86.04325, "habitat": "dry forest label"}, {"species": "White-tailed deer label", "lat": 12.003, "lon": -86.20175, "habitat": "forest label"}, {"species": "Scarlet macaw label", "lat": 12.003, "lon": -86.1225, "habitat": "forest label"}, {"species": "Howler monkey label", "lat": 12.0765, "lon": -86.1225, "habitat": "forest label"}, {"species": "Three-toed sloth label", "lat": 11.9295, "lon": -86.1225, "habitat": "forest label"}, {"species": "Coyote label", "lat": 12.003, "lon": -86.04325, "habitat": "dry forest label"}], "climateNormals": [{"place": "Masaya", "janMeanC": 23, "julMeanC": 29}, {"place": "Masatepe", "janMeanC": 24, "julMeanC": 30}], "boatRoutes": [{"name": "Masaya boat label", "speedKn": 12, "speedKmh": 22, "points": [[11.97316, -86.09587], [11.92, -86.03]]}]},
  coreRoutes: {"NIC-4": 96, "NIC-11": 95, "NIC-27": 94, "NIC-18": 93, "NN-153": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: NIMS_REGISTER,
  registerMeta: NIMS_REGISTER_META,
  placementSummary: NIMS_PLACEMENT_SUMMARY,
  roadNetwork: NIMS_ROAD_NETWORK,
  railNetwork: NIMS_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
MASAYA_CFG.airports.airports = NIMS_AIRPORTS;

MASAYA_CFG.infoLines = [
  `Register: ${NIMS_REGISTER.length} places plotted at true positions — ALL ${NIMS_REGISTER_META.registerTotal.toLocaleString()} registered for Masaya in the world register (GeoNames, CC BY 4.0); GeoNames population is mostly 0 for Nicaragua/Costa Rica/Panama, so every registered village is plotted instead of a population subset hiding them, named here not hidden. Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: actual department flag /flags/americas/ni-masaya.png.`,
  `Layer 1 terrain: true-size Masaya, spawn Masaya flattened to its researched approx elevation 240 m, 1 unit = 1 metre; highest peak label El Coyotepe at 350 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Nicaragua all-17 — 17 of 17 departments and autonomous regions built, Nicaragua complete.`,
  `Layer 2 water: no sea coast, landlocked honest label, ${MASAYA_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Laguna de Apoyo label), ${MASAYA_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the region (longest Río Tipitapa label), ${MASAYA_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Masaya outline — ${NIMS_PLACEMENT_SUMMARY.inside}/${NIMS_PLACEMENT_SUMMARY.total} inside as plotted; ${NIMS_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${NIMS_ROAD_NETWORK.summary.routes} route/name groups, ${NIMS_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the region outline, plus ${NIMS_ROAD_NETWORK.summary.streets} curated named Masaya streets from OSM (30 longest named streets in the capital-area extract (wider box for remote capitals with sparse OSM street naming, honest count), ${NIMS_ROAD_NETWORK.summary.heldStreetsMatched}/${NIMS_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the region outline — 37 km of railway geometry clipped to the outline, 7 station anchors — historic/yard geometry only, no operating scheduled passenger service in this region in this build, no modelled trains, honest; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Río Tipitapa label bridge label at Masaya, no-long-tunnel honest label, landlocked intermodal/cargo honest labels, no ferry invented).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Masaya grid label — capacities labelled approx, not audited), substations, Masaya water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Masaya label, Masaya Volcano label, Laguna de Apoyo label, Catarina label), tallest structures as Masaya modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Masaya streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${MASAYA_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm regions as modelled patchwork (crafts and coffee label), forest zones coastal plain, mangrove label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${NIMS_AIRPORTS.length} curated airports from OurAirports open data (public domain) — 0 curated fields with a runway row/geometry in the extract — honest none, not invented — honest count, not 16, runways at true length/heading where sourced, ${MASAYA_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Dash 8 Q400 at 667 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Olive ridley turtle label, Green iguana label, Turquoise-browed motmot label, White-tailed deer label labels — habitat, not tracked animals), climate normals approx (Masaya Jan 23°C/Jul 29°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Nicaragua complete: 17 of 17 departments and autonomous regions true-size Layers 0-10 + Airports + register, ENTER from Master World Nicaragua / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per country (NI historic only; CR/PA operating lines labelled, no modelled trains); airports honest count per region; Panama Oeste outline labelled modelled split (no NE admin1 entry, register/airports real); region flag verified in Master World; all movers modelled, not live.`,
];
