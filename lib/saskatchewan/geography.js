// lib/saskatchewan/geography.js — Saskatchewan exact mirror
// (Merlin, Dec 22 2026, same as British Columbia). Researched
// first: ~/workspace/nyc-paris-wraps-round/SASKATCHEWAN-RESEARCH.md
// Honest scaled mirror: true relative lat/lon, north = -z,
// east = +x, compressed so the whole province is walkable/flyable.
// Borders/river/road bends are simplified polylines through real
// anchors — a labelled mirror model, not a survey. Saskatchewan
// has no seaport and no mountain range: inland intermodal/potash
// terminals and hill uplands are labelled as what they are.
import { makeProvince } from '../provinces/factory.js';

// tier: 5 = Saskatoon, 4 = big city, 3 = city, 2 = town, 1 = small.
const places = [
  ['Saskatoon', 52.133, -106.67, 5, 482, { labelDy: 30 }],
  ['Regina', 50.445, -104.618, 4, 577, { labelDy: 30 }], // capital
  ['Prince Albert', 53.203, -105.754, 3, 428],
  ['Moose Jaw', 50.393, -105.551, 3, 577],
  ['Swift Current', 50.288, -107.794, 3, 818],
  ['Yorkton', 51.214, -102.463, 3, 497],
  ['North Battleford', 52.757, -108.286, 3, 549],
  ['Estevan', 49.139, -102.986, 2, 580],
  ['Weyburn', 49.661, -103.852, 2, 582],
  ['Lloydminster', 53.278, -110.005, 3, 645], // SK side of border city
  ['Melfort', 52.856, -104.61, 2, 479],
  ['Humboldt', 52.202, -105.123, 2, 564],
  ['Meadow Lake', 54.124, -108.433, 2, 478],
  ['La Ronge', 55.1, -105.283, 2, 364],
  ['Creighton', 54.759, -101.9, 1, 340], // SK side of Flin Flon
  ['Uranium City', 59.567, -108.617, 1, 320],
  ['La Loche', 56.483, -109.433, 1, 460],
  ['Buffalo Narrows', 55.877, -108.517, 1, 421],
  ['Nipawin', 53.357, -104.033, 2, 373],
  ['Tisdale', 52.85, -104.05, 1, 455],
  ['Kindersley', 51.467, -109.167, 2, 689],
  ['Rosetown', 51.55, -107.983, 1, 610],
  ['Outlook', 51.5, -107.05, 1, 564],
  ['Assiniboia', 49.633, -105.983, 1, 715],
  ['Maple Creek', 49.9, -109.483, 1, 764],
  ['Shaunavon', 49.65, -108.417, 1, 955],
  ['Melville', 50.933, -102.8, 2, 574],
  ['Canora', 51.633, -102.433, 1, 475],
  ['Kamsack', 51.567, -101.9, 1, 470],
  ['Moosomin', 50.15, -101.667, 1, 590],
  ['Carlyle', 49.633, -102.267, 1, 600],
  ['Biggar', 52.05, -107.967, 1, 634],
  ['Watrous', 51.667, -105.467, 1, 550],
  ['Davidson', 51.267, -105.983, 1, 590],
  ['Rosthern', 52.667, -106.317, 1, 515],
  ['Warman', 52.317, -106.583, 2, 510],
  ['Martensville', 52.283, -106.667, 2, 505],
];

// High points are hill uplands, not mountains — labelled so.
// SK high point 1,392 m (Cypress Hills); 1,468 m is in Alberta.
const mountains = [
  ['Cypress Hills High Point (SK)', 49.552, -109.987, 1392, 'Cypress Hills'],
  ['Wood Mountain', 49.35, -106.75, 1013, 'Wood Mountain Hills'],
  ['Moose Mountain', 49.83, -102.3, 830, 'Moose Mountain Upland'],
  ['Duck Mountain', 51.65, -101.65, 800, 'Duck Mountain'],
  ['Pasquia Hills', 53.65, -102.45, 750, 'Pasquia Hills'],
  ['Touchwood Hills', 51.3, -104.2, 750, 'Touchwood Hills'],
  ['Waskesiu Highland', 53.92, -106.07, 680, 'Waskesiu Hills'],
  ['Bear Hills', 52.35, -107.9, 700, 'Bear Hills'],
];
const ranges = [
  ['Cypress Hills', 49.65, -109.3, 'forested upland, highest land in SK'],
  ['Wood Mountain Hills', 49.35, -106.75, 'grassland upland'],
  ['Moose Mountain Upland', 49.83, -102.3, 'forested upland'],
  ['Duck Mountain', 51.65, -101.65, 'boreal upland, Manitoba border'],
  ['Pasquia Hills', 53.65, -102.45, 'boreal upland'],
  ['Porcupine Hills', 52.4, -102.2, 'boreal upland'],
  ['Touchwood Hills', 51.3, -104.2, 'parkland hills'],
  ['Waskesiu Hills', 53.92, -106.07, 'boreal upland'],
  ['Great Sand Hills', 50.65, -109.35, 'active sand dunes'],
  ['Athabasca Sand Dunes', 58.9, -108.3, 'northern dunes, Lake Athabasca shore'],
];
const regions = [
  ['Mixed Grassland', 49.4, -107.5, 'dry southern prairie'],
  ['Aspen Parkland', 52.0, -106.5, 'aspen groves + fescue'],
  ['Boreal Forest', 54.5, -106.0, 'spruce, pine, aspen'],
  ['Canadian Shield', 57.5, -104.5, 'rock, lakes, black spruce'],
  ['Athabasca Basin', 58.3, -107.5, 'uranium country, sandstone'],
  ['Great Sand Hills', 50.65, -109.35, 'dunes + dry prairie'],
  ['Big Muddy Badlands', 49.25, -105.2, 'badlands, outlaw caves'],
  ["Qu'Appelle Valley", 50.65, -104.0, 'glacial meltwater valley'],
  ['Palliser Triangle', 50.3, -107.0, 'dry farming country'],
  ['Potash Country', 51.9, -105.8, 'world potash mines'],
  ['Churchill River Country', 55.6, -104.0, 'shield lakes + rapids'],
  ['Lake Diefenbaker Country', 50.9, -106.8, 'reservoir + irrigation'],
];

