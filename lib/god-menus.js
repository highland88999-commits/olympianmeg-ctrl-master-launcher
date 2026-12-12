// lib/god-menus.js
// The 12 god menus — the NAVIGATION layer of the Nexus launcher.
// HADES added 2026-11-12 on Merlin's order (nether-realm base build):
// the Styx moves here from HESTIA, beside the nether-realm itself.
// Each menu is named for a god relevant to its field, with a plain-English
// category label that tells a normal person what's inside.
//
// This is separate from the 3D grouping layer: constellations (ZEUS, ARES,
// THOTH, ARGUS, MEDUSA, ARTEMIS in lib/i18n/satellites.ts) still drive the
// 3D hub positions via POS_MAP. God menus only organize navigation.
// Every satellite lives in exactly one god menu — see tests/god-menus.test.js.
//
// `texture` points at public/textures/menus/<god>/banner.* imported as-is
// from Merlin's highland88999-commits repos. Null until the import lands;
// the UI falls back to the honest CSS gradient in `gradient`.

export const GOD_MENUS = [
  {
    god: 'ARES',
    category: 'Battle & Competition',
    tagline: 'Head-to-head games: chess, shooters, sports, and arena battles.',
    texture: '/textures/menus/ares/banner.jpg',
    gradient: ['#7f1d1d', '#1c0a0a'],
    accent: 'red',
    satellites: [
      'chess', 'battleship', 'colosseum', 'excalibur', 'guillotine',
      'zeus-v-hades', 'basketball', 'air-hockey', 'omega-pinball', 'enyo', 'hollow-earth',
      'astra', 'zeus-protocol', 'starblood', 'arachnid-weaver', 'mars',
      'jupiter-1', 'jupiter-2', 'mars-2', 'blade-runner', 'mars-moon',
      'achievements', 'dodgeball', 'volleyball', 'hockey', 'soccer',
      'tennis', 'table-tennis', 'run-it-straight', 'beer-pong', 'quidditch',
      'monopoly', 'sports-complex', 'starforge', 'job-board', 'housing',
    ],
  },
  {
    god: 'APOLLO',
    category: 'Music & Arts',
    tagline: 'Make music, play with light, and explore visual art toys.',
    texture: '/textures/menus/apollo/banner.jpeg',
    gradient: ['#a16207', '#1c1005'],
    accent: 'amber',
    satellites: [
      'maestro', 'persymphony', 'convergence', 'nexus-symbiote', 'loki',
      'hyperion-gravitas', 'light-particle-engine', 'vortex',
      'statue-of-liberty', 'architectural-legacy', 't-1000', 'pearl',
      'museum', 'sound-studio', 'music',
    ],
  },
  {
    god: 'HERMES',
    category: 'Shopping',
    tagline:
      "Hermes' merchant row: the Omega Store, paid listings, and goods from across the Nexus — plus his old travel and message routes.",
    texture: '/textures/menus/hermes/banner.jpeg',
    gradient: ['#8a6a1f', '#1c1305'],
    accent: 'gold',
    satellites: [
      // Merlin's direction 2026-09-30: Hermes' landing as he made it — the paid
      // directory (/hermes) leads; the Omega Store is the shopping program under it.
      'hermes', 'store', 'phone-home', 'omega-comms', 'social-media-cheat-code', 'order-67', 'argo', 'tidal-rush', 'cloud-gaming', 'nova', 'myriad', 'erebus',
      'to-infinity-and-beyond', 'omega-postal', 'venus-wifi', 'bearth',
      'planet-x', 'nexus-vortex', 'olympus-map-node', 'flying-dutchman',
    ],
  },
  {
    god: 'HEPHAESTUS',
    category: 'Forge, Craft & Building',
    tagline: 'Build things: code, 3D models, writing, and living spaces.',
    texture: '/textures/menus/hephaestus/banner.jpeg',
    gradient: ['#9a3412', '#1c0f08'],
    accent: 'orange',
    satellites: [
      'forge', 'hephaestus', 'nexus-model-generation', 'manuscript-forge',
      'nexus-codex', 'mordor-smelting', 'prometheus', 'blueprint-protocol',
      'housing-architecture', 'world-engine', 'resume', 'tools', 'terminal',
      'mount-doom', 'waste-extraction', 'prime',
      'geometry-engine', 'publisher-studio', 'new-earth',
      'earth-4',
      'cloud-phone', 'world-nexus',
    ],
  },
  {
    god: 'ATHENA',
    category: 'Wisdom & Systems',
    tagline: 'Learn, read, and run smart systems — knowledge and know-how.',
    texture: '/textures/menus/athena/banner.jpeg',
    gradient: ['#1e3a8a', '#0b1026'],
    accent: 'indigo',
    satellites: [
      'alexandria', 'vault', 'human-ai', 'olympian-education', 'iq-test', 'playbook',
      'nv2-video-library', 'omega-mind', 'hitchhikers-guide', 'meet-the-gods',
      'labyrinth', 'data-management', 'holoframe', 'cerberus',
      'fortress-of-solitude', 'trifold', 'oracle', 'renewal-plan', 'languages',
      'education', 'dream-engine', 'agent-forge', 'agent-engine',
      // Bolt, the living Earth-bolt (Merlin, 2026-11-30): the CGI
      // Earth-bolt who answers any question through Gemini.
      'earth-bolt',
      // Owner-only (2026-10-28, Merlin): Agent Forge lives here in the menu
      // but is NOT in the 179 registry — the menu rows skip it unless the
      // caller's satIndex carries it (owner sessions only), same contract
      // as OWNER_PORTALS in lib/portal-roster.js.
    ],
  },
  {
    god: 'ARTEMIS',
    category: 'Space, Wilds & Exploration',
    tagline: 'Explore planets, storms, forests, and the night sky.',
    texture: '/textures/menus/artemis/banner.jpg',
    gradient: ['#134e4a', '#04211f'],
    accent: 'teal',
    satellites: [
      'artemis', 'keepsake', 'greeting-globes', 'krampus', 'artemis-hub', 'architect-artemis', 'hercules', 'tree',
      'sentinels',
      'beekeeper', 'mount-olympus', 'the-big-bang', 'tornado',
      'lightning-bolt', 'olympus-eclipse', 'olympus-aetheris', 'aquarium',
      'aetheris', 'abyssal-voyage', 'perfect-storm',
      'moon', 'sun-base',
    ],
  },
  {
    god: 'HESTIA',
    category: 'Life, Healing & Home',
    tagline: 'Slow down: reflection, healing, dreams, and the big questions.',
    texture: '/textures/menus/hestia/banner.jpeg',
    gradient: ['#78350f', '#1f130a'],
    accent: 'yellow',
    satellites: [
      'sanctuary', 'anti-life', 'grief-gully', 'life', 'magic-mirror',
      'meaning-of-life', 'rem', 'the-afterlife', 'underworld',
      'underworld-awakening', 'hygieia',
    ],
  },
  {
    god: 'DIONYSUS',
    category: 'Thrills & Play',
    tagline: 'Pure fun: racing, climbing, arcade rides, and wild worlds.',
    texture: '/textures/menus/dionysus/banner.jpeg',
    gradient: ['#6b21a8', '#1a0b2e'],
    accent: 'purple',
    satellites: [
      'hawkins', 'star-wars', 'middle-earth',
      'alien',
      'predator',
      'alien-predator',
      'dk-hero', 'ice-dragon', 'santas-workshop', 'ice-skating-rink', 'snowman-village', 'northern-lights',
      'christmas-market', 'sleigh-ride', 'candy-cane-village', 'christmas-light-drive',
      'ice-monster', 'luge', 'omega-500', 'checker-tracks', 'neon-racer', 'neon-void', 'swamp-run',
      'tetrus', 
      'raptor-rush', 'rogers-arena', 'hive', 'browsers-castle',
      'gym-equipment', 'orbital-ascent', 'beehive', 'atlantis',
      'persephone', 'live-recordings', 'undulatus',
      'shadow-realm', 'kombat', 'collapse-run', 'rollercoaster',
      'merry-go-round', 'water-slide', 'hall-of-mirrors', 'attractions-complex',
    ],
  },
  {
    god: 'PLUTUS',
    category: 'Wealth & Trade',
    tagline: 'Money, gold, stores, and markets — the treasure rooms.',
    texture: '/textures/menus/plutus/banner.jpeg',
    gradient: ['#14532d', '#0a1f12'],
    accent: 'green',
    satellites: [
      'affiliates', 'wallet', 'plutus', 'liquid-gold', 'auction-house', 'olympus', 'olympus-b2b',
      'project-khaos', 'referral-system', 'merlin-mandates', 'olympus-energy', 'request-billboard',
    ],
  },
  {
    god: 'APHRODITE',
    category: 'People & Community',
    tagline: 'Gather: town squares, shared worlds, and your identity.',
    texture: '/textures/menus/aphrodite/banner.jpeg',
    gradient: ['#9d174d', '#20060f'],
    accent: 'pink',
    satellites: [
      'agora', 'truman', 'mega-city', 'babel', 'aethelgard', 'skyscraper', 'omegalodon', 'omega-hub',
      'omega', 'omega-mansion', 'user-profile', 'profile', 'communiverse',
    ],
  },
  {
    god: 'UTILITIES',
    category: 'Utilities',
    tagline: 'Everyday tools: notes, a calculator, a calendar, and handy helpers.',
    texture: '/textures/menus/utilities/banner.jpg',
    gradient: ['#1d4ed8', '#0a1120'],
    accent: 'indigo',
    satellites: [
      'notepad', 'calculator', 'calendar', 'journal', 'business-services', 'compass', 'weather',
      'social-assistance',
    ],
  },
  {
    god: 'HADES',
    category: 'Nether-Realms',
    tagline: 'The world beneath the world: Hades rules, the Styx flows, and every hell realm opens from here.',
    texture: '/textures/menus/hades/banner.jpg',
    gradient: ['#2e1065', '#0b0618'],
    accent: 'purple',
    satellites: [
      'nether-realm', 'styx',
    ],
  },
  // The 12 remaining nether-realms (Merlin, Nov 12, 2026 — "the rest of
  // the worlds" build): one menu home per realm, same shape as HADES.
  // Appended last so the existing orbit bands keep their radii; only
  // the phase spacing re-divides (360/24). Orun is the Yoruba
  // ancestors' realm, not a hell — it sits here as the Yoruba home.
  {
    god: 'HELHEIM',
    category: 'Nether-Realms',
    tagline: "Hel's hall — cold, misty, and grey-blue; the dead who don't reach Valhalla rest here.",
    texture: '/textures/menus/helheim/banner.jpg',
    gradient: ['#155e75', '#082f49'],
    accent: 'teal',
    satellites: [
      'helheim',
    ],
  },
  {
    god: 'YOMI',
    category: 'Nether-Realms',
    tagline: 'Yomi-no-kuni — the land of the dead, dark and damp; Izanami waits behind the sealed gate.',
    texture: '/textures/menus/yomi/banner.jpg',
    gradient: ['#5b21b6', '#1e1033'],
    accent: 'purple',
    satellites: [
      'yomi',
    ],
  },
  {
    god: 'ANNWN',
    category: 'Nether-Realms',
    tagline: "Arawn's otherworld — twilight mist, white hounds, and the glass fortress Caer Siddi.",
    texture: '/textures/menus/annwn/banner.jpg',
    gradient: ['#475569', '#0f172a'],
    accent: 'indigo',
    satellites: [
      'annwn',
    ],
  },
  {
    god: 'DUAT',
    category: 'Nether-Realms',
    tagline: 'The Egyptian underworld — the dead are judged, and Ra sails on through the night.',
    texture: '/textures/menus/duat/banner.jpg',
    gradient: ['#a16207', '#171208'],
    accent: 'gold',
    satellites: [
      'duat', 'hamunaptra',
    ],
  },
  {
    god: 'MICTLAN',
    category: 'Nether-Realms',
    tagline: 'Nine levels down, where the Lord of the Dead keeps his throne.',
    texture: '/textures/menus/mictlan/banner.jpg',
    gradient: ['#be123c', '#160a0a'],
    accent: 'red',
    satellites: [
      'mictlan',
    ],
  },
  {
    god: 'XIBALBA',
    category: 'Nether-Realms',
    tagline: 'The place of fear — the dark road, the trial houses, the ballcourt.',
    texture: '/textures/menus/xibalba/banner.jpg',
    gradient: ['#065f46', '#04120d'],
    accent: 'teal',
    satellites: [
      'xibalba',
    ],
  },
  {
    god: 'HELL',
    category: 'Nether-Realms',
    tagline: 'Abandon all hope — the pit, the burning plain, and the frozen deep.',
    texture: '/textures/menus/hell/banner.jpg',
    gradient: ['#7f1d1d', '#0b0505'],
    accent: 'red',
    satellites: [
      'hell', 'ghost-rider',
    ],
  },
  {
    god: 'NARAKA',
    category: 'Nether-Realms',
    tagline: "Yama's realm — the river, the judgment halls, and the wheel of rebirth.",
    texture: '/textures/menus/naraka/banner.jpg',
    gradient: ['#9a3412', '#0b0505'],
    accent: 'orange',
    satellites: [
      'naraka',
    ],
  },
  {
    god: 'DIYU',
    category: 'Nether-Realms',
    tagline: 'The ten courts of hell — King Yama judges, the bridge crosses, the wheel turns.',
    texture: '/textures/menus/diyu/banner.jpg',
    gradient: ['#991b1b', '#0b0505'],
    accent: 'gold',
    satellites: [
      'diyu',
    ],
  },
  {
    god: 'KUR',
    category: 'Nether-Realms',
    tagline: 'The great below — the house of dust, where the dead eat clay.',
    texture: '/textures/menus/kur/banner.jpg',
    gradient: ['#7c2d12', '#0b0603'],
    accent: 'orange',
    satellites: [
      'kur',
    ],
  },
  {
    god: 'NAV',
    category: 'Nether-Realms',
    tagline: 'The damp realm of the dead, across the river — Veles rules here.',
    texture: '/textures/menus/nav/banner.jpg',
    gradient: ['#064e3b', '#02120c'],
    accent: 'teal',
    satellites: [
      'nav',
    ],
  },
  {
    god: 'ORUN',
    category: 'Nether-Realms',
    tagline: "The ancestors' realm — warm, welcoming, and full of light.",
    texture: '/textures/menus/orun/banner.jpg',
    gradient: ['#92400e', '#1a1206'],
    accent: 'amber',
    satellites: [
      'orun',
    ],
  },
];

