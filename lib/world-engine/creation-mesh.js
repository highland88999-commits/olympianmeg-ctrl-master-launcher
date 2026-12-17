// World Engine — creation mesh: the ONE builder of a forged asset's 3D
// mesh, shared by the live preview (MiniViewport) and the profile
// download (creation-download.js).
//
// Moved here verbatim from MiniViewport's build switch (Nov 15, 2026):
// the preview and the downloaded file are built by the same code from
// the same generation_params, so they can never drift apart. THREE is
// passed in so this lib stays bundler-agnostic; the builders themselves
// are client-side (canvas textures for the Omega badge and the particle
// sprites), exactly as the preview already was.
import { buildWeapon } from './weapon-builder.js';
import { buildWeatherSystem } from './weather-builder.js';
import { buildWorld } from './world-builder.js';
import { makeOmegaBadge } from '../omega-brand.js';

const THEME_COLORS = {
  weapon: 0xffd700,
  character: 0xff00ff,
  object: 0x00ffcc,
  vehicle: 0xff5500,
  weather: 0x0055ff,
  world: 0x00f0ff,
  asset_link: 0x00ff00,
};

export function creationThemeColor(category) {
  return THEME_COLORS[category] || 0xffffff;
}

// buildCreationMesh(THREE, category, params) -> THREE.Object3D.
// The mesh the preview shows and the mesh the download exports.
// Weather systems carry their sky color on mesh.userData.skyColor and
// their per-frame behaviour on mesh.userData.update, exactly as the
// preview consumes them.

// Forged character figure (Merlin, Dec 17, 2026): the avatar /
// card preview used to be a plain magenta capsule — "garbage".
// A proper idle-pose figure instead: head, torso, arms resting
// at the sides (never T-pose), legs and boots, suit colours
// from the forge params when they carry any, lit trim so it
// reads at card size. Height from params scales the figure.
function hexOr(v, fallback) {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;
}
export function buildCharacterFigure(THREE, p) {
  const params = p || {};
  const suit = hexOr(params.suitColor || params.color || params.primaryColor, '#2b2f6e');
  const trim = hexOr(params.glowColor || params.accentColor || params.secondaryColor, '#22d3ee');
  const skin = hexOr(params.skinColor, '#c9976b');
  const hair = hexOr(params.hairColor, '#1c1410');
  const mat = (color, rough = 0.65) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.08 });
  const glowMat = new THREE.MeshStandardMaterial({ color: trim, emissive: trim, emissiveIntensity: 0.85, roughness: 0.4 });
  const g = new THREE.Group();
  const add = (geo, material, x, y, z, rz = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (rz) m.rotation.z = rz;
    g.add(m);
    return m;
  };
  // Legs + boots (feet planted, slight stance).
  for (const side of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.11, 0.52, 4, 12), mat(suit), side * 0.16, 0.42, 0, side * 0.04);
    add(new THREE.BoxGeometry(0.17, 0.1, 0.34), mat('#14141c', 0.5), side * 0.17, 0.05, 0.05);
    add(new THREE.TorusGeometry(0.115, 0.018, 8, 20), glowMat, side * 0.16, 0.72, 0).rotation.x = Math.PI / 2;
  }
  // Torso: tapered capsule, chest trim stripe.
  const torso = add(new THREE.CapsuleGeometry(0.3, 0.52, 6, 18), mat(suit, 0.55), 0, 1.12, 0);
  torso.scale.set(1.12, 1, 0.78);
  add(new THREE.BoxGeometry(0.07, 0.62, 0.03), glowMat, 0, 1.14, 0.235);
  add(new THREE.TorusGeometry(0.3, 0.022, 8, 24), glowMat, 0, 0.84, 0).rotation.x = Math.PI / 2;
  // Arms resting at the sides, elbows softly bent — idle pose.
  for (const side of [-1, 1]) {
    const upper = add(new THREE.CapsuleGeometry(0.09, 0.34, 4, 12), mat(suit), side * 0.42, 1.24, 0, side * 0.22);
    upper.rotation.x = -0.06;
    const fore = add(new THREE.CapsuleGeometry(0.075, 0.3, 4, 12), mat(suit), side * 0.52, 0.88, 0.05, side * 0.1);
    fore.rotation.x = -0.28;
    add(new THREE.SphereGeometry(0.085, 14, 12), mat(skin, 0.7), side * 0.55, 0.66, 0.12);
    add(new THREE.SphereGeometry(0.13, 14, 12), mat(suit, 0.5), side * 0.38, 1.44, 0);
  }
  // Neck + head + hair cap, facing the camera.
  add(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 12), mat(skin, 0.7), 0, 1.56, 0);
  add(new THREE.SphereGeometry(0.21, 24, 18), mat(skin, 0.65), 0, 1.78, 0);
  const hairCap = add(new THREE.SphereGeometry(0.225, 24, 18), mat(hair, 0.85), 0, 1.84, -0.035);
  hairCap.scale.set(1, 0.82, 1);
  for (const side of [-1, 1]) {
    add(new THREE.SphereGeometry(0.028, 10, 8), glowMat, side * 0.075, 1.8, 0.195);
  }
  const h = typeof params.height === 'number' && params.height > 0.5 && params.height < 4
    ? params.height : 1.8;
  g.scale.setScalar(h / 2.0);
  return g;
}

