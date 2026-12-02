// components/fortress/PlutoWorld.jsx — the Fortress of Solitude's frozen
// world (Pluto), built in CGI. Procedural three.js; the floor and the
// mountain walls wear Merlin's frosted-ice image (Dec 2 ~02:48-02:49),
// the sky is a canvas texture — in the Fortress's own ice-crystal
// idiom: pale ice, cyan glow, no imported models, no video. Merlin
// (Nov 28): the Fortress is a 3D
// space inside a frozen world (Pluto); users land on the floor that
// holds the crystals.
//
// buildPlutoWorld(THREE, scene) adds the world and returns:
//   { floorMesh, outerDome, innerDome, dispose }
// floorMesh is the crystal-floor top disc (the page's Set Floor still
// retextures it); the domes are the frozen sky (Set Walls still
// retextures the outer dome). dispose() removes everything it added.

import { DISC_Y, ICE_Y, mulberry32, plutoLayout } from '@/lib/fortress/pluto';
import { frostTexture, FLOOR_WALL_FROST_IMAGE, MOUNTAIN_BLUE_ROCK_IMAGE, ICE_PLAIN_REPEAT, FLOOR_DISC_REPEAT, WALL_REPEAT } from '@/lib/fortress/frost-textures';
import { makeBlueLightMaterial, scrollBlueLight, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_REPEAT_X_INNER, BLUE_LIGHT_SCROLL_OUTER, BLUE_LIGHT_SCROLL_INNER, BLUE_LIGHT_OPACITY_OUTER, BLUE_LIGHT_OPACITY_INNER } from '@/lib/fortress/blue-light';

