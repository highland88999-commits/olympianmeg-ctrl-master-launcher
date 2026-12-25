// lib/dk-hero/world.js — DK Hero 3D world law (Merlin, Dec 25 2026:
// "Wrap this world too" + "make it use a miniature version of the
// users character? ... maybe make a 3d version?").
//
// Checked first: the game was canvas-2D (app/dk-hero/render.js)
// with a procedural astronaut, and the dk-hero wrap pack already
// existed in the catalog (background/hero/letter/orbs/panel) but
// nothing wore it. The travelling-character system already carries
// the user's roster pick as a real GLB (lib/characters/
// travelling-embodiment.js), so yes: a 3D version is exactly how
// the miniature user character stands in the tower.
//
// This module is pure (no THREE, no DOM): the wrap register, the
// game-pixel -> world-unit mapping, and the hero pose read the 3D
// scene (components/dk-hero/DkHeroWorld.jsx) renders. The game
// logic in app/dk-hero/game.js is untouched — same girders,
// ladders, barrels, scoring, lives and leaderboard.

/** Every surface wears one of these catalog wraps, mirrored. */
export const DK_WRAPS = Object.freeze({
  background: '/textures/worlds-seasonal-play/dk-hero-background.jpg',
  hero: '/textures/worlds-seasonal-play/dk-hero-hero.jpg',
  letter: '/textures/worlds-seasonal-play/dk-hero-letter.jpg',
  orbs: '/textures/worlds-seasonal-play/dk-hero-orbs.jpg',
  panel: '/textures/worlds-seasonal-play/dk-hero-panel.jpg',
});

/** The tower in world units: a miniature diorama, not a full realm. */
export const WORLD_W = 18;
export const WORLD_H = 12;

/**
 * Tower height in world units for this screen shape. A portrait
 * phone stretches the tower taller (capped) so the diorama fills
 * the screen instead of letterboxing into a thin band; landscape
 * keeps the base 12. The miniature hero keeps its own size either
 * way, so it reads bigger than the old 2D sprite on a phone.
 */
export function worldHeight(state) {
  const aspect = state.W / Math.max(1, state.H);
  return Math.min(24, Math.max(WORLD_H, (WORLD_W / Math.max(0.3, aspect)) * 0.62));
}

/** Miniature traveller footprint (about half a normal figure). */
export const MINIATURE_SIZE = Object.freeze({ x: 0.42, y: 0.95, z: 0.42 });

/** Game pixel x -> world x (tower centred on 0). */
export function toWorldX(state, px) {
  return (px / state.W - 0.5) * WORLD_W;
}

/** Game pixel y (down) -> world y (up, tower centred on 0). */
export function toWorldY(state, py) {
  return (0.5 - py / state.H) * worldHeight(state);
}

/** A game-pixel length -> world units along x. */
export function toWorldLen(state, px) {
  return (px / state.W) * WORLD_W;
}

/**
 * The hero read for the 3D scene: feet position in world units,
 * facing yaw (side view: run right = +x facing, run left = -x),
 * travel speed for the pose law, and the pose word the shared
 * character driver speaks.
 */
export function heroPose(state) {
  const hero = state.hero;
  const feetX = hero.x + hero.w / 2;
  const feetY = hero.y + hero.h;
  const climbing = !!hero.climb;
  const moving = Math.abs(hero.vx || 0) > 0;
  let pose = 'idle';
  if (state.status === 'dying' || state.status === 'gameover') pose = 'hit';
  else if (state.status === 'levelclear') pose = 'win';
  else if (hero.airborne) pose = 'special';
  else if (climbing || moving) pose = 'walk';
  return {
    x: toWorldX(state, feetX),
    y: toWorldY(state, feetY),
    // Facing the run direction in side view; climbing faces the
    // ladder (toward camera) so the miniature reads on the rungs.
    yaw: climbing ? 0 : (hero.facing >= 0 ? Math.PI / 2 : -Math.PI / 2),
    speed: climbing ? 1.6 : Math.abs(hero.vx || 0) / Math.max(1, state.W) * WORLD_W,
    moving: climbing || moving || hero.airborne,
    climbing,
    airborne: !!hero.airborne,
    pose,
  };
}

/** Barrel read for the 3D scene: centre, radius, roll angle. */
export function barrelPose(state, barrel) {
  return {
    x: toWorldX(state, barrel.x),
    y: toWorldY(state, barrel.y),
    r: Math.max(0.16, toWorldLen(state, barrel.r)),
    rot: barrel.rot || 0,
  };
}

/** Ship read: hover centre above the top girder, muzzle flash. */
export function shipPose(state, t) {
  const top = state.girders[state.girders.length - 1];
  const baseY = Math.min(top.yLeft, top.yRight) - 62 * state.S;
  return {
    x: toWorldX(state, state.ship.x),
    y: toWorldY(state, baseY + Math.sin(t * 1.4) * 8 * state.S),
    flash: state.ship.flash > 0,
  };
}
