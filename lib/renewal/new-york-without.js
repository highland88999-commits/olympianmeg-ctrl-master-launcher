// lib/renewal/new-york-without.js — New York if Renewal never
// happens (Merlin, Dec 22 2026): "build a city, same concept -
// pick one... new york? You gotta think, when the waste plants
// get too big, the streets get overrun by garbage and pollution."
// Labelled what-if simulation, not a forecast, not measured data.

export const NYC_WITHOUT_ROUTE = '/renewal/new-york-without-renewal';
export const NYC_WITHOUT_TITLE = 'NEW YORK WITHOUT RENEWAL';

export const NYC_ZONES = [
  { index: 1, name: 'WASTE PLANTS TOO BIG', short: 'Plants', accent: '#dc2626', x: 0, z: -150,
    failure: 'Waste plants keep growing because nothing extracts, sorts or smelts the stream away. The plants become the skyline.' },
  { index: 2, name: 'GARBAGE STREETS', short: 'Streets', accent: '#65a30d', x: -70, z: -40,
    failure: 'Collection falls behind. Bags, bins and loose waste overrun sidewalks, then lanes, then whole avenues.' },
  { index: 3, name: 'SMOG OVER MANHATTAN', short: 'Smog', accent: '#d97706', x: 70, z: -40,
    failure: 'No purifier towers and combustion forever: exhaust and plant smoke sit at street level.' },
  { index: 4, name: 'FLOODED SUBWAY', short: 'Subway', accent: '#0891b2', x: -70, z: 45,
    failure: 'Water, leachate and debris take the tunnels. Entrances become sumps.' },
  { index: 5, name: 'CENTRAL PARK LANDFILL', short: 'Park', accent: '#4d7c0f', x: 0, z: 20,
    failure: 'The park becomes the nearest place left to put it: waste terraces where the green was.' },
  { index: 6, name: 'TIMES SQUARE DEAD', short: 'Times Sq', accent: '#b45309', x: 55, z: 55,
    failure: 'Screens dark, traffic stalled in garbage, the crossroads of the world choked still.' },
  { index: 7, name: 'HARBOR GARBAGE PATCH', short: 'Harbor', accent: '#0e7490', x: -115, z: 120,
    failure: 'The harbor fills with what the streets shed. No Atlantis, no extraction — the patch just grows.' },
  { index: 8, name: 'COMBUSTION AVENUES', short: 'Traffic', accent: '#c2410c', x: 90, z: 120,
    failure: 'No Aura Genesis: idling combustion traffic trapped between garbage walls, then no traffic at all.' },
];

export const nycPortals = () => [
  { label: 'Without Renewal — the world', route: '/renewal/without-renewal', kind: 'without' },
  { label: 'New York City (living)', route: '/new-york-city', kind: 'city' },
  { label: 'Renewal — all eight parts', route: '/renewal', kind: 'combined' },
  { label: 'The Renewal Plan', route: '/renewal-plan', kind: 'plan' },
  { label: 'Elevator · Floor 17', route: '/skyscraper', kind: 'elevator' },
];

export const NYC_STAGES = ['Plants growing', 'Streets overrun', 'Air unfiltered', 'Harbor choking', 'City stalling'];
export function nycState(tSeconds) {
  const cycle = 30;
  const phase = (((tSeconds % cycle) + cycle) % cycle) / cycle;
  const stage = Math.min(NYC_STAGES.length - 1, Math.floor(phase * NYC_STAGES.length));
  return { stage, stageLabel: NYC_STAGES[stage], units: Math.floor(phase * 100), simulated: true };
}

// Timeline 100 -> 10,000 years, 100-year steps (same law as the
// world version). Labelled simulation curves, monotonic worsening.
export const NYC_YEAR_MIN = 100;
export const NYC_YEAR_MAX = 10000;
export const NYC_YEAR_STEP = 100;
export function clampNycYear(year) {
  const stepped = Math.round((Number(year) || NYC_YEAR_MIN) / NYC_YEAR_STEP) * NYC_YEAR_STEP;
  return Math.max(NYC_YEAR_MIN, Math.min(NYC_YEAR_MAX, stepped));
}
export function nycTimeline(year) {
  const y = clampNycYear(year);
  const t = (y - NYC_YEAR_MIN) / (NYC_YEAR_MAX - NYC_YEAR_MIN);
  const ease = Math.pow(t, 0.62);
  const era = y < 500 ? 'A century on — streets already lost'
    : y < 1000 ? 'The plants outgrow the boroughs'
    : y < 2500 ? 'A millennium of piling up'
    : y < 5000 ? 'Towers rusting into the garbage'
    : y < 10000 ? 'The grid is a waste monument'
    : 'Ten thousand years — garbage is the geology';
  return {
    year: y, t, era, simulated: true,
    garbage: 0.35 + ease * 2.4,     // street pile growth factor
    plants: 1 + ease * 1.5,         // waste-plant growth factor
    smog: 0.25 + ease * 0.75,
    sunDim: 1 - ease * 0.72,
    flood: ease * 3.2,              // harbour/subway water rise
    crumble: ease,
    traffic: Math.max(0, 1 - t * 1.6),
    gulls: y < 2000,
  };
}