// The frozen Pluto sky: pale horizon, deep indigo zenith, a faint far
// sun and stars. Painted once, wrapped on the sky domes.
export function makePlutoSkyTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#0a1030');
  g.addColorStop(0.45, '#274b7a');
  g.addColorStop(0.72, '#8fb8dd');
  g.addColorStop(1, '#cfe8ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  // The far sun: small, pale, low over the horizon.
  const sun = ctx.createRadialGradient(760, 330, 2, 760, 330, 46);
  sun.addColorStop(0, 'rgba(255, 250, 230, 0.95)');
  sun.addColorStop(0.25, 'rgba(230, 240, 255, 0.55)');
  sun.addColorStop(1, 'rgba(230, 240, 255, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(760, 330, 46, 0, Math.PI * 2);
  ctx.fill();
  // Stars, denser toward the zenith.
  const rand = mulberry32(99);
  for (let i = 0; i < 420; i++) {
    const y = rand() * rand() * 300;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + rand() * 0.6})`;
    const s = rand() < 0.12 ? 2 : 1;
    ctx.fillRect(rand() * 1024, y, s, s);
  }
  return new THREE.CanvasTexture(canvas);
}

export function buildPlutoWorld(THREE, scene) {
  const added = [];
  const track = (obj) => {
    scene.add(obj);
    added.push(obj);
    return obj;
  };

  // Frozen sky: a pale backdrop colour behind the domes.
  scene.background = new THREE.Color(0x0a1030);
  scene.fog = new THREE.Fog(0x0d1b33, 90, 380);

  // Light: Pluto's far sun — dim, cold, low. The crystals keep
  // their own emissive glow; this light is what makes the ice read.
  const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x16283f, 0.6);
  track(hemi);
  const sun = new THREE.DirectionalLight(0xe8f2ff, 0.8);
  sun.position.set(80, 50, -100);
  track(sun);

  // The Pluto ice plain, unbounded under the platform — wrapped in
  // Merlin's frosted-ice image (Dec 2 ~02:48), not the old procedural
  // canvas texture. One loader, four textures: the plain repeats the
  // image (fronds read at walking scale), the disc wears it once, and
  // the mountain sides wear blue rock (Dec 2 ~02:58, final) — the
  // rock underneath, with the snow shells as the ice layer over it
  // where they exist (WinterPortals.jsx).
  const frostLoader = new THREE.TextureLoader();
  const plainTex = frostTexture(THREE, frostLoader, FLOOR_WALL_FROST_IMAGE, ICE_PLAIN_REPEAT);
  const discTex = frostTexture(THREE, frostLoader, FLOOR_WALL_FROST_IMAGE, FLOOR_DISC_REPEAT);
  const rockTex = frostTexture(THREE, frostLoader, MOUNTAIN_BLUE_ROCK_IMAGE, WALL_REPEAT);
  const iceMat = new THREE.MeshStandardMaterial({
    map: plainTex,
    color: 0xd7e9f7,
    roughness: 0.6,
    metalness: 0.05,
  });
  const icePlain = new THREE.Mesh(new THREE.CircleGeometry(420, 64), iceMat);
  icePlain.rotation.x = -Math.PI / 2;
  icePlain.position.y = ICE_Y;
  track(icePlain);

  // The crystal floor: a low platform whose top disc is the floor
  // that holds the crystals. The top disc is its own mesh so the
  // page's Set Floor can retexture it exactly as before.
  const platformMat = new THREE.MeshStandardMaterial({
    map: discTex,
    color: 0x9fd4e8,
    roughness: 0.4,
    metalness: 0.1,
  });
  const platformBody = new THREE.Mesh(
    new THREE.CylinderGeometry(15, 16.5, 1.2, 64),
    platformMat,
  );
  platformBody.position.y = DISC_Y - 0.6;
  track(platformBody);

  const floorMat = new THREE.MeshStandardMaterial({
    map: discTex,
    color: 0xbfe6f5,
    roughness: 0.35,
    metalness: 0.1,
  });
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(15, 64), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = DISC_Y + 0.02;
  track(floorMesh);

  // The glowing rim: the edge of the floor you walk off to levitate.
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(15, 0.15, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0x00f2ff, transparent: true, opacity: 0.85 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = DISC_Y + 0.05;
  track(rim);
  const rim2 = new THREE.Mesh(
    new THREE.TorusGeometry(15.5, 0.08, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0x00f2ff, transparent: true, opacity: 0.4 }),
  );
  rim2.rotation.x = Math.PI / 2;
  rim2.position.y = DISC_Y - 0.3;
  track(rim2);

  // The sky domes: the frozen sky wrapped around the whole world.
  // The outer dome keeps the page's Set Walls behaviour (its map is
  // the one a wall upload replaces).
  const skyTex = makePlutoSkyTexture(THREE);
  const outerDome = new THREE.Mesh(
    new THREE.SphereGeometry(380, 40, 40),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, transparent: true, opacity: 0.96 }),
  );
  track(outerDome);
  const innerDome = new THREE.Mesh(
    new THREE.SphereGeometry(375, 40, 40),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending }),
  );
  track(innerDome);

  // Mountains: deterministic ice spires ringing the plain (the world
  // Merlin ordered is a frozen Pluto — the spires are the mountains).
  // The layout lives in lib/fortress/pluto.js (plutoLayout) so the
  // winter portals agree with the world on where every mountain
  // stands; the sequence is test-pinned and never moves.
  const { spires, shards } = plutoLayout();
  // Mountain sides: blue rock (the rock underneath). The snow peak
  // caps in WinterPortals.jsx are the ice layer over the top of every
  // spire (all 21, portal mountains included — the caps start 55% up,
  // so the portal faces at the bottom stay clear); the 6 near shards
  // wear full snow shells. The old full shells over the 8 non-portal
  // mountains were replaced by the caps Dec 2 ~03:17 (snow on the
  // peaks, baseline trimmed — see STATE.md).
  const spireMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xcfe6ff,
    roughness: 0.35,
    metalness: 0.05,
    flatShading: true,
    emissive: 0x7fb8e8,
    emissiveIntensity: 0.12,
  });
  for (const spireData of spires) {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(spireData.r, spireData.h, 7), spireMat);
    spire.position.set(spireData.x, spireData.y, spireData.z);
    spire.rotation.y = spireData.rotY;
    track(spire);
  }
  // Small shards near the platform, so the near ice is not bare.
  for (const shardData of shards) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(shardData.r, shardData.h, 6), spireMat);
    shard.position.set(shardData.x, shardData.y, shardData.z);
    shard.rotation.z = shardData.rotZ;
    track(shard);
  }

  // The beacon: a tall cyan light pillar above the platform centre —
  // the way home when you have drifted out over the ice. Wrapped in
  // Merlin's blue-light image (Dec 2 ~02:52), mirrored + stacked in
  // two layers — the outer pillar and the inner core — semi-transparent
  // like the crystals, scrolling downwards like power from the sky.
  // The scroll runs from updateBeacon(dt), called by the page's
  // animate loop.
  const beaconMat = makeBlueLightMaterial(THREE, frostLoader, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_OPACITY_OUTER);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 70, 12, 1, true), beaconMat);
  beacon.position.set(0, DISC_Y + 35, 0);
  track(beacon);
  const beaconCoreMat = makeBlueLightMaterial(THREE, frostLoader, BLUE_LIGHT_REPEAT_X_INNER, BLUE_LIGHT_OPACITY_INNER);
  const beaconCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 70, 8, 1, true),
    beaconCoreMat,
  );
  beaconCore.position.set(0, DISC_Y + 35, 0);
  track(beaconCore);

  return {
    floorMesh,
    outerDome,
    innerDome,
    // Scroll the beacon wrap downwards (light falling from the sky).
    // Called every frame by the page's animate loop.
    updateBeacon(dt) {
      scrollBlueLight(beaconMat, dt, BLUE_LIGHT_SCROLL_OUTER);
      scrollBlueLight(beaconCoreMat, dt, BLUE_LIGHT_SCROLL_INNER);
    },
    dispose() {
      for (const obj of added) {
        scene.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && m.map) m.map.dispose();
          if (m) m.dispose();
        }
      }
      scene.fog = null;
      scene.background = null;
    },
  };
}
