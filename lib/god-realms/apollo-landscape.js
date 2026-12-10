// lib/god-realms/apollo-landscape.js — APOLLO realm landscape pieces.
//
// Sunlit music-and-art plaza: warm cream-and-gold marble ground,
// painted on a canvas. Seeded (mulberry32, fixed seed) so every phone
// paints the same floor — the same discipline as the hell-realm
// surfaces (lib/portal/realm-surfaces.js: unseeded Math.random gave a
// different floor on every load). The sky wears Apollo's own banner
// art (lib/god-menus.js `menuBannerFor('APOLLO')` —
// /textures/menus/apollo/banner.jpeg), the same picture the god's
// menu wears, so the inside matches the theme outside.
//
// Browser-only (document.createElement) — called from the client
// page only, never at module import time.

/** Apollo's banner art, worn by the realm sky. */
export const APOLLO_SKY_TEXTURE = '/textures/menus/apollo/banner.jpeg';

/** Tiles per ground disc: the paint is soft mottling, so it repeats cleanly. */
export const APOLLO_GROUND_REPEAT = 24;

/** Warm gold of the portal frames, the ring and the sun. */
export const APOLLO_GOLD = '#e8b64c';

/** Deterministic PRNG (mulberry32) — one seed, one floor, every phone. */
export function apolloSeededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Paint the sunlit marble ground onto a fresh canvas and return it.
 * Cream base warmed by gold, large soft blotches, fine speckle, and
 * faint gold veins — bright enough to read as sunlit, never white.
 * `size` is the canvas edge in pixels (square).
 */
export function paintApolloGroundCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = apolloSeededRandom(0xa90110); // fixed seed: one floor, every phone
  // Base: warm cream.
  ctx.fillStyle = '#e9d9ae';
  ctx.fillRect(0, 0, size, size);
  // Large soft blotches — gold and pale, low alpha, so the floor
  // reads as sunlit stone rather than flat colour.
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 70;
    const gold = rand() > 0.45;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, gold ? 'rgba(214, 164, 60, 0.20)' : 'rgba(255, 246, 220, 0.28)');
    g.addColorStop(1, 'rgba(214, 164, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint gold veins — thin wandering lines, the marble's grain.
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let angle = rand() * Math.PI * 2;
    ctx.strokeStyle = 'rgba(176, 128, 32, 0.28)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      angle += (rand() - 0.5) * 0.9;
      x += Math.cos(angle) * 16;
      y += Math.sin(angle) * 16;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Fine speckle — keeps the floor from banding at a distance.
  for (let i = 0; i < 2600; i++) {
    const v = rand();
    ctx.fillStyle = v > 0.5 ? 'rgba(120, 84, 20, 0.10)' : 'rgba(255, 250, 230, 0.12)';
    ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }
  return canvas;
}
