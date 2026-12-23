// 298 floors, one per /x realm, grouped into god planet
// sections (Merlin Dec 23 2026, replacing the 100-floor
// system: "298 floors one per /x realm grouped god planet
// sections").
//
// Law: every top-level realm route /x owns exactly ONE
// floor — 298 realm floors. The floors are grouped under
// the 24 god planet sections; a realm floor sits in its
// god's section, and inside the hall its programs stand in
// god-section wedges. Every directory program is addressed
// Realm Floor · God Section by its /x realm. Ground, the
// Eternal Flame (99) and Miles' Planet (100) stay outside
// the 298. Realm floor ids run 101-398 so legacy ids,
// deep links and ad surfaces keep working. Pure + testable.
import { DIRECTORY } from './tower-directory.js';
import { REALM_ROUTES } from './realm-routes.js';
import { realmFloorCopy } from './realm-floor-copy.js';
import { realmGraphics, sunForGodSection } from './realm-floor-graphics.js';

export const GOD_SECTIONS = [
  ['Annwn', '#7ee0a3', 'otherworld, spirits, water crossings'],
  ['Aphrodite', '#ff7eb6', 'love, social, beauty, agora'],
  ['Apollo', '#ffd700', 'music, sun, shows, prophecy'],
  ['Ares', '#ff4444', 'war, sport, combat, training'],
  ['Artemis', '#c0e8ff', 'wild, nature, hunt, sanctuary'],
  ['Athena', '#d8c690', 'wisdom, education, library, strategy'],
  ['Dionysus', '#b26bff', 'festival, party, seasonal, play'],
  ['Diyu', '#8a7dff', 'judgement, courts, records of the dead'],
  ['Duat', '#ffb347', 'afterlife journey, gates, trials'],
  ['Hades', '#9a6bff', 'dead, underworld, souls'],
  ['Helheim', '#9fd8e8', 'cold dead, winter, ice'],
  ['Hell', '#ff5a2a', 'fire, punishment, riders'],
  ['Hephaestus', '#ff8c3a', 'forge, making, creator, works'],
  ['Hermes', '#3ae0c8', 'travel, messages, trade, portals'],
  ['Hestia', '#ffb27e', 'home, housing, family, hearth'],
  ['Kur', '#a8b8c8', 'deep earth, mines, mountains'],
  ['Mictlan', '#ff9ecb', 'dead journey, ancestors'],
  ['Naraka', '#ff6b4a', 'hells, trials, redemption'],
  ['Nav', '#8fd0ff', 'spirits, dreams, unseen'],
  ['Orun', '#ffe27e', 'sky, heaven, ancestors above'],
  ['Plutus', '#ffd700', 'wealth, wallet, market, auction'],
  ['Utilities', '#7ee0ff', 'tools, systems, weather, admin'],
  ['Xibalba', '#c86bff', 'trials, games of death, dark play'],
  ['Yomi', '#b8c8ff', 'land of the dead, memory'],
].map(([god, accent, domain], i) => ({ god, accent, domain, index: i }));
export const godSection = (god) => GOD_SECTIONS.find((s) => s.god === god) || GOD_SECTIONS[21];

