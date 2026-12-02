// lib/fortress/snow-caps.js — snow on the mountain PEAKS (Merlin,
// Dec 2 ~03:17). "Wrap the peaks of the mountains in the snow texture
// and trim the baseline of the snow texture to look natural on the
// mountains peak."
//
// The snow sits on the peak, not the whole mountain: a cone cap over
// the top 45% of each spire (SNOW_CAP_FRACTION = 0.55 — the snow
// starts 55% up the mountain), slightly proud of the rock (1.03×)
// so it reads as a coat on the peak. The 13 portal mountains wear
// caps too — the caps start at 55% height, well above the portal
// faces at the bottom, so the faces stay clear. The 6 near shards
// keep their full shells (they are shards, not mountains).
//
// THE TRIMMED BASELINE: the lower edge of the snow — where it meets
// the rock — must look natural, no hard straight snowline. The cap
// texture is the snow image with its bottom edge feathered into a
// JAGGED edge: for each column x, the snowline sits at a height
// edge(x) that wanders up and down (a sum of sines, deterministic
// so every load reads the same), and the alpha ramps from opaque to
// transparent across a band around that edge. The snowline breaks
// up the way real snow does — tongues of snow running down between
// bare rock — instead of a straight cut. snowCapAlpha(nx, ny) is
// the pure form of that edge (testable without a DOM); the canvas
// composite in makeSnowCapTexture applies it to the loaded image.
// The texture repeats 4× around the cap (the drift bands read, as
// on the shells) and once up it (the fade runs once — repeating it
// would put a fade band mid-cap). Mirrored in every edge (the
// standing wrap rule) — the mirrored repeat also keeps the jagged
// edge continuous where the tiles meet.

import { SNOW_IMAGE } from './frost-textures.js';

/** Snow cap image (database entry 'fortress-snow'). */
export const SNOW_CAP_MAP = SNOW_IMAGE;

/** The snow starts this far up the mountain (0..1): the top 45% is snow. */
export const SNOW_CAP_FRACTION = 0.55;

/** The cap sits this much proud of the rock, so it reads as a coat.
 * 1.03 was too thin — on a 42 m spire the cap sat only ~0.06 m off
 * the rock at its middle, inside the depth buffer's precision at
 * 35 m, so the rock won the depth test and the cap rendered
 * invisible (z-fighting). 1.05 gives real clearance; the material
 * also carries a polygon offset (below) as a belt to the overhang's
 * braces. */
export const SNOW_CAP_OVERHANG = 1.05;

/** Semi-transparent, as the shells were — the rock shows through a little. */
export const SNOW_CAP_OPACITY = 0.85;

/** Drifts read: 4× around the cap, once up it (the fade runs once). */
export const SNOW_CAP_REPEAT_X = 4;
export const SNOW_CAP_REPEAT_Y = 1;

// Cap geometry for a cone of base radius r and height h: the cap is
// itself a cone over the top (1 - fraction) of the mountain, centred
// fraction/2 above the mountain's centre. Pure — returns
// { radius, height, yOffset } (yOffset is relative to the spire's
// centre, so the caller adds it to spire.y).
export function snowCapGeometry(r, h, fraction = SNOW_CAP_FRACTION) {
  const top = 1 - fraction;
  return {
    radius: r * top * SNOW_CAP_OVERHANG,
    height: h * top,
    yOffset: (h * fraction) / 2,
  };
}

// The snowline height (canvas-y fraction, 0 = top of the image,
// 1 = bottom) at column nx (0..1 across the image). The edge wanders
// around 0.72 of the height — the bottom ~28% of the image is the
// feathered zone — with three sine terms at whole multiples of 2π so
// the edge is periodic across the image width (no seam where the
// texture wraps). The wander is ±0.10 of the height: tongues of snow
// running down between bare rock, never a straight line.
export function snowCapEdge(nx) {
  return (
    0.72 +
    0.05 * Math.sin(nx * Math.PI * 2 * 2 + 1.7) +
    0.03 * Math.sin(nx * Math.PI * 2 * 5 + 4.2) +
    0.02 * Math.sin(nx * Math.PI * 2 * 11 + 0.6)
  );
}

// Alpha of the cap texture at (nx, ny) — nx, ny in [0, 1], ny = 0 at
// the TOP of the canvas (the cap's apex) and 1 at the BOTTOM (the
// cap's base, where the snow meets the rock). Opaque above the edge,
// transparent below it, ramping across a band 0.08 of the height
// wide so the edge feathers instead of cutting.
export function snowCapAlpha(nx, ny) {
  const edge = snowCapEdge(nx);
  const a = 0.5 - (ny - edge) / 0.08;
  return a < 0 ? 0 : a > 1 ? 1 : a;
}

// Build the cap texture: the snow image, drawn onto a canvas with its
// bottom edge feathered into the jagged snowline (snowCapAlpha). The
// texture exists immediately (blank until the image lands, a frame or
// two — the image is local) and fills in on load. The canvas is a
// FIXED size (the snow image's aspect) and is never resized after the
// texture is created: an earlier cut created the texture from a blank
// canvas and resized the canvas in the TextureLoader callback, and
// the GPU kept showing the blank canvas — the cap rendered invisible
// (black with transparency off), even though the CPU canvas held the
// filled snow image. The image loads directly with `new Image()` (the
// house pattern, as in lib/particles/sprites.js), drawn cover-fit
// into the fixed canvas before the fade is applied. Needs a browser
// (document + Image) — node tests cover the pure geometry + alpha
// functions and the composite with stubs, not a live load.
const SNOW_CAP_CANVAS_W = 1024;
const SNOW_CAP_CANVAS_H = 560;

export function makeSnowCapTexture(THREE, url = SNOW_CAP_MAP) {
  const canvas = document.createElement('canvas');
  canvas.width = SNOW_CAP_CANVAS_W;
  canvas.height = SNOW_CAP_CANVAS_H;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(SNOW_CAP_REPEAT_X, SNOW_CAP_REPEAT_Y);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    const w = canvas.width;
    const h = canvas.height;
    if (!g || !img.width || !img.height) return;
    const s = Math.max(w / img.width, h / img.height);
    const dw = img.width * s;
    const dh = img.height * s;
    g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    const data = g.getImageData(0, 0, w, h);
    const px = data.data;
    for (let y = 0; y < h; y++) {
      const ny = (y + 0.5) / h;
      for (let x = 0; x < w; x++) {
        const nx = (x + 0.5) / w;
        px[(y * w + x) * 4 + 3] = Math.round(255 * snowCapAlpha(nx, ny));
      }
    }
    g.putImageData(data, 0, 0);
    tex.needsUpdate = true;
  };
  img.onerror = () => { /* keep the blank texture — the cap stays invisible, the rock shows */ };
  img.src = url;
  return tex;
}

// Build one snow-cap material: the feathered snow texture on a
// standard material, semi-transparent like the shells. The polygon
// offset keeps the thin cap in front of the rock in the depth test
// (see SNOW_CAP_OVERHANG) — without it the cap z-fights the rock
// and vanishes at distance.
export function makeSnowCapMaterial(THREE, url = SNOW_CAP_MAP) {
  return new THREE.MeshStandardMaterial({
    map: makeSnowCapTexture(THREE, url),
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    opacity: SNOW_CAP_OPACITY,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
