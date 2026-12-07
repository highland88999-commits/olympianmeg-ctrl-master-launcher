// tests/blade-runner-terrain.test.mjs — BLADE RUNNER ground texture (Merlin, Dec 6, 2026).
// Terrain part of the Blade Runner Enhancement round: the 22 s phone video
// proves the ground reads as a pure black void below the skyline. The fix
// is texture — wet asphalt streets in the cities (lane dashes, crosswalks,
// drains, curb edges, puddle stains, neon streaks, plaza + station paving)
// and a tileable cracked-earth wasteland between them (cracks, ash drifts,
// scorch, rubble speckle) with scorch/ash discs around the ruins.
// Textures are deterministic per seed: lib/blade-runner/terrain.js builds
// the data + draw lists, app/blade-runner/world3d.js only executes them.
// Run: node --test tests/blade-runner-terrain.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BLADE_RUNNER_SEED,
  BUILDING_GRID_SPACING,
  CITIES,
  PLAZA_RADIUS,
  RUIN_TYPES,
  SPAWN,
  STATIONS,
  TRAIN_LOOP_OFFSET,
  WORLD_RADIUS,
  cityByKey,
  makeRuins,
} from '../lib/blade-runner/world.js';
import {
  STREET_PHOTO_TILE_METERS,
  STREET_TEXTURE_SIZE,
  STREET_WIDTH,
  TERRAIN_PALETTE,
  WASTE_TILE_METERS,
  WASTE_TILE_REPEAT,
  WASTE_TILE_SIZE,
  distanceToStreetLine,
  cityCanvasToWorld,
  cityWorldToCanvas,
  hexToRgba,
  lightenHex,
  makeRuinGround,
  makeStreetPlan,
  makeTerrain,
  makeWastelandPlan,
  opBBox,
  shiftOp,
  streetDrawList,
  streetGridLines,
  wasteDrawList,
} from '../lib/blade-runner/terrain.js';

const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const terrainSrc = readFileSync('lib/blade-runner/terrain.js', 'utf8');

// --- determinism ------------------------------------------------------------

test('terrain is deterministic per seed, and changes with the seed', () => {
  assert.deepEqual(makeTerrain(), makeTerrain());
  for (const city of CITIES) {
    assert.deepEqual(makeStreetPlan(city), makeStreetPlan(city));
    assert.deepEqual(streetDrawList(city, makeStreetPlan(city)), streetDrawList(city, makeStreetPlan(city)));
  }
  assert.deepEqual(makeWastelandPlan(), makeWastelandPlan());
  assert.deepEqual(wasteDrawList(makeWastelandPlan()), wasteDrawList(makeWastelandPlan()));
  assert.deepEqual(makeRuinGround(makeRuins()), makeRuinGround(makeRuins()));
  // A different seed is a different ground.
  assert.notDeepEqual(makeStreetPlan(CITIES[0], 'OTHER-SEED'), makeStreetPlan(CITIES[0]));
  assert.notDeepEqual(makeWastelandPlan('OTHER-SEED'), makeWastelandPlan());
});

// --- street grid: on the building grid --------------------------------------

test('streets run on the 34 m building grid', () => {
  for (const city of CITIES) {
    const lines = streetGridLines(city);
    assert.equal(lines.length, 17, `${city.key}: -8..8`);
    for (const k of lines) {
      assert.ok(Number.isInteger(k), 'grid lines are whole cells');
      assert.ok(Math.abs(k * BUILDING_GRID_SPACING) <= city.radius + 60, 'inside the paved disc');
    }
    const plan = makeStreetPlan(city);
    assert.equal(plan.streetWidth, STREET_WIDTH);
    assert.ok(plan.streetWidth >= 10, 'wide enough to read as a street at eye level');
    assert.equal(plan.discR, city.radius + 60, 'texture covers the whole ground circle');
  }
});

