// lib/hawkins/wraps.js — Hawkins texture-wrap register.
// Merlin, Dec 24 2026, after the black-screen fix: "Once you have
// fixed it, make sure it's got everything wrapped and such."
// Every surface in the Vecna Hunt wears a catalog wrap, mirrored
// in every edge: sky dome, blood sun, ground + Upside-Down overlay
// + veins, road + dashes (home and streamed chunks), welcome sign,
// church, radio station + tower, water tower, arcade, houses +
// roofs + windows, graveyard, streetlights, Creel house, vine
// trees, portal ring/disc/beam/pylons, bicycle, clock traces,
// psychic orbs, tracer trail, the fallback bodies (placeholder
// avatar, procedural Mind Flayer, procedural demo-bats) and the
// GLB characters themselves (the Studio exports carry no UVs, so
// the loader box-projects UVs and dresses each model in its wrap).
// Tint rides on top of the wrap — never instead of it. Exempt by
// design: glow sprites and the lightning line (light, not surface)
// and the shared CharacterPicker / BackpackHud (their own homes).

import * as THREE from 'three';

export const HAWKINS_WRAPS = {
  sky: '/textures/christmas-light-drive/night-sky.jpg',
  bloodSun: '/textures/blood/blood.jpg',
  ground: '/textures/blade-runner/floor-ash.jpg',
  upsideGround: '/textures/blade-runner/ruins/ruin-moss-vines.jpg',
  vein: '/textures/blood/blood.jpg',
  road: '/textures/blade-runner/track-asphalt.jpg',
  dash: '/textures/blood/blood.jpg',
  signBoard: '/textures/blade-runner/ruin-weathered-wood.jpg',
  signLetters: '/textures/blood/blood.jpg',
  post: '/textures/quidditch/bludger-iron.jpg',
  church: '/textures/excalibur/courtyard-stone.jpg',
  roof: '/textures/hub/workshop/workshop-roof.jpg',
  window: '/textures/christmas-light-drive/house-window-lit.jpg',
  radio: '/textures/blade-runner/ruin-concrete.jpg',
  tower: '/textures/quidditch/bludger-iron.jpg',
  beacon: '/textures/blood/blood.jpg',
  waterTank: '/textures/blade-runner/ruin-corrugated-rusted.jpg',
  arcade: '/textures/blade-runner/ruin-concrete.jpg',
  neon: '/textures/god-planets/shared-portal-shimmer.jpg',
  house: '/textures/christmas-light-drive/house-wall.jpg',
  gravestone: '/textures/blade-runner/ruin-marble.jpg',
  lampMetal: '/textures/quidditch/bludger-iron.jpg',
  creel: '/textures/blade-runner/ruin-weathered-wood.jpg',
  trunk: '/textures/blade-runner/ruin-bark.jpg',
  vine: '/textures/alien-predator/ap-predator-trunks-vines.jpg',
  portal: '/textures/god-planets/shared-portal-shimmer.jpg',
  pylon: '/textures/blade-runner/ruin-concrete.jpg',
  bikeFrame: '/textures/ghost-rider/hot-metal.jpg',
  bikeTire: '/textures/quidditch/bludger-iron.jpg',
  bikeSeat: '/textures/agora/tunic-cloth.jpg',
  traceBody: '/textures/blade-runner/ruin-charred-wood.jpg',
  traceFace: '/textures/gold/gold-scratched.jpg',
  psychicOrb: '/textures/god-planets/shared-portal-shimmer.jpg',
  tracer: '/textures/gold/gold-scratched.jpg',
  avatarCloth: '/textures/agora/tunic-cloth.jpg',
  avatarSkin: '/textures/blood/blood.jpg',
  avatarVisor: '/textures/blood/blood.jpg',
  flayerBody: '/textures/alien-predator/ap-predator-trunks-vines.jpg',
  batBody: '/textures/blood/blood.jpg',
};

// The GLB cast: one wrap per manifest id (loader dresses the model
// in it under the manifest tint). Humans wear cloth/wood tones,
// the Upside-Down things wear blood and vine.
export const HAWKINS_CHARACTER_WRAPS = {
  eleven: '/textures/agora/tunic-cloth.jpg',
  eddie: '/textures/blade-runner/ruin-charred-wood.jpg',
  hopper: '/textures/agora/tunic-cloth.jpg',
  vecna: '/textures/blood/blood.jpg',
  demogorgon: '/textures/blood/blood.jpg',
  demobats: '/textures/blade-runner/ruin-bark.jpg',
  'mind-flayer': '/textures/alien-predator/ap-predator-trunks-vines.jpg',
  'mind-flayer-hybrid': '/textures/blood/blood.jpg',
};

const cache = new Map();

/** Load a catalog wrap, mirrored in every edge. */
export function loadHawkinsWrap(file, repeatX = 1, repeatY = 1) {
  const key = `${file}|${repeatX}|${repeatY}`;
  if (cache.has(key)) return cache.get(key);
  let tex;
  if (typeof document === 'undefined') {
    // Headless (node tests): a mirrored placeholder so materials
    // still carry a wrap; the browser loads the real catalog art.
    const data = new Uint8Array([200, 190, 175, 255]);
    tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  } else {
    try {
      tex = new THREE.TextureLoader().load(file);
    } catch {
      return null; // no image loader — caller keeps its tint
    }
  }
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/**
 * A fresh wrapped standard material (tint rides over the wrap).
 * The wrap is also the emissive map at low strength so the graphic
 * reads in Hawkins' dark instead of going black between lamps —
 * the house glow floor, on the surface itself.
 */
export function hawkinsWrapMaterial(file, opts = {}, repeatX = 1, repeatY = 1) {
  const tex = loadHawkinsWrap(file, repeatX, repeatY);
  const { emissiveIntensity = 0.32, ...rest } = opts;
  return new THREE.MeshStandardMaterial({
    map: tex || undefined,
    emissiveMap: tex || undefined,
    emissive: rest.color !== undefined ? rest.color : 0xffffff,
    emissiveIntensity,
    roughness: 0.9,
    metalness: 0.05,
    ...rest,
  });
}

/** A fresh wrapped basic material for glowing surfaces. */
export function hawkinsWrapBasic(file, opts = {}, repeatX = 1, repeatY = 1) {
  const tex = loadHawkinsWrap(file, repeatX, repeatY);
  return new THREE.MeshBasicMaterial({
    map: tex || undefined,
    ...opts,
  });
}

/**
 * The Studio GLB exports carry no TEXCOORDs. Box-project UVs from
 * bind-pose position + normal (dominant axis wins) so the wrap
 * actually maps across the body instead of sampling one texel.
 * No-op when the geometry already has UVs.
 */
export function ensureWrapUVs(geometry, scale = 0.08) {
  if (!geometry || geometry.attributes.uv) return geometry;
  const pos = geometry.attributes.position;
  if (!pos) return geometry;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const nor = geometry.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (nx >= ny && nx >= nz) { u = z; v = y; }
    else if (ny >= nx && ny >= nz) { u = x; v = z; }
    else { u = x; v = y; }
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}