const KEYWORD_GOD = [
  [/wallet|auction|store|market|money|bank|gold|aether(?!is)|price|shop|mall|affiliate|billboard|ad-|ads|commerce|checkout|payment/i, 'Plutus'],
  [/music|persymphony|show|concert|song|arena|radio|sound|video|film|theatre|theater/i, 'Apollo'],
  [/forge|creator|build|workshop|starforge|maker|craft|factory|engine|lab|studio|design|aetheris|renewal|purifier|mordor|waste|extraction|aura/i, 'Hephaestus'],
  [/sport|kombat|colosseum|training|hockey|football|race|racing|fight|weapon|sword|excalibur|arena|gym|war|battle|shooter|enyo/i, 'Ares'],
  [/housing|home|journal|family|profile|account|oasis|suite|room|kitchen|garden-house/i, 'Hestia'],
  [/education|oracle|library|alexandria|chess|school|learn|book|museum|archive|wiki|knowledge|academy/i, 'Athena'],
  [/nature|tree|sanctuary|forest|animal|earth|province|british|alberta|saskatchewan|manitoba|ontario|quebec|yukon|nunavut|territor|scotia|brunswick|labrador|prince|canada|wild|park|zoo|aquarium/i, 'Artemis'],
  [/agora|social|friend|message|chat|love|dating|community|people/i, 'Aphrodite'],
  [/christmas|krampus|seasonal|party|festival|carnival|coney|halloween|easter|birthday|celebrat/i, 'Dionysus'],
  [/postal|phone|travel|portal|hub|directory|news|trifold|city|paris|york|moscow|london|street|map|route|transit|flight|hotel/i, 'Hermes'],
  [/dead|underworld|cerberus|ghost|hell|demon|dark|hawkins|alien|predator|vampire|zombie|grave|crypt/i, 'Hades'],
  [/tool|weather|terminal|compass|admin|bug|system|utility|settings|calculator|converter|clock|calendar/i, 'Utilities'],
  [/water|ocean|sea|storm|atlantis|boat|ship|harbor|harbour|abyssal|voyage|island|beach|lake|river/i, 'Annwn'],
  [/mine|mountain|mars|moon|jupiter|solar|cosmos|planet|space|star|galaxy|orbit|asteroid/i, 'Kur'],
  [/dream|observatory|sleep|vision|mind|meditat/i, 'Nav'],
  [/heaven|olympus|god|flame|sentinel|valhalla|angel|divine|temple/i, 'Orun'],
  [/game|arcade|play|puzzle|casino|bet|quest|adventure|dungeon|labyrinth/i, 'Xibalba'],
  [/winter|ice|snow|frozen|arctic/i, 'Helheim'],
  [/court|judge|law|legal|trial/i, 'Diyu'],
  [/memory|memorial|ancestor|heritage/i, 'Yomi'],
];

const SLUG_GOD = {
  aaru:'Duat', elysium:'Orun', erebus:'Hades', styx:'Hades', svarga:'Orun',
  'tir-na-nog':'Annwn', vyraj:'Orun', takamagahara:'Orun', tlalocan:'Annwn',
  'anti-life':'Hades', 'shadow-realm':'Hades', 'nether-realm':'Hades',
  oblivion:'Hades', 'grief-gully':'Yomi', 'the-afterlife':'Duat',
  hercules:'Orun', loki:'Nav', 'zeus-protocol':'Orun', 'zeus-v-hades':'Orun',
  prometheus:'Hephaestus', hygieia:'Athena', 'hyperion-gravitas':'Apollo',
  'architect-artemis':'Artemis', aethelgard:'Artemis', beehive:'Artemis',
  beekeeper:'Artemis', 'crocodile-swamp':'Artemis', 'raptor-rush':'Artemis',
  'swamp-run':'Artemis', 'arachnid-weaver':'Artemis', hive:'Artemis',
  'northern-lights':'Apollo', tornado:'Apollo', 'lightning-bolt':'Apollo',
  'sun-base':'Apollo', nova:'Apollo', astra:'Kur', 'maya-sky':'Apollo',
  basketball:'Ares', soccer:'Ares', tennis:'Ares', 'table-tennis':'Ares',
  dodgeball:'Ares', luge:'Ares', quidditch:'Ares', 'checker-tracks':'Ares',
  'collapse-run':'Ares', 'run-it-straight':'Ares', volleyball:'Ares',
  'beer-pong':'Dionysus', 'candy-cane-village':'Dionysus', 'merry-go-round':'Dionysus',
  rollercoaster:'Dionysus', trampoline:'Dionysus', 'attractions-complex':'Dionysus',
  'sleigh-ride':'Dionysus', monopoly:'Xibalba', 'omega-pinball':'Xibalba',
  tetrus:'Xibalba', achievements:'Xibalba', 'iq-test':'Athena',
  languages:'Athena', 'meaning-of-life':'Athena', 'merlin-mandates':'Athena',
  'architectural-legacy':'Hephaestus', 'blueprint-protocol':'Hephaestus',
  'job-board':'Hermes', resume:'Hermes', 'referral-system':'Hermes',
  'muse-referral':'Hermes', vault:'Plutus', 'miles-vault':'Hestia',
  keepsake:'Hestia', privacy:'Utilities', babel:'Hermes', truman:'Hermes',
  'statue-of-liberty':'Hermes', hamunaptra:'Duat', 'blade-runner':'Hermes',
  'fortress-of-solitude':'Helheim', 'mount-doom':'Kur', 'flying-dutchman':'Annwn',
  argo:'Annwn', omegalodon:'Annwn', 'tidal-rush':'Annwn', pearl:'Annwn',
  'magic-mirror':'Nav', 'hall-of-mirrors':'Nav', 'greeting-globes':'Aphrodite',
  maestro:'Apollo', 'live-recordings':'Apollo', 'hitchhikers-guide':'Hermes',
  'browsers-castle':'Athena', guillotine:'Diyu', 'order-67':'Diyu',
  'dk-hero':'Xibalba', 't-1000':'Hephaestus', communiverse:'Aphrodite',
  convergence:'Nav', 'project-khaos':'Nav', 'neon-void':'Nav', myriad:'Nav',
  'the-big-bang':'Kur', tiangong:'Kur', 'to-infinity-and-beyond':'Kur',
  'venus-wifi':'Aphrodite', undulatus:'Apollo', vortex:'Nav',
};

