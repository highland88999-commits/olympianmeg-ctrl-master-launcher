// app/argo/page.jsx — ARGON (Merlin, Dec 24 2026): a fresh
// combined 3D world at the Argo link, pulling the Argo logic in
// and stretching it. Every city Olympus has built stands on one
// wide landmass, blended by the lands between them, creatures
// roaming those lands. Trips are significantly longer so
// space-pirate fights have room to happen — long crossings meet
// raid wave after raid wave.
//
// Transport ships are BIG ones carrying cargo city to city. The
// smaller gunships carry a vehicle gun with unlimited ship
// ammunition and free-sail the open-world PvP lobby: anyone can
// mess around in here, shoot other ships, and mess with other
// players' routes — a hit slows a ship and knocks it off line.
//
// Fall and you die, respawn back where you were, lose 10 souls.
// No souls? You owe Olympus. Negative balances, funny and
// friendly, costing nothing real.
//
// Dec 27 2026 enhancement (Merlin): users move around like any
// other world — on foot on land and on deck, free-roam in ship
// or on land and mess around. Every space pirate carries their
// own health bar and can be killed for souls (same ledger).
// Grapple onto another ship (200 m universal reach), fight her
// crew, steal her. Sword play runs three original styles
// (lib/argon/sword-styles.js: Rapier Duelist / Saber Flow /
// Cutlass Boarding, researched from Zorro, lightsaber-duel and
// Pirates of the Caribbean references, no choreography copied);
// the picked roster character brings their style + skills.
// Universal controls (ControlsCore): joystick, ATTACK, JUMP,
// GRAPPLE, CHARACTER, INFO, REALM panel for ship orders.
//
// Dec 28 2026 footage fixes (Merlin): buildings/landmarks/trees
// SOLID (lib/argon/boarding.js colliders, slide-along-wall);
// ships boardable ON FOOT via gangplank + true deck rectangle
// (the old circle deck check demanded deck height already, so
// walking aboard was impossible) and hulls solid from outside;
// water graphics MOVE (sea + overlay + wake flow offsets);
// boarding opens a DESTINATION MENU first — pick a city and sail
// the cargo course, FREE ROAM her yourself (pirates raid free
// roam too), or walk her deck; fight pirates, HIJACK a pirate
// speeder or SUMMON your own and ride land/sea; STATS overlap
// fixed (HUD + menu park below --olympus-stats-bottom); black
// figure fixed (character preview cards are black-background
// renders — now black-keyed to transparency and hidden until
// processed, wrap textures get an accent placeholder instead of
// three.js black while loading/failed, avatar bodies brightened);
// crash hardening (shared wrap material/texture cache instead of
// hundreds of GPU uploads, ship point-lights removed, pixel
// ratio capped, geometry disposed on rebuild, pirates/speeder/
// grapple cleaned on fall, raid crew spawns on their deck not
// at world origin, ships sail at water height not 120 m up).
// Camera: universal user-look (lib/world/camera-law.js) —
// persistent yaw/pitch, swipe look with pointer ownership
// (joystick finger never rotates the camera), camera-relative
// true directions, Skyscraper template framing scaled to Argon.
//
// Dec 28 2026 second round (Merlin): CAMERA FIX — speeder/helm
// steering was heading-relative while the look is user-owned, so
// stick-up drove across/toward the screen after a swipe and you
// fought the camera; drive is camera-true now (stick up = where
// the camera looks, craft heading eases to travel, camera never
// chases), camera distance/lift ease instead of snapping between
// modes, canvas owns its touch (no scroll/zoom gesture fight),
// ATTACK faces the camera. SPEEDER SECONDARY FIRE: LASERS orb in
// the chain/GAZE secondary slot (HUD_RIGHT.secondary), shown only
// while riding, twin bolts aimed where the camera looks, hold to
// keep firing. SHIP HEALTH, NO VISIBLE BARS: every ship (own,
// hauler, pirate raid ship, peer) carries internal hull and sinks
// at zero; no bar sprite and no hull number anywhere — damage
// reads as words + the ship listing as she takes water.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ARGON_CITIES, ARGO_CAUSEWAYS, ARGO_CREATURES, FIGHT_LAW,
  SHIP_CLASSES, SHIP_GUN, NPC_TRAFFIC, NPC_HULL,
  ARGON_LOBBY_CHANNEL, ROUTE_HIT_LAW,
  argonCityByKey, routeDistanceM, voyageSeconds,
  raidWavesForVoyage, cargoSoulPay, applyArgonCargoPay,
  pirateCrewForVoyage, applyFallToSouls, soulDebtLine,
} from '@/lib/argon/world';
import { CHARACTERS } from '@/lib/characters/roster';
import { supabase } from '@/lib/supabase';
import ControlsCore from '@/components/world/ControlsCore';
import { swordOperatorPose } from '@/lib/combat/sword-operator';
import {
  SWORD_STYLES, SWORD_STYLE_KEYS, styleForCharacter, nextSwordMove,
  resolveSwordHit, spawnPirateCrew, damagePirate, crewCleared,
  applyKillSouls, nearestGrappleShip, canStealShip, PIRATE_HIT_DAMAGE,
} from '@/lib/argon/sword-styles';
import {
  rectCollider, circleCollider, ringCollider, pushOutOfColliders,
  shipGroundAt, shipWorld, pushOutOfHull, WATER_FLOW, waterOffset,
  boardingMenuVerdict, FREE_ROAM_RAID, SPEEDER, speederOrbVerdict,
  cameraTrueDrive, turnCraftToward, dampValue,
  SPEEDER_LASER, laserVolley, laserOrbRect,
  RAID_SHIP_HULL, SHIP_SINK, applyShipDamage, shipListAngle,
} from '@/lib/argon/boarding';
import {
  createCameraState, dragCamera, dampCamera, cameraRelativeMove,
  turnHeadingToward,
} from '@/lib/world/camera-law';
import { createPointerOwner } from '@/lib/world/pointer-ownership';

const SOULS_KEY = 'argo-souls-v1';
const SEA_WRAP = '/textures/ocean/ocean.jpg';
const SKY_WRAP = '/textures/battleship/battleship-ocean-skybox.jpg';
const HULL_WRAP = '/textures/worlds-water-nature/abyssal-voyage-panel.jpg';

function characterName(id) {
  const c = CHARACTERS.find((x) => x.id === id);
  return c ? c.name : id;
}

function loadSouls() {
  try {
    const raw = window.localStorage.getItem(SOULS_KEY);
    const n = raw ? JSON.parse(raw).balance : 0;
    return Number.isFinite(n) ? Math.floor(n) : 0;
  } catch { return 0; }
}

function saveSouls(balance) {
  try { window.localStorage.setItem(SOULS_KEY, JSON.stringify({ balance })); } catch {}
}

