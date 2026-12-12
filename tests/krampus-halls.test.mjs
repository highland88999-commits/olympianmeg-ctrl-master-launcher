// tests/krampus-halls.test.mjs — the snow-globe canyon arms of the
// Krampus world (Merlin's sketch, Dec 1 ~23:24: a W of three arms,
// three circles in a triangle below, "Endless" up the outer lines).
// Globes sit on stone shelves set into dark blue rock canyon faces.
// Run: node --test tests/krampus-halls.test.mjs (from the repo root).
// Pure module only (lib/krampus/halls.js): no browser, no live
// database. The SQL file is pinned by shape below (RUN Dec 2 ~00:45).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  GLOBE_R,
  SHELF_SPACING,
  SHELF_HEIGHTS,
  SHELF_OFFSET,
  CANYON_HALF_WIDTH,
  HALL_MARGIN,
  ENDLESS_TAIL,
  FOES_EMPTY_GLOBES,
  FRIENDS_EMPTY_GLOBES,
  EMPTY_GLOBES_PER_ARM,
  emptySlotKey,
  parseSlotKey,
  emptySlotKeys,
  armEntriesFor,
  globeShareParam,
  findGlobeTarget,
  globeLandingPose,
  HALLS,
  ARCHWAY_TITLES,
  archwayTitle,
  ADDABLE_HALLS,
  isAddableHall,
  globeTier,
  plaqueLabel,
  pickGlobe,
  globeInsidePose,
  createGlobeView,
  enterGlobeView,
  exitGlobeView,
  parseFriendsTable,
  armLength,
  hallDims,
  globePositions,
  shelfSpans,
  hallWallColliders,
  SELF_GLOBE_IMAGE_MAX_BYTES,
  isValidSelfGlobeUpload,
} from '../lib/krampus/halls.js';

test('the arms form the W: friends NE, third N, foes NW, from the plaza edge', () => {
  const { friends, third, haters } = HALLS;
  assert.ok(friends.dirX > 0 && friends.dirZ < 0, 'friends arm points north-east (RIGHT as you walk in)');
  assert.equal(third.dirX, 0);
  assert.equal(third.dirZ, -1);
  assert.ok(haters.dirX < 0 && haters.dirZ < 0, 'foes arm points north-west (LEFT as you walk in)');
  assert.equal(friends.name, 'Friends');
  assert.equal(haters.name, 'Foes');
  // The ice archway titles (Merlin, Dec 2 ~00:50); the held third
  // arm has no title — its purpose is unnamed.
  assert.equal(ARCHWAY_TITLES.friends, 'HALL OF FRIENDS');
  assert.equal(ARCHWAY_TITLES.haters, 'HALL OF FOES');
  assert.equal(archwayTitle('friends'), 'HALL OF FRIENDS');
  assert.equal(archwayTitle('haters'), 'HALL OF FOES');
  assert.equal(archwayTitle('third'), null);
  assert.equal(archwayTitle('mall'), null);
  assert.equal(archwayTitle(null), null);
  for (const h of [friends, third, haters]) {
    const r = Math.hypot(h.originX, h.originZ);
    assert.ok(Math.abs(r - 12) < 0.01, `${h.key} origin ${r}m from centre, not the plaza edge`);
    const d = Math.hypot(h.dirX, h.dirZ);
    assert.ok(Math.abs(d - 1) < 0.001, `${h.key} dir is not a unit vector`);
  }
  assert.equal(friends.endless, true);
  assert.equal(haters.endless, true);
  assert.equal(third.endless, false);
});

test('parseFriendsTable keeps good entries in order, drops the rest', () => {
  const table = {
    entries: [
      { name: 'Theo Blanchette', file: 'Theo Blanchette.jpg', fbid: '1', status: 'good' },
      { name: 'Nyma Ali', file: 'Nyma Ali.jpg', fbid: '2', status: 'bad - 3x3 placeholder' },
      { name: 'Tiller Wolfleg', file: null, fbid: '3', status: 'good - saved by Merlin' },
      { name: 'Mackenzie Holloway', file: 'Mackenzie Holloway.jpg', fbid: '4', status: 'no file - default avatar only' },
      { name: 'Julia Taylor', file: 'Julia Taylor.jpg', fbid: '5', status: 'good - story first, album photo' },
      { name: '', file: 'No Name.jpg', status: 'good' },
    ],
  };
  const out = parseFriendsTable(table);
  assert.deepEqual(out.map((e) => e.name), ['Theo Blanchette', 'Julia Taylor']);
  assert.equal(out[0].fbid, '1');
  assert.deepEqual(parseFriendsTable(null), []);
  assert.deepEqual(parseFriendsTable({ entries: 'nope' }), []);
});