test('spawn stands on the station forecourt, with a crosswalk underfoot', () => {
  const teal = cityByKey('teal-city');
  // Spawn is the Teal City station: 305 m east of the centre, on the
  // station avenue (z = cz) and on the station ring (r = 305).
  assert.ok(distanceToStreetLine(SPAWN.z, teal.cz) <= STREET_WIDTH / 2, 'spawn sits on the station avenue');
  assert.ok(
    Math.abs(Math.hypot(SPAWN.x - teal.cx, SPAWN.z - teal.cz) - (teal.radius + TRAIN_LOOP_OFFSET)) < 1e-9,
    'spawn sits on the station ring',
  );
  const plan = makeStreetPlan(teal);
  // The station crosswalk is at the station itself — underfoot on arrival.
  assert.ok(plan.stationCrosswalk, 'a crosswalk at the station');
  assert.ok(
    Math.hypot(plan.stationCrosswalk.x - SPAWN.x, plan.stationCrosswalk.z - SPAWN.z) < 12,
    'station crosswalk within 12 m of spawn',
  );
  // The nearest avenue crosswalk is one block west, in the first paint.
  const nearest = plan.crosswalks.reduce((best, cw) => {
    const d = Math.hypot(cw.x - SPAWN.x, cw.z - SPAWN.z);
    return d < best ? d : best;
  }, Infinity);
  assert.ok(nearest < 80, `an avenue crosswalk within 80 m of spawn (nearest ${nearest.toFixed(1)} m)`);
  // The station ring + pad are in the texture at the spawn.
  assert.equal(plan.stationRing.r, teal.radius + TRAIN_LOOP_OFFSET, 'station ring under the train loop');
  const station = STATIONS.find((s) => s.city === 'teal-city');
  assert.ok(Math.hypot(plan.station.x - station.x, plan.station.z - station.z) < 1e-9, 'station pad in the plan');
  assert.ok(Math.hypot(SPAWN.x - station.x, SPAWN.z - station.z) < 20, 'spawn sits on the station pad');
});

// --- street detail: crosswalks, drains, cracks, stains, streaks ------------

test('street detail lives in the city, outside the open plaza', () => {
  for (const city of CITIES) {
    const plan = makeStreetPlan(city);
    assert.ok(plan.crosswalks.length >= 30, `${city.key}: crosswalks on the avenues + scatter`);
    for (const cw of plan.crosswalks) {
      assert.ok(Math.hypot(cw.x - city.cx, cw.z - city.cz) >= PLAZA_RADIUS + 8, 'no crosswalk inside the plaza');
      assert.ok(Math.hypot(cw.x - city.cx, cw.z - city.cz) <= city.radius + 60, 'crosswalk on the paved disc');
    }
    assert.equal(plan.drains.length, 10, 'storm drains');
    for (const d of plan.drains) {
      assert.ok(Math.hypot(d.x - city.cx, d.z - city.cz) <= city.radius + 60, 'drain on the paved disc');
    }
    assert.ok(plan.cracks.length >= 8, 'cracked asphalt');
    for (const crack of plan.cracks) {
      assert.ok(crack.pts.length > 1, 'a crack is a line, not a dot');
      for (const [x, z] of crack.pts) {
        assert.ok(Math.hypot(x - city.cx, z - city.cz) <= city.radius, 'crack inside the city');
      }
    }
    assert.equal(plan.puddleStains.length, 24, 'wet patches for the neon puddles');
    assert.equal(plan.neonStreaks.length, 18, 'neon reflections in the wet asphalt');
    for (const streak of plan.neonStreaks) {
      assert.ok(city.neon.includes(streak.color), 'streaks use the city neon only');
      assert.ok(streak.alpha >= 0.1 && streak.alpha <= 0.3, 'faint, not painted light');
      assert.ok(Math.hypot(streak.x - city.cx, streak.z - city.cz) <= city.radius, 'streaks in the dense city');
    }
    assert.equal(plan.mottle.length, 40, 'large-scale asphalt variation');
    assert.equal(plan.plaza.r, PLAZA_RADIUS, 'plaza paving covers the open centre');
    assert.equal(plan.blend.from, city.radius, 'blend starts at the city edge');
    assert.equal(plan.blend.to, city.radius + 60, 'blend ends at the disc edge');
  }
});

// --- mapping: world <-> canvas is a plain linear map, no mirror ------------

