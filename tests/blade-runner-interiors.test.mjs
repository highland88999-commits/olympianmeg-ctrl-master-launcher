// tests/blade-runner-interiors.test.mjs — BLADE RUNNER building interiors
// (Phase 0 + Phase 1: Tyrell HQ + the Bradbury; Phase 2: Wallace HQ +
// K's apartment, Dec 7, 2026; Phase 3: LAPD HQ 2099 + Las Vegas
// casino hotel, Dec 8, 2026; Phase 4: all 96 ruins, Dec 8, 2026;
// Phase 4 named: the 11 designated buildings, Dec 12, 2026).
// Fit gate (every interior mesh inside its shell with a 0.5 m margin,
// below-ground volume included), portal math (entry/exit, yaws, crossing),
// wrap-plan integrity (every surface names a prompt id; every pending
// prompt id is in the missing-graphics list), stair chaining, lift cars,
// and node walk simulations of the routes Merlin will check on his phone.
// Run: node --test tests/blade-runner-interiors.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERIOR_FIT_MARGIN,
  INTERIOR_MAX_POINT_LIGHTS,
  INTERIOR_REGISTRY,
  NAMED_PHASE4,
  NAMED_PHASE4_IDS,
  POCKET_Y_MAX,
  POCKET_Y_MIN,
  SHARED_KIT_PLAN,
  WRAP_PLAN,
  activeInteriorLights,
  buildingBeacons,
  entryLocalPoint,
  exitPortalCrossing,
  exitPortalFor,
  fitCheck,
  groundYAt,
  interiorLayout,
  interiorPoiEntries,
  measureInteriorShell,
  missingGraphics,
  portalCrossing,
  portalFor,
  roofPortalFor,
  sealCheck,
  stairFlights,
  stepInterior,
  worldToLocal,
} from '../lib/blade-runner/interiors.js';

const approx = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;

// --- registry ----------------------------------------------------------------

test('registry holds Phase 1 buildings, built and POIs', () => {
  assert.equal(INTERIOR_REGISTRY['tyrell-hq'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['tyrell-hq'].poi, true);
  assert.equal(INTERIOR_REGISTRY['teal-city-b100'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['teal-city-b100'].poi, true);
  // Phase 2 adds Wallace HQ + K's apartment, both built and POIs.
  assert.equal(INTERIOR_REGISTRY['wallace-hq'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['wallace-hq'].poi, true);
  assert.equal(INTERIOR_REGISTRY['gold-city-b99'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['gold-city-b99'].poi, true);
  // Phase 3 adds LAPD HQ 2099 + the Las Vegas casino hotel, both built and POIs.
  assert.equal(INTERIOR_REGISTRY['gold-city-b49'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['gold-city-b49'].poi, true);
  assert.equal(INTERIOR_REGISTRY['orange-city-b63'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['orange-city-b63'].poi, true);
  // Phase 4 adds Ana Stelline's lab (the Memory Vault), built and a POI —
  // a plan slug like wallace-hq, never a seeded id (see tests/memory-vault.test.mjs).
  assert.equal(INTERIOR_REGISTRY['ana-stelline-lab'].status, 'built');
  assert.equal(INTERIOR_REGISTRY['ana-stelline-lab'].poi, true);
  assert.equal(INTERIOR_REGISTRY['ana-stelline-lab'].city, 'gold-city');
  assert.equal(INTERIOR_REGISTRY['ana-stelline-lab'].phase, 4);
  // Phase 4 adds all 96 ruins, built, never POIs (ruins are not POIs).
  const ruins = Object.values(INTERIOR_REGISTRY).filter((r) => r.kind === 'ruin');
  assert.equal(ruins.length, 96);
  assert.ok(ruins.every((r) => r.status === 'built' && r.poi === false && r.phase === 4));
  const built = Object.values(INTERIOR_REGISTRY).filter((r) => r.status === 'built');
  assert.equal(built.length, 116, '113 + 3 Umbrella Corp interiors');
});

// --- measured shells -----------------------------------------------------------

test('Tyrell shell is the near/east pyramid, six tiers, 126 m tall', () => {
  const shell = measureInteriorShell('tyrell-hq');
  assert.equal(shell.tiers.length, 6);
  assert.deepEqual(shell.tiers.map((t) => t.w), [86, 70, 54, 40, 28, 18]);
  assert.deepEqual(shell.tiers.map((t) => t.y1 - t.y0), [26, 24, 22, 20, 18, 16]);
  assert.ok(approx(shell.h, 126));
  assert.ok(approx(shell.x, -580));
  assert.ok(approx(shell.z, 380));
  assert.equal(shell.hasBasement, false);
  assert.ok(approx(shell.subDepth, 126));
});

test('Bradbury shell is teal-city-b100, 143 m tall, sub-leveled basement', () => {
  const shell = measureInteriorShell('teal-city-b100');
  assert.ok(approx(shell.w, 20.434953497257084));
  assert.ok(approx(shell.d, 25.328205512370914));
  assert.ok(approx(shell.h, 143));
  assert.equal(shell.hasBasement, true);
  assert.equal(shell.seedIndex, 100);
  assert.equal(shell.subLevels, 2);
});

// --- fit gate -------------------------------------------------------------------

test('fit gate is green for both Phase 1 buildings', () => {
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const fit = fitCheck(id);
    assert.equal(fit.ok, true, `${id}: ${JSON.stringify(fit.violations.slice(0, 3))}`);
    assert.equal(fit.violations.length, 0);
    assert.ok(interiorLayout(id).meshes.length > 100, `${id} should have >100 meshes`);
  }
});

test('fit margin is the plan value (0.5 m)', () => {
  assert.equal(INTERIOR_FIT_MARGIN, 0.5);
});

// --- portal math -----------------------------------------------------------------

test('Tyrell portal sits on the +x face toward the plaza, entry yaw faces -x', () => {
  const p = portalFor('tyrell-hq');
  assert.ok(approx(p.x, -536.72));
  // z 400, not the face centre 380: the centre portal sits inside
  // neighbouring seeded building teal-city-b111 (the probe proved the
  // walker is pinned at b111's east face and can never cross the
  // plane). z 400 is the clear stretch between b111 and b112.
  assert.ok(approx(p.z, 400));
  assert.equal(p.face, 3);
  assert.ok(approx(p.entryYaw, Math.PI / 2));
  assert.ok(approx(p.exitYaw, -Math.PI / 2));
  const exit = exitPortalFor('tyrell-hq');
  // The exit portal is on the interior wall opposite the entry.
  assert.ok(exit.localX < -40);
});

test('Bradbury portal sits on the -z face, entry yaw faces +z', () => {
  const p = portalFor('teal-city-b100');
  assert.ok(approx(p.x, -581.95, 0.05));
  assert.ok(approx(p.z, 439.48, 0.05));
  assert.equal(p.face, 0);
  assert.ok(approx(p.entryYaw, Math.PI));
  assert.ok(approx(p.exitYaw, 0));
  const exit = exitPortalFor('teal-city-b100');
});

test('probe bug: the portal approach is clear — no neighbouring building pins the walker', () => {
  // The Tyrell probe read: teleport to (-535.5, 380), walker pinned at
  // (-534.53, 380) by teal-city-b111's east face, never crossing the
  // plane. The approach point 1.2 m outside each portal must survive
  // the street collision unchanged, or the portal is unreachable.
  const world = makeWorld();
  const all = world.cities.flatMap((c) => c.buildings);
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const p = portalFor(id);
    const ax = p.x + p.normal.x * 1.2;
    const az = p.z + p.normal.z * 1.2;
    const out = collideBuildings(ax, az, all);
    assert.ok(Math.abs(out.x - ax) < 1e-9 && Math.abs(out.z - az) < 1e-9, `${id} approach (${ax}, ${az}) is inside a building`);
  }
});

test('probe bug: the entry landing is on the interior floor, never outside the wall', () => {
  // The Bradbury probe read: entry at local z -12.56 (outside the
  // north wall), y -3.55, falling — the raw step lands outside the
  // floor. The clamped landing must be grounded for both buildings.
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const L = interiorLayout(id);
    const p = portalFor(id);
    const shell = measureInteriorShell(id);
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(id, raw);
    const gy = groundYAt(land.x, land.z, 0, L, {});
    assert.ok(Number.isFinite(gy), `${id} entry landing (${land.x}, ${land.z}) has no floor under it`);
    assert.equal(gy, 0, `${id} entry landing is not at ground level`);
  }
});

test('portalCrossing fires only on a walk-through, not a sideways pass', () => {
  const p = portalFor('tyrell-hq');
  // Straight through the frame, from outside to inside.
  assert.equal(portalCrossing({ x: -536, z: 400 }, { x: -537.5, z: 400 }, p), 'enter');
  // Parallel to the frame, outside it.
  assert.equal(portalCrossing({ x: -530, z: 400 }, { x: -530, z: 406 }, p), null);
  // Through the wall beside the frame (and through the OLD portal spot
  // at z 380 — it is inside teal-city-b111 now, no portal there).
  assert.equal(portalCrossing({ x: -536, z: 390 }, { x: -537.5, z: 390 }, p), null);
  assert.equal(portalCrossing({ x: -536, z: 380 }, { x: -537.5, z: 380 }, p), null);
  // Walking back out through the frame does not count as an entry.
  assert.equal(portalCrossing({ x: -537.5, z: 380 }, { x: -536, z: 380 }, p), null);
});

test('portalCrossing is correct for diagonal normals, not just axis-aligned ones', () => {
  // Apollo realm doorways sit on a ring, so their normals are diagonal
  // (Dec 10, 2026): the old `Math.abs(n.x) > 0` axis pick read the
  // wrong coordinate for those and let a step beside the frame enter.
  const diag = { x: 0, z: 0, normal: { x: Math.SQRT1_2, z: Math.SQRT1_2 } };
  // Straight through the frame along the normal.
  assert.equal(portalCrossing({ x: 2, z: 2 }, { x: -2, z: -2 }, diag), 'enter');
  // Crossing the same plane 3 m to the side of the frame: no entry.
  assert.equal(portalCrossing({ x: 4, z: 0 }, { x: 0, z: -4 }, diag), null);
  // An axis-aligned normal carrying a trig speck (Apollo portal 0:
  // n.x = -6e-17) must still measure along the right axis.
  const speck = { x: 0, z: -30, normal: { x: -6.123233995736766e-17, z: 1 } };
  assert.equal(portalCrossing({ x: 0, z: -29 }, { x: 0, z: -31 }, speck), 'enter');
  assert.equal(portalCrossing({ x: 3, z: -29 }, { x: 3, z: -31 }, speck), null);
});

test('exitPortalCrossing restores the exact street spot, facing out', () => {
  const exit = exitPortalFor('tyrell-hq');
  assert.equal(exitPortalCrossing({ x: -40, z: 0 }, { x: -42.6, z: 0 }, exit, 42.5), 'exit');
  assert.equal(exitPortalCrossing({ x: -40, z: 10 }, { x: -42.6, z: 10 }, exit, 42.5), null);
});

// --- wrap plan --------------------------------------------------------------------

test('every wrap-plan surface names a prompt id; every pending id is missing-listed', () => {
  const missing = new Set(missingGraphics().map((m) => m.promptId));
  const checkPlan = (plan) => {
    assert.ok(plan.promptId, `${plan.surface} has no prompt id`);
    if (!plan.catalogId) assert.ok(missing.has(plan.promptId), `${plan.surface} pending but not in the missing list`);
    else assert.ok(!missing.has(plan.promptId), `${plan.surface} has a catalog graphic but is still listed missing`);
  };
  for (const [buildingId, plans] of Object.entries(WRAP_PLAN)) {
    assert.ok(plans.length > 0, `${buildingId} has no wrap plans`);
    plans.forEach(checkPlan);
  }
  SHARED_KIT_PLAN.forEach(checkPlan);
  // The missing list was the exact Phase 1 debt: 18 bespoke. The 9 kit
  // surfaces were delivered + registered Dec 7 ~02:50 (40 kit files,
  // catalog 249) and the 18 bespoke were delivered + registered
  // Dec 7 ~21:13 (18 files, catalog 267) — nothing is missing now.
  assert.equal(missing.size, 0);
});

// --- stairs -------------------------------------------------------------------------

test('Tyrell stair flights chain hall to summit without a gap', () => {
  const layout = interiorLayout('tyrell-hq');
  assert.equal(layout.flights.length, 30);
  const flights = stairFlights('tyrell-hq');
  // Every flight's top lands where the next flight's bottom starts
  // (same plan point, same height) or on a landing at a stop level.
  const stops = [-4, 0, 27, 51, 73, 93, 111];
  for (const f of flights) {
    assert.ok(stops.includes(f.y0) || stops.includes(f.y1), `flight ${f.id} touches no stop`);
  }
});

test('Bradbury has seven flights: main, two side, two down, two lift-adjacent', () => {
  const layout = interiorLayout('teal-city-b100');
  assert.equal(layout.flights.length, 7);
  const down = layout.flights.filter((f) => f.y1 < 0);
  assert.equal(down.length, 2);
  assert.deepEqual(down.map((f) => [f.y0, f.y1]).sort(), [[-4, -8], [0, -4]]);
});

// --- walk simulation ------------------------------------------------------------------

function walk(q, tx, tz, layout, steps = 4000) {
  for (let i = 0; i < steps; i++) {
    const dx = tx - q.x;
    const dz = tz - q.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) break;
    const s = Math.min(0.12, d);
    q = stepInterior(q, (dx / d) * s, (dz / d) * s, layout);
  }
  return q;
}

test('Tyrell: walker climbs the switchbacks to the tier-2 floor', () => {
  const layout = interiorLayout('tyrell-hq');
  let p = { x: 40, z: 0, y: 0, vy: 0 };
  for (const [tx, tz] of [
    [8, 0], [8, -8], [-2.75, -8], [-2.75, -4.6], [-2.75, 4.4],
    [-2.75, -4.4], [-2.75, 4.4], [-2.75, -4.4], [-2.75, 4.4],
    [-2.75, -4.4], [-2.75, 4.4],
  ]) p = walk(p, tx, tz, layout);
  p = walk(p, -2.75, 8, layout);
  assert.ok(approx(p.y, 27, 0.05), `tier-2 floor y=${p.y}`);
  assert.ok(p.grounded);
});

test('Bradbury: main stair, bridge, side flights to L2 and L3', () => {
  const layout = interiorLayout('teal-city-b100');
  let q = { x: 0, z: -10, y: 0, vy: 0 };
  q = walk(q, 0, -2, layout);
  q = walk(q, 0, 6, layout);
  q = walk(q, 0, 8.5, layout);
  assert.ok(approx(q.y, 4, 0.05), `walkway L1 y=${q.y}`);
  q = walk(q, 5, 8.5, layout);
  q = walk(q, 8.2, 8.5, layout);
  q = walk(q, 8.2, 8, layout);
  assert.ok(approx(q.y, 4, 0.05), `side flight base y=${q.y}`);
  q = walk(q, 8.2, 0, layout);
  assert.ok(approx(q.y, 8, 0.05), `L2 y=${q.y}`);
  // Flight 2's base is at (8.2, 8, y=8); the stairwell hole (x 7.2..9.2,
  // z 0..8) sits between, so the walker goes around it on the west strip.
  q = walk(q, 7, 0, layout);
  q = walk(q, 7, 8, layout);
  q = walk(q, 8.2, 8, layout);
  assert.ok(approx(q.y, 8, 0.05), `flight 2 base y=${q.y}`);
  q = walk(q, 8.2, 0, layout);
  assert.ok(approx(q.y, 12, 0.05), `L3 y=${q.y}`);
});

test('Bradbury: Sebastian rooms reachable through the archway; down-stairs round trip', () => {
  const layout = interiorLayout('teal-city-b100');
  let q = { x: 0, z: -10, y: 0, vy: 0 };
  q = walk(q, 0, -2, layout);
  q = walk(q, 0, 6, layout);
  q = walk(q, 0, 8.5, layout);
  q = walk(q, 5, 8.5, layout);
  q = walk(q, 8.2, 8.5, layout);
  q = walk(q, 8.2, 8, layout);
  q = walk(q, 8.2, 0, layout);
  assert.ok(approx(q.y, 8, 0.05), `L2 y=${q.y}`);
  // To the +z walkway without re-entering the stairwell hole: around it
  // on the west strip, then west along the L2 walkway.
  q = walk(q, 7, 0, layout);
  q = walk(q, 7, 8, layout);
  q = walk(q, 5, 8.5, layout);
  q = walk(q, 0, 8.5, layout);
  q = walk(q, 0, 10.8, layout);
  assert.ok(approx(q.y, 8, 0.05), `Sebastian rooms y=${q.y}`);
  assert.ok(q.z > 10, `inside the rooms, z=${q.z}`);
  // Back down: to flight 1's top via the west strip, descend it to L1,
  // then bridge and main stair to the court floor.
  q = walk(q, 0, 8.5, layout);
  q = walk(q, 5, 8.5, layout);
  q = walk(q, 7, 8.5, layout);
  q = walk(q, 7, 0, layout);
  q = walk(q, 8.2, 0, layout);
  q = walk(q, 8.2, 8, layout);
  assert.ok(approx(q.y, 4, 0.05), `descended to L1 y=${q.y}`);
  q = walk(q, 5, 8.5, layout);
  q = walk(q, 0, 8.5, layout);
  q = walk(q, 0, 6, layout);
  q = walk(q, 0, -2, layout);
  assert.ok(approx(q.y, 0, 0.05), `back on the court floor y=${q.y}`);
  // Down to the sub-level and the basement, then back up to the court.
  q = walk(q, 5, 11, layout);
  q = walk(q, 8, 11, layout);
  q = walk(q, 8, 4.5, layout);
  q = walk(q, 5, 4.5, layout);
  assert.ok(approx(q.y, -4, 0.05), `sub-level y=${q.y}`);
  q = walk(q, 8, 4.5, layout);
  q = walk(q, 8, -2, layout);
  q = walk(q, 5, -2, layout);
  assert.ok(approx(q.y, -8, 0.05), `basement y=${q.y}`);
  q = walk(q, 8, -2, layout);
  q = walk(q, 8, 4, layout);
  q = walk(q, 5, 4, layout);
  q = walk(q, 8, 4, layout);
  q = walk(q, 8, 10, layout);
  q = walk(q, 5, 10, layout);
  assert.ok(approx(q.y, 0, 0.05), `back on the court floor y=${q.y}`);
});

test('Bradbury: the stairwell rail stops a walker crossing the court floor', () => {
  const layout = interiorLayout('teal-city-b100');
  let q = { x: 0, z: -10, y: 0, vy: 0 };
  q = walk(q, 5, 8, layout);
  q = walk(q, 9.5, 8, layout);
  assert.ok(approx(q.y, 0, 0.05), `still on the court floor, y=${q.y}`);
  assert.ok(q.x < 7, `stopped by the west rail, x=${q.x}`);
});

test('a walker over the void falls and lands grounded (no barriers, gravity works)', () => {
  const layout = interiorLayout('teal-city-b100');
  let f = { x: 0, z: 0, y: 8, vy: 0 };
  for (let i = 0; i < 200; i++) {
    f = stepInterior(f, 0, 0, layout);
    if (f.grounded) break;
  }
  assert.ok(f.grounded);
  // Lands on the main stair, which passes under (0,0) at y=1.
  assert.ok(approx(f.y, 1, 0.05), `landed y=${f.y}`);
});

// --- lifts ---------------------------------------------------------------------------

test('hall walls are solid except at the exit portal gap', () => {
  const layout = interiorLayout('tyrell-hq');
  // Beside the gap (z=35, south of the west corridor): the west liner
  // stops the walker.
  let q = { x: 0, z: 35, y: 0, vy: 0 };
  q = walk(q, -44, 35, layout);
  assert.ok(q.x > -42.3, `blocked by the west liner, x=${q.x}`);
  assert.ok(q.x < -41, `reached the liner, x=${q.x}`);
  // Through the gap (z=0): hall -> corridor (archway at z -15..-12) ->
  // south inside the corridor -> west through the exit gap. The walker
  // passes the liner plane and is held only by the shell clamp — the
  // scene's exit crossing fires from the raw step before that clamp.
  q = { x: -20, z: -13.5, y: 0, vy: 0 };
  // Thread south of the column at (-24, -14) — it sits in the archway's
  // path — then west through the gap at z=-12.4.
  q = walk(q, -20, -12.4, layout);
  q = walk(q, -39.5, -12.4, layout);
  assert.ok(q.x < -38.5, `through the corridor archway, x=${q.x}`);
  q = walk(q, -40.5, 0, layout);
  q = walk(q, -44, 0, layout);
  assert.ok(q.x < -42.3, `through the exit gap, x=${q.x}`);
  assert.ok(q.x >= -42.5, `held by the shell clamp, x=${q.x}`);
});

test('lift car floor is walkable ground when the car is at a stop', () => {
  const layout = interiorLayout('tyrell-hq');
  // The scene hands groundYAt the car's platform box (2.4 x 0.2 x 2.4,
  // top at the car's y + 0.2); here the car sits at y=0, platform top 0.2.
  const carBox = { minX: 1.3, maxX: 3.7, minZ: -1.2, maxZ: 1.2, y: 0.2 };
  const y = groundYAt(2.5, 0, 0, layout, { liftCars: [carBox] });
  assert.ok(y !== null && approx(y, 0.2, 0.05), `car floor y=${y}`);
  // No car: the shaft is a genuine hole at ground level — no floor.
  // (That is why the lift doors are solid whenever the car is elsewhere.)
  const none = groundYAt(2.5, 0, 0, layout, {});
  assert.equal(none, null);
});

test('interior light budget never exceeds six active point lights', () => {
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const layout = interiorLayout(id);
    for (const [x, z] of [[0, 0], [40, 0], [0, -40], [-40, 30], [8, 8], [-8, -8]]) {
      const lights = activeInteriorLights(layout, { x, z, y: 0 });
      assert.ok(lights.length <= INTERIOR_MAX_POINT_LIGHTS, `${id} at (${x},${z}): ${lights.length} lights`);
    }
  }
});

test('lights: a light under a solid floor never lights the walker above it (Dec 7 ~04:10)', () => {
  // The vault light sat d1.5 under the hall centre and outranked the hall
  // gold (d23+) — the hall read black in the probe screenshots. A light
  // below the walker's feet is excluded (the floor is solid); a shaft
  // light (the open Tyrell core) serves the whole shaft, above and below.
  const tyrell = interiorLayout('tyrell-hq');
  const hall = activeInteriorLights(tyrell, { x: 0, y: 0, z: 0 }).map((l) => l.id);
  assert.ok(!hall.includes('vault-light'), 'vault light does not light the hall above it');
  assert.ok(hall.includes('hall-gold-1') && hall.includes('hall-gold-2'), 'hall gold lights the hall centre');
  const vault = activeInteriorLights(tyrell, { x: 0, y: -4, z: 0 }).map((l) => l.id);
  assert.ok(vault.includes('vault-light'), 'vault light lights the vault');
  assert.ok(!vault.includes('hall-gold-1'), 'hall gold does not reach down into the vault');
  const bradbury = interiorLayout('teal-city-b100');
  const court = activeInteriorLights(bradbury, { x: 0, y: 0, z: 0 }).map((l) => l.id);
  assert.ok(!court.includes('sub-level-light') && !court.includes('basement-light'),
    'sub-level/basement lights do not steal the court slots');
  const sub = activeInteriorLights(bradbury, { x: 0, y: -4, z: 0 }).map((l) => l.id);
  assert.equal(sub[0], 'sub-level-light', 'sub-level light is nearest in the sub-level');
  const base = activeInteriorLights(bradbury, { x: 0, y: -8, z: 0 }).map((l) => l.id);
  assert.equal(base[0], 'basement-light', 'basement light is nearest in the basement');
});

test('lights: the hall gold burns at 200 and the core climb is lit at every stop (Dec 7 ~04:10)', () => {
  const tyrell = interiorLayout('tyrell-hq');
  for (const l of tyrell.lights) {
    if (l.zone === 'hall') assert.equal(l.intensity, 200, `${l.id} burns at 200 so the gold reads on black marble`);
    else assert.equal(l.intensity, undefined, `${l.id} uses the scene default 60`);
  }
  // The climb: a light in reach at every stop (core shaft lights cover
  // the middle tiers the hall gold cannot reach), budget still held.
  for (const y of [-4, 0, 27, 51, 73, 93, 111]) {
    const lights = activeInteriorLights(tyrell, { x: 0, y, z: 0 });
    assert.ok(lights.length >= 1, `no light in reach at the y=${y} stop`);
    assert.ok(lights.length <= INTERIOR_MAX_POINT_LIGHTS, `budget held at y=${y}`);
  }
  assert.ok(activeInteriorLights(tyrell, { x: 0, y: 51, z: 0 }).some((l) => l.id === 'core-light-1'));
  assert.ok(activeInteriorLights(tyrell, { x: 0, y: 51, z: 0 }).some((l) => l.id === 'core-light-2'));
});

// --- entry / loading / persistence (brief, Dec 7 ~01:33) --------------------
import { cityAt, cityEntryPoint } from '../lib/blade-runner/city-entry.js';
import { SPAWN } from '../lib/blade-runner/world.js';
import { createTextureCache, createTextureQueue } from '../lib/blade-runner/interior-textures.js';
import {
  loadLocalPlayerState,
  loadLocalVehicleStates,
  newestPlayerState,
  newestVehicleStates,
  saveLocalPlayerState,
  saveLocalVehicleStates,
  validPlayerState,
  validVehicleState,
} from '../lib/blade-runner/player-state.js';
import { readFileSync } from 'node:fs';

test('city entry points: Teal reproduces SPAWN, Gold/Orange follow the same rule', () => {
  const teal = cityEntryPoint('teal-city');
  assert.deepEqual(teal, { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw });
  const gold = cityEntryPoint('gold-city');
  assert.deepEqual(gold, { x: 650 + 305, z: 420, yaw: Math.PI / 2 });
  const orange = cityEntryPoint('orange-city');
  assert.deepEqual(orange, { x: 0 + 305, z: -680, yaw: Math.PI / 2 });
  assert.equal(cityEntryPoint('no-such-city'), null);
});

test('cityAt names the city the walker is standing in', () => {
  assert.equal(cityAt(-345, 420), 'teal-city');
  assert.equal(cityAt(955, 420), 'gold-city');
  assert.equal(cityAt(305, -680), 'orange-city');
});

test('texture queue loads one at a time, in order, and a failure does not break the chain', async () => {
  const q = createTextureQueue();
  const started = [];
  const load = (key, fail = false) => () => new Promise((resolve, reject) => {
    started.push(key);
    setTimeout(() => (fail ? reject(new Error(key)) : resolve(key)), 5);
  });
  const p1 = q.enqueue('a', load('a'));
  const p2 = q.enqueue('b', load('b', true));
  const p3 = q.enqueue('c', load('c'));
  assert.equal(await p1, 'a');
  await assert.rejects(p2);
  assert.equal(await p3, 'c');
  assert.deepEqual(started, ['a', 'b', 'c']);
  assert.deepEqual(q.startedOrder(), ['a', 'b', 'c']);
});

test('texture cache returns the same instance for a catalog id', () => {
  const cache = createTextureCache();
  assert.equal(cache.get('kit-x'), null);
  assert.equal(cache.size(), 0);
  const tex = { id: 'tex-1' };
  cache.set('kit-x', tex);
  assert.equal(cache.get('kit-x'), tex);
  assert.equal(cache.has('kit-x'), true);
  assert.equal(cache.size(), 1);
});

test('player-state validators accept the saved shape and reject the rest', () => {
  const good = { city: 'teal-city', x: -345, z: 420, yaw: 1.57, updatedAt: 1000 };
  assert.equal(validPlayerState(good), true);
  assert.equal(validPlayerState({ ...good, city: 'paris' }), false);
  assert.equal(validPlayerState({ ...good, x: NaN }), false);
  assert.equal(validPlayerState({ ...good, updatedAt: 'soon' }), false);
  assert.equal(validPlayerState(null), false);
  const vehicle = { vehicleId: 'spinner', city: 'teal-city', x: -339, z: 420, yaw: 0, updatedAt: 1000 };
  assert.equal(validVehicleState(vehicle), true);
  assert.equal(validVehicleState({ ...vehicle, vehicleId: 'orb' }), false);
  assert.equal(validVehicleState({ ...vehicle, city: 'gold-city' }), true);
});

test('newest wins: player state and per-vehicle states merge by updatedAt', () => {
  const a = { city: 'teal-city', x: 0, z: 0, yaw: 0, updatedAt: 100 };
  const b = { city: 'gold-city', x: 1, z: 1, yaw: 0, updatedAt: 200 };
  assert.equal(newestPlayerState(a, b), b);
  assert.equal(newestPlayerState(b, a), b);
  assert.equal(newestPlayerState(null, b), b);
  assert.equal(newestPlayerState(a, null), a);
  const va = [{ vehicleId: 'spinner', city: 'teal-city', x: 0, z: 0, yaw: 0, updatedAt: 100 }];
  const vb = [{ vehicleId: 'spinner', city: 'gold-city', x: 5, z: 5, yaw: 0, updatedAt: 300 }];
  const merged = newestVehicleStates(va, vb);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].city, 'gold-city');
});