test('globePositions fills four shelf runs, near end first, on the shelves', () => {
  const pos = globePositions('friends', 8);
  assert.equal(pos.length, 8);
  // Four different runs for the first four globes.
  assert.deepEqual(pos.slice(0, 4).map((p) => p.run), [0, 1, 2, 3]);
  // The next four sit one spacing further along, same runs.
  for (let i = 0; i < 4; i++) {
    assert.equal(pos[i + 4].run, pos[i].run);
  }
  for (const p of pos) {
    // On a shelf: across offset is exactly the shelf offset, and y is
    // a shelf top (shelf height + ledge thickness).
    const across = Math.abs(
      (p.x - HALLS.friends.originX) * HALLS.friends.acrossX +
      (p.z - HALLS.friends.originZ) * HALLS.friends.acrossZ,
    );
    assert.ok(Math.abs(across - SHELF_OFFSET) < 0.01, `globe across ${across}`);
    assert.ok(SHELF_HEIGHTS.some((h) => Math.abs(p.y - (h + 0.25)) < 0.01), `globe y ${p.y}`);
  }
  // First globe sits one margin past the plaza edge, not inside it.
  const along0 =
    (pos[0].x - HALLS.friends.originX) * HALLS.friends.dirX +
    (pos[0].z - HALLS.friends.originZ) * HALLS.friends.dirZ;
  assert.ok(Math.abs(along0 - HALL_MARGIN) < 1e-9, `first globe along ${along0}`);
  // 160 globes (today's good count) need 40 slots per run.
  assert.equal(globePositions('friends', 160).length, 160);
  assert.equal(hallDims(160).cols, 40);
  assert.equal(globePositions('nobody', 5).length, 0);
  assert.equal(globePositions('friends', 0).length, 0);
});

test('armLength grows with the count; endless arms carry the tail', () => {
  assert.ok(armLength('friends', 160) > armLength('friends', 8));
  assert.equal(
    armLength('friends', 160) - armLength('third', 160),
    ENDLESS_TAIL,
  );
  // 8 globes = 2 slots per run = one spacing of length past the margins.
  assert.ok(
    Math.abs((armLength('friends', 8) - ENDLESS_TAIL) - (HALL_MARGIN * 2 + SHELF_SPACING)) < 1e-9,
  );
});

test('shelfSpans: four ledges, covering the globe runs', () => {
  const spans = shelfSpans('friends', 8);
  assert.equal(spans.length, 4);
  for (const s of spans) {
    assert.ok(s.length >= HALL_MARGIN + SHELF_SPACING);
    assert.ok(SHELF_HEIGHTS.includes(s.y));
    assert.ok(Number.isFinite(s.angle));
  }
  assert.equal(shelfSpans('friends', 0).length, 0);
});

test('hallWallColliders: side walls only on endless arms, end wall on the held arm', () => {
  const alongAcross = (hall, c) => ({
    along: (c.x - hall.originX) * hall.dirX + (c.z - hall.originZ) * hall.dirZ,
    across: (c.x - hall.originX) * hall.acrossX + (c.z - hall.originZ) * hall.acrossZ,
  });
  // Endless friends arm: every collider sits on a side wall line
  // (|across| == half width) — nothing spans the far end.
  const friends = hallWallColliders('friends', 160);
  assert.ok(friends.length > 0);
  for (const c of friends) {
    const { across } = alongAcross(HALLS.friends, c);
    assert.ok(Math.abs(Math.abs(across) - CANYON_HALF_WIDTH) < 0.01, `collider across ${across}`);
  }
  // Held third arm: colliders span its far end wall (across the width,
  // not on the side lines).
  const third = hallWallColliders('third', 160);
  const endLen = armLength('third', 160);
  const endWall = third.filter((c) => {
    const { along, across } = alongAcross(HALLS.third, c);
    return Math.abs(along - endLen) < 0.01 && Math.abs(across) < CANYON_HALF_WIDTH - 0.5;
  });
  assert.ok(endWall.length > 0, 'third arm should carry an end wall');
});

