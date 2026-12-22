// Atlantis paths between all buildings (Merlin, Dec 22 2026):
// connected ring-street + radial-lane grid both modes, every one
// of the 500 units fronts a street with its own frontage path,
// no building on a path, walkable gaps between neighbours and
// back alleys between facing rows, trees off the paths.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layoutCity, modeSpec, pathSpec } from '../lib/atlantis/city.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

for (const mode of ['scaled', 'literal']) {
  const city = layoutCity(mode);
  const spec = modeSpec(mode);
  const paths = pathSpec(mode);
  const literal = mode === 'literal';

  ok(city.paths.streets.length === 8, `${mode}: 8 ring streets`);
  ok(city.paths.spokes === (literal ? 48 : 12), `${mode}: radial lanes`);
  ok(city.paths.frontages.length === 500, `${mode}: frontage path for every unit`);
  // Network spans plaza -> rim and crosses every street: connected.
  ok(city.paths.laneInner <= city.paths.streets[0], `${mode}: lanes reach inner street`);
  ok(city.paths.laneOuter >= city.paths.streets[7], `${mode}: lanes reach outer street`);
  ok(city.paths.streets.every((s) => s > spec.radius * 0.09 && s < spec.radius * 0.95),
    `${mode}: streets inside plaza..rim`);
  // Streets pass through housing AND forest bands (paths everywhere).
  ok(city.paths.streets.some((s) => s / spec.radius > 0.46 && s / spec.radius < 0.62),
    `${mode}: streets through the forest ring`);

  // Every building fronts its street: centre offset = path half +
  // margin + half depth (within jitter), edge clear of the path.
  let minEdgeGap = Infinity;
  city.housing.forEach((h, i) => {
    const centreR = Math.hypot(h.x, h.z);
    const offset = Math.abs(centreR - h.street);
    const want = paths.width / 2 + paths.margin + h.d / 2;
    assert.ok(Math.abs(offset - want) <= paths.jitterRad + 1e-9,
      `${mode}: unit ${i} fronts its street`);
    // Radial corner extent with the small rot jitter.
    const extent = (h.d / 2) * Math.cos(0.05) + (h.w / 2) * Math.sin(0.05);
    minEdgeGap = Math.min(minEdgeGap, offset - extent - paths.width / 2);
    const f = city.paths.frontages[i];
    assert.ok(f.length > 0 && f.width > 0, `${mode}: frontage ${i} has size`);
    const fR = Math.hypot(f.x, f.z);
    assert.ok(Math.abs(fR - (h.street + h.side * (f.length / 2))) < 1e-6,
      `${mode}: frontage ${i} runs door -> street`);
  });
  n += 1;
  ok(minEdgeGap > 0, `${mode}: no building on a path (min edge gap ${minEdgeGap.toFixed(2)} m)`);

  // Walkable gap between neighbours in the same row.
  const rows = new Map();
  for (const h of city.housing) {
    const key = `${h.street}:${h.side}`;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(h);
  }
  let minGap = Infinity;
  for (const row of rows.values()) {
    const sorted = row.map((h) => ({ h, a: Math.atan2(h.z, h.x) }))
      .sort((p, q) => p.a - q.a);
    for (let i = 0; i < sorted.length; i += 1) {
      const cur = sorted[i];
      const nxt = sorted[(i + 1) % sorted.length];
      let da = nxt.a - cur.a;
      if (da <= 0) da += Math.PI * 2;
      const arc = da * cur.h.street;
      // Only true neighbours (selected slots can be strides apart).
      if (arc < paths.pitch * 1.6) {
        minGap = Math.min(minGap, arc - (cur.h.w + nxt.h.w) / 2);
      }
    }
  }
  ok(minGap >= (literal ? 5 : 1.4),
    `${mode}: walkable gap between neighbouring buildings (${minGap.toFixed(2)} m)`);

  // Back alley between facing rows of adjacent streets (scaled
  // model is the tight case): street spacing minus both rows.
  if (!literal) {
    const spacing = city.paths.streets[1] - city.paths.streets[0];
    const alley = spacing - 2 * (paths.width / 2 + paths.margin + paths.building.d[1]);
    ok(alley >= 0.9, `scaled: back alley between rows (${alley.toFixed(2)} m)`);
  }

  // No tree stands on a path.
  const treeClear = paths.width / 2 + (literal ? 4 : 1.4);
  ok(city.trees.every((t) => {
    const r = Math.hypot(t.x, t.z);
    return city.paths.streets.every((s) => Math.abs(r - s) >= treeClear - 1e-9);
  }), `${mode}: trees off the ring streets`);

  // Deterministic.
  ok(JSON.stringify(layoutCity(mode).paths.frontages[7])
    === JSON.stringify(city.paths.frontages[7]), `${mode}: deterministic paths`);
}

// Source guards: scene renders the network, INFO names it.
const scene = readFileSync(new URL('../components/atlantis/AtlantisScene.jsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/atlantis/page.jsx', import.meta.url), 'utf8');
ok(scene.includes('city.paths.streets') && scene.includes('frontMesh')
  && scene.includes('laneMesh'), 'scene renders streets, lanes, frontages');
ok(scene.includes('MirroredRepeatWrapping'), 'path wrap mirrored every edge');
ok(page.includes('Paths run between all buildings'), 'INFO names the paths');

console.log(`atlantis-paths: ${n} checks passed`);
