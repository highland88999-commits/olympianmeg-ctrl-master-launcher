// Hitchhiker's Guide digital photocopier (Merlin Dec 25 2026):
// batches, modes, provenance, capacity cap, manifest.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createWorld, TIERS, mulberry32 } from '../app/hitchhikers-guide/singularity.js';
import {
  COPY_BATCHES,
  COPY_MODES,
  MAX_FIELD_BODIES,
  nextBatch,
  nextMode,
  hueRotate,
  planCopies,
  makeCopies,
  fieldCapacity,
  buildCopyManifest,
} from '../app/hitchhikers-guide/photocopier.js';

let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass += 1; };

// batches step 1 -> 4 -> 12 -> 42 -> 1 (42, obviously)
assert.deepStrictEqual(COPY_BATCHES, [1, 4, 12, 42]); pass += 1;
ok(nextBatch(1) === 4 && nextBatch(42) === 1, 'batch cycles');
ok(nextMode('faithful').id === 'mirror' && nextMode('swarm').id === 'faithful', 'mode cycles');
ok(COPY_MODES.length === 4, 'four copy modes');

// hue rotation actually moves colour, full turn returns home
ok(hueRotate('#ff0000', 120) === '#00ff00', 'red +120 = green');
ok(hueRotate('#ff00ff', 360) === '#ff00ff', 'full turn home');
ok(hueRotate('nope', 90) === 'nope', 'bad colour passes through');

// plan: ring spread, mode transforms
const plan = planCopies({ batch: 12, modeId: 'spectrum' });
ok(plan.length === 12, 'plan count');
ok(new Set(plan.map((p) => p.angle.toFixed(3))).size === 12, 'copies spread, not stacked');
ok(plan[1].hueShift === 30 && plan[0].hueShift === 0, 'spectrum steps the wheel');
ok(planCopies({ batch: 4, modeId: 'mirror' }).every((p) => p.mirror), 'mirror flips every copy');
ok(planCopies({ batch: 42, modeId: 'swarm' }).every((p) => p.scale < 1), 'swarm copies small');
ok(planCopies({ batch: 999 }).length === 12, 'unknown batch falls back to 12');

// make copies: provenance on every copy, safe tangential entry
const world = createWorld(800, 800);
const slab = TIERS.length - 1;
const run = makeCopies(world, { tierIndex: slab, batch: 12, modeId: 'faithful', rng: mulberry32(7) });
ok(run.made === 12 && run.refused === 0, 'batch made');
ok(world.bodies.length === 12 && world.launched === 12, 'copies in field');
ok(run.bodies.every((b) => b.isCopy && b.copyOf === run.originalId), 'provenance: copy of one original');
ok(run.bodies.every((b) => b.copyGeneration === 1 && b.copyMode === 'faithful'), 'generation + mode stamped');
ok(run.bodies.every((b) => Math.hypot(b.x - world.hole.x, b.y - world.hole.y) > world.hole.r * 3),
  'copies enter clear of the horizon, not into the shredder');
const run2 = makeCopies(world, { tierIndex: slab, batch: 4, modeId: 'mirror', rng: mulberry32(8) });
ok(run2.generation === 2 && run2.originalId !== run.originalId, 'second run, new original id');
ok(run2.bodies.every((b) => b.copyMirror), 'mirror run flips');
ok(world.copiesMade === 16, 'running copy count');

// capacity: the scale law — overflow refused honestly, never silent
const full = createWorld(800, 800);
full.bodies = Array.from({ length: MAX_FIELD_BODIES - 5 }, () => ({}));
const capped = makeCopies(full, { tierIndex: 0, batch: 42, modeId: 'swarm', rng: mulberry32(9) });
ok(capped.made === 5 && capped.refused === 37, 'only what fits is made');
ok(full.bodies.length === MAX_FIELD_BODIES, 'field never exceeds cap');
ok(fieldCapacity(full).full === true, 'capacity reads full');
const none = makeCopies(full, { tierIndex: 0, batch: 1, rng: mulberry32(10) });
ok(none.made === 0 && none.refused === 1, 'full field refuses plainly');

// manifest: the paper trail travels
const manifest = buildCopyManifest({
  originalName: 'Data Slab', batch: 42, modeId: 'swarm',
  made: 5, refused: 37, generation: 3, at: '2026-12-25T17:28:00-06:00',
});
ok(manifest.kind === 'olympus-photocopier-manifest', 'manifest kind');
ok(manifest.copiesMade === 5 && manifest.copiesRefusedAtCapacity === 37, 'manifest honest counts');
ok(JSON.parse(JSON.stringify(manifest)).generation === 3, 'manifest serializes');

// page wiring pins
const page = readFileSync(new URL('../app/hitchhikers-guide/page.jsx', import.meta.url), 'utf8');
ok(page.includes('makeCopies') && page.includes('buildCopyManifest'), 'page wires photocopier + manifest');
ok(page.includes('label="Copy"') && page.includes('label="Batch"') && page.includes('label="Mode"'),
  'Copy/Batch/Mode orbs present');
ok(page.includes('Photocopier'), 'readout names the photocopier');
const hole3d = readFileSync(new URL('../app/hitchhikers-guide/hole3d.js', import.meta.url), 'utf8');
ok(hole3d.includes('copyMirror'), 'mirror copies render flipped');

console.log(`hitchhikers-photocopier PASS ${pass}`);
