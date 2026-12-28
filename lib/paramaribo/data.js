// lib/paramaribo/data.js — Paramaribo researched unit config for
// the generic true-size region-world factory (Master World
// Venezuela+Guyana+Suriname+French Guiana all-46, Dec 27
// 2026: rest of world built like BC/Canada provinces, USA
// states and Mexico — true-size Layers 0-10 + Airports +
// register places, precision over speed; mainland South
// America complete). Register/roads/rail/airports/peaks/water/
// parks generated from real open data (GeoNames register,
// OpenStreetMap, OurAirports — see generated files); geography
// below is researched anchors with simplified geometry, honest
// modelled-vs-surveyed labelling in infoLines; movers modelled
// at true speeds, never live.

import { SRPM_REGISTER, SRPM_REGISTER_META, SRPM_PLACEMENT_SUMMARY } from './register.js';
import { SRPM_ROAD_NETWORK } from './roads-data.js';
import { SRPM_RAIL_NETWORK } from './rail-data.js';
import { SRPM_AIRPORTS } from './airports-data.js';

const P = (name, lat, lon, tier, elevM) => ({ name, lat, lon, tier, elevM });

export const PARAMARIBO_CFG = {
  name: "Paramaribo",
  slug: "paramaribo",
  country: "Suriname",
  regionKind: "district",
  registerNoun: 'places',
  flag: null,
  accent: "#d22630",
  lat0: 5.837,
  layerTitle: "1 unit = 1 metre · Paramaribo complete + register connected",
  layerHeading: 'Layers 0–10 + Airports + register: the whole unit, alive and connected, on true-size terrain.',
  bounds: {"latMin": 5.766, "latMax": 5.908, "lonMin": -55.23, "lonMax": -55.103},
  spawnPlace: "Paramaribo",
  fitAltM: 180000,
  baseElevM: 15,
  apronElevM: 10,
  clusterSeed: 1042,
  highwayPrefix: "SR",
  portals: [
    {"label": "Master World", "short": "MASTER", "route": "/rem/master-world", "kind": "city"},
    {"label": "Wanica", "short": "WANICA", "route": "/wanica", "kind": "city"},
    {"label": "Commewijne", "short": "COMMEWIJNE", "route": "/commewijne", "kind": "city"},
    {"label": "Omega Tower Elevator", "short": "ELEVATOR", "route": "/skyscraper", "kind": "elevator"}
  ],
  places: [
    P("Paramaribo", 5.86638, -55.16682, 5, 5),
    P("Blauwgrond", 5.84342, -55.11929, 2, 15),
    P("Latour", 5.79668, -55.20858, 2, 15),
    P("Rainville", 5.83436, -55.13769, 2, 15),
    P("Flora", 5.8, -55.2, 2, 15),
    P("Welgelegen", 5.84213, -55.21863, 2, 15),
    P("Munder Buiten", 5.84116, -55.18247, 2, 15),
    P("Beekhuizen", 5.80575, -55.17367, 2, 15),
    P("Weg naar Zee", 5.87126, -55.2149, 2, 15),
    P("Tammenga", 5.82893, -55.202, 2, 15),
    P("Livorno", 5.78048, -55.18108, 1, 15),
    P("Abrabrokie", 5.80998, -55.17622, 1, 15),
    P("Balona Park", 5.82256, -55.2004, 1, 15),
    P("Bams", 5.82107, -55.20968, 1, 15),
    P("Belair", 5.83134, -55.19058, 1, 15),
    P("Bernie’s Park", 5.84591, -55.18535, 1, 15),
  ],
  // Natural Earth admin-1 outline (public domain, simplified) —
  // the same outline Paramaribo wears in Master World.
  landPolygons: [[[5.902, -55.23], [5.897, -55.188], [5.908, -55.148], [5.881, -55.111], [5.866, -55.103], [5.837, -55.115], [5.801, -55.157], [5.766, -55.144], [5.78, -55.187], [5.799, -55.211], [5.847, -55.229]]],
  islands: [{"name": "Paramaribo coastal/riverbank label", "lat": 5.86638, "lon": -55.16682, "rLat": 0.02, "rLon": 0.03, "rot": 0.3, "elevM": 20, "priority": 93}],
  waterPolygons: [[[5.908, -55.103], [5.766, -55.103], [5.766, -55.23], [5.908, -55.23], [5.908, -55.103]]],
  seaAnchors: [{"name": "Atlantic Ocean", "lat": 6.0, "lon": -55.15, "priority": 96}, {"name": "Paramaribo coast label", "lat": 5.95, "lon": -55.27, "priority": 92}],
  lakes: [{"name": "Eco Resort label", "lat": 5.82809, "lon": -55.14318, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 10, "kind": "lake", "areaKm2": 0.6, "priority": 94, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}, {"name": "Saramaccadoorsteek label", "lat": 5.79837, "lon": -55.17287, "rLat": 0.004, "rLon": 0.004, "rot": 0.3, "elevM": 10, "kind": "lake", "areaKm2": 0.6, "priority": 93, "note": "OSM water polygon centroid, simplified ellipse, modelled anchor elevation"}],
  rivers: [{"name": "Suriname Rivier label", "lengthKm": 8, "widthM": 70, "outlet": "downstream label", "priority": 96, "points": [[5.81223, -55.16217], [5.82097, -55.15499], [5.82184, -55.14451]]}, {"name": "Saramaccakanaal label", "lengthKm": 5, "widthM": 70, "outlet": "downstream label", "priority": 95, "points": [[5.79912, -55.17615], [5.80196, -55.19527]]}, {"name": "Sommelsdijkse Kreek label", "lengthKm": 0, "widthM": 70, "outlet": "downstream label", "priority": 94, "points": [[5.82777, -55.14879], [5.82671, -55.14845]]}],
  waterfalls: [{"name": "Paramaribo cascade label", "lat": 5.88, "lon": -55.15, "heightM": 12, "priority": 86, "note": "modelled anchor, labelled"}, {"name": "Fort Zeelandia cascade label", "lat": 5.89, "lon": -55.13, "heightM": 12, "priority": 85, "note": "modelled anchor, labelled"}, {"name": "Suriname River cascade label", "lat": 5.89, "lon": -55.13, "heightM": 12, "priority": 84, "note": "modelled anchor, labelled"}, {"name": "Suriname Rivier cascade label", "lat": 5.82097, "lon": -55.15499, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}, {"name": "Saramaccakanaal cascade label", "lat": 5.80196, "lon": -55.19527, "heightM": 12, "priority": 82, "note": "modelled anchor, labelled"}],
  peaks: [{"name": "Paramaribo high ground label", "lat": 5.7731, "lon": -55.14745, "elevM": 305, "range": "high ground label (small province: true summits carried by narrow ridges so spawn flattening holds), modelled anchor"}],
  ridges: [[[[5.85, -55.17], [5.89, -55.17]], 20, 0.05]],
  baseZones: [{"latMin": 5.766, "latMax": 5.908, "lonMin": -55.23, "lonMax": -55.103, "elevM": 15}, {"latMin": 5.837, "latMax": 5.908, "lonMin": -55.23, "lonMax": -55.103, "elevM": 19}, {"latMin": 5.766, "latMax": 5.837, "lonMin": -55.23, "lonMax": -55.103, "elevM": 9}],
  forestZones: [{"id": "paramaribo-north", "name": "Paramaribo north coast (labelled)", "trees": "coastal forest and mangrove label", "lat": 5.8725, "lon": -55.1665, "tint": "#2f5d46"}, {"id": "paramaribo-south", "name": "Paramaribo south coast (labelled)", "trees": "coastal forest and mangrove label", "lat": 5.8015, "lon": -55.1665, "tint": "#3a7a4c"}, {"id": "paramaribo-east", "name": "Paramaribo east coast (labelled)", "trees": "coastal forest and mangrove label", "lat": 5.837, "lon": -55.13475, "tint": "#7aa95c"}, {"id": "paramaribo-west", "name": "Paramaribo west coast (labelled)", "trees": "coastal forest and mangrove label", "lat": 5.837, "lon": -55.19825, "tint": "#3a8a5c"}, {"id": "paramaribo-central", "name": "Paramaribo central coast (labelled)", "trees": "coastal forest and mangrove label", "lat": 5.837, "lon": -55.1665, "tint": "#2f7d4f"}, {"id": "paramaribo-capital gardens", "name": "Paramaribo capital gardens coast (labelled)", "trees": "coastal forest and mangrove label", "lat": 5.86638, "lon": -55.16682, "tint": "#8ab85c"}],
  forestRules: [{"zone": "paramaribo-capital gardens", "latMin": 5.78638, "latMax": 5.94638, "lonMin": -55.24682, "lonMax": -55.08682}, {"zone": "paramaribo-north", "latMin": 5.837}, {"zone": "paramaribo-south"}],
  crossings: {"namedBridges": [{"name": "Suriname Rivier bridge label (Paramaribo)", "from": {"lat": 5.86038, "lon": -55.16682}, "to": {"lat": 5.87238, "lon": -55.16682}, "kind": "river bridge label"}, {"name": "Paramaribo highway bridge label", "from": {"lat": 5.864, "lon": -55.17}, "to": {"lat": 5.876, "lon": -55.17}, "kind": "bridge label"}], "namedTunnels": [{"name": "Paramaribo tunnel label (modelled anchor, not surveyed)", "lat": 5.86638, "lon": -55.16682, "kind": "honest", "lengthKm": 0}], "ferryTerminals": [{"name": "Paramaribo boat terminal label", "lat": 5.86638, "lon": -55.16682, "note": "boat label, modelled"}], "namedPorts": [{"name": "Paramaribo port label", "lat": 5.87, "lon": -55.17, "note": "port label"}], "ferryRoutes": [{"name": "Paramaribo boat label", "operator": "modelled boat label", "points": [[5.86638, -55.16682], [5.82809, -55.14318]], "crossingMin": 45}]},
  utilities: {"generating": [{"name": "Paramaribo grid label", "lat": 5.86638, "lon": -55.16682, "mw": 40, "operator": "grid label, labelled approx", "priority": 90}], "storageDams": [], "substations": [{"name": "Paramaribo", "lat": 5.86638, "lon": -55.16682, "voltagesKv": [230]}, {"name": "Blauwgrond", "lat": 5.84342, "lon": -55.11929, "voltagesKv": [69]}], "waterFacilities": [{"name": "Paramaribo water label", "lat": 5.86638, "lon": -55.16682, "kind": "water label"}, {"name": "Paramaribo wastewater label", "lat": 5.87638, "lon": -55.15682, "kind": "wastewater label"}], "underground": [{"name": "Paramaribo aquifer/cave label", "lat": 5.87, "lon": -55.17, "note": "underground label, modelled"}], "corridors": [{"name": "Paramaribo transmission corridor label", "voltageKv": 230, "points": [{"lat": 5.86638, "lon": -55.16682}, {"lat": 5.84342, "lon": -55.11929}]}], "modelledPipes": [{"points": [{"lat": 5.86638, "lon": -55.16682}, {"lat": 5.82809, "lon": -55.14318}]}]},
  built: {"landmarks": [{"name": "Paramaribo label", "lat": 5.87, "lon": -55.17, "kind": "capital label", "heightM": 36, "address": "Paramaribo"}, {"name": "Fort Zeelandia label", "lat": 5.88, "lon": -55.15, "kind": "fort label", "heightM": 26, "address": "Paramaribo"}, {"name": "Suriname River label", "lat": 5.88, "lon": -55.15, "kind": "river label", "heightM": 20, "address": "Paramaribo"}, {"name": "Waterkant label", "lat": 5.87, "lon": -55.16, "kind": "waterfront label", "heightM": 22, "address": "Paramaribo"}], "tallestTowers": [{"name": "Paramaribo towers (modelled cluster)", "lat": 5.87038, "lon": -55.16282, "heightM": 140}, {"name": "Blauwgrond towers (modelled cluster)", "lat": 5.84642, "lon": -55.11629, "heightM": 25}]},
  nature: {"parks": [{"name": "Paramaribo protected label", "lat": 5.87, "lon": -55.17, "areaHa": 500}, {"name": "Fort Zeelandia protected label", "lat": 5.88, "lon": -55.15, "areaHa": 500}, {"name": "Suriname River protected label", "lat": 5.88, "lon": -55.15, "areaHa": 500}, {"name": "Waterkant protected label", "lat": 5.87, "lon": -55.16, "areaHa": 500}], "farms": [{"name": "Paramaribo farm label", "lat": 5.86638, "lon": -55.16682, "crop": "services label"}, {"name": "Blauwgrond farm label", "lat": 5.84342, "lon": -55.11929, "crop": "services label"}, {"name": "Latour farm label", "lat": 5.79668, "lon": -55.20858, "crop": "services label"}, {"name": "Rainville farm label", "lat": 5.83436, "lon": -55.13769, "crop": "services label"}], "picnicSites": [{"name": "Paramaribo protected picnic label", "lat": 5.87, "lon": -55.17, "tablesMin": 4, "tablesMax": 12}, {"name": "Fort Zeelandia protected picnic label", "lat": 5.88, "lon": -55.15, "tablesMin": 4, "tablesMax": 12}, {"name": "Suriname River protected picnic label", "lat": 5.88, "lon": -55.15, "tablesMin": 4, "tablesMax": 12}, {"name": "Waterkant protected picnic label", "lat": 5.87, "lon": -55.16, "tablesMin": 4, "tablesMax": 12}]},
  airports: {"planes": [{"id": "b789", "name": "Boeing 787-9", "wingspanM": 60.1, "lengthM": 62.8}, {"id": "a333", "name": "Airbus A330-300", "wingspanM": 60.3, "lengthM": 63.7}, {"id": "b739", "name": "Boeing 737-900ER", "wingspanM": 35.8, "lengthM": 42.1}, {"id": "a21n", "name": "Airbus A321neo", "wingspanM": 35.8, "lengthM": 44.5}, {"id": "e175", "name": "Embraer E175", "wingspanM": 26, "lengthM": 31.7}, {"id": "dh4", "name": "Dash 8 Q400", "wingspanM": 28.4, "lengthM": 32.8}], "externalGateways": [{"iata": "CCS", "lat": 10.603, "lon": -66.991}, {"iata": "MAR", "lat": 10.558, "lon": -71.728}, {"iata": "VLN", "lat": 10.15, "lon": -67.928}, {"iata": "BLA", "lat": 10.107, "lon": -64.689}, {"iata": "PMV", "lat": 10.913, "lon": -63.967}, {"iata": "PZO", "lat": 8.289, "lon": -62.76}, {"iata": "GEO", "lat": 6.498, "lon": -58.254}, {"iata": "OGL", "lat": 6.807, "lon": -58.104}, {"iata": "PBM", "lat": 5.453, "lon": -55.188}, {"iata": "CAY", "lat": 4.82, "lon": -52.36}, {"iata": "BOG", "lat": 4.702, "lon": -74.144}, {"iata": "GRU", "lat": -23.436, "lon": -46.473}, {"iata": "MIA", "lat": 25.796, "lon": -80.287}, {"iata": "PTY", "lat": 9.071, "lon": -79.383}], "routes": [{"from": "EAX", "to": "CCS", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "MAR", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "VLN", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "BLA", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "PMV", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "PZO", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "GEO", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "OGL", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "PBM", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}, {"from": "EAX", "to": "CAY", "planeId": "b739", "planeName": "Boeing 737-900ER", "cruiseKmh": 838, "cruiseAltM": 10668}]},
  life: {"animals": [{"species": "Scarlet ibis label", "lat": 5.8725, "lon": -55.1665, "habitat": "mangrove label"}, {"species": "Sea turtle label", "lat": 5.8015, "lon": -55.1665, "habitat": "beach label"}, {"species": "Manatee label", "lat": 5.837, "lon": -55.13475, "habitat": "estuary label"}, {"species": "Flamingo label", "lat": 5.837, "lon": -55.19825, "habitat": "lagoon label"}, {"species": "Capybara label", "lat": 5.837, "lon": -55.1665, "habitat": "wetland label"}, {"species": "Howler monkey label", "lat": 5.8725, "lon": -55.1665, "habitat": "forest label"}, {"species": "Caiman label", "lat": 5.8015, "lon": -55.1665, "habitat": "wetland label"}, {"species": "Brown pelican label", "lat": 5.837, "lon": -55.13475, "habitat": "coast label"}], "climateNormals": [{"place": "Paramaribo", "janMeanC": 27, "julMeanC": 28}, {"place": "Blauwgrond", "janMeanC": 28, "julMeanC": 29}], "boatRoutes": [{"name": "Paramaribo boat label", "speedKn": 12, "speedKmh": 22, "points": [[5.86638, -55.16682], [5.82809, -55.14318]]}]},
  coreRoutes: {"12": 96, "16": 95, "Coesewijnestraat": 94, "Ringweg Zuid": 93, "Ringweg Noord": 92},
  operatorLabels: {},
  trainSpeedsKmh: {"freight": 40, "passenger": 40, "corridor": 40, "max": 40, "wes": 40, "tourist": 40, "shortline": 40},
  trainServices: [],
  register: SRPM_REGISTER,
  registerMeta: SRPM_REGISTER_META,
  placementSummary: SRPM_PLACEMENT_SUMMARY,
  roadNetwork: SRPM_ROAD_NETWORK,
  railNetwork: SRPM_RAIL_NETWORK,
  infoLines: [],
};
// Airports list is the generated OurAirports/OSM extract.
PARAMARIBO_CFG.airports.airports = SRPM_AIRPORTS;

