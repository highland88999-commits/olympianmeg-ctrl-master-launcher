// tests/krampus-camera-halls.test.mjs — KRAMPUS CAMERA + INFINITE HALLS
// (Merlin, Dec 2, 2026 ~16:08: "Fix the camera controls in Krampus
// please. Make it the canyon halls infinite and endless please").
//
// A. Camera: the page runs the house eased drag-look law (MoonScene)
// — the drag moves TARGETS via lookTurnForDrag (full swipe = 180°),
// the frame loop eases the live angles toward them with
// dampLookAngle, and on release the targets decay back to the
// drag-start anchor via recenterLookOffset. The old raw applyLook
// drag (0.0032 rad/px, ~72° a swipe, no ease-back) is gone.
// B. Halls: the arms grow as the walker walks — armAlong projects
// the walker onto an arm, hallWallColliderSpan / shelfSpansForRange
// lay the next span butt-jointed onto the last, and the growth
// globes are claimable empties with continuing slot keys. No end
// wall anywhere, no barrier, no turn-back.
//
// Run: node --test tests/krampus-camera-halls.test.mjs (repo root).
// No browser, no network — pure maths + source audits. The live
// behaviour (drag rotates and eases back, walking far down an arm
// never hits an end) is proven by the headless probe, not here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HALLS,
  HALL_MARGIN,
  SHELF_SPACING,
  SHELF_HEIGHTS,
  SHELF_RUNS,
  CANYON_HALF_WIDTH,
  EMPTY_GLOBES_PER_ARM,
  armLength,
  armAlong,
  hallWallColliders,
  hallWallColliderSpan,
  shelfSpans,
  shelfSpansForRange,
  shelfEndAlong,
  countForGlobeAlong,
  globePositions,
  growthEmptySlotKeys,
  emptyGlobeEntry,
  fitTitleFontPx,
} from '../lib/krampus/halls.js';
import {
  FLOOR_PADS,
  PLAZA_BACK_M,
  floorPadAt,
  floorPadByKey,
} from '../lib/krampus/floor-pads.js';
import { texturePath, textureById } from '../lib/textures/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

// ── armAlong: the walker projected onto an arm ───────────────────────

test('armAlong: a point on the friends centreline, 10 m out, reads along 10 / across 0', () => {
  const hall = HALLS.friends;
  const p = armAlong('friends', hall.originX + hall.dirX * 10, hall.originZ + hall.dirZ * 10);
  assert.ok(approx(p.along, 10), `along ${p.along}`);
  assert.ok(approx(p.across, 0), `across ${p.across}`);
});

test('armAlong: 5 m across the friends mouth reads along 0 / across 5; the plaza centre is behind the mouth', () => {
  const hall = HALLS.friends;
  const p = armAlong('friends', hall.originX + hall.acrossX * 5, hall.originZ + hall.acrossZ * 5);
  assert.ok(approx(p.along, 0), `along ${p.along}`);
  assert.ok(approx(p.across, 5), `across ${p.across}`);
  const plaza = armAlong('friends', 0, 0);
  assert.ok(plaza.along < 0, 'the plaza centre is behind the arm mouth, so it never triggers growth');
  assert.ok(approx(plaza.across, 0), 'dead on the centreline');
});

test('armAlong: unknown arm is null', () => {
  assert.equal(armAlong('mall', 0, 0), null);
  assert.equal(armAlong(null, 0, 0), null);
});

// ── hallWallColliderSpan: the span the world lays as an arm grows ───

test('hallWallColliderSpan: the whole-arm span is hallWallColliders for an endless arm', () => {
  const length = armLength('friends', 160);
  assert.deepEqual(hallWallColliderSpan('friends', 0, length), hallWallColliders('friends', 160));
});

test('hallWallColliderSpan: a growth span stays on the side walls, inside its range, and carries no end wall', () => {
  const span = hallWallColliderSpan('friends', 118, 148);
  assert.ok(span.length > 0);
  for (const c of span) {
    assert.ok(Math.abs(Math.abs((c.x - HALLS.friends.originX) * HALLS.friends.acrossX + (c.z - HALLS.friends.originZ) * HALLS.friends.acrossZ) - CANYON_HALF_WIDTH) < 0.01, `collider across ${c.x},${c.z}`);
    const along = (c.x - HALLS.friends.originX) * HALLS.friends.dirX + (c.z - HALLS.friends.originZ) * HALLS.friends.dirZ;
    assert.ok(along >= 118 - 1e-9 && along <= 148 + 1e-9, `collider along ${along}`);
  }
});

