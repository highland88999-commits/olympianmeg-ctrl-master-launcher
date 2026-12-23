// lib/renewal/city-clean.js — Moscow and London, England clean
// and living (Merlin, Dec 22 2026): the exact mirrors of Moscow /
// London Without Renewal — same river bend, same ring/radial
// streets, same parks and landmarks in their true relative places,
// same spawn — but blue sky, sun, green parks, a clean river,
// traffic moving and landmarks lit. No timeline, no problem zones:
// the compass points to the landmarks instead. Derived from the
// Without configs so the mirrored geometry can never drift apart;
// the Without configs themselves are untouched. A labelled mirror
// model, not a survey. North is -z, east is +x.

import { MOSCOW_WITHOUT, LONDON_WITHOUT } from './city-without.js';

export const CLEAN_CITY_STAGES = ['Traffic flowing', 'Parks green', 'River clean', 'Landmarks lit', 'City living'];
export function cleanCityState(tSeconds) {
  const cycle = 30;
  const phase = (((tSeconds % cycle) + cycle) % cycle) / cycle;
  const stage = Math.min(CLEAN_CITY_STAGES.length - 1, Math.floor(phase * CLEAN_CITY_STAGES.length));
  return { stage, stageLabel: CLEAN_CITY_STAGES[stage], units: Math.floor(phase * 100), simulated: true };
}

// Clean label + brighter paint per landmark type, per city. The
// geometry (type, x, z, scale) always comes from the Without
// mirror; only the words and colours change.
const CLEAN_LANDMARKS = {
  moscow: {
    kremlin: ['THE KREMLIN — WALLS LIT', '#b91c1c', '#fbbf24'],
    onion: ['ST BASIL’S — DOMES BRIGHT', '#b91c1c', '#38bdf8'],
    palace: ['GUM — ARCADES LIT', '#e8dcc0', '#f59e0b'],
    theatre: ['BOLSHOI THEATRE — LIT', '#e7e5e4', '#f59e0b'],
    skyscrapers: ['MOSCOW CITY — TOWERS LIT', '#3b5b7a', '#7dd3fc'],
    needle: ['OSTANKINO TOWER — SIGNAL LIVE', '#a8a29e', '#f43f5e'],
    stadium: ['LUZHNIKI — PITCH GREEN', '#64748b', '#22c55e'],
    arch: ['VDNH ARCH — LIT', '#e8dcc0', '#fbbf24'],
    cathedral: ['CATHEDRAL OF CHRIST THE SAVIOUR — GOLD DOMES', '#f5f0e6', '#fbbf24'],
    sister: ['KOTELNICHESKAYA TOWER — LIT', '#d6c7a8', '#f59e0b'],
    screens: ['RED SQUARE — SCREENS LIT', '#292524', '#f43f5e'],
  },
  london: {
    palace: ['BUCKINGHAM PALACE — GATES OPEN', '#e8dcc0', '#fbbf24'],
    screens: ['TRAFALGAR SQUARE — SCREENS LIT', '#292524', '#38bdf8'],
    clocktower: ['BIG BEN + PARLIAMENT — CLOCK RUNNING', '#d6c7a8', '#fbbf24'],
    eye: ['LONDON EYE — TURNING', '#94a3b8', '#38bdf8'],
    dome: ['ST PAUL’S CATHEDRAL — DOME BRIGHT', '#f5f0e6', '#e7e5e4'],
    shard: ['THE SHARD — LIT', '#5b7a99', '#bae6fd'],
    gherkin: ['THE GHERKIN — GLASS BRIGHT', '#4d7c0f', '#a3e635'],
    fortress: ['TOWER OF LONDON — MOAT CLEAN', '#d6c7a8', '#e7e5e4'],
    towerbridge: ['TOWER BRIDGE — OPEN TO TRAFFIC', '#7a9ab8', '#38bdf8'],
    museum: ['BRITISH MUSEUM — COLUMNS BRIGHT', '#e8dcc0', '#e7e5e4'],
    station: ['KING’S CROSS — TRAINS RUNNING', '#b91c1c', '#fca5a5'],
    skyscrapers: ['CANARY WHARF — TOWERS LIT', '#3b5b7a', '#7dd3fc'],
  },
};