// Ecozones south→north (Prairie, Boreal Plain, Boreal Shield,
// Taiga Shield) split into the named ecoregions.
const forestZones = [
  { id: 'mixed-grassland', name: 'Mixed Grassland', trees: 'needle-and-thread + wheatgrass, sage, almost no trees', lat: 49.4, lon: -107.5, tint: '#c2a95c' },
  { id: 'moist-mixed', name: 'Moist Mixed Grassland', trees: 'fescue + wheatgrass, aspen bluffs in hollows', lat: 50.2, lon: -103.5, tint: '#a8a04e' },
  { id: 'cypress-upland', name: 'Cypress Upland Forest', trees: 'lodgepole pine, white spruce, aspen', lat: 49.65, lon: -109.3, tint: '#4a7a3f' },
  { id: 'aspen-parkland', name: 'Aspen Parkland', trees: 'trembling aspen groves, fescue, wetlands', lat: 52.0, lon: -106.5, tint: '#7d9b45' },
  { id: 'boreal-transition', name: 'Boreal Transition', trees: 'aspen, white spruce, jack pine', lat: 53.2, lon: -105.5, tint: '#5d8a44' },
  { id: 'mid-boreal', name: 'Mid-Boreal Forest', trees: 'white + black spruce, jack pine, aspen, birch', lat: 54.2, lon: -109.0, tint: '#3f7a44' },
  { id: 'boreal-shield', name: 'Boreal Shield Forest', trees: 'black spruce, jack pine, tamarack, moss', lat: 55.8, lon: -104.5, tint: '#2e6b4a' },
  { id: 'taiga-shield', name: 'Taiga Shield Woodland', trees: 'open black spruce, lichen, bare shield rock', lat: 59.2, lon: -106.5, tint: '#6b8a72' },
];
function forestAt(lat, lon) {
  if (lat >= 58.2) return 'taiga-shield';
  if (lat < 50.0 && lon < -108.2) return 'cypress-upland';
  if (lat < 50.9) return lon < -105.5 ? 'mixed-grassland' : 'moist-mixed';
  if (lat < 52.9) return (lon > -102.5 && lat > 51.2) ? 'boreal-transition' : 'aspen-parkland';
  if (lat < 53.8) return 'boreal-transition';
  if (lat < 54.8) return 'mid-boreal';
  return 'boreal-shield';
}

// [name,lat,lon,rLat,rLon,rot,elevM] — elevations researched.
const lakes = [
  ['Lake Athabasca', 59.12, -108.2, 0.3, 1.4, 0.06, 213],
  ['Reindeer Lake', 57.55, -102.25, 0.95, 0.55, 0.25, 337],
  ['Wollaston Lake', 58.25, -103.3, 0.55, 0.6, 0.1, 398],
  ['Cree Lake', 57.5, -106.5, 0.5, 0.55, 0.2, 487],
  ['Lac La Ronge', 55.35, -105.0, 0.55, 0.42, 0.15, 364],
  ['Lake Diefenbaker', 50.95, -106.9, 0.16, 0.85, 0.35, 557],
  ['Last Mountain Lake', 51.05, -105.2, 0.42, 0.13, 0.12, 488],
  ['Big Quill Lake', 52.0, -104.35, 0.16, 0.3, 0.05, 520],
  ['Little Manitou Lake', 51.72, -105.52, 0.07, 0.16, 0.1, 493],
  ['Waskesiu Lake', 53.92, -106.07, 0.14, 0.2, 0.1, 535],
  ['Tobin Lake', 53.55, -103.55, 0.18, 0.42, 0.2, 309],
  ['Codette Lake', 53.3, -104.42, 0.1, 0.3, 0.15, 340],
  ['Blackstrap Lake', 51.78, -106.42, 0.2, 0.07, 0.08, 513],
  ['Buffalo Pound Lake', 50.65, -105.48, 0.08, 0.24, 0.05, 509],
  ['Chaplin Lake', 50.42, -106.65, 0.09, 0.22, 0.05, 660],
  ['Old Wives Lake', 50.08, -106.05, 0.14, 0.3, 0.05, 663],
];

const rivers = [
  ['North Saskatchewan River', [[53.28, -110.0], [52.76, -108.29], [53.2, -106.6], [53.2, -105.75], [53.35, -104.4], [53.85, -103.4]], 4.2],
  ['South Saskatchewan River', [[49.9, -110.0], [50.65, -109.2], [50.9, -107.8], [50.95, -106.9], [51.5, -107.05], [52.13, -106.67], [52.9, -105.9], [53.85, -103.4]], 4.2],
  ['Saskatchewan River', [[53.85, -103.4], [53.6, -102.6], [53.85, -101.7]], 4.6],
  ['Churchill River', [[55.9, -108.5], [55.65, -106.8], [55.55, -105.0], [55.6, -103.5], [55.7, -102.2], [55.75, -101.6]], 3.8],
  ["Qu'Appelle River", [[50.9, -106.55], [50.65, -105.48], [50.75, -104.6], [50.65, -103.8], [50.55, -102.9], [50.45, -101.95]], 2.6],
  ['Assiniboine River', [[51.65, -102.45], [51.3, -102.0], [50.9, -101.75]], 2.8],
  ['Souris River', [[49.15, -103.6], [49.5, -103.2], [49.65, -102.5], [49.55, -101.6]], 2.4],
  ['Beaver River', [[54.6, -109.8], [54.45, -108.9], [55.2, -108.6], [55.88, -108.52]], 2.8],
  ['Clearwater River', [[56.9, -109.9], [56.65, -109.0], [56.48, -109.43], [56.35, -108.7]], 2.8],
  ['Fond du Lac River', [[59.2, -106.8], [59.35, -107.6], [59.45, -108.2]], 2.6],
  ['Battle River', [[52.85, -110.0], [52.76, -108.29], [52.7, -107.6]], 2.4],
];

