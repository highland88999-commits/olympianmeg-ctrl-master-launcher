// lib/renewal/city-without.js — Moscow and London, England if the
// Renewal Plan never happens (Merlin, Dec 22 2026): "Do one for
// Moscow and one for London England. Exact mirrors." Each city is
// mirrored in relative geography — river bend, ring/radial streets,
// parks and landmarks in their true places relative to each other —
// with every object/problem labelled. Labelled what-if simulation,
// not a forecast, not measured data. North is -z, east is +x.

export const CITY_YEAR_MIN = 0;
export const CITY_YEAR_MAX = 10000;
export const CITY_YEAR_STEP = 100;

export function clampCityYear(year) {
  const stepped = Math.round((Number(year) || 0) / CITY_YEAR_STEP) * CITY_YEAR_STEP;
  return Math.max(CITY_YEAR_MIN, Math.min(CITY_YEAR_MAX, stepped));
}

// Same worsening law as New York: TODAY is managed but garbage is
// already everywhere and the centre is already bad; wind-blown
// garbage and ground litter grow in ratio to the landfills.
export function cityTimeline(city, year) {
  const y = clampCityYear(year);
  const t = y / CITY_YEAR_MAX;
  const ease = Math.pow(t, 0.62);
  const era = y === 0 ? `TODAY — managed, but garbage everywhere; ${city.centreName} already bad`
    : y < 500 ? 'A century on — streets already lost'
    : y < 1000 ? 'The waste plants outgrow the districts'
    : y < 2500 ? 'A millennium of piling up'
    : y < 5000 ? 'Landmarks rusting into the garbage'
    : y < 10000 ? `${city.name} is a waste monument`
    : `Ten thousand years — garbage is the geology of ${city.name}`;
  const landfill = 0.16 + ease * 0.84;
  return {
    year: y, t, era, simulated: true,
    landfill,
    garbage: 0.22 + ease * 2.53,
    downtown: 0.65 + ease * 0.35,
    plants: 0.72 + ease * 1.78,
    windGarbage: Math.round(150 + landfill * 750),
    windSpeed: 0.7 + landfill * 1.5,
    groundLitter: Math.round(280 + landfill * 620),
    smog: 0.12 + ease * 0.88,
    sunDim: 1 - ease * 0.72,
    flood: ease * 3.2,
    crumble: ease,
    traffic: Math.max(0, 1 - t * 1.6),
    gulls: y < 2000,
  };
}

export const CITY_STAGES = ['Plants growing', 'Streets overrun', 'Air unfiltered', 'River choking', 'City stalling'];
export function cityState(tSeconds) {
  const cycle = 30;
  const phase = (((tSeconds % cycle) + cycle) % cycle) / cycle;
  const stage = Math.min(CITY_STAGES.length - 1, Math.floor(phase * CITY_STAGES.length));
  return { stage, stageLabel: CITY_STAGES[stage], units: Math.floor(phase * 100), simulated: true };
}

const zone = (index, name, short, accent, x, z, failure) => ({ index, name, short, accent, x, z, failure });

