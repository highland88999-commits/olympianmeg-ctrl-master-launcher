// lib/sound/wraps.js
// Wrap registry for Sound Studio (magenta = wrap me). Fallback colours
// render today; returned art from sound-studio-graphics swaps in per
// surface with no layout change. Verify against the map CSV first.
export const SOUND_STUDIO_WRAPS = Object.freeze([
  {
    "id": "hero-plate",
    "surface": "Sound Studio hero plate behind title",
    "planned_path": "public/textures/sound-studio/hero-plate.jpg",
    "size": "1600x900",
    "fallback_base": "#101a0c",
    "fallback_accent": "#ffd97a",
    "fallback_pattern": "panels",
    "prompt": "Dawn forest clearing, golden sound waves rippling through mist between tall pines, a wolf silhouette far away, calm opaque centre for a title, no text"
  },
  {
    "id": "letter-wrap",
    "surface": "Sound Studio title letter wrap",
    "planned_path": "public/textures/sound-studio/letter-wrap.jpg",
    "size": "1024x1024",
    "fallback_base": "#0c1a12",
    "fallback_accent": "#a7f3d0",
    "fallback_pattern": "stripes",
    "prompt": "Flowing emerald and gold sound-wave ribbons on deep forest green, bright even fill for title letters, seamless tile, no text"
  },
  {
    "id": "species-plate",
    "surface": "Species list plate",
    "planned_path": "public/textures/sound-studio/species-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#0d1a10",
    "fallback_accent": "#86efac",
    "fallback_pattern": "panels",
    "prompt": "Dark mossy stone panel with faint carved animal tracks and soft green light, quiet opaque centre, seamless tile, no text"
  },
  {
    "id": "mammals-plate",
    "surface": "Mammals section plate",
    "planned_path": "public/textures/sound-studio/mammals-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#1a1208",
    "fallback_accent": "#fbbf24",
    "fallback_pattern": "panels",
    "prompt": "Warm savanna dusk, distant elephant and lion silhouettes under amber sky, dark quiet foreground, no text"
  },
  {
    "id": "birds-plate",
    "surface": "Birds section plate",
    "planned_path": "public/textures/sound-studio/birds-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#081426",
    "fallback_accent": "#7dd3fc",
    "fallback_pattern": "panels",
    "prompt": "Pre-dawn blue sky, small songbirds on a branch with soft light rings of song, calm dark centre, no text"
  },
  {
    "id": "frogs-plate",
    "surface": "Frogs and insects section plate",
    "planned_path": "public/textures/sound-studio/frogs-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#071a12",
    "fallback_accent": "#34d399",
    "fallback_pattern": "panels",
    "prompt": "Moonlit pond reeds, frog silhouette on a lily pad, gentle ripples of sound, dark quiet centre, no text"
  },
  {
    "id": "ocean-plate",
    "surface": "Whales and ocean section plate",
    "planned_path": "public/textures/sound-studio/ocean-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#04121f",
    "fallback_accent": "#38bdf8",
    "fallback_pattern": "panels",
    "prompt": "Deep blue ocean, humpback whale silhouette with rising rings of song bubbles, dark calm centre, no text"
  },
  {
    "id": "player-plate",
    "surface": "Preview player plate",
    "planned_path": "public/textures/sound-studio/player-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#14100a",
    "fallback_accent": "#ffd97a",
    "fallback_pattern": "panels",
    "prompt": "Dark wooden listening booth panel with a glowing golden waveform carved in light, quiet opaque centre, no text"
  },
  {
    "id": "download-plate",
    "surface": "Download plate",
    "planned_path": "public/textures/sound-studio/download-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#0d1f1a",
    "fallback_accent": "#34d399",
    "fallback_pattern": "panels",
    "prompt": "Dark emerald panel, a golden sound file orb descending into an open wooden keepsake box, simple centred composition, no text"
  },
  {
    "id": "source-plate",
    "surface": "Source and licence credit plate",
    "planned_path": "public/textures/sound-studio/source-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#161208",
    "fallback_accent": "#d9a441",
    "fallback_pattern": "plain",
    "prompt": "Aged parchment-dark panel with a brass plaque and faint engraved sound waves, quiet centre for small credit text, no readable text"
  },
  {
    "id": "silent-plate",
    "surface": "Silent species plate",
    "planned_path": "public/textures/sound-studio/silent-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#101410",
    "fallback_accent": "#9ca3af",
    "fallback_pattern": "plain",
    "prompt": "Ancient oak tree in still mist at dawn, complete calm, soft grey-green light, no text"
  },
  {
    "id": "no-recording-plate",
    "surface": "No licensed recording yet plate",
    "planned_path": "public/textures/sound-studio/no-recording-plate.jpg",
    "size": "1200x1200",
    "fallback_base": "#1a1608",
    "fallback_accent": "#fbbf24",
    "fallback_pattern": "plain",
    "prompt": "Empty wooden listening post in a quiet field at dusk, a single unlit lantern, patient waiting mood, no text"
  }
]);

export function soundStudioWrap(id) {
  return SOUND_STUDIO_WRAPS.find((w) => w.id === id) || null;
}

/** Opaque wrap plate: art over fallback colour, dark veil for text. */
export function wrapPlate(id) {
  const w = soundStudioWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(8,14,8,0.78), rgba(8,14,8,0.78)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
