// lib/alberta/geography.js — Alberta exact mirror, pure config for
// the shared province factory (Merlin, Dec 22 2026: Alberta same as
// British Columbia). Researched first:
// ~/workspace/nyc-paris-wraps-round/ALBERTA-RESEARCH.md (peaks,
// natural regions, six river ferries, hydro MW, bridges, LRT/CTrain
// tunnels, EPCOR/Calgary water, caves, inland ports, picnic counts,
// quadrant addressing + Redwater street names, with sources).
//
// Honest scaled mirror: every place sits at its true latitude /
// longitude relative to every other, projected north = -z,
// east = +x, compressed so the whole province is walkable/flyable.
// Borders, river/road/rail bends are simplified polylines through
// real anchor points — a labelled mirror model, not a survey.
// Alberta is landlocked: "ports" are inland intermodal/logistics
// hubs, labelled so. Calgary CTrain has no downtown tunnel (surface
// transit mall) and none is invented here.
//
// Import style: relative with .js extension — resolves in plain
// node tests AND in Next (house pattern, e.g. lib/aaru/operators.js
// imports '../afterlife/operators.js'); '@/...' would need the
// test alias-loader and plain node import would fail.
import { makeProvince } from '../provinces/factory.js';

// ---- Forest / vegetation zones: Alberta's six natural regions ---
// (Rocky Mountain split alpine vs montane/subalpine for the wrap;
// Peace River Parkland, a Parkland subregion, gets its own sign.)
const FOREST_ZONES = [
  { id: 'rocky-alpine', name: 'Rocky Mountain Alpine', trees: 'rock, snow, icefields, alpine meadow', lat: 52.2, lon: -117.3, tint: '#b8c4c9' },
  { id: 'rocky-montane', name: 'Rocky Mountain Montane + Subalpine', trees: 'lodgepole pine, Engelmann spruce, subalpine fir, Douglas-fir', lat: 51.3, lon: -115.7, tint: '#2c5a4a' },
  { id: 'foothills', name: 'Foothills', trees: 'lodgepole pine, white spruce, aspen, rough fescue', lat: 53.0, lon: -116.6, tint: '#3f7a44' },
  { id: 'grassland', name: 'Grassland', trees: 'mixedgrass prairie, sagebrush, cottonwood coulees', lat: 50.1, lon: -111.2, tint: '#b39b4e' },
  { id: 'parkland', name: 'Parkland', trees: 'aspen groves, willow shrubland, fescue grassland, wetlands', lat: 53.2, lon: -113.2, tint: '#7d9b4e' },
  { id: 'peace-parkland', name: 'Peace River Parkland', trees: 'aspen, white spruce, Peace River valley grassland', lat: 56.2, lon: -117.4, tint: '#86a860' },
  { id: 'boreal', name: 'Boreal Forest', trees: 'white + black spruce, jack pine, aspen, muskeg', lat: 56.8, lon: -114.5, tint: '#2e6b3e' },
  { id: 'canadian-shield', name: 'Canadian Shield (Kazan Uplands)', trees: 'exposed granite, jack pine, black spruce, lakes', lat: 59.3, lon: -110.8, tint: '#6b7f6e' },
];

// Classifier order matters: high country first, then the far-NE
// Shield corner, Peace parkland island, dry southern grassland,
// foothills band along the Rockies, central parkland, boreal north.
function forestAt(lat, lon, elevM = 0) {
  // Valley-floor townsites are montane even where the factory's wide
  // summit gaussians lift modelled elevation above the treeline.
  const valleyTown = (Math.abs(lat - 51.178) < 0.06 && Math.abs(lon + 115.571) < 0.09)
    || (Math.abs(lat - 51.088) < 0.06 && Math.abs(lon + 115.359) < 0.09)
    || (Math.abs(lat - 52.873) < 0.06 && Math.abs(lon + 118.082) < 0.09);
  if (valleyTown) return 'rocky-montane';
  if (elevM > 2100) return 'rocky-alpine';
  if (elevM > 1350 && lon < -114.6) return 'rocky-montane';
  // Canadian Shield: small far-northeast corner only.
  if (lat > 58.2 && lon > -111.8) return 'canadian-shield';
  if (lat > 57.6 && lon > -110.9) return 'canadian-shield';
  // Peace River Parkland island in the northwest boreal.
  if (lat > 55.7 && lat < 56.9 && lon > -118.6 && lon < -116.2) return 'peace-parkland';
  // Rockies front: west edge, south of the northern ranges.
  const crestLon = -114.1 - Math.max(0, lat - 49) * 0.55;
  if (lon < crestLon && lat < 55.2) return 'rocky-montane';
  // Foothills band just east of the front ranges.
  if (lon < crestLon + 1.1 && lat < 55.6 && elevM > 850) return 'foothills';
  if (lon < -116.2 && lat >= 52.4 && lat < 55.6) return 'foothills';
  // Grassland: dry south/southeast plains (Cypress Hills included).
  if (lat < 51.7 && lon > -113.6) return 'grassland'; // Calgary stays foothills parkland
  if (lat < 52.2 && lon > -112.6) return 'grassland';
  // Boreal: the north, plus the eastern mixedwood fringe.
  if (lat > 54.35) return 'boreal';
  if (lat > 53.9 && lon > -111.6) return 'boreal';
  // Central Parkland band (Calgary–Red Deer–Edmonton–Lloydminster).
  return 'parkland';
}

// ---- Base elevation (metres, simplified real relief) -------------
// Plains ~1,000 m in the southwest falling to ~650 m at Edmonton
// and ~250–450 m in the far north; foothills rise westward; the
// Rockies themselves come from the ridge lines + named summits in
// the factory. Cypress/Birch/Caribou/Swan hills are gentle bumps.
function baseElevation(lat, lon, inProv) {
  // North–south plains gradient + slight eastward fall.
  let e = 1080 - Math.max(0, lat - 49) * 62 - Math.max(0, lon + 115) * 14;
  // Foothills / front-range apron rising to the west.
  const west = Math.max(0, (-114.3 - lon) - Math.max(0, lat - 51) * 0.35);
  e += Math.min(950, west * west * 210);
  // Far-north lowland (Peace–Athabasca / Slave lowlands).
  if (lat > 56.5) e -= (lat - 56.5) * 55;
  // Cypress Hills (SE, highest land east of the Rockies in Canada).
  const cypress = Math.hypot(lat - 49.65, (lon + 110.3) * 0.65);
  e += 520 * Math.exp(-(cypress * cypress) / (2 * 0.42 * 0.42));
  // Birch Mountains + Caribou Mountains (NE) and Swan Hills (NW-central).
  const birch = Math.hypot(lat - 57.55, (lon + 113.4) * 0.6);
  e += 480 * Math.exp(-(birch * birch) / (2 * 0.55 * 0.55));
  const caribou = Math.hypot(lat - 59.05, (lon + 115.6) * 0.6);
  e += 620 * Math.exp(-(caribou * caribou) / (2 * 0.6 * 0.6));
  const swan = Math.hypot(lat - 54.75, (lon + 115.7) * 0.62);
  e += 430 * Math.exp(-(swan * swan) / (2 * 0.5 * 0.5));
  // Outside the border keep the apron sane (BC Rockies west, plains east).
  if (!inProv && lon < -118.5) e += 500;
  return Math.max(180, e);
}