// Roads: [id,name,[[lat,lon]..],extra?]
const roads = [
  ['hwy1', 'Hwy 1 · Trans-Canada Highway', [[49.95, -110.0], [50.29, -107.79], [50.39, -105.55], [50.45, -104.62], [50.3, -102.8], [50.15, -101.67], [49.95, -101.4]]],
  ['hwy11', 'Hwy 11 · Louis Riel Trail (Regina–Saskatoon–Prince Albert)', [[50.45, -104.62], [51.27, -105.98], [51.9, -106.3], [52.13, -106.67], [52.67, -106.32], [53.2, -105.75]]],
  ['hwy16', 'Hwy 16 · Yellowhead Highway', [[53.28, -110.0], [52.76, -108.29], [52.05, -107.97], [52.13, -106.67], [51.67, -105.47], [51.21, -102.46], [50.95, -101.5]]],
  ['hwy2', 'Hwy 2 · Veterans Memorial + CanAm (Moose Jaw–La Ronge)', [[49.0, -105.85], [50.39, -105.55], [51.27, -105.98], [52.13, -106.3], [53.2, -105.75], [54.1, -105.4], [55.1, -105.28]]],
  ['hwy3', 'Hwy 3 · Prince Albert–Melfort–Manitoba', [[53.2, -105.75], [52.86, -104.61], [52.85, -104.05], [52.4, -102.6], [52.05, -101.5]]],
  ['hwy4', 'Hwy 4 · Swift Current–North Battleford–Meadow Lake', [[49.9, -107.9], [50.29, -107.79], [51.55, -107.98], [52.76, -108.29], [53.6, -108.4], [54.12, -108.43]]],
  ['hwy6', 'Hwy 6 · CanAm (Regina–Melfort)', [[49.0, -104.55], [49.9, -104.6], [50.45, -104.62], [51.3, -104.9], [52.2, -105.12], [52.86, -104.61]]],
  ['hwy7', 'Hwy 7 · Saskatoon–Kindersley–Alberta', [[52.13, -106.67], [51.9, -107.9], [51.47, -109.17], [51.35, -110.0]]],
  ['hwy9', 'Hwy 9 · Saskota Flyway (Carlyle–Yorkton–Hudson Bay)', [[49.0, -102.2], [49.63, -102.27], [50.45, -102.55], [51.21, -102.46], [51.63, -102.43], [52.85, -102.4]]],
  ['hwy35', 'Hwy 35 · CanAm south (Weyburn–Nipawin)', [[49.0, -103.85], [49.66, -103.85], [50.45, -103.7], [51.21, -102.9], [52.2, -104.3], [53.36, -104.03]]],
  ['hwy39', 'Hwy 39 · Moose Jaw–Weyburn–Estevan–Portal ND', [[50.39, -105.55], [49.95, -104.4], [49.66, -103.85], [49.14, -102.99], [49.0, -102.55]]],
  ['hwy102', 'Hwy 102 · La Ronge–Southend (north)', [[55.1, -105.28], [55.9, -104.6], [56.9, -103.3], [58.25, -103.3]]],
  ['hwy155', 'Hwy 155 · Green Lake–La Loche–Buffalo Narrows (north)', [[54.1, -107.8], [55.0, -108.2], [55.88, -108.52], [56.48, -109.43]]],
];

// Railways: CN + CPKC mains, VIA passenger lines, shortlines.
const railways = [
  ['cn-main', 'CN Main Line · VIA The Canadian (Melville–Saskatoon–Unity)', [[50.93, -101.5], [50.93, -102.8], [51.67, -105.47], [52.13, -106.67], [52.05, -107.97], [52.2, -109.2], [52.35, -110.0]], { train: 'VIA The Canadian' }],
  ['cpkc-main', 'CPKC Main Line (Moosomin–Regina–Moose Jaw–Swift Current)', [[50.15, -101.67], [50.3, -102.8], [50.45, -104.62], [50.39, -105.55], [50.29, -107.79], [49.95, -110.0]], { train: 'CPKC freight, no passenger service' }],
  ['cn-churchill', 'CN Hudson Bay Line · VIA Winnipeg–Churchill', [[51.2, -101.6], [51.57, -101.9], [51.63, -102.43], [52.4, -102.4], [52.85, -102.4]], { train: 'VIA Winnipeg–Churchill' }],
  ['cpkc-soo', 'CPKC Soo Line (Moose Jaw–Weyburn–Estevan)', [[50.39, -105.55], [49.9, -104.4], [49.66, -103.85], [49.14, -102.99]], { train: 'CPKC freight' }],
  ['cn-pa', 'CN Prince Albert Line (Saskatoon–Prince Albert–Melfort)', [[52.13, -106.67], [52.67, -106.32], [53.2, -105.75], [52.86, -104.61], [53.36, -104.03]], { train: 'CN freight' }],
  ['carlton-trail', 'Carlton Trail Railway (shortline, Saskatoon–Prince Albert)', [[52.32, -106.58], [52.8, -105.9], [53.2, -105.75]], { train: 'shortline freight' }],
  ['great-western', 'Great Western Railway (shortline, Assiniboia–Shaunavon–Coronach)', [[50.39, -105.55], [49.63, -105.98], [49.65, -108.42], [49.1, -105.8]], { train: 'shortline freight, grain + coal' }],
  ['southern-rails', 'Southern Rails Cooperative (shortline, south of Moose Jaw)', [[50.39, -105.55], [49.9, -105.3], [49.55, -104.9]], { train: 'farmer-owned shortline' }],
  ['torch-river', 'Torch River Rail (shortline, Nipawin–Choiceland)', [[53.36, -104.03], [53.5, -104.6]], { train: 'shortline freight' }],
  ['last-mountain', 'Last Mountain Railway (shortline, Regina–Davidson)', [[50.45, -104.62], [50.9, -105.4], [51.27, -105.98]], { train: 'shortline freight' }],
  ['great-sandhills', 'Great Sandhills Railway (shortline, Swift Current–Leader)', [[50.29, -107.79], [50.75, -108.9], [50.9, -109.55]], { train: 'shortline freight' }],
];

