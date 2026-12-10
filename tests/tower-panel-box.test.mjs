// tests/tower-panel-box.test.mjs
// Hub tower panels stand apart with spaces between the billboards
// (Merlin, 2026-11-13: "I still want spaces between the
// billboards"). The 2026-10-27 closed box had the four panels
// forming a horizontal 4-sided box — "if we match the vertical
// sides of the billboards to each other, forming a horizontal 4
// sided box, the videos will render right" — with each face's edge
// landing exactly on its neighbor's edge at the corner (9.48,
// 9.48). The old mount before that (panel origin 5.0 from the
// axis) left a 2.36-unit open gap at every corner.
//
// Box math, in the tower group's units (PANEL_SCALE 1.5):
//   face width  = 12.64 * 1.5 = 18.96  -> half-width 9.48
//   face offset = 0.24 * 1.5 = 0.36 in front of the panel origin
//   origin mount = 10.48 - 0.36 = 10.12 from the axis
// so each face plane sits 10.48 from the axis — 1.0 past the face
// half-width — and each face's edge stops 1.0 short of the corner
// (10.48, 10.48), leaving a 2.0-unit space at every corner.
// The pillar (radius 2.5) stays enclosed with 7.98 clearance to the
// face planes.
//
// Widened 2026-10-27 (Merlin: "bring their corners out"): the old
// 4.0-wide portrait face cover-fit the 1280x720 (16:9) house video
// down to 32% of its width. Height stays 7.0; width 12.64 is the
// exact 16:9 width at that height (12.4444) + ~0.2 overscan give.
//
// Symmetry round (Dec 8, 2026): the 3-1 per-face conversion — each
// tower side now carries ONE big tall screen (12.64 wide × 41.0
// tall in world units), not three stacked 7.0-tall screens. The
// face is portrait (12.64:27.33 in group units, canvas 1264×2733),
// so a 16:9 video cover-fits with heavy side crop (~26% of its
// width visible) — Merlin's call how it is filled when ads return.
// The ring discs and name levels that sliced the stack into three
// are gone; the god name stays on the floating label at 24.5.
//
// Run: node --test tests/tower-panel-box.test.mjs (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { PANEL_SCALE, billboardNumberFor } from '../lib/tower-panels.js';
import { videoCoverFit } from '../lib/billboards/panel-video.js';
import {
  TOWER_BOX_HALF_SIDE,
  TOWER_BOX_Y_CENTER,
  TOWER_BOX_Y_HALF,
} from '../lib/tower-collider.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');
const tower = read('components/GodTower.jsx');

// Constants straight from the component under test.
const FACE_W = 12.64;
const FACE_H = 41.0 / PANEL_SCALE; // 27.333… group units; 41.0 world
const BORDER_W = 12.84;
const BORDER_H = 41.2 / PANEL_SCALE; // 27.466… group units; 41.2 world
const FACE_OFFSET = 0.24; // face mesh z inside TowerAdPanel
const PILLAR_RADIUS = 2.5;

// Panel origin mount, parsed from the live source (not duplicated here).
const mountMatch = tower.match(/<group position=\{\[0, -1, ([\d.]+)\]\}>/);
assert.ok(mountMatch, 'panel mount group found in GodTower.jsx');
const MOUNT = parseFloat(mountMatch[1]);

const faceHalfWidth = (FACE_W * PANEL_SCALE) / 2;
const facePlaneDistance = MOUNT + FACE_OFFSET * PANEL_SCALE;

// Rotate a vector about Y by angle (three.js rotation={[0, angle, 0]}).
const rotY = (angle, [x, y, z]) => [
  x * Math.cos(angle) + z * Math.sin(angle),
  y,
  -x * Math.sin(angle) + z * Math.cos(angle),
];

