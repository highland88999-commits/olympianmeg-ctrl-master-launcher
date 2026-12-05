// lib/textures/ghost-aura.js — the ghost-aura wrap (Merlin, Dec 5, 2026).
// Pure module: takes THREE so node tests can stub it. Node-safe —
// a DataTexture over a generated RGBA buffer, no DOM canvas, no
// document, no image file.
//
// Merlin asked (Dec 4 ~23:56): "Do I need to make a texture to
// wrap the model in for that ghost aura? Or have you got that
// covered?" — and then (Dec 4 ~23:57): "Let the round try... I'm
// not sure how to describe it to gemini so, I'll let you take the
// reins on that one." So the round designed it, from the Land of
// the Dead's own theme — the Dust world: pink cloudy sky, dead
// trees, grave markers. The wrap should read as a ghost, pale and
// ethereal, in that theme. If he doesn't like the look on his
// phone, he'll send a texture then.
//
// THE DESIGN — "Dust-pale wisp": a pale lavender-white veil, faint
// Dust-rose tendrils rising like breath from the hem, grave-pale
// speckles. The rose is Dust's own pink (#e8c8d8 light, #d9a0c0
// deep — the sky's rose, thinned to a wisp). The veil thins toward
// the top so the figure fades upward like breath. It wraps the
// soul-copy model the same way the granite wraps the statue model
// (mirrored S+T), and drifts upward 0.01/s so it feels alive.
//
//   HOME: the soul copies in the Land of the Dead — the LoD round
//     applies it to the soul-copy models when it builds them. No
//     3D soul-copy model exists yet (Dec 5 ~06:00, verified), so
//     nothing renders this wrap today; the module + catalog entry
//     + tests are the round's half, the LoD round's wiring is the
//     other half.
//   MIRRORED IN EVERY EDGE: the standing wrap rule — the texture
//     tiles mirrored on S and T so it runs on seamlessly, no seams.
//   LIGHT MAKES IT FEEL ALIVE: the wrap drifts upward
//     (GHOST_AURA_SCROLL_Y offset units per second) and the
//     material carries a pale-lavender emissive so the ghost reads
//     in the Dust gloom without any new light.

/** The ghost-aura wrap image (database entry 'ghost-aura'). No file:
 *  the wrap is generated — texturePath('ghost-aura') is null. */
export const GHOST_AURA_MAP = null;

/** DataTexture size: the veil is painted 128 wide, 256 tall. */
export const GHOST_AURA_WIDTH = 128;
export const GHOST_AURA_HEIGHT = 256;

/** The generated RGBA buffer is width × height × 4 bytes. */
export const GHOST_AURA_BYTES = GHOST_AURA_WIDTH * GHOST_AURA_HEIGHT * 4;

/** Dust-rose, light and deep — the sky's rose, thinned to a wisp. */
export const GHOST_AURA_ROSE_LIGHT = '#e8c8d8';
export const GHOST_AURA_ROSE_DEEP = '#d9a0c0';

/** Pale-lavender emissive, so the ghost reads in the Dust gloom. */
export const GHOST_AURA_EMISSIVE = 0xcfc4e8;
export const GHOST_AURA_EMISSIVE_INTENSITY = 0.35;

/** The wrap is a veil: mostly there, never solid. */
export const GHOST_AURA_OPACITY = 0.85;

/** Upward drift: the wisp rises like breath (acid-pools rate). */
export const GHOST_AURA_SCROLL_Y = 0.01;

// Local seeded PRNG (mulberry32) — the same shape ShadeFigure
// uses, so the wisp is identical on every device for a seed.
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Paint the wisp into an RGBA buffer, row 0 = the hem (v = 0).
//   base: pale lavender-white veil, thinning toward the top;
//   tendrils: Dust-rose columns that wobble as they rise, strongest
//     at the hem and fading upward; grave-pale speckles throughout.
export function paintGhostAuraData(width = GHOST_AURA_WIDTH, height = GHOST_AURA_HEIGHT, seed = 7) {
  const data = new Uint8Array(width * height * 4);
  const rand = mulberry32(seed);
  const tendrils = [];
  for (let i = 0; i < 9; i += 1) {
    tendrils.push({
      x: rand() * width,
      w: 4 + rand() * 9,
      phase: rand() * Math.PI * 2,
      amp: 2 + rand() * 5,
    });
  }
  for (let y = 0; y < height; y += 1) {
    const v = y / height; // 0 at the hem, 1 at the top
    const veilAlpha = 205 * (0.72 + 0.28 * (1 - v));
    for (let x = 0; x < width; x += 1) {
      let rose = 0;
      for (const t of tendrils) {
        const cx = t.x + Math.sin(v * Math.PI * 2.2 + t.phase) * t.amp;
        const d = Math.abs(x - cx);
        if (d < t.w) {
          const fall = 1 - d / t.w;
          rose = Math.max(rose, fall * fall * (0.55 + 0.45 * (1 - v)));
        }
      }
      // Base veil (236, 232, 246) lerped toward Dust-rose
      // (225, 185, 205) where a tendril passes.
      const r = Math.round(236 + (225 - 236) * rose);
      const g = Math.round(232 + (185 - 232) * rose);
      const b = Math.round(246 + (205 - 246) * rose);
      const a = Math.min(235, Math.round(veilAlpha + rose * 30));
      const o = (y * width + x) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = a;
    }
  }
  // Grave-pale speckles, heavier toward the hem.
  for (let i = 0; i < 320; i += 1) {
    const y = Math.floor((1 - Math.pow(rand(), 0.6)) * height);
    const x = Math.floor(rand() * width);
    const o = (y * width + x) * 4;
    data[o] = 200;
    data[o + 1] = 195;
    data[o + 2] = 215;
    data[o + 3] = 150;
  }
  return data;
}

// Build the ghost-aura texture: a DataTexture over the painted
// wisp, mirrored in every edge (the standing wrap rule).
export function makeGhostAuraTexture(THREE, seed = 7) {
  const data = paintGhostAuraData(GHOST_AURA_WIDTH, GHOST_AURA_HEIGHT, seed);
  const tex = new THREE.DataTexture(data, GHOST_AURA_WIDTH, GHOST_AURA_HEIGHT, THREE.RGBAFormat);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Build one ghost-aura wrap material (a soul-copy model). The
// texture carries the pale veil, so the colour stays white; the
// pale-lavender emissive keeps the ghost readable in the gloom.
export function makeGhostAuraMaterial(THREE, seed = 7) {
  return new THREE.MeshStandardMaterial({
    map: makeGhostAuraTexture(THREE, seed),
    color: 0xffffff,
    emissive: GHOST_AURA_EMISSIVE,
    emissiveIntensity: GHOST_AURA_EMISSIVE_INTENSITY,
    transparent: true,
    opacity: GHOST_AURA_OPACITY,
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
  });
}

// Animate the aura: drift the texture upward (offset.y DOWN),
// so the wisp rises like breath. Pure in (dt): the offset
// advances and wraps into [0, 1).
export function scrollGhostAura(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.y = (((tex.offset.y - GHOST_AURA_SCROLL_Y * dt) % 1) + 1) % 1;
}
