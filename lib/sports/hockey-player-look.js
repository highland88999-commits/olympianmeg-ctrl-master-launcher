// lib/sports/hockey-player-look.js — procedural hockey-player look: skates + fallback body.
//
// CGI, no model files. The Tripo GLB players (lib/sports/player-models.js)
// are a single skinned mesh with NO skate meshes, so skates are attached at
// runtime to the foot bones — exact positions, and it works for both the
// field player's stance and the goalie's wider, crouched stance. The
// procedural fallback (used when the GLB fails to load) gets the same
// treatment built in: jersey torso, white helmet, legs, skates, goalie pads.

import * as THREE from 'three';

const SKATE_BOOT_COLOR = '#1f2937'; // dark boot
const SKATE_BLADE_COLOR = '#cbd5e1'; // steel blade
const PANTS_COLOR = '#0a0a0a'; // black pants, always (Merlin)
const HELMET_COLOR = '#f8fafc';
// Hockey Round 4 (Merlin, Nov 29): GLB players wear BLACK helmets — CGI,
// same family as the fallback's white helmet, but black, both teams.
// #111111, not pure black: it catches a highlight so the helmet reads as
// a shape, not a hole.
const BLACK_HELMET_COLOR = '#111111';

// Measured stances (GLB scene space, from the real files): field player feet
// at x ±0.11, ankle y 0.09; goalie feet at x ±0.19, ankle y 0.07. Used only
// when a model has no foot bones at all — the runtime bone read is the truth.
const FALLBACK_FOOT_X = 0.2;
const FALLBACK_ANKLE_HEIGHT = 0.16;

// Hockey Round 4 — helmet geometry (RENDERED metres, i.e. group-local units
// on the outer player group, which is unscaled; the model inside is x1.8).
// Measured from the real GLBs (glb_measure4): field head centre ~y 1.60,
// radius ~0.15; goalie head centre ~y 1.31, radius ~0.16. A 0.207 dome
// centred 0.09 above the head bone covers the whole head with a small
// shell overhang on both files; the front lip reads as a helmet brim.
export const BLACK_HELMET_RADIUS = 0.207;
export const BLACK_HELMET_FLATTEN = 0.88;
export const BLACK_HELMET_RAISE = 0.09;

/**
 * Find a bone by its Mixamo base name, whatever spelling the loader gave
 * it. three.js sanitizes ':' out of node names on load, so the file's
 * 'mixamorig:LeftFoot' arrives as 'mixamorigLeftFoot' — the old code only
 * tried the colon form and NEVER matched, so skates silently took the
 * fallback stance. Try colon, colon-less, then bare.
 */
export function findBone(model, baseName) {
  let found = null;
  model.traverse((o) => {
    if (found) return;
    if (o.name === `mixamorig:${baseName}` || o.name === `mixamorig${baseName}` || o.name === baseName) found = o;
  });
  return found;
}

/**
 * A single ice skate: boot + steel blade. Origin at the ankle; the blade
 * bottom sits at local y = -ankleHeight (the ice), the boot wraps the foot.
 * The blade runs along local +z — the model's forward (toe direction).
 */
export function makeSkate(ankleHeight = FALLBACK_ANKLE_HEIGHT) {
  const g = new THREE.Group();
  const bootMat = new THREE.MeshStandardMaterial({ color: SKATE_BOOT_COLOR, roughness: 0.5 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: SKATE_BLADE_COLOR, roughness: 0.25, metalness: 0.8 });
  const ah = Math.max(0.08, ankleHeight);
  // Boot: from just below the ankle down to the blade holder.
  const bootH = Math.max(0.05, ah - 0.05);
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, bootH, 0.30), bootMat);
  boot.position.set(0, -ah + bootH / 2 + 0.03, 0.02);
  // Steel blade: thin, at ice level.
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.32), bladeMat);
  blade.position.set(0, -ah + 0.025, 0.02);
  g.add(boot, blade);
  return g;
}

/**
 * Attach skates to a loaded GLB player model. `model` must already be added
 * to `group` (the player group, sitting on the ice at y=0) — foot-bone world
 * positions are read at runtime, so the placement is exact whatever the
 * model's bind pose. Returns the skate groups added (2 normally, 0 only if
 * the model has no foot bones AND the fallback stance could not be used).
 */
