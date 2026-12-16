// AETHELGARD jaguar — the actual animal in the jaguar den
// (Merlin, Dec 16 2026). CHECKED first: the den existed (basalt
// overhang + moss curtain at [36,0,-42] in Landmarks.jsx, hotspot in
// lib/aethelgard/data.js) but the "jaguar" was only two floating amber
// eye spheres at night — no body, no model, no motion. The texture
// catalog was checked for a spotted coat wrap: none exists (the only
// big-cat entry is a Blade Runner leopard building panel), so the coat
// below is an original procedural rosette tile painted in code, and a
// painted-wrap package for the Graphics Muse sits in
// ~/workspace/your_files/jaguar-graphics/ for a later drop-in swap.
//
// This module is pure logic + the coat texture: no rendering, no DOM,
// deterministic where it can be, node-testable. The component
// (components/aethelgard/Jaguar.jsx) owns the meshes and calls
// stepJaguar() once per frame.
//
// Behaviour (worker's-choice numbers, flagged to Merlin): the jaguar
// idles in the den mouth, prowls a loop of the clearing in front of
// the den, and — only when a walker comes close — drops into a stalk
// crouch and pounces, landing short of the walker (a warning leap,
// never contact, no damage: this is a rainforest, not a combat realm).
// Then it retreats to the den and cools down before it will pounce
// again. Orbit/fly cameras never trigger it; only walk mode passes a
// player position in.

import * as THREE from 'three';
import { hashString, mulberry32 } from '../earth4/creature-textures.js';

export const JAGUAR_DEN = { x: 36, z: -42 };
export const JAGUAR_IDLE_SPOT = { x: 34.9, z: -40.8 };
export const JAGUAR_RADIUS = 0.95; // solid body circle for player push-out
export const JAGUAR_STALK_RANGE = 11; // walker closer than this -> stalk
export const JAGUAR_POUNCE_RANGE = 5.4; // stalk closes to here -> pounce
export const JAGUAR_POUNCE_COOLDOWN_S = 9;

// Prowl loop around the clearing in front of the den (south side,
// z > den z), threading the gap beside the centre boulder.
export const JAGUAR_WAYPOINTS = [
  { x: 32.8, z: -37.8 },
  { x: 30.5, z: -33.5 },
  { x: 33.0, z: -29.8 },
  { x: 38.5, z: -28.8 },
  { x: 42.5, z: -32.0 },
  { x: 41.0, z: -36.8 },
  { x: 38.2, z: -37.8 },
];

// Solid circles the walker cannot pass through: the two side
// boulders, the centre boulder, and the overhang's back wall.
// (The jaguar's own moving circle is added by the caller.)
export const JAGUAR_DEN_COLLIDERS = [
  { x: 31.0, z: -41.0, r: 2.4 },
  { x: 40.5, z: -41.5, r: 2.0 },
  { x: 36.0, z: -39.0, r: 1.25 },
  { x: 30.5, z: -44.6, r: 2.2 },
  { x: 34.0, z: -44.8, r: 2.2 },
  { x: 37.5, z: -44.8, r: 2.2 },
  { x: 41.0, z: -44.6, r: 2.2 },
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);

// Shortest-arc angle lerp.
function turnToward(current, target, maxStep) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return current + clamp(d, -maxStep, maxStep);
}

export function createJaguarState() {
  return {
    mode: 'idle', // idle | prowl | stalk | pounce | recover | retreat
    x: JAGUAR_IDLE_SPOT.x,
    z: JAGUAR_IDLE_SPOT.z,
    y: 0, // leap height above ground
    heading: 0.35, // radians; 0 = facing +z (out of the den)
    speed: 0,
    crouch: 0, // 0 standing .. 1 full stalk crouch
    leap: 0, // 0..1 through a pounce
    gait: 0, // leg-swing phase, radians
    timer: 4.5, // seconds left in the current timed mode
    waypoint: 0,
    pauses: 0, // deterministic pause counter on the prowl loop
    cooldown: 0, // seconds until the next pounce is allowed
    pounceFrom: null,
    pounceTo: null,
    pounceDur: 0.6,
  };
}

function moveToward(s, tx, tz, speed, dt, turnRate = 2.4) {
  const d = dist(s.x, s.z, tx, tz);
  const targetHeading = Math.atan2(tx - s.x, tz - s.z);
  s.heading = turnToward(s.heading, targetHeading, turnRate * dt);
  const step = Math.min(d, speed * dt);
  // Walk the way it faces, so turns read as arcs, not strafes.
  s.x += Math.sin(s.heading) * step;
  s.z += Math.cos(s.heading) * step;
  s.speed = dt > 0 ? step / dt : 0;
  return d;
}

