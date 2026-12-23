// lib/renewal/without-renewal.js — the world if the Renewal Plan
// does not happen (Merlin, Dec 22 2026): "create a world that will
// be if we don't deal with the problems that this world renewal
// plan corrects and if it doesn't happen."
//
// One walkable 3D world, eight failure zones — one for each Renewal
// part that never gets built. No purifiers, so the air stays dirty.
// No extraction, so waste keeps piling on land and water. No
// Mordor, so nothing is smelted into Karbonite. No Atlantis: the
// centre of the world is the garbage patch where the island would
// have stood. No Beyond the Gods.
//
// Honest simulation: this is a labelled what-if model, not a
// forecast and not measured data. Counters cycle for show and say
// so. The point is contrast — walk this world, then portal into
// /renewal and walk the chain that corrects it.

export const WITHOUT_RENEWAL_ROUTE = '/renewal/without-renewal';
export const WITHOUT_RENEWAL_TITLE = 'WITHOUT RENEWAL — THE WORLD IF IT NEVER HAPPENS';

export const WITHOUT_ZONES = [
  {
    index: 1, part: 'Outdoor Air Purifiers', name: 'SMOG CITY', short: 'Smog',
    accent: '#d97706',
    failure: 'No purifier towers are ever built, so city air is never filtered where people live.',
    scene: 'Tower blocks under a brown sky, stacks venting raw, haze sitting at street level.',
  },
  {
    index: 2, part: 'Purifier Installation Tracking', name: 'NO REGISTRY', short: 'No Registry',
    accent: '#a16207',
    failure: 'Nothing is installed, so nothing is tracked: no registry, no service cycle, no alerts.',
    scene: 'A dark operations board with every node dead and no crews to dispatch.',
  },
  {
    index: 3, part: 'Aetheris Business Model', name: 'FACTORY NEVER BUILT', short: 'No Factory',
    accent: '#b45309',
    failure: 'The business that pays for the chain never starts, so no factory, no shipping routes, no funding.',
    scene: 'An empty lot and a shuttered shed where the factory hall would have stood.',
  },
  {
    index: 4, part: 'Aura Genesis', name: 'COMBUSTION HIGHWAY', short: 'Combustion',
    accent: '#c2410c',
    failure: 'No air-car: transport stays combustion, exhaust at street level, forever.',
    scene: 'A ring road of idling cars trailing exhaust, no solar skin, no wind tunnels.',
  },
  {
    index: 5, part: 'Land/Water Waste Extraction', name: 'LANDFILL MOUNTAINS', short: 'Landfill',
    accent: '#65a30d',
    failure: 'Waste is never pulled out of land or water. It is buried, dumped and left to grow.',
    scene: 'Waste terraces climbing like hills, leachate pond at the base, gulls circling.',
  },
  {
    index: 6, part: 'Mordor', name: 'RAW BURNING', short: 'Raw Burning',
    accent: '#dc2626',
    failure: 'No Mordor: waste is burned raw or left to rot. No Karbonite, no filtration canopy, exhaust never captured.',
    scene: 'Open burn pits with black smoke going straight up, unsorted, unfiltered.',
  },
  {
    index: 7, part: 'Atlantis', name: 'GARBAGE PATCH — NO ATLANTIS', short: 'No Atlantis',
    accent: '#0891b2',
    failure: 'Atlantis is never built. The centre of the world is the garbage patch it would have cleaned and stood on.',
    scene: 'Plastic-choked water, a broken dock to nowhere, and empty sea where the island would be.',
  },
  {
    index: 8, part: 'Beyond the Gods', name: 'RUSTED LAUNCH PAD', short: 'No Beyond',
    accent: '#78716c',
    failure: 'No Atlantis means no launch point, so Beyond the Gods never starts and resources stay finite.',
    scene: 'A rusted gantry and a pad that never launched anything.',
  },
];

export const zoneByIndex = (index) => WITHOUT_ZONES.find((z) => z.index === index) || null;

// Zone placement: the garbage patch (7, no Atlantis) at the centre,
// the other seven failures around it in chain order — the mirror of
// the combined Renewal world, where Atlantis sits at the centre.
export function withoutZonePosition(index) {
  if (index === 7) return { x: 0, z: 0 };
  const ring = [1, 2, 3, 4, 5, 6, 8];
  const slot = ring.indexOf(index);
  const angle = (slot / ring.length) * Math.PI * 2 - Math.PI / 2;
  return { x: Math.cos(angle) * 150, z: Math.sin(angle) * 150 };
}