test('foes arm starts with 24 empty globes; users add one globe each', () => {
  assert.equal(FOES_EMPTY_GLOBES, 24);
  assert.deepEqual([...ADDABLE_HALLS].sort(), ['friends', 'haters']);
  assert.equal(isAddableHall('friends'), true);
  assert.equal(isAddableHall('haters'), true);
  assert.equal(isAddableHall('third'), false);
  assert.equal(isAddableHall('mall'), false);
  assert.equal(isAddableHall(null), false);
});

test('self-globe upload validation: one image, 12 MB, no video, no bulk', () => {
  assert.equal(isValidSelfGlobeUpload('image/jpeg', 1024 * 1024), true);
  assert.equal(isValidSelfGlobeUpload('image/png', SELF_GLOBE_IMAGE_MAX_BYTES), true);
  assert.equal(isValidSelfGlobeUpload('image/webp', 100), true);
  assert.equal(isValidSelfGlobeUpload('image/jpeg', SELF_GLOBE_IMAGE_MAX_BYTES + 1), false);
  assert.equal(isValidSelfGlobeUpload('video/mp4', 1024), false);
  assert.equal(isValidSelfGlobeUpload('image/jpeg', 0), false);
  assert.equal(isValidSelfGlobeUpload('image/jpeg', NaN), false);
  assert.equal(isValidSelfGlobeUpload('image/gif', 100), false);
});

test('globe size: small, per Merlin — r 0.55 m on a stone shelf', () => {
  assert.equal(GLOBE_R, 0.55);
  assert.ok(SHELF_SPACING > GLOBE_R * 2, 'globes must not touch on a shelf');
  // Even the 1.35x hero globes keep breathing space (YouTube, Dec 1).
  assert.ok(SHELF_SPACING > GLOBE_R * 2 * 1.35, 'hero globes must not touch either');
});

test('globe tiers (YouTube, Dec 1): heroes at the aisle ends, small up high', () => {
  // First globe of each run (indices 0–3) is a hero at the aisle end.
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(globeTier(i), { scale: 1.35, kind: 'hero' });
  }
  // Run order is left-low, right-low, left-high, right-high: index 4
  // is left-low again (standard), index 6 is left-high (small).
  assert.deepEqual(globeTier(4), { scale: 1.0, kind: 'standard' });
  assert.deepEqual(globeTier(5), { scale: 1.0, kind: 'standard' });
  assert.deepEqual(globeTier(6), { scale: 0.85, kind: 'small' });
  assert.deepEqual(globeTier(7), { scale: 0.85, kind: 'small' });
});

test('base plaque label: big front-centre name, same size on every globe', () => {
  assert.equal(plaqueLabel('Emma Hastings'), 'Emma Hastings');
  assert.equal(plaqueLabel('A Very Long Name Indeed Here'), 'A Very Long Name …');
  assert.equal(plaqueLabel(''), '');
  assert.equal(plaqueLabel(null), '');
});

test('entering a globe: pick the globe the tap ray hits, nearest wins', () => {
  const near = { key: 'a', name: 'A', hall: 'friends', cx: 0, cy: 2, cz: -10, r: 0.55, faceX: 0, faceZ: 1 };
  const far = { key: 'b', name: 'B', hall: 'friends', cx: 0, cy: 2, cz: -20, r: 0.55, faceX: 0, faceZ: 1 };
  const side = { key: 'c', name: 'C', hall: 'haters', cx: 5, cy: 2, cz: -10, r: 0.55, faceX: -1, faceZ: 0 };
  // Straight ahead from the plaza: the near globe, not the far one.
  assert.equal(pickGlobe([near, far, side], 0, 2, 0, 0, 0, -1).key, 'a');
  assert.equal(pickGlobe([far, near], 0, 2, 0, 0, 0, -1).key, 'a');
  // A ray to the side hits the side globe, not the ones ahead.
  assert.equal(pickGlobe([near, far, side], 0, 2, 0, 1, 0, -2).key, 'c');
  // A ray into empty sky hits nothing; behind the camera hits nothing.
  assert.equal(pickGlobe([near, far, side], 0, 2, 0, 0, 1, 0), null);
  assert.equal(pickGlobe([near, far, side], 0, 2, 0, 0, 0, 1), null);
  assert.equal(pickGlobe([], 0, 2, 0, 0, 0, -1), null);
  assert.equal(pickGlobe([near], 0, 2, 0, 0, 0, 0), null);
});

