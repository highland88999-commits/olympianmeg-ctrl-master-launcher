// lib/neon-racer/wraps.js — gold shard wraps (Merlin, Dec 16 2026:
// "give those gold pieces a wrap"). Registry + procedural fallback;
// art drops in at public/textures/neon-racer/ from the ONE bundle.
export const NEON_WRAP_DIR = '/textures/neon-racer';
export const NEON_WRAPS = Object.freeze([
  { id: 'gold-shard-core', surface: 'Gold shard crystal faces', file: 'gold-shard-core.jpg', width: 512, height: 512, tile: 'mirrored', animate: 'facet light sweeps as shard spins', fallback: { base: '#8a5a00', accent: '#ffd23f', pattern: 'facets' } },
  { id: 'gold-shard-edge', surface: 'Gold shard bright edges', file: 'gold-shard-edge.jpg', width: 512, height: 512, tile: 'mirrored', animate: 'edge glint pulses', fallback: { base: '#b57e00', accent: '#fff3b0', pattern: 'stripes' } },
  { id: 'gold-shard-halo', surface: 'Gold shard glow halo', file: 'gold-shard-halo.jpg', width: 512, height: 512, tile: 'cover', animate: 'halo breathes', fallback: { base: '#4a3200', accent: '#ffc233', pattern: 'rings' } },
  { id: 'gold-shard-trail', surface: 'Gold shard sparkle trail', file: 'gold-shard-trail.jpg', width: 512, height: 512, tile: 'mirrored', animate: 'sparkles drift backward', fallback: { base: '#3a2800', accent: '#ffe27a', pattern: 'sparkles' } },
  { id: 'gold-collect-burst', surface: 'Collect burst flash', file: 'gold-collect-burst.jpg', width: 512, height: 512, tile: 'cover', animate: 'burst expands once', fallback: { base: '#6a4400', accent: '#ffffff', pattern: 'starburst' } },
  { id: 'gold-shard-icon', surface: 'HUD / menu gold shard icon', file: 'gold-shard-icon.jpg', width: 512, height: 512, tile: 'cover', animate: 'slow shine sweep', fallback: { base: '#2a1e00', accent: '#ffd23f', pattern: 'diamond' } },
].map((w) => Object.freeze({ ...w, path: `${NEON_WRAP_DIR}/${w.file}`, fallback: Object.freeze(w.fallback) })));
const BY_ID = new Map(NEON_WRAPS.map((w) => [w.id, w]));
export function neonWrap(id) { return BY_ID.get(id) || null; }