// Keep the jaguar itself out of the den boulders while it moves.
function avoidDenRocks(s) {
  for (const c of JAGUAR_DEN_COLLIDERS) {
    const d = dist(s.x, s.z, c.x, c.z);
    const min = c.r + 0.55;
    if (d > 0.0001 && d < min) {
      s.x = c.x + ((s.x - c.x) / d) * min;
      s.z = c.z + ((s.z - c.z) / d) * min;
    }
  }
}

// Advance the jaguar. player = {x,z} in walk mode, or null (orbit/fly:
// the jaguar lives its own life and ignores the camera).
export function stepJaguar(s, dt, player = null) {
  const step = clamp(dt, 0, 0.05);
  s.cooldown = Math.max(0, s.cooldown - step);
  const playerDist = player ? dist(s.x, s.z, player.x, player.z) : Infinity;

  switch (s.mode) {
    case 'idle': {
      s.speed = 0;
      s.crouch = Math.max(0, s.crouch - step * 2);
      if (playerDist < JAGUAR_STALK_RANGE) { s.mode = 'stalk'; break; }
      s.timer -= step;
      if (s.timer <= 0) s.mode = 'prowl';
      break;
    }
    case 'prowl': {
      s.crouch = Math.max(0, s.crouch - step * 2);
      if (playerDist < JAGUAR_STALK_RANGE) { s.mode = 'stalk'; break; }
      const wp = JAGUAR_WAYPOINTS[s.waypoint];
      const d = moveToward(s, wp.x, wp.z, 1.15, step);
      if (d < 0.7) {
        s.waypoint = (s.waypoint + 1) % JAGUAR_WAYPOINTS.length;
        s.pauses += 1;
        // Pause and look around at every third waypoint; after a full
        // loop, head home and idle in the den mouth again.
        if (s.waypoint === 0) {
          s.mode = 'retreat';
        } else if (s.pauses % 3 === 0) {
          s.mode = 'idle';
          s.timer = 3.5;
        }
      }
      break;
    }
    case 'stalk': {
      s.crouch = Math.min(1, s.crouch + step * 2.2);
      if (!player || playerDist > JAGUAR_STALK_RANGE + 2.5) {
        s.mode = 'prowl';
        break;
      }
      // Face the walker; creep in until pounce range, then hold the
      // crouch if still cooling down from the last leap.
      s.heading = turnToward(
        s.heading,
        Math.atan2(player.x - s.x, player.z - s.z),
        3.2 * step,
      );
      if (playerDist <= JAGUAR_POUNCE_RANGE && s.cooldown <= 0) {
        // Land short of the walker: a warning leap, never contact.
        const ux = (player.x - s.x) / (playerDist || 1);
        const uz = (player.z - s.z) / (playerDist || 1);
        const land = Math.max(1.2, playerDist - 1.7);
        s.pounceFrom = { x: s.x, z: s.z };
        s.pounceTo = { x: s.x + ux * land, z: s.z + uz * land };
        s.pounceDur = clamp(land / 7.5, 0.45, 0.8);
        s.leap = 0;
        s.mode = 'pounce';
        break;
      }
      if (playerDist > 4.2) {
        s.x += Math.sin(s.heading) * 0.55 * step;
        s.z += Math.cos(s.heading) * 0.55 * step;
        s.speed = 0.55;
      } else {
        s.speed = 0;
      }
      break;
    }
    case 'pounce': {
      s.leap = Math.min(1, s.leap + step / s.pounceDur);
      const p = s.leap;
      s.x = s.pounceFrom.x + (s.pounceTo.x - s.pounceFrom.x) * p;
      s.z = s.pounceFrom.z + (s.pounceTo.z - s.pounceFrom.z) * p;
      s.y = Math.sin(p * Math.PI) * 1.05;
      s.speed = 6;
      s.crouch = 1 - Math.sin(p * Math.PI) * 0.7;
      if (p >= 1) {
        s.y = 0;
        s.mode = 'recover';
        s.timer = 1.2;
        s.cooldown = JAGUAR_POUNCE_COOLDOWN_S;
      }
      break;
    }
    case 'recover': {
      s.speed = 0;
      s.crouch = Math.min(1, s.crouch + step * 3);
      s.timer -= step;
      if (s.timer <= 0) s.mode = 'retreat';
      break;
    }
    case 'retreat': {
      s.crouch = Math.max(0, s.crouch - step * 2);
      const d = moveToward(s, JAGUAR_IDLE_SPOT.x, JAGUAR_IDLE_SPOT.z, 2.6, step, 3.2);
      if (d < 0.6) {
        s.mode = 'idle';
        s.timer = 5.5;
        s.waypoint = 0;
      }
      break;
    }
    default:
      s.mode = 'idle';
      s.timer = 3;
  }

  if (s.mode !== 'pounce') {
    s.y = 0;
    avoidDenRocks(s);
  }
  // Legs swing with ground speed; stalk steps are slow and deliberate.
  s.gait += s.speed * step * 3.4;
  return s;
}