export function attachSkatesToModel(model, group) {
  group.updateWorldMatrix(true, true);
  const skates = [];
  const bones = [];
  for (const boneName of ['LeftFoot', 'RightFoot']) {
    const bone = findBone(model, boneName);
    if (bone) bones.push(bone);
  }
  if (bones.length === 0) {
    // No foot bones (unexpected rig): fall back to the measured stance.
    for (const sx of [-1, 1]) {
      const skate = makeSkate(FALLBACK_ANKLE_HEIGHT);
      skate.position.set(sx * FALLBACK_FOOT_X, FALLBACK_ANKLE_HEIGHT, 0);
      group.add(skate);
      skates.push(skate);
    }
    return skates;
  }
  for (const bone of bones) {
    const wp = new THREE.Vector3();
    bone.getWorldPosition(wp);
    const lp = group.worldToLocal(wp.clone());
    const skate = makeSkate(lp.y);
    skate.position.set(lp.x, lp.y, lp.z);
    group.add(skate);
    skates.push(skate);
  }
  return skates;
}

/**
 * Cache the bones of a loaded GLB player for the procedural animation
 * (round 5). Stores each bone's REST Euler (a pose rotation is ADDED to it —
 * the Mixamo bones carry non-zero rest rotations, e.g. Hips 1.57 about X, so
 * replacing the rotation puts the limbs ~90 deg off) and the Hips bone's
 * rest position + the parent-space DOWN direction (the armature's axes are
 * permuted — local Z is world Y — so the hips drop is applied along the
 * measured down direction, not along local Y).
 * Returns null if the model has no Hips bone (procedural fallback).
 */
export function cachePlayerBones(model, modelScale = 1.8) {
  const hips = findBone(model, 'Hips');
  if (!hips) return null;
  const names = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
    'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
    'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
  const bones = {};
  const restRot = {};
  for (const n of names) {
    const b = findBone(model, n);
    if (!b) continue;
    bones[n] = b;
    restRot[n] = [b.rotation.x, b.rotation.y, b.rotation.z];
  }
  // Down direction in the Hips bone's PARENT space: world (0,-1,0) mapped
  // through the parent's world matrix, so the drop works whatever way the
  // armature is oriented.
  const parent = hips.parent;
  const wp = new THREE.Vector3();
  hips.getWorldPosition(wp);
  const down = new THREE.Vector3(wp.x, wp.y - 1, wp.z);
  const p0 = parent ? parent.worldToLocal(wp.clone()) : wp.clone();
  const p1 = parent ? parent.worldToLocal(down) : down;
  const downDir = p1.sub(p0).normalize();
  return {
    bones, restRot, modelScale,
    hipsBase: hips.position.clone(), hipsDownDir: downDir,
    footBones: { left: bones.LeftFoot || null, right: bones.RightFoot || null },
    headBone: bones.Head || null,
  };
}

/**
 * Apply a pose from lib/sports/hockey-animation.js to a cached bone set:
 * each bone rotation = rest + pose, and the Hips bone drops along its
 * measured down direction (hipsDrop is in rendered metres).
 */
export function applyPlayerPose(cache, pose) {
  if (!cache || !pose) return;
  for (const [name, [rx, ry, rz]] of Object.entries(pose.bones)) {
    const b = cache.bones[name];
    if (!b) continue;
    const r = cache.restRot[name];
    if (!r) continue;
    b.rotation.set(r[0] + rx, r[1] + ry, r[2] + rz);
  }
  const hips = cache.bones.Hips;
  if (hips && Number.isFinite(pose.hipsDrop)) {
    hips.position.copy(cache.hipsBase)
      .addScaledVector(cache.hipsDownDir, pose.hipsDrop / cache.modelScale);
  }
}
/**
 * A real jersey shell (Hockey Round 5): a CGI garment — torso + wide short
 * sleeves — worn over the flat team-colour body, replacing the old "HH"/"MA"
 * disc. The front face wears a canvas texture: team colour + white stripes
 * + the picked Hoodie design image as chest art + the player's roster
 * number + hem stripe. The back face wears the number, drawn straight
 * (round 6: a box's -z face does NOT flip the texture — the old pre-mirror
 * drew it backwards, "19" read as "er" on Merlin's phone). The
 * shell is a child of the player GROUP (not a bone): the spine leans inside
 * it by at most ~0.25 rad and the shell is oversized, so the lean never
 * pokes through. Goalies get the same shell scaled up.
 *
 * The canvas drawing is split into pure draw functions (node-testable with
 * a stub 2d context); makeJerseyShell owns the THREE group + the textures
 * and loads the design image into the canvas when it lands.
 */
export const JERSEY_SHELL = {
  torso: { w: 0.74, h: 0.68, d: 0.44, y: 1.06 },
  sleeve: { w: 0.30, h: 0.34, d: 0.40, x: 0.44, y: 1.28 },
  hem: { h: 0.06, y: 0.73 },
  cuff: { h: 0.05, y: 1.12 },
  goalieScale: 1.15,
};