test('hallWallColliderSpan: the third arm’s span has no end wall (the held arm streams open)', () => {
  const length = armLength('third', 0);
  const span = hallWallColliderSpan('third', 0, length);
  const endWall = span.filter((c) => {
    const along = (c.x - HALLS.third.originX) * HALLS.third.dirX + (c.z - HALLS.third.originZ) * HALLS.third.dirZ;
    const across = (c.x - HALLS.third.originX) * HALLS.third.acrossX + (c.z - HALLS.third.originZ) * HALLS.third.acrossZ;
    return Math.abs(along - length) < 0.01 && Math.abs(across) < CANYON_HALF_WIDTH - 0.5;
  });
  assert.equal(endWall.length, 0, 'no collider spans the far end');
});

// ── shelfSpansForRange: ledges butt-jointed onto the last stretch ───

test('shelfSpansForRange: four ledges, exactly the range, on the shelf lines', () => {
  const spans = shelfSpansForRange('friends', 94.6, 125.2);
  assert.equal(spans.length, 4);
  for (const s of spans) {
    assert.ok(approx(s.length, 125.2 - 94.6), `span length ${s.length}`);
    assert.ok(SHELF_HEIGHTS.includes(s.y));
    assert.ok(Number.isFinite(s.angle));
    const mid = (94.6 + 125.2) / 2;
    const along = (s.x - HALLS.friends.originX) * HALLS.friends.dirX + (s.z - HALLS.friends.originZ) * HALLS.friends.dirZ;
    assert.ok(approx(along, mid), `span mid along ${along}`);
  }
});

test('shelfEndAlong: the initial shelf ends HALL_MARGIN + 0.6 past the last globe; the first growth stretch starts there', () => {
  // Friends, 202 entries: the last globe sits at along 94, the
  // initial shelf ends 4.6 m past it.
  const lastGlobeAlong = HALL_MARGIN + (Math.ceil(202 / SHELF_RUNS.length) - 1) * SHELF_SPACING;
  assert.ok(approx(lastGlobeAlong, 94), `last globe along ${lastGlobeAlong}`);
  assert.ok(approx(shelfEndAlong('friends', 202), lastGlobeAlong + HALL_MARGIN + 0.6),
    `friends shelf end ${shelfEndAlong('friends', 202)}`);
  assert.ok(approx(shelfEndAlong('haters', 24), 17.6), `haters shelf end ${shelfEndAlong('haters', 24)}`);
  assert.equal(shelfEndAlong('third', 0), null, 'no globes, no shelves');
  const growth = shelfSpansForRange('friends', shelfEndAlong('friends', 202), 129.2);
  for (const s of growth) {
    const along = (s.x - HALLS.friends.originX) * HALLS.friends.dirX + (s.z - HALLS.friends.originZ) * HALLS.friends.dirZ;
    assert.ok(approx(along - s.length / 2, shelfEndAlong('friends', 202)),
      `growth shelf start ${along - s.length / 2}`);
  }
});

// ── countForGlobeAlong: whole columns, last globe at/past the target ─

test('countForGlobeAlong: the smallest whole-column count whose last globe reaches the target', () => {
  assert.equal(countForGlobeAlong(4), 4);
  assert.equal(countForGlobeAlong(0), 0);
  assert.equal(countForGlobeAlong(5.8), 8);
  assert.equal(countForGlobeAlong(94), 204);
  assert.equal(countForGlobeAlong(124), 272);
  // The invariant, across targets: the last globe of the count is
  // at/past the target, and four fewer globes fall short.
  for (const target of [10, 33.3, 60, 94, 100, 124, 200]) {
    const n = countForGlobeAlong(target);
    assert.equal(n % 4, 0, `count ${n} is whole columns`);
    const last = globePositions('friends', n)[n - 1];
    const lastAlong = (last.x - HALLS.friends.originX) * HALLS.friends.dirX + (last.z - HALLS.friends.originZ) * HALLS.friends.dirZ;
    assert.ok(lastAlong >= target - 1e-9, `last globe ${lastAlong} reaches ${target}`);
    if (n > 4) {
      const prev = globePositions('friends', n - 4)[n - 5];
      const prevAlong = (prev.x - HALLS.friends.originX) * HALLS.friends.dirX + (prev.z - HALLS.friends.originZ) * HALLS.friends.dirZ;
      assert.ok(prevAlong < target, `four fewer globes end at ${prevAlong}, short of ${target}`);
    }
  }
});

