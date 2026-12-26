// lib/life/world.js — Life 3D world law (Merlin, Dec 26 2026:
// "https://olympusverse.com/life — I feel like this should be
// converted to a 3d game").
//
// Checked first: Life was a 2D canvas orbital matrix (app/life/
// canvas.js) with a PILOT spark game over it (app/life/game.js:
// dodge void shards, grab golden surges + shield rings, hull,
// levels, homing shards). The life wrap pack already existed in
// the catalog (worlds-sky-cosmic/life-*) but only the game-over
// panel wore a piece of it.
//
// This module is pure (no THREE, no DOM): the wrap register, the
// game-pixel -> world-unit mapping, and the ring/body poses the
// 3D scene (components/life/LifeWorld.jsx) renders. The game
// logic in app/life/game.js and the procedural matrix in
// app/life/orbits.js are untouched — same seed per visit, same
// six rings, same shards/surges/shields/hull/levels. Only the
// rendering became a real 3D space: the matrix stands behind the
// playfield as tilted glowing rings with orbiting bodies, and the
// spark, shards, surges and shield rings are 3D objects flying
// in front of it.

import { bodyAngle } from '../../app/life/orbits.js';

/** Every surface wears one of these catalog wraps, mirrored. */
export const LIFE_WRAPS = Object.freeze({
  background: '/textures/worlds-sky-cosmic/life-background.jpg',
  hero: '/textures/worlds-sky-cosmic/life-hero.jpg',
  letter: '/textures/worlds-sky-cosmic/life-letter.jpg',
  orbs: '/textures/worlds-sky-cosmic/life-orbs.jpg',
  panel: '/textures/worlds-sky-cosmic/life-panel.jpg',
});

/** The playfield in world units (the spark's plane, z = 0). */
export const WORLD_W = 36;
export const WORLD_H = 22;

/**
 * Playfield height in world units for this screen shape. A
 * portrait phone stretches the field taller (capped) so the game
 * fills the screen instead of letterboxing into a thin band.
 */
export function worldHeight(game) {
  const aspect = game.w / Math.max(1, game.h);
  return Math.min(40, Math.max(WORLD_H, (WORLD_W / Math.max(0.3, aspect)) * 0.72));
}

/** Game pixel x -> world x (field centred on 0). */
export function toWorldX(game, px) {
  return (px / game.w - 0.5) * WORLD_W;
}

/** Game pixel y (down) -> world y (up, field centred on 0). */
export function toWorldY(game, py) {
  return (0.5 - py / game.h) * worldHeight(game);
}

/** A game-pixel length -> world units along x. */
export function toWorldLen(game, px) {
  return (px / game.w) * WORLD_W;
}

/**
 * One orbit ring's 3D read: world radius (the matrix radius is in
 * the old canvas's pixel-ish units, 120..~500), its colour as a
 * hex number, and how far behind the playfield it stands. Inner
 * rings stand closer; the whole matrix group carries the tilt.
 */
export function ringPose(orbit, index) {
  const [r, g, b] = String(orbit.color).split(',').map((v) => Number(v) || 0);
  return {
    radius: orbit.radius / 26,
    color: (r << 16) | (g << 8) | b,
    z: -5 - index * 1.7,
    name: orbit.name,
  };
}

/**
 * One orbiting body's 3D read at matrix time t: position on its
 * ring (before the group tilt), world size, and spin. The angle
 * is the matrix's own bodyAngle law — the 3D bodies keep the
 * exact sync the 2D matrix had.
 */
export function bodyPose(orbit, body, index, t) {
  const ring = ringPose(orbit, index);
  const a = bodyAngle(orbit, body, t);
  return {
    x: Math.cos(a) * ring.radius,
    y: Math.sin(a) * ring.radius,
    z: ring.z,
    size: 0.32 + body.size * 0.09,
    spin: a,
    color: ring.color,
  };
}

/** The spark read: world position + shield/invulnerability state. */
export function sparkPose(game) {
  const p = game.player;
  return {
    x: toWorldX(game, p.x),
    y: toWorldY(game, p.y),
    shield: p.shieldT > 0,
    invuln: p.invulnT > 0,
    surge: p.surgeT > 0,
  };
}
