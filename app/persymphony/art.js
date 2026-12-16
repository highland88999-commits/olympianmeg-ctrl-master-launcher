// app/persymphony/art.js — Music Arena catalog art, wired onto the
// persymphony surfaces (Dec 16, 2026 relay bundle; every file below
// is a verified lib/textures/catalog.js entry, md5-checked against
// public/textures/music-arena/). Pure + node-safe: paths and the
// performance-type -> instrument-disc mapping only. No fake data:
// a disc is chosen from the show's own performance_type text, and
// a type that names no instrument (comedy, theater…) gets no disc.

export const ARENA_ART = Object.freeze({
  hall: '/textures/music-arena/arena-interior-balconies.jpg',
  proscenium: '/textures/music-arena/stage-proscenium.jpg',
  stageFloor: '/textures/music-arena/stage-floor-wrap.jpg',
  crowd: '/textures/music-arena/crowd-silhouettes.jpg',
  lighting: '/textures/music-arena/lighting-rig-beams.jpg',
  ribbons: '/textures/music-arena/sound-ribbons-wrap.jpg',
  tickets: '/textures/music-arena/tickets-panel-backdrop.jpg',
  performer: '/textures/music-arena/performer-backdrop.jpg',
  tile: '/textures/music-arena/panel-tile-lyre.jpg',
  lyre: '/textures/music-arena/icon-lyre.webp',
});

// Instrument discs (catalog: "performer / instrument picker disc";
// the lyre is the Music Arena / picker mark, so it also stands for
// a plainly musical type that names no single instrument).
const INSTRUMENTS = [
  { keys: ['piano', 'keyboard', 'keys'], src: '/textures/music-arena/icon-grand-piano.webp', label: 'Grand piano' },
  { keys: ['violin', 'fiddle', 'viola', 'cello', 'strings'], src: '/textures/music-arena/icon-violin.webp', label: 'Violin' },
  { keys: ['drum', 'percussion'], src: '/textures/music-arena/icon-hand-drum.webp', label: 'Hand drum' },
  { keys: ['horn', 'trumpet', 'trombone', 'brass', 'sax'], src: '/textures/music-arena/icon-horn.webp', label: 'Horn' },
  { keys: ['flute', 'woodwind', 'clarinet', 'oboe', 'piccolo'], src: '/textures/music-arena/icon-flute.webp', label: 'Flute' },
  { keys: ['lyre', 'harp'], src: ARENA_ART.lyre, label: 'Lyre' },
];
const MUSICAL = ['music', 'concert', 'recital', 'orchestra', 'symphony', 'band', 'singer', 'vocal', 'choir', 'dj', 'gig', 'live set'];

/** Disc for a show's own performance_type, or null when it names none. */
export function instrumentIconFor(performanceType) {
  const t = String(performanceType || '').toLowerCase();
  if (!t.trim()) return null;
  for (const inst of INSTRUMENTS) {
    if (inst.keys.some((k) => t.includes(k))) return { src: inst.src, label: inst.label };
  }
  if (MUSICAL.some((k) => t.includes(k))) return { src: ARENA_ART.lyre, label: 'Music Arena' };
  return null;
}