test('entering a globe: the camera sits just behind the centre, facing the photo', () => {
  // Globe facing the walkway (-z is the face dir here): yaw 0, the
  // camera 0.25 m back from the centre (+z side), at centre height.
  const pose = globeInsidePose(
    { key: 'a', cx: 0, cy: 1.77, cz: -10, r: 0.55, faceX: 0, faceZ: -1 }, 2.4,
  );
  assert.equal(pose.x, 0);
  assert.ok(Math.abs(pose.z - (-9.75)) < 1e-9, `z ${pose.z}`);
  assert.ok(Math.abs(pose.y - (1.77 - 2.4)) < 1e-9, `y ${pose.y}`);
  assert.equal(pose.yaw, 0);
  assert.equal(pose.pitch, 0);
  // Globe facing +x: yaw -PI/2 turns the camera to look down +x.
  const poseX = globeInsidePose(
    { key: 'b', cx: 5, cy: 1.77, cz: -10, r: 0.55, faceX: 1, faceZ: 0 }, 2.4,
  );
  assert.ok(Math.abs(poseX.yaw - (-Math.PI / 2)) < 1e-9, `yaw ${poseX.yaw}`);
  assert.ok(Math.abs(poseX.x - 4.75) < 1e-9, `x ${poseX.x}`);
});

test('entering a globe: EXIT restores the exact spot you were standing', () => {
  const globe = { key: 'a', name: 'Emma Hastings', hall: 'friends', cx: 0, cy: 1.77, cz: -10, r: 0.55, faceX: 0, faceZ: -1 };
  const pose = { x: 0, y: 0, z: 18, yaw: 0.3, pitch: -0.1 };
  let view = createGlobeView();
  assert.equal(view.inside, null);
  view = enterGlobeView(view, globe, pose);
  assert.equal(view.inside.key, 'a');
  assert.equal(view.inside.name, 'Emma Hastings');
  assert.equal(view.inside.hall, 'friends');
  assert.deepEqual(view.inside.saved, pose);
  // Entering again while inside is a no-op — the first globe stays.
  const again = enterGlobeView(view, { ...globe, key: 'b' }, { x: 9, y: 9, z: 9, yaw: 0, pitch: 0 });
  assert.equal(again, view);
  assert.equal(again.inside.key, 'a');
  // EXIT hands back the exact saved pose, down to the yaw and pitch.
  const { view: outView, saved } = exitGlobeView(view);
  assert.equal(outView.inside, null);
  assert.deepEqual(saved, pose);
  // EXIT when not inside hands back nothing.
  assert.deepEqual(exitGlobeView(outView), { view: { inside: null }, saved: null });
});

test('claim slots: stable keys; a claimed slot leaves the set and a fresh one appears at the far end', () => {
  // 24 waiting in each arm, in order, nearest index first.
  assert.equal(EMPTY_GLOBES_PER_ARM, 24);
  assert.equal(FOES_EMPTY_GLOBES, 24);
  assert.equal(FRIENDS_EMPTY_GLOBES, 24);
  const haters = emptySlotKeys('haters', []);
  assert.equal(haters.length, 24);
  assert.equal(haters[0], 'empty-haters:0');
  assert.equal(haters[23], 'empty-haters:23');
  const friends = emptySlotKeys('friends', []);
  assert.equal(friends[0], 'empty-friends:0');
  // One claimed slot is gone and the next fresh index takes its place
  // at the far end — the hall always offers 24 claimable spots.
  const afterClaim = emptySlotKeys('haters', ['empty-haters:5']);
  assert.equal(afterClaim.length, 24);
  assert.ok(!afterClaim.includes('empty-haters:5'), 'claimed slot is gone');
  assert.ok(afterClaim.includes('empty-haters:24'), 'fresh empty at the far end');
  assert.equal(afterClaim[23], 'empty-haters:24');
  // All 24 claimed: the window slides to 24–47.
  const allClaimed = emptySlotKeys('haters', haters);
  assert.equal(allClaimed.length, 24);
  assert.equal(allClaimed[0], 'empty-haters:24');
  assert.equal(allClaimed[23], 'empty-haters:47');
  // Claims in the other hall do not touch this hall's set.
  assert.deepEqual(emptySlotKeys('haters', ['empty-friends:0']), haters);
  // The third arm has no empties — its purpose is unnamed.
  assert.deepEqual(emptySlotKeys('third', []), []);
  assert.deepEqual(emptySlotKeys('mall', []), []);
  // Slot keys round-trip; anything else is not a slot.
  assert.deepEqual(parseSlotKey('empty-haters:5'), { hall: 'haters', index: 5 });
  assert.deepEqual(parseSlotKey('empty-friends:12'), { hall: 'friends', index: 12 });
  assert.equal(parseSlotKey('user:https://example.com/p.jpg'), null);
  assert.equal(parseSlotKey('empty-haters:x'), null);
  assert.equal(parseSlotKey('empty-mall:1'), null);
  assert.equal(parseSlotKey(''), null);
  assert.equal(parseSlotKey(null), null);
  assert.equal(emptySlotKey('haters', 5), 'empty-haters:5');
  assert.equal(emptySlotKey('third', 0), null);
  assert.equal(emptySlotKey('haters', -1), null);
  assert.equal(emptySlotKey('haters', 1.5), null);
});

