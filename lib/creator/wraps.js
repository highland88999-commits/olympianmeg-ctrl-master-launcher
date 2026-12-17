// lib/creator/wraps.js
// Wrap registry for the Creator Studio surfaces (magenta = wrap me). Every
// surface renders its procedural fallback today; returned art from the
// creator-graphics package (~/workspace/your_files/creator-graphics/)
// swaps in per surface with no layout change. Verify returned files
// against creator-graphics-map.csv before wiring. Original art only,
// no text/logos/watermarks, no magenta in the art itself.
export const CREATOR_WRAPS = Object.freeze([
  { id: 'studio-hero', surface: 'Creator Studio header backdrop', planned_path: 'public/textures/creator/studio-hero.jpg', fallback_base: '#0d1226', fallback_accent: '#38bdf8', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Painterly cosmic workshop above a sea of small glowing planets at dusk, deep navy and sky blue, calm dark centre for a title, seamless where tiled, original art only, no text/logos/watermarks, no magenta' },
  { id: 'steps-panel', surface: 'How-it-works steps panel', planned_path: 'public/textures/creator/steps-panel.jpg', fallback_base: '#0a1024', fallback_accent: '#818cf8', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Four stepping-stone islands of light crossing a dark starry void toward a small forge, indigo and violet glow, quiet centre, seamless where tiled, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'earnings-panel', surface: 'Earnings summary panel', planned_path: 'public/textures/creator/earnings-panel.jpg', fallback_base: '#071a12', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Very dark emerald obsidian ledger panel with faint gold veins, quiet enough behind large white numbers, seamless tile, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'creations-panel', surface: 'Creations dashboard panel', planned_path: 'public/textures/creator/creations-panel.jpg', fallback_base: '#0d1226', fallback_accent: '#a78bfa', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Dark navy gallery wall of small framed glowing worlds and artefacts, violet rim light, calm centre, seamless where tiled, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'worlds-panel', surface: 'Your-worlds pricing panel', planned_path: 'public/textures/creator/worlds-panel.jpg', fallback_base: '#0a1626', fallback_accent: '#38bdf8', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Row of small handcrafted planets on dark display plinths under soft spotlights, deep blue and teal, seamless where tiled, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'orb-wrap', surface: 'Circle control orbs', planned_path: 'public/textures/creator/orb-wrap.jpg', fallback_base: '#101a38', fallback_accent: '#38bdf8', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Round brushed sapphire medallion face with a radial sky-blue sheen, centred and emblem-free, seamless tile, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'step-orb', surface: 'Numbered step orbs', planned_path: 'public/textures/creator/step-orb.jpg', fallback_base: '#141038', fallback_accent: '#818cf8', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Small round indigo glass orb glowing softly on dark stone, centred, bold simple composition, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'empty-creations', surface: 'No creations yet empty state', planned_path: 'public/textures/creator/empty-creations.jpg', fallback_base: '#0a1024', fallback_accent: '#818cf8', fallback_pattern: 'plain', size: '2340x1170', prompt: 'Empty cosmic workbench under a single warm lamp with blank blueprint scrolls, hopeful quiet mood, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'empty-sales', surface: 'No sales yet empty state', planned_path: 'public/textures/creator/empty-sales.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '2340x1170', prompt: 'Peaceful deep-green night market stall with one small glowing lantern waiting for its first visitor, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'forge-card', surface: 'Forge a creation link card', planned_path: 'public/textures/creator/forge-card.jpg', fallback_base: '#1a1008', fallback_accent: '#f59e0b', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Cosmic forge anvil with a half-formed glowing planet above it, amber sparks on deep navy, calm centre, seamless where tiled, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'auction-card', surface: 'Sell at auction link card', planned_path: 'public/textures/creator/auction-card.jpg', fallback_base: '#160d12', fallback_accent: '#fbbf24', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Gilded auction pedestal with a small glowing artefact under a spotlight, dark hall, calm centre, seamless where tiled, painterly, original art only, no text/logos/watermarks, no magenta' },
  { id: 'wallet-card', surface: 'Wallet earnings link card', planned_path: 'public/textures/creator/wallet-card.jpg', fallback_base: '#071a12', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '2340x1170', prompt: 'Dark emerald vault door ajar with soft gold light spilling out, quiet and secure mood, calm centre, seamless where tiled, painterly, original art only, no text/logos/watermarks, no magenta' },
]);

export function creatorWrap(id) {
  return CREATOR_WRAPS.find((w) => w.id === id) || null;
}

/** CSS background for a wrap surface: art over its fallback colour. */
export function wrapBackground(id) {
  const w = creatorWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(7,13,29,0.78), rgba(7,13,29,0.78)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
