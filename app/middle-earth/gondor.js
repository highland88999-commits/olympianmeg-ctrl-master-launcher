// MIDDLE-EARTH — GONDOR'S INTERIORS.
//
// Merlin, Nov 27: walkable Gondor — walk in, the hall, the city,
// detailed interiors, underground tunnels holding one of the Rings
// of Power. The user IS the tunnel light.
//
// THE FAR-SPOT LAW: the engine pins the walker to the analytic
// terrain (zone.groundHeight), so a true below-ground room cannot
// exist — the hall, the tunnels and the chest chamber are real
// places in the pod's endless space, far from the city, reached by
// walking through their doors (the doors teleport, portal-style,
// like every Olympus portal). The zone seats each interior's floor
// at the highest terrain over its footprint (interiorFloorY) and
// its groundHeight wrapper returns that floor inside the
// footprint — so the walker, the camera and the hunters all ride
// the stone, never the dunes beneath it. Walls run 3 m below the
// floor so no gap ever shows from inside.
//
// DOORS ARE WALK-THROUGH: a door mouth teleports (the hall door
// in the court, the hall's tunnel door, the chamber mouth, the
// arena door, the cave mouth). Taps are reserved for the things
// you take or use: the chests, the forge, the lava lake. A walker
// can never be stranded outside a floor — every gap is a door,
// and every door is a teleport.
//
// Positions are WORLD coordinates in the Gondor pod's endless
// space (the home region sits near the origin; the interiors
// sit far away so the city never sees them).

import { createReveal, revealStep, revealPose, REVEAL_NEAR_M } from './reveal.js';

/* The hall door in the home region: the citadel's south face.
 * The citadel stands at (0,-120) with collider r 15.6 — the door
 * at (0,-103) stands clear of it, facing the court. */
export const HALL_DOOR_HOME = { x: 0, z: -103 };

/* The Great Hall: 34 x 22 m, 8 m ceiling. Entry on the south
 * wall (from the court), tunnel door on the east wall. */
export const HALL = { cx: -1200, cz: -1200, w: 34, d: 22, h: 8 };
/* The tunnels: 5 m wide, 42+ m of roofed stone from the hall's
 * east wall to the chest chamber's west mouth. */
export const TUNNEL = { x0: -1183, x1: -1106, cz: -1200, w: 5, h: 4.2 };
/* The chest chamber: a round room, r 6, mouth on its west side. */
export const CHAMBER = { cx: -1100, cz: -1200, r: 6 };

/** The floor height for an interior: the highest terrain over
 *  its footprint, plus a finger's width — the slab then covers
 *  every dune beneath it. shape: {kind:'rect',x0,x1,z0,z1} or
 *  {kind:'circle',cx,cz,r}. */
export function interiorFloorY(heightAt, shape) {
  let max = -Infinity;
  const sample = (x, z) => { const h = heightAt(x, z); if (h > max) max = h; };
  if (shape.kind === 'circle') {
    sample(shape.cx, shape.cz);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      sample(shape.cx + Math.cos(a) * shape.r, shape.cz + Math.sin(a) * shape.r);
    }
  } else {
    const nx = 8, nz = 6;
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) {
        sample(
          shape.x0 + ((shape.x1 - shape.x0) * i) / nx,
          shape.z0 + ((shape.z1 - shape.z0) * j) / nz,
        );
      }
    }
  }
  return max + 0.05;
}

/* ---------------- small builders (local helpers) ---------------- */

