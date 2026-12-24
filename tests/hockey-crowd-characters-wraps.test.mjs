// tests/hockey-crowd-characters-wraps.test.mjs — Merlin, Dec 23 2026:
// "In hockey, replace the crowd objects with our characters and wrap
// the stands and wrap the components of the scoreboard".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HOCKEY_ARENA_WRAPS, HOCKEY_CROWD_LIVE_GLB_CAP,
  hockeyCrowdSpots, hockeyCrowdAssignments,
} from '../lib/sports/hockey-arena.js';
import { listEmbodiments } from '../lib/characters/embodiment.js';
import { drawHockeyScoreboard } from '../lib/sports/hockey-scoreboard.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const page = fs.readFileSync(path.join(ROOT, 'app/hockey/page.jsx'), 'utf8');
const arena = fs.readFileSync(path.join(ROOT, 'lib/sports/hockey-arena.js'), 'utf8');
const board = fs.readFileSync(path.join(ROOT, 'lib/sports/hockey-scoreboard.js'), 'utf8');

test('every crowd seat is a roster character, whole roster present', () => {
  const roster = listEmbodiments().filter((e) => e.available && e.glbUrl && e.preview);
  assert.ok(roster.length >= 59, `roster characters available: ${roster.length}`);
  const spots = hockeyCrowdSpots();
  const assignments = hockeyCrowdAssignments(spots.length, roster);
  assert.equal(assignments.length, spots.length);
  const ids = new Set(assignments.map((a) => a.character.id));
  assert.equal(ids.size, roster.length, 'every roster character is in the crowd');
  for (let i = 1; i < assignments.length; i++) {
    assert.notEqual(assignments[i].character.id, assignments[i - 1].character.id,
      'neighbours are never the same character');
  }
});

test('live GLB seats are capped and spread around the arena', () => {
  const roster = listEmbodiments().filter((e) => e.available && e.glbUrl && e.preview);
  const spots = hockeyCrowdSpots();
  const assignments = hockeyCrowdAssignments(spots.length, roster);
  const live = assignments.filter((a) => a.liveGlb);
  assert.equal(live.length, HOCKEY_CROWD_LIVE_GLB_CAP);
  const sides = new Set(live.map((a) => spots[a.index].side));
  assert.ok(sides.size >= 3, `live GLBs spread across sides: ${[...sides]}`);
});

test('crowd seats tier around all four stands, never over the ice', () => {
  const spots = hockeyCrowdSpots();
  assert.ok(spots.length >= 300, `seats: ${spots.length}`);
  for (const side of ['west', 'east', 'north', 'south']) {
    assert.ok(spots.some((s) => s.side === side), `${side} stand filled`);
  }
  const heights = new Set(spots.map((s) => s.y));
  assert.equal(heights.size, 3, 'three tier heights');
  for (const s of spots) {
    assert.ok(Math.abs(s.x) > 14 || Math.abs(s.z) > 30, 'seat clear of the rink');
  }
});

test('generic crowd objects and speckle texture are deleted', () => {
  assert.ok(!page.includes('crowdMaps'), 'crowd speckle texture gone');
  assert.ok(!page.includes('hockeyStandMat'), 'speckle stand material gone');
  assert.ok(!/const palette =/.test(page), 'generic fan palette gone');
  assert.ok(page.includes('listEmbodiments()'), 'crowd reads the character list');
  assert.ok(page.includes('createEmbodimentScene'), 'live crowd GLBs via embodiment scene');
  assert.ok(page.includes("handle.update('seated'"), 'live characters seated');
  assert.ok(page.includes('crowdWaveLift'), 'goal wave rides the character crowd');
});

test('stands and scoreboard components wear mirrored catalog wraps', () => {
  for (const [name, file] of Object.entries(HOCKEY_ARENA_WRAPS)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', file)), `${name} wrap exists: ${file}`);
  }
  assert.ok(arena.includes('MirroredRepeatWrapping'), 'wraps mirrored in every edge');
  for (const key of ['standBase', 'standSeats', 'standFascia', 'standRail', 'standAisle']) {
    assert.ok(page.includes(`HOCKEY_ARENA_WRAPS.${key}`), `stand component wrapped: ${key}`);
  }
  for (const key of ['scoreboardHousing', 'scoreboardPanel', 'scoreboardTrim',
    'scoreboardSpeaker', 'scoreboardCable', 'scoreboardMount']) {
    assert.ok(page.includes(`HOCKEY_ARENA_WRAPS.${key}`), `scoreboard component wrapped: ${key}`);
  }
  assert.ok(!page.includes("color: '#0a1020'"), 'no bare scoreboard side colour');
  assert.ok(!page.includes("color: '#334155'"), 'no bare cable colour');
  assert.ok(board.includes('drawWrapPattern'), 'scoreboard face wears the wrap pattern');
});

test('scoreboard face still draws score over the wrap pattern', () => {
  const calls = [];
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '', globalAlpha: 1,
    fillRect: (...a) => calls.push(['fillRect', ...a]),
    strokeRect: (...a) => calls.push(['strokeRect', ...a]),
    fillText: (t, x, y) => calls.push(['fillText', String(t), x, y]),
    beginPath: () => calls.push(['beginPath']),
    moveTo: (...a) => calls.push(['moveTo', ...a]),
    lineTo: (...a) => calls.push(['lineTo', ...a]),
    arc: (...a) => calls.push(['arc', ...a]),
    fill: () => calls.push(['fill']),
    stroke: () => calls.push(['stroke']),
    save: () => calls.push(['save']),
    restore: () => calls.push(['restore']),
  };
  drawHockeyScoreboard(ctx, 1024, 512, { blue: 2, red: 1, period: 'P2', clock: '1:00', feed: null });
  const texts = calls.filter((c) => c[0] === 'fillText').map((c) => c[1]);
  assert.ok(texts.includes('OLYMPUS HOCKEY'));
  assert.ok(calls.filter((c) => c[0] === 'lineTo').length > 20, 'wrap pattern lines drawn');
});
