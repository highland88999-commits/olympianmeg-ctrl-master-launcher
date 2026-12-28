// lib/seasonal/tree.js
//
// Merlin's perfected Christmas tree ("Christmas Tree — Winter Mountaintop"),
// ported from ~/workspace/christmas-tree/perfected-tree.html into a reusable
// three.js group for the hub. Geometry, colors, counts, and the twinkle
// animation are his — only the scene/camera/renderer scaffolding was lifted
// out so the tree can live inside the launcher's 3D hub.
//
// buildChristmasTree(THREE) -> { group, update(t), dispose() }
//   group  : THREE.Group containing trunk, foliage, ornaments, lights,
//            star, and presents. ~30 units tall, base at y=0.
//   update : call every frame with elapsed seconds — twinkles the lights,
//            breathes the star, spins the ornaments (his beatPulse logic).
//   dispose: frees geometries/materials/textures.
//
// The Christmas swap (Merlin, Nov 25, 2026) stands this tree in the
// Earth's place, crowned with a blue giant sun instead of the gold
// star — buildChristmasTree(THREE, { topper: 'blueSun' }).

import { treeVisible } from './seasons.js';
import { wireWrapTexture } from '../hub/wrap-textures.js';
import { alternateBlinkFactor } from './hub-christmas-fx.js';
import { distanceGlowIntensity, GLOW_MIN, GLOW_MAX } from '../glow-distance.js';

// ---- Christmas swap geometry (Merlin, Nov 25, 2026 — "tree where
// earth is"): the tree stands in the Earth's place, base at the
// Earth's bottom, scaled so its height equals the Earth's diameter.
// H = 30 of foliage; the star topper sits at H + 1.2, so the tree's
// full height (base to topper) is 31.2.
export const TREE_FOLIAGE_HEIGHT = 30;
export const TREE_TOPPER_Y = 31.2;
export const TREE_HEIGHT = 31.2;
// Widest built point: bottom foliage cone radius 11.6, plus the
// organic noise (x/z scaled up to ~1.09). The hit-proxy must bound it.
export const TREE_MAX_RADIUS = 12.5;
// Blue giant sun topper (the swap's topper — Merlin, Nov 25, 2026):
// the same blue as the hub's giant sun, glowing from itself.
export const BLUE_SUN_COLOR = 0x5aa2ff;
// Mistletoe hangs high above the topper — clear gap, not touching.
export const MISTLETOE_Y = TREE_HEIGHT + 6;

// Tree aura (Merlin, Nov 28, 2026 — "it's a little dark"): the tree is
// its own light source WITH AN AURA — a warm glow halo around the whole
// tree, in addition to its blinking lights — so the tree and its details
// read from the spawn view. One additive sprite, no new real light.
// Foliage and ornaments also carry a little emissive so they never read
// black in the dark of space (metal baubles with no env map reflect
// nothing). Geometry, colours, counts and the twinkle beat are his.
export const TREE_AURA_SCALE = 64;
export const TREE_AURA_OPACITY = 0.08; // Dec 16 reload round: spawn sits INSIDE the aura sprite — 0.2 additive still washed the tree white on Merlin's phone
export const TREE_FOLIAGE_EMISSIVE = 0x0e3d1e;
export const TREE_FOLIAGE_EMISSIVE_INTENSITY = 0.5;
export const TREE_ORNAMENT_EMISSIVE_INTENSITY = 0.45;
export const TREE_ORNAMENT_METALNESS = 0.65;

export function isTreeSwapActive(date) {
  return treeVisible(date);
}

export function christmasTreeTopper(date) {
  return isTreeSwapActive(date) ? 'blueSun' : 'star';
}

