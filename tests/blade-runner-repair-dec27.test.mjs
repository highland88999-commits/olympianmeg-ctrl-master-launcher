// tests/blade-runner-repair-dec27.test.mjs — Merlin Dec 27 2026
// Blade Runner repair: (1) Supabase location memory / state
// persistence, (2) Umbrella Corp entry crash+reload hardening,
// (3) flying car controls back on the page.
// Run: node --test tests/blade-runner-repair-dec27.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BR_MODES,
  loadLocalPlayerState,
  newestPlayerState,
  saveLocalPlayerState,
  validPlayerState,
  validVehicleState,
} from '../lib/blade-runner/player-state.js';
import {
  entryLocalPoint,
  exitPortalCrossing,
  exitPortalFor,
  interiorLayout,
  measureInteriorShell,
  portalCrossing,
  portalFor,
  stepInterior,
  worldToLocal,
} from '../lib/blade-runner/interiors.js';
import { spinnerSpawn, spinnerStep } from '../lib/blade-runner/spinner.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const page = read('../app/blade-runner/page.jsx');
const world3d = read('../app/blade-runner/world3d.js');
const route = read('../app/api/blade-runner/state/route.js');
const sql = read('../supabase/blade-runner-player-state.sql');

// --- (1) location memory / state persistence -------------------------------

test('old saved shape stays valid; new state fields validate', () => {
  const old = { city: 'teal-city', x: 1, z: 2, yaw: 0.5, updatedAt: 100 };
  assert.equal(validPlayerState(old), true);
  const full = {
    ...old, y: 84, buildingId: 'umbrella-teal-city', mode: 'walk',
  };
  assert.equal(validPlayerState(full), true);
  assert.equal(validPlayerState({ ...full, buildingId: null }), true);
  assert.equal(validPlayerState({ ...full, mode: 'fly' }), true);
  assert.deepEqual(BR_MODES, ['walk', 'train', 'fly', 'orb']);
  assert.equal(validPlayerState({ ...full, mode: 'swim' }), false);
  assert.equal(validPlayerState({ ...full, y: 'high' }), false);
  assert.equal(validPlayerState({ ...full, buildingId: 42 }), false);
  assert.equal(validPlayerState({ ...full, buildingId: 'x'.repeat(81) }), false);
  const veh = { vehicleId: 'spinner', city: 'gold-city', x: 1, z: 2, yaw: 0, updatedAt: 5 };
  assert.equal(validVehicleState(veh), true);
  assert.equal(validVehicleState({ ...veh, y: 90 }), true);
  assert.equal(validVehicleState({ ...veh, y: NaN }), false);
});

test('local round-trip keeps building/mode/height; newest wins', () => {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
  const state = {
    city: 'orange-city', x: 10, z: -20, y: 0, yaw: 1.2,
    buildingId: 'umbrella-orange-city', mode: 'walk', updatedAt: 200,
  };
  assert.equal(saveLocalPlayerState(storage, state), true);
  assert.deepEqual(loadLocalPlayerState(storage), state);
  const older = { ...state, x: 0, updatedAt: 100 };
  assert.equal(newestPlayerState(older, state), state);
  assert.equal(newestPlayerState(state, older), state);
});