test('local player + vehicle state round-trips through a storage object', () => {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, v); },
  };
  assert.equal(loadLocalPlayerState(storage), null);
  assert.deepEqual(loadLocalVehicleStates(storage), []);
  const player = { city: 'orange-city', x: 305, z: -680, yaw: 1.57, updatedAt: 500 };
  assert.equal(saveLocalPlayerState(storage, player), true);
  assert.deepEqual(loadLocalPlayerState(storage), player);
  assert.equal(saveLocalPlayerState(storage, { ...player, city: 'nowhere' }), false);
  const vehicles = [{ vehicleId: 'spinner', city: 'orange-city', x: 311, z: -680, yaw: 0, updatedAt: 500 }];
  assert.equal(saveLocalVehicleStates(storage, vehicles), true);
  assert.deepEqual(loadLocalVehicleStates(storage), vehicles);
});

test('blade-runner state route exports only handlers + route config', () => {
  const src = readFileSync('app/api/blade-runner/state/route.js', 'utf8');
  const exports = [...src.matchAll(/^export const (\w+)/gm)].map((m) => m[1]);
  assert.deepEqual(exports.sort(), ['GET', 'POST', 'dynamic']);
});

// --- PLAN §18: one wall wrap per building, two panels + bare strip, glass windows ---

import { INTERIOR_TILE_M } from '../lib/blade-runner/interiors.js';
import { collideBuildings, makeWorld } from '../lib/blade-runner/world.js';
import { TEXTURE_DATABASE, textureById } from '../lib/textures/catalog.js';
import { existsSync } from 'node:fs';
import { makeProjections } from '../lib/blade-runner/textures.js';

test('kit registration (item 6): 40 kit graphics in the catalog under exact zip filenames, kit only', () => {
  // The 8 zips verified 8/8, 40/40, 0 problems; registered Dec 7 ~02:50.
  const kit = TEXTURE_DATABASE.filter((t) => t.id.startsWith('kit-'));
  assert.equal(kit.length, 40, 'catalog holds all 40 kit graphics');
  // Exact zip filenames — including the two spelled "tiles".
  assert.ok(textureById('kit-tiles-wall-cracked-ceramic'), 'tiles spelling: cracked-ceramic');
  assert.ok(textureById('kit-tiles-wall-ennis-block'), 'tiles spelling: ennis-block');
  assert.equal(textureById('kit-tiles-wall-cracked-ceramic').file, '/textures/blade-runner/kit/kit-tiles-wall-cracked-ceramic.jpg');
  // Every kit entry resolves to a file that exists in the tree.
  for (const t of kit) {
    assert.ok(t.file.startsWith('/textures/blade-runner/kit/'), `${t.id} lives in the kit folder`);
    assert.ok(existsSync(`public${t.file}`), `${t.id}: ${t.file} exists in the tree`);
  }
  // The 9 Phase-1 kit surfaces + the Phase 2 stair-iron row + the
  // Ennis textile-block row (Phase 4 named, Dec 12) are delivered in
  // the plan and light up their meshes; the 18 bespoke
  // surfaces are delivered too (see the Phase 1 bespoke test below).
  const delivered = SHARED_KIT_PLAN.filter((r) => r.status === 'delivered');
  assert.equal(delivered.length, 11);
  for (const r of delivered) {
    assert.ok(r.catalogId, `${r.surface} has a catalog id`);
    assert.ok(textureById(r.catalogId), `${r.surface} catalog id resolves`);
  }
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const lit = interiorLayout(id).meshes.filter((m) => m.catalogId);
    assert.ok(lit.length > 0, `${id} has no meshes wearing a kit graphic`);
    assert.ok(lit.every((m) => textureById(m.catalogId)), `${id} mesh catalog id resolves`);
  }
});