// Tree fit (Merlin, Dec 28 2026 hub footage: "Christmas tree
// huge"): the tree no longer spans the whole Earth diameter
// (110 tall, skirt radius 44, hit-proxy radius 70.5 swallowing
// the spawn camera and intercepting taps meant for presents /
// boards). It stands centred on the Earth's centre at 62% of
// the diameter (~68 tall, skirt ~27, proxy ~44 — clear of the
// 65-away spawn camera), still the Earth's stand-in, same tap.
// Derived 0.62 flagged for Merlin's ratification in the receipt.
export const TREE_SWAP_FIT = 0.62;
export function treeSwapPlacement(earthCenter, earthRadius) {
  const scale = ((earthRadius * 2) / TREE_HEIGHT) * TREE_SWAP_FIT;
  const height = TREE_HEIGHT * scale;
  return {
    position: [earthCenter.x, earthCenter.y - height / 2, earthCenter.z],
    scale,
    height,
    topper: 'blueSun',
    hitRadius: scale * Math.hypot(TREE_HEIGHT / 2, TREE_MAX_RADIUS),
  };
}

// Earth at the Christmas tree (Merlin Dec 27 2026): where the
// tree appears in the hub Earth's place, the Earth itself is
// there too — a real globe nestled at the tree's lower right,
// clear of the foliage skirt, and it acts as the hub Earth
// (tap = the same earth dive the globe gives; the tree keeps
// that tap too). Radius is a quarter of the hub Earth's, big
// enough to read as Earth, small enough never to swallow the
// tree or the spawn view.
export function hubEarthAtTreePlacement(earthCenter, earthRadius) {
  const radius = earthRadius * 0.26;
  const swap = treeSwapPlacement(earthCenter, earthRadius);
  const skirt = TREE_MAX_RADIUS * swap.scale;
  return {
    radius,
    position: [
      earthCenter.x + skirt + radius * 0.72,
      swap.position[1] + radius * 1.05,
      earthCenter.z + radius * 0.55,
    ],
  };
}

// Mistletoe sprig (Merlin, Nov 25, 2026): green leaves + white
// berries, hung high above the topper. The group's y is MISTLETOE_Y
// in the tree's local space; the caller adds it to the tree group,
// so it rides with the swap's scale and position.
export function buildMistletoe(THREE) {
  const group = new THREE.Group();
  // Hub graphics (Dec 8, 2026): the mistletoe wraps — map only, never
  // glow (a small sprig, not a light source). Loaded with a
  // TextureLoader; plain colours until they land.
  const mistletoeLoader = typeof THREE.TextureLoader === 'function' ? new THREE.TextureLoader() : null;
  const wireMistletoe = (material, surface) => wireWrapTexture(THREE, mistletoeLoader, material, surface);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d8a4e, roughness: 0.8 });
  wireMistletoe(leafMat, 'decor-mistletoe-leaves');
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  wireMistletoe(berryMat, 'decor-mistletoe-berries');
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.95 });
  wireMistletoe(stemMat, 'decor-mistletoe-stem');
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), stemMat);
  stem.position.y = 1;
  group.add(stem);
  const leafGeo = new THREE.SphereGeometry(0.7, 12, 8);
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const a = (i / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.9, 0.2 - (i % 2) * 0.5, Math.sin(a) * 0.9);
    leaf.scale.set(1, 0.35, 0.55);
    leaf.rotation.y = a;
    group.add(leaf);
  }
  const berryGeo = new THREE.SphereGeometry(0.28, 12, 12);
  for (let i = 0; i < 3; i++) {
    const berry = new THREE.Mesh(berryGeo, berryMat);
    const a = (i / 3) * Math.PI * 2 + 0.5;
    berry.position.set(Math.cos(a) * 0.7, -0.6 - (i % 2) * 0.3, Math.sin(a) * 0.7);
    group.add(berry);
  }
  group.position.y = MISTLETOE_Y;
  return { group };
}