export function godForRealm(slug, name = '') {
  if (SLUG_GOD[slug]) return SLUG_GOD[slug];
  const bare = slug.replace(/-realm$/, '');
  const own = GOD_SECTIONS.find((s) => s.god.toLowerCase() === bare);
  if (own) return own.god;
  const hay = `${slug} ${name}`;
  for (const [re, god] of KEYWORD_GOD) if (re.test(hay)) return god;
  return 'Utilities';
}

const titleize = (slug) => slug.split('-')
  .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');
const nameFor = (slug) => {
  const exact = DIRECTORY.find((e) => e.route === `/${slug}`);
  return exact ? exact.name.replace(/\s+—.*$/, '') : titleize(slug);
};

// 298 realm floors, grouped by god section (god order, then
// name), ids 101-398.
export const REALM_FLOORS = REALM_ROUTES
  .map((slug) => { const name = nameFor(slug); const [title, description] = realmFloorCopy(slug);
    const god = godForRealm(slug, name);
    return { slug, route: `/${slug}`, name, title, description, god,
      graphics: realmGraphics(slug), sun: sunForGodSection(god) }; })
  .sort((a, b) => godSection(a.god).index - godSection(b.god).index
    || a.name.localeCompare(b.name))
  .map((r, i) => ({ ...r, floor: 101 + i, group: `${r.god} section` }));
export const REALM_FLOOR_COUNT = REALM_FLOORS.length;
const bySlug = new Map(REALM_FLOORS.map((r) => [r.slug, r]));
const byFloor = new Map(REALM_FLOORS.map((r) => [r.floor, r]));
export const isRealmFloor = (f) => byFloor.has(f);
export const realmFloorBySlug = (slug) => bySlug.get(slug) || null;
export const realmName = (f) => (byFloor.get(f) ? byFloor.get(f).name : null);
export const realmFloorByFloor = (f) => byFloor.get(f) || null;
export const realmTitle = (f) => (byFloor.get(f) ? byFloor.get(f).title : null);
export const realmDescription = (f) => (byFloor.get(f) ? byFloor.get(f).description : null);

// Floors grouped under their god planet section.
export function groupedRealmFloors() {
  return GOD_SECTIONS.map((s) => ({
    god: s.god, accent: s.accent, domain: s.domain,
    floors: REALM_FLOORS.filter((r) => r.god === s.god),
  }));
}