// ── growthEmptySlotKeys: continuing claimable empties ────────────────

test('growthEmptySlotKeys: the first growth empties continue past the base 24', () => {
  assert.deepEqual(growthEmptySlotKeys('friends', [], 0, 3),
    ['empty-friends:24', 'empty-friends:25', 'empty-friends:26']);
  assert.deepEqual(growthEmptySlotKeys('haters', [], 0, 2),
    ['empty-haters:24', 'empty-haters:25']);
});

test('growthEmptySlotKeys: a claimed slot is skipped, and start continues where the last extension stopped', () => {
  // Index 5 claimed: the base 24 empties run 0..4, 6..24, so the
  // first growth empty is 25, not 24.
  assert.deepEqual(growthEmptySlotKeys('friends', ['empty-friends:5'], 0, 2),
    ['empty-friends:25', 'empty-friends:26']);
  assert.deepEqual(growthEmptySlotKeys('friends', [], 2, 2),
    ['empty-friends:26', 'empty-friends:27']);
  assert.deepEqual(growthEmptySlotKeys('friends', ['empty-friends:24'], 0, 2),
    ['empty-friends:25', 'empty-friends:26']);
});

test('growthEmptySlotKeys: the held arm and a zero count give nothing', () => {
  assert.deepEqual(growthEmptySlotKeys('third', [], 0, 3), []);
  assert.deepEqual(growthEmptySlotKeys('friends', [], 0, 0), []);
  assert.equal(EMPTY_GLOBES_PER_ARM, 24, 'the base set the growth continues is 24');
});

test('emptyGlobeEntry: a claimable empty globe, or null for anything else', () => {
  assert.deepEqual(emptyGlobeEntry('empty-friends:37'),
    { name: '', key: 'empty-friends:37', empty: true, slot: 'empty-friends:37' });
  assert.equal(emptyGlobeEntry('friends:emma.jpg'), null);
  assert.equal(emptyGlobeEntry(null), null);
  assert.equal(emptyGlobeEntry('empty-third:1'), null);
});

// ── source pins: the camera runs the house eased law ────────────────

test('Krampus page: drag moves look TARGETS (full swipe = 180°), the loop eases and recenters, applyLook is gone', () => {
  const src = read('app/krampus/page.jsx');
  assert.ok(src.includes('yawTargetRef.current -= lookTurnForDrag(dx, width)'),
    'drag right decreases the yaw target (THREE rig: look right)');
  assert.ok(src.includes('pitchTargetRef.current - lookTurnForDrag(dy, width)'),
    'drag down decreases the pitch target (look down)');
  assert.ok(src.includes('walker.yaw = dampLookAngle(walker.yaw, yawTargetRef.current, dt)'),
    'the frame loop eases the live yaw toward the target');
  assert.ok(src.includes('walker.pitch = dampLookAngle(walker.pitch, pitchTargetRef.current, dt)'),
    'the frame loop eases the live pitch toward the target');
  assert.ok(src.includes('recenterLookOffset('), 'release decays the targets back to the drag-start anchor');
  assert.ok(src.includes('lookOffsetFromHeading(yawTargetRef.current, lookAnchorRef.current.yaw)'),
    'the ease-back is measured from the drag-start anchor');
  assert.ok(!src.includes('applyLook('), 'the raw applyLook drag is gone');
  assert.ok(!src.includes('applyLook'), 'no applyLook import remains either');
  // Poses the world sets directly must move the targets too, or the
  // next frame would undo them.
  const syncs = (src.match(/syncLookToWalker\(\);/g) || []).length;
  assert.ok(syncs >= 3, `look targets sync on landing + entering + exiting a globe (found ${syncs})`);
});

// ── source pins: the halls stream, no end wall anywhere ─────────────