export const MOSCOW_WITHOUT = {
  slug: 'moscow',
  name: 'Moscow',
  title: 'MOSCOW WITHOUT RENEWAL',
  route: '/renewal/moscow-without-renewal',
  accent: '#e11d48',
  centreName: 'the centre',
  spawn: { x: 18, z: 118 },
  intro: 'This is Moscow if the Renewal Plan never happens. The waste plants got too big, and the streets are overrun by garbage and pollution. The city is mirrored — the Moskva River bend, the Kremlin and Red Square at the centre, St Basil’s, the Garden Ring, Tverskaya running north-west, Moscow City to the west, Ostankino to the north-east — with every problem labelled.',
  riverName: 'MOSKVA RIVER — LEACHATE',
  // Moskva River bend: in from the south-west, east past the Kremlin
  // (north bank), then south-east away.
  river: [[-205, 105], [-145, 78], [-88, 88], [-38, 62], [8, 48], [58, 62], [112, 48], [160, 66], [205, 92]],
  streets: [
    { name: 'TVERSKAYA', from: [-6, -8], to: [-58, -138] },
    { name: 'ARBAT', from: [-28, 18], to: [-128, 48] },
    { name: 'MYASNITSKAYA', from: [22, -18], to: [92, -92] },
    { name: 'NIKOLSKAYA', from: [18, 2], to: [78, -34] },
    { name: 'VARVARKA', from: [34, 24], to: [104, 8] },
    { name: 'MOKHOVAYA', from: [-52, 34], to: [6, -14] },
    { name: 'GARDEN RING — SADOVOYE', from: [-118, -58], to: [-62, -118] },
    { name: 'GARDEN RING — SADOVOYE', from: [-62, -118], to: [42, -126] },
    { name: 'GARDEN RING — SADOVOYE', from: [42, -126], to: [122, -72] },
    { name: 'GARDEN RING — SADOVOYE', from: [122, -72], to: [128, 28] },
    { name: 'GARDEN RING — SADOVOYE', from: [128, 28], to: [66, 92] },
    { name: 'GARDEN RING — SADOVOYE', from: [66, 92], to: [-58, 112] },
    { name: 'GARDEN RING — SADOVOYE', from: [-58, 112], to: [-124, 42] },
    { name: 'GARDEN RING — SADOVOYE', from: [-124, 42], to: [-118, -58] },
    { name: 'BOULEVARD RING', from: [-72, -28], to: [-28, -78] },
    { name: 'BOULEVARD RING', from: [-28, -78], to: [58, -82] },
    { name: 'BOULEVARD RING', from: [58, -82], to: [88, -18] },
    { name: 'KUTUZOVSKY PROSPEKT', from: [-62, 58], to: [-168, 18] },
    { name: 'LENINGRADSKY PROSPEKT', from: [-58, -138], to: [-92, -198] },
    { name: 'MIRA PROSPEKT', from: [42, -92], to: [62, -198] },
  ],
  parks: [
    { name: 'ZARYADYE PARK LANDFILL', x: 62, z: 40, w: 46, d: 34, sign: 'THE FLOATING PARK IS BURIED' },
    { name: 'GORKY PARK LANDFILL', x: -38, z: 128, w: 58, d: 42, sign: 'THE GREEN IS BURIED' },
  ],
  landmarks: [
    { type: 'kremlin', name: 'THE KREMLIN — WALLS BREACHED BY GARBAGE', x: -24, z: 8, scale: 1, colour: '#7f1d1d', accent: '#fbbf24' },
    { type: 'onion', name: 'ST BASIL’S — DOMES IN SMOG', x: 30, z: 34, scale: 1, colour: '#991b1b', accent: '#38bdf8' },
    { type: 'palace', name: 'GUM — ARCADES CHOKED', x: 42, z: 2, scale: 0.9, colour: '#57534e', accent: '#f59e0b' },
    { type: 'theatre', name: 'BOLSHOI THEATRE — DARK', x: 2, z: -50, scale: 1, colour: '#78716c', accent: '#e7e5e4' },
    { type: 'skyscrapers', name: 'MOSCOW CITY — TOWERS DARK', x: -150, z: -42, scale: 1, colour: '#334155', accent: '#7dd3fc' },
    { type: 'needle', name: 'OSTANKINO TOWER — SIGNAL DEAD', x: 112, z: -152, scale: 1, colour: '#57534e', accent: '#fca5a5' },
    { type: 'stadium', name: 'LUZHNIKI — BOWL OF WASTE', x: -112, z: 112, scale: 1, colour: '#44403c', accent: '#a3e635' },
    { type: 'arch', name: 'VDNH ARCH — RUSTING', x: 62, z: -162, scale: 1, colour: '#78716c', accent: '#fbbf24' },
    { type: 'cathedral', name: 'CATHEDRAL OF CHRIST THE SAVIOUR — SOOT', x: -62, z: 44, scale: 1, colour: '#d6d3d1', accent: '#fbbf24' },
    { type: 'sister', name: 'KOTELNICHESKAYA TOWER — RUSTING', x: 102, z: 58, scale: 1, colour: '#57534e', accent: '#f59e0b' },
    { type: 'screens', name: 'RED SQUARE — SCREENS DEAD', x: 18, z: 12, scale: 1, colour: '#1c1917', accent: '#e11d48' },
  ],
  zones: [
    zone(1, 'WASTE PLANTS TOO BIG', 'Plants', '#dc2626', 150, -108, 'Waste plants keep growing north-east of the Garden Ring because nothing extracts, sorts or smelts the stream away. The plants become the skyline.'),
    zone(2, 'GARBAGE STREETS', 'Streets', '#65a30d', -72, -42, 'Collection falls behind on Tverskaya, Arbat and every radial. Bags, bins and loose waste overrun sidewalks, then lanes, then whole prospekts.'),
    zone(3, 'SMOG OVER MOSCOW', 'Smog', '#d97706', 74, -44, 'No purifier towers and combustion forever: exhaust and plant smoke sit over the Boulevard Ring at street level.'),
    zone(4, 'FLOODED METRO', 'Metro', '#0891b2', -46, 54, 'Water, leachate and debris take the Metro tunnels. The grand stations become sumps.'),
    zone(5, 'ZARYADYE PARK LANDFILL', 'Park', '#4d7c0f', 62, 40, 'Zaryadye becomes the nearest place left to put it: waste terraces where the floating park was, Gorky Park buried the same way.'),
    zone(6, 'RED SQUARE DEAD', 'Red Sq', '#b45309', 18, 12, 'Screens dark over Red Square, the Kremlin walls breached by garbage walls, St Basil’s domes lost in smog.'),
    zone(7, 'MOSKVA RIVER GARBAGE PATCH', 'River', '#0e7490', -118, 96, 'The Moskva fills with what the streets shed. No Atlantis, no extraction — the patch just grows around the bend.'),
    zone(8, 'COMBUSTION RING', 'Traffic', '#c2410c', 108, 104, 'No Aura Genesis: idling combustion traffic trapped on the Garden Ring between garbage walls, then no traffic at all.'),
  ],
  transitName: 'METRO',
  transitSpots: [[-46, 54], [36, -64], [-88, -18]],
  squareName: 'RED SQUARE',
  trafficStreets: [0, 1, 17, 18, 19],
  debrisCentre: { x: -90, z: 92 },
};