export function buildCreationMesh(THREE, category, params) {
  const p = params || {};
  const themeHex = creationThemeColor(category);
  let geometry;
  let material;
  let mesh;

  if (category !== 'weapon') {
    material = new THREE.MeshStandardMaterial({
      color: themeHex,
      emissive: themeHex,
      emissiveIntensity: 0.4,
      wireframe: category === 'world',
      transparent: true,
      opacity: 0.9,
    });
  }

  switch (category) {
    case 'weapon':
      // CoD-level procedural build with gold Omega branding.
      mesh = buildWeapon(THREE, p);
      mesh.rotation.y = Math.PI / 2; // side profile to the camera
      mesh.position.y = 0.85;
      break;
    case 'character':
      mesh = buildCharacterFigure(THREE, p);
      break;
    case 'object':
    case 'asset_link':
      geometry = new THREE.BoxGeometry(p.scale?.x || 1, p.scale?.y || 1, p.scale?.z || 1);
      break;
    case 'vehicle':
      geometry = new THREE.BoxGeometry(2, 0.8, 4);
      if (p.speed) geometry.scale(1, 1, 1 + p.speed * 0.005);
      break;
    case 'world':
      // Textured procedural planet: displaced terrain, biome colors,
      // atmosphere shell, slow spin, gold Ω stamp (inside buildWorld).
      mesh = buildWorld(THREE, p);
      mesh.position.y = 0.4;
      break;
    case 'weather': {
      // Full weather system: rain, snow, fog, storm, ash, clear — each with
      // its own particles, palette, and per-frame behavior.
      mesh = buildWeatherSystem(THREE, p);
      mesh.position.y = 0.5;
      break;
    }
    default:
      geometry = new THREE.BoxGeometry(1, 1, 1);
  }

  if (!mesh) mesh = new THREE.Mesh(geometry, material);

  // Golden Ω brand stamp on every forge preview (weapons brand inside buildWeapon).
  // Each badge is placed for the category: chest emblem, front decal, hood mark, floating stamp.
  if (category === 'character') {
    const badge = makeOmegaBadge(THREE, 0.22);
    badge.position.set(0.17, 1.3, 0.26); // chest emblem, clear of the trim stripe
    mesh.add(badge);
  } else if (category === 'object' || category === 'asset_link') {
    const badge = makeOmegaBadge(THREE, 0.3);
    const depth = p.scale?.z || 1;
    badge.position.set(0, 0, depth / 2 + 0.012); // front face
    mesh.add(badge);
  } else if (category === 'vehicle') {
    const badge = makeOmegaBadge(THREE, 0.4);
    badge.position.set(0, 0.1, 2.012); // hood/front mark
    mesh.add(badge);
  }
  // world carries its Ω stamp inside buildWorld; weather is raw particles.

  if (category === 'character') mesh.position.y = 0.02; // boots on the ground plane
  if (category === 'object' || category === 'asset_link') mesh.position.y = (p.scale?.y || 1) / 2;
  if (category === 'vehicle') mesh.position.y = 0.4;

  return mesh;
}