test('Krampus world: update() grows the arm the walker is deep in; the sky follows; no end wall', () => {
  const src = read('components/krampus/KrampusWorld.jsx');
  assert.ok(src.includes('armAlong(hallKey, wx, wz)'), 'update() projects the walker onto each arm');
  assert.ok(src.includes('extendArm(hallKey)'), 'update() extends the arm the walker is deep in');
  assert.ok(src.includes('hallWallColliderSpan(hallKey, 0, armLength(hallKey, armEntries[hallKey].length))'),
    'the initial colliders are side walls only — no end wall, not even on the held arm');
  assert.ok(!src.includes('End wall on the held third arm only'),
    'the third arm’s end-wall mesh is gone');
  assert.ok(src.includes('sky.position.set(wx, 0, wz)'), 'the night dome follows the walker');
  assert.ok(src.includes('r.mesh.position.set(wx + r.baseX, r.baseY, wz + r.baseZ)'),
    'the aurora ribbons follow the walker');
  assert.ok(src.includes('GROUND_R = 2000'), 'the ground disc is big enough for a deep walk');
  assert.ok(src.includes('growthEmptySlotKeys(hallKey, claimedByHall[hallKey], st.growthBuilt'),
    'growth globes are claimable empties with continuing slot keys');
});

// ── Seven new items (Dec 2 ~16:51) + blue rock (Dec 2 ~16:55) ─────────

test('floor pads: the Fortress pad is named "Fortress" (the full name was cut off on its label)', () => {
  const pad = floorPadByKey('fortress');
  assert.equal(pad.name, 'Fortress');
  assert.equal(pad.key, 'fortress');
  assert.equal(pad.route, '/fortress-of-solitude');
  // The other pads keep their names.
  assert.equal(floorPadByKey('hell').name, 'Hell');
  assert.equal(floorPadByKey('middle-earth').name, 'Middle-earth');
});

test('floor pads: the podium sits PLAZA_BACK_M back from the halls (Hell z -1, the others z 6.5)', () => {
  assert.equal(PLAZA_BACK_M, 4);
  assert.ok(approx(floorPadByKey('hell').z, -1), `hell z ${floorPadByKey('hell').z}`);
  assert.ok(approx(floorPadByKey('middle-earth').z, 6.5), `me z ${floorPadByKey('middle-earth').z}`);
  assert.ok(approx(floorPadByKey('fortress').z, 6.5), `fortress z ${floorPadByKey('fortress').z}`);
  // The guard follows the pads: the Hell pad fires at its new spot,
  // and the old spot (0,-5) is open ground now.
  assert.equal(floorPadAt(0, -1).key, 'hell');
  assert.equal(floorPadAt(0, -5), null);
  assert.equal(floorPadAt(5 * Math.sqrt(3) / 2, 6.5).key, 'fortress');
});

test('fitTitleFontPx: a fitting title keeps 92 px; an over-wide one shrinks to fit 80% of the canvas', () => {
  assert.equal(fitTitleFontPx(700, 92, 820), 92);
  assert.equal(fitTitleFontPx(820, 92, 820), 92);
  // "HALL OF FRIENDS" at 92 px measures ~980 px: 92*820/980 = 76.
  assert.equal(fitTitleFontPx(980, 92, 820), 76);
  assert.equal(fitTitleFontPx(1640, 92, 820), 46);
  // Degenerate inputs keep the base size (the world draws at 92 px).
  assert.equal(fitTitleFontPx(0, 92, 820), 92);
  assert.equal(fitTitleFontPx(NaN, 92, 820), 92);
  assert.equal(fitTitleFontPx(2000, 92, 820), 37);
  assert.ok(fitTitleFontPx(1e9, 92, 820) >= 1, 'never shrinks below 1 px');
});

test('blue rock: the texture database resolves the Fortress blue rock (the Krampus walls wear it)', () => {
  assert.equal(texturePath('fortress-mountain-blue-rock'), '/textures/fortress/mountain-blue-rock.jpg');
  const entry = textureById('fortress-mountain-blue-rock');
  assert.equal(entry.status, 'current');
  assert.equal(entry.md5, '59594af51731d692881c256da970400d');
  assert.equal(texturePath('no-such-texture'), null);
});