test('armEntriesFor: populated globes first, empties after, in both halls', () => {
  const friends = [
    { name: 'Theo', file: 'Theo.jpg' },
    { name: 'Julia', file: 'Julia.jpg' },
  ];
  const userGlobes = [
    { name: 'Me', photoUrl: 'https://x/u1.jpg', hall: 'friends', slot: null, userId: 'u1' },
    { name: 'Foe', photoUrl: 'https://x/u2.jpg', hall: 'haters', slot: 'empty-haters:5', userId: 'u2' },
  ];
  // Friends arm: the table first, then the user's friends globe, then
  // 24 empties waiting at the far end.
  const f = armEntriesFor('friends', friends, userGlobes);
  assert.equal(f.length, 2 + 1 + 24);
  assert.deepEqual(f.slice(0, 3).map((e) => e.key), ['friends:Theo.jpg', 'friends:Julia.jpg', 'user:https://x/u1.jpg']);
  assert.ok(f.slice(3).every((e) => e.empty && e.key.startsWith('empty-friends:')));
  assert.equal(f[3].key, 'empty-friends:0');
  // Foes arm: the user's globe first (populated), then the empties —
  // the claimed slot is gone from the set, replaced at the far end.
  const h = armEntriesFor('haters', friends, userGlobes);
  assert.equal(h.length, 1 + 24);
  assert.equal(h[0].key, 'user:https://x/u2.jpg');
  assert.equal(h[0].slot, 'empty-haters:5');
  assert.ok(h.slice(1).every((e) => e.empty));
  assert.ok(!h.some((e) => e.key === 'empty-haters:5'), 'claimed slot is not an empty any more');
  assert.ok(h.some((e) => e.key === 'empty-haters:24'), 'fresh empty at the far end');
  // The held third arm has no entries.
  assert.deepEqual(armEntriesFor('third', friends, userGlobes), []);
  assert.deepEqual(armEntriesFor('mall', friends, userGlobes), []);
});

test("armEntriesFor: a user globe's customization rides the entry (Dec 2 ~02:00)", () => {
  const custom = {
    noteText: 'Merry Christmas!',
    noteAlign: 'center',
    noteFont: 'krampus',
    noteSize: 'm',
    noteBg: 'cream',
    noteBgImageUrl: null,
    globeBg: '#0a1226',
    globeBgImageUrl: null,
    videoUrl: 'https://x/v.mp4',
    songUrl: null,
  };
  const userGlobes = [
    { name: 'Me', photoUrl: 'https://x/u1.jpg', hall: 'friends', slot: null, userId: 'u1', custom },
  ];
  const f = armEntriesFor('friends', [], userGlobes);
  assert.equal(f.length, 1 + 24);
  assert.deepEqual(f[0].custom, custom);
  assert.equal(f[0].userId, 'u1');
  // A globe with no customization carries null, not a half object.
  const bare = armEntriesFor('friends', [], [
    { name: 'Bare', photoUrl: 'https://x/u2.jpg', hall: 'friends', slot: null, userId: 'u2' },
  ]);
  assert.equal(bare[0].custom, null);
  // Friend-table entries never carry a customization (no owner).
  const table = armEntriesFor('friends', [{ name: 'Theo', file: 'Theo.jpg' }], []);
  assert.equal(table[0].custom, undefined);
});

test('globe-custom SQL is written (Dec 2 ~02:10): note + look + video + song columns', () => {
  const sql = readFileSync(new URL('../supabase/krampus-globe-custom.sql', import.meta.url), 'utf8');
  assert.match(sql, /add column if not exists note_text text/);
  assert.match(sql, /add column if not exists note_align text/);
  assert.match(sql, /add column if not exists note_font text/);
  assert.match(sql, /add column if not exists video_url text/);
  assert.match(sql, /add column if not exists song_url text/);
  assert.match(sql, /krampus_self_globes_note_align_format/);
  assert.match(sql, /RUN \+ VERIFIED Dec 2/);
});