test('SQL defines both tables with own-row RLS (written, not run)', () => {
  assert.match(sql, /create table if not exists public\.br_player_state/);
  assert.match(sql, /create table if not exists public\.br_vehicle_state/);
  assert.match(sql, /user_id uuid primary key references auth\.users/);
  assert.match(sql, /primary key \(user_id, vehicle_id\)/);
  assert.match(sql, /check \(city in \('teal-city', 'gold-city', 'orange-city'\)\)/);
  assert.match(sql, /check \(mode in \('walk', 'train', 'fly', 'orb'\)\)/);
  assert.match(sql, /building_id text/);
  assert.match(sql, /alter table public\.br_player_state enable row level security/);
  assert.match(sql, /alter table public\.br_vehicle_state enable row level security/);
  for (const verb of ['select', 'insert', 'update', 'delete']) {
    assert.match(sql, new RegExp(`for ${verb}`), verb);
  }
  assert.equal((sql.match(/auth\.uid\(\) = user_id/g) || []).length >= 8, true);
  assert.match(sql, /DO NOT RUN without Merlin's green light/);
});

test('API route reads/writes the full state; missing setup is honest 503', () => {
  assert.match(route, /building_id, mode, updated_at/);
  assert.match(route, /building_id: player\.buildingId \|\| null/);
  assert.match(route, /pos_y: Number\.isFinite\(player\.y\)/);
  assert.match(route, /pos_y: Number\.isFinite\(v\.y\)/);
  assert.match(route, /e\.code === '42P01' \|\| e\.code === '42703'/);
  assert.match(route, /onConflict: 'user_id'/);
  assert.match(route, /onConflict: 'user_id,vehicle_id'/);
});

test('page saves building/mode/height and labels the Continue source', () => {
  assert.match(page, /buildingId: inside \|\| null, mode: modeRef\.current/);
  assert.match(page, /saveNowRef\.current = \(\) =>/);
  assert.match(page, /\[entered, mode, insideBuildingId\]/);
  assert.match(page, /Remembered in Supabase — follows your account/);
  assert.match(page, /Remembered on this device only/);
  assert.match(page, /at the door of the building you were in/);
  // Roof resume for walker and parked spinner.
  assert.match(page, /playerRef\.current\.y = Number\.isFinite\(p\.y\) \? p\.y : 0/);
  assert.match(page, /s\.y = Number\.isFinite\(parked\.y\) \? parked\.y : 0/);
});

// --- (2) Umbrella entry -----------------------------------------------------

test('umbrella entry simulation: cross, land inside, walk in, exit back', () => {
  for (const city of ['teal-city', 'gold-city', 'orange-city']) {
    const id = `umbrella-${city}`;
    const portal = portalFor(id);
    const shell = measureInteriorShell(id);
    const layout = interiorLayout(id);
    assert.ok(portal && shell && layout, id);
    assert.equal(layout.meshes.length > 0, true);
    // Walk at the door from 6 m out, 0.1 m steps.
    let prev = { x: portal.x + portal.normal.x * 6, z: portal.z + portal.normal.z * 6 };
    let enteredAt = null;
    for (let i = 0; i < 200 && !enteredAt; i += 1) {
      const next = { x: prev.x - portal.normal.x * 0.1, z: prev.z - portal.normal.z * 0.1 };
      if (portalCrossing(prev, next, portal) === 'enter') enteredAt = next;
      prev = next;
    }
    assert.ok(enteredAt, `${id} portal crosses`);
    const landing = entryLocalPoint(id, worldToLocal(enteredAt.x, enteredAt.z, shell));
    assert.ok(Math.abs(landing.x) < shell.iw / 2 && Math.abs(landing.z) < shell.id / 2, id);
    // Walk inward (local -z) to the core; never fall, never exit.
    let pos = { x: landing.x, z: landing.z, y: 0, vy: 0 };
    const exit = exitPortalFor(id);
    for (let i = 0; i < 200; i += 1) {
      const before = { x: pos.x, z: pos.z };
      assert.notEqual(
        exitPortalCrossing(before, { x: before.x, z: before.z - 0.08 }, exit, shell.w / 2),
        'exit', id,
      );
      pos = stepInterior(pos, 0, -0.08, layout, { liftCars: [], liftDoors: [] });
      assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y), id);
      assert.ok(pos.y >= 0, `${id} never falls through the lobby floor`);
    }
    // Walk back out through the same door: exit crossing fires.
    let exited = false;
    for (let i = 0; i < 300 && !exited; i += 1) {
      const before = { x: pos.x, z: pos.z };
      if (exitPortalCrossing(before, { x: before.x, z: before.z + 0.08 }, exit, shell.w / 2) === 'exit') {
        exited = true;
        break;
      }
      pos = stepInterior(pos, 0, 0.08, layout, { liftCars: [], liftDoors: [] });
    }
    assert.equal(exited, true, `${id} exit crosses back to the street`);
  }
});

