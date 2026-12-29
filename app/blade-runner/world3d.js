// app/blade-runner/world3d.js
// BLADE RUNNER 3D scene — procedural CGI only, no GLBs, no video.
//
// Night, rain, wet ground, three cities in 2049 temperatures (teal /
// gold / orange), Tyrell pyramids glowing gold above the blue street,
// giant animated holograms (a hero + a smaller second) on façades per city, searchlights,
// crowd silhouettes with umbrellas, steam, retrofit neon clutter, a
// drifting off-world blimp, a continuous train loop around each city,
// and the flyable spinner with its spinning roof beacon — plus the
// summonable see-through ORB SPACESHIP (OrbCraft.jsx, Merlin Dec 6
// ~10:48), the Mars 2 orb adapted for Blade Runner — plus the wasteland
// render cutoff border (Dec 7): only the nearest city renders at a
// time, with a 150 m grace band on both sides of the border and a cheap
// silhouette for the cities that are off.
//
// Patterns follow app/annwn/world3d.js: Canvas + useFrame camera rig,
// instanced meshes for the repeated city fabric, canvas textures for
// the holo ads and pyramid windows. First-person walk; the camera rig
// lives here so the page shell stays lean.

import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  BLADE_RUNNER_SEED,
  EYE_HEIGHT,
  FOG_DENSITY,
  PLAZA_RADIUS,
  RAIN_BOX,
  RAIN_DROPS,
  RAIN_FALL_SPEED,
  RUN_SPEED,
  SPAWN,
  STATIONS,
  TRAIN_CAR_LENGTH,
  TRAIN_CARS,
  TRAIN_RAIL_HEIGHT,
  WALK_SPEED,
  cityByKey,
  collideBuildings3D,
  hashSeed,
  makeWorld,
  megastructureCollisionBoxes,
  mulberry32,
  nearestCity,
  regionAt,
  resolveRigMode,
  roofHeightAt,
  trainAdvanceT,
  trainLoop,
  trainLoopCircumference,
  trainPointAt,
  yawToHeadingDeg,
} from '@/lib/blade-runner/world';
import { flyPitchLookOffset, lookPitchStep } from '@/lib/blade-runner/look';
import {
  WRAP_LIT_RATIO,
  WRAP_PALETTE,
  WRAP_REPEAT_Y,
  WRAP_TEXTURE_COLS,
  WRAP_TEXTURE_ROWS,
  WRAP_VARIANTS,
  facePoint,
  makeBuildingWraps,
  wrapWarmBias,
 } from '@/lib/blade-runner/wraps';
// BUILDING INTERIORS (Phase 1: Tyrell HQ + the Bradbury) — pure node-safe
// registry, shell measurement, portal math, layouts, collision, fit gate.
import {
  ELEVATOR_DWELL_S,
  entryLocalPoint,
  ELEVATOR_RIDE_S,
  INTERIOR_REGISTRY,
  INTERIOR_TILE_M,
  PORTAL_FADE_S,
  PORTAL_PRELOAD_M,
  PORTAL_UNMOUNT_S,
  activeInteriorLights,
  buildingBeacons,
  exitPortalCrossing,
  exitPortalFor,
  interiorLayout,
  localToWorld,
  measureInteriorShell,
  portalCrossing,
  portalFor,
  roofPortalCrossing,
  roofPortalFor,
  RUIN_PORTAL_NEON,
  stepInterior,
  worldToLocal,
} from '@/lib/blade-runner/interiors';
import { advanceDoorT, bridgePlate, containRiderInCar, liftWaitsAtStop, nextLiftAction, rideDurationS } from '@/lib/blade-runner/elevator';
// THE MEMORY VAULT (Merlin, Dec 8, 2026) — pure lib: addresses, orb
// sizes, labels, copy rules. No three.js here.
import {
  VAULT_BUILDING_ID,
  VAULT_CABINET_HEIGHT,
  VAULT_CABINET_WIDTH,
  VAULT_CABINET_X,
  VAULT_MAKER_ORB,
  VAULT_ORB_INNER_RADIUS,
  VAULT_ORB_RADIUS,
  VAULT_SHELF_BOARD_Y,
  VAULT_TERMINAL,
  vaultAddressKey,
  vaultIndentPosition,
  vaultOrbLabel,
} from '@/lib/blade-runner/memory-vault';
// WASTELAND RENDER CUTOFF (Dec 7, 2026) — the invisible border midway
// through each wasteland stretch: only the nearest city plus any city in
// the 150 m grace band renders; off cities keep a cheap silhouette.
// Pure, node-safe (lib/blade-runner/render-cutoff.js).
import {
  activeCitiesAt,
  partitionRuinGround,
  renderSetAt,
  ruinsByCell,
  silhouetteBoxes,
  silhouetteColor,
  silhouetteMegaColor,
} from '@/lib/blade-runner/render-cutoff';
import {
  spinnerBeaconAngle,
  spinnerStep,
} from '@/lib/blade-runner/spinner';
// AIR TAXI (Merlin, Dec 28 2026): tap the parked spinner to board,
// PASSENGER (autopilot ride) or DRIVER (the flight above). Pure
// logic in lib/blade-runner/air-taxi.js; the body wears the
// circuit-koi wrap blended with a low emissive glow.
import {
  AIR_TAXI_BODY_COLOR,
  AIR_TAXI_WRAP_EMISSIVE_INTENSITY,
  AIR_TAXI_WRAP_REPEAT_X,
  AIR_TAXI_WRAP_REPEAT_Y,
  AIR_TAXI_WRAP_TEXTURE_ID,
  taxiRideStep,
} from '@/lib/blade-runner/air-taxi';
import { OrbModel, OrbRig } from './OrbCraft';
// ZOMBIES mode: Umbrella Corp building sites (one per city) + the
// mode's 3D seat (building, zombie figures, horn drops, tracer).
import { umbrellaSites } from '@/lib/blade-runner/zombies';
import { ZombiesScene } from '@/components/blade-runner/ZombiesScene';
// COMBAT (Dec 15, 2026): Enyo's aim stance machine + the Alien/
// Predator combat-effect renderer (projectile/slash/hit burst +
// saber viewmodel) ride the street; the page owns the state in
// combatRef, the rig applies stance scales/FOV/jump per frame and
// reports vehicle position for ram damage.
import { fovFor, lookScale, moveSpeedScale, setSprintHeld, updateAim } from '@/lib/enyo/aim';
import { COMBAT_NUMBERS, sprintWanted } from '@/lib/blade-runner/combat';
import { tickCombatEffects } from '@/lib/alien-predator/shared';
import { CombatEffects } from '@/components/alien-predator/shared-scene';
import { HorseFigureR3F } from '@/components/horse/HorseMount';
import { ElementDropsR3F } from '@/components/creatures/ElementDrops';
import { horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';
// TERRAIN (Dec 6): ground texture data + draw lists (seeded, node-safe);
// the painters below only execute them.
import {
  STREET_TEXTURE_SIZE,
  WASTE_TILE_REPEAT,
  WASTE_TILE_SIZE,
  makeRuinGround,
  makeStreetPlan,
  makeWastelandPlan,
  streetDrawList,
  wasteDrawList,
} from '@/lib/blade-runner/terrain';
// PHOTO TEXTURES (Dec 6): Merlin's own wraps / ruins / projections —
// registries + deterministic assignment (pure, node-safe) in
// lib/blade-runner/textures.js; the files are catalogued in
// lib/textures/catalog.js and read through texturePath, never a bare
// string. Three sets of 50: wraps 50, ruins 44 received (+ 6 empty
// slots — md5-verified, the "50 of 50" ruin count is short by 6),
// projections 50; the street photo + 2 floor extras are singletons;
// train-car wraps 24 of 24, track graphics 3 of 3, car wrap 1 of 1.
import {
  CAR_WRAP_L,
  CAR_WRAP_OFFSET,
  CAR_WRAP_TEXTURE_ID,
  CAR_WRAP_W,
  FLOOR_TEXTURE_IDS,
  PROJECTION_OFFSET,
  PROJECTION_CYCLE_S,
  PROJECTION_SCROLL_RATE,
  PROJECTION_TEXTURE_IDS,
  STREET_TEXTURE_ID,
  TRACK_TEXTURE_IDS,
  TRAIN_CAR_BLEND_BAND_OFFSET,
  TRAIN_CAR_BLEND_BAND_W,
  TRAIN_CAR_PANEL_H,
  TRAIN_CAR_PANEL_OFFSET,
  WRAP_BLEND_BAND_OFFSET,
  WRAP_BLEND_BAND_W,
  WRAP_PANEL_H,
  WRAP_PANEL_OFFSET,
  WRAP_PANEL_Y,
  WRAP_TEXTURE_IDS,
  makeProjections,
  makeWrapBlendBands,
  makeWrapPanels,
  projectionPlaneSize,
  projectionScrollDir,
  ruinTextureForIndex,
  trainCarBlendBandsForCity,
  trainCarPanelSize,
  trainCarPanelsForCity,
  wrapBlendMode,
  wrapPanelSize,
} from '@/lib/blade-runner/textures';
import { textureById, texturePath } from '@/lib/textures/catalog';
import { getParticleTexture } from '@/lib/particles/sprites';
import { createTextureCache, createTextureQueue } from '@/lib/blade-runner/interior-textures';
// SPINNER LIGHT (Dec 6 camera+light round): the roof beacon wears the
// Fortress beam wrap — the same construction PlutoWorld applies to its
// beacon pillar (lib/fortress/blue-light.js): makeBlueLightMaterial
// outer (repeat 2, opacity 0.35) + inner core (repeat 1, opacity 0.3),
// scrolled downward every frame (0.12 / 0.2 per s).
import {
  BLUE_LIGHT_OPACITY_INNER,
  BLUE_LIGHT_OPACITY_OUTER,
  BLUE_LIGHT_REPEAT_X_INNER,
  BLUE_LIGHT_REPEAT_X_OUTER,
  BLUE_LIGHT_SCROLL_INNER,
  BLUE_LIGHT_SCROLL_OUTER,
  makeBlueLightMaterial,
  scrollBlueLight,
} from '@/lib/fortress/blue-light';
// Light sources, bigger scale (Merlin, Dec 6, 2026): the user, the
// windows and the holograms are light sources too — the same
// glow-up concept as the Mars 2 night-lighting round, one scale
// bigger. Pure math + constants in lib/light-sources.js.
import {
  HOLO_LIGHT_DECAY,
  HOLO_LIGHT_DIST,
  HOLO_LIGHT_MAX,
  HOLO_LIGHT_POOL,
  POOL_LIGHT_MAX_DIST_M,
  SPINNER_SPOT_ANGLE,
  SPINNER_SPOT_COLOR,
  SPINNER_SPOT_DECAY,
  SPINNER_SPOT_DIST,
  SPINNER_SPOT_INTENSITY,
  SPINNER_SPOT_PENUMBRA,
  SPINNER_SPOT_TARGET_AHEAD_M,
  TRAIN_BEAM_LENGTH_M,
  TRAIN_BEAM_OPACITY,
  TRAIN_BEAM_RADIUS_M,
  TRAIN_HEADLIGHT_ANGLE,
  TRAIN_HEADLIGHT_COLOR,
  TRAIN_HEADLIGHT_DECAY,
  TRAIN_HEADLIGHT_DISTANCE,
  TRAIN_HEADLIGHT_INTENSITY,
  TRAIN_HEADLIGHT_PENUMBRA,
  TRAIN_HEADLIGHT_TARGET_AHEAD_M,
  TRAIN_LAMP_OFFSET_X,
  TRAIN_LAMP_Y,
  USER_LIGHT_BR_DIST,
  USER_LIGHT_BR_MAX,
  USER_LIGHT_COLOR,
  USER_LIGHT_DECAY,
  WINDOW_LIGHT_COOL,
  WINDOW_LIGHT_DIST,
  WINDOW_LIGHT_MAX,
  WINDOW_LIGHT_POOL,
  WINDOW_LIGHT_WARM,
  nearestSources,
  planeNormalFromRy,
  poolLightIntensity,
} from '@/lib/light-sources';

// Tinted darks only — never pure black (checklist item 10).
// (INK was the old flat ground colour; the ground now carries a texture.)
const STREET_BLUE = '#0d1420';
const CONCRETE = '#3a3630';
const DUST = '#4a3826';

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();

// --- canvas textures (procedural, seeded look) -----------------------------

// Soft blend-band gradient (Dec 6 — the half-building blend rule):
// a horizontal alpha gradient, dark in the middle fading to
// transparent at both edges, so the band hides the hard cut between
// two half-panels without drawing a hard line of its own. One
// texture, shared by the building bands and the train-car bands.
function blendBandTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 8;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, 'rgba(8, 10, 14, 0)');
  grad.addColorStop(0.5, 'rgba(8, 10, 14, 0.85)');
  grad.addColorStop(1, 'rgba(8, 10, 14, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 8);
  return new THREE.CanvasTexture(c);
}