test('claim SQL is written (Dec 2 ~01:27, run pending): slot + unique (hall, slot) + format check', () => {
  const sql = readFileSync(new URL('../supabase/krampus-self-globes-claim.sql', import.meta.url), 'utf8');
  assert.match(sql, /alter table public\.krampus_self_globes/);
  assert.match(sql, /add column if not exists slot text/);
  assert.match(sql, /create unique index if not exists krampus_self_globes_hall_slot_key/);
  assert.match(sql, /on public\.krampus_self_globes \(hall, slot\)/);
  assert.match(sql, /krampus_self_globes_slot_format/);
  assert.match(sql, /\^empty-\(friends\|haters\):\[0-9\]\+\$/);
  assert.match(sql, /STATUS: RUN \+ VERIFIED Dec 2/);
  // One migration, not two: no policy or bucket changes ride along.
  assert.doesNotMatch(sql, /create policy/i);
  assert.doesNotMatch(sql, /storage\.buckets/i);
});

test('the share deep link: slot for a claimed globe, user:<id> for an ADD-orb globe', () => {
  const claimed = { name: 'Foe', photoUrl: 'https://x/u2.jpg', hall: 'haters', slot: 'empty-haters:5', userId: 'u2' };
  const added = { name: 'Me', photoUrl: 'https://x/u1.jpg', hall: 'friends', slot: null, userId: 'u1' };
  const neither = { name: 'Ghost', photoUrl: 'https://x/u3.jpg', hall: 'friends', slot: null, userId: null };
  assert.equal(globeShareParam(claimed), 'empty-haters:5');
  assert.equal(globeShareParam(added), 'user:u1');
  assert.equal(globeShareParam(neither), null);
  assert.equal(globeShareParam(null), null);

  const targets = [
    { key: 'friends:Theo.jpg', name: 'Theo', hall: 'friends', cx: 0, cy: 1.77, cz: -10, r: 0.55, faceX: 0, faceZ: -1, empty: false, slot: null },
    { key: 'user:https://x/u2.jpg', name: 'Foe', hall: 'haters', cx: 0, cy: 1.77, cz: -20, r: 0.55, faceX: 0, faceZ: 1, empty: false, slot: 'empty-haters:5' },
    { key: 'user:u1', name: 'Me', hall: 'friends', cx: 5, cy: 1.77, cz: -10, r: 0.55, faceX: -1, faceZ: 0, empty: false, slot: null },
  ];
  assert.equal(findGlobeTarget(targets, 'empty-haters:5').key, 'user:https://x/u2.jpg');
  assert.equal(findGlobeTarget(targets, 'user:u1').key, 'user:u1');
  assert.equal(findGlobeTarget(targets, 'empty-haters:99'), null);
  assert.equal(findGlobeTarget(targets, 'user:nope'), null);
  assert.equal(findGlobeTarget(targets, ''), null);
  assert.equal(findGlobeTarget(targets, null), null);
  assert.equal(findGlobeTarget([], 'empty-haters:5'), null);

  // Landing: on the ground 3 m out from the globe along its face
  // direction (toward the walkway), facing back at its photo.
  // targets[0] faces -z from z=-10, so the viewer stands at z=-13
  // looking +z (yaw PI) — in front of the disc, never behind it
  // inside the shelf/wall.
  const pose = globeLandingPose(targets[0], 2.4);
  assert.ok(Math.abs(pose.z - (-13)) < 1e-9, `z ${pose.z}`);
  assert.equal(pose.y, 0);
  assert.ok(Math.abs(Math.abs(pose.yaw) - Math.PI) < 1e-9, `yaw ${pose.yaw}`);
  assert.equal(pose.pitch, 0);
  const poseFar = globeLandingPose(targets[0], 2.4, 5);
  assert.ok(Math.abs(poseFar.z - (-15)) < 1e-9, `z ${poseFar.z}`);
});

test('self-globe SQL is written (RUN Dec 2 ~00:45): table + bucket + one-globe-per-user', () => {
  const sql = readFileSync(new URL('../supabase/krampus-self-globes.sql', import.meta.url), 'utf8');
  assert.match(sql, /create table if not exists public\.krampus_self_globes/);
  assert.match(sql, /user_id text primary key/);
  assert.match(sql, /hall text not null check \(hall in \('friends', 'haters'\)\)/);
  assert.match(sql, /photo_url text not null/);
  assert.match(sql, /krampus-globes/);
  assert.match(sql, /STATUS: RUN Dec 2/);
});
