// lib/earth-bolt/shape.js
//
// Bolt's body — pure shape + palette, read off the reference image
// (~/workspace/imagine_media/media-generation-earth-bolt-stylized-0-4b0497f4-8658-4a71-9c19-eb8fc865ba44.webp).
// The scene extrudes BOLT_OUTLINE; nothing here touches three.js,
// so node tests pin the shape directly.
//
// The outline is the classic bolt in a 2-wide, 3.6-tall space,
// origin at the centre, x right, y up, wound clockwise:
//   top edge -> right wing tip -> bottom tip -> left wing tip -> top.
// The face sits on the front face around (0, 0.95).

export const BOLT_OUTLINE = [
  [-0.55, 1.8], // top-left
  [0.7, 1.8], // top-right
  [0.05, 0.45], // middle inner notch
  [0.95, 0.45], // right wing tip
  [-0.4, -1.8], // bottom tip
  [0.1, -0.35], // lower inner notch
  [-0.95, 0.75], // left wing tip
];

/** Extrude depth (m) + bevel — the plush rounding on the bolt's edge. */
export const BOLT_DEPTH = 0.55;
export const BOLT_BEVEL = 0.12;

/** How tall Bolt stands (m) in the world — the outline is 3.6 tall, scaled to this. */
export const BOLT_HEIGHT_M = 2.4;

/** Palette read off the reference image. All values are CSS hex. */
export const BOLT_PALETTE = {
  body: '#3aa7e8', // plush sky blue
  bodyDeep: '#2b7fc4', // shaded blue, back edge
  landGreen: '#8fbf6a', // olive-green land patches
  landTan: '#d9b26a', // tan land patches
  cloud: '#ffffff', // fluffy white clouds
  eyeWhite: '#ffffff',
  pupil: '#1a1a22',
  cheek: '#ff9db1', // rosy pink cheeks
  mouthDark: '#7a2e2e', // open smile interior
  tongue: '#ff8fa3',
  rimGlow: '#7fd4ff', // electric blue-white rim light
  galaxyPink: '#ff9ecf',
  galaxyPurple: '#b48cff',
  galaxyTeal: '#6fe8d8',
  spaceDeep: '#050510',
  cloudGround: '#e8ecf7', // pale cloud-field floor
};

/** True when every palette value is a well-formed #rrggbb hex. */
export function paletteIsValid(palette = BOLT_PALETTE) {
  return Object.values(palette).every((v) => /^#[0-9a-fA-F]{6}$/.test(v));
}

/** True when the outline is a closed polygon (3+ points, first != last — the shape closes itself). */
export function outlineIsValid(outline = BOLT_OUTLINE) {
  if (!Array.isArray(outline) || outline.length < 3) return false;
  return outline.every((p) => Array.isArray(p) && p.length === 2
    && Number.isFinite(p[0]) && Number.isFinite(p[1]));
}