function cleanCity(without, { route, accent, riverName, intro }) {
  const paint = CLEAN_LANDMARKS[without.slug] || {};
  const landmarks = without.landmarks.map((l) => {
    const [name, colour, accentColour] = paint[l.type]
      || [l.name.split(' — ')[0], l.colour, l.accent];
    return { type: l.type, name, x: l.x, z: l.z, scale: l.scale, colour, accent: accentColour };
  });
  const parks = without.parks.map((p) => ({
    name: p.name.replace(/ LANDFILL$/, ''), x: p.x, z: p.z, w: p.w, d: p.d, sign: 'GREEN AND OPEN',
  }));
  // Compass sights: the first eight landmarks, numbered like the
  // Without problem zones so the shared compass code reads the same.
  const sights = landmarks.slice(0, 8).map((l, i) => ({
    index: i + 1,
    name: l.name,
    short: l.name.split(' — ')[0],
    accent: l.accent,
    x: l.x,
    z: l.z,
    blurb: `${l.name.split(' — ')[0]} stands in its true mirrored place, lit and living.`,
  }));
  return {
    slug: without.slug,
    name: without.name,
    title: without.name.toUpperCase(),
    route,
    withoutRoute: without.route,
    mode: 'clean',
    clean: true,
    accent,
    centreName: without.centreName,
    spawn: without.spawn,
    intro,
    riverName,
    // Mirrored geometry shared by reference with the Without city:
    // same river bend, same streets, same traffic, same transit.
    river: without.river,
    streets: without.streets,
    parks,
    landmarks,
    sights,
    zones: sights,
    transitName: without.transitName,
    transitSpots: without.transitSpots,
    squareName: without.squareName,
    trafficStreets: without.trafficStreets,
  };
}

export const MOSCOW_CLEAN = cleanCity(MOSCOW_WITHOUT, {
  route: '/moscow',
  accent: '#e11d48',
  riverName: 'MOSKVA RIVER',
  intro: 'This is Moscow, clean and living — the exact mirror of Moscow Without Renewal, in the same layout: the Moskva River bend, the Kremlin and Red Square at the centre, St Basil’s, the Garden Ring, Tverskaya running north-west, Moscow City to the west, Ostankino to the north-east. Blue sky and sun, green parks, a clean river with boats out, traffic moving, every landmark lit and labelled.',
});

export const LONDON_CLEAN = cleanCity(LONDON_WITHOUT, {
  route: '/london',
  accent: '#0284c7',
  riverName: 'RIVER THAMES',
  intro: 'This is London, England, clean and living — the exact mirror of London Without Renewal, in the same layout: the Thames bending through the middle, Westminster and Big Ben on the north bank with the London Eye turning opposite, Buckingham Palace and Hyde Park to the west, Trafalgar Square and Piccadilly, St Paul’s, the Shard on the south bank, the Gherkin in the City and Tower Bridge to the east. Blue sky and sun, green parks, a clean river with boats out, traffic moving, every landmark lit and labelled.',
});

export const CITY_CLEAN = { moscow: MOSCOW_CLEAN, london: LONDON_CLEAN };
export const cleanCityBySlug = (slug) => CITY_CLEAN[slug] || null;

export function cleanPortals(city) {
  const sister = city.slug === 'moscow' ? LONDON_CLEAN : MOSCOW_CLEAN;
  return [
    { label: `${city.name} Without Renewal`, route: city.withoutRoute, kind: 'without', short: city.slug === 'moscow' ? 'MSK?' : 'LDN?' },
    { label: sister.name, route: sister.route, kind: 'city', short: sister.slug === 'moscow' ? 'MSK' : 'LDN' },
    { label: 'Paris', route: '/paris', kind: 'city', short: 'PAR' },
    { label: 'New York City', route: '/new-york-city', kind: 'city', short: 'NYC' },
    { label: 'Renewal — all eight parts', route: '/renewal', kind: 'combined', short: 'ALL 8' },
    { label: 'Elevator · Floor 17', route: '/skyscraper', kind: 'elevator', short: 'LIFT' },
  ];
}
