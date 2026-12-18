import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PATROL_POSTS, REPORT_KINDS, emptyLog, togglePatrol, fileReport,
  isFullWatch, standing, standingRank, PROPOSED_GOLD_PER_FULL_WATCH,
} from '../lib/sentinels/duties.js';
import { SENTINEL_WRAPS } from '../lib/sentinels/wraps.js';
import { VORTEX_UI_WRAPS } from '../lib/nexus-vortex/wraps.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const vortex = read('app/nexus-vortex/page.jsx');
const sentinels = read('app/sentinels/page.jsx');

describe('nexus vortex shows every program', () => {
  it('no 8-cap; count and scroll hint on the page', () => {
    assert.doesNotMatch(vortex, /slice\(0, 8\)/);
    assert.match(vortex, /All \$\{DESTINATIONS\.length\} programs — scroll the orbs/);
    assert.match(vortex, /Fast travel for all of Olympus/);
  });
  it('rectangle rows are circle orbs with labels beneath; opaque scroll well', () => {
    assert.doesNotMatch(vortex, /styles\.row/);
    assert.match(vortex, /borderRadius: '50%'/);
    assert.match(vortex, /orbLabel/);
    assert.match(vortex, /background: '#05060a'/);
    assert.doesNotMatch(vortex, /rgba\(0,0,0,0\.55\)/);
  });
});

describe('sentinels: honest purpose and real duties', () => {
  it('page states watchers, not population control, device only', () => {
    assert.match(sentinels, /human arm that folds into ARES/);
    assert.match(sentinels, /live on this device only/);
    assert.doesNotMatch(sentinels, /lib\/ares/);
  });
  it('patrol posts toggle and a full watch is all four', () => {
    let log = emptyLog();
    for (const post of PATROL_POSTS) log = togglePatrol(log, post.id, '2026-12-18');
    assert.equal(isFullWatch(log, '2026-12-18'), true);
    log = togglePatrol(log, 'gate', '2026-12-18');
    assert.equal(isFullWatch(log, '2026-12-18'), false);
    assert.equal(togglePatrol(log, 'nope', '2026-12-18'), log);
  });
  it('reports file newest-first; unknown kinds refused', () => {
    let log = fileReport(emptyLog(), 'zombie', 'Tyrell steps');
    log = fileReport(log, 'all-clear', '');
    assert.equal(log.reports.length, 2);
    assert.equal(log.reports[0].kind, 'all-clear');
    assert.equal(fileReport(log, 'nope', ''), log);
    assert.ok(REPORT_KINDS.some((k) => k.id === 'zombie'));
  });
  it('standing counts patrols, reports, full watches; gold only proposed', () => {
    let log = emptyLog();
    for (const post of PATROL_POSTS) log = togglePatrol(log, post.id, '2026-12-18');
    log = fileReport(log, 'threat', 'spinner down');
    const st = standing(log);
    assert.deepEqual([st.patrols, st.reports, st.fullWatches], [4, 1, 1]);
    assert.equal(st.points, 4 * 2 + 3 + 5);
    assert.equal(standingRank(0), 'New to the watch');
    assert.ok(PROPOSED_GOLD_PER_FULL_WATCH > 0);
    assert.match(sentinels, /proposed only — Merlin sets the rate, and nothing is credited yet/);
  });
  it('wrap packages: 16 + 8, unique, planned paths', () => {
    assert.equal(SENTINEL_WRAPS.length, 16);
    for (const wraps of [SENTINEL_WRAPS, VORTEX_UI_WRAPS]) {
      assert.equal(new Set(wraps.map((w) => w.id)).size, wraps.length);
      for (const w of wraps) assert.match(w.planned_path, /^public\/textures\/.+\.jpg$/);
    }
  });
});

import { ENFORCEMENT_CHAIN, heatStatus } from '../lib/sentinels/enforcement.js';
describe('sentinels fold into ARES (watch -> count -> enforce)', () => {
  it('chain names Sentinels, soul control, ARES in order', () => {
    assert.deepEqual(ENFORCEMENT_CHAIN.map((s) => s.id), ['watch', 'count', 'enforce']);
    assert.match(ENFORCEMENT_CHAIN[2].does, /murder drones kill the user/);
  });
  it('heat reading is plain and threshold is 40 in 10', () => {
    const now = Date.now();
    const state = { cycleKills: Array(250).fill({}), killTimes: Array(40).fill(now - 1000),
      killsByDay: {}, fury: { active: true, trippedAt: now } };
    const heat = heatStatus(state, now);
    assert.equal(heat.furyThreshold, 40);
    assert.equal(heat.filledStars, 2);
    assert.equal(heat.furyActive, true);
    assert.match(heat.plain, /Omega Fury is active/);
  });
  it('page explains heat symbol, no kill cam, staged server feed', () => {
    assert.match(sentinels, /The heat symbol, and ARES/);
    assert.match(sentinels, /There is no kill/);
    assert.match(sentinels, /40 in 10 minutes/);
    assert.match(sentinels, /staged until the ARES/);
  });
});

import { HUNT_STAGES, PAGE_MODES, killsByRealm, wallEntries, SIMULATED_WALL } from '../lib/sentinels/hunt.js';
describe('sentinels final design: hunt, wall, two versions', () => {
  it('hunt runs dispatch -> kill cam -> Lake of Fire', () => {
    assert.deepEqual(HUNT_STAGES.map((s) => s.id),
      ['watching', 'dispatched', 'hunting', 'kill-cam', 'lake']);
    assert.match(HUNT_STAGES[1].detail, /40 kills in 10 minutes/);
  });
  it('viewer and enforcement versions both exist', () => {
    assert.deepEqual(PAGE_MODES.map((m) => m.id), ['viewer', 'enforcement']);
    assert.match(sentinels, /mode === 'viewer'/);
    assert.match(sentinels, /mode === 'enforcement'/);
    assert.match(sentinels, /The public wall/);
    assert.match(sentinels, /KillCam/);
  });
  it('kill counter breaks down by realm; wall labels simulation', () => {
    const realms = killsByRealm({ cycleKills: [
      { origin: 'blade-runner' }, { origin: 'blade-runner' }, { origin: 'earth-2' }] });
    assert.deepEqual(realms, [{ realm: 'blade-runner', kills: 2 }, { realm: 'earth-2', kills: 1 }]);
    const wall = wallEntries({ patrols: {}, reports: [{ kind: 'zombie', note: 'steps', at: '2026-12-18T00:00:00Z' }] }, null);
    assert.equal(wall[0].simulated, false);
    assert.ok(wall.slice(1).every((e) => e.simulated && /SIMULATED/.test(e.text)));
    assert.equal(SIMULATED_WALL.length, 3);
  });
  it('server wall SQL is staged, not run, and says so', () => {
    const sql = read('supabase/sentinels-wall.sql');
    assert.match(sql, /STAGED, NOT RUN/);
    assert.match(sql, /public read/);
    assert.match(sentinels, /SQL written, not run/);
  });
});