function initialsOf(name) {
  return (name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

/**
 * Draw the jersey front (chest) on a 2d context. Pure — node-testable.
 * @param {object} x - a 2d canvas context (real or stub)
 * @param {number} w - canvas width, @param {number} h - canvas height
 * @param {{ teamColor: string, number: number|string, designImage?: object|null, designName?: string }} o
 */
// Round 7: the Hoodie graphic WRAPS the whole jersey. The bundled preview
// is a front-view hoodie mockup — wrapping it as-is would bake the
// drawstrings + kangaroo pocket into the print. Instead we sample the
// all-over print from a clean torso panel (left of the drawstrings, above
// the pocket) and mirror-tile it full-bleed across front, back, sides,
// sleeves and hood. Crop is in fractions of the preview image.
export const JERSEY_ART_CROP = { x: 0.205, y: 0.15, w: 0.235, h: 0.44 };
export const JERSEY_ART_CROP_BACK = { x: 0.56, y: 0.15, w: 0.235, h: 0.44 };

/** Fill a canvas with the cropped Hoodie print, mirror-tiled. Pure. */
export function drawJerseyArt(x, w, h, o) {
  const color = o.teamColor || '#2563eb';
  x.fillStyle = color;
  x.fillRect(0, 0, w, h);
  const img = o.designImage;
  if (!img || !x.drawImage) return false;
  const iw = img.naturalWidth || img.width || 0;
  const ih = img.naturalHeight || img.height || 0;
  if (!iw || !ih) return false;
  const crop = o.back ? JERSEY_ART_CROP_BACK : JERSEY_ART_CROP;
  const sx = crop.x * iw;
  const sy = crop.y * ih;
  const sw = crop.w * iw;
  const sh = crop.h * ih;
  // Two mirrored tiles across, one tall tile down: the print reads at
  // hoodie scale, seams mirror instead of cutting.
  const tileW = w / 2;
  for (let i = 0; i < 2; i++) {
    x.save();
    if (i % 2 === 1 && x.translate && x.scale) { x.translate((i + 1) * tileW, 0); x.scale(-1, 1); x.drawImage(img, sx, sy, sw, sh, 0, 0, tileW, h); }
    else x.drawImage(img, sx, sy, sw, sh, i * tileW, 0, tileW, h);
    x.restore();
  }
  // A whisper of team colour so the two teams still read apart.
  x.fillStyle = color;
  x.globalAlpha = 0.14;
  x.fillRect(0, 0, w, h);
  x.globalAlpha = 1;
  return true;
}

function drawNumberBand(x, w, h, number, cy, fontFrac) {
  // Number stays big and readable OVER the busy print: solid team band
  // with white trim + outlined white digits.
  const bandH = h * (fontFrac + 0.10);
  x.fillStyle = 'rgba(8,15,30,0.72)';
  x.fillRect(0, cy - bandH / 2, w, bandH);
  x.fillStyle = '#f8fafc';
  x.fillRect(0, cy - bandH / 2, w, h * 0.018);
  x.fillRect(0, cy + bandH / 2 - h * 0.018, w, h * 0.018);
  x.font = `800 ${Math.round(h * fontFrac)}px sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (x.strokeText) { x.strokeStyle = 'rgba(8,15,30,0.9)'; x.lineWidth = Math.max(3, h * 0.012); x.strokeText(String(number ?? ''), w / 2, cy); }
  x.fillStyle = '#f8fafc';
  x.fillText(String(number ?? ''), w / 2, cy);
}

export function drawJerseyFront(x, w, h, o) {
  const color = o.teamColor || '#2563eb';
  if (o.designImage && drawJerseyArt(x, w, h, o)) {
    x.fillStyle = '#f8fafc';
    x.fillRect(0, h * 0.06, w, h * 0.045);
    x.fillRect(0, h * 0.93, w, h * 0.05);
    drawNumberBand(x, w, h, o.number, h * 0.70, 0.32);
    return;
  }
  const grad = x.createLinearGradient ? x.createLinearGradient(0, 0, 0, h) : null;
  if (grad) {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, color);
    x.fillStyle = grad;
  } else {
    x.fillStyle = color;
  }
  x.fillRect(0, 0, w, h);
  // Shoulder stripe + hem stripe.
  x.fillStyle = '#f8fafc';
  x.fillRect(0, h * 0.10, w, h * 0.05);
  x.fillRect(0, h * 0.93, w, h * 0.05);
  // Chest art: the picked Hoodie design image, or the monogram until it
  // lands. Kept high on the chest so the roster number below it has room
  // to read (Soccer Round fix: the number used to sit at 0.78, nearly on
  // the hem, and the game's top-down camera foreshortened it to a sliver).
  const cx = w / 2;
  const artY = h * 0.36;
  const artR = w * 0.20;
  if (o.designImage && x.drawImage) {
    // The selected hoodie/sweater graphic WRAPS the jersey: full-bleed
    // across the chest, team-colour tint at the edges, number over it.
    x.save();
    x.globalAlpha = 0.92;
    x.drawImage(o.designImage, 0, h * 0.08, w, h * 0.84);
    x.restore();
    x.fillStyle = color;
    x.globalAlpha = 0.18; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
    x.fillStyle = '#f8fafc';
    x.fillRect(0, h * 0.10, w, h * 0.05);
    x.fillRect(0, h * 0.93, w, h * 0.05);
  } else {
    // Missing-graphic fallback (Merlin, Dec 16): the 'Veins in the
    // Mountains' hoodie preview URL 403s, so its jersey wore a bare
    // monogram. Draw procedural topographic-vein contour art across
    // the chest instead — every missing graphic gets real art, and
    // Veins reads as veins. Deterministic waves, no image needed.
    if (x.beginPath && x.moveTo && x.lineTo && x.stroke) {
      x.save && x.save();
      x.strokeStyle = 'rgba(248,250,252,0.75)';
      x.lineWidth = Math.max(2, w * 0.008);
      for (let ring = 0; ring < 7; ring++) {
        const rr = artR * (0.45 + ring * 0.34);
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const wob = 1 + 0.16 * Math.sin(a * 3 + ring * 1.7) + 0.08 * Math.sin(a * 5 - ring);
          const px = cx + Math.cos(a) * rr * 1.25 * wob;
          const py = artY + Math.sin(a) * rr * 0.82 * wob;
          if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.stroke();
      }
      // A vein branching down from the contours.
      x.beginPath();
      x.moveTo(cx, artY + artR * 0.4);
      x.lineTo(cx - w * 0.05, artY + artR * 1.05);
      x.lineTo(cx + w * 0.03, artY + artR * 1.45);
      x.stroke();
      x.restore && x.restore();
    }
    x.fillStyle = '#f8fafc';
    x.beginPath();
    x.arc(cx, artY, artR, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = color;
    x.font = `800 ${Math.round(artR * 0.9)}px sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(initialsOf(o.designName), cx, artY + 2);
  }
  // Roster number, big, below the art — near the back number's presence
  // (font 0.34 of the face, centred at 0.74), so it reads on the chest
  // from the game's top-down camera instead of hiding near the hem.
  x.fillStyle = '#f8fafc';
  x.font = `800 ${Math.round(h * 0.34)}px sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(String(o.number ?? ''), cx, h * 0.74);
}

/**
 * Draw the jersey back: team colour + the roster number, drawn straight.
 * The box's -z face does not flip the texture, so no pre-mirror: the
 * number reads correctly from behind as drawn. Pure — node-testable.
 */
export function drawJerseyBack(x, w, h, o) {
  const color = o.teamColor || '#2563eb';
  if (o.designImage && drawJerseyArt(x, w, h, { ...o, back: true })) {
    x.fillStyle = '#f8fafc';
    x.fillRect(0, h * 0.06, w, h * 0.045);
    x.fillRect(0, h * 0.93, w, h * 0.05);
    drawNumberBand(x, w, h, o.number, h * 0.50, 0.40);
    return;
  }
  x.fillStyle = color;
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#f8fafc';
  x.fillRect(0, h * 0.10, w, h * 0.05);
  x.fillRect(0, h * 0.93, w, h * 0.05);
  // Round 6: drawn straight, NO pre-mirror. BoxGeometry's -z face does not
  // flip the texture, so the old translate(w,0)+scale(-1,1) drew the number
  // backwards — Merlin's phone read "19" as "er" from behind.
  x.fillStyle = '#f8fafc';
  x.font = `800 ${Math.round(h * 0.42)}px sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(String(o.number ?? ''), w / 2, h * 0.52);
}

export function makeJerseyShell({ teamColor = '#2563eb', number = 0, isGoalie = false, design = null, bodyShape = 'rounded' } = {}) {
  // Round 6: the design arrives WITH the shell. Round 5 created the shell
  // design-less and only set it after the GLB promise settled — on Merlin's
  // phone the shell rendered "?" plates, so no shell may ever be created
  // without its design again.
  const state = { teamColor, number, isGoalie, design: null, designImage: null };
  const group = new THREE.Group();
  const hasDoc = typeof document !== 'undefined' && document.createElement;
  let frontCanvas = null;
  let backCanvas = null;
  let artCanvas = null;
  let frontTex = null;
  let backTex = null;
  let artTex = null;
  const redraw = () => {
    if (!frontCanvas) return;
    drawJerseyFront(frontCanvas.getContext('2d'), frontCanvas.width, frontCanvas.height, {
      teamColor: state.teamColor, number: state.number,
      designImage: state.designImage, designName: state.design ? state.design.name : '',
    });
    drawJerseyBack(backCanvas.getContext('2d'), backCanvas.width, backCanvas.height, {
      teamColor: state.teamColor, number: state.number,
      designImage: state.designImage, designName: state.design ? state.design.name : '',
    });
    if (artCanvas) {
      const ax = artCanvas.getContext('2d');
      if (!drawJerseyArt(ax, artCanvas.width, artCanvas.height, {
        teamColor: state.teamColor, designImage: state.designImage,
      })) { ax.fillStyle = state.teamColor; ax.fillRect(0, 0, artCanvas.width, artCanvas.height); }
    }
    if (frontTex) frontTex.needsUpdate = true;
    if (backTex) backTex.needsUpdate = true;
    if (artTex) artTex.needsUpdate = true;
  };
  const plainMat = new THREE.MeshStandardMaterial({ color: state.teamColor, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  let frontMat = plainMat;
  let backMat = plainMat;
  let artMat = plainMat;
  if (hasDoc) {
    frontCanvas = document.createElement('canvas');
    frontCanvas.width = 512; frontCanvas.height = 512;
    backCanvas = document.createElement('canvas');
    backCanvas.width = 512; backCanvas.height = 512;
    artCanvas = document.createElement('canvas');
    artCanvas.width = 512; artCanvas.height = 512;
    frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    backTex = new THREE.CanvasTexture(backCanvas);
    backTex.colorSpace = THREE.SRGBColorSpace;
    artTex = new THREE.CanvasTexture(artCanvas);
    artTex.colorSpace = THREE.SRGBColorSpace;
    frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.55 });
    backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.55 });
    // Art-only material (no number): torso, shoulders, sleeves, hood.
    artMat = new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.55, side: THREE.DoubleSide });
  }
  const S = JERSEY_SHELL;
  if (bodyShape === 'rounded') {
    // Proper body (Merlin, Dec 16 — soccer, then hockey on his word):
    // no box torso. A tapered, elliptical torso with shoulders, the
    // hoodie design WRAPPING the chest and sides on a curved panel,
    // the number wrapping the back, capsule sleeves wearing the
    // graphic. This is the DEFAULT shell now; 'box' is legacy only.
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.35, 0.42, 6, 18),
      artMat,
    );
    torso.scale.set(1.08, 1, 0.66);
    torso.position.y = S.torso.y;
    torso.name = 'jersey-torso-rounded';
    group.add(torso);
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 12), artMat);
    shoulders.scale.set(1.25, 0.55, 0.68);
    shoulders.position.y = S.torso.y + 0.30;
    group.add(shoulders);
    // Curved chest wrap: open cylinder segment facing +z.
    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.385, 0.36, 0.66, 24, 1, true, -1.05, 2.1),
      new THREE.MeshStandardMaterial({ map: frontTex || null, color: frontTex ? '#ffffff' : state.teamColor, roughness: 0.55, side: THREE.DoubleSide }),
    );
    chest.scale.set(1.08, 1, 0.66);
    chest.position.y = S.torso.y;
    chest.name = 'jersey-chest-wrap';
    group.add(chest);
    // Back panel centred on -z (theta pi): the old segment reused the
    // chest's -1.05 start, so the number panel sat ON the chest.
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(0.385, 0.36, 0.66, 24, 1, true, Math.PI - 1.05, 2.1),
      new THREE.MeshStandardMaterial({ map: backTex || null, color: backTex ? '#ffffff' : state.teamColor, roughness: 0.55, side: THREE.DoubleSide }),
    );
    back.scale.set(1.08, 1, 0.66);
    back.position.y = S.torso.y;
    back.name = 'jersey-back-wrap';
    group.add(back);
    group.userData.wrapMats = [chest.material, back.material];
    for (const sx of [-1, 1]) {
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 4, 12), artMat);
      sleeve.position.set(sx * S.sleeve.x, S.sleeve.y, 0);
      sleeve.rotation.z = sx * 0.5;
      group.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.035, 8, 16), whiteMat);
      cuff.position.set(sx * (S.sleeve.x + 0.10), S.cuff.y - 0.04, 0);
      cuff.rotation.z = sx * 0.5;
      cuff.rotation.x = Math.PI / 2;
      group.add(cuff);
    }
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.035, 8, 24), whiteMat);
    hem.scale.set(1.08, 0.66, 1);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = S.hem.y + 0.03;
    group.add(hem);
  }
  {
    // Round 7: a real 3D hood behind the neck, wearing the same print —
    // it is a hoodie jersey. Open shell (partial sphere) + rim + the two
    // drawstrings on the chest. Sits behind/below the helmet so it never
    // covers the head, and reads from behind and the side at phone range.
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 20, 14, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.72),
      artMat,
    );
    hood.scale.set(1.05, 1.12, 1);
    hood.position.set(0, 1.46, -0.10);
    hood.rotation.x = -0.38;
    hood.name = 'jersey-hood';
    group.add(hood);
    const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 22), artMat);
    hoodRim.scale.set(1.05, 1.15, 1);
    hoodRim.position.set(0, 1.50, -0.16);
    hoodRim.rotation.x = 0.5;
    hoodRim.name = 'jersey-hood-rim';
    group.add(hoodRim);
    const stringMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 });
    for (const sx of [-1, 1]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.30, 6), stringMat);
      cord.position.set(sx * 0.07, 1.24, 0.27);
      cord.rotation.x = 0.10;
      cord.name = 'jersey-drawstring';
      group.add(cord);
    }
    group.userData.hood = hood;
  }
  if (bodyShape !== 'rounded') {
    // Torso: [right, left, top, bottom, front(+z, canvas), back(-z, canvas)].
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(S.torso.w, S.torso.h, S.torso.d),
      [frontMat, frontMat, plainMat, plainMat, frontMat, backMat], // design wraps sides too
    );
    torso.position.y = S.torso.y;
    group.add(torso);
    // Wide short sleeves, angled slightly down-out; white cuffs.
    for (const sx of [-1, 1]) {
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(S.sleeve.w, S.sleeve.h, S.sleeve.d), artMat); // sleeves wear the graphic
      sleeve.position.set(sx * S.sleeve.x, S.sleeve.y, 0);
      sleeve.rotation.z = -sx * 0.12;
      group.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(S.sleeve.w + 0.02, S.cuff.h, S.sleeve.d + 0.02), whiteMat);
      cuff.position.set(sx * (S.sleeve.x + 0.02), S.cuff.y, 0);
      cuff.rotation.z = -sx * 0.12;
      group.add(cuff);
    }
    // Hem stripe around the torso bottom.
    const hem = new THREE.Mesh(new THREE.BoxGeometry(S.torso.w + 0.02, S.hem.h, S.torso.d + 0.02), whiteMat);
    hem.position.y = S.hem.y;
    group.add(hem);
  }
  if (isGoalie) group.scale.setScalar(S.goalieScale);
  redraw();
  const shell = {
    group,
    get teamColor() { return state.teamColor; },
    get number() { return state.number; },
    get design() { return state.design; },
    get artLoaded() { return !!state.designImage; },
    get hood() { return group.userData.hood || null; },
    setColor(hex) {
      state.teamColor = hex;
      plainMat.color.set(hex);
      redraw();
    },
    setNumber(n) {
      state.number = n;
      redraw();
    },
    setDesign(design) {
      state.design = design || null;
      state.designImage = null;
      redraw();
      // Round 7: load the BUNDLED same-origin art first — the runtime
      // Printful CDN load failed silently on Merlin's phone (no onerror
      // originally; a tainted canvas can also fail WebGL upload in
      // Safari). The CDN preview is only a fallback if the local file is
      // somehow missing, and then with crossOrigin so it cannot taint.
      const artUrl = design && (design.localImage || design.image);
      if (artUrl && typeof Image !== 'undefined' && frontCanvas) {
        const img = new Image();
        if (/^https?:/.test(artUrl)) img.crossOrigin = 'anonymous';
        img.onerror = () => {
          if (shell.design !== design) return;
          if (design.localImage && design.image && img.src.indexOf(design.localImage) !== -1) {
            const retry = new Image();
            retry.crossOrigin = 'anonymous';
            retry.onerror = () => { if (shell.design === design) { state.designImage = null; redraw(); } };
            retry.onload = () => { if (shell.design === design) { state.designImage = retry; redraw(); } };
            retry.src = design.image;
          } else { state.designImage = null; redraw(); }
        };
        img.onload = () => {
          if (shell.design !== design) return; // a newer pick superseded it
          state.designImage = img;
          redraw();
        };
        img.src = artUrl;
      }
    },
  };
  // The design is worn from the first frame: setDesign redraws with the
  // real monogram at once and starts the chest-art image load, so the
  // initial design-less redraw above never reaches a rendered frame.
  if (design) shell.setDesign(design);
  return shell;
}