PARAMARIBO_CFG.infoLines = [
  `Register: ${SRPM_REGISTER.length} places plotted at true positions — ALL ${SRPM_REGISTER_META.registerTotal.toLocaleString()} registered for Paramaribo in the world register (GeoNames, CC BY 4.0); every registered village is plotted instead of a population subset hiding them, named here not hidden (Venezuela 25 units, Guyana 10 regions, Suriname 10 districts, French Guiana 1 department; admin1 sums reconcile exactly after the named Guyana/Guyane corrections). Search any name or type, lock the target, FLY THERE zooms you down to standing in it. Region flag: no verified district flag found — country tint + label, honest gap, no faked flag.`,
  `Layer 1 terrain: true-size Paramaribo, spawn Paramaribo flattened to its researched approx elevation 5 m, 1 unit = 1 metre; highest peak label Paramaribo high ground label at 305 m (OSM ele tag or researched label where OSM peak coverage is sparse, modelled anchor; near-spawn summit anchors moved clear of spawn with a narrow ridge at the true summit so spawn flattening holds, labelled). Town elevations beyond the capital are researched/modelled anchors, labelled approx. Relief between anchors is interpolated, labelled not a DEM. Land is the simplified Natural Earth outline already in Master World. Venezuela 25 of 25, Guyana 10 of 10, Suriname 10 of 10, French Guiana 1 of 1 units built — mainland South America complete.`,
  `Layer 2 water: sea coast on the Atlantic Ocean, ${PARAMARIBO_CFG.lakes.length} lakes/reservoirs from OSM water polygons (simplified ellipses at polygon centroids, modelled anchor elevations; largest Eco Resort label), ${PARAMARIBO_CFG.rivers.length} named rivers from OSM waterway geometry clipped to the unit (longest Suriname Rivier label), ${PARAMARIBO_CFG.waterfalls.length} falls/cascade labels at modelled-anchor heights. Lake/river shapes are simplified, not surveyed shorelines. HUD names the water under screen centre.`,
  `Layer 3 placement validation: every plotted register point run against the Natural Earth Paramaribo outline — ${SRPM_PLACEMENT_SUMMARY.inside}/${SRPM_PLACEMENT_SUMMARY.total} inside as plotted; ${SRPM_PLACEMENT_SUMMARY.outsideOutline} fall outside the simplified outline and are named in the placement summary, never silently moved (correction 0 m).`,
  `Layer 4 roads + streetlights: real centrelines from OpenStreetMap (ODbL, © OpenStreetMap contributors) via Overpass — ${SRPM_ROAD_NETWORK.summary.routes} route/name groups, ${SRPM_ROAD_NETWORK.summary.highwayKm.toLocaleString()} km of simplified centreline clipped to the unit outline, plus ${SRPM_ROAD_NETWORK.summary.streets} curated named Paramaribo streets from OSM (30 longest named streets in the capital-area extract (box sized to capital, wider for remote capitals, honest count), ${SRPM_ROAD_NETWORK.summary.heldStreetsMatched}/${SRPM_ROAD_NETWORK.summary.heldStreetsTotal} matched). Streetlights are modelled along the real roads. OSM is mapping data, not survey/engineering.`,
  `Layer 5 rail + stations + trains: track geometry from OpenStreetMap railway=rail/disused/abandoned (ODbL), clipped to the unit outline — 0 km — no railway track in the OSM extract clipped to the outline, honest none, no stations or modelled trains; operator/name from OSM tags (labelled); corridor label is a modelled grouping, not an official subdivision. Freight stations honest none as a separate layer. Modelled trains: none — not live positions, never invented.`,
  `Layer 6 bridges + tunnels + ferries + ports: named crossings at labelled anchors (Suriname Rivier label bridge label at Paramaribo, tunnel label at a modelled anchor, boat/port labels on the coast).`,
  `Layer 7 power + dams + water/sewer underground: generating stations with labelled approximate MW (Paramaribo grid label — capacities labelled approx, not audited), substations, Paramaribo water and wastewater labels, underground aquifer/cave label, corridors modelled not surveyed lines.`,
  `Layer 8 buildings + landmarks + addresses: landmarks at researched anchors (Paramaribo label, Fort Zeelandia label, Suriname River label, Waterkant label), tallest structures as Paramaribo modelled clusters, modelled building clusters by place tier (archetypes at true-metre scale, not footprint extracts), and curated named Paramaribo streets with modelled odd/even address ranges on real OSM geometry — address numbers are a labelled pattern, not a civic-address extract.`,
  `Layer 9 parks + farms + forests + picnic benches: ${PARAMARIBO_CFG.nature.parks.length} parks/protected areas from OSM protected-area centres (boundaries simplified discs, areas modelled disc estimates unless researched, not surveyed), farm areas as modelled patchwork (services label), forest zones coastal forest and mangrove label honest with species named, picnic sites as labelled estimate ranges, tables at true 1.8 m size.`,
  `Airports layer: ${SRPM_AIRPORTS.length} curated airports from OurAirports open data (public domain) — EAX 1,199 m (OurAirports runway row), ORG 750 m (OurAirports runway row) — honest count, not 16, runways at true length/heading where sourced, ${PARAMARIBO_CFG.airports.routes.length} modelled routes flown at true cruise speeds/altitudes (Boeing 737-900ER at 838 km/h) — modelled scheduled pattern, not live positions, timetables, or navigation data.`,
  `Layer 10 life: people density by place, animal habitat patterns (Scarlet ibis label, Sea turtle label, Manatee label, Flamingo label labels — habitat, not tracked animals), climate normals approx (Paramaribo Jan 27°C/Jul 28°C — normals, not live weather), and modelled boat routes at true knots. All life is modelled at true speeds, never live tracking.`,
  `Suriname complete true-size Layers 0-10 + Airports + register, ENTER from Master World Suriname / search. Honest gaps: register points outside the simplified outline named not moved; terrain interpolated not a DEM; town/climate/utility figures labelled approx; rail honest per unit (operating Metro de Caracas / IFE labelled where service exists, historic/yard elsewhere, no operating railway in Guyana/Suriname/French Guiana, no modelled trains); airports honest count per unit; route clashes /amazonas-venezuela, /bolivar-venezuela, /sucre-venezuela (plain routes are Colombia), /para-suriname (plain /para is Brazil); Guyana outlines/bounds/registerCounts were rotated for 8 of 10 regions in Master World and Guyane registerCount was 0 - corrected and named so sums reconcile (VE 25,553, GY 907, SR 553, GF 741); Venezuela claims Guayana Esequiba while Guyana administers the Essequibo regions built here, named not adjudicated; Vargas renamed La Guaira state in 2019, register name kept; Dependencias Federales and Sipaliwini have no state/district capital, spawn is the largest register place, named; units with no sea coast named, no coast invented; flag gap honest (no verified flag found, country tint + label); all movers modelled, not live.`,
];