test('city world-to-canvas mapping round-trips and is linear', () => {
  for (const city of CITIES) {
    const size = STREET_TEXTURE_SIZE;
    const centre = cityWorldToCanvas(city, city.cx, city.cz, size);
    assert.ok(Math.abs(centre.x - size / 2) < 1e-9 && Math.abs(centre.y - size / 2) < 1e-9, 'centre maps to canvas centre');
    // Edge: a point one disc-radius east lands on the right canvas edge.
    const east = cityWorldToCanvas(city, city.cx + city.radius + 60, city.cz, size);
    assert.ok(Math.abs(east.x - size) < 1e-9, 'east edge maps to the right canvas edge');
    assert.ok(Math.abs(east.y - size / 2) < 1e-9, 'east edge stays centred vertically');
    // Round-trip + linearity (midpoint maps to midpoint).
    for (const [x, z] of [[SPAWN.x, SPAWN.z], [city.cx - 120, city.cz + 80], [city.cx + 200, city.cz - 200]]) {
      const p = cityWorldToCanvas(city, x, z, size);
      const back = cityCanvasToWorld(city, p.x, p.y, size);
      assert.ok(Math.abs(back.x - x) < 1e-9 && Math.abs(back.z - z) < 1e-9, 'round-trip is exact');
    }
    const a = cityWorldToCanvas(city, city.cx - 100, city.cz, size);
    const b = cityWorldToCanvas(city, city.cx + 100, city.cz, size);
    const mid = cityWorldToCanvas(city, city.cx, city.cz, size);
    assert.ok(Math.abs((a.x + b.x) / 2 - mid.x) < 1e-9, 'linear in x');
  }
});

// --- street draw list ---------------------------------------------------------

test('street draw list paints the ground: base, streets, plaza, station', () => {
  const city = CITIES[0];
  const plan = makeStreetPlan(city);
  const ops = streetDrawList(city, plan);
  assert.equal(ops[0].kind, 'fill', 'base fill first');
  assert.equal(ops[0].style, city.ground, 'base is the city ground colour');
  const kinds = new Set(ops.map((o) => o.kind));
  for (const kind of ['fill', 'rect', 'circle', 'ellipse', 'ring', 'line', 'polyline', 'radial']) {
    assert.ok(kinds.has(kind), `draw list uses ${kind}`);
  }
  // Merlin's street photo is the base now: the photo op tiles the
  // asphalt, and the plan's own centre dashes are dropped — the
  // photo carries the gold dashes, so they must not double up.
  // (The old >1000-dash assertion belonged to the painted base.)
  const photoOps = ops.filter((o) => o.kind === 'photo');
  assert.equal(photoOps.length, 1, 'one photo op in the draw list');
  assert.equal(ops[1].kind, 'photo', 'photo op follows the base fill');
  assert.ok(
    Math.abs(photoOps[0].tile - STREET_PHOTO_TILE_METERS * (STREET_TEXTURE_SIZE / (2 * plan.discR))) < 1,
    `photo tile is ${STREET_PHOTO_TILE_METERS} m (${photoOps[0].tile.toFixed(1)} px)`,
  );
  const dashes = ops.filter((o) => o.kind === 'line' && o.style === TERRAIN_PALETTE.laneDash);
  assert.equal(dashes.length, 0, 'no plan dashes where the photo covers');
  // Plaza disc + rings at the canvas centre.
  const centre = cityWorldToCanvas(city, city.cx, city.cz);
  const plazaDisc = ops.find((o) => o.kind === 'circle' && Math.abs(o.x - centre.x) < 1 && Math.abs(o.y - centre.y) < 1);
  assert.ok(plazaDisc, 'plaza paving disc at the centre');
  assert.ok(Math.abs(plazaDisc.r - PLAZA_RADIUS * (STREET_TEXTURE_SIZE / (2 * plan.discR))) < 1, 'plaza disc radius is 48 m');
  // A crosswalk lands within 12 m of spawn in canvas space.
  const spawnPx = cityWorldToCanvas(city, SPAWN.x, SPAWN.z);
  const scale = STREET_TEXTURE_SIZE / (2 * plan.discR);
  const nearSpawn = ops.some((o) => o.kind === 'rect' && o.style === TERRAIN_PALETTE.crosswalk
    && Math.hypot(o.x - spawnPx.x, o.y - spawnPx.y) < 12 * scale);
  assert.ok(nearSpawn, 'crosswalk bars paint within 12 m of spawn');
  // Station ring + pad.
  const ring = ops.find((o) => o.kind === 'ring' && Math.abs(o.r - plan.stationRing.r * scale) < 1);
  assert.ok(ring, 'station ring band under the train loop');
  assert.ok(ops.some((o) => o.kind === 'circle' && o.style === '#33291a'), 'station pad disc');
  // No pure black anywhere in the draw list.
  for (const op of ops) {
    for (const value of Object.values(op)) {
      if (typeof value === 'string') {
        assert.ok(!value.includes('#000000'), `no #000000 in draw list (${value})`);
        assert.ok(!value.startsWith('rgba(0, 0, 0'), `no pure-black rgba in draw list (${value})`);
      }
      if (Array.isArray(value)) {
        for (const [, color] of value) {
          if (typeof color === 'string') assert.ok(!color.includes('#000000'), 'no #000000 in gradient stops');
        }
      }
    }
  }
});