/**
 * Anchor record for the per-frame helmet + skate re-anchor (round 5): once
 * the animation moves the limbs, the helmet and skates — positioned from
 * the bones ONCE at load — would detach. Each frame the page calls
 * updateAttachmentAnchors, which re-reads the foot/head bone world
 * positions and the rotation DELTA since load (so the blade pitches with
 * the foot and the helmet tilts with the head).
 */
export function makeAttachmentAnchors(model, group, skates, helmet) {
  group.updateWorldMatrix(true, true);
  const groupQuat = new THREE.Quaternion();
  group.getWorldQuaternion(groupQuat);
  const invGroup = groupQuat.clone().invert();
  const anchors = { skates: [], helmet: null };
  const footNames = ['LeftFoot', 'RightFoot'];
  for (let i = 0; i < (skates || []).length; i++) {
    const bone = findBone(model, footNames[i] || '');
    if (!bone) continue;
    const qw = new THREE.Quaternion();
    bone.getWorldQuaternion(qw);
    const base = invGroup.clone().multiply(qw);
    anchors.skates.push({ mesh: skates[i], bone, baseQuat: base, baseQuatInv: base.clone().invert() });
  }
  if (helmet) {
    const head = findBone(model, 'Head');
    if (head) {
      const qw = new THREE.Quaternion();
      head.getWorldQuaternion(qw);
      const base = invGroup.clone().multiply(qw);
      anchors.helmet = { mesh: helmet, bone: head, baseQuat: base, baseQuatInv: base.clone().invert() };
    }
  }
  return anchors;
}