test('Phase 1 bespoke registration: 18 Tyrell + Bradbury graphics in the catalog under exact zip filenames', () => {
  // The 7 zips verified 7/7, 18/18, 0 problems; registered Dec 7 ~21:13.
  // The 2 Phase 1 extras (tyrell-window-gold-light, bradbury-ceiling-
  // skylight) arrived with the 55 and are registered too, so each side
  // is now 10 — but they are NOT in WRAP_PLAN: the hall window and
  // the court skylight are real glass (kind 'glass', promptId null),
  // and the two graphics are superseded by the glass rule (interiors.js
  // §18 comment). Wiring them in would need the ceiling/window meshes
  // split out — Phase 1 polish, not registration.
  const tyrell = TEXTURE_DATABASE.filter((t) => t.id.startsWith('tyrell-'));
  const bradbury = TEXTURE_DATABASE.filter((t) => t.id.startsWith('bradbury-'));
  assert.equal(tyrell.length, 10, 'catalog holds all 10 Tyrell graphics (9 + window extra)');
  assert.equal(bradbury.length, 10, 'catalog holds all 10 Bradbury graphics (9 + skylight extra)');
  // Exact zip filenames, in the building folders.
  for (const t of [...tyrell, ...bradbury]) {
    const folder = t.id.startsWith('tyrell-') ? 'tyrell-hq' : 'teal-city-b100';
    assert.equal(t.file, `/textures/blade-runner/${folder}/${t.id}.jpg`, `${t.id} file path`);
    assert.ok(existsSync(`public${t.file}`), `${t.id}: ${t.file} exists in the tree`);
    assert.equal(t.status, 'current', `${t.id} is current`);
    assert.equal(t.width, 1170, `${t.id} width`);
    assert.equal(t.height, 1170, `${t.id} height`);
  }
  // Every WRAP_PLAN row is delivered and its catalog id resolves.
  for (const [buildingId, plans] of Object.entries(WRAP_PLAN)) {
    for (const r of plans) {
      assert.equal(r.status, 'delivered', `${buildingId} ${r.surface} delivered`);
      assert.ok(r.catalogId, `${buildingId} ${r.surface} has a catalog id`);
      assert.ok(textureById(r.catalogId), `${buildingId} ${r.surface} catalog id resolves`);
    }
  }
  // The meshes light up: every mesh with a prompt id wears a catalog
  // graphic that resolves — nothing is left pending.
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const lit = interiorLayout(id).meshes.filter((m) => m.catalogId);
    assert.ok(lit.length > 0, `${id} has no meshes wearing a graphic`);
    assert.ok(lit.every((m) => textureById(m.catalogId)), `${id} mesh catalog id resolves`);
    const pending = interiorLayout(id).meshes.filter((m) => m.promptId && !m.catalogId);
    assert.equal(pending.length, 0, `${id} has meshes with a prompt id but no catalog graphic`);
  }
  // The missing list is empty now.
  assert.equal(missingGraphics().length, 0, 'nothing is missing');
});

test('55 remaining registration: Wallace + K\'s + LAPD + Vegas + ruins in the catalog under exact zip filenames', () => {
  // The 24 zips verified 24/24, 55/55, 0 problems; registered Dec 7 ~22:10.
  // These graphics have no WRAP_PLAN rows yet — their interiors do not
  // exist (Phase 2/3/4 not built). They are registered so Phase 2/3/4
  // construction can build on them. The 2 Phase 1 extras are covered
  // by the Phase 1 test above (tyrell/bradbury now 10 each).
  // The 5 Phase 4 Wallace creche graphics also start with 'wallace-'
  // but belong to Phase 4 (see the Phase 4 test below) — excluded here.
  // The 2 Phase 2 creche graphics (wallace-creche-wall + -floor) stay
  // counted: they arrived with the 55, so the count is still 10.
  const phase4Creche = new Set(['wallace-creche-ceiling', 'wallace-creche-birthing-table', 'wallace-creche-lamp', 'wallace-creche-glass', 'wallace-creche-instruments']);
  const wallace = TEXTURE_DATABASE.filter((t) => t.id.startsWith('wallace-') && !phase4Creche.has(t.id));
  const k = TEXTURE_DATABASE.filter((t) => t.id.startsWith('k-') && !t.id.startsWith('kit-'));
  const lapd = TEXTURE_DATABASE.filter((t) => t.id.startsWith('lapd2099-'));
  const vegas = TEXTURE_DATABASE.filter((t) => t.id.startsWith('vegas-'));
  const ruins = TEXTURE_DATABASE.filter((t) => t.id.startsWith('ruin-'));
  assert.equal(wallace.length, 10, 'catalog holds all 10 Wallace graphics');
  assert.equal(k.length, 8, "catalog holds all 8 K's apartment graphics");
  assert.equal(lapd.length, 10, 'catalog holds all 10 LAPD HQ 2099 graphics');
  assert.equal(vegas.length, 10, 'catalog holds all 10 Las Vegas casino graphics');
  assert.equal(ruins.length, 15, 'catalog holds all 15 ruin graphics (shared pool)');
  // Exact zip filenames, in the building folders (18-round precedent —
  // the zip folder is the path segment; TBD rows stay TBD per the
  // graphics Muse's Dec 7 judgment call, designated IDs in the notes).
  const folderFor = (t) => {
    if (t.id.startsWith('wallace-')) return 'wallace-hq';
    if (t.id.startsWith('k-')) return 'TBD-k-apartment';
    if (t.id.startsWith('lapd2099-')) return 'TBD-lapd-2099';
    if (t.id.startsWith('vegas-')) return 'TBD-vegas-casino';
    if (t.id.startsWith('ruin-')) return 'ruins';
    return null;
  };
  for (const t of [...wallace, ...k, ...lapd, ...vegas, ...ruins]) {
    assert.equal(t.file, `/textures/blade-runner/${folderFor(t)}/${t.id}.jpg`, `${t.id} file path`);
    assert.ok(existsSync(`public${t.file}`), `${t.id}: ${t.file} exists in the tree`);
    assert.equal(t.status, 'current', `${t.id} is current`);
    assert.equal(t.width, 1170, `${t.id} width`);
    assert.equal(t.height, 1170, `${t.id} height`);
  }
  // The designated IDs ride in the catalog use field for Phase 0:
  // K's = gold-city-b99, LAPD = gold-city-b49, Vegas = orange-city-b63.
  assert.ok(textureById('k-flat-wall-prefab').use.includes('gold-city-b99'), "K's use names gold-city-b99");
  assert.ok(textureById('lapd2099-cabinet-wall').use.includes('gold-city-b49'), 'LAPD use names gold-city-b49');
  assert.ok(textureById('vegas-lobby-wall').use.includes('orange-city-b63'), 'Vegas use names orange-city-b63');
  // LAPD + Vegas are in WRAP_PLAN now (Phase 3); the ruins joined
  // in Phase 4 (one entry per ruin, all delivered). The missing list
  // stays empty — nothing is pending.
  assert.equal(missingGraphics().length, 0, 'nothing is missing');
  // Phases each graphic unlocks: Wallace + K's = Phase 2, LAPD +
  // Vegas = Phase 3, ruins = Phase 4.
  const phaseOf = (t) => {
    if (t.id.startsWith('wallace-') || t.id.startsWith('k-')) return 2;
    if (t.id.startsWith('lapd2099-') || t.id.startsWith('vegas-')) return 3;
    return 4;
  };
  for (const t of [...wallace, ...k, ...lapd, ...vegas, ...ruins]) {
    assert.ok(t.use.includes(`Phase ${phaseOf(t)}`), `${t.id} use names Phase ${phaseOf(t)}`);
  }
});

test('Phase 4 registration: 89 named-buildings graphics in the catalog under exact zip filenames', () => {
  // The 11 zips verified 11/11, 89/89, 0 problems; registered Dec 9.
  // Their interiors do not exist yet (Phase 4 not built). They are
  // registered so Phase 4 construction can build on them. The Wallace
  // creche is a room inside Wallace HQ, not its own building.
  const byPrefix = (p) => TEXTURE_DATABASE.filter((t) => t.id.startsWith(p));
  const ennis = byPrefix('ennis-');
  const lapd1982 = byPrefix('lapd1982-');
  const lapd2049 = byPrefix('lapd2049-');
  const orphanage = byPrefix('orphanage-');
  const sapper = byPrefix('sapper-');
  const stelline = byPrefix('stelline-');
  // 7 wallace-creche- graphics in total: the 2 Phase 2 wall + floor
  // (registered Dec 7) and the 5 Phase 4 ones below.
  const crecheAll = byPrefix('wallace-creche-');
  const creche = crecheAll.filter((t) => !['wallace-creche-wall', 'wallace-creche-floor'].includes(t.id));
  const bebeto = byPrefix('bebeto-');
  const olwen = byPrefix('olwen-');
  const snakepit = byPrefix('snakepit-');
  const yukon = byPrefix('yukon-');
  assert.equal(ennis.length, 8, 'catalog holds all 8 Ennis apartment graphics');
  assert.equal(lapd1982.length, 9, 'catalog holds all 9 LAPD HQ 1982 graphics');
  assert.equal(lapd2049.length, 9, 'catalog holds all 9 LAPD HQ 2049 graphics');
  assert.equal(orphanage.length, 10, 'catalog holds all 10 Orphanage graphics');
  assert.equal(sapper.length, 8, "catalog holds all 8 Sapper's farm graphics");
  assert.equal(stelline.length, 8, "catalog holds all 8 Stelline lab graphics");
  assert.equal(crecheAll.length, 7, 'catalog holds all 7 Wallace creche graphics (2 Phase 2 + 5 Phase 4)');
  assert.equal(creche.length, 5, 'catalog holds all 5 Phase 4 Wallace creche graphics');
  assert.equal(WRAP_PLAN['wallace-hq-creche'].length, 7, 'creche wrap plan covers all 7 surfaces (2 Phase 2 wall + floor, 5 Phase 4)');
  assert.equal(bebeto.length, 8, "catalog holds all 8 Bebeto's apartment graphics");
  assert.equal(olwen.length, 7, "catalog holds all 7 Olwen's home graphics");
  assert.equal(snakepit.length, 9, 'catalog holds all 9 Snake Pit graphics');
  assert.equal(yukon.length, 8, 'catalog holds all 8 Yukon Hotel graphics');
  // Exact zip filenames, in the designated building folders (the
  // designations are settled — no TBD folders for Phase 4).
  const folderFor = (t) => {
    if (t.id.startsWith('ennis-')) return 'teal-city-b47';
    if (t.id.startsWith('lapd1982-')) return 'teal-city-b89';
    if (t.id.startsWith('lapd2049-')) return 'gold-city-b87';
    if (t.id.startsWith('orphanage-')) return 'gold-city-b118';
    if (t.id.startsWith('sapper-')) return 'gold-city-b7';
    if (t.id.startsWith('stelline-')) return 'gold-city-b10';
    if (t.id.startsWith('wallace-creche-')) return 'wallace-hq';
    if (t.id.startsWith('bebeto-')) return 'gold-city-b63';
    if (t.id.startsWith('olwen-')) return 'gold-city-b36';
    if (t.id.startsWith('snakepit-')) return 'teal-city-b85';
    if (t.id.startsWith('yukon-')) return 'teal-city-b87';
    return null;
  };
  const all = [...ennis, ...lapd1982, ...lapd2049, ...orphanage, ...sapper, ...stelline, ...creche, ...bebeto, ...olwen, ...snakepit, ...yukon];
  assert.equal(all.length, 89, 'catalog holds all 89 Phase 4 graphics');
  for (const t of all) {
    assert.equal(t.file, `/textures/blade-runner/${folderFor(t)}/${t.id}.jpg`, `${t.id} file path`);
    assert.ok(existsSync(`public${t.file}`), `${t.id}: ${t.file} exists in the tree`);
    assert.equal(t.status, 'current', `${t.id} is current`);
    assert.equal(t.width, 1170, `${t.id} width`);
    assert.equal(t.height, 1170, `${t.id} height`);
    assert.ok(t.use.includes('Phase 4'), `${t.id} use names Phase 4`);
  }
  // The designated IDs ride in the catalog use field for Phase 0.
  assert.ok(textureById('ennis-ceiling-block').use.includes('teal-city-b47'), 'Ennis use names teal-city-b47');
  assert.ok(textureById('lapd1982-hall-wall-marble').use.includes('teal-city-b89'), 'LAPD 1982 use names teal-city-b89');
  assert.ok(textureById('lapd2049-joshi-office-wall').use.includes('gold-city-b87'), 'LAPD 2049 use names gold-city-b87');
  assert.ok(textureById('orphanage-workhall-wall').use.includes('gold-city-b118'), 'Orphanage use names gold-city-b118');
  assert.ok(textureById('sapper-farmhouse-wall').use.includes('gold-city-b7'), "Sapper's use names gold-city-b7");
  assert.ok(textureById('stelline-lab-wall').use.includes('gold-city-b10'), 'Stelline use names gold-city-b10');
  assert.ok(textureById('wallace-creche-ceiling').use.includes('wallace-hq-creche'), 'Creche use names wallace-hq-creche');
  assert.ok(textureById('bebeto-wall-caribbean').use.includes('gold-city-b63'), "Bebeto's use names gold-city-b63");
  assert.ok(textureById('olwen-wall').use.includes('gold-city-b36'), "Olwen's use names gold-city-b36");
  assert.ok(textureById('snakepit-club-wall').use.includes('teal-city-b85'), 'Snake Pit use names teal-city-b85');
  assert.ok(textureById('yukon-room-wall').use.includes('teal-city-b87'), 'Yukon use names teal-city-b87');
  // Every WRAP_PLAN row for the 11 buildings is delivered and its
  // catalog id resolves; the missing list stays empty.
  for (const key of ['teal-city-b47', 'teal-city-b89', 'gold-city-b87', 'gold-city-b118', 'gold-city-b7', 'gold-city-b10', 'wallace-hq-creche', 'gold-city-b63', 'gold-city-b36', 'teal-city-b85', 'teal-city-b87']) {
    const rows = WRAP_PLAN[key];
    assert.ok(rows && rows.length > 0, `${key} has no wrap-plan rows`);
    for (const r of rows) {
      assert.ok(r.catalogId, `${key} ${r.surface} has a catalog id`);
      assert.ok(textureById(r.catalogId), `${key} ${r.surface} catalog id resolves`);
      assert.equal(r.status, 'delivered', `${key} ${r.surface} is delivered`);
    }
  }
  assert.equal(missingGraphics().length, 0, 'nothing is missing');
  // Q7: Olwen's shared bed was deliberately NOT prompted — no such graphic.
  assert.equal(textureById('olwen-shared-bed'), null, "olwen-shared-bed was not prompted (Q7, Merlin's call alone)");
});

test('§18 (CORRECTED): named-building wall prompts stand as written — nothing collapses to one wrap', () => {
  // Tyrell keeps its FOUR wall prompts; the Bradbury its three (court
  // wall, Sebastian's wall, the resident room's oak). The one-wrap
  // rule is exteriors, not interiors.
  const expected = {
    'tyrell-hq': ['tyrell-bedchamber-wall.jpg', 'tyrell-chamber-wall.jpg', 'tyrell-corridor-wall.jpg', 'tyrell-hall-wall-black-marble.jpg'],
    'teal-city-b100': ['bradbury-court-wall-glazed-brick.jpg', 'bradbury-oak.jpg', 'bradbury-sebastian-wall.jpg'],
  };
  for (const [id, prompts] of Object.entries(expected)) {
    const L = interiorLayout(id);
    const walls = L.meshes.filter((m) => m.kind === 'wall' && m.surface !== 'basement-wall');
    const got = [...new Set(walls.map((m) => m.promptId))].filter(Boolean).sort();
    assert.deepEqual(got, prompts, `${id} wall prompts collapsed or changed`);
  }
});