// Owner-only menu entry (2026-10-28): Agent Forge's home is ATHENA
// (Wisdom & Systems, beside human-ai and omega-mind) — but it stays OUT
// of the 179 program registry by Merlin's owner/internal rule. The menu
// shows it only when the caller's satIndex carries it (owner sessions);
// everyone else's rows skip it via the existing `if (!sat) return null`
// guard. Display copy matches the retired footer card exactly, because
// no locale file carries sat.agent-forge.* strings.
// Agent Engine's menu copy (2026-10-28): unlike Agent Forge, this one IS
// in the 179 registry — but its page is owner-gated (it bounces anyone
// else home), so the row is owner-only too, via the satIndex gate in
// app/page.jsx. No locale file carries sat.agent-engine.* strings, so
// the menu and search wear this copy instead of an echoed key. The
// subtitle is Merlin's own goal phrasing for the project.
export const AGENT_ENGINE_MENU = {
  key: 'agent-engine',
  route: '/agent-engine',
  pos: 'ATHENA',
  title: 'Agent Engine',
  subtitle: 'Muse-grade agent engine',
};

export const AGENT_FORGE_MENU = {
  key: 'agent-forge',
  route: '/agent-forge',
  pos: 'ATHENA',
  title: 'Agent Forge',
  subtitle: 'Personal AI & Brain Sync',
};

