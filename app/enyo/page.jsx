'use client';

// ENYO — arena first-person shooter vs AI bots. Procedural world, real
// recorded sounds (see lib/enyo/sounds.js), zero network. Desktop:
// click to lock the mouse, WASD + mouse, click to fire. Mobile: left
// stick moves, right side drags to look, FIRE button.

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { buildGoldBulletMesh } from '../../lib/combat/projectile-wraps.js';
import { vitalsNow, vitalsDamage, vitalsRespawn } from '../../lib/vitals/bridge.js';
import { firstConnectedPad, isButtonPressed, GAMEPAD_BUTTONS } from '../../lib/gamepad.js';
import {
  WEAPONS,
  WEAPON_KEYS,
  weaponByKey,
  fireInterval,
  damageAt,
  applySpread,
  mulberry32,
  createBot,
  botThink,
  resolveBotShot,
  resolveBotMelee,
  meleeHit,
  damageBot,
  markBotAttacked,
  botName,
  KNIFE_RANGE,
  KNIFE_DAMAGE,
  BOT_HP,
  BOT_SKILLS,
  SKILL_KEYS,
  skillByKey,
  hasLineOfSight,
} from '@/lib/enyo-bots';
import {
  createLobby,
  lobbyTick,
  lobbySlots,
  lobbyShouldStart,
  winModeByKey,
  WIN_MODE_KEYS,
  MATCH_FOUND_BEAT_SECONDS,
  TIMED_MATCH_SECONDS,
  POINT_TARGET,
  matchEndFor,
} from '@/lib/enyo/matchmaking';
import { MAPS, mapByKey, buildObstacles, buildSpawns } from '@/lib/enyo/maps';
import {
  createAimState,
  setAimInput,
  setSprintHeld,
  setFiring,
  updateAim,
  moveSpeedScale,
  lookScale,
  spreadFor,
  fovFor,
  aimTapEnd,
  SPRINT_LOWER_Y,
  SPRINT_TILT,
} from '@/lib/enyo/aim';
import { buildEnyoDressing, botMaterials, weaponMaterials, obstacleMaterial, groundTexture, skyDome, applyBotWalk } from '@/lib/enyo/cgi';
import { enyoFighter, enyoTeamKey } from '@/lib/enyo/characters';
import { ENYO_WRAPS, enyoWrapMaterial } from '@/lib/enyo/wraps';
import { createEmbodimentScene } from '@/lib/characters/character-glb';
import BackpackHud from '@/components/backpack/BackpackHud';
import { fx, unlockFx, setFxEnabled, isFxEnabled } from '@/lib/fx';
import { createSoundEngine } from '@/lib/sound/engine';
import { SEED_PROFILES } from '@/lib/sound/seed-profiles';
import {
  ENYO_SOUND_PROFILES,
  ENYO_AMBIENT_ID,
  ENYO_STEP_STRIDE,
  KNIFE_SWING_ID,
  KNIFE_HIT_ID,
  shotProfileId,
  reloadProfileId,
  stepProfileId,
} from '@/lib/enyo/sounds';
import { supabase } from '@/lib/supabase';
import { grantAchievement } from '@/lib/achievements/award';
import AchievementBanner from '@/components/achievements/AchievementBanner';
import { AresBackdrop, AresButton, AresIcon, AresPanel, ARES } from '@/components/ares/ares-chrome';
import { recordSoulArrival } from '../../lib/land-of-the-dead/souls.js';

const TITLE = 'ENYO';
const EYE = 1.65;
const PLAYER_R = 0.45;
const WALK = 6;
const SPRINT = 9;
const JUMP_V = 7;
const GRAVITY = -20;
const RESPAWN_DELAY = 3;




// Circle (x,z,r) vs AABB push-out. Mutates pos. Returns true if pushed.
function collideCircle(pos, r, obstacles) {
  let pushed = false;
  for (const o of obstacles) {
    const hx = o.w / 2;
    const hz = o.d / 2;
    const cx = Math.max(o.x - hx, Math.min(pos.x, o.x + hx));
    const cz = Math.max(o.z - hz, Math.min(pos.z, o.z + hz));
    let dx = pos.x - cx;
    let dz = pos.z - cz;
    let d = Math.hypot(dx, dz);
    if (d < r) {
      if (d < 1e-6) {
        // Center inside the box: push along the smallest penetration axis.
        const px = hx + r - Math.abs(pos.x - o.x);
        const pz = hz + r - Math.abs(pos.z - o.z);
        if (px < pz) pos.x += pos.x >= o.x ? px : -px;
        else pos.z += pos.z >= o.z ? pz : -pz;
      } else {
        const push = (r - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
      pushed = true;
    }
  }
  // Arena bounds.
  const B = 56;
  pos.x = Math.max(-B, Math.min(B, pos.x));
  pos.z = Math.max(-B, Math.min(B, pos.z));
  return pushed;
}

// ---------------------------------------------------------------------------
// Sounds — real recordings through the shared sound engine (lib/sound),
// distance + stereo pan by source/listener position. The engine instance
// is created in createEngine below (one per deploy); profiles live in
// lib/enyo/sounds.js. (Sound round Dec 3, 2026 — replaces the old local
// procedural synth, which is gone: every event below routes through the
// engine or a lib/fx matched pair, never a flat blip.)
// ---------------------------------------------------------------------------

// (Ground texture moved to lib/enyo/cgi.js groundTexture — per-map CGI
// floors, round 2, 2026-11-28.)


// ---------------------------------------------------------------------------
// Engine — raw three.js FPS. Created on deploy, destroyed on exit.
// ---------------------------------------------------------------------------

// Closest approach of ray (origin + t*dir) to a vertical segment.
// Returns t along the ray, or Infinity on miss.
function rayHitBot(origin, dir, bx, bz, radius) {
  // Solve in 2D (xz) for the cylinder, then check height.
  const ox = origin.x - bx;
  const oz = origin.z - bz;
  const a = dir.x * dir.x + dir.z * dir.z;
  if (a < 1e-8) {
    // Looking straight up/down: check horizontal distance.
    const d = Math.hypot(ox, oz);
    if (d > radius) return Infinity;
    const t = (0.95 - origin.y) / dir.y;
    return t > 0 ? t : Infinity;
  }
  const b = 2 * (ox * dir.x + oz * dir.z);
  const c = ox * ox + oz * oz - radius * radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return Infinity;
  const sq = Math.sqrt(disc);
  let t = (-b - sq) / (2 * a);
  if (t < 0) t = (-b + sq) / (2 * a);
  if (t < 0) return Infinity;
  const y = origin.y + dir.y * t;
  if (y < -0.1 || y > 2.0) return Infinity;
  return t;
}

// Tactical soldier — plate carrier, combat helmet, pack, knee pads.
// Procedural, team-colored trim preserved, health-bar hook unchanged.
// Round 2 (2026-11-28): camo cloth, brushed armor, mottled skin from
// lib/enyo/cgi.js, and hip/shoulder pivots so the walk cycle can swing
// the limbs (see applyBotWalk in the bot loop). Same boxes, same sizes,
// same 0.55 r / 2.0 h hit cylinder — the look changes, the hitbox doesn't.
function makeBotMesh(team) {
  const g = new THREE.Group();
  // Fallback soldier: shown only until the roster character's GLB
  // lands, then hidden (see the bot loop). Health bar + team ring
  // hang off `g` directly so they survive the swap.
  const native = new THREE.Group();
  native.name = 'enyo-native-fallback';
  g.add(native);
  g.userData.native = native;
  const { armor, cloth, skin, trim: trimMat, trimHex: trim } = botMaterials(team);

  // Legs: thighs, knee pads, shins, boots — hung from hip pivots so
  // the walk cycle swings them. Pivot at the hip (y 0.84); the parts
  // keep their old world positions, now relative to the pivot.
  const limbs = {};
  const thighGeo = new THREE.BoxGeometry(0.22, 0.42, 0.24);
  const kneeGeo = new THREE.BoxGeometry(0.22, 0.16, 0.09);
  const shinGeo = new THREE.BoxGeometry(0.18, 0.4, 0.2);
  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.34);
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.16, 0.84, 0);
    const thigh = new THREE.Mesh(thighGeo, cloth);
    thigh.position.set(0, -0.22, 0);
    const knee = new THREE.Mesh(kneeGeo, armor);
    knee.position.set(0, -0.42, 0.1);
    const shin = new THREE.Mesh(shinGeo, cloth);
    shin.position.set(0, -0.62, 0);
    const boot = new THREE.Mesh(bootGeo, armor);
    boot.position.set(0, -0.77, 0.06);
    hip.add(thigh, knee, shin, boot);
    native.add(hip);
    limbs[s < 0 ? 'hipL' : 'hipR'] = hip;
  }

  // Torso: plate-carrier vest, front plate, trim belt, chest-rig pouches.
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.4), armor);
  vest.position.y = 1.05;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.06), cloth);
  plate.position.set(0, 1.08, 0.21);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.42), trimMat);
  belt.position.y = 0.78;
  native.add(vest, plate, belt);
  for (const s of [-1, 0, 1]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.08), cloth);
    pouch.position.set(s * 0.15, 0.98, 0.24);
    native.add(pouch);
  }

  // Backpack with trim stripe.
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.22), cloth);
  pack.position.set(0, 1.1, -0.3);
  const packStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.24), trimMat);
  packStripe.position.set(0, 1.28, -0.3);
  native.add(pack, packStripe);

  // Arms, shoulder pads with trim caps — hung from shoulder pivots
  // (y 1.3) for the walk cycle. Same world positions as before.
  const armGeo = new THREE.BoxGeometry(0.16, 0.5, 0.18);
  const padGeo = new THREE.SphereGeometry(0.17, 10, 8);
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.38, 1.3, 0);
    const arm = new THREE.Mesh(armGeo, cloth);
    arm.position.set(0, -0.25, 0);
    const pad = new THREE.Mesh(padGeo, armor);
    pad.position.set(0, 0.02, 0);
    pad.scale.y = 0.8;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.2), trimMat);
    cap.position.set(0, 0.14, 0);
    shoulder.add(arm, pad, cap);
    native.add(shoulder);
    limbs[s < 0 ? 'armL' : 'armR'] = shoulder;
  }
  g.userData.limbs = limbs;

  // Head: face, combat helmet, brim, visor goggles, NVG rail.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), skin);
  head.position.y = 1.62;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), armor);
  helmet.position.y = 1.66;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.05, 14), armor);
  brim.position.y = 1.66;
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.1),
    enyoWrapMaterial(ENYO_WRAPS.trim, { color: 0x2a2a2a, emissive: trim, emissiveIntensity: 1.4 })
  );
  visor.position.set(0, 1.62, 0.18);
  const nvg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.16), trimMat);
  nvg.position.set(0, 1.8, 0.16);
  native.add(head, helmet, brim, visor, nvg);

  // Floating health bar (sprite, always faces camera).
  const hc = document.createElement('canvas');
  hc.width = 64;
  hc.height = 10;
  const htex = new THREE.CanvasTexture(hc);
  const hb = new THREE.Sprite(new THREE.SpriteMaterial({ map: htex, depthWrite: false, transparent: true }));
  hb.scale.set(1.0, 0.16, 1);
  hb.position.y = 2.2;
  g.add(hb);
  g.userData.health = { canvas: hc, tex: htex };
  paintHealthBar(g, 1);
  return g;
}

function paintHealthBar(mesh, frac) {
  const { canvas, tex } = mesh.userData.health;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, 64, 10);
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillRect(0, 0, 64, 10);
  g.fillStyle = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#ffd700' : '#f87171';
  g.fillRect(2, 2, 60 * Math.max(0, frac), 6);
  // Return-fire tell: a bot that is shooting back at its attacker gets a
  // red frame on its health bar, so incoming fire reads as retaliation.
  if (mesh.userData.healthAlert) {
    g.strokeStyle = '#ef4444';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 62, 8);
  }
  tex.needsUpdate = true;
}