describe('tower panel box geometry', () => {
  it('mounts the panel origin at 10.12 from the axis (face plane at 10.48)', () => {
    assert.equal(MOUNT, 10.12);
    assert.ok(Math.abs(facePlaneDistance - 10.48) < 1e-9, 'face plane distance 10.48');
  });

  it('face plane distance exceeds face half-width by 1.0, so each face end stops short of the corner', () => {
    assert.ok(Math.abs(facePlaneDistance - faceHalfWidth - 1.0) < 1e-9, 'face plane distance = face half-width + 1.0');
  });

  it('four panels at 0/90/180/-90 degrees, Y-rotation only', () => {
    assert.ok(
      tower.includes('[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((angle, i) => ('),
      'four panel rotations'
    );
    assert.ok(
      tower.includes('<group key={`ad-${i}`} rotation={[0, angle, 0]}>'),
      'panel groups rotate about Y only — no tilt, no mirror'
    );
  });

  it('adjacent face edges stand apart at the corners (2.0-unit space)', () => {
    const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    const faces = angles.map((a) => {
      const origin = rotY(a, [0, 0, MOUNT]);
      const normal = rotY(a, [0, 0, 1]);
      // The face plane sits 0.36 in front of the panel origin.
      const center = origin.map((c, k) => c + normal[k] * FACE_OFFSET * PANEL_SCALE);
      // Face corners: center +/- half-width along the face's local X.
      const tangent = rotY(a, [1, 0, 0]);
      return {
        center,
        normal,
        right: center.map((c, k) => c + tangent[k] * faceHalfWidth),
        left: center.map((c, k) => c - tangent[k] * faceHalfWidth),
      };
    });
    // Front face (angle 0) right edge vs right face (angle 90deg) front edge:
    // the two edges stand apart across the corner notch.
    const front = faces[0];
    const right = faces[1];
    // Corner point is (10.48, 10.48) in (x, z); each face end stops 1.0 short of it.
    assert.ok(Math.abs(front.right[0] - 9.48) < 1e-9, 'front right edge 1.0 short of the corner in x');
    assert.ok(Math.abs(front.right[2] - 10.48) < 1e-9, 'front right edge on the face plane in z');
    assert.ok(Math.abs(right.left[0] - 10.48) < 1e-9, 'right front edge on the face plane in x');
    assert.ok(Math.abs(right.left[2] - 9.48) < 1e-9, 'right front edge 1.0 short of the corner in z');
    // Every corner opens the same way, not just the first: the two edge
    // endpoints sit 1.0 apart on each axis (diagonal gap sqrt(2)).
    for (let i = 0; i < 4; i++) {
      const a = faces[i];
      const b = faces[(i + 1) % 4];
      const gap = Math.hypot(...a.right.map((c, k) => c - b.left[k]));
      assert.ok(Math.abs(gap - Math.SQRT2) < 1e-9, `corner ${i} open (gap ${gap}, expected sqrt(2))`);
    }
  });

  it('every face is outward-facing, upright, and unmirrored', () => {
    const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    for (const a of angles) {
      const origin = rotY(a, [0, 0, MOUNT]);
      const normal = rotY(a, [0, 0, 1]);
      const center = origin.map((c, k) => c + normal[k] * FACE_OFFSET * PANEL_SCALE);
      // Normal parallel to the radial direction (outward, not inward).
      const radial = center.map((c) => c / Math.hypot(center[0], center[2]));
      const dot = normal[0] * radial[0] + normal[2] * radial[2];
      assert.ok(dot > 0.999, `face at angle ${a} faces outward (dot ${dot})`);
      // Upright: normal has no Y component, center keeps its y.
      assert.equal(normal[1], 0);
    }
    // Rotation about Y is a proper rotation (determinant +1): no mirror.
    const det = (a) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      return c * c + s * s; // det of rotY
    };
    for (const a of angles) assert.ok(Math.abs(det(a) - 1) < 1e-9);
  });

  it('the pillar stays enclosed by the box and now spans the full stack', () => {
    assert.ok(tower.includes('cylinderGeometry args={[2.5, 2.5, 43, 32]}'), 'pillar radius 2.5, length 43');
    assert.ok(tower.includes('position={[0, -1, 0]}'), 'pillar centred -1');
    // Top 20.5 (propellers) to -22.5, 0.9 below the single-screen
    // backing bottom (-21.6 world).
    assert.equal(-1 + 43 / 2, 20.5);
    assert.equal(-1 - 43 / 2, -22.5);
    assert.ok(PILLAR_RADIUS < facePlaneDistance, 'pillar radius < face plane distance');
    assert.ok(Math.abs(facePlaneDistance - PILLAR_RADIUS - 7.98) < 1e-9, 'pillar clearance 7.98');
  });

  it('face, border, and backing sizes follow the tall single screen', () => {
    assert.equal(PANEL_SCALE, 1.5);
    assert.ok(tower.includes('const FACE_PLANE_W = 12.64;'), 'face width 12.64');
    assert.ok(tower.includes('const FACE_PLANE_H = 41.0 / PANEL_SCALE;'), 'face height 41.0 / PANEL_SCALE');
    assert.ok(tower.includes('const PANEL_BACKING_H = 41.2 / PANEL_SCALE;'), 'backing height 41.2 / PANEL_SCALE');
    assert.ok(tower.includes('<planeGeometry args={[FACE_PLANE_W, FACE_PLANE_H]} />'), 'face plane');
    assert.ok(tower.includes('<boxGeometry args={[12.84, PANEL_BACKING_H, 0.2]} />'), 'backing box 12.84xPANEL_BACKING_Hx0.2');
    assert.ok(tower.includes('<planeGeometry args={[12.84, PANEL_BACKING_H]} />'), 'border plane 12.84xPANEL_BACKING_H');
    assert.ok(tower.includes('position={[0, 0, 0.24]}'), 'face offset 0.24');
    assert.ok(tower.includes('position={[0, 0, 0.16]}'), 'border offset 0.16');
    // World sizes: face 41.0 tall, backing 41.2 tall, both centred at y=-1.
    assert.ok(Math.abs(FACE_H * PANEL_SCALE - 41.0) < 1e-9, 'face world height 41.0');
    assert.ok(Math.abs(BORDER_H * PANEL_SCALE - 41.2) < 1e-9, 'backing world height 41.2');
  });

  it('tall face cover-crops a 16:9 video (only ~26% of its width visible)', () => {
    // The single screen is portrait (12.64:27.33). A 1280x720 house
    // video cover-fits by cropping the sides hard — Merlin's call
    // how it is filled when ads return. The old 7.0-tall face showed
    // the full width; the tall face does not.
    const fit = videoCoverFit(FACE_W, FACE_H, 1280, 720);
    assert.ok(Math.abs(fit.repeat[0] - 0.2601) < 0.001, `tall-face repeat x ${fit.repeat[0]}`);
    assert.ok(Math.abs(fit.repeat[1] - 1) < 1e-9, 'full video height visible');
    const oldFit = videoCoverFit(4.0, 7.0, 1280, 720);
    assert.ok(Math.abs(oldFit.repeat[0] - 0.3214) < 0.001, 'old portrait face showed ~32% of the width');
  });

  it('badges, tap-to-link, video, and the GPU guard ride along unchanged', () => {
    assert.ok(tower.includes('BillboardNumberBadge'), 'number badge on the panel');
    assert.ok(tower.includes('onClick={handleFaceClick}'), 'tap-to-link on the face mesh');
    assert.ok(tower.includes('onLaunchExternal(effectiveSlot.trackingUrl)'), 'tap opens the entry link');
    assert.ok(tower.includes('<meshBasicMaterial map={videoState.texture} color="#ffffff" toneMapped={false} fog={false} />'),
      'video true-color material, unfogged so a video creative reads at ring 2 (billboard glow, Dec 9, 2026)');
    assert.ok(tower.includes('const facing = _panelNormal.dot(_panelToCam) > 0;'), 'front-facing check');
    assert.ok(tower.includes('_panelFrustum.intersectsObject(mesh)'), 'frustum check');
    assert.ok(tower.includes('setPanelVideoViewer(viewerId, videoUrl, inView)'), 'in-view guard seat (per panel)');
  });
});