// The 12 provincial cable ferries + Wollaston Lake barge.
const ferries = [
  ['Riverhurst Ferry (Lake Diefenbaker)', [50.72, -106.62], [50.9, -106.62]],
  ['Lancer Ferry (South Saskatchewan River)', [50.78, -108.75], [50.86, -108.75]],
  ['Estuary Ferry (South Saskatchewan River)', [50.92, -109.55], [51.0, -109.55]],
  ['Lemsford Ferry (South Saskatchewan River)', [50.95, -108.35], [51.03, -108.35]],
  ['Paynton Ferry (North Saskatchewan River)', [52.9, -109.05], [52.98, -109.05]],
  ['St. Laurent Ferry (South Saskatchewan River)', [52.65, -106.05], [52.73, -106.05]],
  ['Hague Ferry (South Saskatchewan River)', [52.55, -106.35], [52.63, -106.35]],
  ['Clarkboro Ferry (South Saskatchewan River)', [52.35, -106.3], [52.43, -106.3]],
  ['Fenton Ferry (South Saskatchewan River)', [53.05, -105.35], [53.13, -105.35]],
  ['Weldon Ferry (South Saskatchewan River)', [53.0, -105.35], [53.08, -105.35]],
  ['Cecil Ferry (North Saskatchewan River)', [53.45, -105.9], [53.53, -105.9]],
  ['Wingard Ferry (North Saskatchewan River)', [52.95, -106.6], [53.03, -106.6]],
  ['Wollaston Lake Barge Ferry', [58.1, -103.55], [58.35, -103.3]],
];
const ferryTerminals = ferries.flatMap(([name, from, to]) => [
  [name.replace(' Ferry', ' Ferry South Landing').replace(' Barge Ferry', ' Barge South Landing'), from[0], from[1], name, 'river'],
  [name.replace(' Ferry', ' Ferry North Landing').replace(' Barge Ferry', ' Barge North Landing'), to[0], to[1], name, 'river'],
]);

const bridges = [
  ['Chief Mistawasis Bridge, Saskatoon', [52.198, -106.63], [52.198, -106.6], 'road', 'opened 2018, north Saskatoon'],
  ['Gordie Howe Bridge, Saskatoon', [52.098, -106.71], [52.098, -106.68], 'road', 'Circle Drive south, opened 2013'],
  ['Broadway Bridge, Saskatoon', [52.122, -106.675], [52.122, -106.645], 'road', '1932, steepest Saskatoon bridge'],
  ['Traffic Bridge, Saskatoon', [52.121, -106.678], [52.121, -106.648], 'road', '1907 original, rebuilt 2018'],
  ['University Bridge, Saskatoon', [52.153, -106.65], [52.153, -106.62], 'road', '1916, College Drive'],
  ['Sid Buckwold Bridge, Saskatoon', [52.135, -106.685], [52.135, -106.655], 'road', '1966, Idylwyld Drive'],
  ['Borden Bridge (North Saskatchewan River)', [52.42, -107.15], [52.5, -107.15], 'road', 'Hwy 16 Yellowhead crossing'],
  ['Diefenbaker Bridge, Prince Albert', [53.22, -105.77], [53.3, -105.77], 'road', 'Hwy 2 crossing'],
  ['Outlook SkyTrail Bridge (closed)', [51.5, -107.08], [51.5, -107.02], 'pedestrian', "Canada's longest pedestrian bridge, closed since 2013"],
  ['Gardiner Dam Crossing (Hwy 44)', [51.27, -106.87], [51.27, -106.8], 'dam', 'road across Gardiner Dam'],
  ['Saskatchewan Landing Bridge (Hwy 4)', [50.65, -107.95], [50.72, -107.95], 'road', 'Lake Diefenbaker crossing'],
  ['Nipawin Bridge (Saskatchewan River)', [53.36, -104.05], [53.44, -104.05], 'road', 'Hwy 35 crossing'],
  ['Petrofka Bridge (North Saskatchewan River)', [52.72, -106.85], [52.8, -106.85], 'road', 'Hwy 12 crossing'],
  ['CPR Bridge, Saskatoon', [52.143, -106.655], [52.143, -106.625], 'rail', 'CPKC rail crossing'],
];

// Dams + power stations. MW from SaskPower system map; coal
// stations labelled coal, Gardiner Dam itself makes no power
// (Coteau Creek station below it does).
const dams = [
  ['Gardiner Dam', 51.27, -106.835, 0, 'Lake Diefenbaker, no powerhouse'],
  ['Coteau Creek Hydroelectric Station', 51.28, -106.87, 186, 'Lake Diefenbaker'],
  ["Qu'Appelle River Dam", 50.92, -106.55, 0, 'feeds Buffalo Pound Lake'],
  ['E.B. Campbell Hydroelectric Station', 53.68, -103.35, 294, 'Tobin Lake'],
  ['Nipawin Hydroelectric Station (F. Davis)', 53.3, -104.42, 253, 'Codette Lake'],
  ['Island Falls Hydroelectric Station', 55.53, -102.35, 111, 'Churchill River'],
  ['Charlot River Power Station', 59.6, -108.45, 10, 'Athabasca hydro system'],
  ['Boundary Dam Power Station (coal)', 49.1, -103.02, 670, 'coal, Boundary Dam Reservoir'],
  ['Poplar River Power Station (coal)', 49.08, -105.62, 582, 'coal, Coronach'],
  ['Shand Power Station (coal)', 49.12, -102.83, 276, 'coal, Estevan'],
  ['Queen Elizabeth Power Station (gas)', 52.09, -106.72, 634, 'natural gas, Saskatoon'],
];
const powerLines = [
  ['power-diefenbaker', '230 kV · Coteau Creek to Saskatoon + Regina', [[51.28, -106.87], [51.8, -106.7], [52.13, -106.67], [51.27, -105.98], [50.45, -104.62]]],
  ['power-sask-river', '230 kV · E.B. Campbell + Nipawin to Prince Albert + Saskatoon', [[53.68, -103.35], [53.3, -104.42], [53.2, -105.75], [52.67, -106.32], [52.13, -106.67]]],
  ['power-coal', '230 kV · Boundary Dam + Shand + Poplar River coal to Regina', [[49.1, -103.02], [49.66, -103.85], [50.45, -104.62], [49.08, -105.62]]],
  ['power-north', '138 kV · Island Falls to Creighton + La Ronge', [[55.53, -102.35], [54.76, -101.9], [55.1, -105.28]]],
  ['power-athabasca', '138 kV · Athabasca hydro to Uranium City', [[59.6, -108.45], [59.57, -108.62]]],
];
const substations = [
  'Saskatoon', 'Regina', 'Prince Albert', 'Moose Jaw', 'Swift Current',
  'Yorkton', 'North Battleford', 'Estevan', 'Melfort', 'La Ronge',
  'Nipawin', 'Kindersley',
];