// First-person weapon viewmodel — detailed military-grade procedural builds.
// Gold Omega brand decal — canvas-drawn metallic gold Ω, engraved-medallion look.
// Shared texture; strategic placement per weapon (receiver side, stock, scope).
let _omegaTex = null;
function omegaTexture() {
  if (_omegaTex) return _omegaTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  const grad = x.createLinearGradient(0, 18, 0, 112);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.45, '#ffd700');
  grad.addColorStop(0.75, '#c9962e');
  grad.addColorStop(1, '#8a5a14');
  x.fillStyle = grad;
  x.font = '900 88px Georgia, "Times New Roman", serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.shadowColor = 'rgba(255, 200, 60, 0.8)';
  x.shadowBlur = 8;
  x.fillText('Ω', 64, 68);
  x.shadowBlur = 0;
  x.strokeStyle = '#e8b93c';
  x.lineWidth = 3;
  x.beginPath();
  x.arc(64, 64, 57, 0, Math.PI * 2);
  x.stroke();
  _omegaTex = new THREE.CanvasTexture(c);
  _omegaTex.anisotropy = 4;
  return _omegaTex;
}
function omegaDecal(size) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({
      map: omegaTexture(),
      transparent: true,
      opacity: 0.95,
      metalness: 0.9,
      roughness: 0.25,
      emissive: 0x664400,
      emissiveIntensity: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  // Faces -X (left side of the weapon, visible in first-person view).
  m.rotation.y = -Math.PI / 2;
  return m;
}

// First-person weapon viewmodel — detailed military-grade procedural builds.
// Per-weapon silhouette with rails, grips, mags, sights. Same muzzleZ outputs
// so ballistics/tracers are untouched. Round 2 (2026-11-28): brushed dark
// metal, stippled polymer, bright brushed steel from lib/enyo/cgi.js —
// the metal now reads as metal instead of flat grey.
function makeViewmodel(weaponKey) {
  const g = new THREE.Group();
  const { dark, poly, steel, gold } = weaponMaterials();
  const M = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cylZ = (r1, r2, len, seg) => {
    const geo = new THREE.CylinderGeometry(r1, r2, len, seg || 12);
    geo.rotateX(Math.PI / 2);
    return geo;
  };
  // See-through sights (Dec 3): an open-ended tube has no rear cap to read
  // as a black disc, and the lens is transparent glass — the target stays
  // visible through it. The shared cached dark/poly materials stay
  // untouched; the DoubleSide clones exist only so a tube interior still
  // reads as a tube from the inside.
  const cylZOpen = (r1, r2, len, seg) => {
    const geo = new THREE.CylinderGeometry(r1, r2, len, seg || 12, 1, true);
    geo.rotateX(Math.PI / 2);
    return geo;
  };
  const darkDS = dark.clone();
  darkDS.side = THREE.DoubleSide;
  const polyDS = poly.clone();
  polyDS.side = THREE.DoubleSide;

  let muzzleZ = -0.5;

  if (weaponKey === 'rifle') {
    // --- receiver ---
    g.add(M(box(0.09, 0.14, 0.42), dark, 0, 0, 0.02));
    // --- top Picatinny rail + ridges ---
    g.add(M(box(0.045, 0.025, 0.5), steel, 0, 0.085, -0.02));
    for (let i = 0; i < 9; i++) {
      g.add(M(box(0.05, 0.015, 0.02), steel, 0, 0.1, -0.24 + i * 0.055));
    }
    // --- handguard (octagonal) ---
    g.add(M(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 8).rotateX(Math.PI / 2), poly, 0, 0.01, -0.32));
    // --- barrel + muzzle brake ---
    g.add(M(cylZ(0.022, 0.022, 0.16), steel, 0, 0.01, -0.52));
    g.add(M(box(0.06, 0.06, 0.1), dark, 0, 0.01, -0.6));
    g.add(M(box(0.07, 0.02, 0.06), poly, 0, 0.01, -0.6));
    // --- front post + rear peep sights (peep is a ring, not a solid box,
    // so the target stays visible through it while aiming) ---
    g.add(M(box(0.015, 0.05, 0.015), dark, 0, 0.125, -0.42));
    g.add(M(new THREE.TorusGeometry(0.022, 0.006, 8, 24), dark, 0, 0.12, 0.16));
    // --- charging handle ---
    g.add(M(box(0.07, 0.02, 0.04), steel, 0, 0.08, 0.22));
    // --- ejection port (right side) ---
    g.add(M(box(0.005, 0.05, 0.12), poly, 0.046, 0.01, 0.0));
    // --- curved 30-round magazine (3 segments) ---
    const mag1 = M(box(0.055, 0.1, 0.09), poly, 0, -0.11, -0.02); mag1.rotation.x = 0.15;
    const mag2 = M(box(0.055, 0.1, 0.09), poly, 0, -0.19, 0.0); mag2.rotation.x = 0.3;
    const mag3 = M(box(0.055, 0.09, 0.09), poly, 0, -0.26, 0.03); mag3.rotation.x = 0.45;
    g.add(mag1, mag2, mag3);
    // --- pistol grip + trigger guard + trigger ---
    const grip = M(box(0.06, 0.16, 0.08), poly, 0, -0.13, 0.14); grip.rotation.x = 0.35;
    g.add(grip);
    g.add(M(box(0.02, 0.02, 0.12), dark, 0, -0.085, 0.06));
    g.add(M(box(0.015, 0.05, 0.02), steel, 0, -0.07, 0.05));
    // --- foregrip ---
    const fg = M(box(0.05, 0.14, 0.06), poly, 0, -0.11, -0.3); fg.rotation.x = -0.1;
    g.add(fg);
    // --- telescoping stock: buffer tube, body, buttpad, gold buttplate pin ---
    g.add(M(cylZ(0.025, 0.025, 0.18), steel, 0, 0.0, 0.3));
    g.add(M(box(0.07, 0.12, 0.22), poly, 0, -0.01, 0.38));
    g.add(M(box(0.075, 0.14, 0.03), dark, 0, -0.01, 0.49));
    g.add(M(box(0.075, 0.02, 0.02), gold, 0, 0.045, 0.38));
    // --- gold Omega: receiver left (manufacturer mark) + stock ---
    const d1 = omegaDecal(0.085); d1.position.set(-0.0465, 0.0, 0.02); g.add(d1);
    const d2 = omegaDecal(0.05); d2.position.set(-0.0365, -0.01, 0.38); g.add(d2);
    muzzleZ = -0.62;
  } else if (weaponKey === 'smg') {
    // --- receiver ---
    g.add(M(box(0.08, 0.12, 0.34), dark, 0, 0, 0.05));
    // --- top rail ---
    g.add(M(box(0.04, 0.02, 0.36), steel, 0, 0.07, 0.03));
    for (let i = 0; i < 7; i++) {
      g.add(M(box(0.045, 0.012, 0.018), steel, 0, 0.082, -0.12 + i * 0.05));
    }
    // --- red-dot sight: open tube + transparent glass lens + tiny red dot ---
    // The old opaque 0xff2222 disc at the rear of a capped tube was the solid
    // red disc Merlin saw hiding the target; the tube is open-ended now and
    // the lens is glass, so the target shows through it.
    g.add(M(cylZOpen(0.03, 0.03, 0.1), darkDS, 0, 0.115, 0.02));
    g.add(M(cylZ(0.024, 0.024, 0.005), new THREE.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.15, depthWrite: false }), 0, 0.115, 0.068));
    g.add(M(cylZ(0.003, 0.003, 0.002), new THREE.MeshBasicMaterial({ color: 0xff3333 }), 0, 0.115, 0.068));
    g.add(M(box(0.02, 0.04, 0.06), dark, 0, 0.09, 0.02));
    // --- suppressor ---
    g.add(M(cylZ(0.035, 0.035, 0.22), dark, 0, 0.0, -0.28));
    g.add(M(new THREE.TorusGeometry(0.035, 0.008, 8, 16), steel, 0, 0.0, -0.2));
    g.add(M(new THREE.TorusGeometry(0.035, 0.008, 8, 16), steel, 0, 0.0, -0.34));
    // --- extended stick magazine ---
    const smag = M(box(0.05, 0.26, 0.07), poly, 0, -0.18, 0.02); smag.rotation.x = 0.12;
    g.add(smag);
    g.add(M(box(0.055, 0.03, 0.075), dark, 0, -0.305, 0.035));
    // --- grip + trigger ---
    const sgrip = M(box(0.055, 0.14, 0.07), poly, 0, -0.12, 0.16); sgrip.rotation.x = 0.3;
    g.add(sgrip);
    g.add(M(box(0.015, 0.02, 0.1), dark, 0, -0.07, 0.1));
    // --- vertical foregrip ---
    g.add(M(box(0.045, 0.12, 0.05), poly, 0, -0.1, -0.12));
    // --- wire stock: two rods + buttplate ---
    g.add(M(cylZ(0.012, 0.012, 0.2), steel, -0.025, 0.01, 0.3));
    g.add(M(cylZ(0.012, 0.012, 0.2), steel, 0.025, 0.01, 0.3));
    g.add(M(box(0.08, 0.13, 0.025), poly, 0, 0.0, 0.4));
    g.add(M(box(0.02, 0.02, 0.02), gold, 0, 0.05, 0.4));
    // --- gold Omega: receiver left + mag well ---
    const d1 = omegaDecal(0.075); d1.position.set(-0.0415, 0.0, 0.05); g.add(d1);
    const d2 = omegaDecal(0.045); d2.position.set(-0.0265, -0.14, 0.02); d2.rotation.y = -Math.PI / 2; g.add(d2);
    muzzleZ = -0.47;
  } else if (weaponKey === 'marksman') {
    // --- sniper: receiver ---
    g.add(M(box(0.09, 0.13, 0.4), dark, 0, 0, 0.1));
    // --- heavy barrel + fluting rings + muzzle brake ---
    g.add(M(cylZ(0.02, 0.02, 0.75), steel, 0, 0.01, -0.475));
    for (const rz of [-0.3, -0.45, -0.6]) {
      g.add(M(new THREE.TorusGeometry(0.021, 0.006, 8, 16), dark, 0, 0.01, rz));
    }
    g.add(M(cylZ(0.035, 0.035, 0.12), dark, 0, 0.01, -0.87));
    g.add(M(box(0.075, 0.02, 0.08), poly, 0, 0.01, -0.87));
    // --- scope: mounts, open tube, objective bell, ocular, turrets, sunshade ---
    // Same bug class as the SMG: the old opaque ocular disc behind a capped
    // tube hid the target. Open tubes + transparent glass lens + thin
    // crosshair bars only, so the target stays visible through the scope.
    g.add(M(box(0.03, 0.05, 0.04), steel, 0, 0.1, -0.05));
    g.add(M(box(0.03, 0.05, 0.04), steel, 0, 0.1, 0.15));
    g.add(M(cylZOpen(0.04, 0.04, 0.3), darkDS, 0, 0.145, 0.05));
    g.add(M(cylZOpen(0.055, 0.045, 0.1), darkDS, 0, 0.145, -0.14));
    g.add(M(cylZOpen(0.035, 0.04, 0.08), polyDS, 0, 0.145, 0.23));
    g.add(M(cylZ(0.05, 0.05, 0.015), new THREE.MeshBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.12, depthWrite: false }), 0, 0.145, 0.272));
    g.add(M(box(0.085, 0.002, 0.001), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }), 0, 0.145, 0.272));
    g.add(M(box(0.002, 0.085, 0.001), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }), 0, 0.145, 0.272));
    g.add(M(box(0.03, 0.04, 0.03), steel, 0, 0.2, 0.05)); // elevation turret
    const wt = M(cylZ(0.02, 0.02, 0.03), steel, 0.055, 0.145, 0.05); wt.rotation.z = Math.PI / 2; g.add(wt); // windage
    g.add(M(box(0.025, 0.02, 0.025), gold, 0, 0.222, 0.05)); // gold turret cap
    // --- bolt handle (right side) ---
    const bolt = M(cylZ(0.012, 0.012, 0.06), steel, 0.07, 0.03, 0.12); bolt.rotation.z = Math.PI / 2;
    g.add(bolt);
    g.add(M(new THREE.SphereGeometry(0.02, 10, 8), poly, 0.105, 0.03, 0.12));
    // --- bipod: two angled legs + feet ---
    for (const s of [-1, 1]) {
      const leg = M(box(0.03, 0.22, 0.03), steel, s * 0.06, -0.14, -0.5);
      leg.rotation.z = s * 0.35;
      g.add(leg);
      g.add(M(box(0.05, 0.03, 0.08), poly, s * 0.1, -0.245, -0.5));
    }
    // --- precision stock: body, cheek riser, buttpad ---
    g.add(M(box(0.075, 0.11, 0.3), poly, 0, -0.02, 0.36));
    g.add(M(box(0.06, 0.05, 0.16), dark, 0, 0.055, 0.36));
    g.add(M(box(0.08, 0.13, 0.03), dark, 0, -0.02, 0.51));
    // --- magazine ---
    g.add(M(box(0.06, 0.1, 0.1), poly, 0, -0.11, 0.05));
    // --- trigger ---
    g.add(M(box(0.015, 0.05, 0.02), steel, 0, -0.075, 0.14));
    // --- gold Omega: receiver left + scope tube left ---
    const d1 = omegaDecal(0.085); d1.position.set(-0.0465, 0.0, 0.1); g.add(d1);
    const d2 = omegaDecal(0.055); d2.position.set(-0.0415, 0.145, 0.05); g.add(d2);
    muzzleZ = -0.92;
  } else {
    // --- knife: grip, guard, steel blade, clipped tip ---
    const grip = M(box(0.03, 0.11, 0.035), dark, 0, -0.06, 0.12); grip.rotation.x = 0.15;
    g.add(grip);
    g.add(M(box(0.055, 0.02, 0.04), steel, 0, -0.005, 0.06)); // guard
    g.add(M(box(0.035, 0.008, 0.26), steel, 0, 0.01, -0.09)); // blade
    const tip = M(box(0.035, 0.008, 0.07), steel, 0, 0.01, -0.245); tip.rotation.y = 0.5;
    g.add(tip); // clipped point
    // --- gold Omega: handle left ---
    const d1 = omegaDecal(0.025); d1.position.set(-0.0165, -0.06, 0.12); g.add(d1);
    muzzleZ = -0.35;
  }

  // Muzzle flash quad + light (localized glow only).
  const flashTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,240,200,1)');
    gr.addColorStop(0.4, 'rgba(255,180,80,0.8)');
    gr.addColorStop(1, 'rgba(255,120,20,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const flash = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: flashTex, transparent: true, depthWrite: false, opacity: 0 })
  );
  flash.scale.set(0.45, 0.45, 1);
  flash.position.set(0, 0.02, muzzleZ);
  const flashLight = new THREE.PointLight(0xffc873, 0, 7);
  flashLight.position.set(0, 0.1, muzzleZ);
  g.add(flash, flashLight);

  g.position.set(0.28, -0.26, -0.5);
  // ADS poses (ADS round Dec 3): hipPose is the rest the gun returns to;
  // aimPose centers the weapon's sight line on the camera axis (x 0, y
  // minus the sight height, closer in z). Sight heights from the builds
  // above: rifle iron sights 0.125, SMG red-dot 0.115, marksman scope 0.145.
  const sightY = weaponKey === 'marksman' ? 0.145 : weaponKey === 'smg' ? 0.115 : 0.125;
  g.userData = {
    flash,
    flashLight,
    muzzleZ,
    flashT: 0,
    hipPose: { x: 0.28, y: -0.26, z: -0.5 },
    aimPose: { x: 0, y: -sightY, z: -0.42 },
  };
  return g;
}
function createEngine(canvas, cfg, cb) {
  const rng = mulberry32((Math.random() * 1e9) | 0);
  const map = mapByKey(cfg.mapKey);
  const reduced = !!cfg.reduced;
  const isTouch = !!cfg.isTouch;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
  // in place; a loss that stays gone surfaces the FEED LOST fallback,
  // and loop() below freezes while the context is lost.
  const contextGuard = guardCanvasContext(canvas, { label: 'ENYO' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(map.sky);
  scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);
  // Gradient sky dome (round 2): the flat background colour stays as a
  // fallback behind it. No new lights — the dome is unlit.
  scene.add(skyDome(map));

  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 400);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  // Light.
  scene.add(new THREE.HemisphereLight(map.hemiSky, map.hemiGround, 0.9));
  const sun = new THREE.DirectionalLight(map.sun, 1.6);
  sun.position.set(30, 50, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -60;
  sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 60;
  sun.shadow.camera.bottom = -60;
  scene.add(sun);

  // Ground — per-map CGI floor (round 2): flagstones in the plaza,
  // asphalt with lane paint in the depot, dune sand in the hollow.
  // Same 240 m plane, same repeat, same roughness.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: groundTexture(map), roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Obstacles: logic AABBs + meshes. Round 2: the flat style colours
  // now carry a texture that belongs to the style (stone speckle,
  // corrugated containers, warm canyon rock) — same colours, same
  // roughness, same geometry, same AABBs.
  const obstacles = buildObstacles(map.key, map.seed);
  const wallMeshes = [];
  const matFor = (c) => obstacleMaterial(c);
  for (const o of obstacles) {
    let mesh;
    if (o.c === 'rock') {
      mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), matFor(o.c));
      mesh.scale.set(o.w, o.h, o.d);
      mesh.rotation.y = rng() * Math.PI;
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), matFor(o.c));
    }
    mesh.position.set(o.x, o.h / 2, o.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    wallMeshes.push(mesh);
    // Neon strips on depot pylons / containers (localized glow).
    if (map.neon && (o.c === 'neonPylon' || o.c === 'containerA' || o.c === 'containerB')) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(o.w, 0.3), 0.12, Math.min(o.d, 0.3)),
        enyoWrapMaterial(ENYO_WRAPS.neonPylon, {
          color: 0x3a3a3a,
          emissive: o.c === 'containerB' ? 0xff2fb3 : 0x00e5ff,
          emissiveIntensity: 2.2,
        })
      );
      strip.position.set(o.x, o.h + 0.1, o.z);
      scene.add(strip);
    }
  }

  // War dressing (2026-11-15 CGI upgrade): the goddess monument,
  // banners, racks, shields, braziers, smoke, embers, ravens — visual
  // only, anchored to the obstacles above, no new colliders.
  const dressing = buildEnyoDressing(scene, map, obstacles, map.seed);

  const spawns = buildSpawns();
  const mode = cfg.mode; // 'tdm' | 'ffa'
  // Win mode (Dec 4 PvP round): 'timed' ends on the clock only,
  // 'points' ends on the target only — the old game applied both.
  const winMode = cfg.winMode || 'timed';
  const pointTarget = cfg.pointTarget || POINT_TARGET;
  const timedSeconds = cfg.timedSeconds || TIMED_MATCH_SECONDS;
  const playerTeam = mode === 'tdm' ? 'blue' : 'you';
  const diffKey = cfg.diffKey || 'regular';

  // Patrol waypoints for wandering bots: a ring plus mid-map, filtered so no
  // point sits inside a tall obstacle.
  const waypoints = [];
  {
    const cand = [{ x: 0, z: 0 }];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      cand.push({ x: Math.cos(a) * 30, z: Math.sin(a) * 30 });
    }
    for (const p of cand) {
      let clear = Math.abs(p.x) < 52 && Math.abs(p.z) < 52;
      for (const o of obstacles) {
        if (o.h > 1.4 && Math.abs(p.x - o.x) < o.w / 2 + 1.5 && Math.abs(p.z - o.z) < o.d / 2 + 1.5) {
          clear = false;
          break;
        }
      }
      if (clear) waypoints.push(p);
    }
    if (waypoints.length === 0) waypoints.push({ x: 0, z: 0 });
  }

  // --- player state ---------------------------------------------------------
  const player = {
    pos: new THREE.Vector3(0, EYE, 46),
    vel: new THREE.Vector3(),
    vy: 0,
    grounded: true,
    yaw: 0, // face north (-z), toward the enemy side
    pitch: 0,
    alive: true,
    respawnT: 0,
    protectT: 0,
    kills: 0,
    deaths: 0,
    shots: 0,
    hits: 0,
    weaponKey: 'rifle',
    mag: WEAPONS.rifle.magSize,
    reserve: WEAPONS.rifle.reserveAmmo,
    reloading: false,
    reloadT: 0,
    switchT: 0,
    firing: false,
    triggerHeld: false,
    shake: 0,
    bobT: 0,
  };

  // --- bots: OUR characters (Merlin, Dec 23 2026) -------------------------
  // The five AI slots are roster characters embodied as their real
  // GLBs; the procedural soldier is only the load fallback, hidden
  // the moment the model lands. Team ring + health bar stay on top
  // so sides read at a glance. Free-for-all gives every fighter its
  // own team key, so the AI targets each other too — not just you.
  const bots = [];
  const botMeshes = new Map();
  const botHandles = new Map();
  const embodimentScene = createEmbodimentScene({ maxLiveGlb: 5 });
  const mkBot = (id, side, spawn) => {
    const team = enyoTeamKey(mode, id, side);
    const b = createBot(id, team, spawn, diffKey);
    const fighter = enyoFighter(id);
    b.name = fighter.name;
    b.characterId = fighter.characterId;
    const mesh = makeBotMesh(side);
    mesh.position.set(spawn.x, 0, spawn.z);
    // Team ring at the feet, wrapped, tinted by side.
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 28),
      enyoWrapMaterial(ENYO_WRAPS.trim, {
        color: side === 'blue' ? 0x3b82f6 : 0xef4444,
        emissive: side === 'blue' ? 0x3b82f6 : 0xef4444,
        emissiveIntensity: 0.7,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    mesh.add(ring);
    // The character itself.
    const handle = embodimentScene.attach({
      characterId: fighter.characterId,
      procSize: { x: 0.9, y: 1.9, z: 0.6 },
      slotKey: `enyo-${id}`,
      stance: 'guard',
    });
    if (handle) {
      mesh.add(handle.group);
      botHandles.set(id, handle);
    }
    scene.add(mesh);
    bots.push(b);
    botMeshes.set(id, mesh);
  };
  if (mode === 'tdm') {
    mkBot(0, 'blue', spawns.blue[1]);
    mkBot(1, 'blue', spawns.blue[2]);
    mkBot(2, 'red', spawns.red[0]);
    mkBot(3, 'red', spawns.red[1]);
    mkBot(4, 'red', spawns.red[2]);
  } else {
    const all = [...spawns.blue, ...spawns.red];
    for (let i = 0; i < 5; i++) mkBot(i, i % 2 ? 'blue' : 'red', all[i % all.length]);
  }

  // --- scores / timer ---------------------------------------------------------
  let blueScore = 0;
  let redScore = 0;
  // Point mode has no clock — timeLeft stays Infinity and the timer
  // block below never runs for it.
  let timeLeft = winMode === 'timed' ? timedSeconds : Infinity;
  let over = false;
  let result = null;

  // --- viewmodel --------------------------------------------------------------
  let vm = makeViewmodel(player.weaponKey);
  camera.add(vm);

  // --- tracers / impacts ------------------------------------------------------
  // Tracer streaks: a short THICK mesh streak, not a 1px line — the old
  // THREE.Line at 0.09s was nearly invisible on a phone. Ballistics
  // are untouched: the streak spans the full path instantly and only
  // shows where the shot went; damage still lands in fire().
  // (vfx: the visual tracer/impact list. Named vfx — NOT fx — so it
  // never shadows the imported lib/fx object: before Dec 3 it was
  // called `fx` and every fx.shoot / fx.hit / fx.death / fx.gameWin
  // call inside createEngine threw, so player shots never landed.)
  const vfx = [];
  function addTracer(from, to, color = 0xffe08a) {
    // Every Enyo gun (rifle/SMG/marksman + bots) shoots a reflective
    // metallic-gold bullet; the streak is only its trail.
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = Math.max(dir.length(), 0.1);
    const unit = dir.clone().normalize();
    const group = new THREE.Group();
    const trail = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.045, len),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
    );
    trail.position.copy(from).addScaledVector(dir, 0.5);
    trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), unit);
    const slug = buildGoldBulletMesh(THREE, { radius: 0.04, length: 0.5, transparent: true });
    slug.position.copy(to).addScaledVector(unit, -0.25);
    slug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), unit);
    group.add(trail, slug);
    scene.add(group);
    vfx.push({ obj: group, t: 0, life: 0.32, kind: 'streak' });
  }
  function addImpact(p, color = 0xffcc88) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
    );
    s.position.copy(p);
    scene.add(s);
    vfx.push({ obj: s, t: 0, life: 0.25, kind: 'pop' });
  }
  // Takedown burst: a small scatter of pops where a combatant falls, so a
  // kill reads at a glance instead of the figure just vanishing.
  function addDeathBurst(p, color = 0xff8888) {
    for (let i = 0; i < 6; i++) {
      const q = p.clone();
      q.x += (rng() - 0.5) * 1.1;
      q.y += rng() * 1.2;
      q.z += (rng() - 0.5) * 1.1;
      addImpact(q, color);
    }
  }

  // Sounds (Dec 3, 2026): real recordings through the shared engine.
  // Distance falloff + stereo pan come from the source/listener
  // positions on every call — near is loud, far is quiet, past the
  // profile's earshot the engine reports 'too-far' and plays nothing.
  const sound = createSoundEngine({ profiles: [...SEED_PROFILES, ...ENYO_SOUND_PROFILES] });
  sound.setMuted(!isFxEnabled()); // one mute: the launcher FX setting
  const listenerPos = () => ({ x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw });
  const playerPos = () => ({ x: player.pos.x, y: player.pos.y, z: player.pos.z });
  // Sound log: last 50 plays, for the headless probe and phone
  // debugging (window.__enyoSound). Entries: { id, played, reason, dist }.
  const soundLog = [];
  function sfx(id, sourcePos) {
    const from = sourcePos || playerPos();
    const dist = Math.hypot(from.x - player.pos.x, (from.y || 0) - player.pos.y, from.z - player.pos.z);
    const res = sound.playSound(id, null, from, listenerPos());
    soundLog.push({ id, played: res.played, reason: res.reason, dist: Math.round(dist * 10) / 10 });
    if (soundLog.length > 50) soundLog.shift();
    return res;
  }
  function sfxUi(id) {
    const res = sound.playSound(id, null, null, null);
    soundLog.push({ id, played: res.played, reason: res.reason, dist: null });
    if (soundLog.length > 50) soundLog.shift();
    return res;
  }
  if (typeof window !== 'undefined') window.__enyoSound = { engine: sound, log: soundLog };
  const raycaster = new THREE.Raycaster();
  const tmpDir = new THREE.Vector3();

  // --- input ------------------------------------------------------------------
  const keys = new Set();
  let pointerLocked = false;
  let paused = false;

  // ADS + sprint stance (ADS round Dec 3): pure rules in lib/enyo/aim.js.
  const aim = createAimState();
  let lastAiming = false;
  let lastAimHeld = false;

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys.add(k);
    if (k === 'r') startReload();
    if (k === '1') switchWeapon('rifle');
    if (k === '2') switchWeapon('smg');
    if (k === '3') switchWeapon('marksman');
    if (k === '4') switchWeapon('knife');
  }
  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }
  function onMouseMove(e) {
    if (!pointerLocked || paused || over) return;
    const sens = 0.0022 * lookScale(aim); // ADS steadies the look
    player.yaw -= e.movementX * sens;
    player.pitch -= e.movementY * sens;
    player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch));
  }
  function onMouseDown(e) {
    if (e.button === 2) {
      // Right mouse: hold to aim down sights (ADS round Dec 3).
      // The knife has no sight — aiming with it equipped is a no-op.
      if (pointerLocked && !paused && !over && player.alive && !weaponByKey(player.weaponKey).melee) setAimInput(aim, true);
      return;
    }
    if (e.button !== 0) return;
    if (!pointerLocked && !isTouch) {
      canvas.requestPointerLock?.();
      return;
    }
    if (paused || over) return;
    const w = weaponByKey(player.weaponKey);
    if (w.auto) {
      player.firing = true;
    } else {
      tryFire(); // semi: one shot per click
    }
    player.triggerHeld = true;
  }
  function onMouseUp(e) {
    if (e.button === 2) {
      setAimInput(aim, false);
      return;
    }
    if (e.button !== 0) return;
    player.firing = false;
    player.triggerHeld = false;
  }
  function onLockChange() {
    pointerLocked = document.pointerLockElement === canvas;
    if (!pointerLocked && !isTouch && !over && started) {
      paused = true;
      setAimInput(aim, false); // losing the lock drops the aim
      cb.paused(true);
    } else if (pointerLocked) {
      paused = false;
      cb.paused(false);
    }
  }

  // Touch controls.
  const touches = new Map(); // id -> {role, ox, oy, x, y}
  const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  function touchPos(t) {
    const r = canvas.getBoundingClientRect();
    return { x: t.clientX - r.left, y: t.clientY - r.top, w: r.width, h: r.height };
  }
  function onTouchStart(e) {
    if (paused || over) return;
    for (const t of e.changedTouches) {
      const p = touchPos(t);
      if (p.x < p.w * 0.45 && p.y > p.h * 0.45 && !joy.active) {
        joy.active = true;
        joy.id = t.identifier;
        joy.ox = p.x;
        joy.oy = p.y;
        joy.dx = 0;
        joy.dy = 0;
        touches.set(t.identifier, { role: 'joy' });
      } else if (![...touches.values()].some((v) => v.role === 'look')) {
        touches.set(t.identifier, { role: 'look', x: p.x, y: p.y });
      }
    }
    if (e.cancelable) e.preventDefault();
    cb.touchUI(true);
  }
  function onTouchMove(e) {
    for (const t of e.changedTouches) {
      const info = touches.get(t.identifier);
      if (!info) continue;
      const p = touchPos(t);
      if (info.role === 'joy') {
        let dx = p.x - joy.ox;
        let dy = p.y - joy.oy;
        const d = Math.hypot(dx, dy);
        const max = 60;
        if (d > max) {
          dx = (dx / d) * max;
          dy = (dy / d) * max;
        }
        joy.dx = dx / max;
        joy.dy = dy / max;
      } else if (info.role === 'look') {
        const sens = 0.0048 * lookScale(aim); // ADS steadies the look
        player.yaw -= (p.x - info.x) * sens;
        player.pitch -= (p.y - info.y) * sens;
        player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch));
        info.x = p.x;
        info.y = p.y;
      }
    }
    if (e.cancelable) e.preventDefault();
  }
  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      const info = touches.get(t.identifier);
      if (info && info.role === 'joy') {
        joy.active = false;
        joy.id = null;
        joy.dx = 0;
        joy.dy = 0;
      }
      touches.delete(t.identifier);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  document.addEventListener('pointerlockchange', onLockChange);
  // Right-click aims — never let the browser menu pop over the arena.
  const onContextMenu = (e) => e.preventDefault();
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd);
  canvas.addEventListener('touchcancel', onTouchEnd);

  // --- weapons ----------------------------------------------------------------
  function switchWeapon(key) {
    if (!WEAPON_KEYS.includes(key) || key === player.weaponKey || player.reloading) return;
    player.weaponKey = key;
    const w = weaponByKey(key);
    // The knife has no sight: drawing it drops ADS (Dec 4 PvP round).
    if (w.melee) setAimInput(aim, false);
    player.mag = w.magSize;
    player.reserve = w.reserveAmmo;
    player.switchT = 0.35;
    player.firing = false;
    camera.remove(vm);
    vm = makeViewmodel(key);
    camera.add(vm);
    sfx('enyo-weapon-switch', playerPos());
    cb.hud(snapshotHud());
  }
  function startReload() {
    const w = weaponByKey(player.weaponKey);
    if (player.reloading || player.mag >= w.magSize || player.reserve <= 0 || !player.alive) return;
    player.reloading = true;
    player.reloadT = w.reloadTime;
    player.firing = false;
    sfx(reloadProfileId(player.weaponKey), playerPos());
  }
  function finishReload() {
    const w = weaponByKey(player.weaponKey);
    const need = w.magSize - player.mag;
    const take = Math.min(need, player.reserve);
    player.mag += take;
    player.reserve -= take;
    player.reloading = false;
    cb.hud(snapshotHud());
  }

  function muzzleWorld() {
    const v = new THREE.Vector3(0, 0.02, vm.userData.muzzleZ);
    return vm.localToWorld(v);
  }

  function tryFire() {
    if (!player.alive || over || paused) return;
    const w = weaponByKey(player.weaponKey);
    if (w.melee) return tryMelee();
    if (player.reloading || player.switchT > 0) return;
    if (player.mag <= 0) {
      sfx('enyo-empty-click', playerPos());
      startReload();
      return;
    }
    player.mag -= 1;
    player.shots += 1;
    sfx(shotProfileId(player.weaponKey), playerPos());
    fx.pulse([12]); // haptic only — the sound is the real recording now

    const moving =
      keys.has('w') || keys.has('a') || keys.has('s') || keys.has('d') || joy.active;
    const spread = spreadFor(w, moving, aim.aiming);
    camera.getWorldDirection(tmpDir);
    const dir = applySpread({ x: tmpDir.x, y: tmpDir.y, z: tmpDir.z }, spread, rng);
    const origin = camera.position.clone();

    // Walls first.
    raycaster.set(origin, new THREE.Vector3(dir.x, dir.y, dir.z));
    raycaster.far = 200;
    const wallHits = raycaster.intersectObjects(wallMeshes, false);
    const wallDist = wallHits.length ? wallHits[0].distance : Infinity;
    const wallPoint = wallHits.length ? wallHits[0].point : null;

    // Bots.
    let bestT = wallDist;
    let bestBot = null;
    for (const b of bots) {
      if (!b.alive) continue;
      const t = rayHitBot(origin, dir, b.pos.x, b.pos.z, 0.55);
      if (t < bestT) {
        bestT = t;
        bestBot = b;
      }
    }

    const from = muzzleWorld();
    if (bestBot) {
      const dmg = damageAt(w, bestT);
      player.hits += 1;
      const killed = damageBot(bestBot, dmg);
      // Return fire: a bot you shoot answers back at you (lib/enyo-bots).
      if (!killed) markBotAttacked(bestBot, 'player');
      paintHealthBar(botMeshes.get(bestBot.id), bestBot.hp / BOT_HP);
      const to = new THREE.Vector3(
        bestBot.pos.x, 1.1, bestBot.pos.z
      );
      addTracer(from, to);
      addImpact(to, 0xff8888);
      cb.hitmarker(killed);
      if (killed) {
        player.kills += 1;
        addDeathBurst(to);
        if (mode === 'tdm') {
          if (bestBot.team === 'red') blueScore += 1;
          else redScore += 1;
        }
        sfxUi('enyo-kill-confirm');
        cb.feed(`You eliminated ${bestBot.name}`);
        const mesh = botMeshes.get(bestBot.id);
        if (mesh) mesh.visible = false;
      } else {
        sfxUi('enyo-hitmarker');
      }
    } else {
      const to = wallPoint || origin.clone().add(new THREE.Vector3(dir.x, dir.y, dir.z).multiplyScalar(120));
      addTracer(from, to);
      if (wallPoint) addImpact(wallPoint);
    }

    // Recoil + shake (shake off under reduced motion).
    player.pitch = Math.min(1.45, player.pitch + w.recoilKick);
    player.yaw += (rng() - 0.5) * w.recoilKick * 0.6;
    if (!reduced) player.shake = Math.min(1, player.shake + 0.25);
    vm.userData.flashT = 0.06;
    vm.userData.flash.material.opacity = 1;
    vm.userData.flashLight.intensity = 9;
    // Kick back from the current rest pose (hip or ADS-blended).
    const restZ = vm.userData.hipPose.z + (vm.userData.aimPose.z - vm.userData.hipPose.z) * aim.blend;
    vm.position.z = restZ + 0.06;

    cb.hud(snapshotHud());
    checkWin();
  }

  // --- knife (Dec 4 PvP round): FIRE swings the blade. Short range
  // (~2 m), high damage, no ammo, no sight, no recoil — a swing is a
  // swing, so it counts as a shot and a connect counts as a hit.
  function tryMelee() {
    if (!player.alive || over || paused) return;
    if (player.reloading || player.switchT > 0) return;
    player.shots += 1;
    sfx(KNIFE_SWING_ID, playerPos());
    fx.pulse([12]); // haptic only — the sound is the swing now
    // Nearest alive bot inside knife range and inside the forward cone.
    camera.getWorldDirection(tmpDir);
    let best = null;
    let bestD = Infinity;
    for (const b of bots) {
      if (!b.alive) continue;
      const dx = b.pos.x - player.pos.x;
      const dz = b.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > KNIFE_RANGE || d >= bestD) continue;
      const dot = (tmpDir.x * dx + tmpDir.z * dz) / (d || 1);
      if (!meleeHit(d, dot)) continue;
      bestD = d;
      best = b;
    }
    if (!best) {
      cb.hud(snapshotHud());
      return; // whiff — the swing sound is the only tell
    }
    player.hits += 1;
    const killed = damageBot(best, KNIFE_DAMAGE);
    // Return fire: a bot you cut answers back at you (lib/enyo-bots).
    if (!killed) markBotAttacked(best, 'player');
    paintHealthBar(botMeshes.get(best.id), best.hp / BOT_HP);
    const to = new THREE.Vector3(best.pos.x, 1.1, best.pos.z);
    addImpact(to, 0xff8888);
    sfx(KNIFE_HIT_ID, playerPos());
    cb.hitmarker(killed);
    if (killed) {
      player.kills += 1;
      addDeathBurst(to);
      if (mode === 'tdm') {
        if (best.team === 'red') blueScore += 1;
        else redScore += 1;
      }
      sfxUi('enyo-kill-confirm');
      cb.feed(`You cut down ${best.name}`);
      const mesh = botMeshes.get(best.id);
      if (mesh) mesh.visible = false;
    } else {
      sfxUi('enyo-hitmarker');
    }
    // A small viewmodel swipe — no recoil, a blade has no kick.
    const restZ = vm.userData.hipPose.z + (vm.userData.aimPose.z - vm.userData.hipPose.z) * aim.blend;
    vm.position.z = restZ + 0.04;
    cb.hud(snapshotHud());
    checkWin();
  }

  // --- bot combat ---------------------------------------------------------------
  function botFireAt(bot, target, dist) {
    const w = weaponByKey(bot.weaponKey);
    // True line of sight: tall obstacles block the shot entirely.
    if (!hasLineOfSight({ x: bot.pos.x, z: bot.pos.z }, { x: target.pos.x, z: target.pos.z }, obstacles)) return;
    const res = resolveBotShot(dist, w, rng, bot.skillKey);
    // Bot gunfire, heard through the distance renderer: near is loud,
    // far is quiet, past the weapon's earshot it plays nothing.
    sfx(shotProfileId(bot.weaponKey), { x: bot.pos.x, y: 1.4, z: bot.pos.z });
    if (!res.hit) {
      // Tracer whizzing past — feedback without damage.
      const from = new THREE.Vector3(bot.pos.x, 1.4, bot.pos.z);
      const to = new THREE.Vector3(target.pos.x, 1.2 + (rng() - 0.5), target.pos.z);
      addTracer(from, to, 0xff6666);
      return;
    }
    if (target.id === 'player') {
      if (!player.alive || player.protectT > 0) return;
      // Return fire you can see: hits draw the same red tracer as misses,
      // so a bot answering your shots always shows where it fired from.
      addTracer(
        new THREE.Vector3(bot.pos.x, 1.4, bot.pos.z),
        new THREE.Vector3(target.pos.x, 1.2, target.pos.z),
        0xff6666
      );
      // Universal vitals only (Merlin Dec 21): shield first, no local pool.
      const hurt = vitalsDamage(res.damage);
      fx.hit(); // central FX: dull thud + medium buzz for damage taken
      if (!reduced) player.shake = Math.min(1, player.shake + 0.5);
      const ang = Math.atan2(bot.pos.x - player.pos.x, bot.pos.z - player.pos.z);
      cb.damageDir(ang - player.yaw);
      if (hurt.dead) {
        player.alive = false;
        fx.death(); // central FX: descending tone + long rumble
        player.deaths += 1;
        player.respawnT = RESPAWN_DELAY;
        // The Land of the Dead (Merlin, Nov 16 ~04:17): the player's
        // death arrives there too — additive only, the respawn above
        // is untouched. Guarded by `player.alive` at the top of this
        // block, so this fires once per death.
        recordSoulArrival({ kind: 'user', origin: 'enyo', diedAt: Date.now() });
        if (mode === 'tdm') redScore += 1;
        bot.kills += 1;
        cb.feed(`${bot.name} eliminated you`);
        checkWin();
      }
      cb.hud(snapshotHud());
    } else {
      const tb = bots.find((b) => b.id === target.id);
      if (!tb || !tb.alive) return;
      const killed = damageBot(tb, res.damage);
      // Bot-on-bot return fire: a surviving victim answers its attacker.
      if (!killed) markBotAttacked(tb, bot.id);
      paintHealthBar(botMeshes.get(tb.id), tb.hp / BOT_HP);
      const from = new THREE.Vector3(bot.pos.x, 1.4, bot.pos.z);
      const to = new THREE.Vector3(tb.pos.x, 1.1, tb.pos.z);
      addTracer(from, to, 0xffaa66);
      if (killed) {
        bot.kills += 1;
        addDeathBurst(to);
        if (mode === 'tdm') {
          if (tb.team === 'red') blueScore += 1;
          else redScore += 1;
        }
        cb.feed(`${bot.name} eliminated ${tb.name}`);
        const mesh = botMeshes.get(tb.id);
        if (mesh) mesh.visible = false;
        checkWin();
      }
    }
  }

  // A bot's knife swing (Dec 4 PvP round): same shape as botFireAt —
  // line of sight gates it, the swing sound always plays, the hit
  // sound only on a connect. Bot-on-bot swings work the same way.
  function botMeleeAt(bot, target, dist) {
    if (!hasLineOfSight({ x: bot.pos.x, z: bot.pos.z }, { x: target.pos.x, z: target.pos.z }, obstacles)) return;
    const res = resolveBotMelee(dist, rng, bot.skillKey);
    sfx(KNIFE_SWING_ID, { x: bot.pos.x, y: 1.4, z: bot.pos.z });
    if (!res.hit) return; // whiff — the swing sound is the only tell
    if (target.id === 'player') {
      if (!player.alive || player.protectT > 0) return;
      // Universal vitals only (Merlin Dec 21): shield first, no local pool.
      const hurt = vitalsDamage(res.damage);
      fx.hit(); // central FX: dull thud + medium buzz for damage taken
      if (!reduced) player.shake = Math.min(1, player.shake + 0.5);
      const ang = Math.atan2(bot.pos.x - player.pos.x, bot.pos.z - player.pos.z);
      cb.damageDir(ang - player.yaw);
      sfx(KNIFE_HIT_ID, playerPos());
      if (hurt.dead) {
        player.alive = false;
        fx.death(); // central FX: descending tone + long rumble
        player.deaths += 1;
        player.respawnT = RESPAWN_DELAY;
        recordSoulArrival({ kind: 'user', origin: 'enyo', diedAt: Date.now() });
        if (mode === 'tdm') redScore += 1;
        bot.kills += 1;
        cb.feed(`${bot.name} cut you down`);
        checkWin();
      }
      cb.hud(snapshotHud());
    } else {
      const tb = bots.find((b) => b.id === target.id);
      if (!tb || !tb.alive) return;
      const killed = damageBot(tb, res.damage);
      if (!killed) markBotAttacked(tb, bot.id);
      paintHealthBar(botMeshes.get(tb.id), tb.hp / BOT_HP);
      sfx(KNIFE_HIT_ID, { x: tb.pos.x, y: 1.1, z: tb.pos.z });
      if (killed) {
        bot.kills += 1;
        addDeathBurst(new THREE.Vector3(tb.pos.x, 1.1, tb.pos.z));
        if (mode === 'tdm') {
          if (tb.team === 'red') blueScore += 1;
          else redScore += 1;
        }
        cb.feed(`${bot.name} cut down ${tb.name}`);
        const mesh = botMeshes.get(tb.id);
        if (mesh) mesh.visible = false;
        checkWin();
      }
    }
  }

  function respawnBot(b) {
    const pool = b.team === 'blue' ? spawns.blue : spawns.red;
    const s = pool[b.id % pool.length];
    b.pos.x = s.x + (rng() - 0.5) * 4;
    b.pos.z = s.z + (rng() - 0.5) * 4;
    b.hp = BOT_HP;
    b.targetId = null;
    b.retaliateId = null;
    b.retaliateT = 0;
    const mesh = botMeshes.get(b.id);
    mesh.position.set(b.pos.x, 0, b.pos.z);
    mesh.visible = true;
    mesh.userData.healthAlert = false;
    paintHealthBar(mesh, 1);
  }

  function respawnPlayer() {
    const pool = mode === 'tdm' ? spawns.blue : [...spawns.blue, ...spawns.red];
    const s = pool[(rng() * pool.length) | 0];
    player.pos.set(s.x, EYE, s.z);
    player.vel.set(0, 0, 0);
    player.vy = 0;
    vitalsRespawn(); // universal pool refilled (health + shield)
    player.alive = true;
    player.protectT = 2;
    const w = weaponByKey(player.weaponKey);
    player.mag = w.magSize;
    player.reserve = w.reserveAmmo;
    player.reloading = false;
    cb.hud(snapshotHud());
  }

  // --- win / lose ---------------------------------------------------------------
  // One end rule for both win modes (lib/enyo/matchmaking): timed ends
  // on the clock only, points ends on the target only.
  function checkWin() {
    if (over) return;
    const leader = bots.reduce((a, b) => (b.kills > a.kills ? b : a), bots[0]);
    const end = matchEndFor({
      winMode,
      pointTarget,
      battleMode: mode,
      playerKills: player.kills,
      blueScore,
      redScore,
      leaderKills: leader.kills,
      timeLeft,
    });
    if (end) endGame(end.won, end.reason);
  }

  function endGame(won, reason) {
    over = true;
    result = { won, reason };
    setAimInput(aim, false);
    setSprintHeld(aim, false);
    if (won) fx.gameWin(); // central FX: full match-win fanfare
    else fx.menuClose(); // defeat: a soft settle, no buzz-shame
    document.exitPointerLock?.();
    const acc = player.shots ? Math.round((player.hits / player.shots) * 100) : 0;
    cb.gameOver({
      won,
      reason,
      kills: player.kills,
      deaths: player.deaths,
      accuracy: acc,
      blueScore,
      redScore,
      mode,
      winMode,
      pointTarget,
    });
  }

  // --- HUD snapshot ---------------------------------------------------------------
  function snapshotHud() {
    const w = weaponByKey(player.weaponKey);
    return {
      hp: Math.ceil(vitalsNow().hp),
      maxHp: vitalsNow().maxHp,
      alive: player.alive,
      respawnIn: Math.ceil(player.respawnT),
      protected: player.protectT > 0,
      mag: player.mag,
      reserve: player.reserve,
      reloading: player.reloading,
      lowAmmo: player.alive && !player.reloading && player.mag > 0 && player.mag <= Math.ceil(w.magSize * 0.25),
      weaponKey: player.weaponKey,
      weaponName: w.name,
      blueScore,
      redScore,
      kills: player.kills,
      deaths: player.deaths,
      timeLeft: winMode === 'timed' ? Math.ceil(timeLeft) : null,
      mode,
      winMode,
      pointTarget,
      target: pointTarget,
    };
  }

  // --- main loop --------------------------------------------------------------------
  let raf = 0;
  let lastT = 0;
  let hudT = 0;
  let stepAcc = 0; // metres walked since the last player footstep
  let stepCount = 0; // footstep rotation counter (player)
  const botStepAcc = new Map(); // bot id -> metres moved since its last step
  let botStepCount = 0; // footstep rotation counter (bots)
  // Gamepad FIRE state: held = FIRE button held, released on
  // pause/over/death/disconnect so firing can never stick.
  let gpConfirmHeld = false;
  let started = false;
  const clock = { t: 0 };

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const combatantCache = [];
  function loop(t) {
    if (!started) return;
    raf = requestAnimationFrame(loop);
    if (contextGuard.isLost()) return; // frozen while the context is gone
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    // Gamepad: ✕/A (CONFIRM) held = FIRE button held — rising edge
    // presses it, falling edge releases it, exactly like the touch
    // FIRE button (semi fires once on press; autos fire while held).
    // The else branch releases on pause/over/death/disconnect.
    if (player.alive && !paused && !over && typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pad = firstConnectedPad(navigator.getGamepads());
      const held = pad ? isButtonPressed(pad.buttons[GAMEPAD_BUTTONS.CONFIRM]) : false;
      if (held !== gpConfirmHeld) {
        gpConfirmHeld = held;
        api.setFiring(held);
      }
    } else if (gpConfirmHeld) {
      gpConfirmHeld = false;
      api.setFiring(false);
    }
    if (paused || over) return;
    clock.t += dt;
    dressing.update(dt, clock.t);

    // Timer — timed mode only; point mode has no clock (Dec 4 PvP round).
    if (winMode === 'timed') {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        const leader = bots.reduce((a, b) => (b.kills > a.kills ? b : a), bots[0]);
        const end = matchEndFor({
          winMode,
          pointTarget,
          battleMode: mode,
          playerKills: player.kills,
          blueScore,
          redScore,
          leaderKills: leader.kills,
          timeLeft: 0,
        });
        if (end) endGame(end.won, end.reason);
        return;
      }
    }

    // --- player movement ------------------------------------------------------
    if (player.alive) {
      if (player.protectT > 0) player.protectT -= dt;
      let ix = 0;
      let iz = 0;
      if (keys.has('w') || keys.has('arrowup')) iz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) iz += 1;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
      if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (joy.active) {
        ix += joy.dx;
        iz += joy.dy;
      }
      // Stances (ADS round Dec 3): firing cancels the sprint, sprint
      // cancels ADS, ADS slows movement. Pure rules in lib/enyo/aim.js.
      // triggerHeld covers semi-auto taps (player.firing is auto-only).
      setFiring(aim, player.firing || player.triggerHeld);
      const wantSprint = (keys.has('shift') || (joy.active && Math.hypot(joy.dx, joy.dy) > 0.92)) && iz < 0;
      setSprintHeld(aim, wantSprint);
      const sprinting = aim.sprinting;
      const speed = (sprinting ? SPRINT : WALK) * moveSpeedScale(aim);
      updateAim(aim, dt);
      // Report the stance AND the held input: the toggle latch tracks the
      // held input, not the stance — sprint dips the stance (aiming false)
      // while the input stays held, and ADS re-engages when the sprint
      // ends, so clearing the latch on a stance dip would desync it.
      if (aim.aiming !== lastAiming || aim.aimHeld !== lastAimHeld) {
        lastAiming = aim.aiming;
        lastAimHeld = aim.aimHeld;
        cb.aim?.(aim.aiming, aim.aimHeld);
      }
      // Camera-relative movement: forward = (-sin yaw, -cos yaw), right = (cos yaw, -sin yaw).
      const fwdX = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw);
      const rz = -Math.sin(player.yaw);
      player.vel.x = (fwdX * -iz + rx * ix) * speed;
      player.vel.z = (fz * -iz + rz * ix) * speed;

      if ((keys.has(' ') || touchJump) && player.grounded) {
        player.vy = JUMP_V;
        player.grounded = false;
        fx.jump(); // takeoff blip + tick (matched pair, lib/fx)
      }
      player.vy += GRAVITY * dt;
      let ny = player.pos.y + player.vy * dt;
      const wasAirborne = !player.grounded;
      const vyBeforeLand = player.vy;
      if (ny <= EYE) {
        ny = EYE;
        player.vy = 0;
        player.grounded = true;
        if (wasAirborne && vyBeforeLand < -2) sfx('enyo-land-thud', playerPos());
      }
      player.pos.x += player.vel.x * dt;
      player.pos.z += player.vel.z * dt;
      player.pos.y = ny;
      collideCircle(player.pos, PLAYER_R, obstacles);

      // Head bob (skip under reduced motion).
      const movingAmt = Math.hypot(player.vel.x, player.vel.z);
      if (!reduced && movingAmt > 1 && player.grounded) player.bobT += dt * movingAmt * 1.4;

      // Footsteps: one per stride while moving on the ground. Distance-
      // based (not tied to the head bob) so reduced-motion players hear
      // them too, and sprinting steps come faster than walking ones.
      if (player.grounded && movingAmt > 1) {
        stepAcc += movingAmt * dt;
        if (stepAcc >= ENYO_STEP_STRIDE) {
          stepAcc -= ENYO_STEP_STRIDE;
          stepCount += 1;
          sfx(stepProfileId(stepCount), playerPos());
        }
      } else {
        stepAcc = 0;
      }

      // Firing (auto).
      const w = weaponByKey(player.weaponKey);
      if (player.switchT > 0) player.switchT -= dt;
      if (player.reloading) {
        player.reloadT -= dt;
        if (player.reloadT <= 0) finishReload();
      } else if (player.firing && w.auto && player.switchT <= 0) {
        player.fireT = (player.fireT || 0) - dt;
        if (player.fireT <= 0) {
          player.fireT = fireInterval(w);
          tryFire();
        }
      }

      // Camera.
      const bobY = !reduced ? Math.sin(player.bobT) * 0.035 : 0;
      const bobX = !reduced ? Math.cos(player.bobT * 0.5) * 0.02 : 0;
      player.shake = Math.max(0, player.shake - dt * 4);
      const shX = reduced ? 0 : (rng() - 0.5) * 0.05 * player.shake;
      const shY = reduced ? 0 : (rng() - 0.5) * 0.05 * player.shake;
      camera.position.set(
        player.pos.x + bobX + shX,
        player.pos.y + bobY + shY,
        player.pos.z
      );
      camera.rotation.set(player.pitch, player.yaw, 0);

      // ADS zoom: FOV eases toward the weapon's ADS FOV with the aim blend.
      const targetFov = fovFor(w, aim.blend);
      if (Math.abs(camera.fov - targetFov) > 0.01) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }

      // Viewmodel pose: hip rest, ADS centering, sprint lower, reload dip.
      // (ADS round Dec 3: poses live in vm.userData, blends in lib/enyo/aim.js.)
      const hip = vm.userData.hipPose;
      const ap = vm.userData.aimPose;
      const b = aim.blend;
      const sb = aim.sprintBlend;
      vm.position.z += (hip.z + (ap.z - hip.z) * b - vm.position.z) * Math.min(1, dt * 10);
      vm.position.x += (hip.x + (ap.x - hip.x) * b - vm.position.x) * Math.min(1, dt * 12);
      vm.position.y += (hip.y + (ap.y - hip.y) * b - SPRINT_LOWER_Y * sb - vm.position.y) * Math.min(1, dt * 12);
      if (player.reloading) {
        vm.rotation.x = -0.5 * Math.sin((1 - player.reloadT / w.reloadTime) * Math.PI);
      } else {
        vm.rotation.x += (SPRINT_TILT * sb - vm.rotation.x) * Math.min(1, dt * 10);
      }
      if (vm.userData.flashT > 0) {
        vm.userData.flashT -= dt;
        if (vm.userData.flashT <= 0) {
          vm.userData.flash.material.opacity = 0;
          vm.userData.flashLight.intensity = 0;
        }
      }
    } else {
      // Dead: countdown to respawn. Death drops the stance — no ADS, no sprint.
      if (aim.aimHeld || aim.aiming || aim.sprinting) {
        setAimInput(aim, false);
        setSprintHeld(aim, false);
      }
      player.respawnT -= dt;
      if (player.respawnT <= 0) respawnPlayer();
    }

    // --- bots -----------------------------------------------------------------
    combatantCache.length = 0;
    combatantCache.push({
      id: 'player', team: playerTeam, pos: { x: player.pos.x, z: player.pos.z }, dead: !player.alive,
    });
    for (const b of bots) {
      combatantCache.push({ id: b.id, team: b.team, pos: { x: b.pos.x, z: b.pos.z }, dead: !b.alive });
    }
    for (const b of bots) {
      const mesh = botMeshes.get(b.id);
      if (!b.alive) {
        if (b.respawnT > 0) {
          b.respawnT -= dt;
          if (b.respawnT <= 0) {
            b.alive = true;
            respawnBot(b);
          }
        }
        continue;
      }
      const intents = botThink(b, combatantCache, dt, rng, { obstacles, waypoints });
      let mvx = 0;
      let mvz = 0;
      for (const it of intents) {
        if (it.type === 'move') {
          mvx = it.dx;
          mvz = it.dz;
        } else if (it.type === 'face') {
          b.yaw = it.yaw;
        } else if (it.type === 'fire') {
          const target = combatantCache.find((c) => c.id === it.targetId);
          if (target && !target.dead) botFireAt(b, target, it.dist);
        } else if (it.type === 'melee') {
          const target = combatantCache.find((c) => c.id === it.targetId);
          if (target && !target.dead) botMeleeAt(b, target, it.dist);
        }
      }
      b.pos.x += mvx * dt;
      b.pos.z += mvz * dt;
      collideCircle(b.pos, 0.5, obstacles);
      mesh.position.set(b.pos.x, 0, b.pos.z);
      mesh.rotation.y = b.yaw;
      // Bot footsteps: one per stride while the bot is moving — heard
      // through the distance renderer, so a bot gets louder as it closes.
      const botMoved = Math.hypot(mvx, mvz) * dt;
      if (botMoved > 0) {
        const acc = (botStepAcc.get(b.id) || 0) + botMoved;
        if (acc >= ENYO_STEP_STRIDE) {
          botStepAcc.set(b.id, acc - ENYO_STEP_STRIDE);
          botStepCount += 1;
          sfx(stepProfileId(botStepCount), { x: b.pos.x, z: b.pos.z });
        } else {
          botStepAcc.set(b.id, acc);
        }
      }
      // Return-fire tell: repaint the health bar only when the bot's
      // retaliation state flips, so the red frame tracks it exactly.
      const alerting = b.retaliateT > 0 && b.retaliateId != null;
      if (mesh.userData.healthAlert !== alerting) {
        mesh.userData.healthAlert = alerting;
        paintHealthBar(mesh, b.hp / BOT_HP);
      }
      // Walk cycle (round 2): limbs swing and the body bobs only while
      // the bot is actually moving; idle bots stand still.
      const moving = Math.hypot(mvx, mvz) > 0.1;
      applyBotWalk(mesh, dt, moving);
      // Roster character: pose from movement; the fallback soldier
      // hides the moment the real model is on stage.
      const handle = botHandles.get(b.id);
      if (handle) {
        handle.update(moving ? 'walk' : 'idle', dt, clock.t);
        if (mesh.userData.native) mesh.userData.native.visible = !handle.isReady();
      }
    }

    // --- vfx ---------------------------------------------------------------------
    for (let i = vfx.length - 1; i >= 0; i--) {
      const f = vfx[i];
      f.t += dt;
      const k = f.t / f.life;
      if (k >= 1) {
        scene.remove(f.obj);
        f.obj.traverse?.((o) => { o.geometry?.dispose(); o.material?.dispose(); });
        f.obj.geometry?.dispose();
        f.obj.material?.dispose();
        vfx.splice(i, 1);
        continue;
      }
      if (f.kind === 'fade') f.obj.material.opacity = 0.9 * (1 - k);
      else if (f.kind === 'streak') f.obj.traverse?.((o) => { if (o.material) o.material.opacity = 0.95 * (1 - k); });
      else {
        f.obj.scale.setScalar(1 + k * 3);
        f.obj.material.opacity = 1 - k;
      }
    }

    // --- HUD sync ---------------------------------------------------------------
    hudT += dt;
    if (hudT > 0.15) {
      hudT = 0;
      cb.hud(snapshotHud());
    }

    renderer.render(scene, camera);
  }

  let touchJump = false;

  const api = {
    start() {
      started = true;
      paused = false;
      gpConfirmHeld = false;
      lastT = performance.now();
      sound.unlock(); // the DEPLOY tap is the first gesture
      sound.startLoop(ENYO_AMBIENT_ID); // arena wind bed
      cb.hud(snapshotHud());
      if (!isTouch) {
        try {
          canvas.requestPointerLock?.();
        } catch {
          /* drag-look fallback */
        }
      }
      raf = requestAnimationFrame(loop);
    },
    resume() {
      // Re-lock the pointer after Esc (desktop).
      paused = false;
      cb.paused(false);
      lastT = performance.now();
      try {
        canvas.requestPointerLock?.();
      } catch {
        /* ignored */
      }
    },
    setFiring(v) {
      player.firing = v;
      if (v) {
        const w = weaponByKey(player.weaponKey);
        if (!w.auto) tryFire();
        else player.fireT = 0;
      }
    },
    setAiming(v) {
      // Mobile AIM orb (and any hold-to-aim input): raw aim input; the
      // loop resolves the stance (sprint blocks ADS) and reports it.
      // The knife has no sight — engaging aim with it equipped is a
      // no-op, so the toggle latch can never desync (Dec 4 PvP round).
      if (v && weaponByKey(player.weaponKey).melee) return;
      setAimInput(aim, v);
    },
    jump() {
      touchJump = true;
      setTimeout(() => {
        touchJump = false;
      }, 120);
    },
    reload() {
      startReload();
    },
    cycleWeapon() {
      const i = WEAPON_KEYS.indexOf(player.weaponKey);
      switchWeapon(WEAPON_KEYS[(i + 1) % WEAPON_KEYS.length]);
    },
    switchWeapon,
    toggleMute() {
      // One mute: the launcher-wide "Sound & vibration" setting; the
      // engine is kept in step so its recordings mute with everything.
      setFxEnabled(!isFxEnabled());
      const m = !isFxEnabled();
      sound.setMuted(m);
      return m;
    },
    resize,
    destroy() {
      for (const handle of botHandles.values()) handle.dispose();
      sound.stopLoop(ENYO_AMBIENT_ID);
      contextGuard.dispose();
      started = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('pointerlockchange', onLockChange);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', resize);
      document.exitPointerLock?.();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose?.());
      });
      renderer.dispose();
    },
  };
  return api;
}

