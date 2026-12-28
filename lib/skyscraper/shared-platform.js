// Shared platform graphic (Merlin, Dec 28 2026): "all
// /skyscraper platforms share same graphic" — and yes, the
// Omega repo graphics already pulled in the Dec 28 footage
// batch. So every platform in /skyscraper wears the Omega
// Arch platform wrap: plaza portal plot slabs (saber,
// colosseum, store, hermes, excalibur, dragon, miles,
// hamunaptra, middle-earth, billboards, omega, restricted,
// vortex, abyssal gate), the four node-tower base platform
// discs, the Anubis base, the Colosseum base, and the
// discovery-ring platform discs out on the infinite land.
// Portal BODIES keep their own wraps — only platforms share.
//
// ONE texture load instance for the whole scene: the texture
// and materials are cached at module level, so Exterior and
// DiscoveryRings (and any later host) all draw from the same
// decoded image. Mirrored on every edge, emissive so the
// platforms read in the dark city. The graphic is the exact
// file the Omega Arch plot platform already wore
// (PLAZA_PORTALS.omega.platformWrap, verified in repo).
export const SHARED_PLATFORM_WRAP = '/textures/hub-olympus-omega/omega-background.jpg';
export const SHARED_PLATFORM_REPEAT = Object.freeze([2, 2]);
export const SHARED_PLATFORM_EMISSIVE_INTENSITY = 0.65;

let cachedTexture = null;
const cachedMaterials = new Map();

export function sharedPlatformTexture(THREE) {
  if (cachedTexture) return cachedTexture;
  const tex = new THREE.TextureLoader().load(SHARED_PLATFORM_WRAP);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(SHARED_PLATFORM_REPEAT[0], SHARED_PLATFORM_REPEAT[1]);
  cachedTexture = tex;
  return tex;
}

// fog:false variant for the far discovery discs (they must
// read from the plaza, like their rings/beacons); same one
// texture load either way, only the material shell differs.
export function sharedPlatformMaterial(THREE, { fog = true } = {}) {
  const key = fog ? 'fog' : 'nofog';
  if (cachedMaterials.has(key)) return cachedMaterials.get(key);
  const tex = sharedPlatformTexture(THREE);
  const material = new THREE.MeshStandardMaterial({
    map: tex, emissive: '#ffffff', emissiveMap: tex,
    emissiveIntensity: SHARED_PLATFORM_EMISSIVE_INTENSITY,
    roughness: 0.35, metalness: 0.2, fog,
  });
  cachedMaterials.set(key, material);
  return material;
}