export const ALBERTA = makeProvince({
  name: 'Alberta',
  slug: 'alberta',
  accent: '#f59e0b',
  seed: 20261223,
  spawn: 'Edmonton',
  lat0: 54.5,
  lon0: -115,
  bounds: { latMin: 48.9, latMax: 60.1, lonMin: -120.1, lonMax: -109.9 },
  reliefM: 22,
  intro: 'Alberta exact mirror — Edmonton spawn, Calgary and the QEII corridor, '
    + 'the Rockies from Waterton to Jasper, badlands, parkland, boreal north '
    + 'and the six river ferries, all at true relative positions in a '
    + 'compressed walkable/flyable mirror. Honest scaled model, not a survey.',
  notes: [
    'Honest scaled mirror: true relative lat/lon, simplified border/river/road/rail polylines through real anchors — not a survey.',
    'Alberta is landlocked: ports are inland intermodal/logistics hubs (Port Alberta, Calgary gateway), labelled so — no seaports claimed.',
    'Calgary CTrain downtown is a surface transit mall, not a tunnel; no tunnel is invented for it. Edmonton LRT tunnels are real.',
    'Street names are real; grid position, span and house-number ranges are a plausible scaled-mirror approximation.',
    'Edmonton + Calgary addressing: quadrant suffixes NW/NE/SW/SE; Calgary Centre Street divides east/west and the Bow River north/south; Edmonton grid anchored at 100 Street / 100 Avenue.',
    'Picnic counts are exact only where published (Dinosaur John Ware Cabin, 12 picnic sites); every other site is an honest estimate range with its basis.',
    'Hydro MW are installed capacities; Ghost is 54 MW per TransAlta AIF (some listings say 51 MW).',
    'Lloydminster straddles the Saskatchewan border; its Alberta-side centre is shown. Mount Assiniboine sits on the BC/Alberta border.',
  ],

  // ---- Places [name,lat,lon,tier,elevM,extra?] tier 5=big city --
  places: [
    ['Edmonton', 53.546, -113.494, 5, 645, { labelDy: 30 }],
    ['Calgary', 51.044, -114.071, 5, 1045, { labelDy: 30 }],
    ['Red Deer', 52.269, -113.811, 3, 855],
    ['Lethbridge', 49.695, -112.845, 3, 929],
    ['Medicine Hat', 50.042, -110.677, 3, 690],
    ['Grande Prairie', 55.170, -118.794, 3, 669],
    ['Fort McMurray', 56.727, -111.380, 3, 370],
    ['St. Albert', 53.630, -113.625, 3, 671, { labelDx: -16, labelDy: 20 }],
    ['Sherwood Park', 53.541, -113.295, 3, 715, { labelDx: 18, labelDy: 20 }],
    ['Airdrie', 51.292, -114.014, 3, 1115],
    ['Banff', 51.178, -115.571, 2, 1383],
    ['Jasper', 52.873, -118.082, 2, 1060],
    ['Canmore', 51.088, -115.359, 2, 1309],
    ['Drumheller', 51.464, -112.708, 2, 685],
    ['Redwater', 53.950, -113.108, 1, 645, { labelDx: 14, labelDy: -8 }],
    ['Lloydminster', 53.278, -110.005, 2, 645],
    ['Camrose', 53.016, -112.827, 2, 740],
    ['Brooks', 50.564, -111.898, 2, 760],
    ['Cold Lake', 54.465, -110.183, 2, 540],
    ['Hinton', 53.413, -117.579, 2, 1030],
    ['Edson', 53.581, -116.435, 2, 925],
    ['Whitecourt', 54.144, -115.683, 2, 780],
    ['Slave Lake', 55.284, -114.777, 2, 590],
    ['High Level', 58.517, -117.136, 1, 320],
    ['Peace River', 56.237, -117.289, 2, 460],
    ['Rocky Mountain House', 52.377, -114.920, 2, 990],
    ['Sylvan Lake', 52.308, -114.100, 2, 937],
    ['Okotoks', 50.726, -113.975, 2, 1051],
    ['Cochrane', 51.190, -114.466, 2, 1198],
    ['Spruce Grove', 53.545, -113.900, 2, 700],
    ['Leduc', 53.259, -113.549, 2, 730],
    ['Beaumont', 53.357, -113.414, 2, 720],
    ['Fort Saskatchewan', 53.713, -113.213, 2, 630],
    ['Wetaskiwin', 52.969, -113.374, 2, 760],
    ['Lacombe', 52.460, -113.734, 2, 855],
    ['Pincher Creek', 49.486, -113.948, 1, 1140],
    ['Stettler', 52.323, -112.721, 1, 820],
    ['Athabasca', 54.720, -113.286, 1, 560],
  ],

  // ---- Mountains [name,lat,lon,elevM,range] real elevations -----
  mountains: [
    ['Mount Columbia', 52.147, -117.442, 3747, 'Winston Churchill Range'], // Alberta high point
    ['Mount Alberta', 52.285, -117.472, 3619, 'Winston Churchill Range'],
    ['Mount Assiniboine', 50.870, -115.650, 3618, 'Assiniboine Group (BC/AB border)'],
    ['Mount Forbes', 51.867, -116.933, 3612, 'Park Ranges'],
    ['Mount Temple', 51.350, -116.207, 3544, 'Bow Range'],
    ['Mount Athabasca', 52.187, -117.203, 3491, 'Columbia Icefield'],
    ['Mount Victoria', 51.376, -116.313, 3464, 'Bow Range'],
    ['Mount Joffre', 50.532, -115.211, 3450, 'Elk Range'],
    ['Mount Edith Cavell', 52.667, -118.063, 3363, 'South Jasper Range'],
    ['Cascade Mountain', 51.230, -115.550, 2998, 'Vermilion Range'],
    ['Mount Rundle', 51.130, -115.470, 2949, 'Rundle Peaks'],
    ['Three Sisters', 51.010, -115.390, 2936, 'Rundle Peaks'],
    ['Mount Blakiston', 49.098, -114.038, 2910, 'Clark Range (Waterton)'],
    ['Roche Miette', 53.170, -117.680, 2316, 'Miette Range'],
  ],
  ranges: [
    ['Canadian Rockies', 52.3, -117.2, 'range'],
    ['Front Ranges', 51.6, -115.4, 'range'],
    ['Main Ranges', 52.0, -117.0, 'range'],
    ['Bow Range', 51.4, -116.3, 'range'],
    ['Livingstone Range', 49.9, -114.4, 'range'],
    ['Porcupine Hills', 49.9, -113.9, 'hills'],
    ['Cypress Hills', 49.65, -110.3, 'hills'],
    ['Birch Mountains', 57.55, -113.4, 'hills'],
    ['Caribou Mountains', 59.05, -115.6, 'hills'],
    ['Swan Hills', 54.75, -115.7, 'hills'],
    ['Clear Hills', 56.6, -119.2, 'hills'],
  ],
  regions: [
    ['Peace Country', 56.1, -117.9, 'region'],
    ['Athabasca Oil Sands', 57.1, -111.6, 'region'],
    ['Alberta Badlands', 51.5, -112.4, 'region'],
    ['Kananaskis Country', 50.85, -115.1, 'region'],
    ['Bow Valley', 51.15, -115.45, 'region'],
    ['Central Alberta', 52.6, -113.6, 'region'],
    ['Southern Alberta', 49.9, -112.2, 'region'],
    ['Northern Alberta', 57.6, -115.8, 'region'],
    ['Edmonton Metropolitan Region', 53.6, -113.5, 'region'],
    ['Calgary Metropolitan Region', 51.1, -114.1, 'region'],
    ['Wood Buffalo', 58.6, -112.3, 'region'],
    ['Lakeland', 54.6, -111.4, 'region'],
    ['Special Areas', 51.6, -111.3, 'region'],
  ],

  forestZones: FOREST_ZONES,
  forestAt,

  // ---- Lakes [name,lat,lon,rLat,rLon,rot,elevM] ------------------
  lakes: [
    ['Lake Athabasca', 58.70, -110.90, 0.42, 0.85, 0.15, 213],
    ['Lesser Slave Lake', 55.45, -115.00, 0.17, 0.62, 0.05, 578],
    ['Cold Lake', 54.55, -110.05, 0.20, 0.20, 0, 535],
    ['Lac La Biche', 54.85, -112.05, 0.22, 0.22, 0, 550],
    ['Wabamun Lake', 53.55, -114.60, 0.06, 0.20, 0, 725],
    ['Sylvan Lake', 52.35, -114.15, 0.05, 0.13, 0, 936],
    ['Gull Lake', 52.50, -113.95, 0.07, 0.11, 0, 899],
    ['Pigeon Lake', 53.03, -114.02, 0.06, 0.11, 0, 851],
    ['Buffalo Lake', 52.48, -112.90, 0.07, 0.16, 0.1, 785],
    ['Lake Newell', 50.45, -111.95, 0.11, 0.14, 0, 755],
    ['McGregor Lake', 50.55, -112.85, 0.17, 0.045, 0.1, 850],
    ['Travers Reservoir', 50.23, -112.78, 0.05, 0.16, 0.2, 845],
    ['Oldman Reservoir', 49.58, -113.93, 0.07, 0.16, 0.3, 1110],
    ['Spray Lakes Reservoir', 50.98, -115.32, 0.11, 0.035, 0.35, 1715],
    ['Lake Minnewanka', 51.25, -115.42, 0.045, 0.17, 0.1, 1475],
    ['Maligne Lake', 52.67, -117.52, 0.20, 0.035, 0.45, 1670],
    ['Medicine Lake', 52.87, -117.75, 0.07, 0.03, 0.5, 1435],
    ['Upper Waterton Lake', 49.08, -113.90, 0.11, 0.035, 0.1, 1274],
    ['Lake Louise', 51.415, -116.225, 0.018, 0.03, 0.4, 1731],
    ['Moraine Lake', 51.328, -116.182, 0.012, 0.025, 0.4, 1884],
  ],

  // ---- Rivers [name,[[lat,lon]..],width] source -> mouth ---------
  rivers: [
    ['Athabasca River', [[52.20, -117.25], [52.87, -118.08], [53.41, -117.58], [54.72, -113.29], [55.65, -112.85], [56.73, -111.38], [57.85, -111.35], [58.65, -110.95]], 4.2],
    ['North Saskatchewan River', [[52.20, -116.90], [52.38, -114.92], [52.95, -114.20], [53.26, -113.95], [53.55, -113.49], [53.71, -113.21], [53.95, -112.55], [53.90, -110.05]], 4.0],
    ['South Saskatchewan River', [[49.95, -110.75], [50.04, -110.68], [50.35, -110.15], [50.75, -109.95]], 3.8],
    ['Bow River', [[51.55, -116.25], [51.18, -115.57], [51.09, -115.36], [51.19, -114.47], [51.04, -114.07], [50.85, -113.40], [50.75, -112.85], [50.35, -111.90], [49.95, -110.75]], 3.6],
    ['Red Deer River', [[51.65, -115.85], [51.95, -114.95], [52.27, -113.81], [51.46, -112.71], [50.95, -111.95], [50.65, -111.55], [50.35, -110.60]], 3.4],
    ['Peace River', [[56.00, -120.40], [56.24, -117.29], [57.20, -116.90], [58.30, -114.60], [58.85, -112.60], [58.85, -111.40]], 4.4],
    ['Oldman River', [[49.85, -114.45], [49.58, -113.93], [49.70, -112.85], [49.85, -111.90], [49.95, -110.75]], 3.2],
    ['Milk River', [[49.05, -113.20], [49.10, -112.20], [49.15, -111.20], [49.20, -110.30]], 2.4],
    ['Slave River', [[58.85, -111.40], [59.40, -111.60], [60.05, -111.85]], 4.0],
    ['Hay River', [[57.90, -118.90], [58.52, -117.14], [59.30, -116.90], [60.05, -116.60]], 3.0],
    ['Smoky River', [[53.90, -119.10], [54.60, -118.40], [55.17, -118.79], [55.90, -117.80], [56.24, -117.29]], 3.2],
    ['Elbow River', [[50.85, -115.00], [50.90, -114.60], [51.04, -114.07]], 2.2],
  ],

  // ---- Highways [id,name,[[lat,lon]..],extra?] -------------------
  roads: [
    ['hwy1', 'Highway 1 · Trans-Canada (Banff–Calgary–Medicine Hat)', [[51.45, -116.45], [51.18, -115.57], [51.09, -115.36], [51.04, -114.07], [50.90, -113.20], [50.56, -111.90], [50.04, -110.68], [50.10, -110.00]]],
    ['hwy2', 'Highway 2 · QEII (Fort Macleod–Calgary–Red Deer–Edmonton–Peace River)', [[49.72, -113.40], [50.73, -113.98], [51.04, -114.07], [51.29, -114.01], [52.27, -113.81], [53.26, -113.55], [53.55, -113.49], [54.70, -113.90], [55.28, -114.78], [56.24, -117.29], [56.55, -118.10]]],
    ['hwy3', 'Highway 3 · Crowsnest (BC–Pincher Creek–Lethbridge–Medicine Hat)', [[49.63, -114.65], [49.49, -113.95], [49.70, -112.85], [49.85, -111.80], [50.04, -110.68]]],
    ['hwy4', 'Highway 4 · Lethbridge–Coutts (Montana border)', [[49.70, -112.85], [49.25, -112.05], [49.00, -111.95]]],
    ['hwy16', 'Highway 16 · Yellowhead (Jasper–Edson–Edmonton–Lloydminster)', [[52.87, -118.08], [53.41, -117.58], [53.58, -116.44], [53.55, -113.90], [53.55, -113.49], [53.55, -112.20], [53.28, -110.01]]],
    ['hwy43', 'Highway 43 · Edmonton–Whitecourt–Grande Prairie–BC', [[53.63, -113.63], [54.14, -115.68], [54.85, -117.20], [55.17, -118.79], [55.55, -119.80]]],
    ['hwy63', 'Highway 63 · Edmonton–Fort McMurray', [[53.71, -113.21], [54.30, -112.55], [55.00, -112.05], [55.90, -111.85], [56.73, -111.38]]],
    ['hwy93', 'Highway 93 · Icefields Parkway (Lake Louise–Jasper)', [[51.42, -116.22], [51.90, -116.85], [52.22, -117.22], [52.55, -117.75], [52.87, -118.08]]],
    ['hwy22', 'Highway 22 · Cowboy Trail (Lundbreck–Cochrane–Sundre)', [[49.85, -114.25], [50.40, -114.25], [50.85, -114.45], [51.19, -114.47], [51.80, -114.65]]],
    ['hwy40', 'Highway 40 · Kananaskis Trail + Grande Cache–Grande Prairie', [[50.35, -114.75], [50.85, -115.10], [51.09, -115.36], [52.80, -117.90], [53.90, -119.10], [54.85, -118.85], [55.17, -118.79]]],
    ['hwy28', 'Highway 28 · Edmonton–Redwater–Cold Lake', [[53.65, -113.40], [53.95, -113.11], [54.35, -112.10], [54.47, -110.18]]],
    ['hwy21', 'Highway 21 · Three Hills–Camrose–Fort Saskatchewan', [[51.70, -113.25], [52.32, -112.72], [53.02, -112.83], [53.71, -113.21]]],
    ['hwy35', 'Highway 35 · Mackenzie Highway (Peace River–High Level–NWT)', [[56.24, -117.29], [57.20, -117.00], [58.52, -117.14], [59.40, -116.95], [60.00, -116.90]]],
    ['hwy36', 'Highway 36 · Taber–Brooks–Viking (Veterans Memorial)', [[49.78, -112.15], [50.56, -111.90], [51.46, -112.71], [52.60, -112.05], [53.10, -111.80]]],
  ],

  // ---- Railways: CN / CPKC + LRT/CTrain + tourist steam ----------
  railways: [
    ['cn-main', 'CN Main Line · VIA The Canadian (Jasper–Edson–Edmonton–Wainwright)', [[52.87, -118.08], [53.41, -117.58], [53.58, -116.44], [53.55, -113.49], [53.30, -112.10], [52.85, -110.85]]],
    ['cpkc-main', 'CPKC Main Line · Rocky Mountaineer (Banff–Calgary–Medicine Hat)', [[51.45, -116.45], [51.18, -115.57], [51.09, -115.36], [51.04, -114.07], [50.90, -113.20], [50.56, -111.90], [50.04, -110.68]]],
    ['cn-north', 'CN North Line (Edmonton–Athabasca–Fort McMurray)', [[53.65, -113.40], [53.95, -113.11], [54.72, -113.29], [55.70, -112.70], [56.73, -111.38]]],
    ['cpkc-south', 'CPKC South Line (Calgary–Lethbridge–Coutts)', [[51.04, -114.07], [50.73, -113.98], [49.70, -112.85], [49.00, -111.95]]],
    ['cn-peace', 'CN Peace River Line (Edmonton–Slave Lake–Peace River–High Level)', [[53.63, -113.63], [54.30, -114.60], [55.28, -114.78], [56.24, -117.29], [57.60, -117.10], [58.52, -117.14]]],
    ['lrt-capital', 'Edmonton LRT Capital Line (Clareview–Downtown tunnel–Century Park)', [[53.60, -113.40], [53.56, -113.47], [53.54, -113.49], [53.52, -113.52], [53.48, -113.52], [53.44, -113.51]]],
    ['lrt-metro', 'Edmonton LRT Metro Line (Blatchford/NAIT–Downtown tunnel)', [[53.57, -113.51], [53.55, -113.50], [53.54, -113.49], [53.52, -113.52]]],
    ['lrt-valley', 'Edmonton LRT Valley Line (102 Street–Mill Woods)', [[53.54, -113.49], [53.53, -113.47], [53.51, -113.45], [53.48, -113.42], [53.45, -113.42]]],
    ['ctrain-red', 'Calgary CTrain Red Line (Tuscany–Downtown surface mall–Somerset)', [[51.12, -114.22], [51.07, -114.12], [51.05, -114.07], [51.01, -114.07], [50.96, -114.07], [50.91, -114.07]]],
    ['ctrain-blue', 'Calgary CTrain Blue Line (69 Street–Downtown surface mall–Saddletowne)', [[51.04, -114.20], [51.04, -114.12], [51.05, -114.07], [51.06, -113.98], [51.10, -113.94]]],
    ['alberta-prairie', 'Alberta Prairie Railway Steam (Stettler–Big Valley)', [[52.32, -112.72], [52.15, -112.75], [51.83, -112.75]]],
  ],

  // ---- Ferries [name,from,to]: all six provincial river ferries --
  ferries: [
    ['Bleriot Ferry (Hwy 838, Red Deer River)', [51.55, -112.85], [51.57, -112.82]],
    ['Crowfoot Ferry (Bow River, Siksika 146)', [50.78, -112.42], [50.80, -112.40]],
    ['Finnegan Ferry (Hwy 862, Red Deer River)', [50.92, -112.12], [50.94, -112.10]],
    ['Klondyke Ferry (Hwy 661, Athabasca River)', [54.05, -114.55], [54.07, -114.52]],
    ['La Crete Ferry (Hwy 697, Peace River, Tompkins Landing)', [58.12, -116.55], [58.14, -116.50]],
    ['Shaftesbury Ferry (Hwy 740, Peace River)', [56.05, -117.45], [56.07, -117.42]],
  ],

  // ---- Bridges [name,from,to,kind,note] --------------------------
  bridges: [
    ['High Level Bridge (Edmonton)', [53.530, -113.515], [53.540, -113.515], 'truss', '109 St over North Saskatchewan, 777 m, 1913 CPR'],
    ['Walterdale Bridge (Edmonton)', [53.530, -113.505], [53.540, -113.505], 'arch', '105 St arch over North Saskatchewan, 230 m, 2017'],
    ['Dudley B. Menzies LRT Bridge (Edmonton)', [53.527, -113.525], [53.537, -113.522], 'truss', 'Capital/Metro LRT + pedestrian deck'],
    ['Tawatinâ Bridge (Edmonton Valley Line)', [53.537, -113.465], [53.530, -113.460], 'cable-stayed', 'Valley Line LRT over North Saskatchewan, 2023'],
    ['Lethbridge Viaduct (High Level Bridge)', [49.697, -112.875], [49.697, -112.850], 'truss', 'Oldman River rail viaduct, ~1,600 m, 96 m high, 1909'],
    ['Peace Bridge (Calgary)', [51.054, -114.080], [51.058, -114.078], 'arch', 'Bow River pedestrian bridge, Calatrava, 130 m, 2012'],
    ['Centre Street Bridge (Calgary)', [51.052, -114.070], [51.060, -114.070], 'arch', 'Bow River, lion statues, 1916'],
    ['Dunvegan Suspension Bridge', [55.925, -118.605], [55.935, -118.600], 'suspension', 'Peace River, Hwy 2, 724 m, Alberta longest suspension bridge'],
    ['Peace River Bridge (Hwy 2)', [56.240, -117.305], [56.245, -117.295], 'truss', 'Peace River at town of Peace River'],
    ['Athabasca River Bridge (Hwy 55, Athabasca)', [54.722, -113.300], [54.725, -113.285], 'truss', 'Athabasca River at Athabasca town'],
    ['Grant MacEwan Bridge (Fort McMurray)', [56.725, -111.390], [56.730, -111.375], 'girder', 'Athabasca River, Hwy 63 through Fort McMurray'],
    ['Red Deer River Bridge (Hwy 2, Red Deer)', [52.262, -113.830], [52.272, -113.825], 'girder', 'QEII crossing of the Red Deer River'],
  ],

  // ---- Dams [name,lat,lon,mw,reservoir] installed MW, honest -----
  dams: [
    ['Brazeau Dam + Generating Station', 52.97, -115.57, 355, 'Brazeau Reservoir (largest hydro in Alberta)'],
    ['Bighorn Dam', 52.31, -116.32, 120, 'Lake Abraham (North Saskatchewan River)'],
    ['Spray Dam + Generating Station', 50.99, -115.32, 112, 'Spray Lakes Reservoir'],
    ['Ghost Dam', 51.25, -114.72, 54, 'Ghost Reservoir (Bow River; 51 MW in some listings)'],
    ['Rundle Generating Station', 51.09, -115.35, 50, 'Rundle forebay, Canmore (Bow River)'],
    ['Cascade Generating Station', 51.23, -115.52, 36, 'Lake Minnewanka via Cascade canal'],
    ['Oldman River Dam', 49.58, -113.93, 32, 'Oldman Reservoir'],
    ['Bearspaw Dam (Calgary)', 51.10, -114.23, 17, 'Bearspaw Reservoir (Bow River)'],
    ['Dickson Dam', 52.03, -114.22, 15, 'Gleniffer Lake (Red Deer River)'],
    ['Pocaterra Generating Station', 50.65, -115.13, 15, 'Lower Kananaskis Lake'],
    ['Horseshoe Dam', 51.07, -115.08, 14, 'Horseshoe Reservoir (Bow River)'],
    ['Barrier Dam', 51.03, -115.03, 13, 'Barrier Lake (Kananaskis River)'],
    ['Waterton Dam', 49.35, -113.85, 3, 'Waterton Reservoir (irrigation headworks)'],
    ['St. Mary Dam', 49.35, -113.72, 2, 'St. Mary Reservoir (irrigation headworks)'],
  ],

  powerLines: [
    ['power-brazeau', '240 kV · Brazeau + Bighorn hydro to Edmonton + Red Deer', [[52.97, -115.57], [53.30, -114.60], [53.55, -113.49], [52.80, -113.70], [52.27, -113.81]]],
    ['power-bow', '138 kV · Bow River hydro (Spray/Ghost/Bearspaw) to Calgary', [[50.99, -115.32], [51.09, -115.36], [51.25, -114.72], [51.10, -114.23], [51.04, -114.07]]],
    ['power-qe2', '240 kV · Calgary–Red Deer–Edmonton corridor', [[51.04, -114.07], [51.80, -113.95], [52.27, -113.81], [52.95, -113.60], [53.55, -113.49]]],
    ['power-north', '240 kV · Edmonton–Fort McMurray (oil sands load)', [[53.71, -113.21], [54.60, -112.30], [55.60, -111.90], [56.73, -111.38]]],
    ['power-peace', '240 kV · Edmonton–Grande Prairie–Peace River', [[53.63, -113.63], [54.14, -115.68], [55.17, -118.79], [55.90, -117.90], [56.24, -117.29]]],
  ],
  substations: [
    'Edmonton', 'Calgary', 'Red Deer', 'Lethbridge', 'Medicine Hat',
    'Grande Prairie', 'Fort McMurray', 'Lloydminster', 'Camrose',
    'Brooks', 'Cold Lake', 'Hinton', 'Peace River', 'High Level',
  ],

  // ---- Ports: inland intermodal only, honestly labelled ----------
  ports: [
    ['Port Alberta (Edmonton inland port / FTZ)', 53.31, -113.58, 'inland port: CN + CPKC intermodal, air cargo YEG — landlocked, no seaport'],
    ['CN Walker Yard (Edmonton)', 53.58, -113.55, 'inland rail yard, one of Canada largest'],
    ['CPKC Calgary Intermodal Terminal', 50.98, -113.95, 'inland container terminal, Dufferin Place SE'],
    ['CN Logistics Park Calgary (Conrich)', 51.08, -113.82, 'inland intermodal + logistics park'],
    ['Prairie Economic Gateway (Calgary–Rocky View)', 51.05, -113.88, 'inland logistics hub on CPKC network'],
    ['Grande Prairie Intermodal (CN)', 55.17, -118.75, 'inland rail terminal, Peace Country grain/forest'],
    ['Fort McMurray Rail Terminal (CN)', 56.72, -111.35, 'inland terminal serving oil sands'],
  ],

  parks: [
    ['Banff National Park', 51.35, -115.85, 'national'],
    ['Jasper National Park', 52.85, -117.90, 'national'],
    ['Waterton Lakes National Park', 49.08, -113.90, 'national'],
    ['Elk Island National Park', 53.62, -112.85, 'national'],
    ['Wood Buffalo National Park', 58.85, -112.90, 'national (largest in Canada)'],
    ['Dinosaur Provincial Park', 50.76, -111.52, 'provincial (UNESCO)'],
    ['Writing-on-Stone Provincial Park', 49.08, -111.62, 'provincial (UNESCO)'],
    ['Cypress Hills Provincial Park (Alberta side)', 49.63, -110.35, 'provincial'],
    ['Kananaskis Country / Peter Lougheed Provincial Park', 50.62, -115.15, 'provincial'],
    ['Sir Winston Churchill Provincial Park', 54.83, -111.98, 'provincial'],
    ['Lesser Slave Lake Provincial Park', 55.42, -114.80, 'provincial'],
    ['Beauvais Lake Provincial Park', 49.42, -114.10, 'provincial'],
    ['Miquelon Lake Provincial Park', 53.25, -112.90, 'provincial'],
    ['Crimson Lake Provincial Park', 52.47, -115.02, 'provincial'],
    ['Gregoire Lake Provincial Park', 56.48, -111.15, 'provincial'],
    ['Sylvan Lake Provincial Park', 52.35, -114.10, 'provincial'],
  ],

  farms: [
    ['Southern Irrigation (Taber–Brooks–Lethbridge)', 49.85, -112.10, 'irrigation: potatoes, sugar beets, corn'],
    ['Peace Country Grain + Canola', 55.85, -117.90, 'grain'],
    ['Central Alberta Dairy + Mixed Farms', 52.75, -113.55, 'dairy'],
    ['Parkland Canola + Wheat (Camrose–Vegreville)', 53.25, -112.35, 'canola'],
    ['Foothills Ranchland (Cowboy Trail)', 50.45, -114.25, 'ranch'],
    ['Cypress Hills Ranchland', 49.75, -110.55, 'ranch'],
    ['Lakeland Mixed Farms (St. Paul–Bonnyville)', 54.15, -111.30, 'mixed'],
    ['Grande Prairie Grain + Forage', 55.20, -118.55, 'grain'],
    ['Special Areas Dryland Grain + Cattle', 51.65, -111.25, 'dryland grain'],
  ],

  landmarks: [
    ['Calgary Tower', 51.044, -114.063, 'tower'],
    ['West Edmonton Mall', 53.522, -113.624, 'mall (once world largest)'],
    ['Alberta Legislature Building', 53.534, -113.506, 'parliament'],
    ['Scotiabank Saddledome (Calgary)', 51.038, -114.052, 'arena'],
    ['Drumheller Hoodoos', 51.38, -112.55, 'hoodoos'],
    ['Royal Tyrrell Museum (Drumheller)', 51.48, -112.79, 'museum'],
    ['Lake Louise Chateau Shore', 51.416, -116.218, 'lake landmark'],
    ['Moraine Lake Rockpile', 51.327, -116.181, 'lake landmark'],
    ['Athabasca Glacier (Columbia Icefield)', 52.20, -117.23, 'glacier'],
    ['Head-Smashed-In Buffalo Jump', 49.75, -113.65, 'UNESCO historic site'],
    ['Big Valley Grain Elevator Row', 51.83, -112.75, 'historic elevators'],
    ['Frank Slide (Crowsnest Pass)', 49.60, -114.41, 'landslide historic site'],
    ['Vegreville Pysanka (giant Easter egg)', 53.49, -112.06, 'roadside landmark'],
    ['World Largest Dinosaur (Drumheller)', 51.47, -112.71, 'roadside landmark'],
    ['Elk Island Bison Herds', 53.62, -112.85, 'bison'],
    ['Peace-Athabasca Delta', 58.75, -111.45, 'delta wetland'],
  ],

  // ---- Tunnels [name,lat,lon,kind,lengthKm,note] -----------------
  // Calgary CTrain downtown is surface — deliberately no tunnel row.
  tunnels: [
    ['Edmonton LRT Downtown Tunnel (Capital/Metro)', 53.540, -113.495, 'lrt', 4.4, 'underground portion total, 6 underground stations, twin bores'],
    ['Edmonton LRT University Tunnel', 53.525, -113.520, 'lrt', 0, 'under University of Alberta campus; length not separately published'],
    ['Edmonton Metro Line Station Lands Tunnel', 53.550, -113.500, 'lrt', 0.7, 'Churchill to 105 Avenue, under EPCOR Tower'],
    ['Edmonton Valley Line Tunnel (Connors Hill)', 53.533, -113.460, 'lrt', 0.39, 'twin sequentially excavated tunnels, Stage 1'],
    ['Edmonton Pedway Tunnels (downtown)', 53.541, -113.490, 'pedestrian', 0, 'underground pedway network linking LRT stations'],
    ['Cascade Hydro Tunnel (Lake Minnewanka)', 51.240, -115.510, 'hydro', 0, 'canal/tunnel feed to Cascade powerhouse; length unpublished here'],
    ['Spray Hydro Tunnel (Spray Lakes)', 50.995, -115.335, 'hydro', 0, 'penstock tunnel to Spray powerhouse; length unpublished here'],
    ['Gold Bar Deep Trunk Sewer Tunnels (Edmonton)', 53.555, -113.405, 'sewer', 0, 'deep trunk sewers to Gold Bar wastewater plant'],
  ],

  waterSystems: [
    ['EPCOR Rossdale Water Treatment Plant (Edmonton)', 53.528, -113.512, 'treatment', 'North Saskatchewan River, 1947, 280 ML/day'],
    ['EPCOR E.L. Smith Water Treatment Plant (Edmonton)', 53.490, -113.600, 'treatment', 'North Saskatchewan River SW Edmonton, 1976, 400 ML/day'],
    ['EPCOR Gold Bar Wastewater Treatment Plant (Edmonton)', 53.555, -113.405, 'wastewater', 'treats Edmonton sewage, UV disinfection'],
    ['Calgary Bearspaw Water Treatment Plant', 51.100, -114.230, 'treatment', 'Bow River, supplies north Calgary'],
    ['Calgary Glenmore Water Treatment Plant', 51.010, -114.110, 'treatment', 'Elbow River / Glenmore Reservoir, supplies south Calgary'],
    ['Glenmore Reservoir (Calgary)', 51.000, -114.120, 'reservoir', 'Elbow River drinking-water reservoir'],
    ['Calgary Bonnybrook Wastewater Treatment Plant', 50.990, -114.020, 'wastewater', 'Bow River SE Calgary'],
    ['Calgary Pine Creek Wastewater Treatment Plant', 50.900, -114.030, 'wastewater', 'deep south Calgary, opened 2008'],
    ['Calgary Fish Creek Wastewater Treatment Plant', 50.920, -114.050, 'wastewater', 'south Calgary'],
    ['Red Deer Water Treatment Plant', 52.280, -113.820, 'treatment', 'Red Deer River supply for Red Deer'],
    ['Lethbridge Water Treatment Plant', 49.690, -112.870, 'treatment', 'Oldman River supply'],
    ['Medicine Hat Water Treatment Plant', 50.050, -110.690, 'treatment', 'South Saskatchewan River supply'],
    ['Grande Prairie (Aquatera) Water Treatment', 55.180, -118.800, 'treatment', 'Wapiti River supply'],
  ],

  caves: [
    ['Cadomin Cave', 53.030, -117.350, '2,791 m long, 220 m deep; closed, white-nose syndrome'],
    ["Rat's Nest Cave (Grotto Mountain)", 51.065, -115.270, '4,003 m, guided tours only, near Canmore/Exshaw'],
    ['Canyon Creek Ice Cave', 50.880, -114.850, '727 m near Bragg Creek; ice-blocked past ~150 m since 1980'],
    ['Booming Ice Chasm (Crowsnest Pass)', 49.700, -114.650, '704 m long, 140 m deep ice cave'],
    ['Castleguard Cave (Columbia Icefield)', 52.090, -117.220, 'one of Canada longest cave systems, under the icefield'],
    ['Plateau Mountain Ice Cave', 50.220, -114.600, 'gated ice cave, Kananaskis high country'],
  ],

  // ---- Ferry terminals: both banks of all six river ferries ------
  ferryTerminals: [
    ['Bleriot Ferry North Landing (Hwy 838)', 51.570, -112.820, 'Bleriot Ferry, Red Deer River'],
    ['Bleriot Ferry South Landing (Hwy 838)', 51.550, -112.850, 'Bleriot Ferry, Red Deer River'],
    ['Crowfoot Ferry West Landing (Siksika 146)', 50.780, -112.420, 'Crowfoot Ferry, Bow River'],
    ['Crowfoot Ferry East Landing (Siksika 146)', 50.800, -112.400, 'Crowfoot Ferry, Bow River'],
    ['Finnegan Ferry West Landing (Hwy 862)', 50.920, -112.120, 'Finnegan Ferry, Red Deer River'],
    ['Finnegan Ferry East Landing (Hwy 862)', 50.940, -112.100, 'Finnegan Ferry, Red Deer River'],
    ['Klondyke Ferry South Landing (Hwy 661, Vega)', 54.050, -114.550, 'Klondyke Ferry, Athabasca River'],
    ['Klondyke Ferry North Landing (Hwy 661)', 54.070, -114.520, 'Klondyke Ferry, Athabasca River'],
    ['La Crete Ferry South Landing (Tompkins Landing)', 58.120, -116.550, 'La Crete Ferry, Peace River, 24 h'],
    ['La Crete Ferry North Landing (Hwy 697)', 58.140, -116.500, 'La Crete Ferry, Peace River, 24 h'],
    ['Shaftesbury Ferry South Landing (Hwy 740)', 56.050, -117.450, 'Shaftesbury Ferry, Peace River'],
    ['Shaftesbury Ferry North Landing (Hwy 740)', 56.070, -117.420, 'Shaftesbury Ferry, Peace River'],
  ],

  trainStations: [
    ['Edmonton VIA Station', 53.578, -113.533, 'VIA The Canadian'],
    ['Jasper VIA Station', 52.875, -118.081, 'VIA The Canadian, Rocky Mountaineer'],
    ['Banff Station', 51.182, -115.570, 'Rocky Mountaineer'],
    ['Lake Louise Station (historic)', 51.425, -116.180, 'Rocky Mountaineer stop'],
    ['Stettler Station (Alberta Prairie Railway)', 52.323, -112.721, 'steam excursions to Big Valley'],
    ['Clareview LRT Station (Edmonton)', 53.600, -113.400, 'Capital Line terminus'],
    ['Churchill LRT Station (Edmonton)', 53.543, -113.490, 'Capital/Metro/Valley, underground'],
    ['University LRT Station (Edmonton)', 53.525, -113.520, 'Capital/Metro, underground'],
    ['Century Park LRT Station (Edmonton)', 53.440, -113.510, 'Capital Line terminus'],
    ['Blatchford LRT Station (Edmonton)', 53.570, -113.510, 'Metro Line (NAIT area)'],
    ['Mill Woods LRT Station (Edmonton)', 53.450, -113.420, 'Valley Line terminus'],
    ['102 Street LRT Stop (Edmonton)', 53.541, -113.489, 'Valley Line terminus'],
    ['Tuscany CTrain Station (Calgary)', 51.120, -114.220, 'Red Line terminus NW'],
    ['Somerset-Bridlewood CTrain Station (Calgary)', 50.910, -114.070, 'Red Line terminus S'],
    ['69 Street CTrain Station (Calgary)', 51.040, -114.200, 'Blue Line terminus W'],
    ['Saddletowne CTrain Station (Calgary)', 51.100, -113.940, 'Blue Line terminus NE'],
    ['City Hall CTrain Station (Calgary)', 51.046, -114.062, 'Red/Blue downtown surface mall'],
    ['Chinook CTrain Station (Calgary)', 50.998, -114.065, 'Red Line'],
    ['University CTrain Station (Calgary)', 51.079, -114.130, 'Red Line NW'],
    ['Calgary Tower / Palliser (CPKC HQ, no passenger service)', 51.044, -114.063, 'CPKC headquarters, freight only honestly'],
    ['Red Deer Rail Yard (CPKC, freight)', 52.269, -113.820, 'freight, no passenger service'],
    ['Lethbridge Rail Yard (CPKC, freight)', 49.695, -112.860, 'freight, no passenger service'],
    ['Medicine Hat Rail Yard (CPKC, freight)', 50.042, -110.690, 'freight, no passenger service'],
    ['Grande Prairie Rail Terminal (CN, freight)', 55.170, -118.780, 'freight, no passenger service'],
    ['Fort McMurray Rail Terminal (CN, freight)', 56.727, -111.365, 'freight, no passenger service'],
    ['Peace River Rail Terminal (CN, freight)', 56.237, -117.300, 'freight, no passenger service'],
    ['Hinton Rail Yard (CN, freight)', 53.413, -117.590, 'freight, The Canadian passes through'],
    ['Edson Rail Yard (CN, freight)', 53.581, -116.445, 'freight, The Canadian passes through'],
  ],

  // ---- Picnic sites: exact only where published ------------------
  picnicSites: [
    ['Dinosaur Provincial Park · John Ware Cabin', 50.76, -111.52, { tables: 12, exact: true, source: 'Alberta Parks Dinosaur day-use page: 12 picnic sites beside John Ware Cabin', basis: 'Published as picnic sites; shown as the researched count' }],
    ['Elk Island · Astotin Lake Recreation Area', 53.68, -112.87, { tablesMin: 15, tablesMax: 35, benches: 6, source: 'Parks Canada Elk Island picnicking page (areas/shelters listed, no table count)', basis: 'No exact count published; main day-use area + shelters' }],
    ['Elk Island · Tawayik Lake Picnic Area', 53.60, -112.82, { tablesMin: 8, tablesMax: 20, source: 'Parks Canada Elk Island picnicking page', basis: 'No exact count published; picnic shelter area' }],
    ['Banff · Cascade Ponds Day Use', 51.22, -115.52, { tablesMin: 10, tablesMax: 25, basis: 'No published count found; popular Banff day-use ponds' }],
    ['Banff · Johnson Lake Day Use', 51.20, -115.50, { tablesMin: 8, tablesMax: 20, basis: 'No published count found; lakeshore day-use area' }],
    ['Jasper · Pyramid Lake Day Use', 52.92, -118.10, { tablesMin: 6, tablesMax: 16, basis: 'No published count found; beach day-use area' }],
    ['Jasper · Lake Annette Day Use', 52.86, -118.03, { tablesMin: 8, tablesMax: 20, basis: 'No published count found; swimming lake day-use area' }],
    ['Waterton · Cameron Bay Day Use', 49.05, -113.92, { tablesMin: 6, tablesMax: 15, basis: 'No published count found; townsite lakeshore' }],
    ['Cypress Hills · Elkwater Day Use', 49.66, -110.28, { tablesMin: 12, tablesMax: 30, basis: 'No published count found; Elkwater Lake beach + day-use areas' }],
    ['Writing-on-Stone Day Use', 49.08, -111.62, { tablesMin: 6, tablesMax: 14, basis: 'No published count found; Milk River day-use area' }],
    ['Sylvan Lake Provincial Park Day Use', 52.35, -114.10, { tablesMin: 15, tablesMax: 40, basis: 'No published count found; busy beach day-use area' }],
    ['Miquelon Lake Day Use', 53.25, -112.90, { tablesMin: 10, tablesMax: 25, basis: 'No published count found; beach day-use area' }],
    ['Crimson Lake Day Use', 52.47, -115.02, { tablesMin: 8, tablesMax: 20, basis: 'No published count found; beach day-use area' }],
    ['Lesser Slave Lake · Marten River Day Use', 55.42, -114.80, { tablesMin: 6, tablesMax: 16, basis: 'No published count found; campground day-use area' }],
    ['Sir Winston Churchill · Lac La Biche Day Use', 54.83, -111.98, { tablesMin: 8, tablesMax: 20, basis: 'No published count found; island park day-use areas' }],
    ['Peter Lougheed · Upper Kananaskis Day Use', 50.62, -115.15, { tablesMin: 8, tablesMax: 20, basis: 'No published count found; lakeshore day-use areas' }],
    ['Beauvais Lake Day Use', 49.42, -114.10, { tablesMin: 5, tablesMax: 12, basis: 'No published count found; small beach day-use area' }],
    ['Gregoire Lake Day Use', 56.48, -111.15, { tablesMin: 6, tablesMax: 15, basis: 'No published count found; beach day-use area south of Fort McMurray' }],
    ['Edmonton · Hawrelak Park Picnic Sites', 53.53, -113.54, { tablesMin: 30, tablesMax: 80, basis: 'No exact count published; large reservable picnic-site park in river valley' }],
    ['Calgary · Prince Island Park Picnic Areas', 51.056, -114.070, { tablesMin: 10, tablesMax: 30, basis: 'No exact count published; downtown island park picnic areas' }],
  ],

  // ---- Streets [city,name,type,orientation,from,to,offset,span] -
  // Real names; ranges/positions are a plausible approximation.
  // Edmonton/Calgary quadrant suffixes noted in labels/notes.
  streets: [
    // Edmonton — quadrant grid anchored 100 St / 100 Ave.
    ['Edmonton', 'Jasper', 'avenue', 'EW', 10100, 12400, -3, 30, { label: 'Jasper Ave NW', note: 'downtown main street; quadrant suffix NW' }],
    ['Edmonton', 'Whyte (82)', 'avenue', 'EW', 10100, 11200, 4, 26, { label: 'Whyte Ave NW (82 Ave)', note: 'Old Strathcona' }],
    ['Edmonton', '101', 'street', 'NS', 10100, 11800, -1.5, 28, { label: '101 St NW' }],
    ['Edmonton', '109', 'street', 'NS', 8200, 11800, -5, 30, { label: '109 St NW', note: 'High Level Bridge street' }],
    ['Edmonton', '124', 'street', 'NS', 10100, 11800, -10, 26, { label: '124 St NW' }],
    ['Edmonton', '118', 'avenue', 'EW', 6600, 10100, -8, 28, { label: '118 Ave NW' }],
    ['Edmonton', 'Kingsway', 'avenue', 'diag', 10100, 11800, -6, 22, { label: 'Kingsway NW' }],
    ['Edmonton', 'Groat', 'road', 'diag', 10100, 11800, -9, 24, { label: 'Groat Road NW' }],
    ['Edmonton', 'Saskatchewan', 'drive', 'EW', 10100, 11200, 6, 24, { label: 'Saskatchewan Drive NW' }],
    ['Edmonton', 'Ada', 'boulevard', 'EW', 6600, 8200, -5, 20, { label: 'Ada Boulevard NW', note: 'river valley boulevard' }],
    ['Edmonton', 'Quesnell', 'crescent', 'curve', 10100, 10800, 8, 16, { label: 'Quesnell Crescent NW' }],
    ['Edmonton', 'Stony Plain', 'road', 'EW', 10100, 17000, -2, 32, { label: 'Stony Plain Road NW' }],
    // Calgary — quadrants NW/NE/SW/SE, Centre St + Bow River divide.
    ['Calgary', 'Centre', 'street', 'NS', 100, 16000, 0, 32, { label: 'Centre St N/S', note: 'east/west quadrant divider' }],
    ['Calgary', '17', 'avenue', 'EW', 100, 14000, 4, 30, { label: '17 Ave SW/SE', note: 'Red Mile; quadrant changes at Centre St' }],
    ['Calgary', 'Memorial', 'drive', 'EW', 100, 14000, -4, 30, { label: 'Memorial Drive NW/NE', note: 'north bank of Bow River' }],
    ['Calgary', 'Macleod', 'road', 'NS', 100, 16000, 2, 32, { label: 'Macleod Trail S', note: 'south east/west divider' }],
    ['Calgary', 'Crowchild', 'road', 'diag', 100, 14000, -7, 28, { label: 'Crowchild Trail NW/SW' }],
    ['Calgary', 'Deerfoot', 'road', 'NS', 100, 16000, 9, 34, { label: 'Deerfoot Trail NE/SE', note: 'Hwy 2 through Calgary' }],
    ['Calgary', 'Glenmore', 'road', 'EW', 100, 14000, 10, 30, { label: 'Glenmore Trail SW/SE' }],
    ['Calgary', 'Edmonton', 'road', 'diag', 100, 8000, 3, 20, { label: 'Edmonton Trail NE' }],
    ['Calgary', 'Kensington', 'road', 'EW', 100, 1400, -3, 16, { label: 'Kensington Road NW' }],
    ['Calgary', 'Elbow', 'drive', 'diag', 100, 12000, -2, 28, { label: 'Elbow Drive SW' }],
    ['Calgary', 'John Laurie', 'boulevard', 'EW', 100, 14000, -10, 28, { label: 'John Laurie Boulevard NW' }],
    ['Calgary', 'Crescent', 'road', 'curve', 100, 1400, -5, 16, { label: 'Crescent Road NW', note: 'Crescent Heights, Bow River bluff' }],
    // Redwater — real names from town land-use map / directory.
    ['Redwater', '48', 'avenue', 'EW', 4400, 5800, 2, 20, { label: '48 Ave', note: 'Highway 38 through town' }],
    ['Redwater', '49', 'avenue', 'EW', 4400, 5800, 1, 20, { label: '49 Ave' }],
    ['Redwater', '50', 'avenue', 'EW', 4400, 5800, 0, 20, { label: '50 Ave', note: 'main street' }],
    ['Redwater', '51', 'avenue', 'EW', 4400, 6500, -1, 22, { label: '51 Ave' }],
    ['Redwater', '49', 'street', 'NS', 4800, 5400, 1, 16, { label: '49 St' }],
    ['Redwater', '50', 'street', 'NS', 4800, 5400, 0, 16, { label: '50 St' }],
    ['Redwater', '51', 'street', 'NS', 4800, 5400, -1, 16, { label: '51 St' }],
    ['Redwater', '53', 'street', 'NS', 4800, 5600, -3, 16, { label: '53 St' }],
    ['Redwater', '58', 'street', 'NS', 4700, 5600, -8, 18, { label: '58 St' }],
    ['Redwater', 'Eastview', 'crescent', 'curve', 5300, 5600, -5, 12, { label: 'Eastview Crescent' }],
    // Red Deer
    ['Red Deer', 'Gaetz (50)', 'avenue', 'NS', 3100, 7700, 0, 26, { label: 'Gaetz Ave (50 Ave)', note: 'main north-south avenue' }],
    ['Red Deer', 'Ross (50)', 'street', 'EW', 3100, 7700, 0, 26, { label: 'Ross St (50 St)', note: 'downtown main street' }],
    ['Red Deer', 'Taylor', 'drive', 'diag', 3100, 7700, -4, 24, { label: 'Taylor Drive' }],
    ['Red Deer', '19', 'street', 'EW', 3100, 7700, 6, 24, { label: '19 St' }],
    ['Red Deer', '32', 'street', 'EW', 3100, 7700, 3, 24, { label: '32 St' }],
    ['Red Deer', '67', 'street', 'EW', 3100, 7700, -6, 24, { label: '67 St' }],
    ['Red Deer', 'Johnstone', 'drive', 'curve', 3100, 4500, 5, 16, { label: 'Johnstone Drive' }],
    ['Red Deer', 'Bower', 'boulevard', 'EW', 3100, 5000, 8, 18, { label: 'Bower Boulevard' }],
    // Lethbridge
    ['Lethbridge', 'Mayor Magrath', 'drive', 'NS', 100, 4500, 4, 26, { label: 'Mayor Magrath Drive S/N' }],
    ['Lethbridge', 'Scenic', 'drive', 'diag', 100, 4500, -4, 24, { label: 'Scenic Drive S/N', note: 'Oldman River coulee edge' }],
    ['Lethbridge', 'Whoop-Up', 'drive', 'EW', 100, 4500, 2, 24, { label: 'Whoop-Up Drive W' }],
    ['Lethbridge', '3', 'avenue', 'EW', 100, 4500, 0, 24, { label: '3 Ave S', note: 'downtown' }],
    ['Lethbridge', '13', 'street', 'NS', 100, 4500, 0, 24, { label: '13 St N/S' }],
    ['Lethbridge', 'Stafford', 'drive', 'NS', 100, 4500, 2, 24, { label: 'Stafford Drive N/S' }],
    ['Lethbridge', 'University', 'drive', 'diag', 100, 4500, -7, 22, { label: 'University Drive W' }],
    ['Lethbridge', 'Riverstone', 'boulevard', 'curve', 100, 2000, 7, 16, { label: 'Riverstone Boulevard W' }],
    // Medicine Hat
    ['Medicine Hat', 'Dunmore', 'road', 'EW', 100, 4500, 2, 24, { label: 'Dunmore Road SE' }],
    ['Medicine Hat', 'Carry', 'drive', 'diag', 100, 4500, -3, 22, { label: 'Carry Drive SE' }],
    ['Medicine Hat', 'Division', 'avenue', 'NS', 100, 4500, 0, 22, { label: 'Division Ave N/S' }],
    ['Medicine Hat', '1', 'street', 'NS', 100, 3000, -1, 20, { label: '1 St SE', note: 'downtown' }],
    ['Medicine Hat', 'Maple', 'avenue', 'EW', 100, 3000, -2, 20, { label: 'Maple Ave SE' }],
    ['Medicine Hat', 'South Ridge', 'drive', 'EW', 100, 4500, 6, 22, { label: 'South Ridge Drive SW/SE' }],
    ['Medicine Hat', 'Strathcona', 'crescent', 'curve', 100, 1500, -5, 14, { label: 'Strathcona Crescent SW' }],
    ['Medicine Hat', 'Crestwood', 'drive', 'curve', 100, 2000, 4, 16, { label: 'Crestwood Drive SE' }],
    // Grande Prairie
    ['Grande Prairie', 'Resources', 'road', 'NS', 100, 4500, 3, 22, { label: 'Resources Road' }],
    ['Grande Prairie', '100', 'avenue', 'EW', 100, 4500, 0, 24, { label: '100 Ave', note: 'downtown' }],
    ['Grande Prairie', '100', 'street', 'NS', 100, 4500, 0, 24, { label: '100 St' }],
    ['Grande Prairie', '108', 'street', 'NS', 100, 4500, -4, 22, { label: '108 St' }],
    ['Grande Prairie', 'Clairmont', 'road', 'NS', 100, 4500, 5, 22, { label: 'Clairmont Road' }],
    ['Grande Prairie', 'Westpointe', 'drive', 'curve', 100, 2500, -6, 16, { label: 'Westpointe Drive' }],
    // St. Albert
    ['St. Albert', 'St. Albert', 'road', 'diag', 100, 4500, 0, 24, { label: 'St. Albert Trail', note: 'Hwy 2 into Edmonton' }],
    ['St. Albert', 'Perron', 'street', 'NS', 100, 2000, -1, 16, { label: 'Perron Street', note: 'downtown main street' }],
    ['St. Albert', 'Boudreau', 'road', 'EW', 100, 4500, -4, 22, { label: 'Boudreau Road' }],
    ['St. Albert', 'Giroux', 'road', 'EW', 100, 4500, 3, 22, { label: 'Giroux Road' }],
    ['St. Albert', 'Sturgeon', 'road', 'EW', 100, 3000, 1, 20, { label: 'Sturgeon Road' }],
    ['St. Albert', 'Sir Winston Churchill', 'avenue', 'EW', 100, 3000, -2, 20, { label: 'Sir Winston Churchill Ave' }],
    ['St. Albert', 'Akinsdale', 'crescent', 'curve', 100, 1500, 5, 14, { label: 'Akinsdale Crescent' }],
    ['St. Albert', 'Campbell', 'road', 'NS', 100, 3000, -5, 18, { label: 'Campbell Road' }],
  ],

  // ---- Compass sights [code,label,exact place/item name] ---------
  compass: [
    ['EDM', 'Edmonton', 'Edmonton'],
    ['CGY', 'Calgary', 'Calgary'],
    ['RED', 'Redwater', 'Redwater'],
    ['RDR', 'Red Deer', 'Red Deer'],
    ['BAN', 'Banff', 'Banff'],
    ['JAS', 'Jasper', 'Jasper'],
    ['COL', 'Mount Columbia', 'Mount Columbia'],
    ['MED', 'Medicine Hat', 'Medicine Hat'],
    ['GP', 'Grande Prairie', 'Grande Prairie'],
    ['FMM', 'Fort McMurray', 'Fort McMurray'],
    ['HL', 'High Level', 'High Level'],
    ['DRM', 'Drumheller', 'Drumheller'],
    ['LETH', 'Lethbridge', 'Lethbridge'],
    ['ATH', 'Lake Athabasca', 'Lake Athabasca'],
    ['DAM', 'Brazeau Dam', 'Brazeau Dam + Generating Station'],
    ['PARK', 'Wood Buffalo Park', 'Wood Buffalo National Park'],
  ],

  portals: [
    { label: 'Omega Tower Elevator', short: 'ELEVATOR', route: '/skyscraper', kind: 'elevator' },
    { label: 'British Columbia', short: 'BC', route: '/british-columbia', kind: 'province' },
    { label: 'Saskatchewan', short: 'SASK', route: '/saskatchewan', kind: 'province' },
    { label: 'Renewal', short: 'RENEWAL', route: '/renewal', kind: 'renewal' },
  ],

  // ---- Alberta border polygon (simplified, real boundary lines) --
  // South 49th parallel, east 110th meridian, north 60th parallel,
  // west the Rockies crest / 120th meridian in the north.
  landPolygons: [[
    [49.00, -114.05], [49.00, -110.00], [60.00, -110.00],
    [60.00, -120.00], [58.50, -120.00], [56.80, -120.00],
    [55.20, -119.60], [54.20, -119.20], [53.40, -119.40],
    [52.90, -118.60], [52.30, -117.90], [51.90, -117.30],
    [51.45, -116.60], [51.00, -115.90], [50.60, -115.40],
    [50.10, -114.90], [49.60, -114.55], [49.25, -114.25],
  ]],
  waterPolygons: [],

  baseElevation,
  ridges: [
    // [points, heightM, widthDeg]
    [[[49.0, -114.3], [49.9, -114.9], [50.9, -115.7], [51.5, -116.5],
      [52.2, -117.4], [52.9, -118.3], [53.5, -119.2], [54.4, -120.0]], 2900, 1.0], // Rockies main crest
    [[[49.3, -114.0], [50.2, -114.6], [51.1, -115.2], [51.9, -115.9],
      [52.6, -116.7], [53.3, -117.6]], 2350, 0.75], // Front Ranges
    [[[49.5, -114.4], [50.1, -114.5]], 2300, 0.45], // Livingstone Range
    [[[49.65, -110.7], [49.65, -109.95]], 1420, 0.5], // Cypress Hills
    [[[57.4, -113.7], [57.7, -113.1]], 920, 0.55], // Birch Mountains
    [[[58.9, -115.9], [59.2, -115.3]], 1020, 0.6], // Caribou Mountains
    [[[54.6, -115.9], [54.9, -115.5]], 1250, 0.5], // Swan Hills
  ],
});