// --- wasteland: tileable cracked earth ---------------------------------------

test('wasteland tile is cracked earth, ash, scorch and rubble — in tile space', () => {
  const plan = makeWastelandPlan();
  assert.equal(plan.tileMeters, WASTE_TILE_METERS);
  assert.equal(plan.size, WASTE_TILE_SIZE);
  assert.equal(WASTE_TILE_REPEAT * WASTE_TILE_METERS, 6000, 'the tile repeats over the whole 6000 m plane');
  assert.ok(plan.cracks.length >= 20, 'a crack network');
  for (const crack of plan.cracks) {
    assert.ok(crack.pts.length > 1, 'a crack is a line');
    assert.ok(crack.pts[0][0] >= 0 && crack.pts[0][0] < 1 && crack.pts[0][1] >= 0 && crack.pts[0][1] < 1, 'cracks start inside the tile');
  }
  assert.ok(plan.ashDrifts.length >= 10, 'ash drifts');
  assert.ok(plan.scorch.length >= 5, 'scorched patches');
  assert.ok(plan.speckle.length >= 200, 'rubble speckle');
  assert.ok(plan.streaks.length >= 10, 'wind-blown ash streaks');
});

test('every wasteland wrap is mirrored in every edge', () => {
  const plan = makeWastelandPlan();
  const ops = wasteDrawList(plan);
  assert.equal(ops[0].kind, 'fill', 'base fill first');
  assert.equal(ops[0].style, TERRAIN_PALETTE.wasteBase, 'base is the tinted ash brown');
  const size = WASTE_TILE_SIZE;
  const margin = 24;
  // Float-tolerant op equality: wrap copies are made by adding/subtracting
  // the tile size, which can flip the last float bit — compare rounded.
  const norm = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));
  const sameOp = (a, b) => norm(a) === norm(b);
  // For every op near an edge, the matching shifted copy must exist.
  let checked = 0;
  for (const op of ops.slice(1)) {
    const bb = opBBox(op);
    const shifts = [];
    if (bb.x0 < margin) shifts.push([size, 0]);
    if (bb.x1 > size - margin) shifts.push([-size, 0]);
    if (bb.y0 < margin) shifts.push([0, size]);
    if (bb.y1 > size - margin) shifts.push([0, -size]);
    if (bb.x0 < margin && bb.y0 < margin) shifts.push([size, size]);
    if (bb.x0 < margin && bb.y1 > size - margin) shifts.push([size, -size]);
    if (bb.x1 > size - margin && bb.y0 < margin) shifts.push([-size, size]);
    if (bb.x1 > size - margin && bb.y1 > size - margin) shifts.push([-size, -size]);
    for (const [dx, dy] of shifts) {
      const copy = shiftOp(op, dx, dy);
      assert.ok(ops.some((o) => sameOp(o, copy)), `wrap copy missing for ${op.kind} near the edge`);
      checked++;
    }
  }
  assert.ok(checked > 0, 'the tile has near-edge ops, so wrapping was exercised');
  // A crack that leaves the right edge re-enters at the left.
  const crackOps = ops.filter((o) => o.kind === 'polyline');
  assert.ok(crackOps.length >= 20, 'crack polylines in the draw list');
  const leaving = crackOps.filter((o) => opBBox(o).x1 > size - margin);
  assert.ok(leaving.length > 0, 'some cracks reach the right edge');
});

// --- ruin ground: scorch + ash around the wrecks ----------------------------