export function buildChristmasTree(THREE, { topper = 'star' } = {}) {
  const group = new THREE.Group();
  const ornaments = [];
  const lightMeshes = [];
  const treeLights = [];
  let starMesh = null;
  let starGlow = null;
  // Blue giant sun topper (swap only): the sun sphere + its glow,
  // pulsed by swelling instead of the star's spin.
  let sunMesh = null;
  let sunGlow = null;
  // The tree's aura (Merlin, Nov 28, 2026) — one big warm halo sprite.
  let treeAura = null;

  function makeSprite(inner, outer) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  const warmGlowTex = makeSprite('rgba(255,220,150,1)', 'rgba(255,180,80,0)');

  // Hub graphics (Dec 8, 2026): the tree wraps — loaded with a
  // TextureLoader (this builds imperatively, outside the Suspense
  // boundary) and applied when they land; plain colours meanwhile,
  // never a hole. One shared material per wrap so each graphic loads
  // once, not once per ornament/light.
  const wrapLoader = typeof THREE.TextureLoader === 'function' ? new THREE.TextureLoader() : null;
  const wireWrap = (material, surface, repeat) => wireWrapTexture(THREE, wrapLoader, material, surface, undefined, repeat);

  // ---- his buildTree(), verbatim except scene -> group ----
  const treeGroup = new THREE.Group();
  group.add(treeGroup);
  const H = 30;

  // trunk — wood, never glows.
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.95 });
  wireWrap(trunkMat, 'tree-trunk', [3, 2]);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.4, 5, 10),
    trunkMat
  );
  trunk.position.y = 2.5;
  treeGroup.add(trunk);

  // foliage — layered cones with organic noise. The hub foliage wrap
  // REPLACES the vertex-colour snow dusting (the graphic carries the
  // green + snow); the material colour is the pre-load green, and the
  // wrap sets it white when it lands. EmissiveMap = the texture at the
  // planets-light 0.6, so the foliage reads from a distance.
  const foliageMat = new THREE.MeshStandardMaterial({
    // vertexColors OFF (Dec 16 reload round, correcting the earlier
    // same-day repair): three.js MULTIPLIES map x vertex colour x
    // material colour, and the cones' snow vertex colours run to
    // near-white at the tips — so once the wrap landed (colour set
    // white, emissiveMap on) the whole tree multiplied out white.
    // The wrap graphic carries its own snow dusting; pre-wrap the
    // flat green stands, and the landing is a texture swap, not a
    // brightness jump.
    color: 0x14532a, roughness: 0.9, metalness: 0.0, flatShading: true, vertexColors: false,
    emissive: TREE_FOLIAGE_EMISSIVE, emissiveIntensity: 0.25
  });
  wireWrap(foliageMat, 'tree-foliage', [8, 3]);
  const layers = 7;
  for (let l = 0; l < layers; l++) {
    const t = l / (layers - 1);
    const r = 11 * (1 - t * 0.82) + 0.6, h = 7.5;
    const y = 4.5 + t * (H - 6);
    const geo = new THREE.ConeGeometry(r, h, 24, 6);
    const posA = geo.attributes.position;
    const colors = [];
    const cGreen = new THREE.Color(0x14532a), cSnow = new THREE.Color(0xeef4ff);
    const tmp = new THREE.Color();
    for (let i = 0; i < posA.count; i++) {
      const vx = posA.getX(i), vy = posA.getY(i), vz = posA.getZ(i);
      const n = Math.sin(vx * 1.7 + vy) * Math.cos(vz * 1.9) * 0.55 + Math.sin(vy * 3.1 + vx) * 0.3;
      const s = 1 + n * 0.09;
      posA.setX(i, vx * s); posA.setZ(i, vz * s);
      const up = THREE.MathUtils.clamp((vy / h) + 0.5, 0, 1);
      const snowAmt = Math.pow(up, 2.2) * 0.85;
      tmp.copy(cGreen).lerp(cSnow, snowAmt);
      const vr = 0.92 + Math.random() * 0.16;
      colors.push(tmp.r * vr, tmp.g * vr, tmp.b * vr);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, foliageMat);
    m.position.y = y;
    treeGroup.add(m);
  }

  // ---- ornaments: reflective baubles ----
  const ornColors = [0xc0272d, 0xd4af37, 0xc0c0e0, 0xb01e28, 0x2d6cdf, 0xe8b923];
  // One shared ornament material per colour (the wrap is one near-white
  // graphic, tinted per colour by the build — the material colour and
  // emissive stay the tint; emissiveMap = the texture, keeping 0.45).
  const ORNAMENT_SURFACES = ['tree-ornament-red', 'tree-ornament-gold', 'tree-ornament-silver', 'tree-ornament-darkred', 'tree-ornament-blue', 'tree-ornament-yellow'];
  const ornMats = ornColors.map((c, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: TREE_ORNAMENT_EMISSIVE_INTENSITY,
      roughness: 0.15, metalness: TREE_ORNAMENT_METALNESS
    });
    wireWrap(mat, ORNAMENT_SURFACES[i]);
    return mat;
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1, roughness: 0.3 });
  wireWrap(capMat, 'tree-ornament-cap');
  const ornGeo = new THREE.SphereGeometry(0.55, 12, 10); // Dec 16: 90 baubles at 20x20 was pure vertex memory
  for (let i = 0; i < 90; i++) {
    const t = Math.random();
    const y = 5 + t * 23;
    const maxR = 11 * (1 - (y - 4.5) / (H - 6) * 0.82);
    const rr = maxR * (0.55 + Math.random() * 0.5);
    const a = Math.random() * Math.PI * 2;
    const mat = ornMats[i % ornColors.length];
    const o = new THREE.Mesh(ornGeo, mat);
    o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const s = 0.7 + Math.random() * 0.7;
    o.scale.set(s, s, s);
    treeGroup.add(o);
    ornaments.push(o);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.25, 8),
      capMat
    );
    cap.position.set(o.position.x, o.position.y + 0.55 * s, o.position.z);
    treeGroup.add(cap);
  }

  // ---- tree lights: warm glowing points spiraling up ----
  const lightGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const lightCols = [0xffd27a, 0xfff3c4, 0xffb347, 0xffe9a8];
  // One shared light material per colour (one near-white graphic, the
  // material colour is the tint). Basic material — the map itself is
  // the light.
  const lightMats = lightCols.map((col) => {
    const lm = new THREE.MeshBasicMaterial({ color: col });
    wireWrap(lm, 'tree-lights');
    return lm;
  });
  // Shared glow sprite materials (Dec 16): 320 lights used to mint
  // 320 unique SpriteMaterials; four shared ones carry the same look.
  const glowMats = lightCols.map((col) => new THREE.SpriteMaterial({
    map: warmGlowTex, color: col, transparent: true,
    opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  for (let i = 0; i < 320; i++) {
    const t = i / 320;
    const y = 5 + t * 23.5;
    const maxR = 11 * (1 - (y - 4.5) / (H - 6) * 0.82);
    const a = t * Math.PI * 14;
    const rr = maxR * 0.92;
    const col = lightCols[i % lightCols.length];
    const lm = new THREE.Mesh(lightGeo, lightMats[i % lightCols.length]);
    lm.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    treeGroup.add(lm);
    const glow = new THREE.Sprite(glowMats[i % lightCols.length]);
    glow.scale.set(1.1, 1.1, 1);
    glow.position.copy(lm.position);
    treeGroup.add(glow);
    // Alternating blink (Merlin, Nov 27, 2026): the 320 lights split
    // into 7 height bands that blink in two alternating groups, so
    // the bands chase up the tree instead of all flashing together.
    lightMeshes.push({ mesh: lm, glow, phase: Math.random() * Math.PI * 2, speed: 1.5 + Math.random() * 2, group: Math.floor((i / 320) * 7) % 2 });
  }

  // ---- topper: gold star by default; the swap crowns the tree with
  // a glowing blue giant sun instead (Merlin, Nov 25, 2026). The sun
  // is a MeshBasicMaterial sphere + additive sprite glow — no new
  // real light — sized to the star's outer radius (1.6).
  if (topper === 'blueSun') {
    // The blue sun wrap — the graphic IS blue, colour white so it reads
    // true. Basic material: the map itself is the light.
    // Merlin Dec 19: B — Blue Giant texture is the surface, and
    // the blue glow halo around it is gone (no sprite).
    const sunMat = new THREE.MeshBasicMaterial({ color: BLUE_SUN_COLOR });
    if (wrapLoader) {
      wrapLoader.load('/textures/stars/b-blue-giant.jpg', (tex) => {
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        sunMat.map = tex; sunMat.color.set(0xffffff); sunMat.needsUpdate = true;
      }, undefined, () => {});
    }
    sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 24, 24),
      sunMat
    );
    sunMesh.position.y = TREE_HEIGHT;
    treeGroup.add(sunMesh);
  } else {
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 1.6 : 0.65;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i === 0 ? starShape.moveTo(x, y) : starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2
    });
    starGeo.center();
    // The star wrap — map AND emissiveMap; the emissive stays gold and
    // the intensity keeps breathing with the beat (update() below).
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd700, emissive: 0xffb300, emissiveIntensity: 1.2,
      metalness: 0.9, roughness: 0.25
    });
    wireWrap(starMat, 'tree-star-topper');
    starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.position.y = H + 1.2;
    treeGroup.add(starMesh);
    starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex, color: 0xffd700, transparent: true,
      opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    starGlow.scale.set(9, 9, 1);
    starGlow.position.copy(starMesh.position);
    treeGroup.add(starGlow);
  }

  // The tree's aura (Merlin, Nov 28, 2026): one big warm halo around
  // the whole tree — the tree's own light, in addition to its blinking
  // lights. Additive sprite, no new real light.
  treeAura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex, color: 0xffc873, transparent: true,
    opacity: TREE_AURA_OPACITY, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  treeAura.scale.set(TREE_AURA_SCALE, TREE_AURA_SCALE, 1);
  treeAura.position.set(0, 15, 0);
  treeGroup.add(treeAura);

  // warm light washing the tree (kept — part of the tree's look)
  const warm = new THREE.PointLight(0xffc873, 1.6, 70);
  warm.position.set(0, 16, 14);
  treeGroup.add(warm);
  treeLights.push({ light: warm, base: 1.6, phase: 0 });
  const warm2 = new THREE.PointLight(0xff9a3c, 1.1, 60);
  warm2.position.set(-10, 10, -8);
  treeGroup.add(warm2);
  treeLights.push({ light: warm2, base: 1.1, phase: 1.3 });

  // ---- presents (his buildPresents) ----
  const presentCols = [0xc0272d, 0x1d5fa8, 0x2d8a4e, 0x7a2dc0, 0xd4af37, 0xe8e8f0];
  // One shared box material per colour (one near-white graphic, tinted
  // per colour; emissiveMap = the texture, keeping 0.5) and one shared
  // gold ribbon material (emissiveMap, keeping 0.45).
  const PRESENT_SURFACES = ['present-box-red', 'present-box-blue', 'present-box-green', 'present-box-purple', 'present-box-gold', 'present-box-silver'];
  const presentBoxMats = presentCols.map((c, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: c, emissive: c, emissiveIntensity: 0.5,
      roughness: 0.5, metalness: 0.2
    });
    wireWrap(mat, PRESENT_SURFACES[i]);
    return mat;
  });
  const presentRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xe8c33c, emissive: 0xe8c33c, emissiveIntensity: 0.45,
    metalness: 0.8, roughness: 0.35
  });
  wireWrap(presentRibbonMat, 'present-ribbon');
  const spots = [
    [6.5, 0, 3.5, 2.6], [-6, 0, 4.5, 2.2], [4, 0, -6.5, 3.0],
    [-4.5, 0, -4, 1.8], [8.5, 0, -2, 2.0], [-8, 0, 1, 2.4],
  ];
  for (let i = 0; i < spots.length; i++) {
    const [px, , pz, s] = spots[i];
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(s, s * 0.8, s),
      presentBoxMats[i % presentCols.length]
    );
    box.position.set(px, (s * 0.8) / 2, pz);
    box.rotation.y = Math.random() * Math.PI;
    treeGroup.add(box);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 0.82, s * 0.18), presentRibbonMat);
    r1.position.copy(box.position); r1.rotation.y = box.rotation.y;
    treeGroup.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.18, s * 0.82, s * 1.02), presentRibbonMat);
    r2.position.copy(box.position); r2.rotation.y = box.rotation.y;
    treeGroup.add(r2);
  }

  // ---- his beatPulse + per-frame tree animation, minus camera/snow ----
  function beatPulse(t) {
    const bpm = 128, spb = 60 / bpm;
    const beat = (t / spb) % 4;
    const env = Math.pow(Math.max(0, 1 - Math.abs(beat - 0.12) * 6), 2);
    const env2 = Math.pow(Math.max(0, 1 - Math.abs(beat - 2.12) * 6), 2) * 0.5;
    return 0.55 + env * 0.45 + env2;
  }

  // One shared temp for the distance math — no allocation per frame.
  // Guarded: node test stubs pass a partial THREE without Vector3.
  const _treeTmp = (typeof THREE.Vector3 === 'function') ? new THREE.Vector3() : null;

  function update(t, _step, camera) {
    const pulse = beatPulse(t);
    // GLOW RULE (Merlin, Dec 8): the foliage, ornaments and
    // presents brighten with distance, up to the one unified
    // maximum. The camera arrives as a third arg (SeasonalDecor
    // passes it); without one the ramp reads the minimum.
    // The distance ramp for this frame (the minimum when the
    // camera is not passed — the tree never goes dark).
    let ramp = GLOW_MIN;
    if (camera && camera.position && _treeTmp) {
      group.getWorldPosition(_treeTmp);
      const d = _treeTmp.distanceTo(camera.position);
      ramp = distanceGlowIntensity(d, 1);
      // Foliage rides at 0.35 of the ramp (its wrap row): full ramp
      // emissive on a snow-dusted wrap washed the tree white at spawn.
      if (foliageMat) foliageMat.emissiveIntensity = ramp * 0.35;
      for (const m of ornMats) m.emissiveIntensity = ramp;
      for (const m of presentBoxMats) m.emissiveIntensity = ramp;
      if (presentRibbonMat) presentRibbonMat.emissiveIntensity = ramp;
    }
    for (const l of lightMeshes) {
      const tw = 0.6 + 0.4 * Math.sin(t * l.speed + l.phase);
      // Alternating bands (Merlin, Nov 27, 2026): one group is bright
      // while the other dims — the tree's lights alternate-blink
      // instead of all twinkling together. Floor 0.15 keeps the dim
      // group faintly lit, never black.
      const band = 0.15 + 0.85 * alternateBlinkFactor(t, l.group);
      const b = tw * (0.55 + pulse * 0.65) * band;
      // Glow materials are shared per colour now — blink rides on
      // per-sprite scale, never material opacity (Dec 16).
      const s = 0.7 + b * 0.8;
      l.glow.scale.set(s, s, 1);
    }
    for (const tl of treeLights) {
      tl.light.intensity = tl.base * (0.7 + pulse * 0.5 + Math.sin(t * 3 + tl.phase) * 0.12);
    }
    if (treeAura) {
      // The aura breathes with the same beat as the lights.
      treeAura.material.opacity = TREE_AURA_OPACITY * (0.85 + pulse * 0.3);
      const as = TREE_AURA_SCALE * (0.97 + pulse * 0.06);
      treeAura.scale.set(as, as, 1);
    }
    if (starMesh) {
      starMesh.rotation.y = t * 0.6;
      // GLOW RULE (Merlin, Dec 8): the star keeps its beat pulse,
      // breathing inside the unified range — the pulse is
      // normalised to 0..1 and rides on the distance ramp, so at
      // far distance it pulses 0.8..1.0 and up close it rests at
      // the 0.6 floor.
      const pulseNorm = Math.max(0, Math.min(1, (pulse - 0.55) / 0.5));
      starMesh.material.emissiveIntensity = Math.max(
        GLOW_MIN,
        Math.min(GLOW_MAX, ramp * (0.8 + 0.2 * pulseNorm)),
      );
    }
    if (starGlow) {
      starGlow.material.opacity = 0.55 + pulse * 0.4;
      const ss = 8 + pulse * 3;
      starGlow.scale.set(ss, ss, 1);
    }
    if (sunMesh) {
      // the blue sun swells with the beat instead of spinning
      const s = 1 + pulse * 0.2;
      sunMesh.scale.set(s, s, s);
    }
    if (sunGlow) {
      sunGlow.material.opacity = 0.55 + pulse * 0.4;
      const ss = 8 + pulse * 3;
      sunGlow.scale.set(ss, ss, 1);
    }
    for (let i = 0; i < ornaments.length; i++) {
      ornaments[i].rotation.y = t * 0.4 + i;
    }
  }

  function dispose() {
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    warmGlowTex.dispose();
  }

  return { group, update, dispose };
}