export function updateAttachmentAnchors(group, anchors) {
  if (!anchors) return;
  group.updateWorldMatrix(true, true);
  const groupQuat = new THREE.Quaternion();
  group.getWorldQuaternion(groupQuat);
  const invGroup = groupQuat.clone().invert();
  const wp = new THREE.Vector3();
  const qw = new THREE.Quaternion();
  const tmpQ = new THREE.Quaternion();
  for (const s of anchors.skates) {
    s.bone.getWorldPosition(wp);
    s.mesh.position.copy(group.worldToLocal(wp.clone()));
    s.bone.getWorldQuaternion(qw);
    tmpQ.copy(invGroup).multiply(qw).multiply(s.baseQuatInv);
    s.mesh.quaternion.copy(tmpQ);
  }
  if (anchors.helmet) {
    const h = anchors.helmet;
    h.bone.getWorldPosition(wp);
    const lp = group.worldToLocal(wp.clone());
    h.mesh.position.set(lp.x, lp.y + BLACK_HELMET_RAISE, lp.z);
    h.bone.getWorldQuaternion(qw);
    tmpQ.copy(invGroup).multiply(qw).multiply(h.baseQuatInv);
    h.mesh.quaternion.copy(tmpQ);
  }
}

/**
 * A black CGI helmet: flattened dome + small front lip. Pure numbers live
 * in BLACK_HELMET_* above so tests can pin them without a renderer.
 */