test('§18: basement walls wear the kit wall only', () => {
  for (const id of ['tyrell-hq', 'teal-city-b100']) {
    const L = interiorLayout(id);
    const base = L.meshes.filter((m) => m.kind === 'wall' && m.surface === 'basement-wall');
    assert.ok(base.length > 0, `${id} has no basement walls`);
    assert.deepEqual([...new Set(base.map((m) => m.promptId))], ['kit-basement-wall-damp-concrete.jpg']);
  }
});

test('§18 (CORRECTED): interiors are served as mirrored pattern tiles, one per part, each repeating', () => {
  // The tile repeats every INTERIOR_TILE_M (4 m) — a coordinator
  // choice, the plan names no tile size.
  assert.equal(INTERIOR_TILE_M, 4);
  // Scene-side serving (source check — world3d.js is JSX, not
  // node-importable): the shared interior texture wears mirrored
  // repeat wrapping, and each textured mesh's box UVs scale with its
  // size so the tile repeats instead of stretching to fit.
  const scene = readFileSync('app/blade-runner/world3d.js', 'utf8');
  assert.ok(scene.includes('function scaleTileUVs'), 'no tile-UV scaler in the scene');
  assert.ok(scene.includes('INTERIOR_TILE_M'), 'tile size not wired into the scene');
  const texFn = scene.slice(scene.indexOf('function interiorTextureFor'), scene.indexOf('function interiorTextureFor') + 600);
  assert.ok(texFn.includes('MirroredRepeatWrapping'), 'interior texture is not mirrored-repeat');
  // And the wrap plan still carries one row per part — no collapsing.
  for (const [id, plans] of Object.entries(WRAP_PLAN)) {
    const surfaces = plans.map((pl) => pl.surface);
    assert.equal(new Set(surfaces).size, surfaces.length, `${id} has a duplicated wrap-plan surface`);
  }
});

test('§18: windows are real glass with no wrap; the Tyrell south liner has an opening at (0, 12, 42.4)', () => {
  const L = interiorLayout('tyrell-hq');
  const glass = L.meshes.filter((m) => m.kind === 'glass');
  assert.ok(glass.length >= 1, 'no glass meshes in the Tyrell layout');
  const win = glass.find((m) => m.id === 'hall-window');
  assert.ok(win, 'hall-window is not glass');
  assert.equal(win.promptId, null);
  assert.equal(win.catalogId, null);
  assert.equal(win.surface, 'glass');
  // The point (0, 12, 42.4) — the middle of the south liner plane —
  // is inside no wall mesh: the wrap goes around the opening, never
  // over it. (The liner sits at z 42.3..42.5; the glass pane is set
  // 0.2 m inside it, at z 42.15..42.25.)
  const inside = L.meshes.filter((m) => m.kind === 'wall'
    && 0 >= m.box.minX && 0 <= m.box.maxX
    && 12 >= m.box.minY && 12 <= m.box.maxY
    && 42.4 >= m.box.minZ && 42.4 <= m.box.maxZ);
  assert.deepEqual(inside, []);
  // The glass pane's box covers the opening (x -30..30, y 3..21) at
  // its own plane, z 42.2.
  assert.ok(0 >= win.box.minX && 0 <= win.box.maxX && 12 >= win.box.minY && 12 <= win.box.maxY && 42.2 >= win.box.minZ && 42.2 <= win.box.maxZ);
  assert.ok(Math.abs(win.box.minX - (-30)) < 1e-9 && Math.abs(win.box.maxX - 30) < 1e-9);
  assert.ok(Math.abs(win.box.minY - 3) < 1e-9 && Math.abs(win.box.maxY - 21) < 1e-9);
  // The Bradbury skylight is glass too, with no wrap.
  const B = interiorLayout('teal-city-b100');
  const sky = B.meshes.find((m) => m.id === 'court-skylight');
  assert.ok(sky, 'court-skylight missing');
  assert.equal(sky.kind, 'glass');
  assert.equal(sky.promptId, null);
  assert.equal(sky.surface, 'glass');
});

test('§18: projection specs are unique per (target, face), unique ids, projector is never the target', () => {
  const cities = makeWorld().cities;
  const specs = makeProjections(cities);
  assert.equal(specs.length, 50);
  assert.equal(new Set(specs.map((s) => s.id)).size, specs.length, 'duplicate projection ids');
  const walls = new Set(specs.map((s) => `${s.targetId}:${s.face}`));
  assert.equal(walls.size, specs.length, 'two projections share one wall (target + face)');
  for (const s of specs) {
    const target = cities.flatMap((c) => c.buildings).find((b) => b.id === s.targetId);
    assert.ok(target, `projection target ${s.targetId} is not a building`);
    // The projector post stands on another building across the street,
    // never on the target itself.
    assert.ok(Math.hypot(s.projector.x - target.x, s.projector.z - target.z) > 1,
      `${s.id}: projector stands on its own target`);
  }
});

// --- Phase 2: Wallace HQ + K's apartment ---------------------------------------
// Seal gate (PLAN §2) replaces the fit gate for Phase 2: the pocket is
// 29 up + 29 down (y -116..116) regardless of shell height, so K's
// 232 m pocket inside a 38 m block fails fitCheck by design and must
// pass sealCheck instead. Wallace's pocket fits its 140 m tower, so
// both gates pass there.

test('Phase 2 shells: Wallace slab 58x140x58, K\'s seeded 24.19x16.28x38', () => {
  const w = measureInteriorShell('wallace-hq');
  assert.equal(w.kind, 'slab');
  assert.ok(approx(w.w, 58));
  assert.ok(approx(w.d, 58));
  assert.ok(approx(w.h, 140));
  assert.ok(approx(w.x, 650));
  assert.ok(approx(w.z, 420));
  assert.ok(approx(w.iw, 57));
  assert.ok(approx(w.id, 57));
  assert.ok(approx(w.pocket.yMin, POCKET_Y_MIN));
  assert.ok(approx(w.pocket.yMax, POCKET_Y_MAX));
  const k = measureInteriorShell('gold-city-b99');
  assert.equal(k.kind, 'box');
  assert.equal(k.city, 'gold-city');
  assert.ok(approx(k.w, 24.19, 0.05));
  assert.ok(approx(k.d, 16.28, 0.05));
  assert.ok(approx(k.h, 38));
  assert.ok(approx(k.x, 722.37, 0.05));
  assert.ok(approx(k.z, 423.47, 0.05));
  assert.equal(k.face, 1); // signFace +z, the street side
  assert.equal(k.seedIndex, 99);
  assert.ok(approx(k.iw, 23.19, 0.05));
  assert.ok(approx(k.id, 15.28, 0.05));
  assert.ok(approx(k.pocket.yMin, POCKET_Y_MIN));
  assert.ok(approx(k.pocket.yMax, POCKET_Y_MAX));
});

test('Phase 2 seal gate is green for both buildings', () => {
  for (const id of ['wallace-hq', 'gold-city-b99']) {
    const seal = sealCheck(id);
    assert.equal(seal.ok, true, `${id}: ${JSON.stringify(seal.violations.slice(0, 3))}`);
    assert.equal(seal.total, 0);
  }
  // K's fails fitCheck BY DESIGN (232 m pocket in a 38 m shell) —
  // the seal gate replaces it, per PLAN §2.
  assert.equal(fitCheck('gold-city-b99').ok, false);
  // Wallace's pocket fits its tower, so both gates pass there.
  assert.equal(fitCheck('wallace-hq').ok, true);
});

test('Phase 2 portals sit on the sign faces, entry yaws face in', () => {
  const w = portalFor('wallace-hq');
  assert.ok(approx(w.x, 679.28, 0.05));
  assert.ok(approx(w.z, 420, 0.05));
  assert.equal(w.face, 3);
  assert.ok(approx(w.entryYaw, Math.PI / 2, 0.01));
  const k = portalFor('gold-city-b99');
  assert.ok(approx(k.x, 722.03, 0.05));
  assert.ok(approx(k.z, 431.88, 0.05));
  assert.equal(k.face, 1);
  assert.ok(approx(k.entryYaw, 0, 0.01));
  // Exit frames face INTO the room (ry): Wallace on the -x wall faces
  // +x, K's on the -z wall faces +z; the scene turns the walker
  // around (ry + PI) on the way out.
  const we = exitPortalFor('wallace-hq');
  assert.ok(approx(we.ry, Math.PI / 2, 0.01));
  const ke = exitPortalFor('gold-city-b99');
  assert.ok(approx(ke.ry, 0, 0.01));
  assert.equal(we.streetName, 'GOLD CITY — TYRELL REACH');
  assert.equal(ke.streetName, 'GOLD CITY — TYRELL REACH');
  // K's exit is off-centre (localX -7) on the -z wall, 3.6 m tall.
  assert.ok(approx(ke.localX, -7, 0.05));
  assert.ok(approx(ke.localZ, -7.5376, 0.05));
  assert.equal(ke.axis, 'z');
  assert.ok(approx(ke.gapHeight, 3.6, 0.05));
  assert.equal(we.axis, 'x');
  // Roof portals exist for both Phase 2 buildings.
  assert.ok(roofPortalFor('wallace-hq'));
  assert.ok(roofPortalFor('gold-city-b99'));
  // Beacons: one per Phase 2 building, gold-city orange.
  const beacons = buildingBeacons();
  assert.equal(beacons.filter((b) => b.buildingId === 'wallace-hq').length, 1);
  assert.equal(beacons.filter((b) => b.buildingId === 'gold-city-b99').length, 1);
  assert.equal(beacons.find((b) => b.buildingId === 'wallace-hq').color, '#ff8c1a');
  assert.equal(beacons.find((b) => b.buildingId === 'gold-city-b99').color, '#ff8c1a');
});

test('Phase 2: the portal approach is clear and the entry landing is grounded', () => {
  for (const id of ['wallace-hq', 'gold-city-b99']) {
    const layout = interiorLayout(id);
    const p = portalFor(id);
    const shell = measureInteriorShell(id);
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(id, raw);
    const gy = groundYAt(land.x, land.z, 0, layout, {});
    assert.ok(Number.isFinite(gy) && approx(gy, 0), `${id} entry landing y=${gy}`);
    // Exit crossing restores the exact street spot, facing out.
    const exit = exitPortalFor(id);
    const before = {
      x: exit.localX === 0 ? 0 : exit.localX - Math.sign(exit.localX || 1) * 2,
      z: exit.localZ === 0 ? 0 : exit.localZ - Math.sign(exit.localZ || 1) * 2,
    };
    const after = {
      x: exit.localX === 0 ? 0 : exit.localX + Math.sign(exit.localX || 1) * 0.6,
      z: exit.localZ === 0 ? 0 : exit.localZ + Math.sign(exit.localZ || 1) * 0.6,
    };
    assert.equal(exitPortalCrossing(before, after, exit, shell.iw / 2), 'exit');
  }
});

test('Phase 2 wrap plan: 8 + 8 bespoke rows, all delivered, nothing missing', () => {
  for (const id of ['wallace-hq', 'gold-city-b99']) {
    const rows = WRAP_PLAN[id];
    assert.equal(rows.length, 8, `${id} wrap rows`);
    assert.ok(rows.every((r) => r.status === 'delivered'), `${id} rows delivered`);
    assert.ok(rows.every((r) => r.catalogId && textureById(r.catalogId)), `${id} rows resolve`);
  }
  assert.equal(missingGraphics().length, 0);
  // Every Phase 2 mesh with a prompt wears a resolving catalog graphic.
  for (const id of ['wallace-hq', 'gold-city-b99']) {
    const layout = interiorLayout(id);
    const pending = layout.meshes.filter((m) => m.promptId && !m.catalogId);
    assert.equal(pending.length, 0, `${id} pending meshes`);
    assert.ok(layout.meshes.filter((m) => m.catalogId).length > 100, `${id} lit meshes`);
  }
});

test('Phase 2 counts: Wallace 60 flights + 23 lights (creche, Dec 12), K\'s 58 flights + 20 lights', () => {
  const w = interiorLayout('wallace-hq');
  assert.equal(w.flights.length, 60); // 58 core + feature + desk ramp
  assert.equal(w.lifts.length, 1);
  assert.equal(w.lights.length, 23); // +1 creche light (Dec 12)
  assert.equal(w.rooms.length, 59); // +1 creche room (Dec 12)
  const k = interiorLayout('gold-city-b99');
  assert.equal(k.flights.length, 58); // 58 core (no feature flight)
  assert.equal(k.lifts.length, 1);
  assert.equal(k.lights.length, 20);
  assert.equal(k.rooms.length, 59);
  // Core stops run the full pocket, 59 each.
  for (const layout of [w, k]) {
    const stops = layout.lifts[0].stops;
    assert.equal(stops.length, 59);
    assert.equal(stops[0], POCKET_Y_MIN);
    assert.equal(stops[stops.length - 1], POCKET_Y_MAX);
  }
  // Down flights exist below ground (Wallace: 29 down to -116).
  const down = w.flights.filter((f) => f.y1 < 0);
  assert.ok(down.length >= 28, `Wallace down flights ${down.length}`);
  assert.equal(Math.min(...w.flights.map((f) => f.y0)), POCKET_Y_MIN);
});

test('Phase 2 lights: budget holds and no light sits under a solid floor', () => {
  for (const id of ['wallace-hq', 'gold-city-b99']) {
    const layout = interiorLayout(id);
    const active = activeInteriorLights(layout, { x: 0, z: 0, y: 0 });
    assert.ok(active.length <= INTERIOR_MAX_POINT_LIGHTS, `${id} active lights ${active.length}`);
    // Every light sits above the floor of its own room (below-feet rule).
    for (const light of layout.lights) {
      const gy = groundYAt(light.x, light.z, light.y, layout, {});
      assert.ok(gy === null || light.y > gy, `${id} light ${light.id} under a floor`);
    }
  }
});

test('Phase 2 §18: wall prompts stand as written — no collapse to one wrap', () => {
  const wallace = new Set(
    interiorLayout('wallace-hq').meshes
      .filter((m) => m.kind === 'wall' && m.promptId)
      .map((m) => m.promptId),
  );
  for (const id of ['wallace-chamber-wall-wood.jpg', 'wallace-archive-cabinet-wall.jpg',
    'wallace-luv-office-wall.jpg', 'wallace-reception-wall.jpg']) {
    assert.ok(wallace.has(id), `Wallace wall prompt ${id}`);
  }
  const k = new Set(
    interiorLayout('gold-city-b99').meshes
      .filter((m) => m.kind === 'wall' && m.promptId)
      .map((m) => m.promptId),
  );
  for (const id of ['k-flat-wall-prefab.jpg', 'k-flat-tile-falling.jpg',
    'k-kitchen-wall-ennis.jpg', 'k-bed-area.jpg']) {
    assert.ok(k.has(id), `K wall prompt ${id}`);
  }
});