function pilotId() {
  try {
    let id = window.localStorage.getItem('argon-pilot');
    if (!id) {
      id = `pilot-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem('argon-pilot', id);
    }
    return id;
  } catch { return `pilot-${Math.random().toString(36).slice(2, 10)}`; }
}

// Mirrored wrap material — the house wrap law. Dec 28 crash /
// black-figure fix: materials are CACHED by url+tint+repeat (the
// old code minted a fresh GPU texture upload for every building
// part, ship part and avatar — hundreds of uploads on a phone),
// and every material starts on an accent placeholder texture
// instead of three.js default BLACK while the real wrap loads
// (or if it ever 404s), then swaps the real wrap in.
const wrapMatCache = new Map();
function placeholderTexture(tint) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 64, 64);
  grad.addColorStop(0, tint || '#334155');
  grad.addColorStop(1, '#0f172a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function wrapMat(loader, url, tint, rx = 2, ry = 2) {
  const key = `${url}|${tint}|${rx}|${ry}`;
  const cached = wrapMatCache.get(key);
  if (cached) return cached;
  const placeholder = placeholderTexture(tint);
  placeholder.repeat.set(rx, ry);
  const mat = new THREE.MeshStandardMaterial({
    map: placeholder, emissiveMap: placeholder,
    emissive: new THREE.Color(tint), emissiveIntensity: 0.32,
    roughness: 0.85, metalness: 0.05,
  });
  wrapMatCache.set(key, mat);
  loader.load(url, (tex) => {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat.map = tex;
    mat.emissiveMap = tex;
    mat.needsUpdate = true;
    placeholder.dispose();
  }, undefined, () => { /* keep the accent placeholder, never black */ });
  return mat;
}

// Character preview renders ship on a BLACK background; as a raw
// plane they read as a black figure card in front of the avatar
// (Merlin's black figure). Key near-black pixels to transparent,
// and keep the card hidden until processed — no black flash.
const cardTextureCache = new Map();
function characterCard(id, accent) {
  const mat = new THREE.MeshBasicMaterial({
    transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, depthWrite: false,
  });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.7), mat);
  card.position.set(0, 1.45, 0.56);
  card.visible = false;
  const apply = (tex) => { mat.map = tex; mat.needsUpdate = true; card.visible = true; };
  if (cardTextureCache.has(id)) { apply(cardTextureCache.get(id)); return card; }
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 256; c.height = img.naturalHeight || 256;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, c.width, c.height);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const m = Math.max(px[i], px[i + 1], px[i + 2]);
        if (m < 26) px[i + 3] = 0;
        else if (m < 70) px[i + 3] = Math.round(px[i + 3] * ((m - 26) / 44));
      }
      g.putImageData(data, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      cardTextureCache.set(id, tex);
      apply(tex);
    } catch { /* card stays hidden; the bright body carries it */ }
  };
  img.onerror = () => { void accent; };
  img.src = `/characters/${id}.png`;
  return card;
}

// Dispose geometries (and sprite canvas textures) of a removed
// figure. Shared cached wrap materials/textures are NOT disposed.
function disposeFigure(root) {
  if (!root) return;
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.isSprite && o.material) {
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
    }
  });
}

function nameSprite(text, color = '#ffffff', w = 90) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.font = 'bold 52px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10;
  g.fillStyle = color;
  g.fillText(text.toUpperCase(), 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(w, w * 0.19, 1);
  return sp;
}

// Health bar over a pirate / captain: name + bar redrawn on
// damage. One sprite, canvas texture, always faces the camera.
function healthBarSprite(name, accent = '#fca5a5') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(13, 3.25, 1);
  sp.userData.draw = (hp, maxHp) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 64);
    g.font = 'bold 24px system-ui, sans-serif';
    g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 6;
    g.fillStyle = accent;
    g.fillText(name.toUpperCase().slice(0, 18), 128, 24);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(0,0,0,0.65)';
    g.fillRect(28, 34, 200, 16);
    const frac = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
    g.fillStyle = frac > 0.45 ? '#4ade80' : frac > 0.2 ? '#fbbf24' : '#ef4444';
    g.fillRect(30, 36, 196 * frac, 12);
    tex.needsUpdate = true;
  };
  sp.userData.draw(1, 1);
  return sp;
}

// The player / peer avatar: solid body, articulated arms and
// legs, a head that looks where it is going, ONE sword held in
// the right hand. The sword arm holds its guard anchor steady
// outside a swing (arm/gun stable law); the free arm and legs
// swing with the gait; the head turns to look.
// Figure material (Dec 28 black-figure audit, merged with the
// sword round): the hull wrap is a near-black abyssal panel — as
// a diffuse MAP it multiplied the whole body to a black
// silhouette. The body carries the accent as diffuse color and
// the wrap as emissiveMap only (accent placeholder until it
// loads, never black): wrap still reads, figure reads first.
function figureMat(loader, accent) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accent).lerp(new THREE.Color('#ffffff'), 0.25),
    roughness: 0.8, metalness: 0,
    emissive: new THREE.Color(accent),
    emissiveMap: placeholderTexture(accent),
    emissiveIntensity: 0.42,
  });
  loader.load(HULL_WRAP, (tex) => {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    mat.emissiveMap = tex;
    mat.needsUpdate = true;
  });
  return mat;
}

function avatarFigure(loader, characterId, accent, bladeColor) {
  const group = new THREE.Group();
  const mat = figureMat(loader, accent);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 1.05, 4, 10), mat);
  torso.position.y = 1.35;
  group.add(torso);
  if (characterId) {
    const card = characterCard(characterId, accent);
    group.add(card);
    group.userData.card = card;
  }
  const headPivot = new THREE.Group();
  headPivot.position.y = 2.35;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat);
  head.position.y = 0.22;
  headPivot.add(head);
  group.add(headPivot);
  const mkLimb = (x, y, len, r) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mat);
    limb.position.y = -len / 2 - 0.1;
    pivot.add(limb);
    group.add(pivot);
    return pivot;
  };
  const armL = mkLimb(-0.68, 1.95, 0.85, 0.16);
  const armR = mkLimb(0.68, 1.95, 0.85, 0.16);
  const legL = mkLimb(-0.28, 0.95, 0.8, 0.19);
  const legR = mkLimb(0.28, 0.95, 0.8, 0.19);
  // One weapon held: the sword rides the right hand.
  const sword = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b2f1d, roughness: 0.8 }));
  sword.add(grip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.3 }));
  guard.position.y = 0.24;
  sword.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.7, 0.16),
    new THREE.MeshStandardMaterial({
      color: bladeColor, metalness: 0.85, roughness: 0.2,
      emissive: new THREE.Color(bladeColor), emissiveIntensity: 0.55,
    }));
  blade.position.y = 1.1;
  sword.add(blade);
  sword.position.set(0, -1.05, 0.08);
  sword.rotation.x = Math.PI / 2.4;
  armR.add(sword);
  group.userData.parts = { headPivot, armL, armR, legL, legR, torso };
  group.scale.setScalar(2.2);
  return group;
}

function creatureFigure(loader, kind, accent) {
  const group = new THREE.Group();
  const mat = wrapMat(loader, HULL_WRAP, accent, 2, 1);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.6, 4, 10), mat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 1.3;
  group.add(body);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 8), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.set(1.7, 1.7, 0);
  group.add(head);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.2, 8), mat);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-2, 1.4, 0);
  group.add(tail);
  for (const [lx, lz] of [[0.8, 0.45], [0.8, -0.45], [-0.8, 0.45], [-0.8, -0.45]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.3, 6), mat);
    leg.position.set(lx, 0.65, lz);
    group.add(leg);
  }
  if (kind === 'slimer') {
    body.rotation.z = 0; body.position.y = 2.2;
    head.visible = false; tail.visible = false;
  }
  return group;
}

function landmark(loader, city) {
  const group = new THREE.Group();
  const mat = wrapMat(loader, city.wrap, city.accent, 2, 3);
  const glow = new THREE.MeshStandardMaterial({
    color: new THREE.Color(city.accent), emissive: new THREE.Color(city.accent),
    emissiveIntensity: 0.7, roughness: 0.4,
  });
  if (city.landmark === 'eiffel') {
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.4, 92, 6), mat);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      leg.position.set(Math.cos(a) * 18, 46, Math.sin(a) * 18);
      leg.rotation.z = Math.cos(a) * 0.22;
      leg.rotation.x = -Math.sin(a) * 0.22;
      group.add(leg);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(8, 60, 8), glow);
    spire.position.y = 116; group.add(spire);
  } else if (city.landmark === 'liberty') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(14, 68, 10), mat);
    robe.position.y = 34; group.add(robe);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.8, 36, 6), mat);
    arm.position.set(14, 76, 0); arm.rotation.z = -0.7; group.add(arm);
    const torch = new THREE.Mesh(new THREE.SphereGeometry(6.4, 12, 12), glow);
    torch.position.set(26, 92, 0); group.add(torch);
  } else if (city.landmark === 'kremlin') {
    for (let i = 0; i < 5; i++) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 52 + i * 6, 8), mat);
      tower.position.set((i - 2) * 26, 26 + i * 3, (i % 2) * 16 - 8);
      group.add(tower);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 10), glow);
      dome.scale.y = 1.5;
      dome.position.set((i - 2) * 26, 60 + i * 6, (i % 2) * 16 - 8);
      group.add(dome);
    }
  } else if (city.landmark === 'big-ben') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(18, 104, 18), mat);
    tower.position.y = 52; group.add(tower);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.8, 2, 20), glow);
    clock.rotation.x = Math.PI / 2; clock.position.set(0, 88, 9.6); group.add(clock);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(10, 36, 4), mat);
    spire.position.y = 122; group.add(spire);
  } else if (city.landmark === 'babel-tower') {
    for (let i = 0; i < 6; i++) {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(52 - i * 7.2, 56 - i * 7.2, 22, 14), mat);
      tier.position.y = 11 + i * 22; group.add(tier);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(7.2, 12, 12), glow);
    beacon.position.y = 144; group.add(beacon);
  } else if (city.landmark === 'truman-dome' || city.landmark === 'aegis-dome') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(92, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      (() => {
        const m = new THREE.MeshStandardMaterial({
          map: placeholderTexture(city.accent), transparent: true, opacity: 0.5,
          emissive: new THREE.Color(city.accent), emissiveIntensity: 0.35,
          side: THREE.DoubleSide, roughness: 0.3, depthWrite: false,
        });
        loader.load(city.wrap, (tex) => {
          tex.wrapS = THREE.MirroredRepeatWrapping;
          tex.wrapT = THREE.MirroredRepeatWrapping;
          tex.colorSpace = THREE.SRGBColorSpace;
          m.map = tex; m.needsUpdate = true;
        });
        return m;
      })(),
    );
    dome.position.y = 2; group.add(dome);
  } else if (city.landmark === 'hawkins-sign') {
    for (const dx of [-28, 28]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 40, 6), mat);
      post.position.set(dx, 20, 0); group.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(72, 20, 2.8), mat);
    board.position.y = 44; group.add(board);
    const label = nameSprite('Hawkins', '#fca5a5', 68);
    label.position.set(0, 44, 4); group.add(label);
  } else {
    for (let i = 0; i < 5; i++) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(20, 88 + i * 18, 20), i % 2 ? glow : mat);
      tower.position.set((i - 2) * 30, 44 + i * 9, (i % 3) * 20 - 20);
      group.add(tower);
    }
  }
  return group;
}

// One ship builder for every hull in Argon. Transport = the big
// ones (scale from SHIP_CLASSES), gunship = the smaller ones with
// a vehicle-gun turret on deck, pirate = red sails and menace.
function shipFigure(loader, accent, { pirate = false, shipClass = 'transport' } = {}) {
  const spec = SHIP_CLASSES[shipClass] || SHIP_CLASSES.transport;
  const group = new THREE.Group();
  const hullMat = wrapMat(loader, HULL_WRAP, pirate ? '#7f1d1d' : accent, 3, 1);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.6, 22, 10), hullMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.z = 0.72;
  hull.position.y = 2;
  group.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 6.4), wrapMat(loader, SEA_WRAP, accent, 3, 1));
  deck.position.y = 4.6;
  group.add(deck);
  for (const mx of [-6, 0, 6]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 13, 6), hullMat);
    mast.position.set(mx, 11, 0);
    group.add(mast);
    const sailMat = wrapMat(loader, pirate ? SKY_WRAP : SEA_WRAP, pirate ? '#ef4444' : accent, 1, 1).clone();
    sailMat.side = THREE.DoubleSide;
    sailMat.transparent = true;
    sailMat.opacity = 0.92;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 7), sailMat);
    sail.position.set(mx, 11.5, 0);
    sail.rotation.y = Math.PI / 2;
    group.add(sail);
  }
  if (spec.cargo || pirate) {
    for (let i = 0; i < 6; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2),
        wrapMat(loader, pirate ? SKY_WRAP : '/textures/paris/haussmann-facade.jpg', '#fbbf24', 1, 1));
      crate.position.set(-4.5 + i * 1.9, 6, i % 2 ? 1.8 : -1.8);
      group.add(crate);
    }
  }
  if (spec.gun) {
    // The vehicle gun: turret ring, housing, long barrel forward.
    const turret = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, 0.8, 14),
      wrapMat(loader, HULL_WRAP, '#fbbf24', 2, 1));
    ring.position.y = 0.4;
    turret.add(ring);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.8),
      wrapMat(loader, SEA_WRAP, '#fbbf24', 1, 1));
    housing.position.y = 1.4;
    turret.add(housing);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 6.4, 8),
      new THREE.MeshStandardMaterial({
        color: 0xd4af37, metalness: 0.9, roughness: 0.25,
        emissive: new THREE.Color('#fbbf24'), emissiveIntensity: 0.35,
      }));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(4.2, 1.55, 0);
    turret.add(barrel);
    turret.position.set(4.5, 5, 0);
    group.add(turret);
    group.userData.turret = turret;
  }
  // No per-ship PointLight (Dec 28 crash hardening): six haulers +
  // mine + pirate + peers meant 9+ dynamic lights recompiling
  // every shader on a phone. Emissive wraps carry the glow.
  // Gangplank off the +Z side amidships: boardable on foot from
  // the dock (ground law in lib/argon/boarding.js shipGroundAt).
  const plank = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.35, 17.5),
    wrapMat(loader, '/textures/nyc/nyc-asphalt-crosswalk.jpg', '#fbbf24', 1, 4),
  );
  plank.position.set(0, 2.35, 3.2 + 8);
  plank.rotation.x = Math.atan2(4.9, 16);
  group.add(plank);
  for (const px of [-2.1, 2.1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 17.5),
      wrapMat(loader, HULL_WRAP, pirate ? '#ef4444' : accent, 1, 2));
    rail.position.set(px, 2.9, 3.2 + 8);
    rail.rotation.x = Math.atan2(4.9, 16);
    group.add(rail);
  }
  group.scale.setScalar(spec.scale);
  return group;
}

// Hover speeder: summon yours, or hijack a pirate's (Dec 28).
// Nose along +X local, rider sits amidships.
function speederFigure(loader, accent, { pirate = false } = {}) {
  const group = new THREE.Group();
  const hullMat = wrapMat(loader, HULL_WRAP, pirate ? '#ef4444' : accent, 2, 1);
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 3.6, 4, 10), hullMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(1, 1, 0.72);
  hull.position.y = 0.9;
  group.add(hull);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.2, 10),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(pirate ? '#ef4444' : accent),
      emissive: new THREE.Color(pirate ? '#ef4444' : accent), emissiveIntensity: 0.55,
      roughness: 0.35, metalness: 0.4,
    }));
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(3.4, 0.95, 0);
  group.add(nose);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 1.15),
    wrapMat(loader, SEA_WRAP, accent, 1, 1));
  seat.position.set(-0.3, 1.65, 0);
  group.add(seat);
  for (const fz of [-1.35, 1.35]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.1), hullMat);
    fin.position.set(-2.2, 1.15, fz);
    fin.rotation.x = fz > 0 ? 0.35 : -0.35;
    group.add(fin);
    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9, emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 1.4,
      }));
    glowStrip.position.set(0, 0.45, fz * 0.62);
    group.add(glowStrip);
  }
  const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 6), hullMat);
  bars.rotation.x = Math.PI / 2;
  bars.position.set(1.15, 1.95, 0);
  group.add(bars);
  group.scale.setScalar(2.4);
  return group;
}

export default function ArgonPage() {
  const mountRef = useRef(null);
  const stateRef = useRef(null);
  const [hud, setHud] = useState({
    phase: 'docked', at: 'new-york', dest: 'paris', souls: 0,
    shipClass: 'transport', hull: SHIP_CLASSES.transport.hull,
    message: 'Argon. You stand on the New York dock, sword in hand, your big transport alongside. Walk anywhere, board her, take the helm — or pick a city in the REALM orb and sail the long crossing. Pirates know the lanes.',
    pirate: null, playerHp: FIGHT_LAW.playerHealth, pirateHp: 0,
    deck: 'own', lobby: 'joining the open lobby…',
    peers: 0, eta: 0, mode: 'foot', aboard: 'land',
    styleName: SWORD_STYLES['cutlass-boarding'].name, viewMode: 'third',
    piratesLeft: 0, canSteal: false, shipName: 'Your transport',
    boardMenu: false, speeder: 'summon',
  });

  const patch = useCallback((p) => setHud((h) => ({ ...h, ...p })), []);
  // Viewport for the LASERS secondary slot (portrait = chain/GAZE
  // slot, compact/landscape = clear bottom slot, no overlaps).
  const [viewport, setViewport] = useState({ width: 390, height: 844 });
  useEffect(() => {
    const measure = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);
  const laserSlot = laserOrbRect(viewport.width, viewport.height);

  const recordFall = useCallback(async () => {
    const res = applyFallToSouls(loadSouls());
    saveSouls(res.after);
    patch({ souls: res.after });
    try {
      const token = window.localStorage.getItem('olympus-access-token');
      await fetch('/api/argo/souls', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ action: 'fall', nonce: `${Date.now()}-${Math.random().toString(36).slice(2)}` }),
      });
    } catch {}
    return res;
  }, [patch]);

  const recordKillSouls = useCallback((souls) => {
    const res = applyKillSouls(loadSouls(), souls);
    saveSouls(res.after);
    patch({ souls: res.after });
    return res;
  }, [patch]);

  const recordCargoPay = useCallback((fromKey, toKey, multiplier) => {
    const res = applyArgonCargoPay(loadSouls(), fromKey, toKey, multiplier);
    saveSouls(res.after);
    patch({ souls: res.after });
    return res;
  }, [patch]);

  useEffect(() => {
    patch({ souls: loadSouls() });
    const mount = mountRef.current;
    if (!mount) return undefined;
    const loader = new THREE.TextureLoader();
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // crash hardening: full-DPR + antialias OOMs phones in a 270-building world
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    // Camera no-fight: the canvas owns its touch outright — no
    // scroll/zoom gesture stealing the look drag mid-swipe.
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b1026, 900, 7000);
    const camera = new THREE.PerspectiveCamera(58, Math.max(0.2, mount.clientWidth / Math.max(1, mount.clientHeight)), 0.5, 16000);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(7600, 24, 16),
      new THREE.MeshBasicMaterial({ map: loader.load(SKY_WRAP), side: THREE.BackSide }),
    );
    scene.add(sky);
    scene.add(new THREE.HemisphereLight(0xbcd7ff, 0x2a1f3d, 1.15));
    const sun = new THREE.DirectionalLight(0xfff2d9, 2.2);
    sun.position.set(1600, 2400, 800);
    scene.add(sun);

    const seaMat = wrapMat(loader, SEA_WRAP, '#0e4d64', 90, 90);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(7400, 48), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -2.5;
    scene.add(sea);
    // Second water layer flowing the other way: the water
    // graphics MOVE (Merlin Dec 28), never a static graphic.
    const seaOverlayMat = wrapMat(loader, SEA_WRAP, '#155e75', 34, 34).clone();
    seaOverlayMat.transparent = true;
    seaOverlayMat.opacity = 0.38;
    seaOverlayMat.depthWrite = false;
    const seaOverlay = new THREE.Mesh(new THREE.CircleGeometry(7400, 48), seaOverlayMat);
    seaOverlay.rotation.x = -Math.PI / 2;
    seaOverlay.position.y = -2.1;
    scene.add(seaOverlay);
    // Bow wake behind my ship, flowing while she moves.
    const wakeMat = wrapMat(loader, SEA_WRAP, '#a5f3fc', 2, 7).clone();
    wakeMat.transparent = true;
    wakeMat.opacity = 0;
    wakeMat.depthWrite = false;
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(26, 120), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.y = -1.7;
    scene.add(wake);
    const land = new THREE.Mesh(new THREE.CircleGeometry(2940, 64),
      wrapMat(loader, '/textures/worlds-cities-places/truman-panel.jpg', '#365314', 60, 60));
    land.rotation.x = -Math.PI / 2;
    scene.add(land);

    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const biomeTints = ['#365314', '#713f12', '#164e63', '#4a044e', '#7f1d1d', '#134e4a'];
    for (let i = 0; i < 140; i++) {
      const a = rand() * Math.PI * 2;
      const r = 320 + rand() * 2450;
      const patchMesh = new THREE.Mesh(new THREE.CircleGeometry(110 + rand() * 260, 18),
        wrapMat(loader, SEA_WRAP, biomeTints[i % biomeTints.length], 4, 4));
      patchMesh.rotation.x = -Math.PI / 2;
      patchMesh.position.set(Math.cos(a) * r, 0.15 + i * 0.004, Math.sin(a) * r);
      scene.add(patchMesh);
    }

    for (const [aKey, bKey] of ARGO_CAUSEWAYS) {
      const a = argonCityByKey(aKey); const b = argonCityByKey(bKey);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 34),
        wrapMat(loader, '/textures/nyc/nyc-asphalt-crosswalk.jpg', '#fbbf24', 40, 1));
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -Math.atan2(b.z - a.z, b.x - a.x);
      road.position.set((a.x + b.x) / 2, 0.5, (a.z + b.z) / 2);
      scene.add(road);
    }

    // SOLID world (Merlin Dec 28): every building, landmark and
    // tree registers a collider; on-foot/speeder movement pushes
    // out and slides along walls (lib/argon/boarding.js).
    const colliders = [];
    for (const city of ARGON_CITIES) {
      const group = new THREE.Group();
      group.position.set(city.x, 0, city.z);
      const facade = wrapMat(loader, city.wrap, city.accent, 1.5, 2.5);
      for (let i = 0; i < 30; i++) {
        const a = rand() * Math.PI * 2;
        const r = 90 + rand() * 260;
        const h = 34 + rand() * 110;
        const bw = 26 + rand() * 22; const bd = 26 + rand() * 22;
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, h, bd), facade);
        b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
        b.rotation.y = rand() * Math.PI;
        group.add(b);
        colliders.push(rectCollider(
          city.x + b.position.x, city.z + b.position.z,
          bw / 2, bd / 2, b.rotation.y, h,
        ));
      }
      group.add(landmark(loader, city));
      // Landmark solidity, matched to landmark() geometry.
      if (city.landmark === 'eiffel') {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          colliders.push(circleCollider(city.x + Math.cos(a) * 18, city.z + Math.sin(a) * 18, 5, 92));
        }
      } else if (city.landmark === 'liberty') {
        colliders.push(circleCollider(city.x, city.z, 15, 68));
      } else if (city.landmark === 'kremlin') {
        for (let i = 0; i < 5; i++) {
          colliders.push(circleCollider(city.x + (i - 2) * 26, city.z + (i % 2) * 16 - 8, 11, 52 + i * 6));
        }
      } else if (city.landmark === 'big-ben') {
        colliders.push(rectCollider(city.x, city.z, 9, 9, 0, 104));
      } else if (city.landmark === 'babel-tower') {
        colliders.push(circleCollider(city.x, city.z, 57, 132));
      } else if (city.landmark === 'truman-dome' || city.landmark === 'aegis-dome') {
        colliders.push(ringCollider(city.x, city.z, 92, 4, 92));
      } else if (city.landmark === 'hawkins-sign') {
        colliders.push(rectCollider(city.x, city.z, 36, 2.5, 0, 54));
      } else {
        for (let i = 0; i < 5; i++) {
          colliders.push(rectCollider(city.x + (i - 2) * 30, city.z + (i % 3) * 20 - 20, 10, 10, 0, 88 + i * 18));
        }
      }
      const label = nameSprite(city.name, city.accent, 240);
      label.position.y = 250;
      group.add(label);
      const dock = new THREE.Mesh(new THREE.CylinderGeometry(46, 52, 5, 24),
        wrapMat(loader, SEA_WRAP, city.accent, 3, 1));
      dock.position.set(0, 1, 430);
      group.add(dock);
      scene.add(group);
    }

    const trunkMat = wrapMat(loader, HULL_WRAP, '#713f12', 1, 2);
    const canopyMat = wrapMat(loader, SEA_WRAP, '#166534', 2, 2);
    for (let i = 0; i < 320; i++) {
      const a = rand() * Math.PI * 2;
      const r = 240 + rand() * 2600;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.9, 12, 6), trunkMat);
      trunk.position.y = 6; tree.add(trunk);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(8, 22, 8), canopyMat);
      canopy.position.y = 22; tree.add(canopy);
      tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      scene.add(tree);
      colliders.push(circleCollider(tree.position.x, tree.position.z, 2.2, 14));
    }

    const creatures = [];
    const creatureAccents = { raptor: '#84cc16', demogorgon: '#ef4444', xenomorph: '#a78bfa', 't-rex': '#f59e0b', slimer: '#4ade80' };
    for (const spec of ARGO_CREATURES) {
      for (let i = 0; i < spec.count; i++) {
        const fig = creatureFigure(loader, spec.key, creatureAccents[spec.key]);
        fig.scale.setScalar(spec.scale * 2.4);
        const a = rand() * Math.PI * 2;
        const r = 420 + rand() * 2200;
        fig.position.set(Math.cos(a) * r, spec.key === 'slimer' ? 18 : 0, Math.sin(a) * r);
        scene.add(fig);
        creatures.push({ fig, spec, heading: rand() * Math.PI * 2, turn: 0 });
      }
    }

    // My ship (rebuilt when class changes), pirate ship, NPC
    // traffic, other players, projectiles.
    let myShip = shipFigure(loader, '#fbbf24', { shipClass: 'transport' });
    scene.add(myShip);
    const pirateShip = shipFigure(loader, '#ef4444', { pirate: true, shipClass: 'transport' });
    pirateShip.visible = false;
    scene.add(pirateShip);
    const grappleGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const grappleLine = new THREE.Line(grappleGeo, new THREE.LineBasicMaterial({ color: 0x000000 })); // black grapple line (Merlin Dec 27, GRAPPLE_ROPE_COLOR law)
    grappleLine.visible = false;
    scene.add(grappleLine);

    const dockPos = (key) => {
      const c = argonCityByKey(key);
      return new THREE.Vector3(c.x, 8, c.z + 430);
    };

    const npcs = NPC_TRAFFIC.map((spec, i) => {
      const fig = shipFigure(loader, spec.accent, { shipClass: 'transport' });
      const label = nameSprite(spec.name, spec.accent, 90);
      label.position.y = 34;
      fig.add(label);
      scene.add(fig);
      return {
        spec, fig, t: (i * 0.17) % 1, dir: 1, hull: NPC_HULL,
        maxHull: NPC_HULL, sinkStart: 0,
        slowUntil: 0, drift: new THREE.Vector3(), sunkUntil: 0,
      };
    });

    const peers = new Map(); // pilotId -> { fig, state, seenAt }
    const projectiles = [];
    // Speeder laser bolts: shared geometry/material, elongated
    // along travel — no per-shot GPU upload, nothing to dispose.
    const laserGeo = new THREE.CapsuleGeometry(0.32, 5.2, 3, 8);
    const laserMat = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc, emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 2.2, roughness: 0.2, metalness: 0,
    });
    const tracerMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37, metalness: 0.9, roughness: 0.2,
      emissive: new THREE.Color('#fbbf24'), emissiveIntensity: 0.9,
    });

    const S = {
      phase: 'docked', at: 'new-york', dest: 'paris', voyage: 0,
      shipClass: 'transport', hull: SHIP_CLASSES.transport.hull,
      t: 0, from: null, to: null, seconds: 0, raidWaves: [], crew: null,
      playerHp: FIGHT_LAW.playerHealth, pirateHp: 0, deck: 'own',
      heading: 0, swing: 0,
      slowUntil: 0, drift: new THREE.Vector3(), lastShot: 0,
      pilot: pilotId(), lobbyLive: false, broadcastAt: 0,
      // Dec 27: on-foot free roam like any other world.
      mode: 'foot', aboard: 'land', viewMode: 'third',
      playerPos: new THREE.Vector3(), playerYaw: 0, vy: 0,
      grounded: true, moveInput: { x: 0, y: 0 }, walkPhase: 0,
      characterId: null, styleKey: 'cutlass-boarding',
      skills: styleForCharacter(null).skills, signature: 'Deck cutlass work',
      comboStep: 0, comboAt: 0, swingAt: -9, swingMove: null,
      parryUntil: 0, parriedAt: -9, pirates: [], shipName: 'Your transport',
      cargoDest: null, grappleAnim: null, helmThrottle: 0,
      lastShipPos: new THREE.Vector3(), aboardShipPos: new THREE.Vector3(),
      // Dec 28: universal user-look camera (target + damped live),
      // boarding menu, free-roam raids, speeder summon/hijack.
      camTarget: createCameraState({ yaw: 0.6, pitch: 0.18 }),
      camLive: createCameraState({ yaw: 0.6, pitch: 0.18 }),
      raidReturn: 'sailing', nextRaidAt: 0,
      speederFig: null, speederPos: new THREE.Vector3(), speederHeading: 0,
      speederSpeed: 0, speederHijacked: false, enemySpeeders: [],
      // Internal ship health (no visible bars): pirate raid ship
      // hull, laser state, smoothed camera framing.
      pirateHull: RAID_SHIP_HULL, pirateMaxHull: RAID_SHIP_HULL,
      laserHeld: false, lastLaser: 0, camDistLive: 34, camLiftLive: 5,
    };
    stateRef.current = S;
    myShip.position.copy(dockPos(S.at));
    S.lastShipPos.copy(myShip.position);
    // The captain, on foot on the dock beside the ship.
    let playerFig = avatarFigure(loader, null, '#fbbf24', '#fde68a');
    scene.add(playerFig);
    S.playerPos.copy(dockPos(S.at)).add(new THREE.Vector3(38, -6, 26));
    S.playerPos.y = 0;
    playerFig.position.copy(S.playerPos);
    // Seed user-look toward the ship at the dock (camera-law
    // convention: forward = (-sin yaw, -cos yaw)).
    {
      const fx = myShip.position.x - S.playerPos.x;
      const fz = myShip.position.z - S.playerPos.z;
      const yaw = Math.atan2(-fx, -fz);
      S.camTarget = createCameraState({ yaw, pitch: 0.16 });
      S.camLive = createCameraState({ yaw, pitch: 0.16 });
      S.playerYaw = Math.atan2(fz, fx);
    }
    // Speeder (summoned on demand) + two pirate speeders on patrol
    // whose riders can be fought and whose craft can be hijacked.
    S.speederFig = speederFigure(loader, '#fbbf24');
    S.speederFig.visible = false;
    scene.add(S.speederFig);
    {
      const riderSpecs = [
        { name: 'Speeder pirate', centre: dockPos(S.at), radius: 230, speed: 0.14, phase: 1.2 },
        { name: 'Lane pirate', centre: new THREE.Vector3(0, 0, 0), radius: 1050, speed: -0.045, phase: 4.0 },
      ];
      S.enemySpeeders = riderSpecs.map((spec, i) => {
        const fig = speederFigure(loader, '#ef4444', { pirate: true });
        scene.add(fig);
        const rider = avatarFigure(loader, null, '#ef4444', '#fca5a5');
        const bar = healthBarSprite(spec.name);
        bar.position.y = 7.5;
        rider.add(bar);
        bar.userData.draw(SPEEDER.riderHealth, SPEEDER.riderHealth);
        scene.add(rider);
        return {
          ...spec, index: i, fig, rider, bar,
          hp: SPEEDER.riderHealth, maxHp: SPEEDER.riderHealth,
          alive: true, mounted: true, hijacked: false,
          pos: new THREE.Vector3(), heading: 0, swingAt: -9, attackAt: 0,
        };
      });
    }
    const deckYOf = (shipClass) => 4.9 * (SHIP_CLASSES[shipClass] || SHIP_CLASSES.transport).scale;
    const deckRadiusOf = (shipClass) => 13 * (SHIP_CLASSES[shipClass] || SHIP_CLASSES.transport).scale;

    const myName = () => `Captain ${S.pilot.slice(-4).toUpperCase()}`;

    // --- Open-world PvP lobby over Supabase Realtime broadcast ---
    // Everyone in Argon shares one channel. Each captain owns
    // their own hull: shots are broadcast, the ship that was hit
    // applies its own damage, slow, and knock off line.
    let channel = null;
    const broadcast = (event, payload) => {
      if (!channel || !S.lobbyLive) return;
      try { channel.send({ type: 'broadcast', event, payload: { pilot: S.pilot, ...payload } }); } catch {}
    };
    try {
      channel = supabase.channel(ARGON_LOBBY_CHANNEL, {
        config: { broadcast: { self: false }, presence: { key: S.pilot } },
      });
      channel.on('broadcast', { event: 'ship' }, ({ payload }) => {
        if (!payload || payload.pilot === S.pilot) return;
        let peer = peers.get(payload.pilot);
        if (!peer || peer.state.shipClass !== payload.shipClass) {
          if (peer) { scene.remove(peer.fig); disposeFigure(peer.fig); if (peer.avatar) { scene.remove(peer.avatar); disposeFigure(peer.avatar); } }
          const fig = shipFigure(loader, '#38bdf8', { shipClass: payload.shipClass || 'transport' });
          const label = nameSprite(payload.name || 'Captain', '#7dd3fc', 90);
          label.position.y = 34;
          fig.add(label);
          scene.add(fig);
          const avatar = avatarFigure(loader, payload.characterId || null, '#38bdf8', '#7dd3fc');
          const bar = healthBarSprite(payload.name || 'Captain', '#7dd3fc');
          bar.position.y = 7.5;
          avatar.add(bar);
          scene.add(avatar);
          peer = { fig, avatar, bar, state: payload, seenAt: Date.now() };
          peers.set(payload.pilot, peer);
        }
        peer.state = payload;
        peer.seenAt = Date.now();
        patch({ peers: peers.size });
      });
      channel.on('broadcast', { event: 'shot' }, ({ payload }) => {
        if (!payload || payload.pilot === S.pilot) return;
        spawnTracer(
          new THREE.Vector3(payload.x, payload.y, payload.z),
          new THREE.Vector3(payload.dx, payload.dy, payload.dz),
          payload.pilot, { kind: payload.kind === 'laser' ? 'laser' : 'gun' },
        );
      });
      channel.on('broadcast', { event: 'hit' }, ({ payload }) => {
        if (!payload || payload.target !== S.pilot) return;
        takeRouteHit(payload.fromName || 'Another captain', payload.damage);
      });
      channel.on('broadcast', { event: 'sword-hit' }, ({ payload }) => {
        if (!payload || payload.target !== S.pilot) return;
        takeSwordHit(payload.fromName || 'Another captain', payload.damage || 10, payload.moveLabel || 'sword');
      });
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          S.lobbyLive = true;
          patch({ lobby: 'open lobby live — anyone can mess around in here' });
          try { await channel.track({ pilot: S.pilot, at: Date.now() }); } catch {}
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          S.lobbyLive = false;
          patch({ lobby: 'lobby unreachable right now — NPC traffic still sails' });
        }
      });
    } catch {
      patch({ lobby: 'lobby unreachable right now — NPC traffic still sails' });
    }

    function spawnTracer(origin, dir, owner, opts = {}) {
      const kind = opts.kind === 'laser' ? 'laser' : 'gun';
      const mesh = kind === 'laser'
        ? new THREE.Mesh(laserGeo, laserMat)
        : new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), tracerMat);
      mesh.position.copy(origin);
      const d = dir.clone().normalize();
      if (kind === 'laser') {
        // Capsule axis is Y: lay it along the bolt's travel.
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      }
      scene.add(mesh);
      const speed = kind === 'laser' ? SPEEDER_LASER.speedMps : SHIP_GUN.projectileSpeedMps;
      const range = kind === 'laser' ? SPEEDER_LASER.rangeM : SHIP_GUN.rangeM;
      projectiles.push({
        mesh, owner, kind,
        damageShip: Number.isFinite(opts.damageShip) ? opts.damageShip
          : kind === 'laser' ? SPEEDER_LASER.shipDamage : ROUTE_HIT_LAW.hullDamage,
        damagePerson: Number.isFinite(opts.damagePerson) ? opts.damagePerson
          : kind === 'laser' ? SPEEDER_LASER.riderDamage : ROUTE_HIT_LAW.hullDamage,
        vel: d.multiplyScalar(speed),
        life: range / speed,
      });
    }

    // Internal hull damage, no visible bar, no number: the words
    // + her list carry it. Sinking at zero is fallOverboard.
    function takeRouteHit(fromName, damage) {
      const out = applyShipDamage(
        S.hull,
        Number.isFinite(damage) ? damage : ROUTE_HIT_LAW.hullDamage,
        SHIP_CLASSES[S.shipClass].hull,
      );
      S.hull = out.hull;
      S.slowUntil = performance.now() / 1000 + ROUTE_HIT_LAW.slowSeconds;
      const side = new THREE.Vector3(Math.cos(S.heading), 0, -Math.sin(S.heading));
      S.drift.addScaledVector(side, ROUTE_HIT_LAW.driftM);
      patch({
        hull: S.hull,
        message: `${fromName} put a shot into you — ${S.shipName} is ${out.words}, slowed, knocked off your line. Mess them back.`,
      });
      if (out.sunk) fallOverboard(`${fromName} sank you`);
    }

    function takeSwordHit(fromName, damage, moveLabel) {
      const now = performance.now() / 1000;
      if (now < S.parryUntil) {
        S.parriedAt = now;
        patch({ message: `Parried ${fromName}'s ${moveLabel}! Your next ATTACK is the counter.` });
        return;
      }
      S.playerHp = Math.max(0, S.playerHp - damage);
      patch({ playerHp: S.playerHp, message: `${fromName} cut you with ${moveLabel} — health ${S.playerHp}.` });
      if (S.playerHp <= 0) fallOverboard(`${fromName} ran you through`);
    }

    function fallOverboard(cause) {
      pirateShip.visible = false;
      grappleLine.visible = false;
      S.grappleAnim = null;
      S.nextRaidAt = 0;
      // Crash/leak fix: raid crew figures used to stay frozen in
      // the scene forever after a fall (S.pirates was just emptied).
      for (const pirate of S.pirates) { scene.remove(pirate.fig); disposeFigure(pirate.fig); }
      S.pirates = [];
      S.phase = 'docked';
      S.mode = 'foot';
      S.laserHeld = false;
      S.aboard = 'land';
      S.playerHp = FIGHT_LAW.playerHealth;
      S.hull = SHIP_CLASSES[S.shipClass].hull;
      S.drift.set(0, 0, 0);
      myShip.position.copy(dockPos(S.at));
      S.playerPos.copy(dockPos(S.at)).add(new THREE.Vector3(38, 0, 26));
      S.playerPos.y = 0;
      S.vy = 0;
      recordFall().then((res) => {
        patch({
          phase: 'docked', at: S.at, pirate: null, hull: S.hull, boardMenu: false,
          mode: 'foot', aboard: 'land', playerHp: S.playerHp, piratesLeft: 0, canSteal: false,
          message: res.owedToOlympus > 0
            ? `${cause}. You wake back at ${argonCityByKey(S.at).name}, 10 souls lighter — you owe Olympus ${res.owedToOlympus}. Funny old ledger, costs nothing real.`
            : `${cause}. You wake back at ${argonCityByKey(S.at).name}, 10 souls lighter. ${soulDebtLine(res.after)}.`,
        });
      });
    }

    S.toggleShip = () => {
      if (S.phase !== 'docked') {
        patch({ message: 'Swap ships at a dock, not mid-crossing.' });
        return;
      }
      S.shipClass = S.shipClass === 'transport' ? 'gunship' : 'transport';
      S.shipName = S.shipClass === 'gunship' ? 'Your gunship' : 'Your transport';
      S.hull = SHIP_CLASSES[S.shipClass].hull;
      const pos = myShip.position.clone();
      scene.remove(myShip); disposeFigure(myShip);
      myShip = shipFigure(loader, '#fbbf24', { shipClass: S.shipClass });
      myShip.position.copy(pos);
      scene.add(myShip);
      patch({
        shipClass: S.shipClass, hull: S.hull, shipName: S.shipName,
        message: S.shipClass === 'gunship'
          ? 'Gunship ready — smaller hull, vehicle gun aboard, unlimited ship ammunition. SAIL to free-sail the lobby, drag to steer, FIRE at anything that floats.'
          : 'Big transport ready — cargo aboard. Long crossings, pirate raids, fight on deck or grapple over.',
      });
    };

    S.cycleDest = () => {
      if (S.phase !== 'docked') return;
      const keys = ARGON_CITIES.map((c) => c.key).filter((k) => k !== S.at);
      const idx = keys.indexOf(S.dest);
      S.dest = keys[(idx + 1) % keys.length];
      const secs = voyageSeconds(S.at, S.dest, 'transport');
      patch({
        dest: S.dest, eta: secs,
        message: `Course set for ${argonCityByKey(S.dest).name} — ${Math.round(routeDistanceM(S.at, S.dest))} m, about ${Math.floor(secs / 60)}m ${secs % 60}s under way, cargo pays ${cargoSoulPay(S.at, S.dest)} souls.`,
      });
    };

    S.freeRoam = () => {
      try { mount.requestFullscreen?.(); } catch {}
      S.mode = 'helm';
      S.aboard = 'own';
      S.phase = 'free';
      S.nextRaidAt = performance.now() / 1000 + FREE_ROAM_RAID.firstAfterS;
      patch({
        phase: 'free', mode: 'helm', aboard: 'own', boardMenu: false,
        message: S.shipClass === 'gunship'
          ? 'Free roam — your gunship, your rules. Joystick steers and drives, ATTACK fires the vehicle gun (unlimited ammunition). Pirates will come for you out here; fight them, grapple over, hijack a speeder.'
          : 'Free roam — sail her anywhere. Joystick steers and drives; leave the helm to walk her deck. Pirates will come for you out here; fight them on deck, grapple onto theirs and steal her. DOCK at a city when you are done.',
      });
    };

    S.sail = () => {
      if (S.phase !== 'docked' && S.phase !== 'free') return;
      try { mount.requestFullscreen?.(); } catch {}
      if (S.mode !== 'helm') {
        patch({ message: 'Board your ship first — the BOARD orb opens the destination menu — or walk the land as long as you like.' });
        return;
      }
      if (S.shipClass === 'gunship') { S.freeRoam(); return; }
      S.from = S.phase === 'free' ? myShip.position.clone() : dockPos(S.at);
      S.to = dockPos(S.dest);
      S.t = 0;
      S.seconds = voyageSeconds(S.at, S.dest, 'transport');
      S.voyage += 1;
      S.raidWaves = raidWavesForVoyage(S.voyage, S.seconds);
      S.payMultiplier = 1;
      S.phase = 'sailing';
      S.raidReturn = 'sailing';
      S.nextRaidAt = 0;
      patch({
        phase: 'sailing', eta: S.seconds, boardMenu: false,
        message: `Under way for ${argonCityByKey(S.dest).name}. ${Math.floor(S.seconds / 60)}m ${S.seconds % 60}s of open water — ${S.raidWaves.length ? 'pirates will come for the cargo' : 'first run, quiet lanes'}.`,
      });
    };

    S.dock = () => {
      if (S.phase !== 'free') return;
      // Dock at the nearest city.
      let best = ARGON_CITIES[0]; let bestD = Infinity;
      for (const c of ARGON_CITIES) {
        const d = Math.hypot(myShip.position.x - c.x, myShip.position.z - (c.z + 430));
        if (d < bestD) { bestD = d; best = c; }
      }
      S.at = best.key;
      S.phase = 'docked';
      S.nextRaidAt = 0;
      S.hull = SHIP_CLASSES[S.shipClass].hull;
      myShip.position.copy(dockPos(S.at));
      let note = `Tied up at ${best.name}. Hull patched. Swap ships, walk ashore, or sail again.`;
      if (S.cargoDest && S.cargoDest === best.key) {
        const res = recordCargoPay(S.cargoFrom || best.key, best.key, S.payMultiplier || 1);
        note = `Cargo delivered to ${best.name} — paid ${res.paid} souls${(S.payMultiplier || 1) > 1 ? ' (double, for taking their deck)' : ''}. ${soulDebtLine(res.after)}.`;
        S.cargoDest = null; S.payMultiplier = 1;
      }
      patch({ phase: 'docked', at: S.at, hull: S.hull, message: note });
    };

    const startRaid = () => {
      // Position their ship alongside FIRST: crew used to spawn at
      // world origin (0,0,0) and walk across the map to the fight.
      const side0 = new THREE.Vector3(Math.sin(myShip.rotation.y), 0, Math.cos(myShip.rotation.y));
      pirateShip.position.copy(myShip.position).addScaledVector(side0, 78);
      pirateShip.position.y = myShip.position.y;
      pirateShip.rotation.y = myShip.rotation.y;
      S.phase = 'raid';
      S.crew = pirateCrewForVoyage(S.voyage + S.raidWaves.length);
      S.playerHp = Math.max(S.playerHp, FIGHT_LAW.playerHealth);
      S.deck = 'own';
      S.cargoFrom = S.at; S.cargoDest = S.dest;
      S.pirates = spawnPirateCrew(S.crew).map((pirate, i) => {
        const fig = avatarFigure(loader, pirate.id, '#ef4444', '#fca5a5');
        const bar = healthBarSprite(characterName(pirate.id));
        bar.position.y = 7.5;
        fig.add(bar);
        bar.userData.draw(pirate.hp, pirate.maxHp);
        scene.add(fig);
        const local = new THREE.Vector3(-16 + i * 9, 0, i % 2 ? 7 : -7);
        fig.position.copy(pirateShip.position).add(local);
        fig.position.y = pirateShip.position.y + deckYOf('transport');
        return {
          ...pirate, fig, bar, slot: i, local,
          prof: styleForCharacter(pirate.id),
          attackAt: 0, swingAt: -9, swingStep: 0, crossT: 0, boarded: false,
        };
      });
      S.pirateHp = S.pirates.reduce((n, x) => n + x.hp, 0);
      pirateShip.visible = true;
      S.pirateHull = RAID_SHIP_HULL; // internal only, never a bar
      grappleLine.visible = true;
      patch({
        phase: 'raid', pirate: S.crew, pirateHp: S.pirateHp,
        playerHp: S.playerHp, deck: 'own',
        piratesLeft: S.pirates.length, canSteal: false,
        message: `${S.crew.ship} alongside! Captain ${characterName(S.crew.captain)} and crew want your cargo — every one of them has a health bar and can be killed for souls. Fight on your deck, or GRAPPLE onto theirs: clear the crew and the ship is yours, double cargo pay.`,
      });
    };

    const resumeVoyage = (note) => {
      pirateShip.visible = false;
      grappleLine.visible = false;
      for (const pirate of S.pirates) { scene.remove(pirate.fig); disposeFigure(pirate.fig); }
      S.pirates = [];
      S.phase = S.raidReturn === 'free' ? 'free' : 'sailing';
      if (S.phase === 'free') {
        S.nextRaidAt = performance.now() / 1000 + FREE_ROAM_RAID.thenEveryS;
      }
      patch({ phase: S.phase, pirate: null, piratesLeft: 0, canSteal: false, message: note });
    };

    const raidCleared = () => {
      S.raidWaves.shift();
      if (S.aboard === 'pirate') {
        patch({
          piratesLeft: 0, canSteal: true,
          message: `Crew cleared — ${S.crew.ship} is empty and yours for the taking. STEAL her from the REALM orb, or grapple back to your own deck and sail on.`,
        });
        return;
      }
      resumeVoyage(S.raidReturn === 'free'
        ? `${S.crew.ship} breaks off and runs! The water is yours again — more sails will come. Free roam on.`
        : S.raidWaves.length
          ? `${S.crew.ship} breaks off and runs! Cargo safe — but the crossing is long, and more sails are out there.`
          : `${S.crew.ship} breaks off and runs! Cargo safe for the rest of the crossing.`);
    };

    // Pirate ship shot out from under her crew (gun or speeder
    // lasers): she goes down, raid over. No souls for the hull —
    // souls are for crew killed by hand (derived, to ratify). If
    // you were standing on her deck you scramble back to your own.
    const sinkPirateShip = () => {
      const name = S.crew ? S.crew.ship : 'The pirate ship';
      if (S.aboard === 'pirate') {
        S.aboard = 'own';
        S.playerPos.copy(myShip.position);
        S.playerPos.y = myShip.position.y + deckYOf(S.shipClass);
        S.vy = 0; S.grounded = true;
      }
      S.raidWaves.shift();
      resumeVoyage(`${name} breaks in two and goes down — crew and cargo with her. The water is yours again.`);
    };

    // SPEeder SECONDARY FIRE — LASERS (Merlin Dec 28): twin bolts
    // from the nose, aimed where the camera looks, hold the LASERS
    // orb (chain/GAZE secondary slot) to keep firing. ATTACK while
    // riding fires them too — a sword lunge off a moving speeder
    // was dead weight. Damage lands on internal ship hull (sink,
    // no bar), speeder riders and pirates (their bars are theirs).
    S.speederLasers = () => {
      if (S.mode !== 'speeder') return;
      const now = performance.now();
      if (now - S.lastLaser < SPEEDER_LASER.cooldownMs) return;
      S.lastLaser = now;
      const volley = laserVolley(S.speederPos, S.camTarget.yaw, S.camTarget.pitch);
      const dir = new THREE.Vector3(volley.dir.x, volley.dir.y, volley.dir.z);
      for (const o of volley.origins) {
        const origin = new THREE.Vector3(o.x, o.y, o.z);
        spawnTracer(origin, dir, S.pilot, { kind: 'laser' });
        broadcast('shot', {
          x: origin.x, y: origin.y, z: origin.z,
          dx: dir.x, dy: dir.y, dz: dir.z, kind: 'laser',
        });
      }
    };
    S.setLaserHeld = (held) => {
      S.laserHeld = !!held && S.mode === 'speeder';
      if (S.laserHeld) S.speederLasers();
    };

    // ATTACK on foot: one sword held, style combo + abilities.
    // Nearest living pirate (or captain) inside the move's arc
    // takes it; kills pay souls into the same ledger.
    S.attack = () => {
      if (S.mode === 'helm') { S.fire(); return; }
      if (S.mode === 'speeder') { S.speederLasers(); return; }
      // True directions: the cut goes where the CAMERA looks, not
      // wherever the last run happened to face you.
      S.playerYaw = Math.atan2(-Math.cos(S.camTarget.yaw), -Math.sin(S.camTarget.yaw));
      const now = performance.now() / 1000;
      if (now - S.swingAt < 0.32) return;
      if (now - S.comboAt > (S.skills.comboWindowMs || 2200) / 1000) S.comboStep = 0;
      const move = nextSwordMove(S.styleKey, S.comboStep, {
        parried: now - S.parriedAt < 1.2,
        airborne: !S.grounded,
      });
      S.parriedAt = -9;
      S.swingAt = now;
      S.swingMove = move;
      S.comboAt = now;
      S.comboStep = move.comboStep + 1;
      // Lunge with the move, toward facing.
      S.playerPos.x += Math.cos(S.playerYaw) * move.lungeM;
      S.playerPos.z += Math.sin(S.playerYaw) * move.lungeM;
      const facing = { x: Math.cos(S.playerYaw), z: Math.sin(S.playerYaw) };
      let best = null;
      const consider = (kind, ref, pos) => {
        const dx = pos.x - S.playerPos.x; const dz = pos.z - S.playerPos.z;
        const dist = Math.hypot(dx, dz);
        const dot = dist > 0.01 ? (dx * facing.x + dz * facing.z) / dist : 1;
        const res = resolveSwordHit(move, { distanceM: dist, facingDot: dot, damageMult: S.skills.damageMult });
        if (res.hit && (!best || dist < best.dist)) best = { kind, ref, dist, res, dx, dz };
      };
      for (const pirate of S.pirates) {
        if (pirate.alive) consider('pirate', pirate, pirate.fig.position);
      }
      for (const es of S.enemySpeeders) {
        if (es.alive && es.rider.visible) consider('rider', es, es.rider.position);
      }
      for (const [id, peer] of peers) {
        if (peer.avatar) consider('peer', { id, peer }, peer.avatar.position);
      }
      if (!best) {
        patch({ message: `${move.label} — cuts air. ${SWORD_STYLES[S.styleKey].name} combo ${Math.min(S.comboStep, 4)}/4.` });
        return;
      }
      if (best.kind === 'rider') {
        const es = best.ref;
        es.hp = Math.max(0, es.hp - best.res.damage);
        es.swingAt = now;
        es.bar.userData.draw(es.hp, es.maxHp);
        if (es.hp <= 0) {
          es.alive = false;
          es.mounted = false;
          es.rider.visible = false;
          const res = recordKillSouls(SPEEDER.riderSouls);
          patch({ message: `${move.label} kills the speeder pirate — +${SPEEDER.riderSouls} souls. ${soulDebtLine(res.after)}. His speeder is yours: SPEEDER orb hijacks her.` });
        } else {
          patch({ message: `${move.label} hits the speeder pirate for ${best.res.damage} — health ${es.hp}/${es.maxHp}.` });
        }
        return;
      }
      if (best.kind === 'peer') {
        broadcast('sword-hit', {
          target: best.ref.id, fromName: myName(),
          damage: best.res.damage, moveLabel: move.label,
        });
        patch({ message: `${move.label} lands on ${best.ref.peer.state.name || 'another captain'} for ${best.res.damage}.` });
        return;
      }
      const pirate = best.ref;
      const out = damagePirate(pirate, best.res.damage);
      Object.assign(pirate, out.pirate);
      pirate.bar.userData.draw(pirate.hp, pirate.maxHp);
      // Knockback away from the player.
      const kb = best.res.knockbackM;
      if (best.dist > 0.01) {
        pirate.fig.position.x += (best.dx / best.dist) * kb;
        pirate.fig.position.z += (best.dz / best.dist) * kb;
      }
      S.pirateHp = S.pirates.reduce((n, x) => n + x.hp, 0);
      const left = S.pirates.filter((x) => x.alive).length;
      if (out.killed) {
        pirate.fig.visible = false;
        const res = recordKillSouls(out.soulsAwarded);
        patch({
          pirateHp: S.pirateHp, piratesLeft: left,
          message: `${move.label} kills ${characterName(pirate.id)} — +${out.soulsAwarded} souls. ${soulDebtLine(res.after)}.${left ? ` ${left} pirate${left === 1 ? '' : 's'} still standing.` : ''}`,
        });
        if (crewCleared(S.pirates)) raidCleared();
      } else {
        patch({
          pirateHp: S.pirateHp, piratesLeft: left,
          message: `${move.label} hits ${characterName(pirate.id)} for ${best.res.damage} — health ${pirate.hp}/${pirate.maxHp}.`,
        });
      }
    };
    S.fight = S.attack;

    S.parry = () => {
      if (S.mode !== 'foot') return;
      S.parryUntil = performance.now() / 1000 + (S.skills.parryWindowMs || 350) / 1000;
      S.swingAt = performance.now() / 1000;
      S.swingMove = nextSwordMove(S.styleKey, 0, { parried: true });
      patch({ message: 'Guard up — parry window open. A blocked cut makes your next ATTACK the counter.' });
    };

    S.cycleStyle = () => {
      const idx = SWORD_STYLE_KEYS.indexOf(S.styleKey);
      S.styleKey = SWORD_STYLE_KEYS[(idx + 1) % SWORD_STYLE_KEYS.length];
      S.comboStep = 0;
      const style = SWORD_STYLES[S.styleKey];
      patch({ styleName: style.name, message: `${style.name} — ${style.blurb}` });
    };

    S.setCharacter = (characterId) => {
      S.characterId = characterId || null;
      const prof = styleForCharacter(S.characterId);
      S.styleKey = prof.styleKey;
      S.skills = prof.skills;
      S.signature = prof.signature;
      S.comboStep = 0;
      const pos = playerFig.position.clone();
      scene.remove(playerFig); disposeFigure(playerFig);
      playerFig = avatarFigure(loader, S.characterId, '#fbbf24', '#fde68a');
      playerFig.position.copy(pos);
      scene.add(playerFig);
      patch({
        styleName: prof.style.name,
        message: S.characterId
          ? `${characterName(S.characterId)} steps aboard — ${prof.style.name}, signature ${prof.signature}.`
          : `Native captain — ${prof.style.name}. Pick a character with the CHARACTER orb to bring their style.`,
      });
    };

    // Boarding (Merlin Dec 28): BOARD opens the DESTINATION MENU
    // first — pick a city (cargo course, pirate raids), FREE
    // ROAM (sail her yourself, pirates still come), or WALK DECK.
    // At the helm the orb steps back down to the deck.
    S.toggleHelm = () => {
      if (S.mode === 'helm') {
        S.mode = 'foot';
        S.aboard = 'own';
        S.playerPos.copy(myShip.position).add(new THREE.Vector3(0, deckYOf(S.shipClass), 0));
        patch({ mode: 'foot', aboard: 'own', boardMenu: false, message: 'Off the helm — walk her deck, grapple to another ship, or step ashore down the gangplank.' });
        return;
      }
      const d = Math.hypot(S.playerPos.x - myShip.position.x, S.playerPos.z - myShip.position.z);
      const verdict = boardingMenuVerdict({
        mode: S.mode, phase: S.phase, distanceM: d,
        deckRadiusM: deckRadiusOf(S.shipClass),
      });
      if (!verdict.ok) {
        patch({
          message: verdict.reason === 'raid'
            ? 'Pirates alongside — fight first, board after. ATTACK cuts, GRAPPLE takes you onto their deck.'
            : verdict.reason === 'on-speeder'
              ? 'Dismount the speeder first (SPEEDER orb), then board.'
              : 'Your ship is not here — walk to her at the dock and up the gangplank, or grapple aboard a nearer ship.',
        });
        return;
      }
      patch({
        boardMenu: true,
        message: `Aboard ${S.shipName}. Pick a destination city, FREE ROAM her yourself, or walk her deck.`,
      });
    };
    S.closeBoardMenu = () => patch({ boardMenu: false });
    S.walkDeck = () => {
      S.mode = 'foot';
      S.aboard = 'own';
      S.playerPos.copy(myShip.position).add(new THREE.Vector3(0, deckYOf(S.shipClass), 0));
      S.vy = 0; S.grounded = true;
      patch({ mode: 'foot', aboard: 'own', boardMenu: false, message: 'On your deck. Walk her, grapple to another ship, or BOARD again for the destination menu.' });
    };
    S.chooseDestination = (key) => {
      if (key === S.at && S.phase === 'docked') {
        patch({ message: `You are already at ${argonCityByKey(key).name}. Pick another city, or FREE ROAM.` });
        return;
      }
      S.dest = key;
      S.mode = 'helm';
      S.aboard = 'own';
      patch({ dest: key, mode: 'helm', aboard: 'own', boardMenu: false });
      S.sail();
    };
    S.chooseFreeRoam = () => S.freeRoam();

    // Speeder orb (Merlin Dec 28): hijack an enemy speeder in
    // reach (rider thrown off — over water he drowns for souls,
    // on land he stands and fights), mount yours, dismount, or
    // summon yours to your side.
    S.speederOrb = () => {
      if (S.mode === 'helm') {
        patch({ message: 'Leave the helm first — speeders are ridden on foot, sword in hand.' });
        return;
      }
      let enemy = null; let enemyD = Infinity;
      for (const es of S.enemySpeeders) {
        // Hijacked craft is the player's now; a thrown-off rider
        // still stands and fights until killed.
        if (es.hijacked && !(es.alive && !es.mounted)) continue;
        const d = Math.hypot(es.pos.x - S.playerPos.x, es.pos.z - S.playerPos.z);
        if (d < enemyD) { enemyD = d; enemy = es; }
      }
      const ownD = S.speederFig.visible
        ? Math.hypot(S.speederPos.x - S.playerPos.x, S.speederPos.z - S.playerPos.z)
        : Infinity;
      const verdict = speederOrbVerdict({
        mounted: S.mode === 'speeder', enemyDistanceM: enemyD, ownDistanceM: ownD,
      });
      if (verdict.action === 'dismount') {
        S.mode = 'foot';
        S.laserHeld = false;
        S.playerPos.set(
          S.speederPos.x + Math.cos(S.speederHeading + Math.PI / 2) * 6,
          S.speederPos.y, S.speederPos.z + Math.sin(S.speederHeading + Math.PI / 2) * 6,
        );
        S.vy = 0;
        patch({ mode: 'foot', speeder: 'mount', message: 'Off the speeder. She hovers where you left her — SPEEDER orb mounts again.' });
        return;
      }
      if (verdict.action === 'hijack' && enemy) {
        const wasAlive = enemy.alive;
        enemy.hijacked = true;
        enemy.mounted = false;
        // Rider thrown off beside the craft.
        const overLand = Math.hypot(enemy.pos.x, enemy.pos.z) < 2940;
        if (wasAlive && !overLand) {
          enemy.alive = false;
          enemy.rider.visible = false;
          const res = recordKillSouls(SPEEDER.riderSouls);
          patch({ message: `HIJACKED! The pirate goes over the side — +${SPEEDER.riderSouls} souls. ${soulDebtLine(res.after)}. The red speeder is yours.` });
        } else if (wasAlive) {
          enemy.rider.position.set(enemy.pos.x + 7, 0, enemy.pos.z + 7);
          patch({ message: 'HIJACKED! The pirate is thrown clear and on his feet, sword out — ride, or dismount and finish him for souls.' });
        } else {
          patch({ message: 'HIJACKED — the dead pirate\'s speeder is yours. Ride her anywhere, land or sea.' });
        }
        // The hijacked craft becomes your speeder (red sails law).
        if (S.speederFig.visible && S.speederFig !== enemy.fig) {
          scene.remove(S.speederFig); disposeFigure(S.speederFig);
        }
        S.speederFig = enemy.fig;
        S.speederHijacked = true;
        S.speederPos.copy(enemy.pos);
        S.speederHeading = enemy.heading;
        S.speederSpeed = 0;
        S.mode = 'speeder';
        S.aboard = 'land';
        patch({ mode: 'speeder', aboard: 'land', speeder: 'dismount', message: 'Riding her. LASERS orb fires where the camera looks — ships sink, no bars to read. SPEEDER orb dismounts.' });
        return;
      }
      if (verdict.action === 'mount') {
        S.mode = 'speeder';
        S.speederSpeed = 0;
        patch({ mode: 'speeder', speeder: 'dismount', message: 'On the speeder. Joystick drives where the camera looks — land, sea, decks, anywhere. LASERS orb is your secondary fire; SPEEDER orb dismounts.' });
        return;
      }
      // Summon: she drops in beside you, wherever you stand.
      const side = S.playerYaw + Math.PI / 2;
      S.speederPos.set(
        S.playerPos.x + Math.cos(side) * 9,
        S.playerPos.y + SPEEDER.hoverM,
        S.playerPos.z + Math.sin(side) * 9,
      );
      S.speederHeading = S.playerYaw;
      S.speederSpeed = 0;
      S.speederFig.visible = true;
      S.speederFig.position.copy(S.speederPos);
      patch({ speeder: 'mount', message: 'Speeder summoned to your side. SPEEDER orb mounts her — or hijack a red pirate speeder when one strays close.' });
    };

    // GRAPPLE onto another ship: nearest pirate / hauler /
    // captain inside the 200 m universal reach. You swing across
    // and land on her deck, free to fight, steal, or grapple back.
    S.grappleShip = () => {
      if (S.mode === 'speeder') {
        patch({ message: 'Dismount the speeder first — you grapple on foot, sword in hand.' });
        return;
      }
      if (S.mode === 'helm') {
        patch({ message: 'Leave the helm first — you grapple on foot, sword in hand.' });
        return;
      }
      const ships = [];
      if (pirateShip.visible) ships.push({ kind: 'pirate', name: S.crew ? S.crew.ship : 'Pirate ship', x: pirateShip.position.x, z: pirateShip.position.z, y: pirateShip.position.y, shipClass: 'transport' });
      npcs.forEach((npc, i) => {
        if (npc.fig.visible) ships.push({ kind: 'hauler', index: i, name: npc.spec.name, x: npc.fig.position.x, z: npc.fig.position.z, y: npc.fig.position.y, shipClass: 'transport' });
      });
      for (const [id, peer] of peers) {
        ships.push({ kind: 'peer', id, name: peer.state.name || 'Another captain', x: peer.fig.position.x, z: peer.fig.position.z, y: peer.fig.position.y, shipClass: peer.state.shipClass || 'transport' });
      }
      // Grappling back to your own ship is always allowed in reach.
      ships.push({ kind: 'own', name: S.shipName, x: myShip.position.x, z: myShip.position.z, y: myShip.position.y, shipClass: S.shipClass });
      const target = nearestGrappleShip(S.playerPos, ships);
      if (!target) {
        patch({ message: 'No ship inside grapple reach (200 m). Sail closer, or wait for a raid to come alongside.' });
        return;
      }
      if (target.kind === 'own' && S.aboard === 'own') {
        patch({ message: 'You are already on your own deck. Grapple throws you onto ANOTHER ship.' });
        return;
      }
      S.grappleAnim = {
        t: 0,
        from: S.playerPos.clone(),
        to: new THREE.Vector3(target.x, target.y + deckYOf(target.shipClass), target.z),
        kind: target.kind, index: target.index, name: target.name,
      };
      grappleLine.visible = true;
      patch({ message: `Grapple away — swinging onto ${target.name} (${Math.round(target.distanceM)} m).` });
    };
    S.grapple = S.grappleShip;

    S.steal = () => {
      const kind = S.aboard === 'pirate' ? 'pirate'
        : String(S.aboard).startsWith('hauler') ? 'hauler'
        : String(S.aboard).startsWith('peer') ? 'peer' : 'own';
      const verdict = canStealShip({ aboard: kind !== 'own' && S.aboard !== 'land', kind, pirates: S.pirates });
      if (!verdict.ok) {
        patch({
          message: verdict.reason === 'crew-aboard'
            ? 'Her crew still stands — clear every health bar, then she is yours.'
            : verdict.reason === 'captain-aboard'
              ? 'Another captain holds this helm — fight them on deck; stealing a crewed captain ship is not in this pass.'
              : 'Grapple aboard another ship first, then steal her.',
        });
        return;
      }
      if (kind === 'pirate') {
        const stolenName = S.crew.ship;
        S.shipClass = 'transport';
        S.shipName = stolenName;
        S.hull = SHIP_CLASSES.transport.hull;
        S.payMultiplier = 2;
        const pos = pirateShip.position.clone();
        scene.remove(myShip); disposeFigure(myShip);
        myShip = shipFigure(loader, '#ef4444', { pirate: true, shipClass: 'transport' });
        myShip.position.copy(pos);
        scene.add(myShip);
        pirateShip.visible = false;
        grappleLine.visible = false;
        for (const pirate of S.pirates) { scene.remove(pirate.fig); disposeFigure(pirate.fig); }
        S.pirates = [];
        S.raidWaves.shift();
        S.phase = 'free';
        S.nextRaidAt = performance.now() / 1000 + FREE_ROAM_RAID.thenEveryS;
        S.mode = 'helm';
        S.aboard = 'own';
        S.heading = -myShip.rotation.y;
        patch({
          phase: 'free', mode: 'helm', aboard: 'own', pirate: null,
          shipClass: 'transport', hull: S.hull, shipName: stolenName,
          piratesLeft: 0, canSteal: false,
          message: `${stolenName} is YOURS now — red sails and all. Cargo aboard pays double delivered to ${S.cargoDest ? argonCityByKey(S.cargoDest).name : 'port'}. Sail her free, dock to collect.`,
        });
        return;
      }
      // Hauler: helm unguarded.
      const idx = Number(String(S.aboard).split(':')[1]);
      const npc = npcs[idx];
      const stolenName = npc ? npc.spec.name : 'Hauler';
      S.shipClass = 'transport';
      S.shipName = stolenName;
      S.hull = SHIP_CLASSES.transport.hull;
      const pos = npc ? npc.fig.position.clone() : S.playerPos.clone();
      scene.remove(myShip); disposeFigure(myShip);
      myShip = shipFigure(loader, npc ? npc.spec.accent : '#fbbf24', { shipClass: 'transport' });
      myShip.position.copy(pos);
      scene.add(myShip);
      if (npc) { npc.sunkUntil = performance.now() / 1000 + 20; npc.t = 0; npc.dir = 1; npc.hull = NPC_HULL; }
      S.phase = 'free';
      S.nextRaidAt = performance.now() / 1000 + FREE_ROAM_RAID.thenEveryS;
      S.mode = 'helm';
      S.aboard = 'own';
      S.heading = -myShip.rotation.y;
      patch({
        phase: 'free', mode: 'helm', aboard: 'own', shipClass: 'transport',
        hull: S.hull, shipName: stolenName, canSteal: false,
        message: `You took ${stolenName} right off her route — she is yours. Her owners will send another hull down the lane soon enough.`,
      });
    };

    S.setMove = (x, y) => { S.moveInput = { x, y }; };
    S.jump = () => {
      if (S.mode === 'foot' && S.grounded) { S.vy = 15; S.grounded = false; }
      if (S.mode === 'speeder') S.speederHop = 9; // speeder hop over a rail/wave
    };
    S.toggleView = () => {
      S.viewMode = S.viewMode === 'first' ? 'third' : 'first';
      patch({ viewMode: S.viewMode });
    };
    S.onGrappleEvent = (type) => {
      if (String(type).endsWith('grapple-fire')) S.grappleShip();
    };

    // The vehicle gun. Smaller ships only, ammunition unlimited.
    S.fire = () => {
      if (S.shipClass !== 'gunship') {
        patch({ message: 'The big transport carries cargo, not a gun. Your sword is the weapon on deck; swap to the gunship at a dock for the vehicle gun.' });
        return;
      }
      const now = performance.now();
      if (now - S.lastShot < SHIP_GUN.cooldownMs) return;
      S.lastShot = now;
      // Turret gun aims where the camera looks (true direction),
      // not only over the bow.
      const dir = new THREE.Vector3(
        -Math.sin(S.camTarget.yaw), Math.sin(S.camTarget.pitch) * 0.6,
        -Math.cos(S.camTarget.yaw),
      ).normalize();
      const origin = myShip.position.clone().addScaledVector(dir, 16);
      origin.y += 9;
      spawnTracer(origin, dir, S.pilot, { kind: 'gun' });
      broadcast('shot', {
        x: origin.x, y: origin.y, z: origin.z,
        dx: dir.x, dy: dir.y, dz: dir.z, kind: 'gun',
      });
      if (myShip.userData.turret) {
        myShip.userData.turret.rotation.y = -Math.atan2(dir.z, dir.x) + myShip.rotation.y;
      }
    };

    // Universal user-look (Merlin Dec 28, Skyscraper template):
    // swipe look owns exactly its pointerId — the joystick finger
    // and orb fingers never rotate the camera and it never
    // cancels them (the old drag tracked ANY window pointer, so
    // steering with the joystick spun the view). Yaw/pitch are
    // user-owned and PERSISTENT: release never recenters, on
    // foot, at the helm, or on the speeder.
    const lookOwner = createPointerOwner();
    let lookLast = null;
    const onDown = (e) => {
      if (!lookOwner.claim(e.pointerId)) return;
      lookLast = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      if (!lookLast || !lookOwner.owns(e.pointerId)) return;
      const dx = e.clientX - lookLast.x;
      const dy = e.clientY - lookLast.y;
      lookLast = { x: e.clientX, y: e.clientY };
      S.camTarget = dragCamera(S.camTarget, dx, dy, mount.clientWidth || window.innerWidth);
    };
    const onUp = (e) => {
      if (lookOwner.release(e.pointerId)) lookLast = null;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    const keys = {};
    const onKey = (e) => {
      keys[e.key.toLowerCase()] = true;
      if (e.key === ' ') { e.preventDefault(); if (S.mode === 'foot') S.jump(); }
      if (e.key.toLowerCase() === 'f') S.attack();
      if (e.key.toLowerCase() === 'g') S.grappleShip();
      if (e.key.toLowerCase() === 'e') S.toggleHelm();
      if (e.key.toLowerCase() === 'q') S.parry();
      if (e.key.toLowerCase() === 'l') S.speederLasers();
    };
    const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('keydown', onKey);

    const clock = new THREE.Clock();
    let raf = 0;
    let etaTick = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;
      const nowS = performance.now() / 1000;
      const speedFactor = nowS < S.slowUntil ? ROUTE_HIT_LAW.speedFactor : 1;
      // Water graphics MOVE: sea and overlay flow against each
      // other, wake streams astern while under way.
      {
        const so = waterOffset(WATER_FLOW.sea, time);
        if (seaMat.map) seaMat.map.offset.set(so.x, so.y);
        const oo = waterOffset(WATER_FLOW.overlay, time);
        if (seaOverlayMat.map) seaOverlayMat.map.offset.set(oo.x, oo.y);
        const wo = waterOffset(WATER_FLOW.wake, time);
        if (wakeMat.map) wakeMat.map.offset.set(wo.x, wo.y);
        const moving = S.phase === 'sailing' || S.phase === 'raid'
          || (S.phase === 'free' && Math.abs(S.helmThrottle) > 0.08);
        wakeMat.opacity += ((moving ? 0.5 : 0) - wakeMat.opacity) * Math.min(1, dt * 2);
        wake.position.set(
          myShip.position.x - Math.cos(S.heading) * 78,
          Math.max(-1.7, myShip.position.y - 9),
          myShip.position.z - Math.sin(S.heading) * 78,
        );
        wake.rotation.z = -S.heading + Math.PI / 2;
      }

      for (const c of creatures) {
        c.turn -= dt;
        if (c.turn <= 0) { c.heading += (Math.random() - 0.5) * 1.6; c.turn = 2 + Math.random() * 4; }
        c.fig.position.x += Math.cos(c.heading) * c.spec.speed * 2.4 * dt;
        c.fig.position.z += Math.sin(c.heading) * c.spec.speed * 2.4 * dt;
        if (Math.hypot(c.fig.position.x, c.fig.position.z) > 2750) c.heading += Math.PI;
        c.fig.rotation.y = -c.heading;
        c.fig.position.y = c.spec.key === 'slimer'
          ? 18 + Math.sin(time * 2 + c.heading) * 3
          : Math.abs(Math.sin(time * 6 + c.heading)) * 0.8;
      }

      // NPC haulers run their routes; hits slow them and knock
      // them off line, sinking sends them back to port to run again.
      for (const npc of npcs) {
        if (nowS < npc.sunkUntil) {
          // Sinking: she goes down by the bow, listing hard, then
          // is gone until her owners send another hull. Internal
          // health only — no bar ever showed the damage coming.
          const down = npc.sinkStart ? (nowS - npc.sinkStart) / SHIP_SINK.sinkSeconds : 1;
          npc.fig.visible = down < 1;
          if (npc.fig.visible) {
            npc.fig.position.y -= dt * 7;
            npc.fig.rotation.z += dt * 0.22;
            npc.fig.rotation.x += dt * 0.1;
          }
          continue;
        }
        if (npc.sinkStart) { // respawn fresh on her route
          npc.sinkStart = 0; npc.hull = npc.maxHull;
          npc.t = 0; npc.dir = 1; npc.fig.rotation.x = 0;
        }
        npc.fig.visible = true;
        const a = dockPos(npc.spec.from); const b = dockPos(npc.spec.to);
        const secs = voyageSeconds(npc.spec.from, npc.spec.to, 'transport');
        const f = nowS < npc.slowUntil ? ROUTE_HIT_LAW.speedFactor : 1;
        npc.t += (dt / secs) * f * npc.dir;
        if (npc.t >= 1) { npc.t = 1; npc.dir = -1; }
        if (npc.t <= 0) { npc.t = 0; npc.dir = 1; }
        const pos = a.clone().lerp(b, npc.t);
        pos.y += Math.sin(time * 1.3 + npc.t * 9) * 1.6; // sail the water, not 120 m over it (boardable)
        npc.drift.multiplyScalar(Math.max(0, 1 - dt * 0.08));
        npc.fig.position.copy(pos).add(npc.drift);
        const dirSign = npc.dir;
        npc.fig.rotation.y = -Math.atan2((b.z - a.z) * dirSign, (b.x - a.x) * dirSign);
        npc.fig.rotation.z = Math.sin(time * 1.1 + npc.t * 7) * 0.04 + shipListAngle(npc.hull, npc.maxHull);
      }

      // Other captains in the open lobby.
      for (const [id, peer] of peers) {
        if (Date.now() - peer.seenAt > 12000) {
          scene.remove(peer.fig); disposeFigure(peer.fig);
          if (peer.avatar) { scene.remove(peer.avatar); disposeFigure(peer.avatar); }
          peers.delete(id);
          patch({ peers: peers.size });
          continue;
        }
        const target = new THREE.Vector3(peer.state.x, peer.state.y, peer.state.z);
        peer.fig.position.lerp(target, Math.min(1, dt * 5));
        peer.fig.rotation.y = peer.state.rotY || 0;
        if (peer.avatar && Number.isFinite(peer.state.px)) {
          peer.avatar.position.lerp(
            new THREE.Vector3(peer.state.px, peer.state.py, peer.state.pz),
            Math.min(1, dt * 8),
          );
          peer.avatar.rotation.y = -(peer.state.pyaw || 0) + Math.PI / 2;
          if (peer.bar && Number.isFinite(peer.state.hp)) {
            peer.bar.userData.draw(peer.state.hp, FIGHT_LAW.playerHealth);
          }
        }
      }

      // Projectiles: only my shots resolve hits on my screen;
      // a hit on another captain is broadcast and they apply it.
      // Ship hits land on INTERNAL hull (sink at zero, no bar, no
      // number); rider/pirate hits land on their own health bars.
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        let dead = p.life <= 0;
        if (!dead && p.owner === S.pilot) {
          const at = p.mesh.position;
          // NPC haulers.
          for (const npc of npcs) {
            if (!npc.fig.visible || npc.sinkStart) continue;
            if (at.distanceTo(npc.fig.position) < 46) {
              const out = applyShipDamage(npc.hull, p.damageShip, npc.maxHull);
              npc.hull = out.hull;
              npc.slowUntil = nowS + ROUTE_HIT_LAW.slowSeconds;
              npc.drift.add(new THREE.Vector3(
                (Math.random() - 0.5) * ROUTE_HIT_LAW.driftM * 2, 0,
                (Math.random() - 0.5) * ROUTE_HIT_LAW.driftM * 2,
              ));
              dead = true;
              if (out.sunk) {
                npc.sinkStart = nowS;
                npc.sunkUntil = nowS + SHIP_SINK.sinkSeconds + SHIP_SINK.respawnSeconds;
                patch({ message: `${npc.spec.name} is going down in a shower of cargo. Her owners will send another hull down the lane soon enough.` });
              } else {
                patch({ message: `Hit ${npc.spec.name} — she is ${out.words}, slowed and knocked off her route.` });
              }
              break;
            }
          }
          // Pirate raid ship.
          if (!dead && pirateShip.visible && S.phase === 'raid'
            && at.distanceTo(pirateShip.position) < 52) {
            const out = applyShipDamage(S.pirateHull, p.damageShip, S.pirateMaxHull);
            S.pirateHull = out.hull;
            dead = true;
            if (out.sunk) sinkPirateShip();
            else patch({ message: `${S.crew ? S.crew.ship : 'The pirate ship'} takes it in the hull — she is ${out.words}.` });
          }
          // Enemy speeder riders (their bar, their souls).
          if (!dead) {
            for (const es of S.enemySpeeders) {
              if (es.hijacked || !es.alive || !es.rider.visible) continue;
              if (at.distanceTo(es.rider.position) < 9) {
                es.hp = Math.max(0, es.hp - p.damagePerson);
                es.swingAt = nowS;
                es.bar.userData.draw(es.hp, es.maxHp);
                dead = true;
                if (es.hp <= 0) {
                  es.alive = false;
                  es.mounted = false;
                  es.rider.visible = false;
                  const res = recordKillSouls(SPEEDER.riderSouls);
                  patch({ message: `Lasers drop the speeder pirate — +${SPEEDER.riderSouls} souls. ${soulDebtLine(res.after)}. His speeder is yours: SPEEDER orb hijacks her.` });
                } else {
                  patch({ message: `Laser hit on the speeder pirate — health ${es.hp}/${es.maxHp}.` });
                }
                break;
              }
            }
          }
          // Pirates on deck.
          if (!dead) {
            for (const pirate of S.pirates) {
              if (!pirate.alive || !pirate.fig.visible) continue;
              if (at.distanceTo(pirate.fig.position) < 9) {
                const out = damagePirate(pirate, p.damagePerson);
                Object.assign(pirate, out.pirate);
                pirate.bar.userData.draw(pirate.hp, pirate.maxHp);
                dead = true;
                S.pirateHp = S.pirates.reduce((n, x) => n + x.hp, 0);
                const left = S.pirates.filter((x) => x.alive).length;
                if (out.killed) {
                  pirate.fig.visible = false;
                  const res = recordKillSouls(out.soulsAwarded);
                  patch({
                    pirateHp: S.pirateHp, piratesLeft: left,
                    message: `Lasers kill ${characterName(pirate.id)} — +${out.soulsAwarded} souls. ${soulDebtLine(res.after)}.${left ? ` ${left} pirate${left === 1 ? '' : 's'} still standing.` : ''}`,
                  });
                  if (crewCleared(S.pirates)) raidCleared();
                } else {
                  patch({
                    pirateHp: S.pirateHp, piratesLeft: left,
                    message: `Laser hit on ${characterName(pirate.id)} — health ${pirate.hp}/${pirate.maxHp}.`,
                  });
                }
                break;
              }
            }
          }
          // Peer captains: ship hull + avatar, applied their side.
          if (!dead) {
            for (const [id, peer] of peers) {
              if (peer.avatar && at.distanceTo(peer.avatar.position) < 9) {
                broadcast('sword-hit', {
                  target: id, fromName: myName(),
                  damage: p.damagePerson,
                  moveLabel: p.kind === 'laser' ? 'speeder lasers' : 'vehicle gun',
                });
                dead = true;
                patch({ message: `Hit ${peer.state.name || 'another captain'} — that one stung.` });
                break;
              }
              if (at.distanceTo(peer.fig.position) < 46) {
                broadcast('hit', { target: id, fromName: myName(), damage: p.damageShip });
                dead = true;
                patch({ message: `Hit ${peer.state.name || 'another captain'} — their route just got messy.` });
                break;
              }
            }
          }
        }
        if (dead) {
          scene.remove(p.mesh);
          if (p.kind !== 'laser') p.mesh.geometry.dispose();
          projectiles.splice(i, 1);
        }
      }

      // Hold LASERS: keep firing on the cooldown while held.
      if (S.laserHeld && S.mode === 'speeder') S.speederLasers();

      if (S.phase === 'sailing') {
        S.t += (dt / S.seconds) * speedFactor;
        const t = Math.min(S.t, 1);
        const pos = S.from.clone().lerp(S.to, t);
        pos.y += Math.sin(time * 1.4) * 1.6; // on the water the whole crossing
        S.drift.multiplyScalar(Math.max(0, 1 - dt * 0.08));
        myShip.position.copy(pos).add(S.drift);
        S.heading = Math.atan2(S.to.z - S.from.z, S.to.x - S.from.x);
        myShip.rotation.y = -S.heading;
        myShip.rotation.z = Math.sin(time * 1.1) * 0.04;
        etaTick += dt;
        if (etaTick > 1) {
          etaTick = 0;
          patch({ eta: Math.max(0, Math.round((1 - t) * S.seconds / speedFactor)) });
        }
        if (S.raidWaves.length && t >= S.raidWaves[0]) {
          startRaid();
        } else if (t >= 1) {
          const fromKey = S.at; const toKey = S.dest;
          const mult = S.payMultiplier || 1;
          const res = recordCargoPay(fromKey, toKey, mult);
          S.at = toKey;
          const keys = ARGON_CITIES.map((c) => c.key).filter((k) => k !== S.at);
          S.dest = keys[0];
          S.phase = 'docked';
          S.hull = SHIP_CLASSES[S.shipClass].hull;
          S.payMultiplier = 1;
          myShip.position.copy(dockPos(S.at));
          patch({
            phase: 'docked', at: S.at, dest: S.dest, hull: S.hull, eta: 0,
            message: `Cargo delivered to ${argonCityByKey(toKey).name} — paid ${res.paid} souls${mult > 1 ? ' (double, for fighting on their deck)' : ''}. ${soulDebtLine(res.after)}.`,
          });
        }
      } else if (S.phase === 'raid') {
        // At the helm you can still drive/fight your ship through
        // the raid; on foot she holds station while you fight.
        if (S.mode === 'helm') {
          // Camera-true helm: stick points the course where the
          // camera looks; the ship swings to it, never the reverse.
          const drive = cameraTrueDrive(S.camTarget.yaw, S.moveInput, { speed: 1 });
          S.helmThrottle = drive ? drive.throttle : 0;
          if (drive) S.heading = turnCraftToward(S.heading, drive.heading, dt, 0.55);
          const spd = SHIP_CLASSES[S.shipClass].speedMps * speedFactor * S.helmThrottle;
          myShip.position.x += Math.cos(S.heading) * spd * dt;
          myShip.position.z += Math.sin(S.heading) * spd * dt;
          myShip.rotation.y = -S.heading;
        }
        myShip.rotation.z = Math.sin(time * 1.1) * 0.04;
        const side = new THREE.Vector3(Math.sin(myShip.rotation.y), 0, Math.cos(myShip.rotation.y));
        pirateShip.position.copy(myShip.position).addScaledVector(side, 78);
        pirateShip.position.y = myShip.position.y + Math.sin(time * 1.7) * 2;
        pirateShip.rotation.y = myShip.rotation.y;
        pirateShip.rotation.z = Math.sin(time * 1.3) * 0.05 + shipListAngle(S.pirateHull, S.pirateMaxHull);
        const pts = grappleGeo.attributes.position;
        pts.setXYZ(0, S.playerPos.x, S.playerPos.y + 6, S.playerPos.z);
        pts.setXYZ(1, pirateShip.position.x, pirateShip.position.y + 36, pirateShip.position.z);
        pts.needsUpdate = true;
      } else if (S.phase === 'free') {
        // Pirates raid free roam too (Merlin Dec 28): first crew
        // shortly after taking the helm, then on a slower drum.
        if (S.nextRaidAt && nowS >= S.nextRaidAt && S.mode === 'helm') {
          S.raidReturn = 'free';
          S.voyage += 1;
          S.cargoFrom = S.at; S.cargoDest = S.dest;
          startRaid();
        }
        // Helm free-sail, any ship: camera-true course (stick up
        // sails where the camera looks, ship swings to the course).
        if (S.mode === 'helm') {
          const kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
          const ky = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
          const drive = cameraTrueDrive(S.camTarget.yaw, {
            x: (S.moveInput.x || 0) + kx, y: (S.moveInput.y || 0) + ky,
          }, { speed: 1 });
          S.helmThrottle = drive ? drive.throttle : 0;
          if (drive) S.heading = turnCraftToward(S.heading, drive.heading, dt, 0.55);
        }
        const speed = SHIP_CLASSES[S.shipClass].speedMps * speedFactor * (S.mode === 'helm' ? S.helmThrottle : 0);
        myShip.position.x += Math.cos(S.heading) * speed * dt;
        myShip.position.z += Math.sin(S.heading) * speed * dt;
        myShip.position.y += ((9 + Math.sin(time * 1.5) * 1.8) - myShip.position.y) * Math.min(1, dt * 1.5);
        S.drift.multiplyScalar(Math.max(0, 1 - dt * 0.2));
        myShip.position.addScaledVector(S.drift, dt * 0.4);
        myShip.rotation.y = -S.heading;
        myShip.rotation.z = Math.sin(time * 1.6) * 0.06;
      } else if (S.phase === 'docked') {
        myShip.position.y = 8 + Math.sin(time * 1.2) * 1.6;
        myShip.rotation.z = Math.sin(time * 1.2) * 0.03;
        S.heading = -myShip.rotation.y;
      }
      // Damage list: she rolls harder as her internal hull fails.
      // Visible damage, never a health bar.
      myShip.rotation.z += shipListAngle(S.hull, SHIP_CLASSES[S.shipClass].hull);

      // --- On foot: free roam land + decks, carried by your ship --
      const shipDelta = myShip.position.clone().sub(S.lastShipPos);
      S.lastShipPos.copy(myShip.position);
      if (S.mode === 'helm') {
        S.playerPos.copy(myShip.position);
        S.playerPos.y = myShip.position.y + deckYOf(S.shipClass);
        S.playerYaw = S.heading;
        S.aboard = 'own';
      } else if (S.grappleAnim) {
        const g = S.grappleAnim;
        g.t += dt / 0.85;
        const t = Math.min(1, g.t);
        S.playerPos.lerpVectors(g.from, g.to, t);
        S.playerPos.y += Math.sin(t * Math.PI) * 16;
        const pts = grappleGeo.attributes.position;
        pts.setXYZ(0, S.playerPos.x, S.playerPos.y + 6, S.playerPos.z);
        pts.setXYZ(1, g.to.x, g.to.y + 22, g.to.z);
        pts.needsUpdate = true;
        if (t >= 1) {
          S.aboard = g.kind === 'hauler' ? `hauler:${g.index}`
            : g.kind === 'peer' ? 'peer' : g.kind;
          S.deck = S.aboard === 'pirate' ? 'theirs' : 'own';
          if (S.aboard === 'pirate') S.payMultiplier = 2;
          S.vy = 0; S.grounded = true;
          patch({
            aboard: S.aboard, deck: S.deck,
            canSteal: canStealShip({ aboard: true, kind: g.kind, pirates: S.pirates }).ok,
            message: g.kind === 'pirate'
              ? `On their deck — double cargo pay, and clear the crew to STEAL ${g.name}. Mind the rail.`
              : g.kind === 'hauler'
                ? `Aboard ${g.name}. Her helm is unguarded — STEAL her from the REALM orb, or grapple back.`
                : g.kind === 'peer'
                  ? `Aboard ${g.name}'s ship. Sword work is live — ATTACK cuts, PARRY guards.`
                  : 'Back on your own deck.',
          });
          S.grappleAnim = null;
          if (S.phase !== 'raid') grappleLine.visible = false;
        }
      } else if (S.mode === 'speeder') {
        // Speeder drive, CAMERA-TRUE (Dec 28 camera fix): stick
        // up rides where the camera looks, right rides right of
        // view — at any look angle. The speeder heading eases to
        // the travel direction; the camera never chases it, so
        // there is nothing to fight. Hover follows land/sea/deck,
        // buildings stay solid, JUMP hops.
        const kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
        const ky = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
        const ix = Math.max(-1, Math.min(1, (S.moveInput.x || 0) + kx));
        const drive = cameraTrueDrive(S.camTarget.yaw, {
          x: ix, y: Math.max(-1, Math.min(1, (S.moveInput.y || 0) + ky)),
        }, { speed: SPEEDER.speedMps });
        const targetSpeed = drive ? drive.speed : 0;
        if (drive) {
          S.speederHeading = turnCraftToward(S.speederHeading, drive.heading, dt, 2.6);
        }
        S.speederSpeed += (targetSpeed - S.speederSpeed) * Math.min(1, dt * 2.2);
        // Travel along the TRUE stick direction while the nose
        // swings to it — no sideways slide, no reversed stick.
        if (drive && drive.speed > 0.01) {
          const k = S.speederSpeed / drive.speed;
          S.speederPos.x += drive.vx * k * dt;
          S.speederPos.z += drive.vz * k * dt;
        }
        const pushed = pushOutOfColliders(S.speederPos, colliders, 3.4);
        S.speederPos.x = pushed.x; S.speederPos.z = pushed.z;
        let hoverGround = Math.hypot(S.speederPos.x, S.speederPos.z) < 2940 ? 0 : -2.5;
        const ownGround = shipGroundAt(S.speederPos, {
          x: myShip.position.x, y: myShip.position.y, z: myShip.position.z,
          rotY: myShip.rotation.y, scale: SHIP_CLASSES[S.shipClass].scale, plankFootY: 0,
        });
        if (ownGround && ownGround.kind === 'deck') hoverGround = Math.max(hoverGround, ownGround.y);
        S.speederHop = Math.max(0, (S.speederHop || 0) - dt * 16);
        const hoverY = hoverGround + SPEEDER.hoverM + (S.speederHop || 0);
        S.speederPos.y += (hoverY - S.speederPos.y) * Math.min(1, dt * 4);
        S.speederFig.position.copy(S.speederPos);
        S.speederFig.rotation.y = -S.speederHeading;
        S.speederFig.rotation.z = -ix * 0.28;
        S.playerPos.copy(S.speederPos);
        S.playerPos.y = S.speederPos.y + 3.4;
        S.playerYaw = S.speederHeading;
        S.grounded = true;
      } else {
        // Carried by the deck under you.
        if (S.aboard === 'own') S.playerPos.add(shipDelta);
        if (S.aboard === 'pirate' && pirateShip.visible) {
          S.playerPos.add(pirateShip.position.clone().sub(S.aboardShipPos));
        }
        if (String(S.aboard).startsWith('hauler')) {
          const npc = npcs[Number(String(S.aboard).split(':')[1])];
          if (npc) S.playerPos.add(npc.fig.position.clone().sub(S.aboardShipPos));
        }
        const kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
        const ky = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
        const ix = (S.moveInput.x || 0) + kx;
        const iy = (S.moveInput.y || 0) + ky;
        const mag = Math.min(1, Math.hypot(ix, iy));
        if (mag > 0.08) {
          // Camera-relative TRUE directions (camera-law): stick
          // up runs where the camera looks, right runs right of
          // view; heading eases to travel, camera never chases.
          const sprint = mag > 0.92 ? 1.9 : 1;
          const speed = 15 * (S.skills.moveSpeedMult || 1) * sprint;
          const mv = cameraRelativeMove(S.camTarget.yaw, { x: ix, y: iy }, { speed });
          if (mv) {
            S.playerPos.x += mv.vx * dt;
            S.playerPos.z += mv.vz * dt;
            S.playerYaw = turnHeadingToward(S.playerYaw, Math.atan2(mv.vz, mv.vx), dt, 11);
            S.walkPhase += dt * mv.speed * sprint * 0.55;
          }
        }
        // SOLID buildings/landmarks/trees: push out, slide along.
        {
          const pushed = pushOutOfColliders(S.playerPos, colliders, 1.7);
          S.playerPos.x = pushed.x; S.playerPos.z = pushed.z;
        }
        // Ships: true deck rectangle + gangplank ground, hull
        // solid from outside. Boardable ON FOOT from the dock.
        const shipList = [{
          kind: 'own', x: myShip.position.x, y: myShip.position.y, z: myShip.position.z,
          rotY: myShip.rotation.y, scale: SHIP_CLASSES[S.shipClass].scale, plankFootY: 0,
        }];
        if (pirateShip.visible) shipList.push({
          kind: 'pirate', x: pirateShip.position.x, y: pirateShip.position.y, z: pirateShip.position.z,
          rotY: pirateShip.rotation.y, scale: SHIP_CLASSES.transport.scale, plankFootY: -2.5,
        });
        npcs.forEach((npc, i) => {
          if (npc.fig.visible) shipList.push({
            kind: `hauler:${i}`, x: npc.fig.position.x, y: npc.fig.position.y, z: npc.fig.position.z,
            rotY: npc.fig.rotation.y, scale: SHIP_CLASSES.transport.scale, plankFootY: -2.5,
          });
        });
        for (const peer of peers.values()) shipList.push({
          kind: 'peer', x: peer.fig.position.x, y: peer.fig.position.y, z: peer.fig.position.z,
          rotY: peer.fig.rotation.y,
          scale: (SHIP_CLASSES[peer.state.shipClass] || SHIP_CLASSES.transport).scale, plankFootY: -2.5,
        });
        let groundY = 0;
        let onDeck = null;
        for (const ship of shipList) {
          const hullPush = pushOutOfHull(S.playerPos, ship, 1.7);
          if (hullPush.pushed) { S.playerPos.x = hullPush.x; S.playerPos.z = hullPush.z; }
          const g = shipGroundAt(S.playerPos, ship);
          if (!g) continue;
          const reach = g.kind === 'plank' ? 5 : 8;
          if (S.playerPos.y >= g.y - reach && g.y > groundY) {
            groundY = g.y;
            onDeck = g.kind === 'deck' ? ship.kind : (S.aboard === ship.kind ? ship.kind : 'land');
            if (g.kind === 'deck') {
              // Masts solid on deck.
              for (const mx of [-6, 0, 6]) {
                const mast = shipWorld({ lx: mx * ship.scale, lz: 0 }, ship);
                const dx = S.playerPos.x - mast.x; const dz = S.playerPos.z - mast.z;
                const d = Math.hypot(dx, dz); const min = 1.4 * ship.scale;
                if (d < min && d > 0.001) {
                  S.playerPos.x = mast.x + (dx / d) * min;
                  S.playerPos.z = mast.z + (dz / d) * min;
                }
              }
            }
          }
        }
        const overLand = Math.hypot(S.playerPos.x, S.playerPos.z) < 2940;
        if (!onDeck && !overLand) groundY = -2.5;
        if (onDeck === 'land' && !overLand) groundY = Math.max(groundY, -2.5);
        S.vy -= 34 * dt;
        S.playerPos.y += S.vy * dt;
        if (S.playerPos.y <= groundY) {
          S.playerPos.y = groundY;
          S.vy = 0;
          S.grounded = true;
          const nextAboard = onDeck || 'land';
          if (nextAboard !== S.aboard) {
            S.aboard = nextAboard;
            patch({ aboard: nextAboard });
          }
        } else {
          S.grounded = false;
        }
        if (S.playerPos.y < -1.5 && !overLand && !onDeck) {
          fallOverboard('Into the sea you went');
        }
      }
      if (pirateShip.visible) S.aboardShipPos.copy(
        String(S.aboard).startsWith('hauler')
          ? (npcs[Number(String(S.aboard).split(':')[1])]?.fig.position || pirateShip.position)
          : pirateShip.position,
      );
      else if (String(S.aboard).startsWith('hauler')) {
        const npc = npcs[Number(String(S.aboard).split(':')[1])];
        if (npc) S.aboardShipPos.copy(npc.fig.position);
      }

      // --- Pirate speeders: patrol, riders fight, hijackable ---
      for (const es of S.enemySpeeders) {
        if (es.hijacked) continue;
        if (es.mounted && es.alive) {
          const a = time * es.speed + es.phase;
          const cx = es.index === 0 ? dockPos(S.at).x : es.centre.x;
          const cz = es.index === 0 ? dockPos(S.at).z : es.centre.z;
          es.pos.set(
            cx + Math.cos(a) * es.radius,
            SPEEDER.hoverM + Math.sin(time * 2 + es.phase) * 0.8,
            cz + Math.sin(a) * es.radius,
          );
          es.heading = Math.atan2(
            Math.cos(a) * Math.sign(es.speed), -Math.sin(a) * Math.sign(es.speed),
          );
          es.fig.position.copy(es.pos);
          es.fig.rotation.y = -es.heading;
          es.rider.position.copy(es.pos);
          es.rider.position.y = es.pos.y + 3.4;
          es.rider.rotation.y = -es.heading + Math.PI / 2;
        } else if (es.alive) {
          // Thrown off on land: stands, chases, cuts (killable).
          if (!es.hijacked) es.fig.position.copy(es.pos);
          const toP = S.playerPos.clone().sub(es.rider.position);
          const distP = Math.hypot(toP.x, toP.z);
          if (distP < 110 && distP > 5.2 && S.mode === 'foot') {
            es.rider.position.x += (toP.x / distP) * 10 * dt;
            es.rider.position.z += (toP.z / distP) * 10 * dt;
            es.rider.rotation.y = -Math.atan2(toP.z, toP.x) + Math.PI / 2;
          }
          es.rider.position.y = 0;
          if (distP < 6.4 && nowS > es.attackAt && S.mode === 'foot') {
            es.attackAt = nowS + 1.5;
            es.swingAt = nowS;
            takeSwordHit('Speeder pirate', PIRATE_HIT_DAMAGE, 'deck cutlass');
          }
        } else {
          // Rider dead: craft hovers empty, waiting to be hijacked.
          es.fig.position.copy(es.pos);
          es.fig.position.y = es.pos.y + Math.sin(time * 1.6 + es.phase) * 0.5;
        }
        const parts = es.rider.userData.parts;
        if (parts && es.alive) {
          const pose = swordOperatorPose({ characterId: null, weaponClass: 'blade', styleKey: 'cutlass-boarding', step: 0, ageS: nowS - es.swingAt });
          parts.armR.rotation.z = 0.32 - pose.arm.rz * 0.5;
          parts.armR.rotation.x = -pose.arm.rx * 0.75;
          parts.legL.rotation.x = es.mounted ? -1.15 : Math.sin(time * 7) * 0.5;
          parts.legR.rotation.x = es.mounted ? -1.15 : -Math.sin(time * 7) * 0.5;
        }
      }

      // --- Pirates: individual health, converge, cut on tempo ---
      for (const pirate of S.pirates) {
        if (!pirate.alive) continue;
        const anchor = pirate.boarded ? myShip.position : pirateShip.position;
        const home = anchor.clone().add(pirate.local);
        home.y = anchor.y + deckYOf('transport');
        // Cross to the player's ship if the player stays home;
        // converge on the player wherever the fight is.
        const toPlayer = S.playerPos.clone().sub(pirate.fig.position);
        const distP = Math.hypot(toPlayer.x, toPlayer.z);
        if (!pirate.boarded && S.aboard === 'own' && S.phase === 'raid') {
          pirate.crossT += dt;
          if (pirate.crossT > 3 + pirate.slot * 1.5) pirate.boarded = true;
        }
        if (S.aboard === 'pirate') pirate.boarded = false;
        const prof = pirate.prof;
        const pace = prof.temperament ? prof.temperament.pace : 0.5;
        const speed = 7 + pace * 6;
        let target = home;
        if (distP < 90 && Math.abs(S.playerPos.y - pirate.fig.position.y) < 22) {
          target = S.playerPos.clone();
          target.y = pirate.fig.position.y;
        }
        const toT = target.clone().sub(pirate.fig.position);
        const distT = Math.hypot(toT.x, toT.z);
        if (distT > 5.2) {
          pirate.fig.position.x += (toT.x / distT) * speed * dt;
          pirate.fig.position.z += (toT.z / distT) * speed * dt;
          pirate.fig.rotation.y = -Math.atan2(toT.z, toT.x) + Math.PI / 2;
        }
        pirate.fig.position.y += ((anchor.y + deckYOf('transport')) - pirate.fig.position.y) * Math.min(1, dt * 3);
        // Keep local anchor in step for knockback bookkeeping.
        pirate.local.set(
          pirate.fig.position.x - anchor.x, 0, pirate.fig.position.z - anchor.z,
        );
        if (distP < 6.4 && nowS > pirate.attackAt && S.mode === 'foot') {
          pirate.attackAt = nowS + 1.7 - pace * 0.8;
          pirate.swingAt = nowS;
          pirate.swingStep = (pirate.swingStep || 0) + 1;
          takeSwordHit(characterName(pirate.id), PIRATE_HIT_DAMAGE, prof.signature);
        }
        const parts = pirate.fig.userData.parts;
        if (parts) {
          // The pirate fences their OWN style combo: step
          // advances per swing, form is the move's form.
          const pose = swordOperatorPose({
            characterId: pirate.id, weaponClass: 'blade',
            styleKey: prof.styleKey, step: (pirate.swingStep || 1) - 1,
            ageS: nowS - pirate.swingAt,
          });
          parts.armR.rotation.z = 0.32 - pose.arm.rz * 0.5;
          parts.armR.rotation.x = -pose.arm.rx * 0.75;
          parts.armL.rotation.x = Math.sin(time * 6 + pirate.slot * 2) * 0.5;
          parts.legL.rotation.x = Math.sin(time * 7 + pirate.slot) * 0.55;
          parts.legR.rotation.x = -Math.sin(time * 7 + pirate.slot) * 0.55;
          parts.headPivot.rotation.y = Math.sin(time * 1.3 + pirate.slot) * 0.35;
        }
      }

      // --- Player avatar pose: arms swing, head looks, sword
      // arm steady outside the swing (recoil/swing only). ---
      playerFig.position.copy(S.playerPos);
      playerFig.rotation.y = -S.playerYaw + Math.PI / 2;
      playerFig.visible = S.viewMode !== 'first';
      {
        const parts = playerFig.userData.parts;
        const moving = Math.hypot(S.moveInput.x || 0, S.moveInput.y || 0) > 0.08;
        const swingAge = nowS - S.swingAt;
        // Style combo operation: the arm swings the move's own
        // form at the style's guard height.
        const pose = swordOperatorPose({
          characterId: S.characterId, weaponClass: 'blade',
          styleKey: S.styleKey,
          step: S.swingMove ? S.swingMove.comboStep : 0,
          ageS: swingAge,
          guarding: nowS < S.parryUntil && swingAge > 0.46,
          airborne: !!(S.swingMove && S.swingMove.ability === 'airborne'),
          parried: !!(S.swingMove && S.swingMove.ability === 'parry-counter'),
        });
        if (parts) {
          const gait = moving ? Math.sin(S.walkPhase) : 0;
          parts.legL.rotation.x = S.mode === 'speeder' ? -1.15 : gait * 0.65;
          parts.legR.rotation.x = S.mode === 'speeder' ? -1.15 : -gait * 0.65;
          parts.armL.rotation.x = -gait * 0.55;
          // Sword arm: guard anchor, moves ONLY with the swing.
          // Signs (Dec 28 arc fix): z+ = hand out right (old
          // -0.5 anchor pulled it through the torso), x from
          // -arm.rx = forward (old +arm.rx swung it back).
          parts.armR.rotation.z = 0.32 - pose.arm.rz * 0.5;
          parts.armR.rotation.x = -pose.arm.rx * 0.75 + (moving ? gait * 0.06 : 0);
          playerFig.rotation.y += pose.bodyYaw * 0.6;
          // Head looks toward travel / nearest pirate.
          let lookYaw = 0;
          let nearest = null; let nd = 1e9;
          for (const pirate of S.pirates) {
            if (!pirate.alive) continue;
            const d = pirate.fig.position.distanceTo(S.playerPos);
            if (d < nd) { nd = d; nearest = pirate; }
          }
          if (nearest && nd < 60) {
            const want = Math.atan2(
              nearest.fig.position.z - S.playerPos.z,
              nearest.fig.position.x - S.playerPos.x,
            );
            let diff = want - S.playerYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            lookYaw = Math.max(-0.8, Math.min(0.8, -diff));
          }
          parts.headPivot.rotation.y += (lookYaw - parts.headPivot.rotation.y) * Math.min(1, dt * 6);
          parts.headPivot.rotation.x = S.grounded ? 0 : -0.18;
        }
      }
      // Slow health mend on foot so one raid is not the whole day.
      if (S.playerHp > 0 && S.playerHp < FIGHT_LAW.playerHealth && S.phase !== 'raid') {
        S.playerHp = Math.min(FIGHT_LAW.playerHealth, S.playerHp + dt * 2);
        if (Math.floor(S.playerHp) !== Math.floor(S.playerHp - dt * 2)) {
          patch({ playerHp: Math.floor(S.playerHp) });
        }
      }

      // Tell the lobby where my ship is, four times a second.
      if (nowS - S.broadcastAt > 0.25) {
        S.broadcastAt = nowS;
        broadcast('ship', {
          name: myName(), shipClass: S.shipClass, phase: S.phase,
          at: S.at, dest: S.dest,
          x: myShip.position.x, y: myShip.position.y, z: myShip.position.z,
          rotY: myShip.rotation.y,
          px: S.playerPos.x, py: S.playerPos.y, pz: S.playerPos.z,
          pyaw: S.playerYaw, hp: S.playerHp,
          characterId: S.characterId, styleKey: S.styleKey, mode: S.mode,
        });
      }

      // Universal user-look camera (Skyscraper template, scaled
      // to Argon): damped live angle chases the user's target by
      // the shortest arc, NEVER recenters on release or heading,
      // shoulder offset in third, eye cam in first. True
      // directions: forward = (-sin yaw, -cos yaw) is exactly
      // where stick-up walks (cameraRelativeMove).
      S.camLive = dampCamera(S.camLive, S.camTarget, dt, 18);
      const camYaw = S.camLive.yaw;
      const camPitch = S.camLive.pitch;
      const fx = -Math.sin(camYaw); const fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw); const rz = -Math.sin(camYaw);
      const focus = S.mode === 'helm' ? myShip.position : S.playerPos;
      // Framing EASES between modes (foot/speeder/helm/raid)
      // instead of snapping — a snap reads as camera fight.
      const camDistTarget = S.mode === 'speeder' ? 38
        : S.mode === 'foot' ? (S.phase === 'raid' ? 62 : 34)
        : S.phase === 'raid' ? 190
        : S.shipClass === 'transport' ? 250 : 120;
      S.camDistLive = dampValue(S.camDistLive, camDistTarget, dt, 3.2);
      S.camLiftLive = dampValue(S.camLiftLive, S.mode === 'helm' ? 20 : 5, dt, 3.2);
      const camDist = S.camDistLive;
      const focusLift = S.camLiftLive;
      if (S.viewMode === 'first' && S.mode !== 'helm') {
        camera.position.set(
          S.playerPos.x + fx * 1.2, S.playerPos.y + 5.4, S.playerPos.z + fz * 1.2,
        );
        camera.lookAt(
          S.playerPos.x + fx * Math.cos(camPitch) * 60,
          S.playerPos.y + 5.4 + Math.sin(camPitch) * 60,
          S.playerPos.z + fz * Math.cos(camPitch) * 60,
        );
      } else {
        const shoulder = S.mode === 'foot' ? 3.2 : 0;
        const backFlat = camDist * Math.cos(camPitch * 0.55);
        camera.position.set(
          focus.x - fx * backFlat + rx * shoulder,
          Math.max(2.2, focus.y + focusLift + camDist * 0.34 - Math.sin(camPitch) * camDist * 0.42),
          focus.z - fz * backFlat + rz * shoulder,
        );
        // Camera never sits inside a building/tree/landmark:
        // push out of the same colliders the player respects.
        const camPushed = pushOutOfColliders(camera.position, colliders, 2);
        camera.position.x = camPushed.x;
        camera.position.z = camPushed.z;
        camera.lookAt(
          focus.x + fx * Math.cos(camPitch) * camDist * 0.35 + rx * shoulder * 0.35,
          focus.y + focusLift + Math.sin(camPitch) * camDist * 0.35,
          focus.z + fz * Math.cos(camPitch) * camDist * 0.35 + rz * shoulder * 0.35,
        );
      }
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      if (channel) { try { supabase.removeChannel(channel); } catch {} }
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [patch, recordCargoPay, recordFall, recordKillSouls]);

  // Realm orders live inside the REALM orb (universal controls
  // law): plain circle orbs, landscape-safe via ControlsCore.
  const orb = (label, onClick, active = false) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      style={{
        width: 56, height: 56, borderRadius: '50%', border: '2px solid rgba(251,191,36,0.85)',
        background: active ? 'rgba(251,191,36,0.9)' : 'rgba(8,12,28,0.82)',
        color: active ? '#1a1205' : '#fde68a', fontWeight: 800, fontSize: 10,
        letterSpacing: 0.5, cursor: 'pointer', flex: '0 0 auto',
      }}
    >
      {label}
    </button>
  );

  const spec = SHIP_CLASSES[hud.shipClass];
  const aboardLabel = hud.mode === 'helm' ? 'At the helm'
    : hud.mode === 'speeder' ? 'On speeder'
    : hud.aboard === 'land' ? 'On land'
    : hud.aboard === 'own' ? 'Your deck'
    : hud.aboard === 'pirate' ? 'Their deck'
    : String(hud.aboard).startsWith('hauler') ? 'Hauler deck' : "Captain's deck";
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b1026', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      {/* STATS overlap fix (Dec 28): the Argon banner used to sit
          at top:8 centre, under the universal STATS orb/panel.
          It now parks below --olympus-stats-bottom (measured live
          by VitalsHud), width-capped clear of the orb columns. */}
      {!hud.boardMenu && (
      <div style={{
        position: 'absolute',
        top: 'calc(var(--olympus-stats-bottom, calc(env(safe-area-inset-top, 0px) + 124px)) + 8px)',
        left: '50%', transform: 'translateX(-50%)',
        width: 'min(640px, calc(100vw - 176px))',
        zIndex: 5, textAlign: 'center',
        color: '#fde68a', pointerEvents: 'none',
      }}>
        <div style={{ fontWeight: 900, letterSpacing: 4, fontSize: 20 }}>ARGON</div>
        <div style={{ fontSize: 12.5, color: '#e2e8f0', maxWidth: 640, margin: '2px auto' }}>{hud.message}</div>
        <div style={{ fontSize: 12.5, fontWeight: 700 }}>
          ♥ {Math.floor(hud.playerHp)} · {hud.styleName} · {aboardLabel}
          {' · '}{hud.shipName} ({spec.name})
          {' · '}{argonCityByKey(hud.at).name} → {argonCityByKey(hud.dest).name}
          {hud.phase === 'sailing' && hud.eta > 0 && ` · ${Math.floor(hud.eta / 60)}m ${hud.eta % 60}s out`}
          {' · '}{soulDebtLine(hud.souls)}
          {hud.shipClass === 'gunship' && hud.mode === 'helm' && ' · Gun ready, ammo unlimited'}
          {hud.phase === 'raid' && ` · Pirates standing ${hud.piratesLeft} (health ${hud.pirateHp})`}
        </div>
        <div style={{ fontSize: 11.5, color: '#93c5fd' }}>
          {hud.lobby}{hud.peers > 0 ? ` · ${hud.peers} other captain${hud.peers === 1 ? '' : 's'} in Argon` : ''}
        </div>
      </div>
      )}
      {/* Boarding destination menu: pick a city, FREE ROAM, or
          walk the deck. Parks below STATS like the banner. */}
      {hud.boardMenu && (
        <div style={{
          position: 'absolute',
          top: 'calc(var(--olympus-stats-bottom, calc(env(safe-area-inset-top, 0px) + 124px)) + 8px)',
          left: '50%', transform: 'translateX(-50%)',
          width: 'min(560px, calc(100vw - 176px))',
          maxHeight: 'calc(100dvh - var(--olympus-stats-bottom, 124px) - 170px)',
          overflowY: 'auto', zIndex: 20, textAlign: 'center',
          background: 'rgba(8,12,28,0.92)', border: '2px solid rgba(251,191,36,0.85)',
          borderRadius: 18, padding: '12px 10px', color: '#fde68a',
        }}>
          <div style={{ fontWeight: 900, letterSpacing: 2, fontSize: 15 }}>BOARD — {hud.shipName}</div>
          <div style={{ fontSize: 12, color: '#e2e8f0', margin: '4px 0 10px' }}>
            {hud.shipClass === 'gunship'
              ? 'Gunship: any pick puts you at the helm free-roaming with the vehicle gun — pirates still come.'
              : 'Pick a destination and sail the cargo course — pirates raid the crossing. Or FREE ROAM her yourself; pirates still come.'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            {ARGON_CITIES.filter((c) => !(hud.phase === 'docked' && c.key === hud.at)).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => stateRef.current?.chooseDestination(c.key)}
                style={{
                  width: 64, height: 64, borderRadius: '50%', cursor: 'pointer',
                  border: `2px solid ${c.accent}`, background: 'rgba(8,12,28,0.85)',
                  color: '#fde68a', fontWeight: 800, fontSize: 9.5, letterSpacing: 0.4,
                  padding: 4,
                }}
              >
                {c.name.toUpperCase()}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => stateRef.current?.chooseFreeRoam()}
              style={{
                width: 64, height: 64, borderRadius: '50%', cursor: 'pointer',
                border: '2px solid rgba(251,191,36,0.95)', background: 'rgba(251,191,36,0.92)',
                color: '#1a1205', fontWeight: 900, fontSize: 10,
              }}
            >
              FREE ROAM
            </button>
            <button
              type="button"
              onClick={() => stateRef.current?.walkDeck()}
              style={{
                width: 64, height: 64, borderRadius: '50%', cursor: 'pointer',
                border: '2px solid rgba(251,191,36,0.85)', background: 'rgba(8,12,28,0.85)',
                color: '#fde68a', fontWeight: 800, fontSize: 10,
              }}
            >
              WALK DECK
            </button>
            <button
              type="button"
              onClick={() => stateRef.current?.closeBoardMenu()}
              style={{
                width: 64, height: 64, borderRadius: '50%', cursor: 'pointer',
                border: '2px solid rgba(148,163,184,0.8)', background: 'rgba(8,12,28,0.85)',
                color: '#e2e8f0', fontWeight: 800, fontSize: 10,
              }}
            >
              CLOSE
            </button>
          </div>
        </div>
      )}
      <ControlsCore
        world="argon"
        accent="#fbbf24"
        fireLabel="ATTACK"
        onMove={(x, y) => stateRef.current?.setMove(x, y)}
        onJump={() => stateRef.current?.jump()}
        onFire={() => stateRef.current?.attack()}
        onGrapple={(type) => stateRef.current?.onGrappleEvent(type)}
        onCharacterPick={(id) => stateRef.current?.setCharacter(id)}
        viewMode={hud.viewMode}
        onToggleView={() => stateRef.current?.toggleView()}
        hint="Swipe look (stays where you put it) · joystick walks / sails / rides where the camera looks · BOARD opens destinations · SPEEDER summons or hijacks, LASERS fires while riding · GRAPPLE onto another ship"
        infoTitle="ARGON"
        info={(
          <p style={{ margin: '8px 0 0' }}>
            One world, every city, long crossings — and you move around it like any
            other world. Buildings and ships are solid; walk up the gangplank to
            board. BOARD opens the destination menu: pick a city and sail the
            cargo course, FREE ROAM her yourself (pirates raid free roam too), or
            walk her deck. Crossings take
            minutes and space-pirate crews raid you on the way, sometimes more than
            once. Every pirate carries a health bar and can be killed for souls.
            GRAPPLE throws you onto another ship inside 200 m — pirate, hauler, or
            another captain. Clear a pirate crew and HIJACK her (double cargo pay);
            a hauler&apos;s helm is unguarded. SPEEDER summons your hover speeder —
            ride land and sea — or hijacks a red pirate speeder that strays close
            (kill the rider for souls, or throw him off). While riding, the LASERS
            secondary orb fires twin bolts where the camera looks. Every ship
            carries hull health inside and sinks when it runs out — no health
            bars on ships, ever; a hurt ship lists and groans instead. Sword play runs three styles — Rapier
            Duelist, Saber Flow, Cutlass Boarding — and your picked character brings
            their own style and signature; STYLE in the REALM orb cycles them,
            PARRY opens the counter. Gunships carry a vehicle gun with unlimited
            ship ammunition. Fall, get sunk, or get run through and you wake back
            where you were, 10 souls lighter. No souls left? You owe Olympus — the
            ledger goes negative, funny and friendly, costing nothing real.
          </p>
        )}
      >
        {orb(hud.mode === 'helm' ? 'DECK' : 'BOARD', () => stateRef.current?.toggleHelm(), hud.mode === 'helm' || hud.boardMenu)}
        {orb(hud.speeder === 'dismount' ? 'DISMOUNT' : 'SPEEDER', () => stateRef.current?.speederOrb(), hud.mode === 'speeder')}
        {orb('HIJACK', () => stateRef.current?.steal(), hud.canSteal)}
        {orb('STYLE', () => stateRef.current?.cycleStyle())}
        {orb('PARRY', () => stateRef.current?.parry())}
        {orb('SHIP', () => stateRef.current?.toggleShip(), hud.shipClass === 'gunship')}
        {orb('CITY', () => stateRef.current?.cycleDest())}
        {orb(hud.phase === 'free' ? 'DOCK' : 'SAIL',
          () => (hud.phase === 'free' ? stateRef.current?.dock() : stateRef.current?.sail()),
          hud.phase === 'sailing' || hud.phase === 'free')}
      </ControlsCore>
      {/* SPEeder SECONDARY FIRE — LASERS (Merlin Dec 28): plain
          circle orb in the chain/GAZE secondary slot
          (HUD_RIGHT.secondary), shown ONLY while riding, the same
          pattern as CHAIN/GAZE. Hold to keep firing; own pointer,
          so joystick + look + lasers multitouch together. */}
      {hud.mode === 'speeder' && (
        <button
          type="button"
          aria-label="Secondary fire — speeder lasers, aimed where the camera looks"
          onPointerDown={(e) => { e.preventDefault(); stateRef.current?.setLaserHeld(true); }}
          onPointerUp={() => stateRef.current?.setLaserHeld(false)}
          onPointerLeave={() => stateRef.current?.setLaserHeld(false)}
          onPointerCancel={() => stateRef.current?.setLaserHeld(false)}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'fixed',
            ...(laserSlot.left != null ? { left: laserSlot.left } : { right: laserSlot.right }),
            bottom: laserSlot.bottom,
            width: laserSlot.size, height: laserSlot.size,
            borderRadius: '50%', zIndex: 31, cursor: 'pointer',
            border: '2px solid rgba(103,232,249,0.95)',
            background: 'rgba(8,47,73,0.88)', color: '#a5f3fc',
            fontWeight: 900, fontSize: 10, letterSpacing: 0.5,
            touchAction: 'none', userSelect: 'none',
            WebkitUserSelect: 'none', WebkitTouchCallout: 'none',
          }}
        >
          LASERS
        </button>
      )}
    </div>
  );
}