/** Find the god menu that owns a satellite key (or null). */
export function godMenuFor(satelliteKey) {
  return GOD_MENUS.find((m) => m.satellites.includes(satelliteKey)) || null;
}

/** Flat list of every satellite key claimed by the god menus. */
export function allGodMenuSatellites() {
  return GOD_MENUS.flatMap((m) => m.satellites);
}

/**
 * Banner art for a god's category rail tab — Merlin's transfer art.
 * Returns the god's `texture` from GOD_MENUS (e.g. ares → banner.jpg,
 * the rest → banner.jpeg). Unknown/non-string god → '' — the caller's
 * <img onError> hides it and the tab falls back to its plain style,
 * so a bad key never breaks the menu.
 */
export function menuBannerFor(god) {
  if (typeof god !== 'string' || !god) return '';
  const menu = GOD_MENUS.find((m) => m.god === god);
  return (menu && typeof menu.texture === 'string' && menu.texture) || '';
}

/**
 * Row art for a satellite — Merlin's 2026-10-01 Menu Art Transfer art.
 * Convention: /images/menu/programs/<satKey>.webp (batch 1, 135 programs).
 * A missing file 404s → the caller's <img onError> hides it and the row
 * falls back to its plain style, so unwired art never breaks the menu.
 * Non-string/empty key → ''.
 */