// variant 'face': the geisha-ad read (hero holo). Variant 'text': a big
// glowing wordmark + scanlines (the second, smaller holo).
function holoTexture(label, color, variant = 'face') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#101018';
  g.fillRect(0, 0, 256, 384);
  if (variant === 'text') {
    g.fillStyle = color;
    g.font = 'bold 38px sans-serif';  // 38px: 'REPLICANTS' (10 chars) still fits the 256px canvas
    g.textAlign = 'center';
    g.fillText(label, 128, 170);
    g.fillRect(48, 190, 160, 4);
    g.font = '16px sans-serif';
    g.fillStyle = '#f2e8dc';
    g.fillText('A NEW LIFE AWAITS YOU', 128, 240);
    g.fillText('IN THE OFF-WORLD COLONIES', 128, 264);
    g.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let y = 0; y < 384; y += 6) g.fillRect(0, y, 256, 2);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  // A stylised face: pale oval, dark eyes, red lips — the geisha-ad read.
  g.fillStyle = '#f2e8dc';
  g.beginPath();
  g.ellipse(128, 150, 62, 82, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#101018';
  g.beginPath();
  g.ellipse(106, 132, 10, 6, -0.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(150, 132, 10, 6, 0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#d21f3c';
  g.beginPath();
  g.ellipse(128, 196, 16, 7, 0, 0, Math.PI * 2);
  g.fill();
  // Hair sweep.
  g.fillStyle = '#101018';
  g.beginPath();
  g.ellipse(128, 96, 66, 34, 0, Math.PI, 0);
  g.fill();
  // The ad copy, big and glowing.
  g.fillStyle = color;
  g.font = 'bold 30px sans-serif';
  g.textAlign = 'center';
  g.fillText(label, 128, 300);
  g.font = '16px sans-serif';
  g.fillStyle = '#f2e8dc';
  g.fillText('A NEW LIFE AWAITS YOU', 128, 330);
  g.fillText('IN THE OFF-WORLD COLONIES', 128, 352);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function pyramidWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  // Seeded, not Math.random: the pyramid reads the same on every mount.
  const rng = mulberry32(hashSeed(`${BLADE_RUNNER_SEED}-PYRAMID`));
  g.fillStyle = WRAP_PALETTE.pyramidWall;
  g.fillRect(0, 0, 128, 128);
  for (let y = 4; y < 128; y += 10) {
    for (let x = 4; x < 128; x += 10) {
      const roll = rng();
      const lit = roll < 0.55;
      g.fillStyle = !lit ? WRAP_PALETTE.pyramidOff
        : roll < 0.05 ? WRAP_PALETTE.windowWarmHot
        : roll < 0.4 ? WRAP_PALETTE.windowWarm : WRAP_PALETTE.windowWarmHi;
      g.fillRect(x, y, 5, 6);
    }
  }
  // Stepped-terrace lines — the pyramid reads as terraces, not a slab.
  g.fillStyle = WRAP_PALETTE.pyramidLine;
  for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The building wrap: a lit-window grid on a tinted wall, drawn per
// (variant, city temperature). Seeded so the skyline is stable across
// mounts. One texture tiles 1x / 2x / 4x by height bucket (see
// WRAP_REPEAT_Y) so a floor reads ~3 m on any tower. The bottom of the
// texture is street level; one full row is a lit sky-lobby floor — a
// bright band that repeats with the tiling and reads as intentional
// architecture rather than a stretched shopfront.
function buildingWrapTexture(variant, temp) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  const rng = mulberry32(hashSeed(`WRAP-${variant}-${temp}`));
  const wall = WRAP_PALETTE.wall[temp] || WRAP_PALETTE.wall.teal;
  const off = WRAP_PALETTE.windowOff[temp] || WRAP_PALETTE.windowOff.teal;
  const litRatio = WRAP_LIT_RATIO[variant];
  const warmBias = wrapWarmBias(temp);
  g.fillStyle = wall;
  g.fillRect(0, 0, 128, 256);
  // Panel seams + floor lines: the retrofit read — old concrete
  // crusted with new work.
  g.fillStyle = WRAP_PALETTE.panelLine;
  for (let x = 0; x <= 128; x += 16) g.fillRect(x, 0, 1, 256);
  for (let y = 0; y <= 256; y += 16) g.fillRect(0, y, 128, 1);
  // Grime streaks running down the face.
  for (let i = 0; i < 10; i++) {
    g.fillStyle = WRAP_PALETTE.grime;
    g.globalAlpha = 0.12 + rng() * 0.2;
    g.fillRect(Math.floor(rng() * 120), Math.floor(rng() * 200), 2 + Math.floor(rng() * 4), 20 + Math.floor(rng() * 36));
  }
  g.globalAlpha = 1;
  const lobbyRow = Math.floor(rng() * WRAP_TEXTURE_ROWS);
  for (let row = 0; row < WRAP_TEXTURE_ROWS; row++) {
    for (let col = 0; col < WRAP_TEXTURE_COLS; col++) {
      const x = col * 16 + 2;
      const y = row * 16 + 2;
      const lit = row === lobbyRow || rng() < litRatio;
      if (!lit) {
        g.fillStyle = off;
        g.fillRect(x, y, 12, 12);
        continue;
      }
      const warmRoll = rng();
      if (warmRoll < warmBias * 0.85) g.fillStyle = WRAP_PALETTE.windowWarm;
      else if (warmRoll < warmBias) g.fillStyle = WRAP_PALETTE.windowWarmHi;
      else if (rng() < 0.12) g.fillStyle = WRAP_PALETTE.windowWarmHot;
      else g.fillStyle = WRAP_PALETTE.windowCool;
      g.fillRect(x, y, 12, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Vertical neon sign: a column of glowing glyph blocks on a
// transparent ground, drawn in white so the per-instance neon colour
// tints it (the 1982 signs are stacked kanji/kana columns).
function neonSignTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const rng = mulberry32(hashSeed('NEON-SIGN'));
  g.clearRect(0, 0, 64, 256);
  g.fillStyle = '#ffffff';
  g.shadowColor = '#ffffff';
  g.shadowBlur = 10;
  for (let i = 0; i < 4; i++) {
    const cy = 30 + i * 56;
    g.fillRect(28, cy - 16, 8, 32);
    g.fillRect(14, cy - 10, 36, 6);
    g.fillRect(14, cy + 4, 36, 6);
    if (rng() < 0.7) {
      g.beginPath();
      g.arc(32, cy + 16, 4, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Stall awning: striped canopy with a scalloped valance, drawn in
// white/grey so the stall's neon colour tints it.
function awningTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 64);
  for (let x = 0; x < 128; x += 16) {
    g.fillStyle = (x / 16) % 2 === 0 ? '#ffffff' : '#7d838c';
    g.fillRect(x, 0, 16, 52);
  }
  g.fillStyle = '#ffffff';
  for (let x = 0; x < 128; x += 16) {
    g.beginPath();
    g.arc(x + 8, 52, 8, 0, Math.PI);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Wallace tower: bare brutalist bronze, almost empty by design —
// sparse vertical gold slit windows, nothing more.
function wallaceTowerTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  const rng = mulberry32(hashSeed('WALLACE-TOWER'));
  g.fillStyle = WRAP_PALETTE.towerWall;
  g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = WRAP_PALETTE.towerBand;
    g.fillRect(0, y, 128, 2);
  }
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 6; col++) {
      if (rng() > 0.18) continue;
      g.fillStyle = rng() < 0.7 ? '#d9a441' : '#ffd27a';
      g.fillRect(col * 21 + 9, row * 16 + 3, 3, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ruined Vegas casino tower: dust-brown wall, mostly dark windows,
// a few dying amber ones, a few broken out.
function vegasRuinTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const rng = mulberry32(hashSeed('VEGAS-RUIN'));
  g.fillStyle = WRAP_PALETTE.ruinWall;
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const r = rng();
      if (r < 0.08) g.fillStyle = WRAP_PALETTE.ruinLit;
      else if (r < 0.2) g.fillStyle = WRAP_PALETTE.ruinBroken;
      else g.fillStyle = WRAP_PALETTE.ruinOff;
      g.fillRect(col * 16 + 3, row * 16 + 3, 10, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// HOT AIR BALLOON HOLIDAY WRAP (Merlin, Dec 24 2026: "Rap [wrap] the
// hot air balloon in blade runner and give it a message that reads
// 'Happy Holidays'"). The drifting off-world blimp is the balloon:
// its envelope was a bare flat-colour sphere, now it wears the
// holiday graphic (pine sprigs + gold ornaments on emerald, the
// plaza photo-function wrap) mirrored in every edge as map AND
// emissiveMap so it glows against the night, and its side screens
// carry the message. Gondola + tail fins wear the same graphic.
const BLIMP_WRAP_ID = 'photo-function-wrap';
const BLIMP_MESSAGE = 'HAPPY HOLIDAYS';

function blimpScreenTexture(accent = '#ffd27a') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#06231a';
  g.fillRect(0, 0, 512, 96);
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.strokeRect(6, 6, 500, 84);
  // Gold ornament dots along the border.
  g.fillStyle = '#ffd27a';
  for (let x = 32; x < 512; x += 48) {
    g.beginPath(); g.arc(x, 14, 4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x, 82, 4, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = accent;
  g.font = 'bold 44px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = accent;
  g.shadowBlur = 12;
  g.fillText(BLIMP_MESSAGE, 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- ground textures (TERRAIN, Dec 6) ---------------------------------------
// The phone video proves the ground reads as a pure black void. The fix
// is texture, not geometry: a 1:1 street canvas per city disc (wet
// asphalt, lane dashes, crosswalks, drains, plaza + station paving) and
// a tileable cracked-earth canvas repeated over the wasteland plane.
// Annwn pattern: lib/blade-runner/terrain.js builds the seeded draw
// lists; this painter only executes them — no Math.random here, so the
// ground is deterministic per seed. Tinted blacks only, never pure black.

// Puddle breathing (living light, house rule): the neon puddles shimmer
// with the rain instead of sitting flat.
// Puddle breathing: base 0.15 + pulse 0.03 = 0.15–0.18. Merge of
// TERRAIN's breathing (base 0.12) and ENVIRONMENT's raise (0.14 → 0.18):
// the floor sits above terrain's, the peak lands on environment's.
const PUDDLE_BASE_OPACITY = 0.15;
const PUDDLE_PULSE = 0.03;

// Execute one lib draw list onto a canvas. Op shapes are documented in
// lib/blade-runner/terrain.js (streetDrawList / wasteDrawList).
// images: { streetPhoto } — the loaded street photo element, or null
// while it loads; a 'photo' op with no image is skipped, so the
// painted base shows until the photo arrives.
function paintGroundTexture(list, size, images = null) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const op of list) {
    if (op.kind === 'fill') {
      g.fillStyle = op.style;
      g.fillRect(0, 0, size, size);
    } else if (op.kind === 'photo') {
      const img = images && images.streetPhoto;
      if (img) {
        // Mirrored in every edge (house rule): alternate tiles flip
        // horizontally / vertically, so the photo tiles with no seam
        // and the dash bands stay on the street lines.
        const tile = op.tile;
        let cy = 0;
        for (let y = 0; y < size; y += tile, cy++) {
          let cx = 0;
          for (let x = 0; x < size; x += tile, cx++) {
            g.save();
            g.translate(x + tile / 2, y + tile / 2);
            g.scale(cx % 2 === 0 ? 1 : -1, cy % 2 === 0 ? 1 : -1);
            g.drawImage(img, -tile / 2, -tile / 2, tile, tile);
            g.restore();
          }
        }
      }
    } else if (op.kind === 'rect') {
      g.save();
      g.translate(op.x, op.y);
      if (op.rot) g.rotate(op.rot);
      g.fillStyle = op.style;
      g.fillRect(-op.w / 2, -op.h / 2, op.w, op.h);
      g.restore();
    } else if (op.kind === 'circle') {
      g.fillStyle = op.style;
      g.beginPath();
      g.arc(op.x, op.y, op.r, 0, Math.PI * 2);
      g.fill();
    } else if (op.kind === 'ellipse') {
      g.fillStyle = op.style;
      g.beginPath();
      g.ellipse(op.x, op.y, op.rx, op.ry, op.rot, 0, Math.PI * 2);
      g.fill();
    } else if (op.kind === 'ring') {
      g.strokeStyle = op.style;
      g.lineWidth = op.width;
      g.beginPath();
      g.arc(op.x, op.y, op.r, 0, Math.PI * 2);
      g.stroke();
    } else if (op.kind === 'line') {
      g.strokeStyle = op.style;
      g.lineWidth = op.width;
      g.beginPath();
      g.moveTo(op.x1, op.y1);
      g.lineTo(op.x2, op.y2);
      g.stroke();
    } else if (op.kind === 'polyline') {
      g.strokeStyle = op.style;
      g.lineWidth = op.width;
      g.beginPath();
      op.pts.forEach(([x, y], i) => {
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.stroke();
    } else if (op.kind === 'radial') {
      const grad = g.createRadialGradient(op.x, op.y, 0, op.x, op.y, op.r);
      for (const [offset, color] of op.stops) grad.addColorStop(offset, color);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(op.x, op.y, op.r, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function streetTexture(city, streetPhoto) {
  const plan = makeStreetPlan(city);
  return paintGroundTexture(streetDrawList(city, plan), STREET_TEXTURE_SIZE, { streetPhoto });
}

function wasteTexture() {
  const plan = makeWastelandPlan();
  const tex = paintGroundTexture(wasteDrawList(plan), WASTE_TILE_SIZE);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(WASTE_TILE_REPEAT, WASTE_TILE_REPEAT);
  return tex;
}

// --- static pieces ----------------------------------------------------------

function Ground({ world }) {
  // TERRAIN (Dec 6): the ground is textured, not flat colour — the video's
  // black void was the untextured plane. The wet reflection stays
  // (roughness/metalness unchanged); the street texture also feeds the
  // emissive slot at low intensity so the markings read at night, when
  // the only light is neon and haze.
  //
  // PHOTO TEXTURES (Dec 6): Merlin's street photo is the city street
  // surface. It loads async; until it arrives the painted base shows
  // (the painter skips the photo op with no image), then the canvas
  // repaints with the photo tiled as the base.
  const [streetPhoto, setStreetPhoto] = useState(null);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => { if (alive) setStreetPhoto(img); };
    img.src = texturePath(STREET_TEXTURE_ID);
    return () => { alive = false; };
  }, []);
  const wasteTex = useMemo(() => wasteTexture(), []);
  const streetTex = useMemo(() => {
    const m = new Map();
    for (const city of world.cities) m.set(city.key, streetTexture(city, streetPhoto));
    return m;
  }, [world, streetPhoto]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[6000, 6000]} />
        <meshStandardMaterial map={wasteTex} roughness={0.22} metalness={0.55} />
      </mesh>
      {world.cities.map((city) => (
        <mesh key={city.key} rotation={[-Math.PI / 2, 0, 0]} position={[city.cx, 0.02, city.cz]}>
          <circleGeometry args={[city.radius + 60, 48]} />
          <meshStandardMaterial
            map={streetTex.get(city.key)}
            emissiveMap={streetTex.get(city.key)}
            emissive="#ffffff"
            emissiveIntensity={0.3}
            roughness={0.18}
            metalness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

function CityFabric({ city, index }) {
  const buildingsRef = useRef(null);
  const signsRef = useRef(null);
  const vSignsRef = useRef(null);
  const windowsRef = useRef(null);
  const clutterRef = useRef(null);
  const puddlesRef = useRef(null);
  const wrapRefs = useRef({});
  const wrapMatsRef = useRef({});
  const panelRefs = useRef({});
  const panelMatsRef = useRef({});
  const bandRefs = useRef(null);
  const signTex = useMemo(() => neonSignTexture(), []);
  // One wrap texture per (variant, height bucket): the base canvas is
  // shared, the bucket clone only changes the vertical tiling.
  const wrapTex = useMemo(() => {
    const out = {};
    for (const v of WRAP_VARIANTS) {
      const base = buildingWrapTexture(v, city.temp);
      for (let b = 0; b < WRAP_REPEAT_Y.length; b++) {
        const t = base.clone();
        t.repeat.set(1, WRAP_REPEAT_Y[b]);
        t.needsUpdate = true;
        out[`${v}-${b}`] = t;
      }
    }
    return out;
  }, [city]);

  // Wrap slots: every building face, grouped by (variant, height
  // bucket) so each slot is one instanced mesh sharing one tiled
  // texture. The wrap is mirrored on all four faces of every building.
  const wrapSlots = useMemo(() => {
    const specs = makeBuildingWraps(city);
    const slots = {};
    specs.forEach((spec, bi) => {
      const b = city.buildings[bi];
      const key = `${spec.variant}-${spec.bucket}`;
      if (!slots[key]) slots[key] = [];
      for (const face of spec.faces) slots[key].push({ b, face });
    });
    return slots;
  }, [city]);

  // PHOTO TEXTURES (Dec 6): Merlin's wrap panels — HALF-BUILDING
  // BLEND RULE: two half-panels per building face, wearing
  // consecutive wraps, with a soft blend band at the centre seam.
  // Grouped by (texture, stretch/mirror mode, repeat) so each slot
  // is one instanced mesh sharing one photo mapping: stretch spans
  // the half-face, mirror tiles the art across it at ~natural
  // width (wrapBlendMode picks per half). The plane is unit
  // geometry; the matrix scales it to the half-face width, so
  // faces of any width share the instancing.
  const panelSlots = useMemo(() => {
    const specs = makeWrapPanels(city, index);
    const slots = {};
    // Two half-panels per building: the spec carries its own
    // buildingIndex — the spec index is NOT the building index
    // (that mis-index crashed facePoint on building.w for every
    // second half, and the canvas never mounted).
    specs.forEach((s) => {
      const e = textureById(s.textureId);
      const natural = wrapPanelSize(e.width, e.height).w;
      const { mode, repeat } = wrapBlendMode(natural, s.width);
      const key = `${s.textureId}|${mode}|${repeat}`;
      if (!slots[key]) slots[key] = [];
      slots[key].push({ ...s, b: city.buildings[s.buildingIndex], mode, repeat });
    });
    return slots;
  }, [city, index]);
  const panelTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const m = new Map();
    for (const key of Object.keys(panelSlots)) {
      const [id, , repeat] = key.split('|');
      const t = loader.load(texturePath(id));
      t.wrapS = THREE.MirroredRepeatWrapping;
      t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(Number(repeat), 1);
      m.set(key, t);
    }
    return m;
  }, [panelSlots]);
  // Blend bands: one soft vertical strip per building at its face
  // centre — the seam between its two half-panels.
  const bandSlots = useMemo(
    () => makeWrapBlendBands(city).map((s, i) => ({ ...s, b: city.buildings[i] })),
    [city],
  );
  const bandTex = useMemo(() => blendBandTexture(), []);
  // RENDER CUTOFF (Dec 7): cities mount and unmount as the walker
  // crosses the border — R3F disposes geometries/materials on unmount
  // but never the textures their materials reference, so a remounted
  // city would leak a whole texture set per crossing (probe run 1:
  // textures in GPU memory grew 69 -> 235 across one walk). Every
  // per-city component that creates textures/materials imperatively
  // disposes them once, at unmount, through this hook. The list is
  // useMemo'd, so the cleanup fires only at unmount; dispose is safe
  // to call twice, and components that never unmount (Trains, Ground,
  // Projectors) need nothing.
  const disposables = useMemo(() => [
    signTex,
    bandTex,
    ...Object.values(wrapTex),
    ...panelTex.values(),
  ], [signTex, bandTex, wrapTex, panelTex]);
  useDisposeOnUnmount(disposables);

  // Living light: the lit windows breathe, slowly, out of phase per
  // slot — the skyline never sits perfectly still.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    Object.entries(wrapMatsRef.current).forEach(([, m], i) => {
      if (!m) return;
      m.color.setScalar(0.9 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.45 + i * 1.7)));
    });
  });

  // Living light on the photo panels too (standing wrap rule: light
  // animates on wraps) — same slow breathe as the procedural wraps,
  // out of phase per texture, so the art never sits perfectly still.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    Object.entries(panelMatsRef.current).forEach(([, m], i) => {
      if (!m) return;
      m.color.setScalar(0.92 + 0.08 * (0.5 + 0.5 * Math.sin(t * 0.45 + i * 1.7)));
    });
  });

  const puddleMatRef = useRef(null);

  // TERRAIN (Dec 6): living light — the neon puddles breathe with the
  // rain instead of sitting flat. Phase differs per city (index).
  useFrame(({ clock }) => {
    const m = puddleMatRef.current;
    if (!m) return;
    const t = clock.elapsedTime;
    m.opacity = PUDDLE_BASE_OPACITY + PUDDLE_PULSE * (0.5 + 0.5 * Math.sin(t * 0.9 + index * 2.1));
  });

  const windows = useMemo(() => {
    const list = [];
    for (const b of city.buildings) {
      const count = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        list.push({
          b,
          x: b.x + (Math.random() - 0.5) * b.w * 0.9,
          y: 6 + Math.random() * (b.h - 10),
          z: b.z + (Math.random() - 0.5) * b.d * 0.9,
          face: Math.floor(Math.random() * 4),
          w: b.w,
          d: b.d,
          // Gold / orange cities glow warmer; teal stays cool-blue.
          warm: Math.random() < (city.temp === 'teal' ? 0.45 : 0.75),
        });
      }
    }
    return list;
  }, [city]);

  const puddles = useMemo(() => {
    const list = [];
    for (let i = 0; i < 44; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * (city.radius - 30);
      list.push({
        x: city.cx + Math.cos(a) * r,
        z: city.cz + Math.sin(a) * r,
        r: 3 + Math.random() * 7,
        color: city.neon[i % city.neon.length],
      });
    }
    return list;
  }, [city]);

  // Vertical sign columns: a second, taller neon layer on ~60% of
  // buildings, on a different face from the main sign. These are the
  // ones that flicker — one dominant temperature per city, so the
  // flicker reads as a faulty tube, not a colour change.
  const vSigns = useMemo(() => {
    const list = [];
    for (const b of city.buildings) {
      if (Math.random() > 0.6) continue;
      const face = (b.signFace + 1 + Math.floor(Math.random() * 3)) % 4;
      list.push({
        x: b.x,
        z: b.z,
        w: b.w,
        d: b.d,
        rot: b.rot,
        face,
        y: 10 + Math.random() * Math.min(36, b.h - 16),
        neon: city.neon[Math.floor(Math.random() * city.neon.length)],
      });
    }
    return list;
  }, [city]);

  // Flicker: every ~12th frame, a handful of vertical signs either
  // blaze or drop to a quarter — a faulty tube, throttled so it costs
  // one small instanceColor upload, not a per-frame rebuild.
  const flickerFrameRef = useRef(0);
  useFrame(() => {
    const m = vSignsRef.current;
    if (!m || !m.instanceColor || vSigns.length === 0) return;
    flickerFrameRef.current += 1;
    if (flickerFrameRef.current % 12 !== 0) return;
    for (let k = 0; k < 6; k++) {
      const i = Math.floor(Math.random() * vSigns.length);
      _c.set(vSigns[i].neon);
      if (Math.random() < 0.4) _c.multiplyScalar(0.25);
      m.setColorAt(i, _c);
    }
    m.instanceColor.needsUpdate = true;
  });

  useLayoutEffect(() => {
    const bMesh = buildingsRef.current;
    city.buildings.forEach((b, i) => {
      _e.set(0, b.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(b.x, b.h / 2, b.z), _q, new THREE.Vector3(b.w, b.h, b.d));
      bMesh.setMatrixAt(i, _m);
      _c.setHSL(0.6, 0.08, 0.05 + Math.random() * 0.05);
      bMesh.setColorAt(i, _c);
    });
    bMesh.instanceMatrix.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;

    // Signs ride facePoint so each sign sits flush on its face with
    // the correct outward normal. The old math had the ±x faces
    // swapped (ry +PI/2 on the -x face), so those signs faced INTO the
    // building and were backface-culled from the street — half the
    // neon never rendered. Offset 0.35 clears the wrap plane (0.22).
    const sMesh = signsRef.current;
    city.buildings.forEach((b, i) => {
      const p = facePoint(b, b.signFace, 0.35, 0);
      const y = 8 + Math.random() * Math.min(40, b.h - 12);
      _e.set(0, p.ry, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, y, p.z), _q, new THREE.Vector3(1, 1, 1));
      sMesh.setMatrixAt(i, _m);
      _c.set(b.neon);
      sMesh.setColorAt(i, _c);
    });
    sMesh.instanceMatrix.needsUpdate = true;
    if (sMesh.instanceColor) sMesh.instanceColor.needsUpdate = true;

    // Windows ride facePoint too. The old math measured the face
    // offset from the random INTERIOR point (w.z - w.d/2), so ~half
    // the planes sat INSIDE the box and never rendered; facePoint
    // measures from the building centre, so every window lands on a
    // face. Offset 0.32 clears the wrap plane (0.22).

    // Vertical sign columns ride facePoint too — the same fix as the
    // main signs: the old math had the ±x faces swapped, so those
    // signs faced INTO the building. Offset 0.3 clears the wrap plane.
    const vMesh = vSignsRef.current;
    vSigns.forEach((v, i) => {
      const p = facePoint({ x: v.x, z: v.z, w: v.w, d: v.d, rot: v.rot }, v.face, 0.3, 0);
      _e.set(0, p.ry, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, v.y, p.z), _q, new THREE.Vector3(1, 1, 1));
      vMesh.setMatrixAt(i, _m);
      _c.set(v.neon);
      vMesh.setColorAt(i, _c);
    });
    vMesh.instanceMatrix.needsUpdate = true;
    if (vMesh.instanceColor) vMesh.instanceColor.needsUpdate = true;

    const wMesh = windowsRef.current;
    windows.forEach((w, i) => {
      const along = w.face === 0 || w.face === 1 ? w.x - w.b.x : w.z - w.b.z;
      const p = facePoint(w.b, w.face, 0.32, along);
      _e.set(0, p.ry, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, w.y, p.z), _q, new THREE.Vector3(1, 1, 1));
      wMesh.setMatrixAt(i, _m);
      _c.set(w.warm ? '#ffca6a' : '#9fd8e8');
      wMesh.setColorAt(i, _c);
    });
    wMesh.instanceMatrix.needsUpdate = true;
    if (wMesh.instanceColor) wMesh.instanceColor.needsUpdate = true;

    const cMesh = clutterRef.current;
    city.buildings.forEach((b, i) => {
      _e.set(0, b.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(
        _v.set(b.x + (Math.random() - 0.5) * b.w * 0.5, b.h + 0.8, b.z + (Math.random() - 0.5) * b.d * 0.5),
        _q,
        new THREE.Vector3(1.5 + Math.random() * 2, 1.2 + Math.random(), 1.5 + Math.random() * 2),
      );
      cMesh.setMatrixAt(i, _m);
    });
    cMesh.instanceMatrix.needsUpdate = true;

    const pMesh = puddlesRef.current;
    puddles.forEach((p, i) => {
      _e.set(-Math.PI / 2, 0, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, 0.05, p.z), _q, new THREE.Vector3(p.r, p.r, 1));
      pMesh.setMatrixAt(i, _m);
      _c.set(p.color);
      pMesh.setColorAt(i, _c);
    });
    pMesh.instanceMatrix.needsUpdate = true;
    if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    // Wraps: one instanced mesh per (variant, bucket) slot. Each face
    // gets a full-face plane 0.22 m proud of the box, rotated with
    // the building, so the wrap is mirrored on all four sides and no
    // bare flat face survives from any angle. Per-instance colour
    // stays — a near-white tint variation over the baked texture.
    Object.entries(wrapSlots).forEach(([key, faces]) => {
      const mesh = wrapRefs.current[key];
      if (!mesh) return;
      faces.forEach((f, i) => {
        const p = facePoint(f.b, f.face, 0.22, 0);
        const faceW = f.face === 0 || f.face === 1 ? f.b.w : f.b.d;
        _e.set(0, p.ry, 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(p.x, f.b.h / 2, p.z), _q, new THREE.Vector3(faceW, f.b.h, 1));
        mesh.setMatrixAt(i, _m);
        _c.setHSL(0.08, 0.05, 0.82 + Math.random() * 0.18);
        mesh.setColorAt(i, _c);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
    // Wrap panels: two half-panels per building, on the face
    // opposite its sign, 0.28 m proud — in front of the wrap plane,
    // behind the windows and signs. The geometry is unit; the matrix
    // scales it to the half-face width and 10 m tall.
    Object.entries(panelSlots).forEach(([key, panels]) => {
      const mesh = panelRefs.current[key];
      if (!mesh) return;
      panels.forEach((s, i) => {
        const p = facePoint(s.b, s.face, WRAP_PANEL_OFFSET, s.along);
        _e.set(0, p.ry, 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(p.x, WRAP_PANEL_Y, p.z), _q, new THREE.Vector3(s.width, WRAP_PANEL_H, 1));
        mesh.setMatrixAt(i, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    // Blend bands: one soft strip at each face's centre seam,
    // 0.31 m proud — just in front of the half-panels.
    const bandMesh = bandRefs.current;
    if (bandMesh) {
      bandSlots.forEach((s, i) => {
        const p = facePoint(s.b, s.face, WRAP_BLEND_BAND_OFFSET, s.along);
        _e.set(0, p.ry, 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(p.x, WRAP_PANEL_Y, p.z), _q, new THREE.Vector3(1, 1, 1));
        bandMesh.setMatrixAt(i, _m);
      });
      bandMesh.instanceMatrix.needsUpdate = true;
    }
  }, [city, windows, puddles, wrapSlots, vSigns, panelSlots, bandSlots]);

  return (
    <group>
      <instancedMesh ref={buildingsRef} args={[null, null, city.buildings.length]} key={`b-${city.key}`}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.85} metalness={0.15} />
      </instancedMesh>
      <instancedMesh ref={signsRef} args={[null, null, city.buildings.length]} key={`s-${city.key}`}>
        <planeGeometry args={[2.2, 9]} />
        <meshBasicMaterial map={signTex} transparent toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={vSignsRef} args={[null, null, vSigns.length]} key={`v-${city.key}`}>
        <planeGeometry args={[1.6, 13]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={windowsRef} args={[null, null, windows.length]} key={`w-${city.key}`}>
        <planeGeometry args={[1.6, 2.2]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {/* Windows as light sources (Merlin, Dec 6, 2026): the lit
          windows threw no light — WindowLights pools 3 real point
          lights on the nearest windows. */}
      <WindowLights windows={windows} />
      <instancedMesh ref={clutterRef} args={[null, null, city.buildings.length]} key={`c-${city.key}`}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1c1f26" roughness={0.9} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={puddlesRef} args={[null, null, puddles.length]} key={`p-${city.key}`}>
        <circleGeometry args={[1, 20]} />
        <meshBasicMaterial ref={puddleMatRef} transparent opacity={PUDDLE_BASE_OPACITY} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      {/* Building wraps: lit-window textures on every face, instanced
          per (variant, height bucket). The instanced box keeps its
          per-instance tint underneath; the wrap is the inhabited read. */}
      {Object.entries(wrapSlots).map(([key, faces]) => (
        <instancedMesh
          key={`wrap-${city.key}-${key}`}
          ref={(el) => { wrapRefs.current[key] = el; }}
          args={[null, null, faces.length]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            ref={(el) => { wrapMatsRef.current[key] = el; }}
            map={wrapTex[key]}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      ))}
      {/* Merlin's wrap panels: half-building blend — two half-panels
          per building face, instanced per (texture, mode, repeat).
          Unlit so the art reads at night, like the wraps and signs. */}
      {Object.entries(panelSlots).map(([key, panels]) => (
        <instancedMesh
          key={`panel-${city.key}-${key}`}
          ref={(el) => { panelRefs.current[key] = el; }}
          args={[null, null, panels.length]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={(el) => { panelMatsRef.current[key] = el; }} map={panelTex.get(key)} toneMapped={false} side={THREE.DoubleSide} />
        </instancedMesh>
      ))}
      {/* Blend bands: soft vertical strips at each face's centre seam,
          hiding the hard cut between the two half-panels. */}
      <instancedMesh ref={bandRefs} args={[null, null, bandSlots.length]} key={`band-${city.key}`}>
        <planeGeometry args={[WRAP_BLEND_BAND_W, WRAP_PANEL_H]} />
        <meshBasicMaterial map={bandTex} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

function TyrellPyramids({ city }) {
  const tex = useMemo(() => pyramidWindowTexture(), []);
  const tiers = [86, 70, 54, 40, 28, 18];
  const heights = [26, 24, 22, 20, 18, 16];
  // One texture clone per tier, tiled so the window grid keeps ~2 m
  // windows whether the tier is 86 m or 18 m wide — the base texture
  // stretched over the whole pyramid gave 7 m windows on the base.
  const tierTexs = useMemo(() => tiers.map((w, i) => {
    const t = tex.clone();
    t.repeat.set(w / 24, heights[i] / 24);
    t.needsUpdate = true;
    return t;
  }), [tex]);
  // ROOF FIX (Dec 6 camera+light round): a box's single map wears on
  // ALL SIX faces, so every tier top wore the window grid from the air
  // (~68 s video). Material array: the window texture (map +
  // emissiveMap) on the four side faces only; the top (+y) and bottom
  // (-y) wear the bare pyramid wall. Box material order:
  // [+x, -x, +y, -y, +z, -z].
  const tierMats = useMemo(() => tierTexs.map((t) => {
    const side = new THREE.MeshStandardMaterial({
      map: t, emissive: '#d9a441', emissiveMap: t, emissiveIntensity: 0.65,
      roughness: 0.8, metalness: 0.2,
    });
    const cap = new THREE.MeshStandardMaterial({
      color: WRAP_PALETTE.pyramidWall, roughness: 0.8, metalness: 0.2,
    });
    return [side, side, cap, cap, side, side];
  }), [tierTexs]);
  const disposables = useMemo(() => [
    tex,
    ...tierTexs,
    ...new Set(tierMats.flat()),
  ], [tex, tierTexs, tierMats]);
  useDisposeOnUnmount(disposables);
  return (
    <group>
      {[0, 1].map((pi) => {
        const ox = pi === 0 ? -70 : 70;
        let y = 0;
        return (
          <group key={pi} position={[city.cx + ox, 0, city.cz - 40]}>
            {tiers.map((w, i) => {
              const el = (
                <mesh key={i} position={[0, y + heights[i] / 2, 0]} material={tierMats[i]}>
                  <boxGeometry args={[w, heights[i], w]} />
                </mesh>
              );
              y += heights[i];
              return el;
            })}
            {/* Summit landing pad with ring lights + upward beams. */}
            <mesh position={[0, y + 0.4, 0]}>
              <boxGeometry args={[20, 0.8, 20]} />
              <meshStandardMaterial color={CONCRETE} roughness={0.7} metalness={0.4} />
            </mesh>
            {[-8, 0, 8].map((lx) => [-8, 0, 8].map((lz) => (
              <mesh key={`${lx}-${lz}`} position={[lx, y + 1.2, lz]}>
                <sphereGeometry args={[0.7, 8, 8]} />
                <meshBasicMaterial color="#ffd27a" toneMapped={false} />
              </mesh>
            )))}
            <mesh position={[0, y + 60, 0]}>
              <coneGeometry args={[7, 120, 12, 1, true]} />
              <meshBasicMaterial color="#ffd27a" transparent opacity={0.08} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function WallaceTower({ city }) {
  const tex = useMemo(() => wallaceTowerTexture(), []);
  const towerTex = useMemo(() => {
    const t = tex.clone();
    t.repeat.set(1, 2);
    t.needsUpdate = true;
    return t;
  }, [tex]);
  const disposables = useMemo(() => [tex, towerTex], [tex, towerTex]);
  useDisposeOnUnmount(disposables);
  return (
    <group position={[city.cx, 0, city.cz]}>
      <mesh position={[0, 70, 0]}>
        <boxGeometry args={[58, 140, 58]} />
        <meshStandardMaterial map={towerTex} emissive="#d9a441" emissiveMap={towerTex} emissiveIntensity={0.5} roughness={0.95} metalness={0.05} />
      </mesh>
      {[-20, -7, 7, 20].map((lx) => (
        <mesh key={lx} position={[lx, 70, 29.4]}>
          <planeGeometry args={[3, 120]} />
          <meshBasicMaterial color="#d9a441" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 142, 0]}>
        <boxGeometry args={[66, 4, 66]} />
        <meshStandardMaterial color={CONCRETE} roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[0, 146, 0]}>
        <sphereGeometry args={[6, 12, 12]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
    </group>
  );
}

function VegasStatue({ city }) {
  const tex = useMemo(() => vegasRuinTexture(), []);
  const ruinTex = useMemo(() => {
    const t = tex.clone();
    t.repeat.set(1, 2);
    t.needsUpdate = true;
    return t;
  }, [tex]);
  // ROOF FIX (Dec 6 camera+light round): same as the pyramid tiers —
  // the tilted tower tops wore the amber window grid from the air
  // (~68 s video, Orange City). Sides keep the ruin texture; top and
  // bottom wear the bare ruin wall.
  const ruinMats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({
      map: ruinTex, emissive: '#ff8c1a', emissiveMap: ruinTex,
      emissiveIntensity: 0.35, roughness: 1, metalness: 0,
    });
    const cap = new THREE.MeshStandardMaterial({
      color: WRAP_PALETTE.ruinWall, roughness: 1, metalness: 0,
    });
    return [side, side, cap, cap, side, side];
  }, [ruinTex]);
  const disposables = useMemo(() => [
    tex,
    ruinTex,
    ...new Set(ruinMats),
  ], [tex, ruinTex, ruinMats]);
  useDisposeOnUnmount(disposables);
  return (
    <group position={[city.cx, 0, city.cz]} rotation={[0, 0.4, 0.06]}>
      <mesh position={[0, 22, 0]}>
        <boxGeometry args={[26, 44, 16]} />
        <meshStandardMaterial color={DUST} roughness={1} metalness={0} />
      </mesh>
      <mesh position={[0, 52, 0]}>
        <sphereGeometry args={[9, 14, 14]} />
        <meshStandardMaterial color={DUST} roughness={1} metalness={0} />
      </mesh>
      <mesh position={[-18, 30, 0]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[7, 30, 7]} />
        <meshStandardMaterial color={DUST} roughness={1} metalness={0} />
      </mesh>
      {/* Ruined casino towers leaning in the dust — derelict wraps:
          mostly dark windows, a few dying amber ones. */}
      {[[-90, -60, 0.22, 46], [80, -70, -0.18, 38], [-60, 80, 0.3, 30]].map(([x, z, tilt, h]) => (
        <mesh key={`${x}-${z}`} position={[x, h / 2, z]} rotation={[0, 0, tilt]} material={ruinMats}>
          <boxGeometry args={[24, h, 24]} />
        </mesh>
      ))}
    </group>
  );
}

function Megastructure({ city }) {
  if (city.megastructure === 'tyrell') return <TyrellPyramids city={city} />;
  if (city.megastructure === 'wallace-tower') return <WallaceTower city={city} />;
  return <VegasStatue city={city} />;
}

function HoloAd({ city, reduced }) {
  const tex = useMemo(() => holoTexture(city.holoLabel, city.holo), [city]);
  const tex2 = useMemo(() => holoTexture(city.holo2, city.holo, 'text'), [city]);
  const disposables = useMemo(() => [tex, tex2], [tex, tex2]);
  useDisposeOnUnmount(disposables);
  const matRef = useRef(null);
  const mat2Ref = useRef(null);
  const tallest = city.tallest;
  const secondTallest = city.secondTallest;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const m = matRef.current;
    if (m) {
      if (reduced) {
        m.opacity = 0.85;
      } else {
        const flicker = Math.sin(t * 13.7) > 0.96 ? 0.35 : 1;
        m.opacity = (0.72 + 0.18 * Math.sin(t * 0.7)) * flicker;
        tex.offset.y = (t * 0.01) % 1;
      }
    }
    // The second holo breathes on its own phase and flickers harder —
    // a dead entertainer's loop, repeating in an emptier room.
    const m2 = mat2Ref.current;
    if (m2) {
      if (reduced) {
        m2.opacity = 0.7;
      } else {
        const flicker2 = Math.sin(t * 9.3 + 2.4) > 0.9 ? 0.3 : 1;
        m2.opacity = (0.58 + 0.14 * Math.sin(t * 0.5 + 1.7)) * flicker2;
        tex2.offset.y = (t * 0.008 + 0.5) % 1;
      }
    }
  });
  if (!tallest) return null;
  const secondFace = secondTallest ? facePoint(secondTallest, secondTallest.signFace, 0.6, 0) : null;
  return (
    <group>
      <mesh position={[tallest.x, tallest.h * 0.55, tallest.z - tallest.d / 2 - 0.6]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[34, 51]} />
        <meshBasicMaterial ref={matRef} map={tex} transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {secondTallest && secondFace && (
        <mesh position={[secondFace.x, secondTallest.h * 0.5, secondFace.z]} rotation={[0, secondFace.ry, 0]}>
          <planeGeometry args={[22, 33]} />
          <meshBasicMaterial ref={mat2Ref} map={tex2} transparent opacity={0.7} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function SearchlightBeams({ city, reduced }) {
  const groupRef = useRef(null);
  useFrame(({ clock }) => {
    if (reduced || !groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((beam, i) => {
      beam.rotation.y = t * (0.12 + i * 0.05) + i * 2.1;
      beam.rotation.z = 0.5 + 0.18 * Math.sin(t * 0.3 + i);
    });
  });
  return (
    <group ref={groupRef}>
      {[[-120, 60], [120, -60], [0, 150]].map(([dx, dz], i) => (
        <group key={i} position={[city.cx + dx, 60, city.cz + dz]}>
          <mesh position={[0, 55, 0]}>
            <coneGeometry args={[9, 130, 12, 1, true]} />
            <meshBasicMaterial color="#cfe4ff" transparent opacity={0.09} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[2, 2.6, 4, 10]} />
            <meshStandardMaterial color="#1c1f26" roughness={0.8} metalness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Steam({ city, reduced }) {
  const groupRef = useRef(null);
  const vents = useMemo(() => {
    const list = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 60 + Math.random() * (city.radius - 90);
      list.push({ x: city.cx + Math.cos(a) * r, z: city.cz + Math.sin(a) * r, phase: Math.random() * 10 });
    }
    return list;
  }, [city]);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((plane, i) => {
      const v = vents[i];
      if (!v) return;
      const cycle = reduced ? 0.5 : ((t * 0.14 + v.phase) % 1);
      plane.position.y = 1 + cycle * 14;
      plane.material.opacity = 0.16 * (1 - cycle);
      plane.scale.setScalar(1 + cycle * 2.4);
    });
  });
  return (
    <group ref={groupRef}>
      {vents.map((v, i) => (
        <mesh key={i} position={[v.x, 1, v.z]} rotation={[0, 0, 0]}>
          <planeGeometry args={[7, 10]} />
          <meshBasicMaterial color="#aebfd0" transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Crowd({ city }) {
  const bodiesRef = useRef(null);
  const umbrellasRef = useRef(null);
  const withUmbrella = useMemo(
    () => city.crowd.map((p, ci) => ({ ...p, ci })).filter((p) => p.umbrella),
    [city],
  );
  // Slow milling drift: each figure wanders a small circle around its
  // seeded spot, facing where it walks. The street reads alive without
  // anyone going anywhere — 2049's crowd is sparse and slow.
  const wander = useMemo(() => city.crowd.map(() => ({
    r: 2 + Math.random() * 5,
    speed: (0.05 + Math.random() * 0.12) * (Math.random() < 0.5 ? 1 : -1),
    phase: Math.random() * Math.PI * 2,
  })), [city]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const b = bodiesRef.current;
    if (b) {
      city.crowd.forEach((p, i) => {
        const w = wander[i];
        const a = w.phase + t * w.speed;
        const x = p.x + Math.cos(a) * w.r;
        const z = p.z + Math.sin(a) * w.r;
        _e.set(0, a + (w.speed > 0 ? Math.PI / 2 : -Math.PI / 2), 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(x, p.h / 2, z), _q, new THREE.Vector3(1, p.h / 1.7, 1));
        b.setMatrixAt(i, _m);
      });
      b.instanceMatrix.needsUpdate = true;
    }
    const u = umbrellasRef.current;
    if (u) {
      withUmbrella.forEach((p, i) => {
        const w = wander[p.ci];
        const a = w.phase + t * w.speed;
        const x = p.x + Math.cos(a) * w.r;
        const z = p.z + Math.sin(a) * w.r;
        _e.set(0, p.rot, 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(x, p.h + 0.15, z), _q, new THREE.Vector3(1, 1, 1));
        u.setMatrixAt(i, _m);
      });
      u.instanceMatrix.needsUpdate = true;
    }
  });
  useLayoutEffect(() => {
    const b = bodiesRef.current;
    city.crowd.forEach((p, i) => {
      _e.set(0, p.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, p.h / 2, p.z), _q, new THREE.Vector3(1, p.h / 1.7, 1));
      b.setMatrixAt(i, _m);
      _c.setHSL(0.6, 0.06, p.shade);
      b.setColorAt(i, _c);
    });
    b.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
    const u = umbrellasRef.current;
    withUmbrella.forEach((p, i) => {
      _e.set(0, p.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, p.h + 0.15, p.z), _q, new THREE.Vector3(1, 1, 1));
      u.setMatrixAt(i, _m);
      // A few umbrellas glow from underneath — the 1982 read of faces
      // lit by their own umbrella handles — in the city's own neon.
      _c.set(Math.random() < 0.15 ? city.neon[i % city.neon.length] : '#232830');
      u.setColorAt(i, _c);
    });
    u.instanceMatrix.needsUpdate = true;
    if (u.instanceColor) u.instanceColor.needsUpdate = true;
  }, [city, withUmbrella]);
  return (
    <group>
      <instancedMesh ref={bodiesRef} args={[null, null, city.crowd.length]}>
        <cylinderGeometry args={[0.22, 0.26, 1.7, 8]} />
        <meshStandardMaterial roughness={0.95} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={umbrellasRef} args={[null, null, withUmbrella.length]}>
        <coneGeometry args={[0.75, 0.3, 10]} />
        {/* White base: the per-umbrella instanceColor carries the tint. */}
        <meshStandardMaterial color="#ffffff" roughness={0.9} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}

function MarketStalls({ city }) {
  const awnTex = useMemo(() => awningTexture(), []);
  const disposables = useMemo(() => [awnTex], [awnTex]);
  useDisposeOnUnmount(disposables);
  const stalls = useMemo(() => {
    const list = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = PLAZA_RADIUS + 14;
      list.push({
        x: city.cx + Math.cos(a) * r,
        z: city.cz + Math.sin(a) * r,
        rot: -a + Math.PI / 2,
        color: city.neon[i % city.neon.length],
      });
    }
    return list;
  }, [city]);
  return (
    <group>
      {stalls.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]}>
          <mesh position={[0, 1.1, 0]}>
            <boxGeometry args={[4, 2.2, 2.4]} />
            <meshStandardMaterial color="#241d16" roughness={0.9} metalness={0.1} />
          </mesh>
          <mesh position={[0, 2.6, 0]} rotation={[0.25, 0, 0]}>
            <planeGeometry args={[4.6, 3]} />
            <meshBasicMaterial map={awnTex} color={s.color} transparent toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshBasicMaterial color="#ffca6a" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Render cutoff (Dec 7): dispose imperatively created textures and
// materials when a per-city component unmounts. R3F disposes
// geometries/materials it created, but never the textures their
// materials reference — without this, every border crossing leaked a
// whole texture set. The list is useMemo'd at each call site, so the
// cleanup fires once, at unmount. Dispose is safe to call twice.
function useDisposeOnUnmount(list) {
  useEffect(() => () => {
    list.flat().forEach((d) => { if (d && d.dispose) d.dispose(); });
  }, [list]);
}

// A cheap low-detail silhouette for a city that is OFF (render
// cutoff, Dec 7):
// a city that is OFF — its 24 tallest buildings at their real positions
// plus its megastructure mass, ONE instanced mesh, dark, untextured, no
// lights. The horizon keeps its Blade Runner skyline-in-haze, and the
// mount/unmount swaps detail in behind a shape that is already there
// instead of a whole city popping out of existence. The silhouette hides
// while its city renders.
function CitySilhouette({ city }) {
  const meshRef = useRef(null);
  const boxes = useMemo(() => {
    const site = umbrellaSites().find((s) => s.city === city.key);
    const seeded = silhouetteBoxes(city).filter((b) => !site
      || Math.abs(b.x - site.x) >= (b.w + site.w) / 2
      || Math.abs(b.z - site.z) >= (b.d + site.d) / 2);
    // The Umbrella tower holds its skyline spot while the city is cut.
    if (site) seeded.push({ x: site.x, z: site.z, w: site.w, d: site.d, h: site.h, rot: 0, kind: 'building' });
    return seeded;
  }, [city]);
  const colors = useMemo(() => ({
    building: silhouetteColor(city),
    mega: silhouetteMegaColor(city),
  }), [city]);
  useLayoutEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    boxes.forEach((b, i) => {
      _e.set(0, b.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(b.x, b.h / 2, b.z), _q, new THREE.Vector3(b.w, b.h, b.d));
      m.setMatrixAt(i, _m);
      _c.set(b.kind === 'mega' ? colors.mega : colors.building);
      m.setColorAt(i, _c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [boxes, colors]);
  return (
    <instancedMesh ref={meshRef} args={[null, null, boxes.length]} key={`sil-${city.key}`}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#ffffff" />
    </instancedMesh>
  );
}

// One Voronoi cell's ruins (render cutoff, Dec 7): the wrecks standing
// in that cell, each with its own photo-textured material — indexed by
// the ruin's GLOBAL index, so the texture never changes when the cell
// mounts or unmounts — plus the broken chunks scattered around them
// (one instanced mesh per cell).
function RuinCell({ items }) {
  const rubbleRef = useRef(null);
  // PHOTO TEXTURES (Dec 6): every ruin object wears one of Merlin's
  // ruin photos as a flat wrappable surface, distributed
  // deterministically by index over the received textures (the 2
  // empty registry slots are never assigned). The texture is map +
  // emissiveMap at low intensity so the wreck reads at night; the
  // dead refineries keep their orange glow.
  const ruinMats = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return items.map(({ r, i }) => {
      const tex = loader.load(texturePath(ruinTextureForIndex(i)));
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.repeat.set(Math.max(1, Math.round(r.w / 12)), Math.max(1, Math.round(r.h / 12)));
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: r.type === 'dead-refinery' ? '#7a2d08' : '#ffffff',
        emissiveIntensity: r.type === 'dead-refinery' ? 0.5 : 0.22,
        roughness: 1,
        metalness: 0.05,
      });
    });
  }, [items]);
  // Render cutoff: dispose the per-ruin materials and their photo
  // textures when the cell unmounts (map and emissiveMap are the same
  // texture — disposing twice is safe).
  const disposables = useMemo(
    () => ruinMats.flatMap((m) => [m, m.map, m.emissiveMap]),
    [ruinMats],
  );
  useDisposeOnUnmount(disposables);
  // Broken chunks scattered around each wreck — the wasteland floor is
  // never a clean plane. One instanced mesh for the cell.
  const rubble = useMemo(() => {
    const list = [];
    items.forEach(({ r }) => {
      for (let k = 0; k < 3; k++) {
        const a = Math.random() * Math.PI * 2;
        const d = r.w * (0.6 + Math.random() * 0.9);
        list.push({
          x: r.x + Math.cos(a) * d,
          z: r.z + Math.sin(a) * d,
          s: 0.8 + Math.random() * 2.2,
          rot: Math.random() * Math.PI,
        });
      }
    });
    return list;
  }, [items]);
  useLayoutEffect(() => {
    const m = rubbleRef.current;
    if (!m) return;
    rubble.forEach((rb, i) => {
      _e.set(0, rb.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(rb.x, rb.s / 2, rb.z), _q, new THREE.Vector3(rb.s, rb.s * 0.7, rb.s));
      m.setMatrixAt(i, _m);
      _c.setHSL(0.08, 0.12, 0.05 + Math.random() * 0.06);
      m.setColorAt(i, _c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [rubble]);
  return (
    <group>
      {items.map(({ r }, k) => {
        const geo = (r.type === 'rubble-mound' || r.type === 'ash-dune')
          ? <coneGeometry args={[r.w / 2, r.h, 10]} />
          : <boxGeometry args={[r.w, r.h, r.w * 0.7]} />;
        return (
          <mesh key={r.id} position={[r.x, r.h / 2, r.z]} rotation={[r.tilt, r.rot, r.type === 'collapsed-tower' ? r.tilt : 0]} material={ruinMats[k]}>
            {geo}
          </mesh>
        );
      })}
      <instancedMesh ref={rubbleRef} args={[null, null, rubble.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={1} metalness={0.05} />
      </instancedMesh>
    </group>
  );
}

function Ruins({ ruins, activeCityKeys }) {
  // Render cutoff: ruins are cut by the Voronoi cell they stand in, so
  // a wreck never floats where its ground dressing was cut (and the
  // scorch/ash discs in WastelandGround follow the same cells).
  const cells = useMemo(() => ruinsByCell(ruins), [ruins]);
  return (
    <group>
      {Object.entries(cells).map(([key, items]) => (
        activeCityKeys.includes(key) && items.length > 0 ? <RuinCell key={key} items={items} /> : null
      ))}
    </group>
  );
}

// One Voronoi cell's ruin ground (render cutoff, Dec 7): the scorch
// discs, ash drifts and floor patches standing in that cell, following
// the same cells as the ruins above — no disc without a wreck.
function WastelandCell({ cell, patchTex }) {
  const scorchRef = useRef(null);
  const ashRef = useRef(null);
  const patchMats = useMemo(() => cell.patches.map((p) => {
    const tex = patchTex.get(p.texture).clone();
    const rep = Math.max(1, Math.round(p.r / 6));
    tex.repeat.set(rep, rep);
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: 0.2,
      roughness: 1,
      metalness: 0.05,
    });
  }), [cell, patchTex]);
  // Render cutoff: dispose the per-patch materials and their texture
  // CLONES when the cell unmounts — never the shared base patchTex,
  // which lives in WastelandGround for the whole session.
  const disposables = useMemo(
    () => patchMats.flatMap((m) => [m, m.map, m.emissiveMap]),
    [patchMats],
  );
  useDisposeOnUnmount(disposables);
  useLayoutEffect(() => {
    const s = scorchRef.current;
    if (s) {
      cell.scorch.forEach((d, i) => {
        _e.set(-Math.PI / 2, 0, 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(d.x, 0.04, d.z), _q, new THREE.Vector3(d.r, d.r, 1));
        s.setMatrixAt(i, _m);
        _c.set('#0d0a07');
        s.setColorAt(i, _c);
      });
      s.instanceMatrix.needsUpdate = true;
      if (s.instanceColor) s.instanceColor.needsUpdate = true;
    }
    const a = ashRef.current;
    if (a) {
      cell.ash.forEach((d, i) => {
        _e.set(-Math.PI / 2, d.rot, 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(d.x, 0.045, d.z), _q, new THREE.Vector3(d.rx, d.rz, 1));
        a.setMatrixAt(i, _m);
        _c.set('#6b5d4a');
        a.setColorAt(i, _c);
      });
      a.instanceMatrix.needsUpdate = true;
      if (a.instanceColor) a.instanceColor.needsUpdate = true;
    }
  }, [cell]);
  return (
    <group>
      {cell.scorch.length > 0 && (
        <instancedMesh ref={scorchRef} args={[null, null, cell.scorch.length]} key="scorch">
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial transparent opacity={0.55} depthWrite={false} />
        </instancedMesh>
      )}
      {cell.ash.length > 0 && (
        <instancedMesh ref={ashRef} args={[null, null, cell.ash.length]} key="ash">
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial transparent opacity={0.3} depthWrite={false} />
        </instancedMesh>
      )}
      {/* Floor patches: mosaic + ash photos as flat ground surfaces,
          0.05 m up so they sit above the scorch (0.04) and ash (0.045)
          discs where they overlap. */}
      {cell.patches.map((p, i) => (
        <mesh key={`patch-${i}`} position={[p.x, 0.05, p.z]} rotation={[-Math.PI / 2, 0, 0]} material={patchMats[i]}>
          <circleGeometry args={[p.r, 24]} />
        </mesh>
      ))}
    </group>
  );
}

function WastelandGround({ ruins, activeCityKeys }) {
  // TERRAIN (Dec 6): scorch discs under the dead refineries and burnt
  // hulls, pale ash drifts around the rubble and fallen towers — the
  // plain reads as a nuclear wasteland, not a flat brown floor.
  const ground = useMemo(() => makeRuinGround(ruins), [ruins]);
  const cells = useMemo(() => partitionRuinGround(ground), [ground]);
  // PHOTO TEXTURES (Dec 6): Merlin's mosaic + ash floor photos as
  // flat ground patches in the wasteland — mosaic on the floors of
  // fallen structures, ash on the charred ground by the burnt
  // wrecks. One tile per ~12 m, mirrored S+T. Loaded once here, shared
  // by every cell (each cell only clones the texture it wears).
  const patchTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const m = new Map();
    for (const id of FLOOR_TEXTURE_IDS) {
      const t = loader.load(texturePath(id));
      t.wrapS = THREE.MirroredRepeatWrapping;
      t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      m.set(id, t);
    }
    return m;
  }, []);
  return (
    <group>
      {Object.entries(cells).map(([key, cell]) => (
        activeCityKeys.includes(key) ? <WastelandCell key={key} cell={cell} patchTex={patchTex} /> : null
      ))}
    </group>
  );
}

function Blimp({ city, reduced }) {
  const tex = useMemo(() => blimpScreenTexture(city.holo), [city]);
  const wrapTex = useMemo(() => {
    const t = new THREE.TextureLoader().load(texturePath(BLIMP_WRAP_ID));
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(4, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const disposables = useMemo(() => [tex, wrapTex], [tex, wrapTex]);
  useDisposeOnUnmount(disposables);
  const groupRef = useRef(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.position.x = city.cx + (reduced ? 0 : Math.sin(t * 0.02) * 260);
    groupRef.current.position.z = city.cz - 120 + (reduced ? 0 : Math.cos(t * 0.013) * 80);
  });
  return (
    <group ref={groupRef} position={[city.cx, 190, city.cz - 120]}>
      <mesh scale={[2.2, 1, 1]}>
        <sphereGeometry args={[16, 16, 12]} />
        <meshStandardMaterial
          map={wrapTex}
          emissiveMap={wrapTex}
          emissive="#ffffff"
          emissiveIntensity={0.45}
          roughness={0.55}
          metalness={0.1}
        />
      </mesh>
      {/* Gondola + tail fins in the same holiday graphic. */}
      <mesh position={[0, -17, 0]}>
        <boxGeometry args={[14, 4, 6]} />
        <meshStandardMaterial
          map={wrapTex}
          emissiveMap={wrapTex}
          emissive="#ffffff"
          emissiveIntensity={0.35}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[-33, 4, 0]}>
        <boxGeometry args={[8, 14, 0.6]} />
        <meshStandardMaterial
          map={wrapTex}
          emissiveMap={wrapTex}
          emissive="#ffffff"
          emissiveIntensity={0.4}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[-33, 0, 0]}>
        <boxGeometry args={[8, 0.6, 14]} />
        <meshStandardMaterial
          map={wrapTex}
          emissiveMap={wrapTex}
          emissive="#ffffff"
          emissiveIntensity={0.4}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0, -2, 17.5]}>
        <planeGeometry args={[26, 6]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, -2, -17.5]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[26, 6]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function Trains({ world, trainRef }) {
  const groups = useRef([]);
  const tRefs = useRef(world.cities.map(() => Math.random()));
  // TRAIN-CAR WRAPS (PHOTO TEXTURES, Dec 6): Merlin's train art as
  // HALF-CAR panels on the car sides — half a car in one graphic,
  // blending into the next half along the car's length, with a soft
  // blend band at the midpoint seam (same concept as the buildings).
  // Riding the car groups so they travel with the train. Mirrored
  // S+T per the standing wrap rule; unlit so the art reads at night,
  // like the building wraps. Grouped by (texture, mode, repeat):
  // a 5.5 m half against ~1.4 m natural art almost always takes the
  // mirror fallback, so the art tiles instead of smearing.
  const trainPanelsByCity = useMemo(
    () => world.cities.map((_, ci) => trainCarPanelsForCity(ci).map((p) => {
      const e = textureById(p.textureId);
      const natural = trainCarPanelSize(e.width, e.height).w;
      const { mode, repeat } = wrapBlendMode(natural, p.width);
      return { ...p, mode, repeat, key: `${p.textureId}|${mode}|${repeat}` };
    })),
    [world],
  );
  const trainTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const m = new Map();
    for (const p of trainPanelsByCity.flat()) {
      if (m.has(p.key)) continue;
      const t = loader.load(texturePath(p.textureId));
      t.wrapS = THREE.MirroredRepeatWrapping;
      t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(p.repeat, 1);
      m.set(p.key, t);
    }
    return m;
  }, [trainPanelsByCity]);
  const trainBandsByCity = useMemo(
    () => world.cities.map((_, ci) => trainCarBlendBandsForCity(ci)),
    [world],
  );
  const trainBandTex = useMemo(() => blendBandTexture(), []);
  // TRAIN HEADLIGHTS (Merlin, Dec 7, 2026): one forward spotlight
  // per city on the lead car only (car 0), the rover headlight
  // pattern with longer reach — the target is a memoized Object3D
  // per city (a ref is null on first render; three.js throws).
  const headTargets = useMemo(() => world.cities.map(() => new THREE.Object3D()), [world]);
  // TRACK GRAPHICS (Dec 6): the three dark plain graphics wrap the
  // elevated rail rings — one per city (asphalt / rails / gravel).
  // The ring's UVs are planar, so the sleepers don't align to the
  // ring — the graphic reads as dark track surfacing, not literal
  // aligned sleepers.
  const trackTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const m = new Map();
    for (const id of TRACK_TEXTURE_IDS) {
      const t = loader.load(texturePath(id));
      t.wrapS = THREE.MirroredRepeatWrapping;
      t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(32, 4);
      m.set(id, t);
    }
    return m;
  }, []);
  useFrame((_, dt) => {
    world.cities.forEach((city, ci) => {
      let t = tRefs.current[ci];
      t = trainAdvanceT(city, t, dt);
      tRefs.current[ci] = t;
      const g = groups.current[ci];
      if (!g) return;
      const circ = trainLoopCircumference(city);
      for (let car = 0; car < TRAIN_CARS; car++) {
        const carT = (((t - (car * (TRAIN_CAR_LENGTH + 2)) / circ) % 1) + 1) % 1;
        const p = trainPointAt(city, carT);
        const mesh = g.children[car];
        if (!mesh) continue;
        mesh.position.set(p.x, p.y, p.z);
        mesh.rotation.y = -p.heading + Math.PI / 2;
      }
      // Publish the live loop position so the ride camera (which reads
      // trainRef) never disagrees with the visual train — and so
      // boarding starts at the train's real position, not at t=0.
      if (!trainRef.current.loopT) trainRef.current.loopT = {};
      trainRef.current.loopT[city.key] = t;
    });
  });
  return (
    <group>
      {world.cities.map((city, ci) => (
        <group key={city.key} ref={(el) => { groups.current[ci] = el; }}>
          {Array.from({ length: TRAIN_CARS }).map((_, car) => (
            <group key={car}>
              <mesh>
                <boxGeometry args={[4.4, 3.4, TRAIN_CAR_LENGTH]} />
                <meshStandardMaterial color="#1e242e" roughness={0.5} metalness={0.6} />
              </mesh>
              <mesh position={[0, 0.4, 0]}>
                <boxGeometry args={[4.5, 1, TRAIN_CAR_LENGTH - 1]} />
                <meshBasicMaterial color={city.neon[car % city.neon.length]} toneMapped={false} />
              </mesh>
              {/* TRAIN HEADLIGHTS (Merlin, Dec 7, 2026): the lead car
                  only (car 0) carries them — one real forward spotlight
                  + beam cone + lamp spheres, the rover headlight
                  pattern with longer reach (80 m vs the rover's 35 m),
                  so the track ahead is lit. The car travels +Z (its
                  rotation maps local +Z to the direction of travel),
                  so the lamps sit on the +Z face. Blade Runner has no
                  day, so the lights are always on, like the spinner's. */}
              {car === 0 && (
                <>
                  <mesh position={[-TRAIN_LAMP_OFFSET_X, TRAIN_LAMP_Y, TRAIN_CAR_LENGTH / 2 + 0.05]}>
                    <sphereGeometry args={[0.12, 10, 10]} />
                    <meshBasicMaterial color={TRAIN_HEADLIGHT_COLOR} />
                  </mesh>
                  <mesh position={[TRAIN_LAMP_OFFSET_X, TRAIN_LAMP_Y, TRAIN_CAR_LENGTH / 2 + 0.05]}>
                    <sphereGeometry args={[0.12, 10, 10]} />
                    <meshBasicMaterial color={TRAIN_HEADLIGHT_COLOR} />
                  </mesh>
                  <primitive object={headTargets[ci]} position={[0, 0, TRAIN_CAR_LENGTH / 2 + TRAIN_HEADLIGHT_TARGET_AHEAD_M]} />
                  <spotLight position={[0, TRAIN_LAMP_Y, TRAIN_CAR_LENGTH / 2]} target={headTargets[ci]} color={TRAIN_HEADLIGHT_COLOR} intensity={TRAIN_HEADLIGHT_INTENSITY} distance={TRAIN_HEADLIGHT_DISTANCE} angle={TRAIN_HEADLIGHT_ANGLE} penumbra={TRAIN_HEADLIGHT_PENUMBRA} decay={TRAIN_HEADLIGHT_DECAY} />
                  <mesh position={[0, TRAIN_LAMP_Y, TRAIN_CAR_LENGTH / 2 + TRAIN_BEAM_LENGTH_M / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                    <coneGeometry args={[TRAIN_BEAM_RADIUS_M, TRAIN_BEAM_LENGTH_M, 16, 1, true]} />
                    <meshBasicMaterial color={TRAIN_HEADLIGHT_COLOR} transparent opacity={TRAIN_BEAM_OPACITY} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
                  </mesh>
                </>
              )}
              {/* Merlin's train-car wraps: half-car blend — two halves
                  per side, blending at the midpoint seam. The car body
                  is 4.4 m wide, so the panels sit 0.08 m proud of the
                  face — clear of the neon stripe band (4.5 m wide). */}
              {trainPanelsByCity[ci].filter((p) => p.car === car).map((p, pi) => (
                <mesh
                  key={`train-wrap-${pi}`}
                  position={[p.side * (2.2 + TRAIN_CAR_PANEL_OFFSET), 0, p.z]}
                  rotation={[0, p.side * Math.PI / 2, 0]}
                >
                  <planeGeometry args={[p.width, TRAIN_CAR_PANEL_H]} />
                  <meshBasicMaterial map={trainTex.get(p.key)} toneMapped={false} side={THREE.DoubleSide} />
                </mesh>
              ))}
              {/* Train blend bands: soft strips at each car's midpoint
                  seam, hiding the hard cut between the two halves. */}
              {trainBandsByCity[ci].filter((b) => b.car === car).map((b, bi) => (
                <mesh
                  key={`train-band-${bi}`}
                  position={[b.side * (2.2 + TRAIN_CAR_BLEND_BAND_OFFSET), 0, 0]}
                  rotation={[0, b.side * Math.PI / 2, 0]}
                >
                  <planeGeometry args={[TRAIN_CAR_BLEND_BAND_W, TRAIN_CAR_PANEL_H]} />
                  <meshBasicMaterial map={trainBandTex} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
                </mesh>
              ))}
            </group>
          ))}
          {/* Elevated rail ring + pylons. The ring wears one of the
              three dark track graphics (one per city). */}
          <mesh position={[city.cx, TRAIN_RAIL_HEIGHT - 0.4, city.cz]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[trainLoop(city).r - 1.2, trainLoop(city).r + 1.2, 64]} />
            <meshStandardMaterial map={trackTex.get(TRACK_TEXTURE_IDS[ci % TRACK_TEXTURE_IDS.length])} roughness={0.7} metalness={0.5} />
          </mesh>
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return (
              <mesh key={i} position={[city.cx + Math.cos(a) * trainLoop(city).r, (TRAIN_RAIL_HEIGHT - 0.4) / 2, city.cz + Math.sin(a) * trainLoop(city).r]}>
                <cylinderGeometry args={[0.8, 1.1, TRAIN_RAIL_HEIGHT - 0.4, 8]} />
                <meshStandardMaterial color="#232830" roughness={0.8} metalness={0.4} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function SpinnerCraft({ spinnerRef, onBoardTaxi }) {
  const groupRef = useRef(null);
  const beaconRef = useRef(null);
  const lightRef = useRef(null);
  // SPINNER SPOTLIGHT (Merlin, Dec 6, 2026): the Fortress-wrap
  // beacon's headlights were a FAKE meshBasicMaterial sphere — the
  // same bug class as the rover headlights. The spotlight below is a
  // real forward light (the rover headlight pattern). Its target is a
  // memoized Object3D, NOT a ref: a ref is null on first render, and
  // R3F would construct the spotlight with target=null — three.js
  // then throws reading target.matrixWorld on the first frame (probe,
  // Dec 7). The memoized object exists at render time, and
  // <primitive> mounts it in the group so the beam steers with the
  // craft.
  const spotRef = useRef(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  // SPINNER LIGHT (Dec 6 camera+light round): the roof beacon is a
  // tip-to-tip DOUBLE CONE wrapped in the Fortress beam wrap — the
  // same construction PlutoWorld applies to its beacon pillar:
  // makeBlueLightMaterial outer (repeat 2, opacity 0.35) + inner core
  // (repeat 1, opacity 0.3), scrolled downward every frame (0.12 /
  // 0.2 per s). The loader is a plain TextureLoader, as in PlutoWorld.
  const beamLoader = useMemo(() => new THREE.TextureLoader(), []);
  // MERLIN'S CAR WRAP (Dec 6): the coiled dragon on the spinner's
  // top deck — 2.2 m wide x 4.4 m long against 1:2 portrait art, a
  // ~1.04 stretch ratio, the one face where the proportions allow
  // a stretch. The bubble canopy sits over the deck's middle and is
  // transparent glass, so the dragon reads through it there.
  const carTex = useMemo(() => {
    const t = new THREE.TextureLoader().load(texturePath(CAR_WRAP_TEXTURE_ID));
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  // AIR TAXI BODY WRAP (Merlin, Dec 28 2026): the circuit koi
  // blended over the whole body — map darkened by the metal
  // colour, the same art as a low emissive so the circuit traces
  // glow without blinding, edges mirrored. Plain fallback: no
  // catalog file or a failed load leaves the bare grey-blue body.
  const [taxiWrapOk, setTaxiWrapOk] = useState(true);
  const taxiTex = useMemo(() => {
    const path = texturePath(AIR_TAXI_WRAP_TEXTURE_ID);
    if (!path) return null;
    const t = new THREE.TextureLoader().load(path, undefined, undefined, () => setTaxiWrapOk(false));
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(AIR_TAXI_WRAP_REPEAT_X, AIR_TAXI_WRAP_REPEAT_Y);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const beamOuterMat = useMemo(
    () => makeBlueLightMaterial(THREE, beamLoader, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_OPACITY_OUTER),
    [beamLoader],
  );
  const beamInnerMat = useMemo(
    () => makeBlueLightMaterial(THREE, beamLoader, BLUE_LIGHT_REPEAT_X_INNER, BLUE_LIGHT_OPACITY_INNER),
    [beamLoader],
  );
  useFrame(({ clock }, dt) => {
    const g = groupRef.current;
    if (!g) return;
    const s = spinnerRef.current;
    const t = clock.elapsedTime;
    g.position.set(s.x, Math.max(0.4, s.y) + 0.9, s.z);
    g.rotation.y = s.yaw;
    g.rotation.z = Math.sin(t * 0.8) * 0.02;
    if (beaconRef.current) {
      beaconRef.current.rotation.y = spinnerBeaconAngle(t);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.6 + Math.sin(t * 6) * 0.7;
    }
    // The beam wrap scrolls downward like falling light (the Fortress
    // beacon law); the offset wraps mod 1 inside scrollBlueLight, so
    // it loops forever.
    scrollBlueLight(beamOuterMat, dt, BLUE_LIGHT_SCROLL_OUTER);
    scrollBlueLight(beamInnerMat, dt, BLUE_LIGHT_SCROLL_INNER);
  });
  return (
    <group ref={groupRef}>
      {/* AIR TAXI BOARDING (Merlin, Dec 28 2026): tap the taxi to
          board her — an invisible generous hit sphere so a phone
          tap lands. A drag that starts on her still looks around:
          only a near-still tap (small pointer delta) boards. The
          page decides if boarding is allowed right now. */}
      <mesh
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          if (onBoardTaxi) onBoardTaxi();
        }}
      >
        <sphereGeometry args={[3.4, 10, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Wedge lifting body, car-sized, wearing the circuit-koi
          wrap blended with a low emissive glow (plain grey-blue
          metal if the wrap file is missing). */}
      <mesh>
        <boxGeometry args={[2.2, 0.7, 4.6]} />
        {taxiTex && taxiWrapOk ? (
          <meshStandardMaterial
            color="#9fb2c4"
            map={taxiTex}
            emissive="#ffffff"
            emissiveMap={taxiTex}
            emissiveIntensity={AIR_TAXI_WRAP_EMISSIVE_INTENSITY}
            roughness={0.35}
            metalness={0.55}
          />
        ) : (
          <meshStandardMaterial color={AIR_TAXI_BODY_COLOR} roughness={0.35} metalness={0.7} />
        )}
      </mesh>
      {/* Merlin's car wrap: the coiled dragon on the top deck. */}
      <mesh position={[0, CAR_WRAP_OFFSET, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CAR_WRAP_W, CAR_WRAP_L]} />
        <meshBasicMaterial map={carTex} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.1, -2.6]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.05, 1.6, 4]} />
        <meshStandardMaterial color="#5a6a7a" roughness={0.35} metalness={0.7} />
      </mesh>
      {/* Bubble canopy. */}
      <mesh position={[0, 0.55, -0.6]} scale={[1, 0.55, 1.6]}>
        <sphereGeometry args={[0.85, 16, 12]} />
        <meshStandardMaterial color="#9fd8e8" roughness={0.1} metalness={0.2} transparent opacity={0.75} />
      </mesh>
      {/* Roof beacon bar + spinning beam. */}
      <mesh position={[0, 0.55, 0.9]}>
        <boxGeometry args={[1.4, 0.22, 0.4]} />
        <meshStandardMaterial color="#1c1f26" roughness={0.6} metalness={0.5} />
      </mesh>
      <group ref={beaconRef} position={[0, 0.75, 0.9]}>
        <mesh position={[0.55, 0, 0]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial color="#ff3b30" toneMapped={false} />
        </mesh>
        <mesh position={[-0.55, 0, 0]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial color="#2e7dff" toneMapped={false} />
        </mesh>
        {/* The beacon beam: TWO CONES, points meeting in the middle,
            facing outwards — a tip-to-tip double cone, 7 m tip to tip,
            spinning with the beacon group like a lighthouse. A cone's
            apex is +Y; rotation +PI/2 lays the apex toward -X, so the
            +X cone sits at +1.75 with its apex at the centre and its
            base out at +3.5 (mirrored for -X). Open-ended, DoubleSide
            + additive come from the Fortress wrap material itself. */}
        <mesh position={[1.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={beamOuterMat}>
          <coneGeometry args={[1.6, 3.5, 10, 1, true]} />
        </mesh>
        <mesh position={[-1.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={beamOuterMat}>
          <coneGeometry args={[1.6, 3.5, 10, 1, true]} />
        </mesh>
        {/* Inner core: the same double cone, slimmer, scrolling
            faster — the parallax is what sells falling light. */}
        <mesh position={[1.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={beamInnerMat}>
          <coneGeometry args={[0.9, 3.5, 10, 1, true]} />
        </mesh>
        <mesh position={[-1.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={beamInnerMat}>
          <coneGeometry args={[0.9, 3.5, 10, 1, true]} />
        </mesh>
      </group>
      <pointLight ref={lightRef} position={[0, 1.4, 0.9]} color="#ffb347" intensity={1.6} distance={26} />
      {/* Headlights + under-glow pool on the wet street. */}
      <mesh position={[0, -0.2, -2.9]}>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshBasicMaterial color="#fff3c4" toneMapped={false} />
      </mesh>
      {/* SPINNER SPOTLIGHT (Merlin, Dec 6, 2026): the headlight
          sphere above is a fake — it glows but throws no light. A
          real forward spotlight now (the rover headlight pattern),
          throwing a beam ahead of the craft; the target rides with
          the group, so the beam steers with the spinner. The beacon
          light above stays as the beacon's own light source. */}
      <primitive object={spotTarget} position={[0, 0, -SPINNER_SPOT_TARGET_AHEAD_M]} />
      <spotLight ref={spotRef} position={[0, -0.1, -2.6]} target={spotTarget} color={SPINNER_SPOT_COLOR} intensity={SPINNER_SPOT_INTENSITY} distance={SPINNER_SPOT_DIST} angle={SPINNER_SPOT_ANGLE} penumbra={SPINNER_SPOT_PENUMBRA} decay={SPINNER_SPOT_DECAY} />
      <mesh position={[0, -0.1, -8.6]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[3.5, 12, 12, 1, true]} />
        <meshBasicMaterial color="#fff3c4" transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.4, 20]} />
        <meshBasicMaterial color="#2e7dff" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

// RAIN WRAP (Merlin, Dec 15, 2026 — "yes and yes": the rain wrap
// round). The drops wear the catalog rain texture ('rain-drops',
// /textures/rain/rain.jpg) through the shared 'drop' particle
// sprite — the Perfect Storm SprayAndRain pattern: mirrored edges
// on both axes, alphaTest so the dark stone falls away, and the
// light animates as a slow opacity shimmer. One Rain component
// serves all three cities (the box recentres on the camera), and
// the drop count is unchanged (RAIN_DROPS, phone-safe).
function Rain({ playerRef }) {
  const pointsRef = useRef(null);
  const matRef = useRef(null);
  const rainTex = useMemo(() => {
    try {
      const tex = getParticleTexture('drop');
      if (tex) {
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
      }
      return tex;
    } catch {
      return null;
    }
  }, []);
  const positions = useMemo(() => {
    // Seed the box around the walker so the first frame already
    // rains where the player stands, in whichever city they picked.
    const px = playerRef && playerRef.current ? playerRef.current.x || 0 : 0;
    const pz = playerRef && playerRef.current ? playerRef.current.z || 0 : 0;
    const arr = new Float32Array(RAIN_DROPS * 3);
    for (let i = 0; i < RAIN_DROPS; i++) {
      arr[i * 3] = px + (Math.random() - 0.5) * RAIN_BOX;
      arr[i * 3 + 1] = Math.random() * 40;
      arr[i * 3 + 2] = pz + (Math.random() - 0.5) * RAIN_BOX;
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const speeds = useMemo(() => {
    const arr = new Float32Array(RAIN_DROPS);
    for (let i = 0; i < RAIN_DROPS; i++) arr[i] = 0.7 + Math.random() * 0.6;
    return arr;
  }, []);
  useFrame(({ camera, clock }, dt) => {
    const pts = pointsRef.current;
    if (!pts) return;
    // Light animates on the rain wrap: a slow shimmer, never a strobe.
    if (matRef.current) {
      matRef.current.opacity = 0.55 * (0.85 + Math.sin(clock.elapsedTime * 2.7) * 0.15);
    }
    const pos = pts.geometry.attributes.position;
    const cx = camera.position.x;
    const cz = camera.position.z;
    for (let i = 0; i < RAIN_DROPS; i++) {
      let y = pos.getY(i) - RAIN_FALL_SPEED * speeds[i] * dt;
      if (y < 0) y += 40;
      pos.setY(i, y);
      // Keep the box centred on the camera.
      let x = pos.getX(i);
      let z = pos.getZ(i);
      if (x < cx - RAIN_BOX / 2) x += RAIN_BOX;
      if (x > cx + RAIN_BOX / 2) x -= RAIN_BOX;
      if (z < cz - RAIN_BOX / 2) z += RAIN_BOX;
      if (z > cz + RAIN_BOX / 2) z -= RAIN_BOX;
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        map={rainTex || undefined}
        color="#9fb8d8"
        size={0.32}
        transparent
        opacity={0.55}
        depthWrite={false}
        alphaTest={0.02}
      />
    </points>
  );
}

// Station pads: lit rings where the train boards, now glowing in
// each city's own neon with a soft additive disc and a slow pulse,
// so the pad reads in the haze from the street.
function StationPads({ reduced }) {
  const matsRef = useRef([]);
  const basesRef = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    matsRef.current.forEach((m, i) => {
      if (!m) return;
      const base = basesRef.current[i] || 0.6;
      m.opacity = reduced ? base : base * (0.8 + 0.2 * Math.sin(t * 0.9 + i * 1.3));
    });
  });
  return (
    <group>
      {STATIONS.map((s, si) => {
        const city = cityByKey(s.city);
        const glow = city ? city.neon[0] : '#ffe14d';
        return (
          <group key={s.key} position={[s.x, 0, s.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
              <ringGeometry args={[6, 8, 32]} />
              <meshBasicMaterial
                ref={(el) => { matsRef.current[si * 2] = el; basesRef.current[si * 2] = 0.7; }}
                color={glow} toneMapped={false} transparent opacity={0.7}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
              <circleGeometry args={[8, 32]} />
              <meshBasicMaterial
                ref={(el) => { matsRef.current[si * 2 + 1] = el; basesRef.current[si * 2 + 1] = 0.12; }}
                color={glow} toneMapped={false} transparent opacity={0.12}
                blending={THREE.AdditiveBlending} depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 3, 0]}>
              <boxGeometry args={[1.2, 6, 1.2]} />
              <meshStandardMaterial color="#232830" roughness={0.7} metalness={0.5} />
            </mesh>
            <mesh position={[0, 6.4, 0]}>
              <sphereGeometry args={[0.8, 10, 10]} />
              <meshBasicMaterial color="#00e5ff" toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// Projectors (PHOTO TEXTURES, Dec 6; PLAN §18, Dec 7): Merlin's
// projection sheets, thrown onto tall building faces. Each projection
// is a plane of bright neon on pure black, additive so the black reads
// as transparent and the graphic reads as light thrown on the facade —
// the holo rule, applied to his sheets. The projector is a rooftop
// housing on a neighbouring building, with a visible beam cone
// between housing and plane. The graphics breathe, slowly, out of
// phase — living light, like the holos.
//
// §18: only ONE graphic is projected at a time, cycling through the
// set every PROJECTION_CYCLE_S (20 s). All planes share ONE THREE
// texture — one image in memory, the same image on every projector
// at the same moment — so the card carries one projection texture,
// not fifty. A 2-image window (the current image + the next one
// preloaded through the sequential loader) makes the swap instant.
// Plane size and scroll direction follow the CURRENT image's aspect
// (all planes re-render on the cycle tick); the scroll offset is
// shared, so every projector scrolls in step. Opacity breathing
// stays per-spec — that is the light breathing, not the image.
function Projectors({ world, projectionRef, activeCityKeys }) {
  const specs = useMemo(() => makeProjections(world.cities), [world]);
  const matsRef = useRef([]);
  const [current, setCurrent] = useState(PROJECTION_TEXTURE_IDS[0]);
  const currentRef = useRef(current);
  const pendingRef = useRef(null);
  const cycleClockRef = useRef(0);
  // One shared texture for every plane (one image in memory).
  const sharedTex = useMemo(() => {
    const t = new THREE.Texture();
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  // Sliding-window image loader (CRASH FIX, Dec 8, 2026): the old
  // loop decoded ALL 50 projection sheets into imagesRef and held
  // them forever — ~252 MB of decoded bitmaps on the phone (catalog
  // sizes: 263,910,320 bytes), on top of the city textures and the
  // interior preload that lands when the walker steps out of the
  // spinner. iOS Safari killed the tab for memory about a minute in
  // (white screen, full reload to the city picker, no error
  // boundary — the browser, not our code, reloaded the page). The
  // window is the current image + the next one only: the cycle
  // shows one image at a time, 20 s apart, so two is always enough.
  // The image just left is dropped the moment the swap lands, and
  // the one after the new current starts loading at once, a full
  // 20 s before it is needed. The swap still waits for a loaded
  // image, so a slow connection only delays the swap, never breaks
  // it. (Refs only, so the loader is the same from any render.)
  const imagesRef = useRef(new Map());
  const loadingRef = useRef(new Set());
  const cancelledRef = useRef(false);
  const loadProjectionImage = (id) => {
    if (!id || imagesRef.current.has(id) || loadingRef.current.has(id) || cancelledRef.current) return;
    loadingRef.current.add(id);
    const loader = new THREE.ImageLoader();
    loader.loadAsync(texturePath(id)).then((img) => {
      loadingRef.current.delete(id);
      if (!cancelledRef.current) imagesRef.current.set(id, img);
    }).catch(() => {
      // A missing sheet leaves the plain tint — the cycle skips
      // it (the swap waits for a loaded image).
      loadingRef.current.delete(id);
    });
  };
  useEffect(() => {
    cancelledRef.current = false;
    loadProjectionImage(PROJECTION_TEXTURE_IDS[0]);
    loadProjectionImage(PROJECTION_TEXTURE_IDS[1]);
    return () => { cancelledRef.current = true; };
  }, []);
  // First image up front so the planes are never blank for long.
  useEffect(() => {
    const first = imagesRef.current.get(PROJECTION_TEXTURE_IDS[0]);
    if (first && !sharedTex.image) {
      sharedTex.image = first;
      sharedTex.needsUpdate = true;
    }
  });
  // The current image's aspect drives every plane's size and the
  // shared scroll direction (all planes re-render on the tick).
  const currentEntry = textureById(current);
  const projDir = currentEntry ? projectionScrollDir(currentEntry.width, currentEntry.height) : 'horizontal';
  useEffect(() => {
    // Render cutoff: posts/planes count only the cities that render.
    const mounted = specs.filter((s) => activeCityKeys.includes(s.city));
    if (projectionRef) {
      projectionRef.current = {
        current,
        posts: mounted.length,
        planes: mounted.length,
        mapUuid: sharedTex.uuid,
      };
    }
  }, [current, specs, sharedTex, projectionRef, activeCityKeys]);
  // Beam orientation per spec: a cone's apex is +Y, so the quaternion
  // maps +Y onto (projector - plane) and the mesh sits at the midpoint.
  const beams = useMemo(() => specs.map((s) => {
    const from = new THREE.Vector3(s.projector.x, s.projector.y, s.projector.z);
    const to = new THREE.Vector3(s.plane.x, s.y, s.plane.z);
    const dir = from.clone().sub(to).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const mid = from.clone().add(to).multiplyScalar(0.5);
    return { mid, quat: q };
  }), [specs]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    matsRef.current.forEach((m, i) => {
      if (!m) return;
      m.opacity = 0.72 + 0.13 * Math.sin(t * 0.8 + i * 1.3);
    });
    // Holo motion, synchronized: the one shared texture scrolls in
    // the current image's logical direction — offset wraps mod 1 so
    // it loops forever, mirrored per the standing wrap rule.
    const map = sharedTex;
    if (projDir === 'vertical') {
      map.offset.y = (((map.offset.y - dt * PROJECTION_SCROLL_RATE) % 1) + 1) % 1;
    } else {
      map.offset.x = (map.offset.x + dt * PROJECTION_SCROLL_RATE) % 1;
    }
    // Cycle: every PROJECTION_CYCLE_S the next image in the set is
    // queued; the swap lands the moment that image is loaded.
    cycleClockRef.current += dt;
    if (cycleClockRef.current >= PROJECTION_CYCLE_S) {
      cycleClockRef.current = 0;
      const idx = PROJECTION_TEXTURE_IDS.indexOf(currentRef.current);
      pendingRef.current = PROJECTION_TEXTURE_IDS[(idx + 1) % PROJECTION_TEXTURE_IDS.length];
    }
    if (pendingRef.current) {
      const img = imagesRef.current.get(pendingRef.current);
      if (img) {
        // The image we just left is dropped the moment the swap
        // lands — it is not shown again until the cycle wraps all
        // the way round, and holding all 50 is what filled the
        // phone's memory. sharedTex.image already points at the
        // new image, so nothing else still references the old one.
        const prevId = currentRef.current;
        sharedTex.image = img;
        sharedTex.needsUpdate = true;
        currentRef.current = pendingRef.current;
        pendingRef.current = null;
        setCurrent(currentRef.current);
        if (prevId !== currentRef.current) imagesRef.current.delete(prevId);
        // Load the one after the new current at once — it has a
        // full 20 s before the next swap needs it.
        const nextIdx = (PROJECTION_TEXTURE_IDS.indexOf(currentRef.current) + 1) % PROJECTION_TEXTURE_IDS.length;
        loadProjectionImage(PROJECTION_TEXTURE_IDS[nextIdx]);
      }
    }
  });
  return (
    <group>
      {specs.map((s, i) => {
        // Render cutoff: a city's projections mount only with the city.
        if (!activeCityKeys.includes(s.city)) return null;
        const city = world.cities.find((c) => c.key === s.city);
        const target = city ? city.buildings.find((b) => b.id === s.targetId) : null;
        const faceW = target ? (s.face === 0 || s.face === 1 ? target.w : target.d) : 20;
        const size = currentEntry
          ? projectionPlaneSize(currentEntry.width, currentEntry.height, faceW)
          : { w: 14, h: 14 };
        const beam = beams[i];
        return (
          <group key={s.id}>
            <mesh position={[s.plane.x, s.y, s.plane.z]} rotation={[0, s.plane.ry, 0]}>
              <planeGeometry args={[size.w, size.h]} />
              <meshBasicMaterial
                ref={(el) => { matsRef.current[i] = el; }}
                map={sharedTex}
                transparent
                opacity={0.8}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[beam.mid.x, beam.mid.y, beam.mid.z]} quaternion={beam.quat}>
              <coneGeometry args={[Math.min(4, size.w / 3), s.beamLength, 10, 1, true]} />
              <meshBasicMaterial color="#cfe4ff" transparent opacity={0.06} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[s.projector.x, s.projector.y, s.projector.z]}>
              <boxGeometry args={[1.6, 1, 1.6]} />
              <meshStandardMaterial color="#1c1f26" roughness={0.7} metalness={0.5} />
            </mesh>
            <mesh position={[s.projector.x, s.projector.y + 0.7, s.projector.z]}>
              <sphereGeometry args={[0.35, 8, 8]} />
              <meshBasicMaterial color={city ? city.neon[0] : '#00e5ff'} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// --- building interiors (Phases 1-2: Tyrell HQ + the Bradbury + Wallace HQ + K's apartment) ---
// Portals replace doors (PLAN §1): a neon-edged 3x4 m frame on the
// building's sign face, 0.28 m proud, name above it. Walk straight
// through — no tap, no loading screen, 0.3 s fade. The interior is
// preloaded within 30 m and unmounts 30 s after exit; the street scene
// hides while inside. The exit portal sits on the interior wall
// opposite the entry and returns the walker to the exact street spot,
// facing OUT at the street (PLAN §15). The look stays where left
// (Blade Runner camera rule — the look stays where left).

// Phase 4 (Dec 8, 2026): ruin portals wear RUIN_PORTAL_NEON (#ffb347,
// ruin-amber) via the fallback below — not 96 map entries. Ruin
// registry entries carry their nearest city's key, so the generic
// registry loop mounts their frames + beacons with that city's cell.
const INTERIOR_PORTAL_NEON = {
  'tyrell-hq': '#d4af37', // gold, per the phone-proof list
  'teal-city-b100': '#00e5ff', // teal
  'wallace-hq': '#ff8c1a', // gold-city neon (the tower's own)
  'gold-city-b99': '#ff8c1a', // the flat's seeded neon
  'gold-city-b49': '#ff8c1a', // LAPD HQ 2099, the block's seeded neon
  'orange-city-b63': '#ffe9a8', // the casino's seeded neon
  'ana-stelline-lab': '#ff8c1a', // gold-city neon (the Vault door)
  'umbrella-teal-city': '#ff2a1e', // Umbrella red, every city
  'umbrella-gold-city': '#ff2a1e',
  'umbrella-orange-city': '#ff2a1e',
  // Phase 4 named (Dec 12, 2026): each building's seeded neon.
  'teal-city-b47': '#ff2e88', // Deckard's Ennis apartment
  'teal-city-b89': '#ff3b30', // LAPD HQ 1982
  'gold-city-b87': '#ff8c1a', // LAPD HQ 2049
  'gold-city-b118': '#ff8c1a', // the Orphanage
  'gold-city-b7': '#fff3c4', // Sapper's protein farm
  'gold-city-b10': '#ff8c1a', // Ana Stelline's memory lab
  'gold-city-b63': '#ff8c1a', // Bebeto's apartment
  'gold-city-b36': '#fff3c4', // Olwen's communal home
  'teal-city-b85': '#ff2e88', // Taffey Lewis's Snake Pit
  'teal-city-b87': '#ffe14d', // Yukon Hotel room
};

function namePlateTexture(label, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0a12';
  g.fillRect(0, 0, 512, 96);
  g.strokeStyle = color;
  g.lineWidth = 4;
  g.strokeRect(4, 4, 504, 88);
  g.fillStyle = color;
  g.font = 'bold 44px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label.toUpperCase(), 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// UMBRELLA LOGO (Merlin Dec 28 2026, graphic approved in chat):
// just one red/white umbrella logo, no handle, no words, on black.
// One shared load; every instance (lift-car floor disc sized to the
// car diameter, front-door portal, exit portal — all 3 Umbrella
// buildings) maps the same texture.
export const UMBRELLA_LOGO_PATH = '/textures/blade-runner/zombies/umbrella-logo-black.webp';
let umbrellaLogoTex = null;
function umbrellaLogoTexture() {
  if (!umbrellaLogoTex) {
    umbrellaLogoTex = new THREE.Texture();
    umbrellaLogoTex.colorSpace = THREE.SRGBColorSpace;
    new THREE.ImageLoader().load(UMBRELLA_LOGO_PATH, (image) => {
      umbrellaLogoTex.image = image;
      umbrellaLogoTex.needsUpdate = true;
    }, undefined, () => { /* black disc stands if the image fails */ });
  }
  return umbrellaLogoTex;
}
export function isUmbrellaBuilding(buildingId) {
  return typeof buildingId === 'string' && buildingId.startsWith('umbrella-');
}
// One logo on a black circular surface. radius = half the surface
// diameter it must fit (lift car: min(car.w, car.d) / 2).
function UmbrellaLogoDisc({ radius, position, rotation }) {
  const tex = useMemo(() => umbrellaLogoTexture(), []);
  return (
    <mesh position={position} rotation={rotation}>
      <circleGeometry args={[radius, 48]} />
      <meshBasicMaterial map={tex} color="#ffffff" toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

// The neon frame + name plate + glow face, in the portal's own frame:
// local +x runs along the face, local +z points OUT of the frame's front.
function PortalFrame({ x, z, ry, label, color, y = 0, umbrellaLogo = false }) {
  const plateTex = useMemo(() => namePlateTexture(label, color), [label, color]);
  // Render cutoff: frames unmount when their city is cut — dispose the
  // name-plate texture (R3F never disposes textures).
  const disposables = useMemo(() => [plateTex], [plateTex]);
  useDisposeOnUnmount(disposables);
  return (
    <group position={[x, y, z]} rotation-y={ry}>
      {/* glow face (kit-portal-glow-face pending — plain additive plane) */}
      <mesh position={[0, 2, 0.02]}>
        <planeGeometry args={[2.7, 3.7]} />
        <meshBasicMaterial color={color} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* neon frame: 4 bars, 3 m wide x 4 m tall */}
      <mesh position={[0, 3.95, 0.05]}><boxGeometry args={[3.2, 0.12, 0.12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh position={[0, 0.05, 0.05]}><boxGeometry args={[3.2, 0.12, 0.12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh position={[-1.55, 2, 0.05]}><boxGeometry args={[0.12, 4, 0.12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh position={[1.55, 2, 0.05]}><boxGeometry args={[0.12, 4, 0.12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      {/* Umbrella front-door / exit portal: one logo disc, diameter
          fits the 3 m portal width, centred in the frame. */}
      {umbrellaLogo && (
        <UmbrellaLogoDisc radius={1.35} position={[0, 2, 0.08]} />
      )}
      {/* name plate above the frame */}
      <mesh position={[0, 4.7, 0.05]}>
        <planeGeometry args={[4.4, 0.82]} />
        <meshBasicMaterial map={plateTex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function InteriorPortalFrame({ buildingId, roof = false }) {
  const portal = useMemo(
    () => (roof ? roofPortalFor(buildingId) : portalFor(buildingId)),
    [buildingId, roof],
  );
  if (!portal) return null;
  return (
    <PortalFrame
      x={portal.x}
      z={portal.z}
      y={portal.y || 0}
      ry={portal.ry}
      label={portal.name}
      color={INTERIOR_PORTAL_NEON[buildingId] || (buildingId.startsWith('ruin-') ? RUIN_PORTAL_NEON : '#00e5ff')}
      umbrellaLogo={isUmbrellaBuilding(buildingId)}
    />
  );
}

// BEACONS (Dec 7, 2026 — roofs round): one tall glowing beam above each
// walkable building (Tyrell HQ + the Bradbury) in the building's city
// colour — the world's existing searchlight language, a beam rising
// from the roof with a bright core and a pulsing glow at its base, so
// the building can be spotted from the air while flying the spinner.
// Visual only: never a barrier, never blocking movement or the portal.
function BuildingBeacon({ beacon, reduced }) {
  const matRef = useRef(null);
  const glowRef = useRef(null);
  const height = 150;
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (matRef.current) matRef.current.opacity = 0.10 + 0.04 * Math.sin(t * 1.2);
    if (glowRef.current) glowRef.current.scale.setScalar(1 + 0.15 * Math.sin(t * 1.2));
  });
  if (!beacon) return null;
  return (
    <group position={[beacon.x, beacon.baseY, beacon.z]}>
      {/* beam: narrow at the roof, spreading as it rises */}
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[7, 1.2, height, 12, 1, true]} />
        <meshBasicMaterial ref={matRef} color={beacon.color} transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* bright core through the beam */}
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.8, 0.8, height, 8, 1, true]} />
        <meshBasicMaterial color={beacon.color} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* glow at the base, on the roof */}
      <mesh ref={glowRef} position={[0, 1, 0]}>
        <sphereGeometry args={[3, 12, 12]} />
        <meshBasicMaterial color={beacon.color} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

// Lift dwell-ride (PLAN §3, coordinator interpretation (e)): stand in
// the car 1.5 s and it rides to the next stop over 2.0 s, carrying the
// walker. Returns the dynamic boxes stepInterior needs (car floors +
// gates solid when the car is elsewhere). liftStateRef holds per-lift
// { y (platform top), stopIndex, dwell, riding, rideFrom, rideTo, rideT }.
function updateInteriorLifts(buildingId, layout, walker, dt, liftStateRef, interiorRef) {
  if (!liftStateRef.current[buildingId]) {
    const per = {};
    for (const lift of layout.lifts) {
      const gi = lift.stops.indexOf(0);
      const stopIndex = gi >= 0 ? gi : 0;
      per[lift.id] = { y: lift.stops[stopIndex], stopIndex, dwell: 0, riding: false, rideFrom: 0, rideTo: 0, rideT: 0, rideDur: ELEVATOR_RIDE_S, targetY: null, riderAboard: false, doorT: 1, pendingRide: null };
    }
    liftStateRef.current[buildingId] = per;
  }
  const states = liftStateRef.current[buildingId];
  const liftCars = [];
  const liftDoors = [];
  let contain = null;
  for (const lift of layout.lifts) {
    const st = states[lift.id];
    const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
    const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
    let inCar = Math.abs(walker.x - cx) <= lift.car.w / 2
      && Math.abs(walker.z - cz) <= lift.car.d / 2
      && Math.abs((walker.y ?? 0) - st.y) < 0.5;
    // Boarding assist (Merlin Dec 28 footage: chose a floor, car
    // never took him to the top floor): the door gap east of the
    // car is outside the car footprint, so a walker standing in
    // the doorway read as not aboard and the lift waited forever.
    // Choosing a floor while at the car's door boards him into
    // the car centre; same when a summoned car arrives at his
    // stop with a floor already chosen.
    const atCarDoor = Math.abs((walker.y ?? 0) - st.y) < 1
      && Math.hypot(walker.x - cx, walker.z - cz)
        <= Math.max(lift.car.w, lift.car.d) / 2 + 3.5;
    const boardWalker = () => {
      walker.x = cx; walker.z = cz; walker.y = st.y; walker.vy = 0;
      inCar = true;
    };
    // Floor choice (Merlin Dec 28): the HUD FLOOR orb drops a request
    // on the interior ref; every lift in every building honours it.
    const req = interiorRef && interiorRef.current.liftRequest;
    if (req && req.liftId === lift.id && lift.stops.includes(req.targetY)) {
      st.targetY = req.targetY;
      interiorRef.current.liftRequest = null;
      if (!inCar && atCarDoor) boardWalker();
    }
    const startRide = (toY) => {
      if ((st.doorT ?? 0) > 0) { st.pendingRide = toY; return; }
      st.pendingRide = null;
      st.riding = true;
      st.rideFrom = st.y;
      st.rideTo = toY;
      st.rideT = 0;
      st.rideDur = rideDurationS(st.y, toY);
      st.dwell = 0;
      st.riderAboard = inCar;
    };
    if (st.riding) {
      st.rideT += dt;
      const t = Math.min(1, st.rideT / (st.rideDur || ELEVATOR_RIDE_S));
      // Ease in/out so long express rides do not lurch.
      const e = t * t * (3 - 2 * t);
      st.y = st.rideFrom + (st.rideTo - st.rideFrom) * e;
      // Carry the rider with the car (Merlin Dec 28: top floor
      // never showed): at ride speed the car outruns the ground
      // snap window in stepInterior and leaves the walker behind
      // to fall to the floor plate. Aboard = feet on the car.
      if (st.riderAboard || inCar) { containRiderInCar(lift, walker, st.y); inCar = true; contain = { lift, carY: st.y }; }
      if (t >= 1) {
        st.riding = false;
        st.stopIndex = lift.stops.indexOf(st.rideTo);
        st.y = st.rideTo;
        st.dwell = 0;
        if (st.targetY !== null && Math.abs(st.y - st.targetY) <= 0.05) st.targetY = null;
        st.riderAboard = false; // arrived: car waits here until rider exits/boards + chooses
      }
    } else if (st.targetY !== null) {
      const action = nextLiftAction({
        inCar, carY: st.y, targetY: st.targetY, playerY: walker.y ?? 0,
      });
      if (action === 'arrived') st.targetY = null;
      else if (action === 'ride') startRide(st.targetY);
      else if (action === 'summon') {
        // Bring the car to the walker's nearest stop, target stays.
        const near = lift.stops.reduce((a, b) =>
          (Math.abs(b - (walker.y ?? 0)) < Math.abs(a - (walker.y ?? 0)) ? b : a));
        if (Math.abs(near - st.y) > 0.05) startRide(near);
      }
      else if (action === 'wait-board' && atCarDoor) {
        // Summoned car arrived at his stop, floor already chosen:
        // board and ride — never wait in the doorway forever.
        boardWalker();
        startRide(st.targetY);
      }
      st.dwell = 0;
    } else if (liftWaitsAtStop(st)) {
      st.dwell = 0; // Merlin Dec 29: stopped car waits for you, never auto-departs
    } else {
      st.dwell = 0;
    }
    // Door + bridge (Merlin Dec 29): stopped at a stop = door opens,
    // connecting floor extends flush; pending ride waits for retract.
    const atStop = lift.stops.some((stop) => Math.abs(st.y - stop) <= 0.05);
    st.doorT = advanceDoorT(st.doorT ?? 0, dt, !st.riding && atStop && st.pendingRide === null);
    if (st.pendingRide !== null && st.doorT <= 0 && !st.riding) startRide(st.pendingRide);
    const bridge = bridgePlate(lift, st.y, st.doorT);
    if (bridge && st.doorT > 0.5) liftCars.push(bridge);
    liftCars.push({
      minX: cx - lift.car.w / 2, maxX: cx + lift.car.w / 2,
      minZ: cz - lift.car.d / 2, maxZ: cz + lift.car.d / 2,
      y: st.y,
    });
    for (const stop of lift.stops) {
      if (Math.abs(st.y - stop) <= 0.05 && (st.doorT ?? 0) > 0.8) continue; // car here + door open
      if (lift.doorFace === 'east') {
        liftDoors.push({ minX: lift.shaft.maxX - 0.1, maxX: lift.shaft.maxX + 0.1, minY: stop, maxY: stop + 3, minZ: cz - lift.car.d / 2, maxZ: cz + lift.car.d / 2 });
      } else {
        liftDoors.push({ minX: cx - lift.car.w / 2, maxX: cx + lift.car.w / 2, minY: stop, maxY: stop + 3, minZ: lift.shaft.minZ - 0.1, maxZ: lift.shaft.minZ + 0.1 });
      }
    }
  }
  // Publish car heights for the HUD FLOOR orb's current-floor read.
  if (interiorRef) {
    const ys = {};
    for (const lift of layout.lifts) ys[lift.id] = states[lift.id].y;
    interiorRef.current.liftCarYs = ys;
  }
  return { liftCars, liftDoors, contain };
}

// One interior: the layout's meshes in the building local frame, the
// stair flights as ramps, the lift cars + gates driven by the shared
// lift state, and the zone-gated lights (§14: ≤6 active, within 25 m).
// --- interior textures: one load, mapped instances, sequential -------
// Module-level: shared by every InteriorScene mount, so a texture
// loads once per catalog id and every building maps the same instance
// (brief decisions 2+3; PLAN §17). The Texture object is created up
// front (mirrored edges, per the pack — the zip-derived pattern tiles
// seamless); its image is fetched through the queue, one at a time,
// and lands on the same instance when it arrives (needsUpdate).
const interiorTextureCache = createTextureCache();
const interiorTextureQueue = createTextureQueue();
function interiorTextureFor(catalogId) {
  const cached = interiorTextureCache.get(catalogId);
  if (cached) return cached;
  const tex = new THREE.Texture();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  interiorTextureCache.set(catalogId, tex);
  interiorTextureQueue.enqueue(catalogId, () => new Promise((resolve) => {
    new THREE.ImageLoader().load(
      texturePath(catalogId),
      (image) => { tex.image = image; tex.needsUpdate = true; resolve(tex); },
      undefined,
      () => resolve(tex), // a failed image leaves the plain tint standing
    );
  }));
  return tex;
}

// PLAN §18 (CORRECTED Dec 7 ~02:13): interior graphics are MIRRORED
// PATTERN TILES — one tile per interior part, each repeating every
// INTERIOR_TILE_M, mirrored at every edge (the standing wrap rule).
// The shared texture wears MirroredRepeatWrapping; the tile repeats
// because each mesh's box UVs scale with its size — the texture is
// never stretched to fit. A WeakSet guards the scaling: R3F ref
// callbacks can re-fire on re-render, and scaling twice would square
// the repeat. Only textured meshes are scaled (plain tints have no
// map to repeat).
const scaledTileGeometries = new WeakSet();
function scaleTileUVs(geometry, kind, sx, sy, sz) {
  if (!geometry || scaledTileGeometries.has(geometry)) return;
  const uv = geometry.attributes && geometry.attributes.uv;
  if (!uv) return;
  scaledTileGeometries.add(geometry);
  let uRep;
  let vRep;
  if (kind === 'floor' || kind === 'ceiling') {
    uRep = Math.max(1, sx / INTERIOR_TILE_M);
    vRep = Math.max(1, sz / INTERIOR_TILE_M);
  } else {
    uRep = Math.max(1, Math.max(sx, sz) / INTERIOR_TILE_M);
    vRep = Math.max(1, sy / INTERIOR_TILE_M);
  }
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * uRep, uv.getY(i) * vRep);
  }
  uv.needsUpdate = true;
}

// --- THE MEMORY VAULT room (Merlin, Dec 8, 2026) ----------------------------
// The Vault's living furniture, inside InteriorScene's group (building
// local frame): 4 glass cabinets with indents, the orbs (clear glass
// sphere + starburst glowing inside, labels carrying title + byline),
// the forming orb on the maker pedestal (translucent, visibly
// incomplete while its file uploads), and the terminal screen (glows
// with the starburst while a copy is slotted). The cabinet carcasses,
// floor, liners, maker pedestal and terminal console are layout meshes
// (lib/blade-runner/interiors.js vaultLayout); this component only adds
// what moves with the Vault's data. Plain/procedural materials where
// the new graphics will go (VAULT_GRAPHICS_AWAITED). The orb surface
// is clear glass, NEVER texture; the glow is the existing
// blade-runner-proj-starburst, additive, inside the sphere.
function VaultRoom({ orbs, forming, slottedId }) {
  const starburstTex = useMemo(() => {
    const t = new THREE.TextureLoader().load(
      texturePath('blade-runner-proj-starburst') || '/textures/blade-runner/proj-starburst.jpg',
    );
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const byAddress = useMemo(() => {
    const m = new Map();
    for (const orb of orbs || []) {
      if (!orb || orb.status !== 'ready') continue;
      m.set(vaultAddressKey(orb.cabinet, orb.shelf, orb.indent), orb);
    }
    return m;
  }, [orbs]);
  const formingProgress = forming ? Math.max(0, Math.min(1, forming.progress || 0)) : 0;
  return (
    <group>
      {/* Glass cabinet fronts + indents + orbs + labels. */}
      {[1, 2, 3, 4].map((cabinet) => (
        <group key={cabinet}>
          {/* Clear glass front (the cabinet's own glass, like the ships'). */}
          <mesh position={[VAULT_CABINET_X[cabinet], 1.1, -6.78]}>
            <planeGeometry args={[VAULT_CABINET_WIDTH, VAULT_CABINET_HEIGHT]} />
            <meshStandardMaterial color="#cfe8ff" transparent opacity={0.12} roughness={0.05} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {[1, 2].flatMap((shelf) => [1, 2, 3].map((indent) => {
            const pos = vaultIndentPosition(cabinet, shelf, indent);
            const orb = byAddress.get(vaultAddressKey(cabinet, shelf, indent));
            const label = orb ? vaultOrbLabel(orb) : null;
            return (
              <group key={`${shelf}-${indent}`}>
                {/* The indent — a dark recess the orb sits in. */}
                <mesh position={[pos.x, VAULT_SHELF_BOARD_Y[shelf], pos.z]} rotation={[-Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.16, 0.16, 0.02, 24]} />
                  <meshStandardMaterial color="#101418" roughness={0.9} metalness={0.2} />
                </mesh>
                {orb && (
                  <group position={[pos.x, pos.y, pos.z]}>
                    {/* Clear glass sphere — never texture. */}
                    <mesh>
                      <sphereGeometry args={[VAULT_ORB_RADIUS, 24, 24]} />
                      <meshStandardMaterial color="#cfe8ff" transparent opacity={0.25} roughness={0.05} metalness={0.1} depthWrite={false} />
                    </mesh>
                    {/* The starburst glowing inside — additive, unlit. */}
                    {starburstTex && (
                      <mesh>
                        <sphereGeometry args={[VAULT_ORB_INNER_RADIUS, 24, 24]} />
                        <meshBasicMaterial map={starburstTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
                      </mesh>
                    )}
                  </group>
                )}
                {orb && label && (
                  <Html position={[pos.x, pos.y + 0.35, pos.z]} center zIndexRange={[20, 0]}>
                    <div style={{ background: 'rgba(10,10,16,0.9)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 8, padding: '4px 8px', fontSize: 11, whiteSpace: 'nowrap', textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: 12 }}>{label.title}</div>
                      {label.byline && <div style={{ fontSize: 10, opacity: 0.8 }}>{label.byline}</div>}
                    </div>
                  </Html>
                )}
              </group>
            );
          }))}
        </group>
      ))}
      {/* The forming orb on the maker pedestal — translucent and visibly
          incomplete while its file uploads; fully rendered at 100%. */}
      {forming && (
        <group position={[VAULT_MAKER_ORB.x, VAULT_MAKER_ORB.y, VAULT_MAKER_ORB.z]}>
          <mesh scale={0.6 + 0.4 * formingProgress}>
            <sphereGeometry args={[VAULT_ORB_RADIUS, 24, 24]} />
            <meshStandardMaterial color="#cfe8ff" transparent opacity={0.08 + 0.3 * formingProgress} roughness={0.05} metalness={0.1} depthWrite={false} />
          </mesh>
          {starburstTex && (
            <mesh scale={0.6 + 0.4 * formingProgress}>
              <sphereGeometry args={[VAULT_ORB_INNER_RADIUS, 24, 24]} />
              <meshBasicMaterial map={starburstTex} transparent opacity={formingProgress} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          )}
          <Html position={[0, 0.35, 0]} center zIndexRange={[20, 0]}>
            <div style={{ background: 'rgba(10,10,16,0.9)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 8, padding: '4px 8px', fontSize: 11, whiteSpace: 'nowrap', textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 12 }}>{forming.title || 'New memory'}</div>
              <div style={{ fontSize: 10, opacity: 0.8 }}>forming… {Math.round(formingProgress * 100)}%</div>
            </div>
          </Html>
        </group>
      )}
      {/* The terminal screen — starburst glow while a copy is slotted,
          dim glass while empty. The memory itself plays on the panel's
          DOM viewport, never as a texture. */}
      <mesh position={[VAULT_TERMINAL.x, VAULT_TERMINAL.y, VAULT_TERMINAL.z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.8, 1.2]} />
        {slottedId && starburstTex ? (
          <meshBasicMaterial map={starburstTex} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        ) : (
          <meshBasicMaterial color="#1a2a33" transparent opacity={0.9} />
        )}
      </mesh>
    </group>
  );
}

function InteriorScene({ buildingId, playerRef, interiorRef, liftStateRef, vaultOrbs, vaultForming, vaultSlottedId }) {
  const layout = useMemo(() => interiorLayout(buildingId), [buildingId]);
  const shell = layout ? layout.shell : null;
  const exit = useMemo(() => exitPortalFor(buildingId), [buildingId]);
  const color = INTERIOR_PORTAL_NEON[buildingId] || (buildingId.startsWith('ruin-') ? RUIN_PORTAL_NEON : '#00e5ff');
  // Catalog textures for surfaces that have one (none in Phase 1 — all
  // pending; the map stays empty until the graphics arrive, and then a
  // surface wears its catalog graphic instead of its plain tint).
  // The Texture instances are shared module-wide (interiorTextureFor):
  // one load per catalog id, mapped into every interior that uses it,
  // with the image fetches walking the queue one at a time.
  const texMap = useMemo(() => {
    const m = new Map();
    for (const mesh of (layout ? layout.meshes : [])) {
      if (mesh.catalogId && !m.has(mesh.catalogId)) m.set(mesh.catalogId, interiorTextureFor(mesh.catalogId));
    }
    return m;
  }, [layout]);
  const carRefs = useRef({});
  const doorRefs = useRef({});
  const bridgeRefs = useRef({});
  const lightRefs = useRef({});
  // PLAN §18 (corrected) probe gate: the named-building wall prompts
  // stand as the pack wrote them (Tyrell keeps its four, the Bradbury
  // its three — court wall, Sebastian's wall, the resident room's oak;
  // nothing collapses to one wrap), and windows are real
  // glass with no wrap. Written into the interior ref while the walker
  // is inside, for the probe hook to read.
  const wallSummary = useMemo(() => {
    const meshes = layout ? layout.meshes : [];
    const wallMeshes = meshes.filter((m) => m.kind === 'wall' && m.surface !== 'basement-wall');
    const wallPromptIds = [...new Set(wallMeshes.map((m) => m.promptId))].filter(Boolean).sort();
    const windows = meshes.filter((m) => m.kind === 'glass' && m.surface === 'glass');
    return {
      wallPromptIds,
      windows: windows.length,
      windowsBare: windows.every((m) => !m.promptId && !m.catalogId),
      liftGlass: meshes.filter((m) => m.kind === 'glass' && m.surface === 'elevator').length,
    };
  }, [layout]);
  // Constant-count interior lights (Umbrella entry crash, Dec 27
  // 2026): three.js recompiles every material's shader when the
  // visible point-light count changes. The old zone gating toggled
  // light.visible as the walker moved, so entering (street lights
  // off, interior lights on) and even walking between zones paid
  // full shader recompiles at peak memory — on Merlin's phone the
  // tab died and reloaded at the Umbrella door. Now the first
  // INTERIOR_MAX_POINT_LIGHTS slots are always mounted and
  // visible; inactive slots sit at intensity 0. The count never
  // changes while an interior is mounted.
  const lightSlots = useMemo(
    () => (layout ? layout.lights.slice(0, 6) : []),
    [layout],
  );

  useFrame(() => {
    if (!layout) return;
    const inside = interiorRef.current.buildingId === buildingId;
    if (inside) interiorRef.current.wallSummary = wallSummary;
    // Lift cars ride on the shared state; a gate is visible (solid) at
    // every stop the car is not at.
    for (const lift of layout.lifts) {
      const st = liftStateRef.current[buildingId] && liftStateRef.current[buildingId][lift.id];
      const g = carRefs.current[lift.id];
      const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
      const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
      if (g && st) g.position.set(cx, st.y, cz);
      const doors = doorRefs.current[lift.id];
      if (doors) {
        doors.forEach((panel, i) => {
          if (!panel) return;
          const stop = lift.stops[i];
          const here = st && Math.abs(st.y - stop) <= 0.05;
          const open = here ? (st.doorT ?? 0) : 0;
          panel.visible = open < 1;
          // Door slides sideways into the wall as it opens.
          if (lift.doorFace === 'east') panel.position.set(lift.shaft.maxX, stop + 1.5, cz + open * lift.car.d);
          else panel.position.set(cx + open * lift.car.w, stop + 1.5, lift.shaft.minZ);
        });
      }
      const bp = bridgeRefs.current[lift.id];
      if (bp) {
        const plate = st ? bridgePlate(lift, st.y, st.doorT ?? 0) : null;
        bp.visible = !!plate;
        if (plate) {
          bp.position.set((plate.minX + plate.maxX) / 2, plate.y - 0.05, (plate.minZ + plate.maxZ) / 2);
          bp.scale.set(Math.max(0.01, plate.maxX - plate.minX), 0.1, Math.max(0.01, plate.maxZ - plate.minZ));
        }
      }
    }
    // Lights: intensity-gated, never visibility-gated (constant
    // count, see lightSlots above). Off unless the walker is
    // inside this building; then the nearest slots within reach.
    const walker = playerRef.current;
    const active = inside
      ? activeInteriorLights(layout, { x: walker.x, y: walker.y ?? 0, z: walker.z })
      : [];
    const activeIds = new Set(active.map((l) => l.id));
    for (const light of lightSlots) {
      const ref = lightRefs.current[light.id];
      if (ref) ref.intensity = activeIds.has(light.id) ? (light.intensity ?? 60) : 0;
    }
  });

  // A building with no layout renders nothing — never throw the
  // whole canvas down with it (Umbrella entry crash, Dec 27 2026).
  if (!layout || !shell) return null;

  return (
    <group position={[shell.x, 0, shell.z]} rotation-y={shell.rot}>
      <ambientLight color="#93a7cc" intensity={1.25} />
      {layout.meshes.map((m) => {
        const b = m.box;
        const sx = b.maxX - b.minX;
        const sy = b.maxY - b.minY;
        const sz = b.maxZ - b.minZ;
        const cx = (b.minX + b.maxX) / 2;
        const cy = (b.minY + b.maxY) / 2;
        const cz = (b.minZ + b.maxZ) / 2;
        const tex = m.catalogId ? texMap.get(m.catalogId) : null;
        return (
          <mesh key={m.id} position={[cx, cy, cz]}>
            <boxGeometry
              args={[sx, sy, sz]}
              ref={(g) => { if (g && tex) scaleTileUVs(g, m.kind, sx, sy, sz); }}
            />
            {m.kind === 'glass' ? (
              <meshStandardMaterial color="#9fc8d8" transparent opacity={0.25} roughness={0.1} metalness={0.2} />
            ) : m.id === 'big-red-button' ? (
              <meshStandardMaterial color="#ff2a1e" emissive="#ff2a1e" emissiveIntensity={1.6} roughness={0.4} />
            ) : m.id === 'executive-desk' || m.id === 'security-desk' ? (
              <meshStandardMaterial key={tex ? "tex" : "plain"} map={tex || undefined} color="#8a6a4a" emissive="#6b4a2f" emissiveIntensity={0.55} roughness={0.8} metalness={0.05} />
            ) : m.id === 'lobby-mark' || m.id === 'top-mark' ? (
              // Approved Umbrella graphic (one logo, black, no words)
              // behind the desk + lobby mark — one shared load.
              <meshBasicMaterial map={umbrellaLogoTexture()} color="#ffffff" toneMapped={false} />
            ) : tex ? (
              <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.18} color="#ffffff" roughness={0.85} metalness={0.05} />
            ) : (
              <meshStandardMaterial color={m.tint} emissive={m.tint} emissiveIntensity={0.3} roughness={0.85} metalness={0.05} />
            )}
          </mesh>
        );
      })}
      {/* Stair flights as ramps (visual only — the walker rides the
          flight planes in groundYAt, not these meshes). */}
      {layout.flights.map((f, i) => {
        const run = f.axis === 'z' ? f.z1 - f.z0 : f.x1 - f.x0;
        const rise = f.y1 - f.y0;
        const len = Math.hypot(run, rise);
        const angle = Math.atan2(rise, run);
        const mx = (f.x0 + f.x1) / 2;
        const my = (f.y0 + f.y1) / 2 - 0.12;
        const mz = (f.z0 + f.z1) / 2;
        const w = f.axis === 'z' ? Math.abs(f.x1 - f.x0) : Math.abs(f.z1 - f.z0);
        return (
          <mesh key={`flight-${i}`} position={[mx, my, mz]} rotation-x={f.axis === 'z' ? -angle : 0} rotation-z={f.axis === 'x' ? angle : 0}>
            <boxGeometry args={[f.axis === 'z' ? w : len, 0.24, f.axis === 'z' ? len : w]} />
            <meshStandardMaterial color="#8a7a5a" roughness={0.8} metalness={0.05} />
          </mesh>
        );
      })}
      {/* Lift cars + gates, driven by the shared lift state. */}
      {layout.lifts.map((lift) => {
        const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
        const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
        const st = liftStateRef.current[buildingId] && liftStateRef.current[buildingId][lift.id];
        const gi = lift.stops.indexOf(0);
        const carY = st ? st.y : lift.stops[gi >= 0 ? gi : 0];
        return (
          <group key={lift.id}>
            <group
              ref={(g) => { if (g) carRefs.current[lift.id] = g; }}
              position={[cx, carY, cz]}
            >
              {/* platform (top at the car y) + glass/cage car above it */}
              <mesh position={[0, -0.1, 0]}>
                <boxGeometry args={[lift.car.w, 0.2, lift.car.d]} />
                <meshStandardMaterial color="#2a2f38" roughness={0.6} metalness={0.4} />
              </mesh>
              {/* Umbrella lift floor: one logo on black, diameter
                  fits the car (min side), flat on the platform. */}
              {isUmbrellaBuilding(buildingId) && (
                <UmbrellaLogoDisc
                  radius={Math.min(lift.car.w, lift.car.d) / 2}
                  position={[0, 0.012, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                />
              )}
              {lift.glass ? (
                <>
                  <mesh position={[0, lift.car.h / 2, -lift.car.d / 2 + 0.05]}><boxGeometry args={[lift.car.w, lift.car.h, 0.08]} /><meshStandardMaterial color="#9fc8d8" transparent opacity={0.25} roughness={0.1} metalness={0.2} /></mesh>
                  <mesh position={[0, lift.car.h / 2, lift.car.d / 2 - 0.05]}><boxGeometry args={[lift.car.w, lift.car.h, 0.08]} /><meshStandardMaterial color="#9fc8d8" transparent opacity={0.25} roughness={0.1} metalness={0.2} /></mesh>
                  <mesh position={[-lift.car.w / 2 + 0.05, lift.car.h / 2, 0]}><boxGeometry args={[0.08, lift.car.h, lift.car.d]} /><meshStandardMaterial color="#9fc8d8" transparent opacity={0.25} roughness={0.1} metalness={0.2} /></mesh>
                  <mesh position={[lift.car.w / 2 - 0.05, lift.car.h / 2, 0]}><boxGeometry args={[0.08, lift.car.h, lift.car.d]} /><meshStandardMaterial color="#9fc8d8" transparent opacity={0.25} roughness={0.1} metalness={0.2} /></mesh>
                </>
              ) : (
                <>
                  {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([px, pz]) => (
                    <mesh key={`${px}${pz}`} position={[px * (lift.car.w / 2 - 0.07), lift.car.h / 2, pz * (lift.car.d / 2 - 0.07)]}>
                      <boxGeometry args={[0.14, lift.car.h, 0.14]} />
                      <meshStandardMaterial color="#1a1a1a" roughness={0.7} metalness={0.3} />
                    </mesh>
                  ))}
                </>
              )}
              <mesh position={[0, lift.car.h + 0.07, 0]}>
                <boxGeometry args={[lift.car.w, 0.14, lift.car.d]} />
                <meshStandardMaterial color="#1a1a1a" roughness={0.7} metalness={0.3} />
              </mesh>
            </group>
            {/* gates: one glass panel per stop, on the door face */}
            {lift.stops.map((stop, i) => {
              const door = lift.doorFace === 'east'
                ? { pos: [lift.shaft.maxX, stop + 1.5, cz], size: [0.1, 3, lift.car.d] }
                : { pos: [cx, stop + 1.5, lift.shaft.minZ], size: [lift.car.w, 3, 0.1] };
              return (
                <mesh
                  key={`${lift.id}-gate-${stop}`}
                  ref={(g) => {
                    if (!doorRefs.current[lift.id]) doorRefs.current[lift.id] = [];
                    doorRefs.current[lift.id][i] = g;
                  }}
                  position={door.pos}
                >
                  <boxGeometry args={door.size} />
                  <meshStandardMaterial color="#9fc8d8" transparent opacity={0.3} roughness={0.1} metalness={0.2} />
                </mesh>
              );
            })}
          </group>
        );
      })}
      {layout.lifts.map((lift) => (
        <mesh key={`${lift.id}-bridge`} ref={(g) => { if (g) bridgeRefs.current[lift.id] = g; }} visible={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#3a4150" roughness={0.5} metalness={0.5} emissive="#d9a441" emissiveIntensity={0.15} />
        </mesh>
      ))}
      {/* Zone-gated point lights (§14): constant-count slots,
          intensity 0 while inactive (see lightSlots above). */}
      {lightSlots.map((l) => (
        <pointLight
          key={l.id}
          ref={(r) => { if (r) lightRefs.current[l.id] = r; }}
          position={[l.x, l.y, l.z]}
          color={l.color}
          intensity={0}
          distance={25}
          decay={1.6}
        />
      ))}
      {/* Exit portal: on the interior wall opposite the entry, signed
          with the street name, facing into the room. */}
      {exit && (
        <PortalFrame x={exit.localX} z={exit.localZ} ry={exit.ry} label={exit.streetName} color={color} umbrellaLogo={isUmbrellaBuilding(buildingId)} />
      )}
      {/* The Memory Vault's living furniture — cabinets, orbs, maker
          forming orb, terminal screen — only in Ana Stelline's lab. */}
      {buildingId === VAULT_BUILDING_ID && (
        <VaultRoom orbs={vaultOrbs} forming={vaultForming} slottedId={vaultSlottedId} />
      )}
    </group>
  );
}

// Interior error boundary (Umbrella entry crash, Dec 27 2026):
// if an interior scene ever throws while rendering, the walker is
// put back on the street spot they entered from and the interior
// unmounts — the page never crashes/reloads under them. The error
// is logged, not swallowed silently.
class InteriorErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    try { console.error('[blade-runner] interior failed, ejecting to street', error); } catch { /* log is a courtesy */ }
    const { buildingId, playerRef, interiorRef, onInteriorError } = this.props;
    try {
      if (interiorRef && interiorRef.current && interiorRef.current.buildingId === buildingId) {
        const spot = interiorRef.current.entrySpot;
        if (spot && playerRef) {
          playerRef.current.x = spot.x;
          playerRef.current.z = spot.z;
          playerRef.current.yaw = spot.exitYaw;
          playerRef.current.y = spot.y ?? 0;
          playerRef.current.vy = 0;
        }
        interiorRef.current.buildingId = null;
      }
    } catch { /* ejection is best-effort; unmount still happens */ }
    if (onInteriorError) onInteriorError(buildingId);
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

// The user as a light source (Merlin, Dec 6, 2026): a lantern glow
// that rides with the walker, so the ground at their feet is lit
// even away from the city lights. Blade Runner has no day/night
// cycle, so the light is always on.
function UserLight() {
  const camera = useThree((s) => s.camera);
  const lightRef = useRef();
  useFrame(() => {
    if (!lightRef.current) return;
    lightRef.current.position.copy(camera.position);
    lightRef.current.position.y -= 0.2;
  });
  return (
    <pointLight ref={lightRef} color={USER_LIGHT_COLOR} distance={USER_LIGHT_BR_DIST} decay={USER_LIGHT_DECAY} intensity={USER_LIGHT_BR_MAX} />
  );
}

// Windows as light sources (Merlin, Dec 6, 2026): the lit windows
// are bright planes that threw no light — a pool of 3 real point
// lights snaps to the nearest windows within 70 m of the camera
// (the previous round's 70 m rule) and fades with distance, so the
// facades and the street below catch the glow. Re-picked every 6th
// frame; out-of-range lights go invisible and drop out of the
// shader's light count. One pool per city — the walker sits in one
// city at a time, so the other two pools stay dark.
function WindowLights({ windows }) {
  const camera = useThree((s) => s.camera);
  const lightRefs = useRef([]);
  const frameRef = useRef(0);
  useFrame(() => {
    const frame = frameRef.current + 1;
    frameRef.current = frame;
    if (frame % 6 !== 0) return;
    // Window positions: the same facePoint math the instanced
    // windows render with (along from the random interior point),
    // 1.6 m off the face so the light sits clear of the wrap plane.
    const sources = windows.map((w) => {
      const along = w.face === 0 || w.face === 1 ? w.x - w.b.x : w.z - w.b.z;
      const p = facePoint(w.b, w.face, 1.6, along);
      return { x: p.x, y: w.y, z: p.z, warm: w.warm };
    });
    const picks = nearestSources(sources, camera.position, WINDOW_LIGHT_POOL, POOL_LIGHT_MAX_DIST_M);
    for (let i = 0; i < WINDOW_LIGHT_POOL; i++) {
      const l = lightRefs.current[i];
      if (!l) continue;
      const pick = picks[i];
      if (!pick) { l.visible = false; continue; }
      l.visible = true;
      l.position.set(pick.x, pick.y, pick.z);
      l.color.set(pick.warm ? WINDOW_LIGHT_WARM : WINDOW_LIGHT_COOL);
      l.intensity = poolLightIntensity(pick.distM, POOL_LIGHT_MAX_DIST_M, WINDOW_LIGHT_MAX);
    }
  });
  return (
    <>
      {Array.from({ length: WINDOW_LIGHT_POOL }, (_, i) => (
        <pointLight key={i} ref={(el) => { lightRefs.current[i] = el; }} color={WINDOW_LIGHT_WARM} distance={WINDOW_LIGHT_DIST} decay={2} intensity={0} />
      ))}
    </>
  );
}

// Hologram projections as light sources (Merlin, Dec 6, 2026): the
// 50 bright neon holograms threw no light — a pool of 3 real point
// lights snaps to the nearest holo planes within 70 m (the 50
// projections + the 6 HoloAd planes), 2 m in front of each plane,
// with enough reach (45 m) to catch the facade and the street
// below. Re-picked every 6th frame; out-of-range lights go
// invisible. The HoloAd lights sit at the plane's bottom edge, so
// they are closer to the street than the plane's centre is.
function ProjectionLights({ world }) {
  const camera = useThree((s) => s.camera);
  const lightRefs = useRef([]);
  const frameRef = useRef(0);
  const sources = useMemo(() => {
    const list = makeProjections(world.cities).map((sp) => {
      const city = world.cities.find((c) => c.key === sp.city);
      const n = planeNormalFromRy(sp.plane.ry);
      return {
        x: sp.plane.x + n.nx * 2,
        y: sp.y,
        z: sp.plane.z + n.nz * 2,
        color: city ? city.neon[0] : '#00e5ff',
      };
    });
    for (const city of world.cities) {
      const tallest = city.tallest;
      const secondTallest = city.secondTallest;
      if (tallest) {
        // Hero holo: rotation [0, PI, 0], so it faces -Z; 34x51.
        list.push({
          x: tallest.x,
          y: tallest.h * 0.55 - 25.5,
          z: tallest.z - tallest.d / 2 - 0.6 - 2,
          color: city.neon[0],
        });
      }
      if (secondTallest) {
        const p = facePoint(secondTallest, secondTallest.signFace, 0.6, 0);
        const n = planeNormalFromRy(p.ry);
        list.push({
          x: p.x + n.nx * 2,
          y: secondTallest.h * 0.5 - 16.5,
          z: p.z + n.nz * 2,
          color: city.neon[0],
        });
      }
    }
    return list;
  }, [world]);
  useFrame(() => {
    const frame = frameRef.current + 1;
    frameRef.current = frame;
    if (frame % 6 !== 0) return;
    const picks = nearestSources(sources, camera.position, HOLO_LIGHT_POOL, POOL_LIGHT_MAX_DIST_M);
    for (let i = 0; i < HOLO_LIGHT_POOL; i++) {
      const l = lightRefs.current[i];
      if (!l) continue;
      const pick = picks[i];
      if (!pick) { l.visible = false; continue; }
      l.visible = true;
      l.position.set(pick.x, pick.y, pick.z);
      l.color.set(pick.color);
      l.intensity = poolLightIntensity(pick.distM, POOL_LIGHT_MAX_DIST_M, HOLO_LIGHT_MAX);
    }
  });
  return (
    <>
      {Array.from({ length: HOLO_LIGHT_POOL }, (_, i) => (
        <pointLight key={i} ref={(el) => { lightRefs.current[i] = el; }} color="#00e5ff" distance={HOLO_LIGHT_DIST} decay={HOLO_LIGHT_DECAY} intensity={0} />
      ))}
    </>
  );
}

// --- the scene --------------------------------------------------------------

export function BladeRunnerScene({ playerRef, inputRef, modeRef, trainRef, spinnerRef, orbRef, onOrbLand, onRegion, onHud, reduced, rigFrameRef, cameraRef, interiorRef, interiorFadeRef, mountedInteriorsRef, projectionRef, cutoffRef, vaultOrbs, vaultForming, vaultSlottedId, zombiesRef, combatRef, horseRef, dropQueueRef, taxiRef, onBoardTaxi }) {
  const umbrella = useMemo(() => umbrellaSites(), []);
  // ZOMBIES: the seeded buildings overlapping each Umbrella site are
  // suppressed — visually (the city fabric never instances them) and
  // in collision (they leave allBuildings below). The Umbrella box
  // itself joins allBuildings, so it collides and its roof (90 m)
  // is standable/landable like any other roof.
  const world = useMemo(() => {
    const w = makeWorld(BLADE_RUNNER_SEED);
    const suppressed = new Set(umbrella.flatMap((s) => s.suppressedBuildingIds));
    return {
      ...w,
      cities: w.cities.map((c) => ({ ...c, buildings: c.buildings.filter((b) => !suppressed.has(b.id)) })),
    };
  }, [umbrella]);
  const allBuildings = useMemo(() => [
    ...world.cities.flatMap((c) => c.buildings),
    // rot = the portal-face direction: the box collides as the
    // rotated square it renders as, so the street door is reachable.
    ...umbrella.map((s) => ({ id: s.id, city: s.city, x: s.x, z: s.z, w: s.w, d: s.d, h: s.h, rot: Math.atan2(s.portal.dirX, s.portal.dirZ) })),
  ], [world, umbrella]);
  // ROOFS (Dec 7): the collision set adds the megastructure boxes
  // (Tyrell tiers, Wallace slab, Vegas torso) — the seeded list does
  // not include them, so without these the spinner and the walker pass
  // straight through a pyramid tier. allBuildings itself is untouched
  // (roofHeightAt reads the seeded list + the mega constants itself).
  const collisionBuildings = useMemo(() => [...allBuildings, ...megastructureCollisionBoxes()], [allBuildings]);
  const beacons = useMemo(() => buildingBeacons(), []);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const regionRef = useRef('');
  const trainLookRef = useRef(0);
  // AIR TAXI PASSENGER look-around: the drag swings the chase
  // camera around the taxi without steering her (the autopilot
  // flies). Holds where left, like every look in this world;
  // eases back to centre in the DRIVER seat.
  const taxiLookRef = useRef(0);
  // Look pitch (Merlin, Dec 6 ~20:52 — look UP too): the vertical
  // drag's accumulated pitch, shared by walk / train / fly, clamped
  // to the hub's ±84° (lookPitchStep) and held where left — the same
  // law as yaw. The orb rig keeps its own damped pitch (OrbCraft).
  const lookPitchRef = useRef(0);
  const hudRef = useRef({ mode: '', region: '', altitude: -1, speed: -1, trainCity: '', headingDeg: -1, x: null, z: null });
  const frameRef = useRef(0);
  const stationCity = world.cities[0];
  // Building interiors (Phase 1): the shared interior state lives in
  // page.jsx (interiorRef) so the probe hook can read it; the fade
  // overlay div lives there too (interiorFadeRef). Layouts are cached
  // (interiorLayout rebuilds 100+ meshes per call — never per frame).
  const layoutsRef = useRef({});
  const liftStateRef = useRef({});
  const streetGroupRef = useRef(null);
  const mountedRef = useRef({});
  const [mountedInteriors, setMountedInteriors] = useState({});
  // Entry pre-warm (Umbrella entry crash, Dec 27 2026): entering
  // hides the street group, dropping ~9 point lights at once;
  // three.js then recompiles every material's shader on the entry
  // frame, at peak memory — Merlin's phone tab died and reloaded
  // at the door. When an interior preloads (30 m out), compile
  // BOTH light configurations once (street up, street hidden) so
  // the entry frame hits the program cache. One interior id
  // pending per mount; cleared after the warm.
  const prewarmRef = useRef(null);
  // WASTELAND RENDER CUTOFF (Dec 7): which cities mount. Initialised
  // from the walker's spot (SPAWN on a fresh load, the saved spot on
  // resume) so the first paint already shows the right city only.
  const [activeCityKeys, setActiveCityKeys] = useState(() => renderSetAt(playerRef.current.x, playerRef.current.z));
  const exitClockRef = useRef(-1e9);
  const fadeLeftRef = useRef(0);
  const startInteriorFade = () => {
    fadeLeftRef.current = PORTAL_FADE_S;
    if (interiorFadeRef && interiorFadeRef.current) interiorFadeRef.current.style.opacity = '1';
  };
  // Mirror the mounted-interior set into the page-owned ref so the probe
  // hook (page.jsx) can read which interiors are loaded (PLAN §17 gate).
  useEffect(() => {
    if (mountedInteriorsRef) mountedInteriorsRef.current = Object.keys(mountedInteriors);
  }, [mountedInteriors]);

  useLayoutEffect(() => {
    scene.background = new THREE.Color('#0d1420');
    scene.fog = new THREE.FogExp2('#2f5f6b', FOG_DENSITY);
  }, [scene]);

  useFrame(({ clock }, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    // Entry pre-warm (see prewarmRef): the interior mounted on a
    // previous frame; compile street-up and street-hidden light
    // configurations now, during the approach, so crossing the
    // portal never pays a shader recompile. Synchronous toggles —
    // no frame is presented between them.
    if (prewarmRef.current && mountedRef.current[prewarmRef.current]) {
      prewarmRef.current = null;
      try {
        const street = streetGroupRef.current;
        const wasVisible = street ? street.visible : true;
        gl.compile(scene, camera);
        if (street) {
          street.visible = !wasVisible;
          gl.compile(scene, camera);
          street.visible = wasVisible;
        }
      } catch { /* pre-warm is best-effort; entry still works */ }
    }
    // Portal fade: the overlay jumps to black on entry/exit, then this
    // decays it back to clear over PORTAL_FADE_S (0.3 s).
    if (fadeLeftRef.current > 0) {
      fadeLeftRef.current -= clampedDt;
      const o = Math.max(0, fadeLeftRef.current / PORTAL_FADE_S);
      if (interiorFadeRef && interiorFadeRef.current) interiorFadeRef.current.style.opacity = String(o);
    }
    // A bad mode can never freeze the world again: anything that is
    // not a known mode string falls back to 'walk' (the Dec 6 bug put
    // the OBJECT { current: 'walk' } here, so no branch ran and the
    // walker and camera sat frozen while rain + trains animated).
    const mode = resolveRigMode(modeRef.current);
    const input = inputRef.current;
    // The view yaw the compass reads: the walker's yaw, except the
    // train (view = travel yaw + the look offset) and the spinner
    // (view = the spinner's yaw). In orb mode the main rig resolves
    // to 'walk' and playerRef.yaw is the orb's yaw (OrbRig writes it),
    // so the default is right there too.
    let viewYaw = playerRef.current.yaw;

    // Fog tint follows the nearest city — colour is the map, even in the air.
    // Inside, the fog thins to a dark haze (the interior is its own space).
    const near = nearestCity(camera.position.x, camera.position.z);
    const insideFog = interiorRef && interiorRef.current.buildingId;
    if (scene.fog) {
      scene.fog.color.set(insideFog ? '#0d1420' : near.city.fog);
      scene.fog.density = insideFog ? 0.0004 : FOG_DENSITY;
    }

    // Combat effect records tick per frame (0.3 s tracers must
    // never wait on a 10 Hz logic tick); the combat clock is
    // seconds, the shared renderer's convention.
    const combat = combatRef && combatRef.current;
    if (combat) {
      combat.time += clampedDt;
      tickCombatEffects(combat, clampedDt);
    }

    if (mode === 'walk') {
      // COMBAT stance (Enyo aim.js): sprint from the stick pushed
      // past 0.92 forward (or Shift), firing cancels it inside the
      // machine; ADS slows the look + the feet and zooms the FOV.
      const combatOn = !!(combat && combat.on && !(interiorRef && interiorRef.current.buildingId));
      let aimLookScale = 1;
      let aimMoveScale = 1;
      if (combat) {
        if (combatOn) {
          setSprintHeld(combat.aim, sprintWanted({
            fwd: input.fwd || 0, strafe: input.strafe || 0, run: !!input.run,
          }));
          updateAim(combat.aim, clampedDt);
          aimLookScale = lookScale(combat.aim);
          aimMoveScale = moveSpeedScale(combat.aim);
        }
        input.sprinting = combatOn && combat.aim.sprinting;
        const targetFov = combatOn
          ? fovFor({ adsFov: COMBAT_NUMBERS.adsFov }, combat.aim.blend, COMBAT_NUMBERS.hipFov)
          : COMBAT_NUMBERS.hipFov;
        if (Math.abs(camera.fov - targetFov) > 0.01) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
      }
      // Look: consume the accumulated drag delta. Yaw turns the
      // walker; pitch is the held look-up/down (lookPitchStep,
      // hub ±84°, stays where left). FINGER-FOLLOWS (Merlin,
      // Dec 7 — the controls were inverted): drag right looks
      // right, so yaw SUBTRACTS — the three.js rig's yaw+ is
      // look-left (Nov 16 universal law, pinned in
      // tests/drag-look-direction.test.mjs).
      playerRef.current.yaw -= (input.lookDx || 0) * 0.0035 * aimLookScale;
      lookPitchRef.current = lookPitchStep(lookPitchRef.current, (input.lookDy || 0) * aimLookScale);
      input.lookDx = 0;
      input.lookDy = 0;
      // ZOMBIES horns: the speed horn multiplies walk/run speed and
      // an empty stamina bar stops the sprint, while a session runs.
      const zState = zombiesRef && zombiesRef.current;
      const zActive = !!(zState && zState.session && zState.session.phase !== 'ended');
      const canRun = !zActive || (zState.stamina ?? 1) > 0;
      const horseMounted = horseRef && horseRef.current.status === 'mounted'
        && !(interiorRef && interiorRef.current.buildingId);
      const speed = horseMounted
        ? horseSpeed(horseRef.current, WALK_SPEED) * aimMoveScale
        : (((input.run || input.sprinting) && canRun) ? RUN_SPEED : WALK_SPEED)
          * (zActive ? (zState.speedMultiplier || 1) : 1)
          * aimMoveScale;
      const fx = -Math.sin(playerRef.current.yaw);
      const fz = -Math.cos(playerRef.current.yaw);
      const rx = Math.cos(playerRef.current.yaw);
      const rz = -Math.sin(playerRef.current.yaw);
      const dx = (fx * input.fwd + rx * input.strafe) * speed * clampedDt;
      const dz = (fz * input.fwd + rz * input.strafe) * speed * clampedDt;
      const insideId = interiorRef && interiorRef.current.buildingId;
      if (insideId) {
        // INSIDE: the walker moves in the building local frame; the yaw
        // is local too (the camera rotation adds the shell rot back).
        let layout = layoutsRef.current[insideId];
        if (!layout) {
          try { layout = interiorLayout(insideId); } catch { layout = null; }
          if (layout) layoutsRef.current[insideId] = layout;
        }
        // Crash guard (Dec 28): a layout/shell that fails to resolve
        // ejects the walker to the street entry spot instead of
        // throwing inside useFrame and taking the whole canvas down.
        if (!layout || !layout.shell) {
          const spot = interiorRef.current.entrySpot;
          interiorRef.current.buildingId = null;
          if (spot) {
            playerRef.current.x = spot.x; playerRef.current.z = spot.z;
            playerRef.current.y = spot.y ?? 0; playerRef.current.vy = 0;
            playerRef.current.yaw = spot.exitYaw ?? playerRef.current.yaw;
          }
          camera.position.set(playerRef.current.x, (playerRef.current.y ?? 0) + EYE_HEIGHT, playerRef.current.z);
          camera.rotation.set(lookPitchRef.current, playerRef.current.yaw, 0, 'YXZ');
          viewYaw = playerRef.current.yaw;
        } else {
        const shell = layout.shell;
        const prevLocal = { x: playerRef.current.x, z: playerRef.current.z };
        const dynamic = updateInteriorLifts(insideId, layout, playerRef.current, clampedDt, liftStateRef, interiorRef);
        const stepped = stepInterior(
          { x: prevLocal.x, z: prevLocal.z, y: playerRef.current.y ?? 0, vy: playerRef.current.vy ?? 0 },
          dx, dz, layout, dynamic,
        );
        playerRef.current.x = stepped.x;
        playerRef.current.z = stepped.z;
        playerRef.current.y = stepped.y;
        playerRef.current.vy = stepped.vy;
        if (dynamic.contain) containRiderInCar(dynamic.contain.lift, playerRef.current, dynamic.contain.carY);
        // Exit: the raw step across the exit wall plane, tested before
        // the collision resolution (the liner stops the walker at the
        // plane — the raw step is what crosses it).
        const exit = exitPortalFor(insideId);
        const rawNext = { x: prevLocal.x + dx, z: prevLocal.z + dz };
        const shellHalf = shell.kind === 'tiers' ? shell.tiers[0].w / 2 : shell.w / 2;
        if (exitPortalCrossing(prevLocal, rawNext, exit, shellHalf) === 'exit' && interiorRef.current.entrySpot) {
          const spot = interiorRef.current.entrySpot;
          playerRef.current.x = spot.x;
          playerRef.current.z = spot.z;
          playerRef.current.yaw = spot.exitYaw;
          playerRef.current.y = spot.y ?? 0;
          playerRef.current.vy = 0;
          interiorRef.current.buildingId = null;
          exitClockRef.current = clock.elapsedTime;
          startInteriorFade();
          camera.position.set(playerRef.current.x, (spot.y ?? 0) + EYE_HEIGHT, playerRef.current.z);
          camera.rotation.set(lookPitchRef.current, playerRef.current.yaw, 0, 'YXZ');
          viewYaw = playerRef.current.yaw;
        } else {
          const w = localToWorld(playerRef.current.x, playerRef.current.z, shell);
          camera.position.set(w.x, (playerRef.current.y ?? 0) + EYE_HEIGHT, w.z);
          camera.rotation.set(lookPitchRef.current, playerRef.current.yaw + shell.rot, 0, 'YXZ');
          viewYaw = playerRef.current.yaw + shell.rot;
        }
        }
      } else {
        // STREET: the raw step is tested against the portal planes
        // BEFORE the building collision (the collision stops the walker
        // at the face — the raw step is what crosses the portal).
        const prev = { x: playerRef.current.x, z: playerRef.current.z };
        const nx = prev.x + dx;
        const nz = prev.z + dz;
        let entered = null;
        for (const id of Object.keys(INTERIOR_REGISTRY)) {
          const portal = portalFor(id);
          if (portalCrossing(prev, { x: nx, z: nz }, portal) === 'enter') {
            entered = { id, portal };
            break;
          }
          // ROOF PORTAL (Dec 7): the same plane test on the roof frame,
          // gated by the walker's height — only a walker standing on
          // the roof can trip it (see roofPortalCrossing).
          const roofPortal = roofPortalFor(id);
          if (roofPortalCrossing(prev, { x: nx, z: nz }, playerRef.current.y ?? 0, roofPortal) === 'enter') {
            entered = { id, portal: roofPortal };
            break;
          }
        }
        // Entry guard: a building whose layout/shell does not
        // resolve is never entered (the walker stays on the
        // street) instead of crashing the canvas.
        if (entered && !layoutsRef.current[entered.id]) {
          let layout = null;
          try { layout = interiorLayout(entered.id); } catch { layout = null; }
          if (layout && measureInteriorShell(entered.id)) layoutsRef.current[entered.id] = layout;
          else entered = null;
        }
        if (entered) {
          // PLAN §17, one at a time: entering this building unloads any
          // other mounted interior first, then this one loads.
          for (const other of Object.keys(mountedRef.current)) {
            if (other !== entered.id) mountedRef.current[other] = false;
          }
          if (!mountedRef.current[entered.id]) prewarmRef.current = entered.id;
          mountedRef.current[entered.id] = true;
          setMountedInteriors({ [entered.id]: true });
          const shell = measureInteriorShell(entered.id);
          // The raw step lands just OUTSIDE the wall — outside the
          // interior floor, where there is no ground and the walker
          // falls (probe: Bradbury entry read local z -12.56,
          // y -3.55, falling). Pull the landing just inside the wall.
          const local = entryLocalPoint(entered.id, worldToLocal(nx, nz, shell));
          interiorRef.current = {
            buildingId: entered.id,
            entrySpot: { x: prev.x, z: prev.z, exitYaw: entered.portal.exitYaw, y: playerRef.current.y ?? 0 },
            entryYaw: playerRef.current.yaw,
          };
          playerRef.current.x = local.x;
          playerRef.current.z = local.z;
          playerRef.current.y = 0;
          playerRef.current.vy = 0;
          // Face into the building, in local terms (the camera adds the
          // shell rot back, so the look direction is the entry yaw).
          playerRef.current.yaw = entered.portal.entryYaw - shell.rot;
          startInteriorFade();
          const w = localToWorld(playerRef.current.x, playerRef.current.z, shell);
          camera.position.set(w.x, EYE_HEIGHT, w.z);
          camera.rotation.set(lookPitchRef.current, entered.portal.entryYaw, 0, 'YXZ');
          viewYaw = entered.portal.entryYaw;
        } else {
          // 3D-aware push-out against the feet height: on a roof the
          // walker stands OVER their own building (no push), at the
          // street the push is the same as the old 2D collideBuildings.
          const next = collideBuildings3D(nx, playerRef.current.y ?? 0, nz, collisionBuildings);
          playerRef.current.x = next.x;
          playerRef.current.z = next.z;
          // ROOFS (Dec 7): the ground under the walker's feet is the
          // street (0) or a roof top. Walking off a roof edge falls —
          // no barrier at the edge, per the no-barriers law — and the
          // fall lands on the street or a lower roof.
          const ground = roofHeightAt(next.x, next.z, allBuildings, playerRef.current.y ?? 0);
          let wy = playerRef.current.y ?? 0;
          let vy = playerRef.current.vy ?? 0;
          // COMBAT JUMP (Enyo JUMP_V): grounded impulse only — the
          // gravity below carries the arc, roofs included.
          if (input.jumpQueued) {
            input.jumpQueued = false;
            if (wy <= ground + 0.01 && vy === 0) vy = COMBAT_NUMBERS.jumpVelocityMps;
          }
          if (wy > ground || vy > 0) {
            vy -= 22 * clampedDt;
            wy += vy * clampedDt;
            if (wy <= ground) { wy = ground; vy = 0; }
          } else {
            wy = ground;
            vy = 0;
          }
          playerRef.current.y = wy;
          playerRef.current.vy = vy;
          camera.position.set(playerRef.current.x,
            wy + (horseMounted ? HORSE_SEAT_EYE_M : EYE_HEIGHT), playerRef.current.z);
          camera.rotation.set(lookPitchRef.current, playerRef.current.yaw, 0, 'YXZ');
        }
      }
      // Preload the NEAREST portal's interior within 30 m — one at a time
      // (PLAN §17). Mounting a new interior unloads any other mounted one
      // first (its grace is forfeited once another building is approached).
      // A mounted interior unmounts when the walker is far AND 30 s have
      // passed since exit (a preload-only mount unmounts once far — the
      // exit clock starts at -1e9, so the grace only bites after a real exit).
      if (!interiorRef.current.buildingId) {
        const now = clock.elapsedTime;
        let nearest = null;
        let nearestD = Infinity;
        for (const id of Object.keys(INTERIOR_REGISTRY)) {
          for (const portal of [portalFor(id), roofPortalFor(id)]) {
            if (!portal) continue;
            const d = Math.hypot(playerRef.current.x - portal.x, playerRef.current.z - portal.z);
            if (d < PORTAL_PRELOAD_M && d < nearestD) { nearest = id; nearestD = d; }
          }
        }
        if (nearest && !mountedRef.current[nearest]) {
          for (const other of Object.keys(mountedRef.current)) mountedRef.current[other] = false;
          mountedRef.current[nearest] = true;
          prewarmRef.current = nearest;
          setMountedInteriors({ [nearest]: true });
        } else if (!nearest) {
          for (const id of Object.keys(INTERIOR_REGISTRY)) {
            const d = Math.min(...[portalFor(id), roofPortalFor(id)]
              .filter(Boolean)
              .map((portal) => Math.hypot(playerRef.current.x - portal.x, playerRef.current.z - portal.z)));
            if (mountedRef.current[id] && d > PORTAL_PRELOAD_M && now - exitClockRef.current > PORTAL_UNMOUNT_S) {
              mountedRef.current[id] = false;
              setMountedInteriors((m) => {
                const next = { ...m };
                delete next[id];
                return next;
              });
            }
          }
        }
      }
      // The street hides while inside (its group, lights included).
      if (streetGroupRef.current) streetGroupRef.current.visible = !interiorRef.current.buildingId;
    } else if (mode === 'train') {
      const city = cityByKey(trainRef.current.cityKey) || stationCity;
      // Stay glued to the visual loop train: Trains writes the live
      // loop position into trainRef each frame.
      const liveT = (trainRef.current.loopT && trainRef.current.loopT[city.key] !== undefined)
        ? trainRef.current.loopT[city.key]
        : trainRef.current.t;
      trainRef.current.t = liveT;
      const p = trainPointAt(city, liveT);
      // Travel direction is (-sin a, cos a); the yaw whose forward
      // equals that is PI - a.
      const lookYaw = Math.PI - p.angle;
      // Finger-follows (Dec 7): the look offset SUBTRACTS the drag,
      // like the walk yaw above — drag right looks right.
      trainLookRef.current -= (input.lookDx || 0) * 0.0035;
      lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);
      input.lookDx = 0;
      input.lookDy = 0;
      trainLookRef.current = Math.max(-1.2, Math.min(1.2, trainLookRef.current));
      viewYaw = lookYaw + trainLookRef.current;
      camera.position.set(p.x, p.y + 2.6, p.z);
      camera.rotation.set(lookPitchRef.current, lookYaw + trainLookRef.current, 0, 'YXZ');
      playerRef.current.x = p.x;
      playerRef.current.z = p.z;
    } else if (mode === 'fly') {
      // AIR TAXI PASSENGER (Merlin, Dec 28 2026): when a passenger
      // ride is live the autopilot flies the SAME spinnerStep and
      // the drag only looks around; the stick and RISE/SINK stand
      // down. DRIVER (no ride) is the original flight, untouched.
      const ride = taxiRef && taxiRef.current ? taxiRef.current.ride : null;
      lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);
      let next;
      if (ride) {
        taxiLookRef.current -= (input.lookDx || 0) * 0.0035;
        taxiLookRef.current = Math.max(-2.6, Math.min(2.6, taxiLookRef.current));
        const stepped = taxiRideStep(
          spinnerRef.current, ride, clampedDt,
          collisionBuildings, (x, z, y) => roofHeightAt(x, z, allBuildings, y),
        );
        next = stepped.spinner;
        if (taxiRef.current) taxiRef.current.ride = stepped.ride;
      } else {
        taxiLookRef.current *= Math.max(0, 1 - clampedDt * 3);
        // Finger-follows (Dec 7): a right drag turns the spinner right,
        // so the yaw rate is NEGATIVE — spinnerStep adds yawRate to the
        // yaw, and the three.js rig's yaw+ is look-left.
        const yawRate = -(input.lookDx || 0) * 0.0022;
        next = spinnerStep(spinnerRef.current, {
          fwd: input.fwd || 0,
          strafe: input.strafe || 0,
          up: !!input.up,
          down: !!input.down,
          yawRate: yawRate / Math.max(clampedDt, 1e-3),
          liftOff: spinnerRef.current.mode === 'grounded',
          land: !!input.land,
        }, clampedDt, collisionBuildings, (x, z, y) => roofHeightAt(x, z, allBuildings, y));
      }
      input.lookDx = 0;
      input.lookDy = 0;
      spinnerRef.current = next;
      viewYaw = next.yaw + (ride ? taxiLookRef.current : 0);
      input.land = false;
      // Landed: hand the walker back out — on the street, or on the
      // roof the spinner just landed on (the walker's feet stay at
      // the spinner's height).
      if (next.mode === 'grounded') {
        modeRef.current = 'walk';
        playerRef.current.x = next.x;
        playerRef.current.z = next.z;
        playerRef.current.y = next.y;
        playerRef.current.vy = 0;
      }
      // Chase camera: behind and above the spinner, looking at it.
      // The camera point collides too — the spinner stopping at a face
      // is not enough, the 9 m chase offset behind it could still sit
      // inside the next building. Same 3D-aware push-out, as a point
      // (bodyR 0.5) at the camera's own height, so the camera never
      // goes inside a wall.
      const camY = next.y + 3.2;
      // Passenger look-around swings the chase point around her;
      // driver look offset has eased to ~0, so this is the old cam.
      const camYaw = next.yaw + taxiLookRef.current;
      const cam = collideBuildings3D(
        next.x + Math.sin(camYaw) * 9, camY, next.z + Math.cos(camYaw) * 9,
        collisionBuildings, 0.5,
      );
      camera.position.set(cam.x, camY, cam.z);
      // Look pitch: the chase camera keeps looking at the spinner,
      // tilted up/down by the held pitch — the same ±84° as walk.
      // The offset is tan(pitch) over the 9 m chase distance, so the
      // view pitch IS the held pitch.
      camera.lookAt(next.x, next.y + 0.8 + flyPitchLookOffset(lookPitchRef.current, 9), next.z);
      playerRef.current.x = next.x;
      playerRef.current.z = next.z;
      playerRef.current.yaw = next.yaw;
      // VEHICLE RAM: report the spinner for collision damage.
      if (combat && combat.onVehicleRam) {
        combat.onVehicleRam({ x: next.x, y: next.y, z: next.z, speed: next.speed });
      }
    } else if (mode === 'orb') {
      if (combat && combat.onVehicleRam && orbRef && orbRef.current) {
        const o = orbRef.current;
        combat.onVehicleRam({ x: o.x, y: o.y, z: o.z, speed: o.speed });
      }
      // The OrbRig owns the camera in orb mode (first person inside
      // the bubble); this frame only feeds the HUD below.
    }

    // WASTELAND RENDER CUTOFF (Dec 7): the active set follows the
    // CAMERA (what is visible), recomputed every frame from its x/z —
    // cheap pure math, state only when the set changes (the
    // mountedInteriors pattern). Inside an interior the camera sits at
    // the building's world spot, so its city stays active; the street
    // is hidden there anyway. The probe hook reads the set plus the
    // renderer's live draw-call / geometry / texture counts.
    {
      const cutoff = activeCitiesAt(camera.position.x, camera.position.z);
      if (cutoff.render.join(',') !== activeCityKeys.join(',')) {
        setActiveCityKeys(cutoff.render);
      }
      if (cutoffRef) {
        cutoffRef.current = {
          active: [...cutoff.render],
          grace: [...cutoff.grace],
          off: [...cutoff.off],
          nearest: cutoff.nearest,
          x: camera.position.x,
          z: camera.position.z,
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
        };
      }
    }

    // Probe hook: the live camera position, so the probe can assert
    // the camera never sits inside a building volume.
    if (cameraRef) {
      cameraRef.current.x = camera.position.x;
      cameraRef.current.y = camera.position.y;
      cameraRef.current.z = camera.position.z;
      // Probe hook: the live camera rotation, so the probe can assert
      // the look pitch (rotation.x) and yaw (rotation.y) change and hold.
      cameraRef.current.rx = camera.rotation.x;
      cameraRef.current.ry = camera.rotation.y;
    }

    // Region + HUD, throttled to every 15th frame.
    frameRef.current += 1;
    if (rigFrameRef) rigFrameRef.current = frameRef.current;
    if (frameRef.current % 15 === 0) {
      // Inside, the walker holds LOCAL coords — the region and the HUD
      // position stay at the street spot entered from.
      const insideHud = interiorRef && interiorRef.current.buildingId;
      const hudX = insideHud && interiorRef.current.entrySpot ? interiorRef.current.entrySpot.x : playerRef.current.x;
      const hudZ = insideHud && interiorRef.current.entrySpot ? interiorRef.current.entrySpot.z : playerRef.current.z;
      const region = insideHud ? { name: regionRef.current || 'Teal City' } : regionAt(hudX, hudZ);
      if (region.name !== regionRef.current) {
        regionRef.current = region.name;
        if (onRegion) onRegion(region.name);
      }
      const snap = {
        mode,
        region: region.name,
        insideVault: interiorRef.current.buildingId === VAULT_BUILDING_ID,
        altitude: mode === 'fly' ? Math.round(spinnerRef.current.y)
          : mode === 'orb' ? Math.round(orbRef.current.y) : 0,
        speed: mode === 'fly' ? Math.round(spinnerRef.current.speed * 3.6)
          : mode === 'orb' ? Math.round(orbRef.current.speed * 3.6) : 0,
        trainCity: mode === 'train' ? (cityByKey(trainRef.current.cityKey) || stationCity).name : '',
        // Compass pose: heading + position, throttled with the HUD.
        headingDeg: yawToHeadingDeg(viewYaw),
        x: hudX,
        z: hudZ,
      };
      const prev = hudRef.current;
      if (snap.mode !== prev.mode || snap.region !== prev.region || snap.altitude !== prev.altitude
        || snap.speed !== prev.speed || snap.trainCity !== prev.trainCity
        || snap.headingDeg !== prev.headingDeg || snap.x !== prev.x || snap.z !== prev.z
        || snap.insideVault !== prev.insideVault) {
        hudRef.current = snap;
        if (onHud) onHud({ ...snap });
      }
    }
  });

  return (
    <>
    <group ref={streetGroupRef}>
      <ambientLight color="#3a4a6b" intensity={1.0} />
      <directionalLight color="#8fb0d8" intensity={0.5} position={[120, 260, -80]} />
      {/* Render cutoff: a city's light mounts only with the city. */}
      {world.cities.map((city) => (
        activeCityKeys.includes(city.key) && (
        <pointLight
          key={city.key}
          position={[city.cx, 26, city.cz]}
          color={city.neon[0]}
          intensity={900}
          distance={320}
          decay={1.6}
        />
        )
      ))}
      <Ground world={world} />
      {/* Render cutoff: a city's fabric mounts only while the city
          renders; while it is off, its cheap silhouette holds the
          skyline. The ground, rain, train, spinner, orb and station
          pads below are never cut. */}
      {world.cities.map((city, ci) => (
        <group key={city.key}>
          {activeCityKeys.includes(city.key) ? (
            <>
              <CityFabric city={city} index={ci} />
              <Megastructure city={city} />
              <HoloAd city={city} reduced={reduced} />
              <SearchlightBeams city={city} reduced={reduced} />
              <Steam city={city} reduced={reduced} />
              <Crowd city={city} />
              <Blimp city={city} reduced={reduced} />
            </>
          ) : (
            <CitySilhouette city={city} />
          )}
        </group>
      ))}
      {world.cities.filter((c) => c.market && activeCityKeys.includes(c.key)).map((city) => (
        <MarketStalls key={city.key} city={city} />
      ))}
      <Ruins ruins={world.ruins} activeCityKeys={activeCityKeys} />
      <WastelandGround ruins={world.ruins} activeCityKeys={activeCityKeys} />
      <Projectors world={world} projectionRef={projectionRef} activeCityKeys={activeCityKeys} />
      {/* the user + the holograms as light sources (Merlin, Dec 6, 2026). */}
      <UserLight />
      <ProjectionLights world={world} />
      <Trains world={world} trainRef={trainRef} />
      <SpinnerCraft spinnerRef={spinnerRef} onBoardTaxi={onBoardTaxi} />
      <OrbModel orbRef={orbRef} />
      <OrbRig inputRef={inputRef} modeRef={modeRef} orbRef={orbRef} playerRef={playerRef} onOrbLand={onOrbLand} buildings={collisionBuildings} />
      <Rain playerRef={playerRef} />
      <StationPads reduced={reduced} />
      {/* ZOMBIES: Umbrella buildings + horde + horn drops. Inside the
          street group, so it hides while the walker is in an interior. */}
      <ZombiesScene zombiesRef={zombiesRef} activeCityKeys={activeCityKeys} reduced={reduced} />
      {/* Universal horse (street only) + zombie element drops. */}
      {horseRef && (
        <HorseFigureR3F horseRef={horseRef} getPlayer={() => {
          if (modeRef.current !== 'walk' || (interiorRef && interiorRef.current.buildingId)) return null;
          const p = playerRef.current; const inp = inputRef.current;
          const mag = Math.min(1, Math.hypot(inp.fwd || 0, inp.strafe || 0));
          return { x: p.x, y: p.y || 0, z: p.z, yaw: p.yaw,
            speed: mag * horseSpeed(horseRef.current, WALK_SPEED) };
        }} />
      )}
      {dropQueueRef && (
        <ElementDropsR3F planet="blade-runner" queueRef={dropQueueRef}
          getPlayerPos={() => playerRef.current} />
      )}
      {/* Combat effects: projectile/slash/hit burst + saber in hand. */}
      {combatRef && <CombatEffects gameRef={combatRef} />}
      {/* Interior portal frames — on the street, on each
          building's sign face. They hide with the street while inside. */}
      {/* Render cutoff: a portal frame mounts only with its city — it
          sits on that city's building, so it never floats where the
          city was cut. (A portal only matters within 30 m of its
          building, where its city is always active.) */}
      {Object.keys(INTERIOR_REGISTRY).map((id) => (
        activeCityKeys.includes(INTERIOR_REGISTRY[id].city) && (
          <InteriorPortalFrame key={`portal-${id}`} buildingId={id} />
        )
      ))}
      {/* ROOF PORTALS (Dec 7): the same frame on each walkable
          building's roof — additive, the ground portals stay. */}
      {Object.keys(INTERIOR_REGISTRY).map((id) => (
        activeCityKeys.includes(INTERIOR_REGISTRY[id].city) && (
          <InteriorPortalFrame key={`roof-portal-${id}`} buildingId={id} roof />
        )
      ))}
      {/* BEACONS (Dec 7): one tall beam above each walkable building,
          in its city colour — the finder from the air. Visual only. */}
      {Object.keys(INTERIOR_REGISTRY).map((id) => (
        activeCityKeys.includes(INTERIOR_REGISTRY[id].city) && (
          <BuildingBeacon key={`beacon-${id}`} beacon={beacons.find((b) => b.buildingId === id)} reduced={reduced} />
        )
      ))}
    </group>
    {/* Interior scenes mount when preloaded (PLAN §17: one at a time). */}
    {Object.keys(mountedInteriors).map((id) => (
      <InteriorErrorBoundary
        key={`interior-${id}`}
        buildingId={id}
        playerRef={playerRef}
        interiorRef={interiorRef}
        onInteriorError={(failedId) => {
          mountedRef.current[failedId] = false;
          setMountedInteriors((m) => {
            const next = { ...m };
            delete next[failedId];
            return next;
          });
        }}
      >
        <InteriorScene buildingId={id} playerRef={playerRef} interiorRef={interiorRef} liftStateRef={liftStateRef} vaultOrbs={vaultOrbs} vaultForming={vaultForming} vaultSlottedId={vaultSlottedId} />
      </InteriorErrorBoundary>
    ))}
    </>
  );
}
