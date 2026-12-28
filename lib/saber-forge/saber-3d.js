// lib/saber-forge/saber-3d.js — the forged saber as a REAL 3D
// OBJECT (Merlin, Dec 28 2026: "sabers must be 3D objects not
// flat, graphics wrap properly, all parts wrappable").
//
// One builder, every surface: the forge bench preview
// (app/saber-forge/page.jsx, drag to orbit) and the in-hand
// viewmodel (components/alien-predator/shared-scene.jsx) mount
// the SAME group, so the saber you build is the saber you hold.
// Before this, the bench preview was a flat SVG and the 3D
// viewmodel ignored graphic wraps entirely.
//
// EVERY part is wrappable — blade, emitter (incl. the needle
// guard spike), body, crystal window, grip (bands included) and
// pommel (spike / loop ring / crystal orb included). Every mesh
// is a UV-mapped three.js primitive (cylinder / cone / torus /
// sphere) tagged userData.saberPart, and its material carries
// the part's catalog graphic with MirroredRepeatWrapping on
// BOTH axes (house wrap rule: mirrored in every edge, so the
// graphic tiles seamlessly around the part). The only unwrapped
// meshes are the blade's white-hot core + tip — the core stays
// white by design; the glow sheath around it carries the blade
// wrap and the blade colour.
//
// Coordinates match the old viewmodel: grip centre at the
// origin, hilt roughly y -0.11..0.21, blade rising +Y from
// y 0.20, unit-height blade group scaled by metres x ignition.

import * as THREE from 'three';
import {
  SABER_WRAP_COMPONENTS,
  saberBladeMetres,
  saberBodyById,
  saberCrystalById,
  saberGripById,
  sanitizeSaberDesign,
} from './saber-forge.js';

/** Every wrappable part of the saber (blade included). */
export const SABER_3D_PARTS = SABER_WRAP_COMPONENTS;

// Graphic tiling per part: repeats around x along. Mirrored on
// both axes, so any repeat count stays seamless.
const WRAP_REPEAT = {
  blade: [2, 3],
  emitter: [2, 1],
  body: [2, 1],
  grip: [2, 2],
  pommel: [2, 1],
  crystal: [1, 1],
};

const TEX_CACHE = new Map();

/** Load a catalog graphic as a mirrored wrap texture for a part.
 *  Headless (node tests) gets a mirrored placeholder so materials
 *  still carry the wrap; the browser loads the real art. Cached
 *  per src+part — shared, never disposed with a single saber. */