// Solid collision: push a walker (circle, playerRadius) out of every
// collider circle. Returns the corrected {x, z, hit}. Pure: the caller
// owns the position it passes in.
export function resolveJaguarCollision(pos, colliders, playerRadius = 0.45) {
  let { x, z } = pos;
  let hit = false;
  for (const c of colliders) {
    const dx = x - c.x;
    const dz = z - c.z;
    const d = Math.hypot(dx, dz);
    const min = c.r + playerRadius;
    if (d < min) {
      hit = true;
      if (d < 0.0001) {
        x = c.x + min;
      } else {
        x = c.x + (dx / d) * min;
        z = c.z + (dz / d) * min;
      }
    }
  }
  return { x, z, hit };
}

/* ------------------------------------------------------------------ */
/* Procedural rosette coat — original tile, painted in code.          */
/* Golden ground, dark rosettes (broken rings with a darker-gold     */
/* heart, the jaguar mark), small solid spots between. Toroidal      */
/* distances + mirrored repeat: no seams on any edge.                 */
/* ------------------------------------------------------------------ */

const coatCache = new Map();

export function jaguarCoatTexture(seed = 'aethelgard-jaguar') {
  if (coatCache.has(seed)) return coatCache.get(seed);
  const size = 256;
  const rand = mulberry32(hashString(seed));
  const rosettes = [];
  for (let i = 0; i < 64; i++) {
    rosettes.push({
      x: rand() * size,
      y: rand() * size,
      r: 13 + rand() * 15,
      rot: rand() * Math.PI * 2,
      petals: 5 + Math.floor(rand() * 3),
    });
  }
  const spots = [];
  for (let i = 0; i < 130; i++) {
    spots.push({ x: rand() * size, y: rand() * size, r: 2.5 + rand() * 4.5 });
  }
  const data = new Uint8Array(size * size * 4);
  const wrapD = (a, b) => {
    let d = Math.abs(a - b);
    if (d > size / 2) d = size - d;
    return d;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Golden ground with a soft mottle so it never reads flat.
      const mottle = Math.sin(x * 0.11 + y * 0.07) * 0.5
        + Math.sin(x * 0.031 - y * 0.053) * 0.5;
      let r = 196 + mottle * 16;
      let g = 138 + mottle * 12;
      let b = 62 + mottle * 7;
      for (const ros of rosettes) {
        const dx = wrapD(x, ros.x);
        const dy = wrapD(y, ros.y);
        const d = Math.hypot(dx, dy);
        if (d > ros.r) continue;
        const ang = Math.atan2(y - ros.y, x - ros.x) + ros.rot;
        // Broken ring: dark petals with gaps, darker-gold heart.
        const petal = 0.5 + 0.5 * Math.sin(ang * ros.petals);
        if (d > ros.r * 0.52 && petal > 0.32) {
          const edge = 1 - Math.abs(d - ros.r * 0.78) / (ros.r * 0.3);
          const k = clamp(edge, 0, 1) * 0.92;
          r = r * (1 - k) + 38 * k;
          g = g * (1 - k) + 26 * k;
          b = b * (1 - k) + 16 * k;
        } else if (d <= ros.r * 0.52) {
          r *= 0.82; g *= 0.78; b *= 0.8;
        }
      }
      for (const sp of spots) {
        const d = Math.hypot(wrapD(x, sp.x), wrapD(y, sp.y));
        if (d < sp.r) {
          const k = clamp(1 - d / sp.r, 0, 1) * 0.9;
          r = r * (1 - k) + 40 * k;
          g = g * (1 - k) + 28 * k;
          b = b * (1 - k) + 17 * k;
        }
      }
      const o = (y * size + x) * 4;
      data[o] = clamp(Math.round(r), 0, 255);
      data[o + 1] = clamp(Math.round(g), 0, 255);
      data[o + 2] = clamp(Math.round(b), 0, 255);
      data[o + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  coatCache.set(seed, tex);
  return tex;
}
