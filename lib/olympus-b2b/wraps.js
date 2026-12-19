// Olympus B2B graphic wraps — art drops in at planned paths,
// procedural fallback renders until then. Original art only,
// no text/logos, no magenta.
export const B2B_WRAPS = [
  { id: 'hero-plate', surface: 'B2B hero plate behind title', planned_path: 'public/textures/olympus-b2b/hero-plate.jpg', fallback_base: '#05070f', fallback_accent: '#22d3ee', fallback_pattern: 'panels', size: '1600x900', prompt: 'Olympus marble foundry at night, cyan and gold light through tall columns, calm opaque centre for a title, cinematic, no text' },
  { id: 'letter-wrap', surface: 'Business Services title letter wrap', planned_path: 'public/textures/olympus-b2b/letter-wrap.jpg', fallback_base: '#0a1428', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold and cyan light on deep navy, bright even fill for title letters, seamless tile, no text' },
  { id: 'service-card', surface: 'Service card plate', planned_path: 'public/textures/olympus-b2b/service-card.jpg', fallback_base: '#040a0d', fallback_accent: '#22d3ee', fallback_pattern: 'panels', size: '1200x800', prompt: 'Dark obsidian workshop panel with fine cyan circuit seams and gold edge light, opaque quiet centre, seamless tile, no text' },
  { id: 'pricing-card', surface: 'Pricing card plate', planned_path: 'public/textures/olympus-b2b/pricing-card.jpg', fallback_base: '#0a0d05', fallback_accent: '#ffd97a', fallback_pattern: 'panels', size: '1200x800', prompt: 'Warm dark bronze ledger panel with soft gold light from above, opaque quiet centre for prices, seamless tile, no text' },
  { id: 'starter-orb', surface: 'Starter pricing orb medallion', planned_path: 'public/textures/olympus-b2b/starter-orb.jpg', fallback_base: '#081018', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a small glowing green sprout of light inside a gold ring on dark glass, centred bold simple, no text' },
  { id: 'business-orb', surface: 'Business pricing orb medallion', planned_path: 'public/textures/olympus-b2b/business-orb.jpg', fallback_base: '#081018', fallback_accent: '#22d3ee', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with glowing cyan city towers of light inside a gold ring on dark glass, centred bold simple, no text' },
  { id: 'custom-orb', surface: 'Custom build orb medallion', planned_path: 'public/textures/olympus-b2b/custom-orb.jpg', fallback_base: '#12081a', fallback_accent: '#a78bfa', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a violet 3D cube of light being forged by gold sparks on dark glass, centred, no text' },
  { id: 'care-orb', surface: 'Care plan orb medallion', planned_path: 'public/textures/olympus-b2b/care-orb.jpg', fallback_base: '#0a1206', fallback_accent: '#4ade80', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a soft green shield of light cradling a small orb on dark glass, centred, no text' },
  { id: 'showcase-plate', surface: 'Olympus showcase plate', planned_path: 'public/textures/olympus-b2b/showcase-plate.jpg', fallback_base: '#05070f', fallback_accent: '#f59e0b', fallback_pattern: 'panels', size: '1600x900', prompt: 'Vast glowing Olympus concourse with portal arches and a city skyline beyond, opaque lower third, cinematic, no text' },
  { id: 'inquiry-plate', surface: 'Inquiry form plate', planned_path: 'public/textures/olympus-b2b/inquiry-plate.jpg', fallback_base: '#070a18', fallback_accent: '#e879f9', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Dark writing desk in a marble hall, rose and cyan light, calm opaque centre for a form, no text' },
  { id: 'compose-orb', surface: 'Compose inquiry orb medallion', planned_path: 'public/textures/olympus-b2b/compose-orb.jpg', fallback_base: '#081018', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing gold quill of light over a scroll on dark glass, centred bold simple, no text' },
  { id: 'copy-orb', surface: 'Copy inquiry orb medallion', planned_path: 'public/textures/olympus-b2b/copy-orb.jpg', fallback_base: '#081018', fallback_accent: '#38bdf8', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with two overlapping glowing cyan tablets of light on dark glass, centred bold simple, no text' },
];
export function b2bWrapStyle(id) {
  const w = B2B_WRAPS.find((x) => x.id === id) || B2B_WRAPS[0];
  return { background: `linear-gradient(160deg, ${w.fallback_accent}2e, transparent 55%), ${w.fallback_base}` };
}
export function b2bWrapAccent(id) {
  const w = B2B_WRAPS.find((x) => x.id === id) || B2B_WRAPS[0];
  return w.fallback_accent;
}