export function makeBlackHelmet() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: BLACK_HELMET_COLOR, roughness: 0.35, metalness: 0.1 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(BLACK_HELMET_RADIUS, 16, 12), mat);
  dome.scale.y = BLACK_HELMET_FLATTEN;
  dome.castShadow = true;
  g.add(dome);
  // Front lip — the model faces local +z (toes point +z), so the lip sits
  // forward of the dome centre.
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.025, 0.12), mat);
  lip.position.set(0, -0.02, BLACK_HELMET_RADIUS * 0.62);
  lip.castShadow = true;
  g.add(lip);
  g.userData.helmetColor = BLACK_HELMET_COLOR;
  return g;
}

/**
 * Attach a black CGI helmet to a loaded GLB player model. The head-bone
 * world position is read at runtime (so the crouched goalie, whose head
 * sits lower and forward, gets its helmet in the right place too) and the
 * helmet is added to the player group at that point, raised to the measured
 * head centre. The pose is static (no animation clips), so the runtime
 * measurement IS the head position at every camera angle and through the
 * goal cinematic. Returns the helmet group, or null if no head bone exists.
 * GLB path only — the procedural fallback keeps its own white helmet.
 */
export function attachHelmetToModel(model, group) {
  group.updateWorldMatrix(true, true);
  const head = findBone(model, 'Head');
  if (!head) return null;
  const wp = new THREE.Vector3();
  head.getWorldPosition(wp);
  const lp = group.worldToLocal(wp.clone());
  const helmet = makeBlackHelmet();
  helmet.position.set(lp.x, lp.y + BLACK_HELMET_RAISE, lp.z);
  group.add(helmet);
  return helmet;
}

