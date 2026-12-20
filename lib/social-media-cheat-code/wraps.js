// lib/social-media-cheat-code/wraps.js
// Wrap registry for the Social Media Cheat Code room (magenta = wrap me).
// Every surface renders its opaque fallback today; returned art from the
// social-media-cheat-code-graphics package swaps in per surface.
export const CHEAT_CODE_WRAPS = Object.freeze([
  { id: "hero-plate", surface: "Cheat code hero plate behind title", planned_path: "public/textures/social-media-cheat-code/hero-plate.jpg", fallback_base: "#0a0908", fallback_accent: "#dc2626", fallback_pattern: "panels", size: "1600x900", prompt: "Obsidian rock chamber wall with deep red glowing veins and a calm dark centre for a title, silver dust in the air, no text" },
  { id: "letter-wrap", surface: "Social Media Cheat Code title letter wrap", planned_path: "public/textures/social-media-cheat-code/letter-wrap.jpg", fallback_base: "#120a0a", fallback_accent: "#e8e8ee", fallback_pattern: "stripes", size: "1024x1024", prompt: "Silver and deep red light threads flowing over black obsidian, bright even fill for title letters, seamless tile, no text" },
  { id: "platform-plate", surface: "Pick a platform plate", planned_path: "public/textures/social-media-cheat-code/platform-plate.jpg", fallback_base: "#0d0b0b", fallback_accent: "#dc2626", fallback_pattern: "panels", size: "1200x1200", prompt: "Four glowing doorways of light in an obsidian hall, red vein lines in the stone floor, quiet opaque centre, no text no logos" },
  { id: "piece-plate", surface: "Piece card plate", planned_path: "public/textures/social-media-cheat-code/piece-plate.jpg", fallback_base: "#0a0908", fallback_accent: "#991b1b", fallback_pattern: "panels", size: "1200x1200", prompt: "Dark obsidian tablet slab with thin red glowing vein border, very quiet centre for reading hashtags, seamless tile, no text" },
  { id: "tags-plate", surface: "Tags scroll area plate", planned_path: "public/textures/social-media-cheat-code/tags-plate.jpg", fallback_base: "#080707", fallback_accent: "#7f1d1d", fallback_pattern: "plain", size: "1200x1200", prompt: "Near-black stone surface with the faintest red veins at the edges only, calm centre for small silver text, seamless tile, no text" },
  { id: "gatekeeper-plate", surface: "Gatekeeper plate", planned_path: "public/textures/social-media-cheat-code/gatekeeper-plate.jpg", fallback_base: "#100c0c", fallback_accent: "#dc2626", fallback_pattern: "panels", size: "1200x1200", prompt: "A stone arch doorway in obsidian with red light beyond it and an empty threshold, welcoming, quiet centre, no text" },
  { id: "prompt-plate", surface: "Per-visit prompt plate", planned_path: "public/textures/social-media-cheat-code/prompt-plate.jpg", fallback_base: "#140a0a", fallback_accent: "#f87171", fallback_pattern: "plain", size: "1024x1024", prompt: "A small glowing red lantern of light hanging in a dark stone corridor, simple centred composition, no text" },
  { id: "progress-plate", surface: "Progress and copy-all plate", planned_path: "public/textures/social-media-cheat-code/progress-plate.jpg", fallback_base: "#0b0d10", fallback_accent: "#c0c0c8", fallback_pattern: "panels", size: "1200x1200", prompt: "Dark slate panel with a silver progress path of small glowing dots and one red marker, quiet centre, seamless tile, no text" },
  { id: "copy-orb", surface: "Copy orb face", planned_path: "public/textures/social-media-cheat-code/copy-orb.jpg", fallback_base: "#1a0505", fallback_accent: "#dc2626", fallback_pattern: "plain", size: "1024x1024", prompt: "Round obsidian orb with two overlapping silver pages of light at its centre and a red rim glow, centred, no text" },
  { id: "done-orb", surface: "Done orb face", planned_path: "public/textures/social-media-cheat-code/done-orb.jpg", fallback_base: "#051a0d", fallback_accent: "#34d399", fallback_pattern: "plain", size: "1024x1024", prompt: "Round dark orb with a bold emerald check mark of light at its centre, silver rim, centred, no text" },
  { id: "prev-orb", surface: "Previous orb face", planned_path: "public/textures/social-media-cheat-code/prev-orb.jpg", fallback_base: "#0a0908", fallback_accent: "#e8e8ee", fallback_pattern: "plain", size: "1024x1024", prompt: "Round obsidian orb with a silver left-pointing chevron of light and faint red veins, centred, no text" },
  { id: "next-orb", surface: "Next orb face", planned_path: "public/textures/social-media-cheat-code/next-orb.jpg", fallback_base: "#0a0908", fallback_accent: "#e8e8ee", fallback_pattern: "plain", size: "1024x1024", prompt: "Round obsidian orb with a silver right-pointing chevron of light and faint red veins, centred, no text" },
]);

export function cheatCodeWrap(id) {
  return CHEAT_CODE_WRAPS.find((w) => w.id === id) || null;
}

/** Opaque plate background: returned art under a dark veil, never see-through. */
export function wrapPlate(id) {
  const w = cheatCodeWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(6,4,4,0.90), rgba(6,4,4,0.90)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

/** Orb face background: returned art over its fallback colour. */
export function wrapOrb(id) {
  const w = cheatCodeWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(6,4,4,0.35), rgba(6,4,4,0.35)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
