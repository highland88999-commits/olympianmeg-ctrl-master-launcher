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
  { label: 'Without Renewal — the world', route: '/renewal/without-renewal', kind: 'without', short: 'IF NOT' },
  { label: 'New York City (living)', route: '/new-york-city', kind: 'city', short: 'NYC' },
  { label: 'Moscow Without Renewal', route: '/renewal/moscow-without-renewal', kind: 'city', short: 'MSK?' },
  { label: 'London Without Renewal', route: '/renewal/london-without-renewal', kind: 'city', short: 'LDN?' },
  { label: 'Renewal — all eight parts', route: '/renewal', kind: 'combined', short: 'ALL 8' },
  { label: 'The Renewal Plan', route: '/renewal-plan', kind: 'plan', short: 'PLAN' },
  { label: 'Elevator · Floor 17', route: '/skyscraper', kind: 'elevator', short: 'LIFT' },
];

export const NYC_STAGES = ['Plants growing', 'Streets overrun', 'Air unfiltered', 'Harbor choking', 'City stalling'];
export function nycState(tSeconds) {
  const cycle = 30;
  const phase = (((tSeconds % cycle) + cycle) % cycle) / cycle;
  const stage = Math.min(NYC_STAGES.length - 1, Math.floor(phase * NYC_STAGES.length));
  return { stage, stageLabel: NYC_STAGES[stage], units: Math.floor(phase * 100), simulated: true };
}

// Timeline TODAY (year 0) -> 10,000 years, 100-year steps.
// Merlin, Dec 22 2026: "today we are managing pretty good, but
// there's still garbage everywhere you go and downtown cores are
// pretty bad already" — so the baseline is not clean: litter and
// wind-blown garbage are already everywhere today, downtown worst,
// and both grow in ratio to the landfills themselves. Labelled
// simulation curves, monotonic worsening from that baseline.
export const NYC_YEAR_MIN = 0;
export const NYC_YEAR_MAX = 10000;
export const NYC_YEAR_STEP = 100;
export function clampNycYear(year) {
  const stepped = Math.round((Number(year) || 0) / NYC_YEAR_STEP) * NYC_YEAR_STEP;
  return Math.max(NYC_YEAR_MIN, Math.min(NYC_YEAR_MAX, stepped));
}
export function nycTimeline(year) {
  const y = clampNycYear(year);
  const t = y / NYC_YEAR_MAX;
  const ease = Math.pow(t, 0.62);
  const era = y === 0 ? 'TODAY — managed, but garbage everywhere; downtown already bad'
    : y < 500 ? 'A century on — streets already lost'
    : y < 1000 ? 'The plants outgrow the boroughs'
    : y < 2500 ? 'A millennium of piling up'
    : y < 5000 ? 'Towers rusting into the garbage'
    : y < 10000 ? 'The grid is a waste monument'
    : 'Ten thousand years — garbage is the geology';
  // Landfill size is the driver: street piles, plant bulk and the
  // garbage flying in the wind all scale in ratio to it.
  const landfill = 0.16 + ease * 0.84;          // 0.16 today -> 1 at 10,000y
  return {
    year: y, t, era, simulated: true,
    landfill,
    garbage: 0.22 + ease * 2.53,    // street pile growth (present today)
    downtown: 0.65 + ease * 0.35,   // downtown cores already bad today
    plants: 0.72 + ease * 1.78,     // waste-plant growth factor
    windGarbage: Math.round(150 + landfill * 750), // pieces aloft, ∝ landfill
    windSpeed: 0.7 + landfill * 1.5,               // gusts strengthen with it
    groundLitter: Math.round(280 + landfill * 620), // pieces underfoot, ∝ landfill
    smog: 0.12 + ease * 0.88,
    sunDim: 1 - ease * 0.72,
    flood: ease * 3.2,              // harbour/subway water rise
    crumble: ease,
    traffic: Math.max(0, 1 - t * 1.6),
    gulls: y < 2000,
  };
}