/**
 * Full procedural hockey player (GLB fallback): jersey torso, white helmet,
 * dark legs, skates, and — for goalies — wider leg pads. Same ~1.8 m height
 * as the GLB players, so nothing about reach or pickup changes.
 *
 * opts (Hockey Round 2, order 2 — bodies must read at phone distance):
 *   fabric — a THREE texture for the jersey (the seeded weave from
 *     jerseyMaps), so the flat solid reads as cloth under the lights.
 *   emissiveIntensity — 0..1: how much the jersey glows in its own
 *     colour, so the team colour reads in the arena light.
 */
export function makeProceduralHockeyPlayer(teamColor, isGoalie = false, opts = {}) {
  const g = new THREE.Group();
  const jersey = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.5 });
  if (opts.fabric) jersey.map = opts.fabric;
  if (opts.emissiveIntensity > 0) {
    jersey.emissive = new THREE.Color(teamColor);
    jersey.emissiveIntensity = opts.emissiveIntensity;
  }
  // The page re-points the jersey (colour/fabric/glow) when the picked
  // design changes; the helmet + pants are NOT the jersey and stay dark.
  g.userData.jerseyMat = jersey;
  const dark = new THREE.MeshStandardMaterial({ color: PANTS_COLOR, roughness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: HELMET_COLOR, roughness: 0.3 });
  // Torso (jersey): tapered elliptical capsule + shoulders + neck —
  // a proper body, never a box (Merlin, Dec 16).
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(isGoalie ? 0.46 : 0.35, isGoalie ? 0.55 : 0.42, 6, 18),
    jersey
  );
  torso.scale.set(1.08, 1, 0.66);
  torso.position.y = isGoalie ? 1.02 : 1.06;
  torso.name = 'jersey-torso-rounded';
  g.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(isGoalie ? 0.44 : 0.36, 18, 12), jersey);
  shoulders.scale.set(1.25, 0.55, 0.68);
  shoulders.position.y = (isGoalie ? 1.02 : 1.06) + 0.30;
  g.add(shoulders);
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: '#e8b98a', roughness: 0.6 })
  );
  neck.position.y = (isGoalie ? 1.02 : 1.06) + 0.42;
  g.add(neck);
  // Arms: capsule sleeves angled down-forward to the stick, gloves.
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 4, 12), jersey);
    arm.position.set(sx * 0.46, 1.12, 0.10);
    arm.rotation.z = sx * 0.55;
    arm.rotation.x = -0.45;
    arm.name = 'jersey-sleeve';
    g.add(arm);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), dark);
    glove.position.set(sx * 0.34, 0.86, 0.28);
    g.add(glove);
  }
  // Helmet (white — reads as a hockey player at distance). Round 7: the
  // head is a GROUP (helmet + face + visor) stored on userData so the
  // page can swivel it toward the puck; the visor makes the turn read.
  const headGroup = new THREE.Group();
  headGroup.position.y = isGoalie ? 1.85 : 1.65;
  headGroup.name = 'fallback-head';
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), white);
  headGroup.add(helmet);
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#e8b98a', roughness: 0.6 }),
  );
  face.position.set(0, -0.05, 0.10);
  headGroup.add(face);
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.09, 0.05),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.25, metalness: 0.3 }),
  );
  visor.position.set(0, 0.02, 0.24);
  headGroup.add(visor);
  g.add(headGroup);
  g.userData.head = headGroup;
  g.userData.helmet = helmet;
  // Legs + skates
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.55, 8), dark);
    leg.position.set(sx * 0.18, 0.42, 0);
    g.add(leg);
    const skate = makeSkate(FALLBACK_ANKLE_HEIGHT);
    skate.position.set(sx * 0.18, FALLBACK_ANKLE_HEIGHT, 0);
    g.add(skate);
  }
  // Goalie leg pads (wider, team color, outside the legs)
  if (isGoalie) {
    for (const sx of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.3), jersey);
      pad.position.set(sx * 0.28, 0.45, 0.02);
      g.add(pad);
    }
  }
  return g;
}