// Inland terminals — Saskatchewan has no seaport, labelled so.
const ports = [
  ['Regina Global Transportation Hub (inland intermodal)', 50.45, -104.85, 'CPKC intermodal + Loblaw DC, west Regina'],
  ['Saskatoon CN/CPKC Yards (inland intermodal)', 52.1, -106.72, 'rail yards + intermodal'],
  ['Esterhazy Potash Loadout (inland terminal)', 50.65, -102.05, 'Mosaic K1/K2 potash mines'],
  ['Colonsay Potash Loadout (inland terminal)', 51.98, -105.88, 'Mosaic potash mine'],
  ['Rocanville Potash Loadout (inland terminal)', 50.4, -101.72, 'Nutrien potash mine'],
  ['Bethune Potash Loadout (inland terminal)', 50.75, -105.25, 'K+S potash mine'],
  ['Yorkton Grain Terminal (inland)', 51.21, -102.46, 'grain elevator terminal'],
  ['Swift Current Grain Terminal (inland)', 50.29, -107.79, 'grain elevator terminal'],
];
const parks = [
  ['Grasslands National Park', 49.17, -107.63, 'national, mixed grassland + bison'],
  ['Prince Albert National Park', 53.92, -106.07, 'national, Waskesiu Lake'],
  ['Cypress Hills Interprovincial Park', 49.65, -109.3, 'provincial, forested upland'],
  ['Moose Mountain Provincial Park', 49.83, -102.3, 'provincial, Kenosee Lake'],
  ['Duck Mountain Provincial Park', 51.65, -101.65, 'provincial, Madge Lake'],
  ['Meadow Lake Provincial Park', 54.45, -108.75, 'provincial, boreal lakes'],
  ['Lac La Ronge Provincial Park', 55.35, -105.0, 'provincial, shield lake'],
  ['Athabasca Sand Dunes Provincial Park', 58.9, -108.3, 'wilderness, floatplane only'],
  ['Big Muddy Badlands', 49.25, -105.2, 'badlands + outlaw caves'],
  ['Echo Valley Provincial Park', 50.75, -103.95, "provincial, Qu'Appelle lakes"],
  ["Rowan's Ravine Provincial Park", 51.0, -105.15, 'provincial, Last Mountain Lake'],
  ['Pike Lake Provincial Park', 51.9, -106.82, 'provincial, oxbow lake'],
  ['Blackstrap Provincial Park', 51.78, -106.42, 'provincial, Mount Blackstrap'],
  ['Danielson Provincial Park', 51.05, -106.75, 'provincial, Lake Diefenbaker'],
  ['Buffalo Pound Provincial Park', 50.62, -105.48, 'provincial, bison paddock'],
  ['Great Sand Hills', 50.65, -109.35, 'dunes, ecological reserve'],
];
const farms = [
  ['Wheat Country (central)', 51.5, -106.0, 'spring wheat'],
  ['Canola Country (parkland)', 52.4, -105.5, 'canola'],
  ['Lentil Country (south-central)', 50.2, -106.3, 'lentils + chickpeas'],
  ['Durum Wheat (southwest)', 49.9, -108.2, 'durum wheat'],
  ['Cattle Ranching (southwest)', 49.5, -108.8, 'beef cattle'],
  ['Potash Country (mines, not farms)', 51.9, -105.8, 'potash mining'],
  ['Barley + Oats (east-central)', 51.4, -102.8, 'barley + oats'],
  ['Flax Country (southeast)', 49.8, -103.2, 'flax'],
  ['Irrigation District (Lake Diefenbaker)', 51.3, -107.1, 'irrigated crops'],
  ['Mustard Country (south)', 49.7, -105.5, 'mustard'],
];
const landmarks = [
  ['Saskatchewan Legislative Building, Regina', 50.43, -104.62, 'capital, Wascana Centre'],
  ['Wascana Centre + Lake, Regina', 50.44, -104.6, '772 ha urban park'],
  ['RCMP Depot + Heritage Centre, Regina', 50.45, -104.68, 'Mountie training academy'],
  ['Delta Bessborough Hotel, Saskatoon', 52.128, -106.655, '1935 railway hotel'],
  ['Canadian Light Source Synchrotron, Saskatoon', 52.14, -106.63, 'University of Saskatchewan'],
  ['Tunnels of Moose Jaw', 50.393, -105.551, 'downtown passages, tours'],
  ['Temple Gardens Mineral Spa, Moose Jaw', 50.39, -105.54, 'geothermal mineral pool'],
  ['Western Development Museum, Saskatoon', 52.12, -106.7, 'prairie history museum'],
  ['Manitou Springs Mineral Spa, Watrous', 51.72, -105.52, 'Little Manitou Lake'],
  ['Athabasca Sand Dunes', 58.9, -108.3, 'northernmost dunes on Earth'],
  ['Mac the Moose, Moose Jaw', 50.4, -105.56, 'giant moose statue'],
  ['Castle Butte, Big Muddy', 49.2, -105.25, '60 m sandstone butte'],
];
const tunnels = [
  ['Tunnels of Moose Jaw — Chicago Connection', 50.393, -105.551, 'historic passages', 0.3, 'Prohibition-era tour; Capone link is legend'],
  ['Tunnels of Moose Jaw — Passage to Fortune', 50.394, -105.552, 'historic passages', 0.3, 'Chinese immigrant history tour'],
  ['Coteau Creek Penstocks', 51.28, -106.87, 'hydro penstock', 0.2, 'Gardiner Dam to powerhouse'],
  ['Island Falls Penstocks', 55.53, -102.35, 'hydro penstock', 0.2, 'Churchill River powerhouse'],
  ['Uranium City Mine Adits (former)', 59.57, -108.62, 'former mine', 0.5, 'closed uranium mines, labelled former'],
];
const waterSystems = [
  ['Buffalo Pound Water Treatment Plant', 50.65, -105.48, 'water treatment', 'supplies Regina + Moose Jaw, ~300,000 people'],
  ['Saskatoon Water Treatment Plant', 52.14, -106.66, 'water treatment', 'South Saskatchewan River intake'],
  ['Regina Wastewater Treatment Plant', 50.5, -104.55, 'wastewater', 'treated before Wascana Creek'],
  ['Saskatoon Wastewater Treatment Plant', 52.18, -106.6, 'wastewater', 'South Saskatchewan River'],
  ['Moose Jaw Water Supply (Buffalo Pound)', 50.39, -105.55, 'water supply', 'piped from Buffalo Pound'],
  ['Prince Albert Water Treatment Plant', 53.2, -105.75, 'water treatment', 'North Saskatchewan River'],
  ['Swift Current Water Treatment Plant', 50.29, -107.79, 'water treatment', 'Swift Current Creek'],
  ['Yorkton Water Treatment Plant', 51.21, -102.46, 'water treatment', 'groundwater + wells'],
];
// Few true caves in Saskatchewan — badlands/dune features
// labelled honestly, no invented cave system.
const caves = [
  ['Big Muddy Outlaw Caves', 49.22, -105.22, 'badlands hideout caves'],
  ['Castle Butte Caves', 49.2, -105.25, 'small caves in sandstone butte'],
  ['Cypress Hills Conglomerate Cliffs', 49.6, -109.6, 'cliff formations, not caves'],
  ['Great Sand Hills Dunes', 50.65, -109.35, 'active dunes, not caves'],
  ['Frenchman River Badlands', 49.3, -107.9, 'badlands coulees'],
  ['Athabasca Dunes (natural feature)', 58.9, -108.3, 'sand dunes, not caves'],
];