// Portals out of the what-if: into the chain that corrects it, the
// Atlantis that exists in the Renewal system, the Renewal Plan
// page, and the Omega Tower elevator (Floor 17).
export const withoutPortals = () => [
  { label: 'New York Without Renewal', route: '/renewal/new-york-without-renewal', kind: 'city', short: 'NYC?' },
  { label: 'Moscow Without Renewal', route: '/renewal/moscow-without-renewal', kind: 'city', short: 'MSK?' },
  { label: 'London Without Renewal', route: '/renewal/london-without-renewal', kind: 'city', short: 'LDN?' },
  { label: 'Renewal — all eight parts', route: '/renewal', kind: 'combined', short: 'ALL 8' },
  { label: '7 · Atlantis (built there)', route: '/renewal/atlantis', kind: 'atlantis', short: '7' },
  { label: 'Full Atlantis island', route: '/atlantis', kind: 'atlantis', short: 'ATL' },
  { label: 'The Renewal Plan', route: '/renewal-plan', kind: 'plan', short: 'PLAN' },
  { label: 'Elevator · Floor 17', route: '/skyscraper', kind: 'elevator', short: 'LIFT' },
];

// Labelled simulation HUD state: the failure cycle just keeps
// worsening. Simulation only — never a forecast, never measured.
export const WITHOUT_STAGES = [
  'Air unfiltered', 'Waste piling', 'Exhaust raw', 'Patch growing', 'Nothing built',
];
export function withoutState(tSeconds) {
  const cycle = 30;
  const phase = (((tSeconds % cycle) + cycle) % cycle) / cycle;
  const stage = Math.min(WITHOUT_STAGES.length - 1, Math.floor(phase * WITHOUT_STAGES.length));
  return {
    stage, stageLabel: WITHOUT_STAGES[stage],
    units: Math.floor(phase * 100), simulated: true,
  };
}

// Timeline (Merlin, Dec 22 2026): scrub 100 to 10,000 years in
// 100-year increments and the world changes at every step. Every
// driver is a labelled simulation curve, not a forecast: smog
// thickens, waste mountains grow, the patch spreads, the sea
// rises, buildings crumble, fires spread, the sun dims behind haze.
export const WITHOUT_YEAR_MIN = 100;
export const WITHOUT_YEAR_MAX = 10000;
export const WITHOUT_YEAR_STEP = 100;

export function clampWithoutYear(year) {
  const stepped = Math.round((Number(year) || WITHOUT_YEAR_MIN) / WITHOUT_YEAR_STEP) * WITHOUT_YEAR_STEP;
  return Math.max(WITHOUT_YEAR_MIN, Math.min(WITHOUT_YEAR_MAX, stepped));
}

export function withoutTimeline(year) {
  const y = clampWithoutYear(year);
  const t = (y - WITHOUT_YEAR_MIN) / (WITHOUT_YEAR_MAX - WITHOUT_YEAR_MIN); // 0..1
  const ease = Math.pow(t, 0.62); // damage front-loads, then grinds on
  const era = y < 500 ? 'A century on — already worse'
    : y < 1000 ? 'Centuries of piling up'
    : y < 2500 ? 'A millennium without renewal'
    : y < 5000 ? 'Deep time, same problems'
    : y < 10000 ? 'Civilisation rusting into the waste'
    : 'Ten thousand years — the patch is the monument';
  return {
    year: y, t, era, simulated: true,
    smog: 0.25 + ease * 0.75,        // fog density + sky darkening
    sunDim: 1 - ease * 0.72,         // sun behind haze
    waste: 1 + ease * 1.9,           // landfill mound growth factor
    patch: 1 + ease * 0.85,          // garbage patch spread factor
    seaRise: ease * 2.6,             // metres of sea over the causeways
    crumble: ease,                   // towers tilt + sink
    fire: 1 + ease * 1.6,            // raw-burning intensity
    traffic: Math.max(0, 1 - t * 1.6), // combustion grinds to a halt
    gulls: y < 2000,                 // even the gulls leave
  };
}
