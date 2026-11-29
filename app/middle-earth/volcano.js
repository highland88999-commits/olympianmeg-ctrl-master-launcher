// MIDDLE-EARTH — THE VOLCANO INTERIOR.
//
// Merlin, Nov 27: kill all ten guardians, enter via the volcano
// tip. A 3D volcano interior: the duel arena at the tip, the lava
// lake, the fall through the lava to a cave chest with the One
// Ring, and the tunnel back to the Shire.
//
// THE TIP, READ PLAINLY: the walker cannot climb the cone (no
// climb mechanic exists), so the volcano door stands at the
// mountain's foot on the shoulder side and the chamber inside IS
// the tip — the arena is the mountain's heart, reached through
// the door. That reading is provisional (Merlin's call).
//
// Like Gondor's interiors (gondor.js), the arena and the cave
// are real places in the Mordor pod's endless space, far from
// the mountain, reached by walking through their doors. Floors
// sit at interiorFloorY; the zone's groundHeight wrapper
// returns the floor inside each footprint.
//
//   Arena: a walled crater, r 18, open to the sky, the lava lake
//     at its centre, Morgoth waiting at the far side.
//   Cave: a round room, r 10, roofed, the One Ring's chest on a
//     plinth at its centre, the tunnel mouth on its west side.

import { interiorFloorY, buildRingChest } from './gondor.js';

/* The volcano door + forge in the home region (landmarks). */
export const VOLCANO_DOOR_HOME = { x: 188, z: 128 };
export const VOLCANO_FORGE_HOME = { x: 170, z: 112 };

/* The arena: the mountain's tip chamber. */
export const ARENA = { cx: 1200, cz: 140, r: 18 };
/* The cave below the lava: the One Ring's resting place. */
export const CAVE = { cx: 1420, cz: 140, r: 10 };

export { interiorFloorY };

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
  const f = new R.Mesh(
    new R.ConeGeometry(0.16 * (s || 1), 0.55 * (s || 1), 6),
    new R.MeshBasicMaterial({ color: 0xff8c2a }),
  );
  f.position.set(x, y, z);
  f.userData.pulse = true;
  return f;
}

/* ---------------- the duel arena ---------------- */

export function buildVolcanoArena(R) {
  const g = new R.Group();
  g.name = 'mordor:volcano-arena';
  const basalt = mat(R, 0x1e1c22);
  const rock = mat(R, 0x3a3230);
  const lavaMat = new R.MeshStandardMaterial({
    color: 0xff6a00, emissive: 0xff4400, emissiveIntensity: 2.2, roughness: 0.4,
  });
  const colliders = [];
  const R0 = ARENA.r;

  // floor: black basalt disc
  g.add(cyl(R, R0 + 0.8, R0 + 0.8, 0.4, 28, basalt, 0, -0.2, 0));
  // the lava lake: a glowing disc at the centre, rimmed in rock
  const lake = new R.Mesh(new R.CircleGeometry(6, 28), lavaMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.y = 0.06;
  g.add(lake);
  const rim = new R.Mesh(new R.TorusGeometry(6, 0.5, 8, 28), rock);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.15;
  g.add(rim);
  colliders.push({ x: 0, z: 0, r: 6.4 });
  // the lake's own light — the volcano glows from below
  const lavaLight = new R.PointLight(0xff5a00, 60, 30, 1.6);
  lavaLight.position.set(0, 3, 0);
  g.add(lavaLight);

  // crater wall: segments with a gap at the south (the door)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    let d = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    if (Math.abs(d) < 0.24) continue; // the door gap
    const x = Math.cos(a) * R0, z = Math.sin(a) * R0;
    const seg = box(R, 4.4, 10, 1.6, rock, x, 3.5, z);
    seg.rotation.y = -a + Math.PI / 2;
    g.add(seg);
    colliders.push({ x, z, r: 2.4 });
  }
  // jagged teeth on the crater rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const x = Math.cos(a) * (R0 + 0.4), z = Math.sin(a) * (R0 + 0.4);
    const tooth = new R.Mesh(new R.ConeGeometry(0.9, 2.6 + (i % 3), 5), basalt);
    tooth.position.set(x, 8.6, z);
    g.add(tooth);
  }
  // braziers of cold fire at the wall — the arena's only other light
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.9;
    const x = Math.cos(a) * (R0 - 2.5), z = Math.sin(a) * (R0 - 2.5);
    g.add(cyl(R, 0.5, 0.3, 1.0, 8, rock, x, 0.5, z));
    g.add(flame(R, x, 1.4, z, 1.3));
    colliders.push({ x, z, r: 0.8 });
  }
  return { group: g, colliders, lavaLight };
}

/* ---------------- the cave below the lava ---------------- */

export function buildLavaCave(R) {
  const g = new R.Group();
  g.name = 'mordor:lava-cave';
  const basalt = mat(R, 0x1e1c22);
  const rock = mat(R, 0x3a3230);
  const gold = mat(R, 0xc9a227, { metalness: 0.8, roughness: 0.35 });
  const lavaMat = new R.MeshStandardMaterial({
    color: 0xff6a00, emissive: 0xff4400, emissiveIntensity: 1.6, roughness: 0.4,
  });
  const colliders = [];
  const R0 = CAVE.r;

  g.add(cyl(R, R0 + 0.6, R0 + 0.6, 0.4, 24, basalt, 0, -0.2, 0));
  g.add(cyl(R, R0 + 0.6, R0 + 0.6, 0.5, 24, rock, 0, 4.45, 0));
  // ring wall with a gap at the west (the tunnel mouth)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    let d = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
    if (Math.abs(d) < 0.3) continue; // the mouth
    const x = Math.cos(a) * R0, z = Math.sin(a) * R0;
    const seg = box(R, 1.9, 7.5, 0.9, rock, x, 2.25, z);
    seg.rotation.y = -a + Math.PI / 2;
    g.add(seg);
    colliders.push({ x, z, r: 1.5 });
  }
  // lava cracks glowing in the floor — the lake is just above
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.7;
    const crack = box(R, 2.4, 0.06, 0.18, lavaMat, Math.cos(a) * 5.5, 0.04, Math.sin(a) * 5.5);
    crack.rotation.y = -a;
    g.add(crack);
  }
  // the plinth + the One Ring's chest (one chest builder, two homes)
  g.add(cyl(R, 1.2, 1.5, 0.8, 12, rock, 0, 0.4, 0));
  g.add(cyl(R, 1.3, 1.3, 0.12, 12, gold, 0, 0.86, 0));
  const chest = buildRingChest(R, { oneRing: true });
  chest.group.position.set(0, 0.92, 0);
  g.add(chest.group);
  colliders.push({ x: 0, z: 0, r: 1.6 });
  return { group: g, colliders, chest };
}