test('ruin ground scorches refineries and hulls, ashes the rubble', () => {
  const ruins = makeRuins();
  const ground = makeRuinGround(ruins);
  const refineries = ruins.filter((r) => r.type === 'dead-refinery' || r.type === 'burnt-hull');
  const others = ruins.filter((r) => r.type !== 'dead-refinery' && r.type !== 'burnt-hull');
  assert.equal(ground.scorch.length, refineries.length, 'one scorch disc per refinery/hull');
  assert.equal(ground.ash.length, others.length, 'one ash drift per other wreck');
  for (const r of ruins) {
    assert.ok(RUIN_TYPES.includes(r.type), 'known wreck type');
  }
  for (const d of ground.scorch) {
    const ruin = refineries.find((r) => r.x === d.x && r.z === d.z);
    assert.ok(ruin, 'scorch sits on its wreck');
    assert.ok(Math.abs(d.r - ruin.w * 0.9) < 1e-9, 'scorch scales with the wreck');
    assert.ok(Math.hypot(d.x, d.z) <= WORLD_RADIUS, 'scorch inside the home region');
  }
  for (const d of ground.ash) {
    assert.ok(Math.hypot(d.x, d.z) <= WORLD_RADIUS, 'ash inside the home region');
    assert.ok(d.rx > d.rz, 'ash drifts are elongated');
  }
});

// --- no pure black, anywhere in the terrain -----------------------------------

test('no pure black in the terrain palette, tones, or sources', () => {
  for (const [name, value] of Object.entries(TERRAIN_PALETTE)) {
    assert.ok(!value.includes('#000000'), `palette ${name}: no #000000`);
    assert.ok(!value.startsWith('rgba(0, 0, 0'), `palette ${name}: no pure-black rgba`);
  }
  assert.ok(!terrainSrc.includes('#000000'), 'terrain.js: no #000000');
  assert.ok(!terrainSrc.includes('0x000000'), 'terrain.js: no 0x000000');
  assert.ok(!terrainSrc.includes('rgba(0, 0, 0'), 'terrain.js: no pure-black rgba');
  // Derived tones stay tinted: lightening/darkening a city ground never
  // reaches black, and the helpers round-trip.
  for (const city of CITIES) {
    for (const f of [-0.5, -0.4, 0.1, 0.14, 0.2]) {
      assert.notEqual(lightenHex(city.ground, f), '#000000', `${city.key} tone ${f} is tinted`);
    }
    assert.equal(hexToRgba('#ff2e88', 0.5), 'rgba(255, 46, 136, 0.5)', 'rgba helper');
  }
  // The wasteland base matches the city blend colour, so the disc edge
  // meets the plain with no seam.
  assert.equal(TERRAIN_PALETTE.wasteBase, makeWastelandPlan().base, 'blend colour = tile base');
});

// --- scene wiring ---------------------------------------------------------------

test('scene paints the ground textures and mounts the ruin ground', () => {
  assert.ok(sceneSrc.includes('paintGroundTexture'), 'canvas painter (Annwn pattern)');
  assert.ok(sceneSrc.includes('streetTexture'), 'per-city street texture');
  assert.ok(sceneSrc.includes('wasteTexture'), 'wasteland tile texture');
  assert.ok(sceneSrc.includes('streetDrawList'), 'street draw list drives the painter');
  assert.ok(sceneSrc.includes('wasteDrawList'), 'wasteland draw list drives the painter');
  assert.ok(sceneSrc.includes('makeStreetPlan'), 'seeded street plan');
  assert.ok(sceneSrc.includes('makeWastelandPlan'), 'seeded wasteland plan');
  assert.ok(sceneSrc.includes('makeRuinGround'), 'ruin scorch/ash data');
  assert.ok(sceneSrc.includes('WastelandGround'), 'ruin ground mounted in the scene');
  assert.ok(sceneSrc.includes('map={'), 'ground materials carry the textures');
  assert.ok(sceneSrc.includes('emissiveMap'), 'street texture also lifts the markings at night');
  // Living light (house rule): the neon puddles breathe with the rain.
  assert.ok(sceneSrc.includes('PUDDLE_BASE_OPACITY'), 'puddle pulse base');
  assert.ok(sceneSrc.includes('PUDDLE_PULSE'), 'puddle pulse amplitude');
  assert.ok(sceneSrc.includes('puddleMatRef'), 'puddle material animated per frame');
  // The wet reflection stays: roughness/metalness unchanged from the base.
  assert.ok(sceneSrc.includes('roughness={0.22}'), 'wasteland stays wet-reflective');
  assert.ok(sceneSrc.includes('roughness={0.18}'), 'city ground stays wet-reflective');
  assert.ok(sceneSrc.includes('from \'@/lib/blade-runner/terrain\''), 'terrain module import');
});