test('blue rock + floor video + podium: the world builder wires them (source audit)', () => {
  const src = read('components/krampus/KrampusWorld.jsx');
  assert.ok(src.includes("texturePath('fortress-mountain-blue-rock')"), 'walls load the blue rock through the database');
  assert.ok(src.includes('THREE.MirroredRepeatWrapping'), 'the wrap is mirrored in every edge (standing rule)');
  assert.ok(src.includes('color: 0xffffff, roughness: 0.95'), 'the wall material is untinted so the true blue rock shows');
  assert.ok(src.includes('makeRockTexture(THREE)') && src.includes('fallbackRockTex'), 'the procedural rock stays as the load-failure fallback');
  assert.ok(src.includes('PLAZA_BACK_M'), 'the plaza + rim move back with the pads');
  assert.ok(src.includes('plazaTex.repeat.set(PLAZA_VIDEO_REPEAT, PLAZA_VIDEO_REPEAT)'), 'the plaza wears the floor video at its own repeat');
  assert.ok(src.includes('fitTitleFontPx(ctx.measureText(title).width, 92, 820)'), 'the archway title is fitted to the band');
});

test('floor videos: the Krampus world unmutes on the first tap (sound by default); the Fortress floor video does the same', () => {
  const krampus = read('app/krampus/page.jsx');
  assert.ok(krampus.includes("window.addEventListener('pointerdown', unmuteWorldVideos, { once: true })"),
    'the first tap unmutes the pad + floor videos');
  assert.ok(krampus.includes('el.muted = false'), 'unmute sets muted=false on every world video element');
  assert.ok(krampus.includes("window.removeEventListener('pointerdown', unmuteWorldVideos)"),
    'the listener is removed on dispose');
  const fortress = read('app/fortress-of-solitude/page.tsx');
  assert.ok(fortress.includes('floorVideoElRef.current = video'), 'the Fortress keeps its floor video element');
  assert.ok(fortress.includes("window.addEventListener('pointerdown', unmuteFloorVideo)"),
    'the first tap unmutes the Fortress floor video');
});

test('floor video maximize/minimize: the orb lives in the add menu, minimize top-right on a fading row', () => {
  const src = read('app/fortress-of-solitude/page.tsx');
  assert.ok(src.includes('Maximize floor video'), 'the maximize control is in the add menu');
  assert.ok(src.includes('{hasFloorVideo && ('), 'maximize only shows when a video is actually on the floor');
  assert.ok(src.includes('minimizeFloorVideo'), 'minimize returns the video to the floor');
  assert.ok(src.includes('floorVideoHostRef'), 'the same element is attached into the big screen (never a second copy)');
  assert.ok(src.includes('setTimeout(() => setFloorControlsVisible(false), 3000)'), 'the controls fade after 3 s');
  assert.ok(src.includes('TAP THE SCREEN FOR CONTROLS'), 'tapping the screen brings the controls back');
  assert.ok(src.includes('Minimize2'), 'the minimize orb is a plain circle orb, top-right');
});

test('aura color: tap-proof resonance swatches call handleColorChange, which restores the resting glow', () => {
  const src = read('app/fortress-of-solitude/page.tsx');
  assert.ok(src.includes('CHOOSE RESONANCE'), 'the resonance picker is still there');
  assert.ok(src.includes("onClick={() => handleColorChange(c)}"), 'each swatch sets the aura directly on tap');
  assert.ok(src.includes("['#00f2ff', '#ffd700', '#ff2d2d', '#00ff66', '#b026ff', '#2f7dff', '#ff2fd6', '#ffffff']"),
    'eight resonance colors, including the original cyan');
  assert.ok(src.includes('mat.emissiveIntensity = 0.85'), 'a color change restores the resting glow so the new color reads');
  assert.ok(src.includes('const resting = mat.emissiveIntensity'), 'the save pulse restores the crystal\'s own resting intensity');
});

test('endless proof hook: the world exposes armLengths() and the page exposes it via ?debug=1', () => {
  const world = read('components/krampus/KrampusWorld.jsx');
  assert.ok(world.includes('armLengths() {'), 'the world returns an armLengths() snapshot');
  assert.ok(world.includes('length: st.length, initialLength: st.initialLength, growthBuilt: st.growthBuilt'),
    'armLengths reports the live length, the first-build length and the growth segments built');
  const page = read('app/krampus/page.jsx');
  assert.ok(page.includes("window.__krampusDebug"), 'the debug hook exists');
  assert.ok(page.includes("get('debug') === '1'"), 'the hook is gated on ?debug=1 (never on for real users)');
  assert.ok(page.includes('world: () => ({ arms: world.armLengths(), globes: world.globeTargets.length })'),
    'the hook exposes arm lengths + the globe-target count');
});