// VIA passenger stops are real; freight stations labelled freight.
const trainStations = [
  ['Saskatoon Station', 52.1, -106.72, 'VIA The Canadian'],
  ['Biggar Station', 52.05, -107.97, 'VIA The Canadian'],
  ['Melville Station', 50.93, -102.8, 'VIA The Canadian'],
  ['Watrous Station', 51.67, -105.47, 'VIA The Canadian'],
  ['Unity Station', 52.45, -109.17, 'VIA The Canadian'],
  ['Hudson Bay Station', 52.85, -102.4, 'VIA Winnipeg–Churchill'],
  ['Canora Station', 51.63, -102.43, 'VIA Winnipeg–Churchill'],
  ['Kamsack Station', 51.57, -101.9, 'VIA Winnipeg–Churchill'],
  ['Sturgis Station', 51.93, -102.55, 'VIA Winnipeg–Churchill'],
  ['Endeavour Station', 52.15, -102.65, 'VIA Winnipeg–Churchill'],
  ['Reserve Station', 52.65, -102.45, 'VIA Winnipeg–Churchill'],
  ['Veregin Station', 51.57, -102.08, 'VIA Winnipeg–Churchill'],
  ['Mikado Station', 51.55, -102.3, 'VIA Winnipeg–Churchill'],
  ['Togo Station', 51.47, -101.65, 'VIA Winnipeg–Churchill'],
  ['Regina Station (CPKC freight, no passenger)', 50.45, -104.62, 'CPKC freight only'],
  ['Moose Jaw Station (CPKC freight)', 50.39, -105.55, 'CPKC freight'],
  ['Swift Current Station (CPKC freight)', 50.29, -107.79, 'CPKC freight'],
  ['Yorkton Station (CPKC freight)', 51.21, -102.46, 'CPKC freight'],
  ['Estevan Station (CPKC freight)', 49.14, -102.99, 'CPKC freight'],
  ['Weyburn Station (CPKC freight)', 49.66, -103.85, 'CPKC freight'],
  ['North Battleford Station (CN freight)', 52.76, -108.29, 'CN freight'],
  ['Prince Albert Station (CN freight)', 53.2, -105.75, 'CN freight'],
  ['Lloydminster Station (CN freight)', 53.28, -110.0, 'CN freight'],
  ['Melfort Station (CN freight)', 52.86, -104.61, 'CN freight'],
];

// One researched exact count; the rest honest estimate ranges.
const est = (tablesMin, tablesMax, basis) => ({ tablesMin, tablesMax, exact: false, basis });
const picnicSites = [
  ['Echo Valley Aspen Meadows Shelter', 50.75, -103.95, { tables: 3, exact: true, source: 'Sask Parks Aspen Meadows listing: 3 picnic tables, 30-person shelter' }],
  ['Pike Lake Shady Lane Day Use', 51.9, -106.82, est(10, 25, 'two day-use areas, count unpublished')],
  ['Pike Lake Pine Point Day Use', 51.91, -106.81, est(10, 25, 'two day-use areas, count unpublished')],
  ['Blackstrap Day Use', 51.78, -106.42, est(15, 35, 'several picnicking areas, count unpublished')],
  ["Rowan's Ravine Day Use", 51.0, -105.15, est(10, 25, 'lakefront day use, count unpublished')],
  ['Echo Valley Beach Day Use', 50.76, -103.94, est(15, 30, 'Qu\'Appelle lake beach, count unpublished')],
  ['Buffalo Pound Day Use', 50.62, -105.48, est(10, 25, 'provincial park day use, count unpublished')],
  ['Danielson Day Use', 51.05, -106.75, est(8, 20, 'Lake Diefenbaker shore, count unpublished')],
  ['Moose Mountain Kenosee Day Use', 49.83, -102.3, est(15, 35, 'main beach day use, count unpublished')],
  ['Duck Mountain Madge Lake Day Use', 51.65, -101.65, est(10, 25, 'Madge Lake beach, count unpublished')],
  ['Cypress Hills Centre Block Day Use', 49.65, -109.3, est(10, 25, 'upland park day use, count unpublished')],
  ['Waskesiu Day Use, Prince Albert NP', 53.92, -106.07, est(15, 35, 'townsite beach, count unpublished')],
  ['Grasslands West Block Day Use', 49.17, -107.63, est(5, 15, 'small national park day use, count unpublished')],
  ['Lac La Ronge Wadin Bay Day Use', 55.35, -105.0, est(8, 20, 'shield lake day use, count unpublished')],
  ['Meadow Lake Day Use', 54.45, -108.75, est(8, 20, 'boreal lake day use, count unpublished')],
  ['Wascana Centre Picnic Areas, Regina', 50.44, -104.6, est(20, 50, 'large urban park, count unpublished')],
  ['Meewasin Riverbank, Saskatoon', 52.13, -106.66, est(15, 40, 'riverbank trail picnic spots, count unpublished')],
  ['Little Manitou Day Use, Watrous', 51.72, -105.52, est(8, 20, 'mineral lake beach, count unpublished')],
  ['Outlook Regional Park Day Use', 51.5, -107.05, est(8, 20, 'riverfront regional park, count unpublished')],
  ['Nipawin Regional Park Day Use', 53.36, -104.03, est(8, 20, 'Saskatchewan River park, count unpublished')],
];