// ---------------------------------------------------------------------------
// Page shell: menu, HUD, overlays, mobile controls.
// ---------------------------------------------------------------------------

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

function StatBar({ label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 text-[10px] uppercase tracking-widest text-neutral-400">{label}</span>
      <div className="flex-1 h-1.5 bg-white/10 rounded-lg overflow-hidden">
        <div className="h-full bg-amber-400 rounded-lg" style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
    </div>
  );
}

function WeaponCard({ w, selected, onPick }) {
  return (
    <button
      onClick={onPick}
      className={`text-left p-3 rounded-lg border transition-colors w-full ${
        selected ? 'border-amber-400/80 bg-amber-400/10' : 'border-white/15 bg-white/5 hover:bg-white/10'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-bold text-neutral-100">{w.name}</div>
        {selected && <AresIcon name="check" className="h-4 w-4 shrink-0" style={{ color: ARES.goldSoft }} />}
      </div>
      <div className="text-[11px] text-neutral-400 mt-0.5 mb-2">{w.desc}</div>
      <div className="space-y-1">
        <StatBar label="Damage" value={w.damage / 90} />
        <StatBar label="Fire rate" value={w.rpm / 900} />
        <StatBar label="Range" value={w.falloffFar / 120} />
        {!w.melee && <StatBar label="Magazine" value={w.magSize / 40} />}
      </div>
      <div className="text-[10px] text-neutral-500 mt-2 tracking-wider">
        {w.melee
          ? 'MELEE · NO AMMO · PRESS 4'
          : `${w.magSize} PER MAG · ${w.auto ? 'FULL AUTO' : 'SEMI AUTO'} · PRESS ${w.key === 'rifle' ? '1' : w.key === 'smg' ? '2' : w.key === 'marksman' ? '3' : '4'}`}
      </div>
    </button>
  );
}

function LobbySlot({ slot }) {
  if (slot.kind === 'player') {
    return <div className="px-3 py-2 rounded-lg bg-amber-400/10 border border-amber-400/40 text-sm font-bold">YOU</div>;
  }
  if (slot.kind === 'bot') {
    return <div className="px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-sm">{botName(slot.id)}</div>;
  }
  return <div className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-neutral-500 animate-pulse">SEARCHING…</div>;
}

export default function EnyoPage() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const feedId = useRef(0);

  const [phase, setPhase] = useState('menu');
  const [mapKey, setMapKey] = useState('plaza');
  const [mode, setMode] = useState('tdm');
  const [winMode, setWinMode] = useState('timed');
  const [diffKey, setDiffKey] = useState('regular');
  const [lobby, setLobby] = useState(null);
  const [hud, setHud] = useState(null);
  const [feed, setFeed] = useState([]);
  const [hitmark, setHitmark] = useState(null);
  const [dmgDir, setDmgDir] = useState(null);
  const [paused, setPaused] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [muted, setMuted] = useState(false);
  const [aiming, setAiming] = useState(false); // ADS stance, for the AIM orb + reticle
  // CoD-faithful AIM toggle (Dec 3): every press flips ADS on/off (pure
  // flip — no press-duration measurement). The latch lives in this ref and
  // tracks the engine's held aim input: it is cleared only by the aim
  // callback when the input itself is gone (see the `aim:` callback) —
  // never by a stance dip such as sprint, which re-engages ADS when it ends.
  const aimToggleRef = useRef({ latched: false });
  const [result, setResult] = useState(null);
  const [reduced, setReduced] = useState(false);

  const [celebrateKey, setCelebrateKey] = useState(null); // achievement celebration
  const fragAwardedRef = useRef(false);

  // Fire-and-forget achievement grant. Signed-in users only (guests earn
  // nothing server-side); the banner shows only when the server confirms
  // a fresh award (awarded=false means already held — no repeat celebration).
  const getToken = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      return data?.session?.access_token || null;
    } catch { return null; }
  };
  const award = (key) => {
    grantAchievement(key, getToken).then((r) => {
      if (r && r.awarded) setCelebrateKey((cur) => cur ?? key);
    }).catch(() => {});
  };
  // NOTE: enyo's matchmaking is bot-filled (Dec 4 PvP round) — there is
  // no PvP achievement key for enyo, so nothing here is gated on PvP.
  const [joy, setJoy] = useState({ active: false, dx: 0, dy: 0 });

  useEffect(() => {
    document.title = TITLE;
    try {
      setReduced(!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      setIsTouch('ontouchstart' in window || navigator.maxTouchPoints > 0);
      setMuted(!isFxEnabled()); // mute button reflects the global FX setting
    } catch {
      /* defaults */
    }
    // FX system: unlock sound+haptics on the first gesture (deep links may
    // land here without passing through the hub).
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      engineRef.current?.destroy();
      engineRef.current = null;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Button-overlap fix (Dec 4): the Concourse orb's default anchor
  // (bottom 96, right side) sits on the FIRE/SWAP orbs. Tell it to lift
  // clear while the game controls are up — the same house-bus pattern as
  // the hockey/soccer orbs (components/Concourse.jsx listens for
  // 'olympus:enyo-orbs', { visible }). The orb stays reachable; it just
  // rides above the orb column while a game runs. (This effect must sit
  // AFTER the isTouch/phase/paused declarations — its deps array reads them.)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('olympus:enyo-orbs', { detail: { visible: isTouch && phase === 'playing' && !paused } }));
  }, [isTouch, phase, paused]);
  useEffect(() => () => {
    window.dispatchEvent(new CustomEvent('olympus:enyo-orbs', { detail: { visible: false } }));
  }, []);

  const destroyEngine = useCallback(() => {
    engineRef.current?.destroy();
    engineRef.current = null;
  }, []);

  const deploy = useCallback(() => {
    fx.tap(); // menu confirm: deploying into the arena
    destroyEngine();
    fragAwardedRef.current = false;
    setFeed([]);
    setResult(null);
    setHitmark(null);
    setDmgDir(null);
    setPaused(false);
    setAiming(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouch(touch);
    let joyT = 0;
    const engine = createEngine(
      canvas,
      { mapKey, mode, winMode, timedSeconds: TIMED_MATCH_SECONDS, pointTarget: POINT_TARGET, diffKey, reduced, isTouch: touch },
      {
        hud: (h) => setHud(h),
        feed: (msg) => {
          feedId.current += 1;
          const id = feedId.current;
          setFeed((f) => [...f.slice(-4), { id, msg }]);
        },
        hitmarker: (killed) => {
          setHitmark({ n: Date.now(), killed });
          if (killed && !fragAwardedRef.current) {
            fragAwardedRef.current = true;
            award('enyo-first-frag');
          }
        },
        damageDir: (rel) => {
          const id = Date.now();
          setDmgDir({ rel, id });
          setTimeout(() => {
            setDmgDir((d) => (d && d.id === id ? null : d));
          }, 900);
        },
        paused: (p) => setPaused(p),
        touchUI: () => setIsTouch(true),
        aim: (a, held) => {
          setAiming(a);
          // The latch tracks the held INPUT, not the stance: a sprint dip
          // (aiming false, held true) must NOT clear it — ADS re-engages
          // when the sprint ends. Only a gone input (death, end of match,
          // lock loss) clears it, so the next tap turns ADS on, not off.
          if (!held) aimToggleRef.current.latched = false;
        },
        joy: (j) => {
          const now = performance.now();
          if (now - joyT > 90 || j.active !== joy.active) {
            joyT = now;
            setJoy({ active: j.active, dx: j.dx, dy: j.dy });
          }
        },
        gameOver: (r) => {
          setResult(r);
          setPhase('over');
          if (r.kills >= 10) award('enyo-rampage');
          if (r.won && r.deaths === 0) award('enyo-untouchable');
        },
      }
    );
    engineRef.current = engine;
    setPhase('playing');
    // Let the canvas mount before starting.
    requestAnimationFrame(() => engine.start());
  }, [mapKey, mode, winMode, diffKey, reduced, destroyEngine, joy.active]);

  // Matchmaking (Dec 4 PvP round): FIND MATCH opens the lobby, a 2:00
  // countdown runs while bots fill the roster, and the match starts
  // when the lobby fills or the timer hits 0:00 — bots fill every
  // empty slot, so a match always starts. START NOW deploys at once;
  // CANCEL goes back to the menu.
  const findMatch = useCallback(() => {
    fx.tap();
    setLobby(createLobby({ mode, winMode, mapKey, diffKey }));
    setPhase('lobby');
  }, [mode, winMode, mapKey, diffKey]);

  useEffect(() => {
    if (phase !== 'lobby') return undefined;
    const id = setInterval(() => {
      setLobby((cur) => {
        if (!cur || cur.status !== 'searching') return cur;
        return lobbyTick(cur, 1);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'lobby' || !lobby || !lobbyShouldStart(lobby)) return undefined;
    // MATCH FOUND beat — the full roster holds for a moment, then deploy.
    const t = setTimeout(() => deploy(), MATCH_FOUND_BEAT_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [phase, lobby, deploy]);

  const startNow = useCallback(() => {
    fx.tap();
    deploy();
  }, [deploy]);

  const cancelLobby = useCallback(() => {
    fx.menuClose();
    setLobby(null);
    setPhase('menu');
  }, []);

  const exitToMenu = useCallback(() => {
    fx.menuClose();
    destroyEngine();
    setPhase('menu');
    setHud(null);
    setAiming(false);
  }, [destroyEngine]);

  const toggleMute = useCallback(() => {
    const m = engineRef.current?.toggleMute();
    setMuted(!!m);
  }, []);

  const dmgDeg = dmgDir ? 180 - (dmgDir.rel * 180) / Math.PI : 0;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black select-none text-neutral-100">
      {/* ARES interior art: page backdrop behind menus/HUD (never over gameplay) */}
      <AresBackdrop src="/images/enyo/enyo-bg.webp" strength={0.35} />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" style={{ touchAction: 'none' }} />

      {/* ================= MENU ================= */}
      {phase === 'menu' && (
        <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-[#0b0e1a] via-[#101424] to-black/95">
          {/* ARES interior art behind the menu */}
          <img
            src="/images/enyo/enyo-bg.webp"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full min-h-[100dvh] w-full object-cover opacity-40"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 min-h-[100dvh]"
            style={{ background: 'linear-gradient(180deg, rgba(4,6,12,0.45) 0%, rgba(4,6,12,0.9) 100%)' }}
          />
          <div className="relative max-w-3xl mx-auto px-5 pt-10">
            <div className="text-[11px] tracking-[0.4em] uppercase text-red-400/90">Goddess of war</div>
            <h1 className="text-5xl font-black tracking-widest mt-1">ARENA SHOOTER</h1>
            <p className="text-neutral-400 mt-2 text-sm max-w-xl">
              Arena shooter against AI combatants who shoot back — wound one and it
              turns on you. Pick an arena and a way to fight, then find a
              match — bots fill every empty slot, so a match always starts.
              Everything here is generated live — no downloads, no accounts.
            </p>

            <h2 className="text-xs tracking-[0.3em] uppercase text-neutral-400 mt-8 mb-3">Arena</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {MAPS.map((m) => (
                <button
                  key={m.key}
                  onClick={() => { fx.tap(); setMapKey(m.key); }}
                  className={`text-left p-4 rounded-[10px] border transition-colors ${
                    mapKey === m.key ? 'border-amber-400/80 bg-amber-400/10' : 'border-white/15 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div
                    className="h-14 rounded-lg mb-3 relative"
                    style={{ background: `linear-gradient(135deg, #${m.sky.toString(16).padStart(6, '0')}, #${m.fog.toString(16).padStart(6, '0')})` }}
                  >
                    {mapKey === m.key && (
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1" style={{ color: ARES.goldSoft }}>
                        <AresIcon name="check" className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="font-bold">{m.name}</div>
                  <div className="text-[11px] text-neutral-400 mt-1">{m.desc}</div>
                </button>
              ))}
            </div>

            <h2 className="text-xs tracking-[0.3em] uppercase text-neutral-400 mt-8 mb-3">Battle type</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => { fx.tap(); setMode('tdm'); }}
                className={`p-4 rounded-[10px] border text-left transition-colors ${
                  mode === 'tdm' ? 'border-amber-400/80 bg-amber-400/10' : 'border-white/15 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold flex items-center gap-2">
                    <AresIcon name="users" className="h-4 w-4" style={{ color: ARES.goldSoft }} />
                    Team battle
                  </div>
                  {mode === 'tdm' && <AresIcon name="check" className="h-4 w-4 shrink-0" style={{ color: ARES.goldSoft }} />}
                </div>
                <div className="text-[11px] text-neutral-400 mt-1">You + 2 allies vs 3 enemies. {winMode === 'timed' ? `Most kills when the ${fmtTime(TIMED_MATCH_SECONDS)} clock hits 0:00.` : `First team to ${POINT_TARGET} wins.`}</div>
              </button>
              <button
                onClick={() => { fx.tap(); setMode('ffa'); }}
                className={`p-4 rounded-[10px] border text-left transition-colors ${
                  mode === 'ffa' ? 'border-amber-400/80 bg-amber-400/10' : 'border-white/15 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold flex items-center gap-2">
                    <AresIcon name="crosshair" className="h-4 w-4" style={{ color: ARES.goldSoft }} />
                    Free for all
                  </div>
                  {mode === 'ffa' && <AresIcon name="check" className="h-4 w-4 shrink-0" style={{ color: ARES.goldSoft }} />}
                </div>
                <div className="text-[11px] text-neutral-400 mt-1">You vs 5 rivals. {winMode === 'timed' ? `Most kills when the ${fmtTime(TIMED_MATCH_SECONDS)} clock hits 0:00.` : `First to ${POINT_TARGET} kills wins.`}</div>
              </button>
            </div>

            <h2 className="text-xs tracking-[0.3em] uppercase text-neutral-400 mt-8 mb-3">Win condition</h2>
            {/* Plain circle orbs (Circle Orb Controls Law) — the win
                mode is picked with orbs, not rectangular buttons. */}
            <div className="flex gap-6">
              {WIN_MODE_KEYS.map((k) => {
                const wm = winModeByKey(k);
                const selected = winMode === k;
                return (
                  <button
                    key={k}
                    onClick={() => { fx.tap(); setWinMode(k); }}
                    className="flex flex-col items-center gap-2"
                    aria-label={`${wm.name} — ${wm.short}`}
                    aria-pressed={selected}
                  >
                    <span
                      className={`w-24 h-24 rounded-full border-2 flex items-center justify-center text-xl font-black tabular-nums transition-colors ${
                        selected ? 'border-amber-400/80 bg-amber-400/15 text-amber-200' : 'border-white/20 bg-white/5 text-neutral-200 hover:bg-white/10'
                      }`}
                    >
                      {k === 'timed' ? fmtTime(TIMED_MATCH_SECONDS) : `${POINT_TARGET}`}
                    </span>
                    <span className={`text-sm font-bold ${selected ? 'text-amber-300' : 'text-neutral-200'}`}>{wm.name}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-neutral-500 mt-2">{winModeByKey(winMode).desc}</p>

            <h2 className="text-xs tracking-[0.3em] uppercase text-neutral-400 mt-8 mb-3">Bot skill</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SKILL_KEYS.map((k) => {
                const sk = skillByKey(k);
                return (
                  <button
                    key={k}
                    onClick={() => { fx.tap(); setDiffKey(k); }}
                    className={`text-left p-4 rounded-[10px] border transition-colors ${
                      diffKey === k ? 'border-amber-400/80 bg-amber-400/10' : 'border-white/15 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold flex items-center gap-2">
                        <AresIcon name="flame" className="h-4 w-4" style={{ color: ARES.goldSoft }} />
                        {sk.name}
                      </div>
                      {diffKey === k && <AresIcon name="check" className="h-4 w-4 shrink-0" style={{ color: ARES.goldSoft }} />}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-1">{sk.desc}</div>
                  </button>
                );
              })}
            </div>

            <h2 className="text-xs tracking-[0.3em] uppercase text-neutral-400 mt-8 mb-3">Arsenal</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {WEAPON_KEYS.map((k) => (
                <div key={k} className="pointer-events-none opacity-90">
                  <WeaponCard w={{ ...weaponByKey(k), key: k }} selected={false} onPick={() => {}} />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-neutral-500 mt-2">You carry all four — swap mid-fight with 1 / 2 / 3 / 4.</p>

            <h2 className="text-xs tracking-[0.3em] uppercase text-neutral-400 mt-8 mb-3">Controls</h2>
            <div className="text-[12px] text-neutral-400 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              <div><span className="text-neutral-200 font-bold">Mouse</span> — look (click the arena to lock)</div>
              <div><span className="text-neutral-200 font-bold">WASD</span> — move · <span className="text-neutral-200 font-bold">Shift</span> — sprint</div>
              <div><span className="text-neutral-200 font-bold">Click</span> — fire · <span className="text-neutral-200 font-bold">R</span> — reload · <span className="text-neutral-200 font-bold">Right click</span> — aim down sights</div>
              <div><span className="text-neutral-200 font-bold">Space</span> — jump · <span className="text-neutral-200 font-bold">1/2/3/4</span> — swap weapon</div>
              <div><span className="text-neutral-200 font-bold">Knife</span> — close in and swing, no ammo, no sight (key 4)</div>
              <div><span className="text-neutral-200 font-bold">Touch</span> — left stick moves, drag right side to look, FIRE shoots, tap AIM to aim (tap again to leave), left FIRE appears while aiming</div>
              <div className="sm:col-span-2"><span className="text-neutral-200 font-bold">Esc</span> — pause (your backpack sits on the pause screen)</div>
            </div>

            <AresButton icon="rocket" tone="crimson" onClick={findMatch} className="mt-10 w-full text-lg">
              FIND MATCH
            </AresButton>
            <p className="text-center text-[11px] text-neutral-600 mt-3 tracking-wider">
              Sound effects by vinish.dev, CC BY 4.0
            </p>
            <div className="mt-3 flex justify-center">
              <BackpackHud
                realm="enyo" docked
                realmLabel="Enyo"
                displayNote="The pack rides along — Enyo keeps its own arsenal."
              />
            </div>
            <p className="text-center text-[11px] text-neutral-600 mt-3 tracking-wider">
              The other fighters are Olympus characters — and in free-for-all they hunt each other too.
            </p>
            <div aria-hidden="true" className="player-clear" />
          </div>
        </div>
      )}

      {/* ================= LOBBY (matchmaking) ================= */}
      {phase === 'lobby' && lobby && (
        <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-[#0b0e1a] via-[#101424] to-black/95">
          <div className="relative max-w-3xl mx-auto px-5 pt-10 pb-10 text-center">
            <div className="text-[11px] tracking-[0.4em] uppercase text-amber-400/90">
              {lobby.status === 'searching' ? 'Finding match' : 'Match found'}
            </div>
            <h1 className="text-5xl font-black tracking-widest mt-1 tabular-nums">
              {lobby.status === 'searching' ? fmtTime(lobby.secsLeft) : 'MATCH FOUND'}
            </h1>
            <p className="text-neutral-400 mt-2 text-sm">
              {lobby.status === 'searching'
                ? 'Searching for players — bots fill every empty slot, so the match starts at 0:00 at the latest.'
                : 'Deploying into the arena…'}
            </p>
            <div className="text-[11px] text-neutral-500 mt-1">
              {mapByKey(lobby.mapKey).name} · {lobby.mode === 'tdm' ? 'Team battle' : 'Free for all'} · {winModeByKey(lobby.winMode).name} {lobby.winMode === 'timed' ? fmtTime(TIMED_MATCH_SECONDS) : `first to ${POINT_TARGET}`} · {skillByKey(lobby.diffKey).name}
            </div>
            {lobby.mode === 'tdm' ? (
              <div className="grid grid-cols-2 gap-3 mt-8 text-left">
                <div>
                  <div className="text-xs tracking-[0.3em] uppercase text-blue-400 mb-2">Blue — You</div>
                  {lobbySlots(lobby).blue.map((s, i) => <LobbySlot key={i} slot={s} />)}
                </div>
                <div>
                  <div className="text-xs tracking-[0.3em] uppercase text-red-400 mb-2">Red</div>
                  {lobbySlots(lobby).red.map((s, i) => <LobbySlot key={i} slot={s} />)}
                </div>
              </div>
            ) : (
              <div className="mt-8 space-y-2 max-w-sm mx-auto text-left">
                {lobbySlots(lobby).all.map((s, i) => <LobbySlot key={i} slot={s} />)}
              </div>
            )}
            {lobby.status === 'searching' && (
              <div className="flex justify-center gap-8 mt-10">
                <button
                  onClick={startNow}
                  className="w-24 h-24 rounded-full bg-amber-400/90 border-2 border-amber-300 text-black font-black text-sm active:scale-95"
                  aria-label="Start now"
                >
                  START NOW
                </button>
                <button
                  onClick={cancelLobby}
                  className="w-24 h-24 rounded-full bg-white/10 border border-white/30 text-white font-bold text-sm active:scale-95"
                  aria-label="Cancel matchmaking"
                >
                  CANCEL
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= HUD ================= */}
      {(phase === 'playing' || phase === 'over') && hud && (
        <>
          {/* reticle */}
          {phase === 'playing' && !paused && (
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              <div className={`w-[44px] h-[44px] relative transition-transform duration-100 ${aiming ? 'scale-75' : ''}`} style={{ filter: 'drop-shadow(0 0 6px rgba(255,200,90,0.9))' }}>
                <div className="absolute rounded-full" style={{ inset: 6, border: '2px solid rgba(255,210,120,0.9)' }} />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[4px] h-[4px] rounded-full" style={{ background: '#ffd878' }} />
                <div className="absolute left-1/2 top-0 -translate-x-1/2 w-[2px] h-[9px]" style={{ background: 'rgba(255,210,120,0.9)' }} />
                <div className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[2px] h-[9px]" style={{ background: 'rgba(255,210,120,0.9)' }} />
                <div className="absolute top-1/2 left-0 -translate-y-1/2 h-[2px] w-[9px]" style={{ background: 'rgba(255,210,120,0.9)' }} />
                <div className="absolute top-1/2 right-0 -translate-y-1/2 h-[2px] w-[9px]" style={{ background: 'rgba(255,210,120,0.9)' }} />
              </div>
              {/* hitmarker */}
              {hitmark && (
                <div key={hitmark.n} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className={`text-2xl font-black ${hitmark.killed ? 'text-red-500' : 'text-white'}`}>✕</div>
                </div>
              )}
            </div>
          )}

          {/* damage direction indicator */}
          {dmgDir && phase === 'playing' && (
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              <div className="w-[120px] h-[120px] relative" style={{ transform: `rotate(${dmgDeg}deg)` }}>
                <div className="absolute left-1/2 top-0 -translate-x-1/2 w-10 h-3 rounded-full bg-red-500/80 blur-[1px]" />
              </div>
            </div>
          )}

          {/* low-health vignette */}
          {hud.maxHp > 0 && hud.hp / hud.maxHp <= 0.35 && hud.alive && !reduced && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(220,38,38,0.45) 100%)' }}
            />
          )}

          {/* top bar: score + timer */}
          <div className="absolute left-0 right-0 flex justify-center pt-3 pointer-events-none" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 54px)' }}>
            <div className="flex items-center gap-4 px-5 py-2 rounded-full bg-black/55 backdrop-blur-sm border border-white/10">
              {hud.mode === 'tdm' ? (
                <>
                  <span className="text-blue-400 font-black text-lg tabular-nums">{hud.winMode === 'points' ? `${hud.blueScore}/${hud.pointTarget}` : hud.blueScore}</span>
                  <span className="text-[10px] tracking-[0.25em] text-neutral-400 uppercase">You</span>
                  {hud.winMode === 'timed' ? (
                    <span className="text-neutral-200 font-bold tabular-nums">{fmtTime(hud.timeLeft)}</span>
                  ) : (
                    <span className="text-[10px] tracking-[0.25em] text-neutral-400 uppercase">First to {hud.pointTarget}</span>
                  )}
                  <span className="text-[10px] tracking-[0.25em] text-neutral-400 uppercase">Enemy</span>
                  <span className="text-red-400 font-black text-lg tabular-nums">{hud.winMode === 'points' ? `${hud.redScore}/${hud.pointTarget}` : hud.redScore}</span>
                </>
              ) : (
                <>
                  <span className="text-[10px] tracking-[0.25em] text-neutral-400 uppercase">Kills</span>
                  <span className="text-amber-400 font-black text-lg tabular-nums">
                    {hud.winMode === 'points' ? `${hud.kills}/${hud.pointTarget}` : hud.kills}
                  </span>
                  {hud.winMode === 'timed' ? (
                    <span className="text-neutral-200 font-bold tabular-nums">{fmtTime(hud.timeLeft)}</span>
                  ) : (
                    <span className="text-[10px] tracking-[0.25em] text-neutral-400 uppercase">First to {hud.pointTarget}</span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* kill feed */}
          <div className="absolute right-3 flex flex-col items-end gap-1 pointer-events-none max-w-[46vw]" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 60px)' }}>
            {feed.map((f) => (
              <div key={f.id} className="text-[11px] px-2.5 py-1 rounded-lg bg-black/55 border border-white/10 text-neutral-300">
                {f.msg}
              </div>
            ))}
          </div>

          {/* Bottom HUD clearance (button-overlap fix, Dec 4): the global
              Nexus radio dock occupies the bottom 104px (56px bar + ~48px
              transport strip), so every bottom-anchored control sits 6rem
              above its usual spot — the column/joystick at 10.5rem (bottom
              edge 168px, 64px clear of the dock) and the health/ammo
              readouts at 7.25rem (bottom edge 116px, 12px clear of the
              dock). The Concourse orb lifts clear of the column instead
              (see 'olympus:enyo-orbs' below). */}
          {/* score readout (health bar is the root universal VitalsHud) */}
          <div className="absolute left-4 bottom-[calc(7.25rem+env(safe-area-inset-bottom))] pointer-events-none">
            <div className="text-[11px] text-neutral-400 mt-1 tabular-nums">
              K {hud.kills} · D {hud.deaths}
            </div>
            {hud.protected && (
              <div className="text-[10px] tracking-widest uppercase text-sky-300 mt-1">Spawn shield</div>
            )}
          </div>

          {/* ammo + weapons */}
          <div className="absolute right-4 bottom-[calc(7.25rem+env(safe-area-inset-bottom))] text-right pointer-events-none">
            <div className="text-[10px] tracking-[0.3em] uppercase text-neutral-400">{hud.weaponName}</div>
            <div className="text-3xl font-black tabular-nums">
              {hud.weaponKey === 'knife' ? (
                <span className="text-white text-2xl">KNIFE</span>
              ) : hud.reloading ? <span className="text-amber-400 text-xl">RELOADING</span> : (
                <>
                  <span className={hud.mag === 0 ? 'text-red-400' : 'text-white'}>{hud.mag}</span>
                  <span className="text-neutral-500 text-xl"> / {hud.reserve}</span>
                </>
              )}
            </div>
            {hud.weaponKey === 'knife' && (
              <div className="text-[11px] text-neutral-400 font-bold mt-1">MELEE — NO AMMO</div>
            )}
            {hud.lowAmmo && (
              <div className="text-[11px] text-amber-400 font-bold mt-1">
                {isTouch ? 'LOW AMMO — TAP RELOAD' : 'LOW AMMO — PRESS R'}
              </div>
            )}
            <div className="flex gap-1.5 justify-end mt-1.5">
              {WEAPON_KEYS.map((k, i) => (
                <div
                  key={k}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                    hud.weaponKey === k ? 'border-amber-400/80 text-amber-300 bg-amber-400/10' : 'border-white/15 text-neutral-500'
                  }`}
                >
                  {i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* mute + backpack: the pack rides along — Enyo keeps its own arsenal */}
          <div className="absolute top-3 left-3 flex items-start gap-2">
            <button
              onClick={toggleMute}
              className="px-3 py-2 rounded-lg bg-black/55 border border-white/10 text-[11px] tracking-widest uppercase text-neutral-300 inline-flex items-center gap-2"
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            >
              <AresIcon name={muted ? 'mute' : 'sound'} className="h-3.5 w-3.5" />
              {muted ? 'Muted' : 'Sound on'}
            </button>
            <BackpackHud
              realm="enyo" docked
              realmLabel="Enyo"
              displayNote="The pack rides along — Enyo keeps its own arsenal."
            />
          </div>

          {/* respawn overlay */}
          {!hud.alive && phase === 'playing' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/40">
              <div className="text-center">
                <div className="text-red-500 font-black text-3xl tracking-widest">TAKEN DOWN</div>
                <div className="text-neutral-300 mt-2">Back in {hud.respawnIn}…</div>
              </div>
            </div>
          )}

          {/* mobile controls */}
          {isTouch && phase === 'playing' && !paused && (
            <>
              {/* joystick visual */}
              <div className="absolute left-6 bottom-[calc(10.5rem+env(safe-area-inset-bottom))] w-28 h-28 rounded-full border-2 border-white/25 bg-white/5 pointer-events-none">
                <div
                  className="absolute w-12 h-12 rounded-full bg-white/30 left-1/2 top-1/2"
                  style={{
                    transform: `translate(calc(-50% + ${joy.dx * 32}px), calc(-50% + ${joy.dy * 32}px))`,
                  }}
                />
              </div>
              {/* left FIRE orb (CoD WHILE ADS): upper-left, visible only
                  while ADS — the left index fires while the right thumb
                  drag-aims. Same setFiring path as the right FIRE orb.
                  Always mounted, only faded — never unmounts mid-touch. */}
              <button
                className={`absolute left-5 top-[26%] w-16 h-16 rounded-full bg-red-600/80 border-2 border-red-400/60 text-white font-black text-sm transition-opacity ${aiming ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'} active:bg-red-500 active:scale-95`}
                style={{ touchAction: 'none' }}
                onTouchStart={() => engineRef.current?.setFiring(true)}
                onTouchEnd={() => engineRef.current?.setFiring(false)}
                onTouchCancel={() => engineRef.current?.setFiring(false)}
                aria-label="Fire left"
              >
                FIRE
              </button>
              <div className="absolute right-5 bottom-[calc(10.5rem+env(safe-area-inset-bottom))] flex flex-col items-end gap-3">
                {/* Touch buttons: no preventDefault() here — React attaches
                    touch listeners passively, so it is a no-op that only
                    logs a console error on every tap (ADS round Dec 3). */}
                <div className="flex items-end gap-3">
                  <button
                    className={`w-16 h-16 rounded-full border text-[11px] font-bold ${hud.weaponKey === 'knife' ? 'opacity-40 ' : ''}${aiming ? 'bg-amber-400/50 border-amber-300/80' : 'bg-white/10 border-white/30'} active:bg-amber-400/40 active:scale-95`}
                    style={{ touchAction: 'none' }}
                    onTouchStart={() => { engineRef.current?.setAiming(true); }}
                    onTouchEnd={() => {
                      // The knife has no sight — the AIM orb does nothing
                      // while it is equipped (Dec 4 PvP round).
                      if (hud.weaponKey === 'knife') return;
                      // CoD-faithful toggle (Dec 3): every press flips ADS
                      // on/off (aimTapEnd, lib/enyo/aim.js). ADS engages
                      // the moment the orb is pressed, so holding still
                      // aims while held — it stays on after release until
                      // the next tap. No press-duration measurement: under
                      // a slow frame rate a tap's touchstart/touchend can
                      // be processed seconds apart, so any duration
                      // threshold would misread taps as holds.
                      const r = aimTapEnd(aimToggleRef.current.latched);
                      aimToggleRef.current.latched = r.latched;
                      engineRef.current?.setAiming(r.aiming);
                    }}
                    onTouchCancel={() => { aimToggleRef.current.latched = false; engineRef.current?.setAiming(false); }}
                    aria-label="Aim down sights"
                  >
                    AIM
                  </button>
                  <button
                    className="w-20 h-20 rounded-full bg-red-600/80 border-2 border-red-400/60 text-white font-black text-sm active:bg-red-500 active:scale-95"
                    style={{ touchAction: 'none' }}
                    onTouchStart={() => engineRef.current?.setFiring(true)}
                    onTouchEnd={() => engineRef.current?.setFiring(false)}
                    onTouchCancel={() => engineRef.current?.setFiring(false)}
                    aria-label="Fire"
                  >
                    FIRE
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    className="w-14 h-14 rounded-full bg-white/10 border border-white/30 text-[10px] font-bold"
                    onTouchStart={() => engineRef.current?.jump()}
                    aria-label="Jump"
                  >
                    JUMP
                  </button>
                  <button
                    className="w-14 h-14 rounded-full bg-white/10 border border-white/30 text-[10px] font-bold"
                    onTouchStart={() => engineRef.current?.reload()}
                    aria-label="Reload"
                  >
                    RELOAD
                  </button>
                  <button
                    className="w-14 h-14 rounded-full bg-white/10 border border-white/30 text-[10px] font-bold"
                    onTouchStart={() => engineRef.current?.cycleWeapon()}
                    aria-label="Swap weapon"
                  >
                    SWAP
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ================= PAUSED ================= */}
      {phase === 'playing' && paused && (
        <div
          className="absolute inset-0 bg-black/70 flex items-center justify-center"
          onClick={() => { fx.tap(); engineRef.current?.resume(); }}
        >
          <div className="text-center">
            <div className="mx-auto mb-3 flex justify-center" style={{ color: ARES.goldSoft }}>
              <AresIcon name="play" className="h-10 w-10" />
            </div>
            <div className="text-2xl font-black tracking-widest">PAUSED</div>
            <div className="text-neutral-400 mt-2 text-sm">Click to jump back in</div>
            {/* Backpack on the pause screen: opening it must not resume,
                so its clicks stop here instead of bubbling to the overlay. */}
            <div className="mt-5 flex justify-center" onClick={(e) => e.stopPropagation()}>
              <BackpackHud
                realm="enyo" docked
                realmLabel="Enyo"
                displayNote="The pack rides along — Enyo keeps its own arsenal."
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= GAME OVER ================= */}
      {phase === 'over' && result && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-5 overflow-y-auto overflow-hidden">
          <img
            src="/images/enyo/enyo-bg.webp"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.9) 100%)' }}
          />
          <AresPanel className="relative max-w-md w-full p-8 text-center my-8">
            <div className="mx-auto mb-4 flex justify-center" style={{ color: result.won ? ARES.goldSoft : '#f87171' }}>
              <AresIcon name={result.won ? 'trophy' : 'skull'} className="h-12 w-12" />
            </div>
            <div className={`text-5xl font-black tracking-widest ${result.won ? 'text-amber-400' : 'text-red-500'}`}>
              {result.won ? 'VICTORY' : 'DEFEAT'}
            </div>
            <div className="text-neutral-400 mt-2">{result.reason}</div>
            {result.winMode && (
              <div className="text-[11px] tracking-widest uppercase text-neutral-500 mt-1">
                {result.winMode === 'timed' ? `Timed match — ${fmtTime(TIMED_MATCH_SECONDS)}` : `Point play — first to ${result.pointTarget}`}
              </div>
            )}
            {result.mode === 'tdm' && (
              <div className="mt-4 text-xl font-bold tabular-nums">
                <span className="text-blue-400">{result.blueScore}</span>
                <span className="text-neutral-500 mx-2">—</span>
                <span className="text-red-400">{result.redScore}</span>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3 mt-6">
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="text-2xl font-black tabular-nums">{result.kills}</div>
                <div className="text-[10px] tracking-widest uppercase text-neutral-500">Kills</div>
              </div>
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="text-2xl font-black tabular-nums">{result.deaths}</div>
                <div className="text-[10px] tracking-widest uppercase text-neutral-500">Deaths</div>
              </div>
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="text-2xl font-black tabular-nums">{result.accuracy}%</div>
                <div className="text-[10px] tracking-widest uppercase text-neutral-500">Accuracy</div>
              </div>
            </div>
            <AresButton icon="rotate" tone="gold" onClick={deploy} className="mt-8 w-full">
              PLAY AGAIN
            </AresButton>
            <AresButton icon="grid" tone="ghost" onClick={exitToMenu} className="mt-3 w-full">
              CHANGE ARENA
            </AresButton>
          </AresPanel>
        </div>
      )}
      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