export function menuArtFor(satKey) {
  if (typeof satKey !== 'string' || !satKey) return '';
  return `/images/menu/programs/${satKey}.webp`;
}

/**
 * Sub-menu option art — Merlin's 2026-10-04 Menu Art Transfer batch 2.
 * Convention: /images/menu/submenu/<subKey>.webp (108 sub-menu slots:
 * agora sections, argo destinations + fleet, babel sections, program
 * sub-options, skyscraper zones, world-engine sectors).
 * Same graceful-fallback contract as menuArtFor.
 */
export function submenuArtFor(subKey) {
  if (typeof subKey !== 'string' || !subKey) return '';
  return `/images/menu/submenu/${subKey}.webp`;
}

/**
 * Shadow Realm ride-control glyphs + menu background — transfer batch 2.
 * Convention: /images/shadow-realm/ui/<key>.webp
 * (tron-gas, tron-brake, tron-steer-left, tron-steer-right, tron-boost,
 * tron-recenter, tron-pause, tron-leave, tron-menu-bg).
 */
export function tronUiArtFor(key) {
  if (typeof key !== 'string' || !key) return '';
  return `/images/shadow-realm/ui/${key}.webp`;
}

/**
 * Trim-bike skin art — transfer batch 2 vehicle-skin wraps.
 * Convention: /images/shadow-realm/skins/<key>.webp (9 skins).
 */
export function bikeSkinArtFor(key) {
  if (typeof key !== 'string' || !key) return '';
  return `/images/shadow-realm/skins/${key}.webp`;
}

/**
 * Museum photo art — transfer batch 2 (rebuilt museum, Gemini pieces only).
 * Convention: /images/museum/photos/<key>.webp
 */
export function museumPhotoArtFor(key) {
  if (typeof key !== 'string' || !key) return '';
  return `/images/museum/photos/${key}.webp`;
}

/**
 * Museum concept films — transfer batch 2.
 * Convention: /textures/museum/videos/<key>.mp4
 */
export function museumVideoFor(key) {
  if (typeof key !== 'string' || !key) return '';
  return `/textures/museum/videos/${key}.mp4`;
}