// Streets: [city,name,type,orientation,from,to,offset,span,extra?]
// Real names; address ranges modelled, numbers rise along street.
const streets = [
  // Saskatoon
  ['Saskatoon', 'Idylwyld', 'drive', 'NS', 100, 4200, -3, 22],
  ['Saskatoon', 'Circle', 'drive', 'curve', 100, 3800, 5, 24, { label: 'Circle Dr' }],
  ['Saskatoon', '8th', 'street', 'EW', 100, 3600, 3, 22],
  ['Saskatoon', 'College', 'drive', 'EW', 100, 2400, -2, 20],
  ['Saskatoon', 'Broadway', 'avenue', 'diag', 100, 2200, 2, 18],
  ['Saskatoon', 'Spadina', 'crescent', 'curve', 100, 1800, -4, 18],
  ['Saskatoon', '22nd', 'street', 'EW', 100, 3400, -3, 22],
  ['Saskatoon', 'Attridge', 'drive', 'diag', 100, 2000, 4, 18],
  ['Saskatoon', 'University', 'drive', 'curve', 100, 1600, -1, 16],
  ['Saskatoon', 'Wanuskewin', 'road', 'NS', 100, 2600, -5, 20],
  // Regina
  ['Regina', 'Albert', 'street', 'NS', 100, 4800, 0, 24],
  ['Regina', 'Victoria', 'avenue', 'EW', 100, 4600, -2, 24],
  ['Regina', 'Ring', 'road', 'curve', 100, 3200, 5, 24],
  ['Regina', 'Lewvan', 'drive', 'NS', 100, 3400, -4, 22],
  ['Regina', 'Dewdney', 'avenue', 'EW', 100, 4200, 1, 22],
  ['Regina', 'Wascana', 'drive', 'curve', 100, 1800, 3, 18, { label: 'Wascana Pkwy' }],
  ['Regina', 'Broad', 'street', 'NS', 100, 3200, 1, 20],
  ['Regina', 'Arcola', 'avenue', 'diag', 100, 3600, 4, 20],
  ['Regina', 'College', 'avenue', 'EW', 100, 2800, -1, 20],
  ['Regina', 'Pasqua', 'street', 'NS', 100, 3800, -3, 22],
  // Moose Jaw
  ['Moose Jaw', 'Main', 'street', 'NS', 100, 2400, 0, 18],
  ['Moose Jaw', 'High', 'street', 'EW', 100, 2200, -1, 18],
  ['Moose Jaw', 'Caribou', 'street', 'EW', 100, 2600, 2, 18],
  ['Moose Jaw', 'Thatcher', 'drive', 'diag', 100, 2400, 3, 18],
  ['Moose Jaw', 'Athabasca', 'street', 'EW', 100, 2000, -2, 16],
  ['Moose Jaw', 'Saskatchewan', 'drive', 'curve', 100, 1600, 4, 16],
  ['Moose Jaw', 'Fairford', 'street', 'EW', 100, 1800, 1, 16],
  ['Moose Jaw', 'Manitoba', 'street', 'EW', 100, 1800, -3, 16],
  // Prince Albert
  ['Prince Albert', '2nd', 'avenue', 'NS', 100, 2600, 0, 18, { label: '2nd Ave W' }],
  ['Prince Albert', 'Central', 'avenue', 'NS', 100, 2400, 1, 18],
  ['Prince Albert', 'River', 'street', 'EW', 100, 2200, -2, 18],
  ['Prince Albert', '15th', 'street', 'EW', 100, 2400, 2, 18],
  ['Prince Albert', 'Marquis', 'road', 'diag', 100, 2000, 3, 16],
  ['Prince Albert', 'Pine', 'crescent', 'curve', 100, 1200, -3, 14],
  ['Prince Albert', '6th', 'avenue', 'NS', 100, 2200, -1, 16],
  ['Prince Albert', '28th', 'street', 'EW', 100, 2600, 4, 18],
  // Swift Current
  ['Swift Current', 'Central', 'avenue', 'NS', 100, 2200, 0, 18],
  ['Swift Current', 'Chaplin', 'street', 'EW', 100, 2400, -1, 18],
  ['Swift Current', 'Battleford', 'road', 'diag', 100, 2000, 2, 16, { label: 'Battleford Trail' }],
  ['Swift Current', 'Lac Pelletier', 'road', 'NS', 100, 1800, -3, 16, { label: 'Lac Pelletier Trail' }],
  ['Swift Current', 'South Railway', 'street', 'EW', 100, 2000, 1, 16],
  ['Swift Current', 'Memorial', 'drive', 'curve', 100, 1600, 3, 16],
  ['Swift Current', '11th', 'avenue', 'NS', 100, 2000, -2, 16],
  ['Swift Current', 'Walker', 'street', 'EW', 100, 1800, 4, 16],
  // Yorkton
  ['Yorkton', 'Broadway', 'street', 'EW', 100, 2800, 0, 20],
  ['Yorkton', 'Livingstone', 'street', 'NS', 100, 2200, 1, 18],
  ['Yorkton', 'Gladstone', 'avenue', 'NS', 100, 2000, -2, 16],
  ['Yorkton', 'Dracup', 'avenue', 'NS', 100, 2000, 2, 16],
  ['Yorkton', 'Hamilton', 'road', 'diag', 100, 1800, 3, 16],
  ['Yorkton', 'Mayhew', 'avenue', 'EW', 100, 1800, -3, 16],
  ['Yorkton', 'Crescent', 'crescent', 'curve', 100, 1200, 4, 14, { label: 'Crescent Ave' }],
  ['Yorkton', 'Darlington', 'street', 'EW', 100, 2000, -1, 16],
  // North Battleford
  ['North Battleford', '100th', 'street', 'NS', 100, 2400, 0, 18],
  ['North Battleford', 'Railway', 'avenue', 'EW', 100, 2200, -1, 18],
  ['North Battleford', 'Territorial', 'drive', 'diag', 100, 2400, 2, 18],
  ['North Battleford', 'Douglas', 'avenue', 'NS', 100, 2000, -2, 16],
  ['North Battleford', 'Bower', 'drive', 'curve', 100, 1600, 3, 16],
  ['North Battleford', '101st', 'street', 'NS', 100, 2200, 1, 16],
  ['North Battleford', '11th', 'avenue', 'EW', 100, 2000, -3, 16],
  ['North Battleford', '104th', 'street', 'NS', 100, 2200, -1, 16],
  // Estevan
  ['Estevan', '4th', 'street', 'EW', 100, 2200, 0, 18],
  ['Estevan', 'King', 'street', 'NS', 100, 2000, 1, 16],
  ['Estevan', 'Kensington', 'avenue', 'diag', 100, 2000, 2, 16],
  ['Estevan', 'Souris', 'avenue', 'NS', 100, 1800, -2, 16],
  ['Estevan', 'Wellock', 'road', 'EW', 100, 1800, 3, 16],
  ['Estevan', 'Missouri', 'crescent', 'curve', 100, 1200, -3, 14],
  ['Estevan', '13th', 'avenue', 'NS', 100, 2000, -1, 16],
  ['Estevan', 'Devonian', 'street', 'EW', 100, 1600, 4, 14],
  // Boulevards (sixth type) in the two big cities
  ['Saskatoon', 'Clarence', 'avenue', 'NS', 100, 3200, 3, 20],
  ['Regina', 'McDonald', 'street', 'NS', 100, 3000, 2, 20],
  ['Saskatoon', 'Brighton', 'boulevard', 'diag', 100, 2000, 4, 18],
  ['Regina', 'Rochdale', 'boulevard', 'EW', 100, 6800, 3, 20],
];