test('Wallace: chamber -> archive -> exit gap, on foot', () => {
  const layout = interiorLayout('wallace-hq');
  let q = { x: 27.5, z: 0, y: 0, vy: 0 };
  // West first, around the reception desk; the archive aisle runs at
  // z 1.05 (between the cabinet rows at z 0 and 2.82, inside the
  // 3 m exit gap in the west liner).
  for (const [tx, tz] of [
    [20, 0], [20, -9], [-10, -9], [-10, 0], [-18, 0], [-18, 1.05], [-20.75, 1.05], [-28.5, 1.05],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(q.x < -28.2, `through the exit gap x=${q.x}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
  assert.ok(q.grounded);
});

test('Wallace: liners are solid except at the exit gap', () => {
  const layout = interiorLayout('wallace-hq');
  let q = walk({ x: 20, z: 0, y: 0, vy: 0 }, 20, -29, layout);
  assert.ok(q.z > -28.2, `north liner z=${q.z}`);
  q = walk({ x: 25, z: 0, y: 0, vy: 0 }, 25, 29, layout);
  assert.ok(q.z < 28.2, `south liner z=${q.z}`);
  q = walk({ x: 20, z: 0, y: 0, vy: 0 }, 29, 0, layout);
  assert.ok(q.x < 28.2, `east liner x=${q.x}`);
  q = walk({ x: -25, z: 10, y: 0, vy: 0 }, -29, 10, layout);
  assert.ok(q.x > -28.2, `west liner x=${q.x}`);
});

test('Wallace: core climb to the first generic floor (y 16) and out', () => {
  const layout = interiorLayout('wallace-hq');
  let q = { x: 27.5, z: 0, y: 0, vy: 0 };
  for (const [tx, tz] of [
    [27.5, 6.5], [0, 6.5], [-2.75, 6.5], [-2.75, 4.5],
    [-2.75, -4.4], [-2.75, 4.4], [-2.75, -4.4], [-2.75, 4.4], [-2.75, 8],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(approx(q.y, 16, 0.05), `first generic floor y=${q.y}`);
  assert.ok(q.z > 5, `out of the core south z=${q.z}`);
  assert.ok(q.grounded);
});

test('Wallace: sub-level flight 28 is walkable (-4 -> 0)', () => {
  // Walking DOWN a switchback is not possible in the shared engine —
  // groundYAt always picks the higher ramp, so the lift is the way
  // down (a Phase 1 engine limit, not a Phase 2 build issue). The
  // down flight is proven walkable here in the upward direction.
  const layout = interiorLayout('wallace-hq');
  let q = { x: -2.75, z: -8, y: -4, vy: 0 };
  for (const [tx, tz] of [[-2.75, -4.5], [-2.75, 4.4], [-2.75, 8]]) {
    q = walk(q, tx, tz, layout);
  }
  assert.ok(approx(q.y, 0, 0.05), `ground y=${q.y}`);
  assert.ok(q.z > 5, `out of the core south z=${q.z}`);
  assert.ok(q.grounded);
});

test('K\'s: flat -> kitchen archway -> bathroom -> exit gap, on foot', () => {
  const layout = interiorLayout('gold-city-b99');
  let q = { x: 0, z: 6.64, y: 0, vy: 0 };
  for (const [tx, tz] of [
    [7.5, 6.64], [7.5, 0], [7.5, -5], [0, -5], [-7.5, -5], [-7, -7.6],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(q.z < -7.55, `through the exit gap z=${q.z}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
});

test('K\'s: bathroom archway opens off the living area', () => {
  const layout = interiorLayout('gold-city-b99');
  let q = { x: 0, z: 6.64, y: 0, vy: 0 };
  q = walk(q, -7.5, 6.64, layout);
  q = walk(q, -7.5, -5, layout);
  assert.ok(q.z < -3, `in the bathroom z=${q.z}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
});

test('K\'s: liners are solid except at the exit gap', () => {
  const layout = interiorLayout('gold-city-b99');
  let q = walk({ x: 4, z: -5, y: 0, vy: 0 }, 4, -8, layout);
  assert.ok(q.z > -7.3, `north liner z=${q.z}`);
  q = walk({ x: 0, z: 6.64, y: 0, vy: 0 }, 0, 8, layout);
  assert.ok(q.z < 7.3, `south liner z=${q.z}`);
  q = walk({ x: 7.5, z: 0, y: 0, vy: 0 }, 12, 0, layout);
  assert.ok(q.x < 11.3, `east liner x=${q.x}`);
  q = walk({ x: -10, z: -5, y: 0, vy: 0 }, -12, -5, layout);
  assert.ok(q.x > -11.3, `west liner x=${q.x}`);
});

test('K\'s: core climb to the first generic floor (y 4) and out', () => {
  const layout = interiorLayout('gold-city-b99');
  let q = { x: 0, z: 6.64, y: 0, vy: 0 };
  for (const [tx, tz] of [[-1.75, 6.64], [-1.75, 2.5], [-1.75, -2.4], [-1.75, -3.5]]) {
    q = walk(q, tx, tz, layout);
  }
  assert.ok(approx(q.y, 4, 0.05), `first generic floor y=${q.y}`);
  assert.ok(q.z < -3, `out of the core north z=${q.z}`);
  assert.ok(q.grounded);
});

// --- Phase 3: LAPD HQ 2099 + Las Vegas casino hotel ----------------------------
// Seal gate (PLAN §2) replaces the fit gate for Phase 3, same as Phase 2:
// the pocket is 29 up + 29 down (y -116..116) regardless of shell height,
// so Vegas's 232 m pocket inside a 51 m ruin fails fitCheck by design
// and must pass sealCheck instead. LAPD's pocket fits its 143 m tower,
// so both gates pass there (like Wallace).

test('Phase 3 shells: LAPD seeded 22.46x23.09x143, Vegas seeded 26.88x21.50x51', () => {
  const l = measureInteriorShell('gold-city-b49');
  assert.equal(l.kind, 'box');
  assert.equal(l.city, 'gold-city');
  assert.ok(approx(l.w, 22.46, 0.05));
  assert.ok(approx(l.d, 23.09, 0.05));
  assert.ok(approx(l.h, 143));
  assert.ok(approx(l.x, 579.40, 0.05));
  assert.ok(approx(l.z, 386.43, 0.05));
  assert.equal(l.face, 0); // signFace -z, the street side
  assert.equal(l.seedIndex, 49);
  assert.ok(approx(l.iw, 21.46, 0.05));
  assert.ok(approx(l.id, 22.09, 0.05));
  assert.ok(approx(l.pocket.yMin, POCKET_Y_MIN));
  assert.ok(approx(l.pocket.yMax, POCKET_Y_MAX));
  const v = measureInteriorShell('orange-city-b63');
  assert.equal(v.kind, 'box');
  assert.equal(v.city, 'orange-city');
  assert.ok(approx(v.w, 26.88, 0.05));
  assert.ok(approx(v.d, 21.50, 0.05));
  assert.ok(approx(v.h, 51));
  assert.ok(approx(v.x, -31.60, 0.05));
  assert.ok(approx(v.z, -642.15, 0.05));
  assert.equal(v.face, 3); // signFace +x, the street side
  assert.equal(v.seedIndex, 63);
  assert.ok(approx(v.iw, 25.88, 0.05));
  assert.ok(approx(v.id, 20.50, 0.05));
  assert.ok(approx(v.pocket.yMin, POCKET_Y_MIN));
  assert.ok(approx(v.pocket.yMax, POCKET_Y_MAX));
});

test('Phase 3 seal gate is green for both buildings', () => {
  for (const id of ['gold-city-b49', 'orange-city-b63']) {
    const seal = sealCheck(id);
    assert.equal(seal.ok, true, `${id}: ${JSON.stringify(seal.violations.slice(0, 3))}`);
    assert.equal(seal.total, 0);
  }
  // Vegas fails fitCheck BY DESIGN (232 m pocket in a 51 m ruin) —
  // the seal gate replaces it, per PLAN §2.
  assert.equal(fitCheck('orange-city-b63').ok, false);
  // LAPD's pocket fits its tower, so both gates pass there.
  assert.equal(fitCheck('gold-city-b49').ok, true);
});

test('Phase 3 portals sit on the sign faces, entry yaws face in', () => {
  const l = portalFor('gold-city-b49');
  assert.ok(approx(l.x, 580.07, 0.05));
  assert.ok(approx(l.z, 374.63, 0.05));
  assert.equal(l.face, 0);
  assert.ok(approx(l.entryYaw, Math.PI, 0.01));
  const v = portalFor('orange-city-b63');
  assert.ok(approx(v.x, -17.90, 0.05));
  assert.ok(approx(v.z, -641.45, 0.05));
  assert.equal(v.face, 3);
  assert.ok(approx(v.entryYaw, Math.PI / 2, 0.01));
  // Exit frames face INTO the room (ry): LAPD on the +z wall faces -z
  // (through the cabinet wall); Vegas on the +z wall faces -z (in the
  // corridor). The scene turns the walker around (ry + PI) on the way out.
  const le = exitPortalFor('gold-city-b49');
  assert.ok(approx(le.ry, Math.PI, 0.01));
  const ve = exitPortalFor('orange-city-b63');
  assert.ok(approx(ve.ry, Math.PI, 0.01));
  assert.equal(le.streetName, 'GOLD CITY — TYRELL REACH');
  assert.equal(ve.streetName, 'ORANGE CITY — LAS VEGAS DUST');
  // LAPD's exit is centred on the +z wall, 4 m tall, through the cabinet gap.
  assert.ok(approx(le.localX, 0, 0.05));
  assert.ok(approx(le.localZ, 10.94, 0.05));
  assert.equal(le.axis, 'z');
  assert.ok(approx(le.gapHeight, 4, 0.05));
  // Vegas's exit is off-centre (localX -8) on the +z wall, 4 m tall.
  assert.ok(approx(ve.localX, -8, 0.05));
  assert.ok(approx(ve.localZ, 10.15, 0.05));
  assert.equal(ve.axis, 'z');
  assert.ok(approx(ve.gapHeight, 4, 0.05));
  // Roof portals exist for both Phase 3 buildings.
  assert.ok(roofPortalFor('gold-city-b49'));
  assert.ok(roofPortalFor('orange-city-b63'));
  // Beacons: one per Phase 3 building — LAPD gold-city orange, Vegas
  // its own pale-gold seeded neon.
  const beacons = buildingBeacons();
  assert.equal(beacons.filter((b) => b.buildingId === 'gold-city-b49').length, 1);
  assert.equal(beacons.filter((b) => b.buildingId === 'orange-city-b63').length, 1);
  assert.equal(beacons.find((b) => b.buildingId === 'gold-city-b49').color, '#ff8c1a');
  assert.equal(beacons.find((b) => b.buildingId === 'orange-city-b63').color, '#ffe9a8');
});

test('Phase 3: the portal approach is clear and the entry landing is grounded', () => {
  for (const id of ['gold-city-b49', 'orange-city-b63']) {
    const layout = interiorLayout(id);
    const p = portalFor(id);
    const shell = measureInteriorShell(id);
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(id, raw);
    const gy = groundYAt(land.x, land.z, 0, layout, {});
    assert.ok(Number.isFinite(gy) && approx(gy, 0), `${id} entry landing y=${gy}`);
    // Exit crossing restores the exact street spot, facing out.
    const exit = exitPortalFor(id);
    const before = {
      x: exit.localX === 0 ? 0 : exit.localX - Math.sign(exit.localX || 1) * 2,
      z: exit.localZ === 0 ? 0 : exit.localZ - Math.sign(exit.localZ || 1) * 2,
    };
    const after = {
      x: exit.localX === 0 ? 0 : exit.localX + Math.sign(exit.localX || 1) * 0.6,
      z: exit.localZ === 0 ? 0 : exit.localZ + Math.sign(exit.localZ || 1) * 0.6,
    };
    assert.equal(exitPortalCrossing(before, after, exit, shell.iw / 2), 'exit');
  }
});

test('Phase 3 wrap plan: 10 + 10 bespoke rows, all delivered, nothing missing', () => {
  for (const id of ['gold-city-b49', 'orange-city-b63']) {
    const rows = WRAP_PLAN[id];
    assert.equal(rows.length, 10, `${id} wrap rows`);
    assert.ok(rows.every((r) => r.status === 'delivered'), `${id} rows delivered`);
    assert.ok(rows.every((r) => r.catalogId && textureById(r.catalogId)), `${id} rows resolve`);
  }
  assert.equal(missingGraphics().length, 0);
  // Every Phase 3 mesh with a prompt wears a resolving catalog graphic.
  for (const id of ['gold-city-b49', 'orange-city-b63']) {
    const layout = interiorLayout(id);
    const pending = layout.meshes.filter((m) => m.promptId && !m.catalogId);
    assert.equal(pending.length, 0, `${id} pending meshes`);
    assert.ok(layout.meshes.filter((m) => m.catalogId).length > 100, `${id} lit meshes`);
  }
});

test('Phase 3 counts: LAPD 58 flights + 21 lights, Vegas 58 flights + 22 lights', () => {
  const l = interiorLayout('gold-city-b49');
  assert.equal(l.flights.length, 58); // 58 core (no feature flight)
  assert.equal(l.lifts.length, 1);
  assert.equal(l.lights.length, 21);
  assert.equal(l.rooms.length, 58);
  const v = interiorLayout('orange-city-b63');
  assert.equal(v.flights.length, 58); // 58 core (no feature flight)
  assert.equal(v.lifts.length, 1);
  assert.equal(v.lights.length, 22);
  assert.equal(v.rooms.length, 60);
  // Core stops run the full pocket, 59 each.
  for (const layout of [l, v]) {
    const stops = layout.lifts[0].stops;
    assert.equal(stops.length, 59);
    assert.equal(stops[0], POCKET_Y_MIN);
    assert.equal(stops[stops.length - 1], POCKET_Y_MAX);
  }
  // Down flights exist below ground (29 down to -116).
  const down = l.flights.filter((f) => f.y1 < 0);
  assert.ok(down.length >= 28, `LAPD down flights ${down.length}`);
  assert.equal(Math.min(...l.flights.map((f) => f.y0)), POCKET_Y_MIN);
});

test('Phase 3 lights: budget holds and no light sits under a solid floor', () => {
  for (const id of ['gold-city-b49', 'orange-city-b63']) {
    const layout = interiorLayout(id);
    const active = activeInteriorLights(layout, { x: 0, z: 0, y: 0 });
    assert.ok(active.length <= INTERIOR_MAX_POINT_LIGHTS, `${id} active lights ${active.length}`);
    // Every light sits above the floor of its own room (below-feet rule).
    for (const light of layout.lights) {
      const gy = groundYAt(light.x, light.z, light.y, layout, {});
      assert.ok(gy === null || light.y > gy, `${id} light ${light.id} under a floor`);
    }
  }
});

test('Phase 3 §18: wall prompts stand as written — no collapse to one wrap', () => {
  const lapd = new Set(
    interiorLayout('gold-city-b49').meshes
      .filter((m) => m.kind === 'wall' && m.promptId)
      .map((m) => m.promptId),
  );
  for (const id of ['lapd2099-cabinet-wall.jpg', 'lapd2099-intake-wall.jpg',
    'lapd2099-testroom-wall.jpg', 'lapd2099-comms-wall.jpg',
    'lapd2099-corridor-wall.jpg']) {
    assert.ok(lapd.has(id), `LAPD wall prompt ${id}`);
  }
  const vegas = new Set(
    interiorLayout('orange-city-b63').meshes
      .filter((m) => m.kind === 'wall' && m.promptId)
      .map((m) => m.promptId),
  );
  for (const id of ['vegas-lobby-wall.jpg', 'vegas-deckard-room-wall.jpg',
    'vegas-corridor-tripwire.jpg', 'vegas-amber-wall.jpg',
    'vegas-stage-hologram.jpg']) {
    assert.ok(vegas.has(id), `Vegas wall prompt ${id}`);
  }
});

test('LAPD: bullpen -> intake archway -> testroom archway, on foot', () => {
  const layout = interiorLayout('gold-city-b49');
  let q = { x: 0, z: -9.54, y: 0, vy: 0 };
  q = walk(q, -5, -5, layout);
  q = walk(q, -5, 0, layout);
  q = walk(q, -8.5, 0, layout);
  assert.ok(q.x < -6, `in the intake room x=${q.x}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
  q = walk(q, -5, 0, layout);
  q = walk(q, -5, -5, layout);
  q = walk(q, 5, -5, layout);
  q = walk(q, 5, 0, layout);
  q = walk(q, 8.5, 0, layout);
  assert.ok(q.x > 6, `in the test room x=${q.x}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
});

test('LAPD: bullpen -> through the cabinet wall to the street, on foot', () => {
  const layout = interiorLayout('gold-city-b49');
  let q = { x: 0, z: -9.54, y: 0, vy: 0 };
  // Around the core on the west band, then south down the centre path
  // through the gap in the cabinet wall.
  for (const [tx, tz] of [
    [0, -5], [-5, -5], [-5, 5], [0, 5], [0, 11.5],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(q.z > 10.95, `through the exit gap z=${q.z}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
  assert.ok(q.grounded);
});

test('LAPD: liners are solid except at the exit gap', () => {
  const layout = interiorLayout('gold-city-b49');
  let q = walk({ x: 0, z: -9.54, y: 0, vy: 0 }, 0, -12, layout);
  assert.ok(q.z > -10.7, `north liner z=${q.z}`);
  q = walk({ x: 5, z: 5, y: 0, vy: 0 }, 5, 12, layout);
  assert.ok(q.z < 10.7, `south liner z=${q.z}`);
  q = walk({ x: 6, z: 0, y: 0, vy: 0 }, 12, 0, layout);
  assert.ok(q.x < 10.5, `east liner x=${q.x}`);
  q = walk({ x: -8, z: 0, y: 0, vy: 0 }, -12, 0, layout);
  assert.ok(q.x > -10.5, `west liner x=${q.x}`);
});

test('LAPD: core climb to the first generic floor (y 16) and out', () => {
  const layout = interiorLayout('gold-city-b49');
  let q = { x: 0, z: -9.54, y: 0, vy: 0 };
  for (const [tx, tz] of [
    [0, -5], [-5, -5], [-5, 5], [-2.75, 5], [-2.75, 2.5],
    [-2.75, -3.6], [-2.75, 3.6], [-2.75, -3.6], [-2.75, 3.6], [-2.75, 4.5],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(approx(q.y, 16, 0.05), `first generic floor y=${q.y}`);
  assert.ok(q.z > 4, `out of the core south z=${q.z}`);
  assert.ok(q.grounded);
});

test('LAPD: sub-level flight 28 is walkable (-4 -> 0)', () => {
  // Walking DOWN a switchback is not possible in the shared engine —
  // groundYAt always picks the higher ramp, so the lift is the way
  // down (a Phase 1 engine limit, not a Phase 3 build issue). The
  // down flight is proven walkable here in the upward direction.
  // The exit jogs to x -1 to clear the south-band desk at (-3.2, 7).
  const layout = interiorLayout('gold-city-b49');
  let q = { x: -2.75, z: -8, y: -4, vy: 0 };
  for (const [tx, tz] of [[-2.75, -4.5], [-2.75, 4.4], [-1, 5.5], [-1, 8]]) {
    q = walk(q, tx, tz, layout);
  }
  assert.ok(approx(q.y, 0, 0.05), `ground y=${q.y}`);
  assert.ok(q.z > 5, `out of the core south z=${q.z}`);
  assert.ok(q.grounded);
});

test("Vegas: lobby -> Deckard's rooms through the archway, on foot", () => {
  const layout = interiorLayout('orange-city-b63');
  let q = { x: 11.44, z: 0, y: 0, vy: 0 };
  for (const [tx, tz] of [[11.44, -4.5], [-8.5, -4.5], [-8.5, -7]]) {
    q = walk(q, tx, tz, layout);
  }
  assert.ok(q.z < -5, `in Deckard's rooms z=${q.z}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
  assert.ok(q.grounded);
});

test('Vegas: lobby -> corridor -> exit gap, on foot', () => {
  const layout = interiorLayout('orange-city-b63');
  let q = { x: 11.44, z: 0, y: 0, vy: 0 };
  // North around the core (the east wall's lift doors are open at
  // ground — never cross z 0 at x 4), then south through the east
  // corridor archway, west along the corridor, out the west-end gap.
  for (const [tx, tz] of [
    [11.44, -6], [7.5, -6], [7.5, 6], [-8, 6], [-8, 11.5],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(q.z > 10.2, `through the exit gap z=${q.z}`);
  assert.ok(approx(q.y, 0, 0.05), `y=${q.y}`);
  assert.ok(q.grounded);
});

test('Vegas: liners are solid except at the exit gap', () => {
  const layout = interiorLayout('orange-city-b63');
  let q = walk({ x: 0, z: -9, y: 0, vy: 0 }, 0, -12, layout);
  assert.ok(q.z > -10.0, `north liner z=${q.z}`);
  q = walk({ x: 0, z: 6, y: 0, vy: 0 }, 0, 12, layout);
  assert.ok(q.z < 10.0, `south liner z=${q.z}`);
  q = walk({ x: 11.44, z: 0, y: 0, vy: 0 }, 14, 0, layout);
  assert.ok(q.x < 12.6, `east liner x=${q.x}`);
  q = walk({ x: -8, z: 8, y: 0, vy: 0 }, -14, 8, layout);
  assert.ok(q.x > -12.6, `west liner x=${q.x}`);
});

test('Vegas: core climb to the first generic floor (y 12) and out', () => {
  const layout = interiorLayout('orange-city-b63');
  let q = { x: 11.44, z: 0, y: 0, vy: 0 };
  for (const [tx, tz] of [
    [11.44, -4.5], [-8.5, -4.5], [-8.5, 4.5], [-2.75, 4.5], [-2.75, 2.5],
    [-2.75, -3.6], [-2.75, 3.6], [-2.75, -3.6], [-2.75, -4.5],
  ]) q = walk(q, tx, tz, layout);
  assert.ok(approx(q.y, 12, 0.05), `first generic floor y=${q.y}`);
  assert.ok(q.z < -4, `out of the core north z=${q.z}`);
  assert.ok(q.grounded);
});



// --- Phase 4: all 96 ruins -----------------------------------------------------
// One parametric layout branches on ruin.type (design phase0-ruins-design.md):
// pocket 29 up + 29 down for every ruin, stair core + glass lift (59 stops),
// portal on the face toward the nearest city (freestanding at the base
// for cones), exit opposite, roof portal for box ruins only, beacon on
// every ruin. Seal gate adapted: one declared break per ruin (see-through
// but BLOCKED, Q13 open) + open sky for 71 ruins (no ceiling at y=116).
import {
  PORTAL_WIDTH,
  RUIN_PORTAL_NEON,
  allRuins,
  ruinById,
  ruinLayout,
  yawForDirection,
} from '../lib/blade-runner/interiors.js';
import { makeRuins, nearestCity } from '../lib/blade-runner/world.js';

const RUIN_EXAMPLE = {};
for (const r of makeRuins()) {
  if (!RUIN_EXAMPLE[r.type]) RUIN_EXAMPLE[r.type] = r;
}
const RUIN_TYPES = ['collapsed-tower', 'dead-refinery', 'burnt-hull', 'scrap-pile', 'rubble-mound', 'ash-dune'];
// Entry axes: e = inward from the entry face; c = the cross axis (the
// ring route walks entry strip -> cross strip -> exit strip -> out).
function ruinAxes(face) {
  if (face === 0) return { e: [0, 1], c: [-1, 0] };
  if (face === 1) return { e: [0, -1], c: [-1, 0] };
  if (face === 2) return { e: [1, 0], c: [0, 1] };
  return { e: [-1, 0], c: [0, -1] };
}
const ruinAdd = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];

test('Phase 4 registry: 96 ruins, kind ruin, phase 4, built, never POIs', () => {
  const ruins = Object.values(INTERIOR_REGISTRY).filter((r) => r.kind === 'ruin');
  assert.equal(ruins.length, 96);
  assert.ok(ruins.every((r) => r.phase === 4 && r.status === 'built' && r.poi === false));
  // Each ruin rides its nearest city's key (scene mounts its portal +
  // beacon with that city's render cell — ruinsByCell keys the same way).
  for (const r of ruins) {
    const ruin = ruinById(r.id);
    assert.equal(r.city, nearestCity(ruin.x, ruin.z).city.key, `${r.id} city`);
    assert.equal(r.shellId, r.id);
  }
  const built = Object.values(INTERIOR_REGISTRY).filter((r) => r.status === 'built');
  assert.equal(built.length, 116, '113 + 3 Umbrella Corp interiors');
  // Type counts match the seeded generator exactly.
  const counts = {};
  for (const r of ruins) counts[ruinById(r.id).type] = (counts[ruinById(r.id).type] || 0) + 1;
  assert.deepEqual(counts, {
    'collapsed-tower': 14,
    'dead-refinery': 11,
    'burnt-hull': 11,
    'scrap-pile': 16,
    'rubble-mound': 20,
    'ash-dune': 24,
  });
});

test('Phase 4 shells: ruin branch resolves from makeRuins, pocket 29/29, face at the nearest city', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const shell = measureInteriorShell(r.id);
    assert.equal(shell.kind, 'ruin');
    assert.equal(shell.type, type);
    assert.equal(shell.city, nearestCity(r.x, r.z).city.key);
    assert.ok(approx(shell.x, r.x));
    assert.ok(approx(shell.z, r.z));
    assert.ok(approx(shell.h, r.h));
    assert.ok(approx(shell.rot, r.rot));
    assert.ok(approx(shell.pocket.yMin, POCKET_Y_MIN));
    assert.ok(approx(shell.pocket.yMax, POCKET_Y_MAX));
    assert.equal(shell.subLevels, 29);
    assert.equal(shell.hasBasement, true);
    // The face's outward normal points closest toward the nearest city.
    const city = nearestCity(r.x, r.z).city;
    const dx = city.cx - r.x;
    const dz = city.cz - r.z;
    const n = { 0: [0, -1], 1: [0, 1], 2: [-1, 0], 3: [1, 0] }[shell.face];
    // Rotate the local normal into the world and check it points city-ward.
    const cos = Math.cos(r.rot);
    const sin = Math.sin(r.rot);
    const wx = n[0] * cos + n[1] * sin;
    const wz = -n[0] * sin + n[1] * cos;
    assert.ok(wx * dx + wz * dz > 0, `${r.id} face ${shell.face} points at ${city.key}`);
    if (type === 'rubble-mound' || type === 'ash-dune') {
      assert.equal(shell.shape, 'cone');
      assert.ok(approx(shell.w, r.w));
      assert.ok(approx(shell.d, r.w));
      assert.ok(approx(shell.iw, r.w / Math.SQRT2 - 1, 0.01));
      assert.ok(approx(shell.id, r.w / Math.SQRT2 - 1, 0.01));
    } else {
      assert.equal(shell.shape, 'box');
      assert.ok(approx(shell.w, r.w));
      assert.ok(approx(shell.d, r.w * 0.7, 0.01));
      assert.ok(approx(shell.iw, r.w - 1, 0.01));
      assert.ok(approx(shell.id, r.w * 0.7 - 1, 0.01));
    }
  }
  assert.equal(measureInteriorShell('ruin-999'), null, 'no such ruin');
  // The dispatcher calls ruinLayout(ruin) for ruin-N ids.
  const first = makeRuins()[0];
  assert.equal(ruinLayout(first).meshes.length, interiorLayout(first.id).meshes.length);
});

test('Phase 4 seal gate is green for one ruin of each type', () => {
  const expected = {
    'collapsed-tower': { rooms: 56, wrap: 8, openTop: false, breakY1: 21, breakWidth: 3 },
    'dead-refinery': { rooms: 57, wrap: 6, openTop: true, breakY1: 8, breakWidth: 4 },
    'burnt-hull': { rooms: 60, wrap: 7, openTop: false, breakY1: 6, breakWidth: 3 },
    'scrap-pile': { rooms: 58, wrap: 6, openTop: true, breakY1: 4, breakWidth: 3 },
    'rubble-mound': { rooms: 58, wrap: 6, openTop: true, breakY1: 3, breakWidth: 3 },
    'ash-dune': { rooms: 61, wrap: 6, openTop: true, breakY1: 3, breakWidth: 3 },
  };
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const seal = sealCheck(r.id);
    assert.equal(seal.ok, true, `${r.id}: ${JSON.stringify(seal.violations.slice(0, 3))}`);
    assert.equal(seal.total, 0);
    const layout = interiorLayout(r.id);
    assert.equal(layout.rooms.length, expected[type].rooms, `${r.id} rooms`);
    assert.equal(layout.openTop, expected[type].openTop, `${r.id} openTop`);
    assert.equal(layout.breaks.length, 1, `${r.id} one declared break`);
    assert.equal(layout.breaks[0].blocked, true, `${r.id} break blocked by default (Q13)`);
    assert.ok(approx(layout.breaks[0].y1, expected[type].breakY1, 0.01), `${r.id} break y1`);
    assert.ok(approx(layout.breaks[0].along1 - layout.breaks[0].along0, expected[type].breakWidth, 0.01), `${r.id} break width`);
    // Ceiling meshes exist only for towers + hulls (leaning slab);
    // the 71 open-sky ruins have none at all — the sky shows through.
    const ceilings = layout.meshes.filter((m) => m.kind === 'ceiling');
    if (type === 'collapsed-tower' || type === 'burnt-hull') assert.ok(ceilings.length > 0, `${r.id} leaning-slab ceiling`);
    else assert.equal(ceilings.length, 0, `${r.id} open sky, no ceiling`);
    // No street-facing glass anywhere (the lift glass is interior).
    assert.equal(layout.meshes.filter((m) => m.kind === 'glass' && m.surface === 'glass').length, 0);
  }
});

test('Phase 4 portals: 0.28 m proud, entry yaw faces in, exit opposite, roof for box ruins only', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const shell = measureInteriorShell(r.id);
    const p = portalFor(r.id);
    // 0.28 m proud of the face (box face, or the cone base edge).
    const local = worldToLocal(p.x, p.z, shell);
    if (p.face === 0) assert.ok(approx(local.z, -(shell.d / 2 + 0.28), 0.01), `${r.id} proud -z`);
    if (p.face === 1) assert.ok(approx(local.z, shell.d / 2 + 0.28, 0.01), `${r.id} proud +z`);
    if (p.face === 2) assert.ok(approx(local.x, -(shell.w / 2 + 0.28), 0.01), `${r.id} proud -x`);
    if (p.face === 3) assert.ok(approx(local.x, shell.w / 2 + 0.28, 0.01), `${r.id} proud +x`);
    assert.equal(p.width, 3);
    assert.equal(p.height, 4);
    assert.ok(approx(p.entryYaw, yawForDirection(-p.normal.x, -p.normal.z), 0.01), `${r.id} entry yaw`);
    // Exit: opposite wall, centred, 4 m, facing into the room, signed
    // with the nearest city's street name; returns facing OUT (§15).
    const e = exitPortalFor(r.id);
    assert.equal(e.gapHeight, 4);
    assert.equal(e.streetName, nearestCity(r.x, r.z).city.fullName.toUpperCase());
    assert.ok(approx(p.exitYaw, yawForDirection(p.normal.x, p.normal.z), 0.01), `${r.id} exit yaw faces out`);
    if (p.face === 0) { assert.equal(e.axis, 'z'); assert.ok(e.localZ > 0); assert.ok(approx(e.ry, Math.PI, 0.01)); }
    if (p.face === 1) { assert.equal(e.axis, 'z'); assert.ok(e.localZ < 0); assert.ok(approx(e.ry, 0, 0.01)); }
    if (p.face === 2) { assert.equal(e.axis, 'x'); assert.ok(e.localX > 0); assert.ok(approx(e.ry, -Math.PI / 2, 0.01)); }
    if (p.face === 3) { assert.equal(e.axis, 'x'); assert.ok(e.localX < 0); assert.ok(approx(e.ry, Math.PI / 2, 0.01)); }
    // Roof portal: box ruins only, at y = ruin h; cones have none.
    const rp = roofPortalFor(r.id);
    if (shell.shape === 'cone') assert.equal(rp, null, `${r.id} cone apex is a point — no roof portal`);
    else { assert.ok(rp, `${r.id} roof portal`); assert.ok(approx(rp.y, r.h, 0.01)); }
    // Beacon: one per ruin, ruin-amber, at the ruin's own height.
    const beacons = buildingBeacons();
    assert.equal(beacons.filter((b) => b.buildingId === r.id).length, 1);
    assert.equal(beacons.find((b) => b.buildingId === r.id).color, RUIN_PORTAL_NEON);
    assert.ok(approx(beacons.find((b) => b.buildingId === r.id).baseY, r.h, 0.01));
  }
  assert.equal(buildingBeacons().length, 113, '6 buildings + 96 ruins + the Vault + 10 named');
});

test('Phase 4: the portal approach is clear and the entry landing is grounded', () => {
  const ruins = allRuins();
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const p = portalFor(r.id);
    const shell = measureInteriorShell(r.id);
    // The portal stands in the wasteland, outside every city perimeter.
    const near = nearestCity(p.x, p.z);
    assert.ok(near.dist > near.city.radius + 80, `${r.id} portal in the wasteland`);
    // No other ruin crowds the portal.
    for (const o of ruins) {
      if (o.id === r.id) continue;
      assert.ok(Math.hypot(o.x - p.x, o.z - p.z) > 12, `${r.id} portal clear of ${o.id}`);
    }
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(r.id, raw);
    const gy = groundYAt(land.x, land.z, 0, layout, {});
    assert.ok(Number.isFinite(gy) && approx(gy, 0), `${r.id} entry landing y=${gy}`);
    // Exit crossing restores the exact street spot, facing out.
    const exit = exitPortalFor(r.id);
    const before = {
      x: exit.localX === 0 ? 0 : exit.localX - Math.sign(exit.localX || 1) * 2,
      z: exit.localZ === 0 ? 0 : exit.localZ - Math.sign(exit.localZ || 1) * 2,
    };
    const after = {
      x: exit.localX === 0 ? 0 : exit.localX + Math.sign(exit.localX || 1) * 0.6,
      z: exit.localZ === 0 ? 0 : exit.localZ + Math.sign(exit.localZ || 1) * 0.6,
    };
    assert.equal(exitPortalCrossing(before, after, exit, shell.iw / 2), 'exit');
  }
});

test('Phase 4 wrap plan: 96 ruin entries, all delivered, nothing missing', () => {
  const rowsByType = {
    'collapsed-tower': 8, 'dead-refinery': 6, 'burnt-hull': 7,
    'scrap-pile': 6, 'rubble-mound': 6, 'ash-dune': 6,
  };
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const rows = WRAP_PLAN[r.id];
    assert.equal(rows.length, rowsByType[type], `${r.id} wrap rows`);
    assert.ok(rows.every((x) => x.status === 'delivered'), `${r.id} rows delivered`);
    assert.ok(rows.every((x) => x.catalogId && textureById(x.catalogId)), `${r.id} rows resolve`);
  }
  assert.equal(missingGraphics().length, 0);
  // Every ruin mesh with a prompt wears a resolving catalog graphic.
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const pending = layout.meshes.filter((m) => m.promptId && !m.catalogId);
    assert.equal(pending.length, 0, `${r.id} pending meshes`);
    assert.ok(layout.meshes.filter((m) => m.catalogId).length > 100, `${r.id} lit meshes`);
  }
});

test('Phase 4 counts: 58 flights + 18 lights + 59 lift stops, every ruin', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    assert.equal(layout.flights.length, 58, `${r.id} flights`);
    assert.equal(layout.lifts.length, 1, `${r.id} lifts`);
    assert.equal(layout.lights.length, 18, `${r.id} lights`);
    const stops = layout.lifts[0].stops;
    assert.equal(stops.length, 59);
    assert.equal(stops[0], POCKET_Y_MIN);
    assert.equal(stops[stops.length - 1], POCKET_Y_MAX);
    const down = layout.flights.filter((f) => f.y1 < 0);
    assert.ok(down.length >= 28, `${r.id} down flights ${down.length}`);
    assert.equal(Math.min(...layout.flights.map((f) => f.y0)), POCKET_Y_MIN);
    // Light record (§14): colour per type, emissive + distance-gated.
    assert.equal(layout.light.color, type === 'dead-refinery' ? '#ff8c1a' : '#ffb347');
    assert.equal(layout.light.reach, 25);
    assert.ok(layout.light.source.includes('ruin-glow-emissive'));
    // Reserved spots (§16): salvage + shelter + lookout, all on the
    // ground floor, inside the pocket, clear of the core.
    const shell = measureInteriorShell(r.id);
    for (const spot of [layout.spots.salvage, layout.spots.shelter, layout.spots.lookout]) {
      assert.ok(Math.abs(spot.x) < shell.iw / 2, `${r.id} spot ${spot.name} x`);
      assert.ok(Math.abs(spot.z) < shell.id / 2, `${r.id} spot ${spot.name} z`);
      assert.ok(Number.isFinite(groundYAt(spot.x, spot.z, 0, layout, {})), `${r.id} spot ${spot.name} grounded`);
    }
  }
});

test('Phase 4 lights: budget holds and no light sits under a solid floor', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    for (const y of [0, 40, -40, 100, -100]) {
      const active = activeInteriorLights(layout, { x: 0, z: 0, y });
      assert.ok(active.length <= INTERIOR_MAX_POINT_LIGHTS, `${r.id} active lights ${active.length} at y=${y}`);
    }
    for (const light of layout.lights) {
      const gy = groundYAt(light.x, light.z, light.y, layout, {});
      assert.ok(gy === null || light.y > gy, `${r.id} light ${light.id} under a floor`);
    }
  }
});

test('Phase 4 walks: entry -> salvage -> shelter -> exit, on foot', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const shell = measureInteriorShell(r.id);
    const ch = shell.coreHalf;
    const { e, c } = ruinAxes(shell.face);
    const entryHalf = shell.face === 0 || shell.face === 1 ? shell.id / 2 : shell.iw / 2;
    // Entry landing, then the ring route around the core to the exit.
    const p = portalFor(r.id);
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(r.id, raw);
    let q = { x: land.x, z: land.z, y: 0, vy: 0 };
    assert.ok(approx(q.y, 0, 0.05), `${r.id} starts grounded`);
    // Salvage spot + shelter nook, both on the entry band.
    q = walk(q, layout.spots.salvage.x, layout.spots.salvage.z, layout);
    assert.ok(Math.hypot(q.x - layout.spots.salvage.x, q.z - layout.spots.salvage.z) < 1, `${r.id} reaches the salvage spot`);
    q = walk(q, layout.spots.shelter.x, layout.spots.shelter.z, layout);
    assert.ok(Math.hypot(q.x - layout.spots.shelter.x, q.z - layout.spots.shelter.z) < 1, `${r.id} reaches the shelter nook`);
    // Ring route: entry strip -> cross strip -> exit strip -> out,
    // on the band midpoints (walkable corridor, note (x)). The cross
    // offset stays in the strip between the core and any side-room
    // partition (ch+1) — the cross-band midpoint would land inside
    // a side room, behind its partition.
    const crossHalf = shell.face === 0 || shell.face === 1 ? shell.iw / 2 : shell.id / 2;
    const mE = (ch + entryHalf) / 2;
    const crossOff = Math.min((ch + crossHalf) / 2, ch + 1);
    const p1 = ruinAdd([0, 0], e, -mE);
    const p2 = ruinAdd(p1, c, crossOff);
    const p3 = ruinAdd(p2, e, 2 * mE);
    const p4 = ruinAdd(p3, c, -crossOff);
    const p5 = ruinAdd(p4, e, entryHalf + 1);
    for (const [tx, tz] of [p1, p2, p3, p4, p5]) q = walk(q, tx, tz, layout);
    const dot = q.x * e[0] + q.z * e[1];
    assert.ok(dot > entryHalf - 0.15, `${r.id} through the exit gap (dot ${dot.toFixed(2)} vs ${entryHalf.toFixed(2)})`);
    assert.ok(approx(q.y, 0, 0.05), `${r.id} y=${q.y}`);
    assert.ok(q.grounded);
  }
});

test('Phase 4 walks: side-room archways are open, on foot', () => {
  for (const type of ['burnt-hull', 'ash-dune']) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const shell = measureInteriorShell(r.id);
    assert.ok(layout.spots.archways.length > 0, `${r.id} has side rooms`);
    const a = layout.spots.archways[0];
    const entryAxis = shell.face === 0 || shell.face === 1 ? 'z' : 'x';
    // Approach on the grand side, 1.5 m off the archway; room point
    // 1.5 m past it. The walker passes straight through — no door.
    const approach = entryAxis === 'z'
      ? { x: a.x - Math.sign(a.x || 1) * 1.3, z: 0 }
      : { x: 0, z: a.z - Math.sign(a.z || 1) * 1.3 };
    const roomPt = entryAxis === 'z'
      ? { x: a.x + Math.sign(a.x || 1) * 1.5, z: 0 }
      : { x: 0, z: a.z + Math.sign(a.z || 1) * 1.5 };
    let q = { x: approach.x, z: approach.z, y: 0, vy: 0 };
    q = walk(q, roomPt.x, roomPt.z, layout);
    const roomCoord = entryAxis === 'z' ? Math.abs(q.x) : Math.abs(q.z);
    const pc = entryAxis === 'z' ? Math.abs(a.x) : Math.abs(a.z);
    assert.ok(roomCoord > pc, `${r.id} through the archway into ${a.room} (${roomCoord.toFixed(2)} > ${pc})`);
    assert.ok(approx(q.y, 0, 0.05), `${r.id} y=${q.y}`);
  }
});

test('Phase 4 walks: liners are solid except the exit gap; the break is open but blocked', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const shell = measureInteriorShell(r.id);
    const hw = shell.iw / 2;
    const hd = shell.id / 2;
    const ch = shell.coreHalf;
    const br = layout.breaks[0];
    const exit = layout.exitPortal;
    // North + south liners: probe through the wall's archway line
    // (cross 0) unless the exit gap sits there — then probe clear
    // of the gap (cross 2.5). The probe starts inside the band
    // (ch+0.5 — the band can be 1 m wide).
    const nX = exit.axis === 'z' && exit.localZ < 0 ? 2.5 : 0;
    let q = walk({ x: nX, z: -(ch + 0.7), y: 0, vy: 0 }, nX, -(hd + 2), layout);
    assert.ok(q.z > -hd + 0.3, `${r.id} north liner z=${q.z}`);
    const sX = exit.axis === 'z' && exit.localZ > 0 ? 2.5 : 0;
    q = walk({ x: sX, z: ch + 0.7, y: 0, vy: 0 }, sX, hd + 2, layout);
    assert.ok(q.z < hd - 0.3, `${r.id} south liner z=${q.z}`);
    // West liner, same rule.
    const wZ = exit.axis === 'x' && exit.localX < 0 ? 2.5 : 0;
    q = walk({ x: -(ch + 0.7), z: wZ, y: 0, vy: 0 }, -(hw + 2), wZ, layout);
    assert.ok(q.x > -hw + 0.3, `${r.id} west liner x=${q.x}`);
    // The break is OPEN: no wall mesh covers its centre — the walker
    // sees the real outside world through it, not a void.
    const bc = (br.along0 + br.along1) / 2;
    const coversBreak = layout.meshes.some((m) => m.kind === 'wall'
      && hw - 0.1 >= m.box.minX && hw - 0.1 <= m.box.maxX
      && 1.5 >= m.box.minY && 1.5 <= m.box.maxY
      && bc >= m.box.minZ && bc <= m.box.maxZ);
    assert.equal(coversBreak, false, `${r.id} break is open`);
    // ...but BLOCKED: rubble stops the walker at the break line.
    // (Skipped only where the break sits wholly inside the exit gap —
    // there the exit IS the break, and the exit walk proves it open.)
    const gapCoversBreak = exit.axis === 'x' && exit.localX > 0
      && br.along0 >= -PORTAL_WIDTH / 2 && br.along1 <= PORTAL_WIDTH / 2;
    if (!gapCoversBreak) {
      // Walk at a break point clear of the exit gap, if one exists.
      const cands = [br.along1 - 0.4, br.along0 + 0.4].filter((z) => Math.abs(z) > PORTAL_WIDTH / 2 + 0.3 || exit.axis !== 'x' || exit.localX <= 0);
      if (cands.length > 0) {
        const bz = cands[0];
        q = walk({ x: hw - 0.7, z: bz, y: 0, vy: 0 }, hw + 2, bz, layout);
        assert.ok(q.x < hw - 0.3, `${r.id} rubble blocks the break x=${q.x}`);
        assert.ok(q.x > hw - 1.2, `${r.id} stopped AT the rubble x=${q.x}`);
      }
    }
    // The lookout spot stands at the break, inside the rubble line.
    assert.ok(Math.abs(layout.spots.lookout.x - (hw - 0.6)) < 0.01, `${r.id} lookout at the break`);
  }
});

test('Phase 4 walks: core climb to the first generic floor (y 16) and out', () => {
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const shell = measureInteriorShell(r.id);
    const ch = shell.coreHalf;
    const f0 = layout.flights.find((f) => f.y0 === 0);
    const shaftX = (f0.x0 + f0.x1) / 2;
    // Start on the ground flight's low end, climb flights 29..32.
    let q = { x: shaftX, z: f0.z0, y: 0, vy: 0 };
    for (const fi of [29, 30, 31, 32]) {
      const f = layout.flights[fi];
      q = walk(q, shaftX, f.z1, layout);
    }
    // 0.15, not 0.05: at a flight's top the walker may already be on
    // the next flight's first step (steep shafts diverge fast — on
    // ruin-1 the next flight is +0.059 at the arrival point). The
    // climb itself is what this proves; the exit below is exact.
    assert.ok(approx(q.y, 16, 0.15), `${r.id} first generic floor y=${q.y}`);
    // Out through the south opening at stop 33 (odd stop = south).
    q = walk(q, shaftX, ch + 1, layout);
    assert.ok(q.z > ch, `${r.id} out of the core south z=${q.z}`);
    assert.ok(approx(q.y, 16, 0.05), `${r.id} y=${q.y}`);
    assert.ok(q.grounded);
  }
});

test('Phase 4 walks: sub-level flight 28 is walkable (-4 -> 0)', () => {
  // Walking DOWN a switchback is not possible in the shared engine —
  // groundYAt always picks the higher ramp, so the lift is the way
  // down (a Phase 1 engine limit, not a Phase 4 build issue). The
  // down flight is proven walkable here in the upward direction.
  for (const type of RUIN_TYPES) {
    const r = RUIN_EXAMPLE[type];
    const layout = interiorLayout(r.id);
    const shell = measureInteriorShell(r.id);
    const ch = shell.coreHalf;
    const f28 = layout.flights[28];
    const shaftX = (f28.x0 + f28.x1) / 2;
    let q = { x: shaftX, z: f28.z0, y: -4, vy: 0 };
    q = walk(q, shaftX, f28.z1, layout);
    // 0.15, not 0.05 — same straddle as the climb test above.
    assert.ok(approx(q.y, 0, 0.15), `${r.id} ground y=${q.y}`);
    q = walk(q, shaftX, ch + 1, layout);
    assert.ok(q.z > ch, `${r.id} out of the core south z=${q.z}`);
    assert.ok(q.grounded);
  }
});

test('Phase 4 full sweep: ALL 96 ruins — layout, portal, seal, wrap, nothing missing', () => {
  const ruins = allRuins();
  assert.equal(ruins.length, 96);
  for (const ruin of ruins) {
    const layout = interiorLayout(ruin.id);
    assert.ok(layout, `${ruin.id} layout exists`);
    assert.ok(portalFor(ruin.id), `${ruin.id} portal exists`);
    assert.ok(exitPortalFor(ruin.id), `${ruin.id} exit exists`);
    const seal = sealCheck(ruin.id);
    assert.equal(seal.ok, true, `${ruin.id}: ${JSON.stringify(seal.violations.slice(0, 3))}`);
    assert.equal(seal.total, 0);
    const rows = WRAP_PLAN[ruin.id];
    assert.ok(rows && rows.length > 0, `${ruin.id} wrap rows`);
    assert.ok(rows.every((x) => x.status === 'delivered'), `${ruin.id} wrap delivered`);
    assert.ok(rows.every((x) => x.catalogId && textureById(x.catalogId)), `${ruin.id} wrap resolves`);
    assert.equal(layout.flights.length, 58, `${ruin.id} flights`);
    assert.equal(layout.lifts[0].stops.length, 59, `${ruin.id} lift stops`);
    assert.equal(layout.lights.length, 18, `${ruin.id} lights`);
    // The break is blocked by rubble: a collision box covers a point
    // of the break clear of the exit gap (or the break IS the gap).
    const shell = measureInteriorShell(ruin.id);
    const hw = shell.iw / 2;
    const br = layout.breaks[0];
    const exit = layout.exitPortal;
    const inGap = (z) => exit.axis === 'x' && exit.localX > 0 && Math.abs(z) <= PORTAL_WIDTH / 2;
    const cands = [br.along1 - 0.2, br.along0 + 0.2, (br.along0 + br.along1) / 2]
      .filter((z) => !inGap(z));
    if (cands.length > 0) {
      const bz = cands[0];
      const blocked = layout.collisionBoxes.some((b) => (
        hw - 0.1 >= b.minX && hw - 0.1 <= b.maxX
        && 1 >= b.minY && 1 <= b.maxY
        && bz >= b.minZ && bz <= b.maxZ
      ));
      assert.ok(blocked, `${ruin.id} break blocked by rubble at z=${bz.toFixed(2)}`);
    }
  }
  assert.equal(missingGraphics().length, 0, 'nothing is missing');
});


// --- Phase 4 named buildings (Dec 12, 2026) ----------------------------------
// The 11 designated Dec 9: 10 seeded shells (namedLayout) + the Wallace
// creche room inside Wallace HQ. Graphics registered Dec 9 (89 + the 2
// Phase 2 creche rows); construction built Dec 12.

test('Phase 4 named: registry holds the 10 designated shells, built POIs; creche has no shell', () => {
  assert.equal(NAMED_PHASE4_IDS.length, 10);
  for (const id of NAMED_PHASE4_IDS) {
    const e = INTERIOR_REGISTRY[id];
    assert.ok(e, `${id} registered`);
    assert.equal(e.status, 'built', `${id} built`);
    assert.equal(e.poi, true, `${id} is a map POI (§11)`);
    assert.equal(e.phase, 4, `${id} phase 4`);
    assert.equal(e.kind, 'named', `${id} named`);
    assert.equal(e.city, NAMED_PHASE4[id].city, `${id} city`);
    assert.ok(interiorPoiEntries().some((p) => p.id === id), `${id} in POI entries`);
    const beacon = buildingBeacons().find((b) => b.buildingId === id);
    assert.ok(beacon, `${id} beacon`);
    assert.equal(beacon.color, NAMED_PHASE4[id].neon, `${id} beacon wears its seeded neon`);
    assert.equal(beacon.baseY, measureInteriorShell(id).h, `${id} beacon rises from the roof`);
  }
  // The 11th is a room inside Wallace HQ, not its own building.
  assert.equal(INTERIOR_REGISTRY['wallace-hq-creche'], undefined, 'creche is not a registry shell');
  assert.equal(buildingBeacons().length, 113, '6 buildings + 96 ruins + the Vault + 10 named');
});

test('Phase 4 named: seal gate green, every registered graphic worn and lit', () => {
  for (const id of NAMED_PHASE4_IDS) {
    const seal = sealCheck(id);
    assert.equal(seal.ok, true, `${id}: ${JSON.stringify(seal.violations.slice(0, 3))}`);
    assert.equal(seal.total, 0);
    const layout = interiorLayout(id);
    const worn = new Set(layout.meshes.map((m) => m.promptId));
    for (const row of WRAP_PLAN[id]) {
      assert.ok(worn.has(row.promptId), `${id} wears ${row.promptId}`);
    }
    const pending = layout.meshes.filter((m) => m.promptId && !m.catalogId);
    assert.equal(pending.length, 0, `${id} pending meshes: ${pending.map((m) => m.id).join(',')}`);
    // No street-facing glass (§2 seal); window panes are bare real
    // glass in front of the outlook panel (§18).
    assert.equal(layout.meshes.filter((m) => m.kind === 'glass' && m.surface === 'glass').length, 0, `${id} no street glass`);
    const panes = layout.meshes.filter((m) => m.kind === 'glass' && m.surface === 'window-pane');
    if (id !== 'gold-city-b87') assert.ok(panes.length >= 1, `${id} has a real glass window pane`);
    assert.ok(panes.every((m) => !m.promptId && !m.catalogId), `${id} panes bare of wraps`);
    // Grand space first + two named side rooms + generic levels.
    assert.ok(layout.rooms.some((r) => r.grand && r.y1 === NAMED_PHASE4[id].grandH), `${id} grand space`);
    assert.ok(layout.rooms.some((r) => r.name === NAMED_PHASE4[id].sideA), `${id} side room A`);
    assert.ok(layout.rooms.some((r) => r.name === NAMED_PHASE4[id].sideB), `${id} side room B`);
    assert.equal(layout.flights.length, 58, `${id} flights (29 up + 29 down)`);
    assert.equal(layout.lifts[0].stops.length, 59, `${id} lift stops`);
    assert.equal(layout.lifts[0].glass, true, `${id} glass lift`);
    for (const y of [0, 40, -40, 100, -100]) {
      assert.ok(activeInteriorLights(layout, { x: 0, z: 0, y }).length <= INTERIOR_MAX_POINT_LIGHTS, `${id} light budget at y=${y}`);
    }
    // Reserved interactable spots (§16) named and grounded.
    for (const [spotId] of NAMED_PHASE4[id].reserved) {
      const spot = layout.spots[spotId];
      assert.ok(spot && spot.name.includes('reserved'), `${id} spot ${spotId}`);
      assert.ok(Number.isFinite(groundYAt(spot.x, spot.z, 0, layout, {})), `${id} spot ${spotId} grounded`);
    }
  }
});

test('Phase 4 named: portals on the sign face, exit opposite, roof portal, landing grounded', () => {
  for (const id of NAMED_PHASE4_IDS) {
    const shell = measureInteriorShell(id);
    const p = portalFor(id);
    assert.equal(p.face, shell.face, `${id} portal on the sign face`);
    assert.equal(p.width, 3);
    assert.equal(p.height, 4);
    const local = worldToLocal(p.x, p.z, shell);
    if (p.face === 0) assert.ok(approx(local.z, -(shell.d / 2 + 0.28), 0.01), `${id} proud -z`);
    if (p.face === 1) assert.ok(approx(local.z, shell.d / 2 + 0.28, 0.01), `${id} proud +z`);
    if (p.face === 2) assert.ok(approx(local.x, -(shell.w / 2 + 0.28), 0.01), `${id} proud -x`);
    if (p.face === 3) assert.ok(approx(local.x, shell.w / 2 + 0.28, 0.01), `${id} proud +x`);
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(id, raw);
    assert.ok(approx(groundYAt(land.x, land.z, 0, interiorLayout(id), {}), 0), `${id} entry landing grounded`);
    const e = exitPortalFor(id);
    assert.equal(e.gapHeight, 4, `${id} exit gap`);
    if (p.face === 0) { assert.equal(e.axis, 'z'); assert.ok(e.localZ > 0, `${id} exit opposite`); }
    if (p.face === 1) { assert.equal(e.axis, 'z'); assert.ok(e.localZ < 0, `${id} exit opposite`); }
    if (p.face === 2) { assert.equal(e.axis, 'x'); assert.ok(e.localX > 0, `${id} exit opposite`); }
    if (p.face === 3) { assert.equal(e.axis, 'x'); assert.ok(e.localX < 0, `${id} exit opposite`); }
    const rp = roofPortalFor(id);
    assert.ok(rp && approx(rp.y, shell.h, 0.01), `${id} roof portal at shell height`);
  }
});

test('Phase 4 named walks: entry -> both side rooms -> exit, on foot, every building', () => {
  for (const id of NAMED_PHASE4_IDS) {
    const layout = interiorLayout(id);
    const shell = measureInteriorShell(id);
    const p = portalFor(id);
    const raw = worldToLocal(p.x - p.normal.x * 0.2, p.z - p.normal.z * 0.2, shell);
    const land = entryLocalPoint(id, raw);
    const entryAxis = shell.face < 2 ? 'z' : 'x';
    const entrySign = shell.face === 0 || shell.face === 2 ? -1 : 1;
    const entryHalf = entryAxis === 'z' ? shell.id / 2 : shell.iw / 2;
    const mE = (4 + entryHalf) / 2;
    const at = (side, cross) => (entryAxis === 'z' ? [side, cross] : [cross, side]);
    let q = { x: land.x, z: land.z, y: 0, vy: 0 };
    const go = (side, cross) => { const [tx, tz] = at(side, cross); q = walk(q, tx, tz, layout); };
    for (const sign of [1, -1]) {
      go(sign * 5, entrySign * mE);
      go(sign * 5, 0);
      go(sign * 7.8, 0);
      const sideCoord = entryAxis === 'z' ? q.x : q.z;
      assert.ok(Math.sign(sideCoord) === sign && Math.abs(sideCoord) > 6.2, `${id} into side room ${sign} (${sideCoord.toFixed(2)})`);
      assert.ok(approx(q.y, 0, 0.05), `${id} side room y=${q.y}`);
      go(sign * 5, 0);
      go(sign * 5, entrySign * mE);
    }
    go(5, entrySign * mE);
    go(5, -entrySign * mE);
    go(0, -entrySign * mE);
    go(0, -entrySign * (entryHalf + 1));
    const crossCoord = entryAxis === 'z' ? q.z : q.x;
    assert.ok(-entrySign * crossCoord > entryHalf - 0.7, `${id} through the exit gap`);
    assert.ok(approx(q.y, 0, 0.05), `${id} exit y=${q.y}`);
    assert.ok(q.grounded, `${id} grounded at exit`);
  }
});

test('Phase 4 named walks: core climb to the first generic floor above the grand space', () => {
  for (const id of NAMED_PHASE4_IDS) {
    const layout = interiorLayout(id);
    const grandH = NAMED_PHASE4[id].grandH;
    const targetY = grandH + 4;
    const f0 = layout.flights.find((f) => f.y0 === 0);
    const shaftX = (f0.x0 + f0.x1) / 2;
    let q = { x: shaftX, z: f0.z0, y: 0, vy: 0 };
    const nFlights = targetY / 4;
    for (let i = 0; i < nFlights; i++) {
      const f = layout.flights[29 + i];
      q = walk(q, shaftX, f.z1, layout);
    }
    assert.ok(approx(q.y, targetY, 0.15), `${id} first generic floor y=${q.y} (target ${targetY})`);
    // Out of the core on the opening side for that stop.
    const stopIndex = (targetY + 116) / 4;
    const outZ = stopIndex % 2 === 1 ? 5 : -5;
    q = walk(q, shaftX, outZ, layout);
    assert.ok(Math.abs(q.z) > 4, `${id} out of the core z=${q.z}`);
    assert.ok(approx(q.y, targetY, 0.05), `${id} generic floor y=${q.y}`);
    assert.ok(q.grounded, `${id} grounded on generic floor`);
  }
});

test('Wallace creche: room inside Wallace HQ, all 7 graphics worn, walkable', () => {
  const layout = interiorLayout('wallace-hq');
  assert.ok(layout.rooms.some((r) => r.id === 'creche'), 'creche room exists');
  const worn = new Set(layout.meshes.map((m) => m.promptId));
  for (const row of WRAP_PLAN['wallace-hq-creche']) {
    assert.ok(worn.has(row.promptId), `creche wears ${row.promptId}`);
  }
  const crecheMeshes = layout.meshes.filter((m) => m.id.startsWith('creche-'));
  assert.ok(crecheMeshes.length >= 12, `creche meshes ${crecheMeshes.length}`);
  assert.ok(crecheMeshes.filter((m) => m.promptId).every((m) => m.catalogId), 'creche graphics lit');
  assert.equal(sealCheck('wallace-hq').ok, true, 'Wallace seal still green with the creche');
  let q = { x: 10, z: 0, y: 0, vy: 0 };
  q = walk(q, 19, -17.5, layout);
  q = walk(q, 23, -17.5, layout);
  assert.ok(q.x > 21.5, `inside the creche x=${q.x}`);
  assert.ok(approx(q.y, 0.05, 0.05), `creche floor y=${q.y}`);
  q = walk(q, 24.7, -12, layout);
  assert.ok(q.z > -14, `creche south end z=${q.z}`);
});

test('Phase 4 named open calls stay open: no Olwen bed, no Vault in gold-city-b10', () => {
  const olwen = interiorLayout('gold-city-b36');
  assert.equal(olwen.meshes.some((m) => m.id.includes('bed') || (m.promptId || '').includes('shared-bed')), false, 'Q7: shared bed not built');
  const stelline = interiorLayout('gold-city-b10');
  assert.equal(stelline.meshes.some((m) => m.id.startsWith('cabinet-') || m.id.startsWith('maker-')), false, 'no Memory Vault furniture in gold-city-b10');
  assert.equal(INTERIOR_REGISTRY['ana-stelline-lab'].status, 'built', 'the Vault pocket stays as built');
});

// --- Umbrella Corp interiors (zombies button trigger) -------------------------

test('Umbrella: one enterable interior per city, lobby -> lift -> top-floor desk button', async () => {
  const { umbrellaSites, UMBRELLA_DESK, UMBRELLA_TOP_FLOOR_Y } = await import('../lib/blade-runner/zombies.js');
  const { collideBuildings3D } = await import('../lib/blade-runner/world.js');
  for (const site of umbrellaSites()) {
    const entry = INTERIOR_REGISTRY[site.id];
    assert.ok(entry && entry.status === 'built' && entry.poi === true, site.id);
    assert.equal(entry.city, site.city);
    const shell = measureInteriorShell(site.id);
    assert.equal(shell.w, 28); assert.equal(shell.h, 90);
    assert.equal(shell.topFloorY, UMBRELLA_TOP_FLOOR_Y);
    // Portal on the site threshold, normal toward the city centre;
    // walking at the door crosses it before collision pins the walker.
    const portal = portalFor(site.id);
    assert.ok(Math.abs(portal.normal.x - site.portal.dirX) < 0.01);
    assert.ok(Math.abs(portal.normal.z - site.portal.dirZ) < 0.01);
    const box = {
      x: site.x, z: site.z, w: site.w, d: site.d, h: site.h,
      rot: Math.atan2(site.portal.dirX, site.portal.dirZ),
    };
    let prev = { x: site.x + site.portal.dirX * 30, z: site.z + site.portal.dirZ * 30 };
    let entered = false;
    for (let i = 0; i < 600 && !entered; i++) {
      const nx = prev.x - site.portal.dirX * 0.07;
      const nz = prev.z - site.portal.dirZ * 0.07;
      if (portalCrossing(prev, { x: nx, z: nz }, portal) === 'enter') entered = true;
      prev = collideBuildings3D(nx, 0, nz, [box]);
    }
    assert.equal(entered, true, `${site.id} door reachable on foot`);
    assert.equal(roofPortalFor(site.id), null, 'no roof shortcut past the escape');
    // Layout: fit gate, express lift ground<->top, desk + red button.
    assert.equal(fitCheck(site.id).ok, true, `${site.id} fit`);
    const layout = interiorLayout(site.id);
    assert.equal(layout.lifts.length, 1);
    assert.deepEqual(layout.lifts[0].stops, [0, UMBRELLA_TOP_FLOOR_Y]);
    const desk = layout.meshes.find((m) => m.id === 'executive-desk');
    const button = layout.meshes.find((m) => m.id === 'big-red-button');
    assert.ok(desk && button, 'desk + big red button built');
    assert.ok(Math.abs((desk.box.minX + desk.box.maxX) / 2 - UMBRELLA_DESK.x) < 0.01);
    assert.ok(button.box.minY > desk.box.maxY - 0.01, 'button sits on the desk');
    assert.equal(button.tint, '#ff2a1e');
    // Ground under the desk approach on the top floor; lobby floor too.
    assert.equal(groundYAt(0, UMBRELLA_DESK.z + 2.5, UMBRELLA_TOP_FLOOR_Y, layout), UMBRELLA_TOP_FLOOR_Y);
    assert.equal(groundYAt(0, 10, 0, layout), 0);
    // Exit is the same street door (escape route), gap in the south liner.
    const exit = exitPortalFor(site.id);
    assert.equal(exit.axis, 'z');
    assert.ok(exit.localZ > 0, 'exit on the entry wall');
    assert.equal(exitPortalCrossing({ x: 0, z: 12 }, { x: 0, z: 14 }, exit, 14), 'exit');
  }
});