export const LONDON_WITHOUT = {
  slug: 'london',
  name: 'London',
  title: 'LONDON WITHOUT RENEWAL',
  route: '/renewal/london-without-renewal',
  accent: '#38bdf8',
  centreName: 'the centre',
  spawn: { x: -18, z: 122 },
  intro: 'This is London, England if the Renewal Plan never happens. The waste plants got too big, and the streets are overrun by garbage and pollution. The city is mirrored — the Thames bending through the middle, Westminster and Big Ben on the north bank with the London Eye opposite, Buckingham Palace and Hyde Park to the west, Trafalgar Square and Piccadilly, St Paul’s, the Shard on the south bank, the Gherkin in the City and Tower Bridge to the east — with every problem labelled.',
  riverName: 'RIVER THAMES — LEACHATE',
  // Thames: in from the west, north past Westminster, east through
  // the City, under Tower Bridge and away.
  river: [[-205, 42], [-148, 64], [-96, 44], [-48, 34], [2, 58], [52, 40], [104, 54], [152, 38], [205, 58]],
  streets: [
    { name: 'OXFORD STREET', from: [-142, -52], to: [-18, -58] },
    { name: 'REGENT STREET', from: [-82, -88], to: [-62, -8] },
    { name: 'PICCADILLY', from: [-118, -18], to: [-58, -12] },
    { name: 'THE STRAND', from: [-52, -6], to: [28, 2] },
    { name: 'FLEET STREET', from: [28, 2], to: [78, -8] },
    { name: 'WHITEHALL', from: [-58, -12], to: [-66, 30] },
    { name: 'EMBANKMENT', from: [-92, 30], to: [58, 24] },
    { name: 'BISHOPSGATE', from: [82, -86], to: [92, -12] },
    { name: 'BOROUGH HIGH STREET', from: [48, 66], to: [58, 138] },
    { name: 'WESTMINSTER BRIDGE ROAD', from: [-58, 52], to: [-34, 128] },
    { name: 'KENSINGTON ROAD', from: [-198, -6], to: [-112, -16] },
    { name: 'EUSTON ROAD', from: [-92, -104], to: [42, -108] },
    { name: 'COMMERCIAL ROAD', from: [104, -18], to: [198, -34] },
    { name: 'SOUTHWARK STREET', from: [-12, 82], to: [92, 76] },
  ],
  parks: [
    { name: 'HYDE PARK LANDFILL', x: -142, z: -58, w: 62, d: 58, sign: 'THE GREEN IS BURIED' },
    { name: 'REGENT’S PARK LANDFILL', x: -42, z: -128, w: 56, d: 40, sign: 'THE GREEN IS BURIED' },
  ],
  landmarks: [
    { type: 'palace', name: 'BUCKINGHAM PALACE — GATES CHOKED', x: -108, z: -22, scale: 1, colour: '#a8a29e', accent: '#fbbf24' },
    { type: 'screens', name: 'TRAFALGAR SQUARE — SCREENS DEAD', x: -56, z: -14, scale: 1, colour: '#1c1917', accent: '#38bdf8' },
    { type: 'clocktower', name: 'BIG BEN + PARLIAMENT — CLOCK STOPPED', x: -72, z: 24, scale: 1, colour: '#78716c', accent: '#fbbf24' },
    { type: 'eye', name: 'LONDON EYE — WHEEL STILL', x: -38, z: 76, scale: 1, colour: '#64748b', accent: '#7dd3fc' },
    { type: 'dome', name: 'ST PAUL’S CATHEDRAL — SOOT', x: 36, z: -8, scale: 1, colour: '#d6d3d1', accent: '#e7e5e4' },
    { type: 'shard', name: 'THE SHARD — DARK', x: 74, z: 70, scale: 1, colour: '#475569', accent: '#bae6fd' },
    { type: 'gherkin', name: 'THE GHERKIN — RUSTING', x: 92, z: -28, scale: 1, colour: '#365314', accent: '#a3e635' },
    { type: 'fortress', name: 'TOWER OF LONDON — MOAT OF WASTE', x: 128, z: 2, scale: 1, colour: '#78716c', accent: '#e7e5e4' },
    { type: 'towerbridge', name: 'TOWER BRIDGE — CHOKED', x: 148, z: 46, scale: 1, colour: '#64748b', accent: '#38bdf8' },
    { type: 'museum', name: 'BRITISH MUSEUM — COLUMNS IN SMOG', x: -34, z: -76, scale: 0.9, colour: '#a8a29e', accent: '#e7e5e4' },
    { type: 'station', name: 'KING’S CROSS — TRAINS DEAD', x: 8, z: -112, scale: 1, colour: '#7f1d1d', accent: '#fca5a5' },
    { type: 'skyscrapers', name: 'CANARY WHARF — TOWERS DARK', x: 178, z: -72, scale: 0.9, colour: '#334155', accent: '#7dd3fc' },
  ],
  zones: [
    zone(1, 'WASTE PLANTS TOO BIG', 'Plants', '#dc2626', 158, -112, 'Waste plants keep growing east past Canary Wharf because nothing extracts, sorts or smelts the stream away. The plants become the skyline.'),
    zone(2, 'GARBAGE STREETS', 'Streets', '#65a30d', -74, -44, 'Collection falls behind on Oxford Street, Piccadilly and the Strand. Bags, bins and loose waste overrun pavements, then lanes, then whole streets.'),
    zone(3, 'SMOG OVER LONDON', 'Smog', '#d97706', 72, -46, 'No purifier towers and combustion forever: a new pea-souper sits over the City at street level and never lifts.'),
    zone(4, 'FLOODED TUBE', 'Tube', '#0891b2', -48, 16, 'Water, leachate and debris take the Tube tunnels. The roundels mark sumps now.'),
    zone(5, 'HYDE PARK LANDFILL', 'Park', '#4d7c0f', -142, -58, 'Hyde Park becomes the nearest place left to put it: waste terraces where the green was, Regent’s Park buried the same way.'),
    zone(6, 'TRAFALGAR SQUARE DEAD', 'Trafalgar', '#b45309', -56, -14, 'Screens dark over Trafalgar Square, Piccadilly choked still, the crossroads of London buried in garbage walls.'),
    zone(7, 'THAMES GARBAGE PATCH', 'Thames', '#0e7490', 116, 88, 'The Thames fills with what the streets shed. No Atlantis, no extraction — the patch just grows under Tower Bridge.'),
    zone(8, 'COMBUSTION EMBANKMENT', 'Traffic', '#c2410c', 78, 104, 'No Aura Genesis: idling combustion traffic trapped along the Embankment between garbage walls, then no traffic at all.'),
  ],
  transitName: 'TUBE',
  transitSpots: [[-48, 16], [24, -38], [96, 18]],
  squareName: 'TRAFALGAR SQUARE',
  trafficStreets: [0, 2, 3, 6, 11, 12],
  debrisCentre: { x: 110, z: 62 },
};

export const CITY_WITHOUT = { moscow: MOSCOW_WITHOUT, london: LONDON_WITHOUT };
export const cityWithoutBySlug = (slug) => CITY_WITHOUT[slug] || null;

export function cityPortals(city) {
  const sisters = [
    { label: 'New York Without Renewal', route: '/renewal/new-york-without-renewal', kind: 'city', short: 'NYC?' },
    { label: 'Moscow Without Renewal', route: MOSCOW_WITHOUT.route, kind: 'city', short: 'MSK?' },
    { label: 'London Without Renewal', route: LONDON_WITHOUT.route, kind: 'city', short: 'LDN?' },
  ].filter((p) => p.route !== city.route);
  return [
    { label: 'Without Renewal — the world', route: '/renewal/without-renewal', kind: 'without', short: 'IF NOT' },
    ...sisters,
    { label: 'Renewal — all eight parts', route: '/renewal', kind: 'combined', short: 'ALL 8' },
    { label: 'The Renewal Plan', route: '/renewal-plan', kind: 'plan', short: 'PLAN' },
    { label: 'Elevator · Floor 17', route: '/skyscraper', kind: 'elevator', short: 'LIFT' },
  ];
}