export function loadSaberWrapTexture(src, part) {
  const [rx, ry] = WRAP_REPEAT[part] || [1, 1];
  const key = `${src}|${rx}|${ry}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
  let tex;
  if (typeof document === 'undefined') {
    const data = new Uint8Array([200, 190, 175, 255]);
    tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  } else {
    try {
      tex = new THREE.TextureLoader().load(src);
    } catch {
      return null; // no image loader — caller keeps its tint
    }
  }
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  TEX_CACHE.set(key, tex);
  return tex;
}

/** Standard material for a hilt part: the part's graphic wrap
 *  (true colours, plus a low emissive copy so it reads in the
 *  dark — the house glow floor) or its plain finish colour. */
function partMaterial(part, design, base) {
  const wrap = design.wraps && design.wraps[part];
  const tex = wrap ? loadSaberWrapTexture(wrap.src, part) : null;
  if (!tex) return new THREE.MeshStandardMaterial({ ...base });
  return new THREE.MeshStandardMaterial({
    ...base,
    color: '#ffffff',
    map: tex,
    emissiveMap: tex,
    emissive: '#ffffff',
    emissiveIntensity: 0.28,
  });
}

function mesh(part, geometry, material, position, rotation) {
  const m = new THREE.Mesh(geometry, material);
  m.userData.saberPart = part;
  if (position) m.position.set(position[0], position[1], position[2]);
  if (rotation) m.rotation.set(rotation[0], rotation[1], rotation[2]);
  return m;
}

const cyl = (rt, rb, h, seg = 20, open = false) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
const torus = (r, tube) => new THREE.TorusGeometry(r, tube, 10, 28);
const cone = (r, h, seg = 16) => new THREE.ConeGeometry(r, h, seg);
const sphere = (r) => new THREE.SphereGeometry(r, 20, 14);

/**
 * Build the saber. Returns a handle:
 *   group          — mount this (origin at the grip)
 *   setDesign(d)   — rebuild only when the design actually changes
 *   setBlade(ignite, hum) — ignition 0..1 + hum 0..1 per frame
 *   light          — the blade point light (null if opts.light false)
 *   dispose()      — frees geometries/materials (wrap textures are
 *                    cached + shared, left alone)
 */
export function buildSaber3D(rawDesign, opts = {}) {
  const group = new THREE.Group();
  group.name = 'forged-saber-3d';
  let design = sanitizeSaberDesign(rawDesign);
  let designKey = '';
  let bladeGroup = null;
  let glowMat = null;
  let sheathMat = null;
  let crystalMat = null;
  let light = null;

  function clear() {
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    group.clear();
    bladeGroup = null; glowMat = null; sheathMat = null;
    crystalMat = null; light = null;
  }

  function rebuild() {
    clear();
    const body = saberBodyById(design.body);
    const grip = saberGripById(design.grip);
    const crystal = saberCrystalById(design.crystal);
    const metal = { color: '#3a4150', roughness: 0.35, metalness: 0.85 };
    const gold = { color: '#c9a227', roughness: 0.35, metalness: 0.85 };
    const steel = { color: '#9aa7b4', roughness: 0.3, metalness: 0.9 };

    const emitterMat = partMaterial('emitter', design, metal);
    const emitterAccent = partMaterial('emitter', design, gold);
    const emitterSteel = partMaterial('emitter', design, steel);
    const bodyMat = partMaterial('body', design, {
      color: body ? body.colour : '#23262e', roughness: 0.35, metalness: 0.8,
    });
    const gripMat = partMaterial('grip', design, {
      color: grip ? grip.colour : '#15181f', roughness: 0.8, metalness: 0.2,
    });
    const bandMat = partMaterial('grip', design, {
      color: '#8a94a2', roughness: 0.4, metalness: 0.8,
    });
    const pommelMat = partMaterial('pommel', design, metal);
    const pommelAccent = partMaterial('pommel', design, gold);
    const pommelSteel = partMaterial('pommel', design, steel);

    // Crystal window: graphic true-colour in diffuse, crystal
    // colour in the emissive glow.
    const crystalWrap = design.wraps && design.wraps.crystal;
    const crystalTex = crystalWrap ? loadSaberWrapTexture(crystalWrap.src, 'crystal') : null;
    crystalMat = new THREE.MeshStandardMaterial({
      color: crystalTex ? '#ffffff' : (crystal ? crystal.colour : '#67e8f9'),
      map: crystalTex || undefined,
      emissive: crystal ? crystal.colour : '#67e8f9',
      emissiveMap: crystalTex || undefined,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    // Crystal-orb pommel: pommel wrap over the crystal's glow.
    const orbWrap = design.wraps && design.wraps.pommel;
    const orbTex = orbWrap ? loadSaberWrapTexture(orbWrap.src, 'pommel') : null;
    const orbMat = new THREE.MeshStandardMaterial({
      color: orbTex ? '#ffffff' : (crystal ? crystal.colour : '#67e8f9'),
      map: orbTex || undefined,
      emissive: crystal ? crystal.colour : '#67e8f9',
      emissiveMap: orbTex || undefined,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });

    // ── Grip + bands (bands wear the grip wrap too) ──
    group.add(mesh('grip', cyl(0.021, 0.023, 0.13), gripMat, [0, 0.02, 0]));
    const bands = grip ? grip.bands : 0;
    for (let i = 0; i < bands; i += 1) {
      group.add(mesh('grip', torus(0.023, 0.004), bandMat,
        [0, -0.03 + i * 0.026, 0], [Math.PI / 2, 0, 0]));
    }

    // ── Body + collars + crystal window with bezel ──
    group.add(mesh('body', cyl(0.024, 0.022, 0.09), bodyMat, [0, 0.125, 0]));
    group.add(mesh('body', torus(0.0235, 0.0035), bodyMat, [0, 0.082, 0], [Math.PI / 2, 0, 0]));
    group.add(mesh('body', torus(0.0245, 0.0035), bodyMat, [0, 0.168, 0], [Math.PI / 2, 0, 0]));
    group.add(mesh('body', torus(0.0145, 0.0032), bodyMat, [0, 0.125, 0.0215]));
    group.add(mesh('crystal', sphere(0.013), crystalMat, [0, 0.125, 0.023]));

    // ── Emitter variants (every piece wears the emitter wrap) ──
    if (design.emitter === 'flared-bell') {
      const bellMat = partMaterial('emitter', design, { ...metal, side: THREE.DoubleSide });
      group.add(mesh('emitter', cyl(0.042, 0.024, 0.045, 24, true), bellMat, [0, 0.19, 0]));
      group.add(mesh('emitter', torus(0.042, 0.004), emitterAccent, [0, 0.2125, 0], [Math.PI / 2, 0, 0]));
      group.add(mesh('emitter', cyl(0.024, 0.024, 0.014), emitterMat, [0, 0.172, 0]));
    } else if (design.emitter === 'crown-teeth') {
      group.add(mesh('emitter', cyl(0.026, 0.024, 0.022), emitterMat, [0, 0.18, 0]));
      for (let i = 0; i < 4; i += 1) {
        group.add(mesh('emitter', cone(0.009, 0.055, 10), emitterAccent,
          [Math.cos(i * Math.PI / 2 + Math.PI / 4) * 0.024, 0.205,
            Math.sin(i * Math.PI / 2 + Math.PI / 4) * 0.024]));
      }
    } else if (design.emitter === 'needle-guard') {
      group.add(mesh('emitter', cyl(0.025, 0.023, 0.03), emitterMat, [0, 0.18, 0]));
      group.add(mesh('emitter', torus(0.0255, 0.0035), emitterAccent, [0, 0.195, 0], [Math.PI / 2, 0, 0]));
      // The guard spike itself — wrappable like the rest.
      group.add(mesh('emitter', cone(0.008, 0.11, 10), emitterSteel, [0.038, 0.21, 0]));
      group.add(mesh('emitter', cyl(0.004, 0.004, 0.04, 10), emitterSteel,
        [0.02, 0.16, 0], [0, 0, Math.PI / 2]));
    } else { // halo-ring
      group.add(mesh('emitter', cyl(0.026, 0.024, 0.025), emitterMat, [0, 0.178, 0]));
      group.add(mesh('emitter', torus(0.03, 0.006), emitterAccent, [0, 0.196, 0], [Math.PI / 2, 0, 0]));
    }

    // ── Pommel variants (every piece wears the pommel wrap) ──
    if (design.pommel === 'spike') {
      group.add(mesh('pommel', cyl(0.024, 0.02, 0.016), pommelMat, [0, -0.052, 0]));
      group.add(mesh('pommel', cone(0.02, 0.06), pommelSteel, [0, -0.09, 0], [Math.PI, 0, 0]));
    } else if (design.pommel === 'loop-ring') {
      group.add(mesh('pommel', cyl(0.024, 0.02, 0.016), pommelMat, [0, -0.052, 0]));
      group.add(mesh('pommel', torus(0.028, 0.006), pommelAccent, [0, -0.09, 0]));
    } else if (design.pommel === 'crystal-orb') {
      group.add(mesh('pommel', cyl(0.024, 0.02, 0.016), pommelMat, [0, -0.052, 0]));
      group.add(mesh('pommel', sphere(0.026), orbMat, [0, -0.086, 0]));
    } else { // flat-cap
      group.add(mesh('pommel', cyl(0.027, 0.027, 0.02), pommelAccent, [0, -0.052, 0]));
      group.add(mesh('pommel', cyl(0.02, 0.02, 0.01), pommelMat, [0, -0.066, 0]));
    }

    // ── Blade: glow sheath + wrapped sheath + white-hot core ──
    const bladeWrap = design.wraps && design.wraps.blade;
    const bladeTex = bladeWrap ? loadSaberWrapTexture(bladeWrap.src, 'blade') : null;
    glowMat = new THREE.MeshBasicMaterial({
      color: design.bladeColour,
      map: bladeTex || undefined,
      transparent: true, opacity: 0.4, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    sheathMat = new THREE.MeshBasicMaterial({
      // With a wrap the graphic shows true-colour over the glow;
      // without one the sheath is the blade colour itself.
      color: bladeTex ? '#ffffff' : design.bladeColour,
      map: bladeTex || undefined,
      transparent: true, opacity: 0.85, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    bladeGroup = new THREE.Group();
    bladeGroup.position.set(0, 0.2, 0);
    bladeGroup.add(mesh('blade', cyl(0.034, 0.034, 1, 16, true), glowMat, [0, 0.5, 0]));
    bladeGroup.add(mesh('blade', cyl(0.016, 0.016, 1, 16), sheathMat, [0, 0.5, 0]));
    const core = mesh('blade', cyl(0.008, 0.008, 1, 12), coreMat, [0, 0.5, 0]);
    core.userData.saberCore = true; // white-hot by design, unwrapped
    const tip = mesh('blade', sphere(0.012), coreMat, [0, 1, 0]);
    tip.userData.saberCore = true;
    bladeGroup.add(core, tip);
    group.add(bladeGroup);

    if (opts.light !== false) {
      light = new THREE.PointLight(design.bladeColour, 3, 7);
      light.position.set(0, 0.55, 0.05);
      group.add(light);
    }
    designKey = JSON.stringify(design);
  }

  rebuild();

  return {
    group,
    get design() { return design; },
    get light() { return light; },
    /** Swap the design; rebuilds the object only on real change. */
    setDesign(next) {
      const clean = sanitizeSaberDesign(next);
      if (JSON.stringify(clean) === designKey) return false;
      design = clean;
      rebuild();
      return true;
    },
    /** Per-frame blade state: ignition 0..1, hum 0..1. The glow
     *  breathes floor -> max, never fully dark while lit. */
    setBlade(ignite, hum = 0.5) {
      const ig = Math.max(0, Math.min(1, Number.isFinite(ignite) ? ignite : 0));
      const h = Math.max(0, Math.min(1, Number.isFinite(hum) ? hum : 0.5));
      if (bladeGroup) {
        bladeGroup.visible = ig > 0.01;
        bladeGroup.scale.set(1, Math.max(0.001, ig * saberBladeMetres(design)), 1);
      }
      if (glowMat) glowMat.opacity = (0.3 + h * 0.22) * ig;
      if (sheathMat) sheathMat.opacity = 0.85 * ig;
      if (crystalMat) crystalMat.emissiveIntensity = 1.2 + h * 0.8;
      if (light) light.intensity = (2.4 + h * 2.2) * ig;
    },
    dispose() { clear(); },
  };
}