function mat(R, color, opts) {
  return new R.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, ...(opts || {}) });
}
function box(R, w, h, d, material, x, y, z) {
  const m = new R.Mesh(new R.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
function cyl(R, rt, rb, h, seg, material, x, y, z) {
  const m = new R.Mesh(new R.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
function flame(R, x, y, z, s) {
  const s2 = s || 1;
  const f = new R.Mesh(
    new R.ConeGeometry(0.16 * s2, 0.55 * s2, 6),
    new R.MeshBasicMaterial({ color: 0xff8c2a }),
  );
  f.position.set(x, y, z);
  f.userData.pulse = true;
  return f;
}
/** A run of small circle colliders along a straight wall. */
function wallRun(colliders, ax, az, bx, bz, step, r) {
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / (step || 2.4)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    colliders.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, r: r || 1.5 });
  }
}

/* ---------------- the ring chest ----------------
 * One builder for every ring chest (Gondor's, the One Ring's,
 * the twelve outdoor chests, the five Moria chests): a banded
 * chest whose lid swings open on tap, and the ring itself — a
 * gold torus that rises out of the chest to the user's eye
 * level, rotates exactly once, glows, then flows into the
 * backpack (app/middle-earth/reveal.js owns the timing; the page
 * claims it when the reveal finishes). The page passes the
 * walker's eye point to `update` every frame. */

export function buildRingChest(R, opts) {
  const o = opts || {};
  const ringId = o.ringId || (o.oneRing ? 'one-ring' : 'gondor-ring');
  const baseGlow = o.oneRing ? 2.2 : 1.2;
  const g = new R.Group();
  g.name = `chest:${ringId}`;
  const wood = mat(R, 0x4a3018, { roughness: 1 });
  const gold = mat(R, 0xc9a227, { metalness: 0.8, roughness: 0.35 });
  const colliders = [];

  const base = box(R, 1.3, 0.55, 0.85, wood, 0, 0.275, 0);
  g.add(base);
  for (const bx of [-0.45, 0.45]) g.add(box(R, 0.08, 0.57, 0.87, gold, bx, 0.275, 0));
  g.add(box(R, 0.16, 0.2, 0.06, gold, 0, 0.3, 0.44));
  const lidPivot = new R.Group();
  lidPivot.position.set(0, 0.55, -0.42);
  const lid = box(R, 1.3, 0.26, 0.85, gold, 0, 0.13, 0.42);
  lidPivot.add(lid);
  lidPivot.add(box(R, 0.08, 0.28, 0.87, gold, -0.45, 0.13, 0.42));
  lidPivot.add(box(R, 0.08, 0.28, 0.87, gold, 0.45, 0.13, 0.42));
  g.add(lidPivot);

  // The ring: gold, glowing — it rises, spins once, glows, then
  // flows into the backpack (reveal.js). It starts hidden inside
  // the chest until the lid finishes.
  const ringMat = new R.MeshStandardMaterial({
    color: 0xffd977, emissive: o.oneRing ? 0xff6a00 : 0xc9a227,
    emissiveIntensity: baseGlow, metalness: 0.9, roughness: 0.25,
  });
  const ringMesh = new R.Mesh(new R.TorusGeometry(0.26, 0.05, 10, 24), ringMat);
  ringMesh.position.set(0, 0.35, 0);
  ringMesh.visible = false;
  ringMesh.name = `ring:${ringId}`;
  g.add(ringMesh);

  let opening = false;
  let opened = false;
  let t = 0;
  let pendingEye = null;
  let reveal = null;
  /* the reveal's anchors live beside the state machine, not on
   * it: revealStep returns a fresh {stage, t} each step, so fields
   * hung on the state object would be dropped on the first step. */
  let revealEye = null;
  let revealFrom = null;
  let revealDone = false;
  const FROM_LOCAL = { x: 0, y: 0.35, z: 0 };
  function toLocal(world) {
    const v = new R.Vector3(world.x, world.y, world.z);
    g.updateWorldMatrix(true, false);
    const local = g.worldToLocal(v);
    return { x: local.x, y: local.y, z: local.z };
  }
  function open(eyeTargetWorld) {
    if (opened) return;
    opening = true;
    pendingEye = eyeTargetWorld || null;
  }
  function update(dt, eyeCtx) {
    t += dt;
    if (opening && lidPivot.rotation.x > -1.9) {
      lidPivot.rotation.x = Math.max(-1.9, lidPivot.rotation.x - dt * 2.6);
      if (lidPivot.rotation.x <= -1.9) {
        opened = true;
        ringMesh.visible = true;
        // the reveal arms: the ring leaves the chest mouth and
        // rises to eye level in front of the walker.
        reveal = createReveal();
        revealEye = pendingEye ? toLocal(pendingEye) : { x: 0, y: 0.68, z: 0 };
        revealFrom = { ...FROM_LOCAL };
        ringMesh.position.set(FROM_LOCAL.x, FROM_LOCAL.y, FROM_LOCAL.z);
        ringMesh.rotation.set(0, 0, 0);
        ringMesh.scale.set(1, 1, 1);
      }
    }
    if (reveal) {
      // the walker must stay near the chest, or the reveal
      // fast-forwards to done and the claim still lands.
      let near = true;
      if (eyeCtx) {
        const wp = g.getWorldPosition(new R.Vector3());
        const dx = eyeCtx.x - wp.x, dz = eyeCtx.z - wp.z;
        near = dx * dx + dz * dz <= REVEAL_NEAR_M * REVEAL_NEAR_M;
      }
      const step = revealStep(reveal, dt, { near });
      reveal = step.state;
      const walkerEye = eyeCtx ? toLocal(eyeCtx) : revealEye;
      const pose = revealPose(reveal, revealFrom, revealEye, walkerEye);
      ringMesh.position.set(pose.pos.x, pose.pos.y, pose.pos.z);
      ringMesh.rotation.set(0, pose.rotY, 0);
      ringMesh.scale.set(pose.scale, pose.scale, pose.scale);
      ringMat.emissiveIntensity = baseGlow * pose.glow;
      if (step.done) {
        revealDone = true;
        reveal = null;
        ringMesh.visible = false;
        ringMat.emissiveIntensity = baseGlow;
        ringMesh.scale.set(1, 1, 1);
      }
    }
  }
  return {
    group: g, colliders, ringMesh, open, update,
    get opened() { return opened; },
    get revealDone() { return revealDone; },
    get revealActive() { return !!reveal; },
    get ringId() { return ringId; },
  };
}

/* ---------------- the Great Hall ---------------- */

export function buildGreatHall(R) {
  const g = new R.Group();
  g.name = 'gondor:great-hall';
  const stone = mat(R, 0x8a8578);
  const darkStone = mat(R, 0x4a4640);
  const red = mat(R, 0x7a1a1a);
  const gold = mat(R, 0xc9a227, { metalness: 0.8, roughness: 0.35 });
  const colliders = [];
  const HW = HALL.w / 2, HD = HALL.d / 2, H = HALL.h;

  // floor slab (top at local y 0) + ceiling
  g.add(box(R, HALL.w, 0.4, HALL.d, darkStone, 0, -0.2, 0));
  g.add(box(R, HALL.w, 0.5, HALL.d, stone, 0, H + 0.25, 0));
  // walls: 11 m tall (3 m skirt below the floor, 8 m above).
  // South wall: entry gap x -2..2. East wall: tunnel gap z -2..2.
  function wallBox(w, h, d, x, y, z) { g.add(box(R, w, h, d, stone, x, y, z)); }
  wallBox(15, 11, 1, -9.5, 2.5, HD); // south, west of the door
  wallBox(15, 11, 1, 9.5, 2.5, HD); // south, east of the door
  wallBox(HALL.w, 11, 1, 0, 2.5, -HD); // north
  wallBox(1, 11, HALL.d, -HW, 2.5, 0); // west
  wallBox(1, 11, 9, HW, 2.5, -6.5); // east, north of the tunnel door
  wallBox(1, 11, 9, HW, 2.5, 6.5); // east, south of the tunnel door
  // door frames, gold-trimmed
  g.add(box(R, 5.2, 0.6, 1.4, gold, 0, H - 0.3, HD));
  g.add(box(R, 0.6, H, 1.4, gold, -2.3, H / 2, HD));
  g.add(box(R, 0.6, H, 1.4, gold, 2.3, H / 2, HD));
  g.add(box(R, 1.4, 0.6, 5.2, gold, HW, H - 0.3, 0));
  // wall colliders (gaps left open — the doors are teleports)
  wallRun(colliders, -HW, HD, -2, HD);
  wallRun(colliders, 2, HD, HW, HD);
  wallRun(colliders, -HW, -HD, HW, -HD);
  wallRun(colliders, -HW, -HD, -HW, HD);
  wallRun(colliders, HW, -HD, HW, -2);
  wallRun(colliders, HW, 2, HW, HD);

  // eight columns, two rows of four
  for (const cx of [-10, -3.4, 3.4, 10]) {
    for (const cz of [-6, 6]) {
      g.add(cyl(R, 0.7, 0.85, H, 10, stone, cx, H / 2, cz));
      g.add(box(R, 2, 0.5, 2, darkStone, cx, 0.25, cz));
      g.add(box(R, 2, 0.5, 2, darkStone, cx, H - 0.25, cz));
      colliders.push({ x: cx, z: cz, r: 1.05 });
    }
  }
  // banners: red cloth with a white tree disc, hung between columns
  for (const bx of [-13.5, -6.8, 0, 6.8, 13.5]) {
    g.add(box(R, 1.6, 4.2, 0.08, red, bx, H - 2.6, -HD + 0.6));
    const tree = cyl(R, 0.45, 0.45, 0.06, 12, mat(R, 0xf2ead8), bx, H - 2.6, -HD + 0.66);
    tree.rotation.x = Math.PI / 2;
    g.add(tree);
  }
  // braziers: stone bowls with a living flame (emissive — the
  // walker light does the lighting; these are the glow)
  for (const [bx, bz] of [[-14, -8], [14, -8], [-14, 8], [14, 8]]) {
    g.add(cyl(R, 0.5, 0.3, 0.9, 8, darkStone, bx, 0.45, bz));
    g.add(flame(R, bx, 1.25, bz, 1.4));
    colliders.push({ x: bx, z: bz, r: 0.8 });
  }
  // the throne, north wall: dais, tall chair, white cushion
  g.add(box(R, 5, 0.4, 3, darkStone, 0, 0.2, -9));
  g.add(box(R, 5, 0.4, 3, darkStone, 0, 0.6, -9));
  g.add(box(R, 1.8, 2.6, 0.7, wood(R), 0, 1.9, -9.8));
  g.add(box(R, 1.8, 1.2, 0.7, wood(R), 0, 3.6, -9.8));
  g.add(box(R, 1.4, 0.25, 0.6, mat(R, 0xf2ead8), 0, 1.35, -9.4));
  colliders.push({ x: 0, z: -9, r: 2.6 });
  return { group: g, colliders };
}

function wood(R) {
  return mat(R, 0x5a4028, { roughness: 1 });
}

/* ---------------- the tunnels ---------------- */

export function buildTunnel(R) {
  const g = new R.Group();
  g.name = 'gondor:tunnel';
  const stone = mat(R, 0x6e6a60);
  const darkStone = mat(R, 0x3a3733);
  const colliders = [];
  const len = TUNNEL.x1 - TUNNEL.x0; // 77 m, local +x from the hall
  const W = TUNNEL.w, H = TUNNEL.h;

  g.add(box(R, len, 0.4, W, darkStone, len / 2, -0.2, 0));
  g.add(box(R, len, 0.5, W, stone, len / 2, H + 0.25, 0));
  g.add(box(R, len, H + 3, 1, stone, len / 2, (H - 3) / 2 + 1.5, -W / 2));
  g.add(box(R, len, H + 3, 1, stone, len / 2, (H - 3) / 2 + 1.5, W / 2));
  wallRun(colliders, 0, -W / 2, len, -W / 2);
  wallRun(colliders, 0, W / 2, len, W / 2);
  // torches, alternating sides every 6 m — the flame is emissive;
  // the light itself rides the walker (the user IS the tunnel light)
  for (let d = 4; d < len - 2; d += 6) {
    const side = (Math.floor(d / 6) % 2 === 0) ? -1 : 1;
    const z = side * (W / 2 - 0.4);
    g.add(box(R, 0.15, 0.5, 0.15, darkStone, d, 2.2, z));
    g.add(flame(R, d, 2.65, z, 1));
  }
  // a fallen pillar, halfway — the tunnel has a history
  const fallen = cyl(R, 0.6, 0.6, 3.2, 8, stone, len * 0.55, 0.6, 0.9);
  fallen.rotation.z = Math.PI / 2;
  fallen.rotation.y = 0.4;
  g.add(fallen);
  colliders.push({ x: len * 0.55, z: 0.9, r: 1.7 });
  return { group: g, colliders };
}

/* ---------------- the chest chamber ---------------- */

export function buildChestChamber(R) {
  const g = new R.Group();
  g.name = 'gondor:chest-chamber';
  const stone = mat(R, 0x6e6a60);
  const darkStone = mat(R, 0x3a3733);
  const gold = mat(R, 0xc9a227, { metalness: 0.8, roughness: 0.35 });
  const colliders = [];
  const R0 = CHAMBER.r;

  g.add(cyl(R, R0 + 0.6, R0 + 0.6, 0.4, 24, darkStone, 0, -0.2, 0));
  g.add(cyl(R, R0 + 0.6, R0 + 0.6, 0.5, 24, stone, 0, 4.7, 0));
  // ring wall: segments with a gap at the west mouth (angle PI)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    let d = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
    if (Math.abs(d) < 0.3) continue; // the mouth
    const x = Math.cos(a) * R0, z = Math.sin(a) * R0;
    const seg = box(R, 1.9, 7.5, 0.9, stone, x, 2.25, z);
    seg.rotation.y = -a + Math.PI / 2;
    g.add(seg);
    colliders.push({ x, z, r: 1.5 });
  }
  // torches ringing the chamber
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    const x = Math.cos(a) * (R0 - 0.8), z = Math.sin(a) * (R0 - 0.8);
    g.add(flame(R, x, 2.6, z, 1.2));
  }
  // the plinth + the chest
  g.add(cyl(R, 1.2, 1.5, 0.8, 12, stone, 0, 0.4, 0));
  g.add(cyl(R, 1.3, 1.3, 0.12, 12, gold, 0, 0.86, 0));
  const chest = buildRingChest(R, { oneRing: false });
  chest.group.position.set(0, 0.92, 0);
  g.add(chest.group);
  colliders.push({ x: 0, z: 0, r: 1.6 });
  return { group: g, colliders, chest };
}