test('entry hardening: pre-warm, constant lights, boundary, guard', () => {
  // Both light configurations compiled during approach.
  assert.match(world3d, /prewarmRef\.current = nearest/);
  assert.match(world3d, /gl\.compile\(scene, camera\)/);
  assert.match(world3d, /street\.visible = !wasVisible/);
  // Interior lights: constant-count slots, intensity-gated.
  assert.match(world3d, /layout\.lights\.slice\(0, 6\)/);
  assert.match(world3d, /ref\.intensity = activeIds\.has\(light\.id\)/);
  assert.doesNotMatch(world3d, /ref\.visible = activeIds\.has/);
  // Error boundary ejects to the entry spot instead of reloading.
  assert.match(world3d, /class InteriorErrorBoundary extends Component/);
  assert.match(world3d, /interior failed, ejecting to street/);
  assert.match(world3d, /<InteriorErrorBoundary/);
  // Null layout never enters / never renders.
  assert.match(world3d, /if \(!layout \|\| !shell\) return null/);
  assert.match(world3d, /else entered = null/);
});

// --- (3) flying car controls back -------------------------------------------

test('FLY / RISE / SINK / LAND are page orbs, not buried in REALM', () => {
  // Exactly one FLY orb, on the page at the inner-column floor.
  assert.equal((page.match(/ariaLabel="Fly the spinner/g) || []).length, 1);
  assert.match(page, /right: 98, bottom: 24, zIndex: 30/);
  // Air stack on the right edge, hold-to-climb/sink, LAND tap.
  assert.match(page, /right: 14, bottom: 160, zIndex: 30/);
  assert.match(page, /right: 14, bottom: 92, zIndex: 30/);
  assert.match(page, /right: 14, bottom: 24, zIndex: 30/);
  assert.match(page, /onPointerDown=\{\(\) => \{ inputRef\.current\.up = true; \}\}/);
  assert.match(page, /onPointerDown=\{\(\) => \{ inputRef\.current\.down = true; \}\}/);
  assert.match(page, /onClick=\{mode === 'fly' \? landSpinner : landOrb\}/);
  // The REALM panel keeps train/cities/orb only.
  const realmStart = page.indexOf('{combatOn ? null');
  const realmEnd = page.indexOf('</ControlsCore>');
  const realm = page.slice(realmStart, realmEnd);
  assert.doesNotMatch(realm, /FLY|RISE|SINK|LAND/);
  assert.match(realm, /CITIES/);
  assert.match(realm, /ORB/);
});

test('spinner: RISE climbs to flying, LAND grounds her again', () => {
  let s = spinnerSpawn(0, 0);
  const dt = 1 / 30;
  for (let i = 0; i < 30 * 6; i += 1) {
    s = spinnerStep(s, { fwd: 0, strafe: 0, up: true, down: false, yawRate: 0, liftOff: s.mode === 'grounded', land: false }, dt, [], () => 0);
  }
  assert.equal(s.mode, 'flying');
  assert.ok(s.y > 10, `climbed to ${s.y}`);
  // One LAND tap: she descends and grounds on her own (no SINK hold).
  s = spinnerStep(s, { fwd: 0, strafe: 0, up: false, down: false, yawRate: 0, liftOff: false, land: true }, dt, [], () => 0);
  assert.equal(s.mode, 'landing');
  for (let i = 0; i < 30 * 15 && s.mode !== 'grounded'; i += 1) {
    s = spinnerStep(s, { fwd: 0, strafe: 0, up: false, down: false, yawRate: 0, liftOff: false, land: false }, dt, [], () => 0);
  }
  assert.equal(s.mode, 'grounded');
  assert.equal(s.y, 0);
});
