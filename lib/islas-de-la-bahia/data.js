// lib/islas-de-la-bahia/data.js — Islas de la Bahía researched department config for
// the generic true-size region-world factory (Master World Honduras+El Salvador
// all-22, Dec 27 2026: rest of world built like BC/Canada provinces,
// USA states and Mexico — true-size Layers 0-10 + Airports +
// register places, precision over speed; all departments,
// Honduras + El Salvador complete). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { HNIB_REGISTER, HNIB_REGISTER_META, HNIB_PLACEMENT_SUMMARY } from './register.js';
import { HNIB_ROAD_NETWORK } from './roads-data.js';
import { HNIB_RAIL_NETWORK } from './rail-data.js';
import { HNIB_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const ISLAS_DE_LA_BAHIA_CFG = {
  name: "Islas de la Bahía",
  slug: "islas-de-la-bahia",
  country: "Honduras",
  regionKind: 'department',
  registerNoun: 'places',
  flag: null,
  accent: "#2299aa",
  lat0: 16.75,
  layerTitle: '1 unit = 1 metre · Islas de la Bahía complete + register connected',
  layerHeading: 'Layers 0–10 + Airports + register: the whole department, alive and connected, on true-size terrain.',
  bounds: {"latMin": 16.066, "latMax": 17.434, "lonMin": -86.997, "lonMax": -83.907},
  spawnPlace: "Coxen Hole",
  fitAltM: 429471,
  baseElevM: 60,
  apronElevM: 42,
  clusterSeed: 411,
  highwayPrefix: 'Ruta',
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Atlántida", "short": "ATLÁNTIDA", "route": "/atlantida", "kind": "city"},
    {"label": "Colón", "short": "COLÓN", "route": "/colon", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Coxen Hole", 16.31553, -86.53966, 4, 10),
    P("Guanaja", 16.44186, -85.88717, 1, 60),
    P("French Harbor", 16.35, -86.43333, 1, 60),
    P("Sandy Bay", 16.32923, -86.56446, 1, 60),
    P("Mangrove Bight", 16.46667, -85.88333, 1, 60),
    P("Savannah Bight", 16.48458, -85.84474, 1, 60),
    P("Antoneys Cay", 16.32451, -86.57475, 1, 60),
    P("Arrozal", 16.38333, -86.38333, 1, 60),
    P("Bodden Bight", 16.4, -86.36667, 1, 60),
    P("Brick Bay", 16.33333, -86.5, 1, 60),
    P("Cayos Arriba", 16.48333, -85.86667, 1, 60),
    P("Coconut Garden", 16.31667, -86.53333, 1, 60),
    P("Corozal", 16.34604, -86.51463, 1, 60),
    P("Diamond Rock", 16.41667, -86.3, 1, 60),
    P("Dixon Cove", 16.32858, -86.50412, 1, 60),
    P("Dixon’s Cove", 16.35, -86.5, 1, 60),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Islas de la Bahía wears in Master World.
  landPolygons: [[[16.285, -86.607], [16.309, -86.599], [16.332, -86.57], [16.397, -86.44], [16.433, -86.302], [16.428, -86.182], [16.412, -86.224], [16.413, -86.312], [16.352, -86.453], [16.325, -86.491], [16.313, -86.548], [16.269, -86.601]], [[16.462, -85.911], [16.503, -85.884], [16.517, -85.851], [16.498, -85.817], [16.486, -85.822], [16.484, -85.844], [16.452, -85.863], [16.451, -85.882], [16.403, -85.947], [16.412, -85.951], [16.455, -85.927]], [[16.127, -86.879], [16.093, -86.879], [16.09, -86.913], [16.066, -86.964], [16.084, -86.997], [16.117, -86.944]], [[17.434, -83.927], [17.414, -83.907], [17.394, -83.927], [17.414, -83.947]]],
  islands: [{"name": "Roatan label", "lat": 16.35, "lon": -86.45, "rLat": 0.035, "rLon": 0.16, "rot": 0.3, "elevM": 60, "priority": 92}, {"name": "Utila label", "lat": 16.1, "lon": -86.9, "rLat": 0.02, "rLon": 0.05, "rot": 0.3, "elevM": 40, "priority": 90}, {"name": "Guanaja label", "lat": 16.48, "lon": -85.89, "rLat": 0.025, "rLon": 0.07, "rot": 0.3, "elevM": 80, "priority": 90}],
  waterPolygons: [[[17.434, -83.907], [16.066, -83.907], [16.066, -86.997], [17.434, -86.997], [17.434, -83.907]]],
  seaAnchors: [{"name": "Caribbean Sea", "lat": 16.75, "lon": -83.827, "priority": 96}, {"name": "Islas de la Bahía coast label", "lat": 16.096, "lon": -85.452, "priority": 92}],
  lakes: [{"name": "Turtle Harbour Pond label", "lat": 16.10033, "lon": -86.93349, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 42, "kind": "lake", "areaKm2": 0.6, "priority": 94, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}],
  rivers: [{"name": "Canal label", "lengthKm": 2, "widthM": 70, "outlet": "downstream label", "priority": 96, "points": [[16.1162, -86.91832], [16.09863, -86.91294]]}, {"name": "The Canal label", "lengthKm": 2, "widthM": 70, "outlet": "downstream label", "priority": 95, "points": [[16.44981, -85.9172], [16.44249, -85.90408]]}],
  waterfalls: [{"name": "Roatán spring label", "lat": 16.33, "lon": -86.5, "heightM": 5, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Utila spring label", "lat": 16.1, "lon": -86.88, "heightM": 5, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Guanaja cascade label", "lat": 16.48, "lon": -85.88, "heightM": 8, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Canal cascade label", "lat": 16.09863, "lon": -86.91294, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "The Canal cascade label", "lat": 16.44249, "lon": -85.90408, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Michaels Peak label", "lat": 16.47549, "lon": -85.88954, "elevM": 415, "range": "peak label (OSM ele / researched), modelled anchor"}, {"name": "Pumpkin Hill label", "lat": 16.11974, "lon": -86.88131, "elevM": 80, "range": "peak label (OSM ele / researched), modelled anchor"}],
  ridges: [],
  baseZones: [{"latMin": 16.066, "latMax": 17.434, "lonMin": -86.997, "lonMax": -83.907, "elevM": 60}, {"latMin": 16.75, "latMax": 17.434, "lonMin": -86.997, "lonMax": -83.907, "elevM": 75}, {"latMin": 16.066, "latMax": 16.75, "lonMin": -86.997, "lonMax": -83.907, "elevM": 36}],
  forestZones: [{"id": "islas-de-la-bahia-north", "name": "Islas de la Bahía north caribbean (labelled)", "trees": "Caribbean jungle, mangrove label", "lat": 17.092, "lon": -85.452, "tint": "#2f5d46"}, {"id": "islas-de-la-bahia-south", "name": "Islas de la Bahía south caribbean (labelled)", "trees": "Caribbean jungle, mangrove label", "lat": 16.408, "lon": -85.452, "tint": "#3a7a4c"}, {"id": "islas-de-la-bahia-east", "name": "Islas de la Bahía east caribbean (labelled)", "trees": "Caribbean jungle, mangrove label", "lat": 16.75, "lon": -84.6795, "tint": "#7aa95c"}, {"id": "islas-de-la-bahia-west", "name": "Islas de la Bahía west caribbean (labelled)", "trees": "Caribbean jungle, mangrove label", "lat": 16.75, "lon": -86.2245, "tint": "#3a8a5c"}, {"id": "islas-de-la-bahia-central", "name": "Islas de la Bahía central caribbean (labelled)", "trees": "Caribbean jungle, mangrove label", "lat": 16.75, "lon": -85.452, "tint": "#2f7d4f"}, {"id": "islas-de-la-bahia-capital gardens", "name": "Islas de la Bahía capital gardens caribbean (labelled)", "trees": "Caribbean jungle, mangrove label", "lat": 16.31553, "lon": -86.53966, "tint": "#8ab85c"}],
  forestRules: [{"zone": "islas-de-la-bahia-capital gardens", "latMin": 16.23553, "latMax": 16.395529999999997, "lonMin": -86.61966, "lonMax": -86.45966}, {"zone": "islas-de-la-bahia-north", "latMin": 16.75}, {"zone": "islas-de-la-bahia-south"}],
  crossings: {"namedBridges": [{"name": "Canal bridge label (Coxen Hole)", "from": {"lat": 16.30953, "lon": -86.53966}, "to": {"lat": 16.32153, "lon": -86.53966}, "kind": "river bridge label"}, {"name": "Islas de la Bahía highway bridge label", "from": {"lat": 16.314, "lon": -86.54}, "to": {"lat": 16.326, "lon": -86.54}, "kind": "bridge label"}], "namedTunnels": [{"name": "No long highway tunnel in Islas de la Bahía (honest label)", "lat": 16.31553, "lon": -86.53966, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Coxen Hole boat terminal label", "lat": 16.31553, "lon": -86.53966, "note": "boat label, modelled"}], "namedPorts": [{"name": "Islas de la Bahía coast port label", "lat": 16.31553, "lon": -86.53966, "note": "port label"}], "ferryRoutes": [{"name": "Coxen Hole boat label", "operator": "modelled boat label", "points": [[16.31553, -86.53966], [16.10033, -86.93349]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Roatán grid label", "lat": 16.32, "lon": -86.54, "mw": 20, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Coxen Hole", "lat": 16.31553, "lon": -86.53966, "voltagesKv": [230]}, {"name": "Guanaja", "lat": 16.44186, "lon": -85.88717, "voltagesKv": [69]}], "waterFacilities": [{"name": "Coxen Hole water label", "lat": 16.31553, "lon": -86.53966, "kind": "water label"}, {"name": "Coxen Hole wastewater label", "lat": 16.32553, "lon": -86.52966, "kind": "wastewater label"}], "underground": [{"name": "Islas de la Bahía aquifer/cave label", "lat": 16.32, "lon": -86.54, "note": "underground label, modelled"}], "corridors": [{"name": "Coxen Hole transmission corridor label", "voltageKv": 230, "points": [{"lat": 16.31553, "lon": -86.53966}, {"lat": 16.44186, "lon": -85.88717}]}], "modelledPipes": [{"points": [{"lat": 16.31553, "lon": -86.53966}, {"lat": 16.10033, "lon": -86.93349}]}]},
  built: {"landmarks": [{"name": "Coxen Hole label", "lat": 16.32, "lon": -86.54, "kind": "island town label", "heightM": 15, "address": "Islas de la Bahía"}, {"name": "West End Roatán label", "lat": 16.3, "lon": -86.59, "kind": "island town label", "heightM": 12, "address": "Islas de la Bahía"}, {"name": "Utila label", "lat": 16.1, "lon": -86.9, "kind": "island town label", "heightM": 12, "address": "Islas de la Bahía"}, {"name": "Guanaja label", "lat": 16.48, "lon": -85.89, "kind": "island town label", "heightM": 12, "address": "Islas de la Bahía"}, {"name": "Mesoamerican Reef label", "lat": 16.35, "lon": -86.55, "kind": "reef label", "heightM": 10, "address": "Islas de la Bahía"}], "tallestTowers": [{"name": "Coxen Hole towers (modelled cluster)", "lat": 16.31953, "lon": -86.53566, "heightM": 30}, {"name": "Guanaja towers (modelled cluster)", "lat": 16.44486, "lon": -85.88417, "heightM": 25}]},
  nature: {"parks": [{"name": "Refugio de Vida Silvestre Turtle Harbour label", "lat": 16.10406, "lon": -86.93834, "areaHa": 1000}, {"name": "Reserva Forestal Guanaja I label", "lat": 16.43023, "lon": -85.93399, "areaHa": 1000}, {"name": "Reserva Forestal Guanaja II label", "lat": 16.47235, "lon": -85.88412, "areaHa": 1000}, {"name": "Reserva Forestal Guanaja III label", "lat": 16.49553, "lon": -85.83187, "areaHa": 1000}], "farms": [{"name": "Coxen Hole farm label", "lat": 16.31553, "lon": -86.53966, "crop": "tourism and fishing label"}, {"name": "Guanaja farm label", "lat": 16.44186, "lon": -85.88717, "crop": "tourism and fishing label"}, {"name": "French Harbor farm label", "lat": 16.35, "lon": -86.43333, "crop": "tourism and fishing label"}, {"name": "Sandy Bay farm label", "lat": 16.32923, "lon": -86.56446, "crop": "tourism and fishing label"}], "picnicSites": [{"name": "Refugio de Vida Silvestre Turtle Harbour picnic label", "lat": 16.10406, "lon": -86.93834, "tablesMin": 4, "tablesMax": 12}, {"name": "Reserva Forestal Guanaja I picnic label", "lat": 16.43023, "lon": -85.93399, "tablesMin": 4, "tablesMax": 12}, {"name": "Reserva Forestal Guanaja II picnic label", "lat": 16.47235, "lon": -85.88412, "tablesMin": 4, "tablesMax": 12}, {"name": "Reserva Forestal Guanaja III picnic label", "lat": 16.49553, "lon": -85.83187, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "BZE", "lat": 17.54, "lon": -88.304}, {"iata": "GUA", "lat": 14.583, "lon": -90.528}, {"iata": "FRS", "lat": 16.914, "lon": -89.866}, {"iata": "MEX", "lat": 19.436, "lon": -99.072}, {"iata": "SAL", "lat": 13.44, "lon": -89.056}, {"iata": "PTY", "lat": 9.071, "lon": -79.383}, {"iata": "MIA", "lat": 25.796, "lon": -80.287}, {"iata": "CUN", "lat": 21.036, "lon": -86.877}, {"iata": "SAP", "lat": 15.453, "lon": -87.924}, {"iata": "MGA", "lat": 12.142, "lon": -86.168}, {"iata": "IAH", "lat": 29.99, "lon": -95.337}], "routes": [{"from": "RTB", "to": "BZE", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "GUA", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "FRS", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "MEX", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "SAL", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "PTY", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "MIA", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "CUN", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "SAP", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "RTB", "to": "MGA", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}]},
  life: {"animals": [{"species": "West Indian manatee label", "lat": 17.092, "lon": -85.452, "habitat": "Caribbean coast label"}, {"species": "Jaguar label", "lat": 16.408, "lon": -85.452, "habitat": "jungle label"}, {"species": "Howler monkey label", "lat": 16.75, "lon": -84.6795, "habitat": "jungle label"}, {"species": "Scarlet macaw label", "lat": 16.75, "lon": -86.2245, "habitat": "jungle label"}, {"species": "Baird tapir label", "lat": 16.75, "lon": -85.452, "habitat": "jungle label"}, {"species": "Hawksbill turtle label", "lat": 17.092, "lon": -85.452, "habitat": "Caribbean coast label"}, {"species": "Keel-billed toucan label", "lat": 16.408, "lon": -85.452, "habitat": "jungle label"}, {"species": "Ocelot label", "lat": 16.75, "lon": -84.6795, "habitat": "jungle label"}], "climateNormals": [{"place": "Coxen Hole", "janMeanC": 25, "julMeanC": 29}, {"place": "Guanaja", "janMeanC": 26, "julMeanC": 30}], "boatRoutes": [{"name": "Coxen Hole boat label", "speedKn": 12, "speedKmh": 22, "points": [[16.31553, -86.53966], [16.10033, -86.93349]]}]},
  coreRoutes: {"RN-35": 96, "Carretera Principal de la Isla de Roatán": 95, "Mudhole Road": 94, "Calle Principal": 93, "West Bay": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: HNIB_REGISTER,
  registerMeta: HNIB_REGISTER_META,
  placementSummary: HNIB_PLACEMENT_SUMMARY,
  roadNetwork: HNIB_ROAD_NETWORK,
  railNetwork: HNIB_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
ISLAS_DE_LA_BAHIA_CFG.airports.airports = HNIB_AIRPORTS;

ISLAS_DE_LA_BAHIA_CFG.infoLines = [
  `Register: ${HNIB_REGISTER.length} places plotted at true positions — ALL ${HNIB_REGISTER_META.registerTotal.toLocaleString()} registered for Islas de la Bahía in the world register (GeoNames, CC BY 4.0); GeoNames population is mostly 0 for Honduras/El Salvador, so every registered village is plotted instead of a population subset hiding them, named here not hidden. Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Department flag: no verified department flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Islas de la Bahía, spawn Coxen Hole flattened to its researched approx elevation 10 m, 1 unit = 1 metre; highest peak label Michaels Peak at 415 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Honduras all-18 — 18 of 18 departments built, Honduras complete.`,
  `Layer 2 water: sea coast on the Caribbean Sea, ${ISLAS_DE_LA_BAHIA_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Turtle Harbour Pond label), ${ISLAS_DE_LA_BAHIA_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the department (longest Canal label), ${ISLAS_DE_LA_BAHIA_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Islas de la Bahía outline — ${HNIB_PLACEMENT_SUMMARY.inside}/${HNIB_PLACEMENT_SUMMARY.total} inside as plotted; ${HNIB_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${HNIB_ROAD_NETWORK.summary.routes} route/name groups, ${HNIB_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the department outline, plus ${HNIB_ROAD_NETWORK.summary.streets} curated named Coxen Hole streets from OSM (30 longest named streets in the capital extract, ${HNIB_ROAD_NETWORK.summary.heldStreetsMatched}/${HNIB_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the department outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Canal label bridge label at Coxen Hole, no-long-tunnel honest label, boat/port labels on the coast).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Roatán grid label — capacities labelled approx, not audited), substations, Coxen Hole water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Coxen Hole label, West End Roatán label, Utila label, Guanaja label), tallest structures as Coxen Hole modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Coxen Hole streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${ISLAS_DE_LA_BAHIA_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm regions as modelled patchwork (tourism and fishing label), forest zones Caribbean jungle, mangrove label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${HNIB_AIRPORTS.length} curated airports from OurAirports open data (public domain) — RTB 2,240 m (OurAirports runway row), GJA 1,216 m (OurAirports runway row), UII 1,266 m (OSM runway geometry length label (no OurAirports runway row)), MHBA 683 m (OSM runway geometry length label (no OurAirports runway row)) — honest count, not 16, runways at true length/heading where sourced, ${ISLAS_DE_LA_BAHIA_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Boeing 737-900ER at 838 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (West Indian manatee label, Jaguar label, Howler monkey label, Scarlet macaw label labels — habitat, not tracked animals), climate normals approx (Coxen Hole Jan 25°C/Jul 29°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Honduras complete: 18 of 18 departments true-size Layers 0-10 + Airports + register, ENTER from Master World Honduras / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail historic only with no operating service; airports honest count per department; flag gap honest; all movers modelled, not live.`,
];