const compass = [
  ['N', 'Uranium City', 'Uranium City'],
  ['NNE', 'Wollaston Lake', 'Wollaston Lake'],
  ['NE', 'Reindeer Lake', 'Reindeer Lake'],
  ['ENE', 'Creighton / Flin Flon', 'Creighton'],
  ['E', 'Yorkton', 'Yorkton'],
  ['ESE', 'Moose Mountain', 'Moose Mountain'],
  ['SE', 'Estevan', 'Estevan'],
  ['SSE', 'Big Muddy Badlands', 'Big Muddy Badlands'],
  ['S', 'Grasslands National Park', 'Grasslands National Park'],
  ['SSW', 'Wood Mountain', 'Wood Mountain'],
  ['SW', 'Cypress Hills High Point', 'Cypress Hills High Point (SK)'],
  ['WSW', 'Maple Creek', 'Maple Creek'],
  ['W', 'Kindersley', 'Kindersley'],
  ['WNW', 'Lloydminster', 'Lloydminster'],
  ['NW', 'La Loche', 'La Loche'],
  ['NNW', 'Lake Athabasca', 'Lake Athabasca'],
];
const portals = [
  { label: 'Elevator — Omega Tower', short: 'Elevator', route: '/skyscraper', kind: 'elevator' },
  { label: 'British Columbia', short: 'BC', route: '/british-columbia', kind: 'province' },
  { label: 'Alberta', short: 'Alberta', route: '/alberta', kind: 'province' },
  { label: 'Manitoba', short: 'Manitoba', route: '/manitoba', kind: 'province' },
  { label: 'Renewal', short: 'Renewal', route: '/renewal', kind: 'renewal' },
];

// South plains ~600–800 m (west higher), Cypress Hills high,
// north shield ~350–550 m, Athabasca shore low at 213 m.
function baseElevation(lat, lon) {
  const south = 620 + Math.max(0, (-lon - 101.5)) * 28; // rises west
  const north = 430 - Math.max(0, lat - 56) * 45;
  const t = Math.max(0, Math.min(1, (lat - 51.5) / 3.5));
  let elev = south * (1 - t) + north * t;
  if (lat > 58.5 && lon < -107) elev = Math.min(elev, 280);
  return Math.max(230, elev);
}
const ridges = [
  [[[49.55, -110.0], [49.62, -109.4], [49.75, -108.8]], 1392, 0.55],
  [[[49.3, -107.2], [49.38, -106.4]], 1013, 0.45],
  [[[49.75, -102.6], [49.9, -102.0]], 830, 0.4],
  [[[53.5, -102.8], [53.8, -102.1]], 750, 0.5],
  [[[51.5, -101.9], [51.8, -101.5]], 800, 0.4],
  [[[53.8, -106.3], [54.05, -105.9]], 680, 0.45],
];

export const SASKATCHEWAN = makeProvince({
  name: 'Saskatchewan', slug: 'saskatchewan', accent: '#84cc16',
  seed: 20261224, spawn: 'Saskatoon', lat0: 54.5, lon0: -106,
  bounds: { latMin: 48.9, latMax: 60.1, lonMin: -110.1, lonMax: -101.3 },
  intro: 'Saskatchewan exact mirror — Saskatoon spawn, Regina the capital, grassland south to shield and taiga north, true relative positions compressed walkable.',
  notes: [
    'Honest scaled mirror, not a survey; bends simplified through real anchors.',
    'Highest point 1,392 m Cypress Hills (1,468 m is in Alberta); lowest Lake Athabasca 213 m.',
    'No seaport, no mountains: inland intermodal/potash terminals and hill uplands labelled as such.',
    'Regina has no passenger train; VIA serves Saskatoon and the Hudson Bay line.',
    'Outlook SkyTrail Bridge is closed since 2013; coal stations labelled coal.',
    'Picnic counts: one researched exact, the rest honest estimate ranges.',
  ],
  places, mountains, ranges, regions, forestZones, forestAt,
  lakes, rivers, roads, railways, ferries, bridges, dams,
  powerLines, substations, ports, parks, farms, landmarks,
  tunnels, waterSystems, caves, ferryTerminals, trainStations,
  picnicSites, streets, compass, portals,
  landPolygons: [[
    [49.0, -110.0], [49.0, -101.37], [52.0, -101.55],
    [55.0, -101.8], [60.0, -102.05], [60.0, -110.0],
  ]],
  baseElevation, ridges, reliefM: 14,
});