// A program's realm is its /x top route. Legacy aliases:
// /admin -> wallet realm, /oasis -> profile realm,
// /god-realm/<god> -> that god's own realm floor when it
// exists, else Olympus.
export function realmSlugForEntry(entry) {
  const parts = String(entry?.route || '').split('/').filter(Boolean);
  if (!parts.length) return 'skyscraper';
  if (parts[0] === 'admin') return 'wallet';
  if (parts[0] === 'oasis') return bySlug.has('profile') ? 'profile' : 'olympus';
  if (parts[0] === 'god-realm') return bySlug.has(parts[1]) ? parts[1] : 'olympus';
  return bySlug.has(parts[0]) ? parts[0] : 'olympus';
}
export function realmFloorForEntry(entry) {
  return bySlug.get(realmSlugForEntry(entry)).floor;
}
export function godSectionForEntry(entry) {
  // Program's own god section inside its realm floor hall.
  if (entry && entry.floor >= 20 && entry.floor <= 43) return GOD_SECTIONS[entry.floor - 20].god;
  const hay = `${entry?.name || ''} ${entry?.route || ''}`;
  for (const [re, god] of KEYWORD_GOD) if (re.test(hay)) return god;
  return bySlug.get(realmSlugForEntry(entry)).god;
}
export function addressEntry(entry) {
  const realm = bySlug.get(realmSlugForEntry(entry));
  const god = godSectionForEntry(entry);
  return {
    ...entry,
    realmFloor: realm.floor,
    realmName: realm.name,
    realmRoute: realm.route,
    realmGod: realm.god,
    realmTitle: realm.title,
    realmDescription: realm.description,
    god,
    address: `${realm.name} realm floor · ${realm.god} section`,
  };
}
export const addressedDirectory = () => DIRECTORY.map(addressEntry);

// Inside one realm floor: its programs divided into the 24
// god section wedges. Every section signposted, empty or not.
export function sectionsOnRealmFloor(floor) {
  const realm = byFloor.get(floor);
  const entries = realm
    ? addressedDirectory().filter((e) => e.realmFloor === floor)
    : [];
  // The realm's own centre portal always stands in its hall.
  const own = realm && !entries.some((e) => e.route === realm.route)
    ? [{ name: realm.name, route: realm.route, type: 'Realm portal', god: realm.god, realmFloor: floor }]
    : [];
  const all = [...own, ...entries];
  return GOD_SECTIONS.map((s) => ({
    ...s, sun: sunForGodSection(s.god),
    entries: all.filter((e) => e.god === s.god),
  }));
}
export function sectionLayout(floor, radius = 24) {
  return sectionsOnRealmFloor(floor).map((s, i) => {
    const centreAngle = (i / GOD_SECTIONS.length) * Math.PI * 2 - Math.PI / 2;
    return {
      god: s.god, accent: s.accent, domain: s.domain, sun: s.sun, count: s.entries.length,
      sign: [Math.cos(centreAngle) * radius, Math.sin(centreAngle) * radius],
      angle: centreAngle,
      portals: s.entries.map((e, j) => {
        const ring = Math.floor(j / 3);
        const a = centreAngle + ((j % 3) - 1) * 0.055;
        const r = radius - 4 - ring * 4.5;
        return { ...e, x: Math.cos(a) * r, z: Math.sin(a) * r, angle: a };
      }),
    };
  });
}

// Elevator destinations: Ground, the 298 realm floors
// grouped by god section, Eternal Flame, Miles' Planet.
export function realmDestinations(currentFloor) {
  const dest = (floor, name, group, extra = {}) => ({
    floor, name, group,
    title: extra.title || name,
    description: extra.description || '',
    label: floor === 0 ? 'GROUND · ARRIVAL PLAZA & LOBBY'
      : `${(extra.title || name).toUpperCase()} · REALM FLOOR`,
    current: floor === currentFloor,
    sections: 0, ...extra,
  });
  return [
    dest(0, 'Arrival Plaza & Lobby', 'Ground', { title: 'Arrival Plaza and Lobby', description: 'Welcome in. Start here and choose any floor, realm, or adventure.' }),
    ...REALM_FLOORS.map((r) => dest(r.floor, r.name, `${r.god} section`,
      { sections: 24, route: r.route, god: r.god, title: r.title, description: r.description, graphics: r.graphics, sun: r.sun })),
    dest(99, 'Eternal Flame', 'Crown', { title: 'The Eternal Flame', description: 'Step through the flame and return to the Olympus hub.' }),
    dest(100, "Miles' Planet", 'Crown', { title: "Miles Planet", description: "A special top floor made with love for Miles." }),
  ];
}
export const REALM_FLOOR_LAW =
  '298 floors, one per /x realm, grouped into the 24 god planet sections';