// ONE BIG SCREEN PER SIDE (symmetry round, Dec 8, 2026 — the 3-1
// conversion, Merlin: one screen per face instead of three stacked).
// The single screen spans the full stack, centred at y=-1:
//   face world span [-21.5, 19.5] (41.0 tall)
//   backing world span [-21.6, 19.6] (41.2 tall)
// The ring discs and name levels that sliced the stack into three
// are gone. The god name stays on the floating label at 24.5.
// Each side's single screen carries that side's real inventory
// panel (boards 1–96) and shows its board number as the badge.
describe('one big screen per side (3-1 conversion)', () => {
  it('one panel group at y=-1, not three stacked level groups', () => {
    assert.ok(tower.includes('<group position={[0, -1, 10.12]}>'), 'single panel group at y=-1');
    assert.ok(!tower.includes('ad-top-${i}'), 'no top level group');
    assert.ok(!tower.includes('ad-bottom-${i}'), 'no bottom level group');
    assert.ok(tower.includes('slot={panels[i]}'), 'single screen carries the real inventory panel');
  });

  it('the single screen spans the full stack (face 41.0, backing 41.2, centred -1)', () => {
    const faceWorldH = FACE_H * PANEL_SCALE;
    const backingWorldH = BORDER_H * PANEL_SCALE;
    assert.ok(Math.abs(faceWorldH - 41.0) < 1e-9, `face world height ${faceWorldH}`);
    assert.ok(Math.abs(backingWorldH - 41.2) < 1e-9, `backing world height ${backingWorldH}`);
    // Centred at y=-1: face spans [-21.5, 19.5], backing [-21.6, 19.6].
    assert.ok(Math.abs((-1 - faceWorldH / 2) - -21.5) < 1e-9, 'face bottom -21.5');
    assert.ok(Math.abs((-1 + faceWorldH / 2) - 19.5) < 1e-9, 'face top 19.5');
    assert.ok(Math.abs((-1 - backingWorldH / 2) - -21.6) < 1e-9, 'backing bottom -21.6');
    assert.ok(Math.abs((-1 + backingWorldH / 2) - 19.6) < 1e-9, 'backing top 19.6');
  });

  it('the ring discs and name levels are gone (they would slice the single screen)', () => {
    assert.ok(!tower.includes('cylinderGeometry args={[15.0, 15.0, 0.4, 32]}'), 'no ring-break discs');
    assert.ok(!tower.includes('<Billboard position={[0, 6.6, 0]}>'), 'no upper name band');
    assert.ok(!tower.includes('<Billboard position={[0, -8.6, 0]}>'), 'no lower name band');
    assert.ok(!tower.includes('darkMetal'), 'no darkMetal ring material');
  });

  it('the badge is the board number, at the top of the tall face', () => {
    assert.ok(tower.includes('badgeNumber={billboardNumberFor(towerIndex, i)}'), 'badge is the board number');
    assert.ok(tower.includes('<group position={[0, 13.12, 0.3]}>'), 'badge at the top of the tall face');
    assert.equal(billboardNumberFor(0, 0), 1, 'tower 0 panel 0 is board 1');
    assert.equal(billboardNumberFor(23, 3), 96, 'tower 23 panel 3 is board 96');
  });

  it('the floating Billboard god label stays at 24.5', () => {
    assert.ok(tower.includes('<Billboard position={[0, 24.5, 0]}>'), 'floating label at 24.5');
    assert.ok(!tower.includes('<Billboard position={[0, 16, 0]}>'), 'old label position gone');
  });

  it('propellers stay at the pillar top; the tail cone caps the stack', () => {
    assert.ok(tower.includes("position={[0, 20.5, 0]} rotation={[0, rot, 0]}"), 'propellers at 20.5');
    assert.ok(tower.includes('position={[0, -23.5, 0]}'), 'tail cone below the single screen');
    assert.equal(-23.5 + 1, -22.5, 'tail top meets the pillar bottom exactly');
  });

  it('the hull cone is untouched but no longer pierces (faces moved out past it)', () => {
    assert.ok(tower.includes('position={[0, -2, 0]}'), 'hull cone position unchanged');
    assert.ok(4.5 < facePlaneDistance, 'cone max radius 4.5 < face plane distance 10.48: enclosed, not piercing');
  });

  it('the single screen is pass-through: no tower collider (Merlin 2026-11-24)', () => {
    // 2026-11-24 (pass-through): the oriented box is GONE — users fly
    // and walk straight through the towers and their billboards. The
    // box GEOMETRY below is unchanged (the tower is still a square
    // box visually, faces still at the face planes); only the
    // invisible wall is removed. The lib/tower-collider.js span math
    // stays as the geometry record.
    assert.ok(!tower.includes('registerBoxCollider('), 'no box collider registered');
    assert.ok(!tower.includes('`tower-${god}`'), 'no tower collider id');
    assert.ok(!tower.includes('tower-${god}-top'), 'top sphere gone');
    assert.ok(!tower.includes('tower-${god}-bottom'), 'bottom sphere gone');
    assert.ok(!/(?<![A-Za-z])registerCollider\(`tower-\$\{god\}`/.test(tower), 'sphere registration gone');
    // The single-screen stack, group units → world (×1.6): face
    // [-21.5, 19.5] world, backing [-21.6, 19.6] world. All inside
    // the box span.
    const lo = TOWER_BOX_Y_CENTER - TOWER_BOX_Y_HALF;
    const hi = TOWER_BOX_Y_CENTER + TOWER_BOX_Y_HALF;
    assert.ok(lo <= -21.6 * 1.6, `box bottom ${lo.toFixed(2)} covers the backing`);
    assert.ok(hi >= 19.6 * 1.6, `box top ${hi.toFixed(2)} covers the backing`);
    // The box's plan extent is the widened box itself: half-side is
    // the face plane, and its corner is the old corner distance.
    const cornerOuter = facePlaneDistance * Math.SQRT2 * 1.6;
    assert.ok(
      Math.abs(TOWER_BOX_HALF_SIDE - facePlaneDistance * 1.6) < 0.001,
      `box half-side ${TOWER_BOX_HALF_SIDE} is the face plane`
    );
    assert.ok(
      Math.abs(TOWER_BOX_HALF_SIDE * Math.SQRT2 - cornerOuter) < 0.01,
      `box corner ${((TOWER_BOX_HALF_SIDE) * Math.SQRT2).toFixed(2)} matches ${cornerOuter.toFixed(2)}`
    );
  });

  it('no level names are rendered anywhere on the tower', () => {
    // The levels are gone, so no rendered text names one. The only
    // rendered texts on the tower are the god name (floating label,
    // {god}) and badge numbers ({label} = String(number)) — both
    // through VanGoghText, not <Text>.
    const texts = [...tower.matchAll(/<VanGoghText[^>]*>([\s\S]*?)<\/VanGoghText>/g)];
    assert.ok(texts.length >= 2, `expected the rendered VanGoghText blocks, found ${texts.length}`);
    for (const [, body] of texts) {
      assert.ok(!/Level|Multiverse|multi level/i.test(body), `no level-name text rendered (found: ${body.trim()})`);
    }
  });
});
