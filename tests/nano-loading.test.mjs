import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  NANO_DURATION_MS, assemblyProgress, botStateAt, buildPortalSwarm,
  buildSwarm, hubNanoTargets, nanoBotCount, nanoRng, sampleSphere,
} from '../lib/nano-loading.js';

const anchors = {
  earth: [0, -30, -80], earthRadius: 55.6,
  mars: [-236, 109, -238], marsRadius: 45.6,
  sun: [0, 35, -400], sunRadius: 16,
  towers: Array.from({ length: 10 }, (_, i) => [Math.sin(i) * 900, 12, Math.cos(i) * 900]),
};

// Determinism: same seed, same swarm.
const t1 = hubNanoTargets(500, anchors, nanoRng(42));
const t2 = hubNanoTargets(500, anchors, nanoRng(42));
assert.deepEqual(t1, t2);
assert.equal(t1.length, 500);

// Sphere samples sit on the surface.
const rng = nanoRng(7);
for (let i = 0; i < 50; i += 1) {
  const p = sampleSphere([0, 0, 0], 55.6, i, 50, rng);
  assert.ok(Math.abs(Math.hypot(...p) - 55.6) < 0.01, 'on sphere');
}

// Timeline: start → fitted on target → dissolved.
const swarm = buildSwarm(t1, [0, 0, 0], nanoRng(9), 30);
const bot = swarm[0];
assert.deepEqual(botStateAt(bot, 0, NANO_DURATION_MS).pos, bot.start);
const mid = botStateAt(bot, NANO_DURATION_MS * 0.82, NANO_DURATION_MS);
if (mid.fitted) assert.deepEqual(mid.pos, bot.target);
const end = botStateAt(bot, NANO_DURATION_MS, NANO_DURATION_MS);
assert.ok(end.scale < 0.01 && end.alpha <= 0.01, 'dissolved into material');
assert.equal(assemblyProgress(swarm, 0, NANO_DURATION_MS), 0);
assert.ok(assemblyProgress(swarm, NANO_DURATION_MS * 0.85, NANO_DURATION_MS) > 0.5);

// Near geometry fits before far geometry (stagger by distance).
const far = buildSwarm([[900, 0, 0], [5, 0, 0]], [0, 0, 0], nanoRng(3), 30);
assert.ok(far[0].delay > far[1].delay, 'far delayed');
assert.ok(far[1].delay < 0.1, 'near fits first');

// Red/silver mix, red-dominant.
const reds = swarm.filter((b) => b.red).length / swarm.length;
assert.ok(reds > 0.25 && reds < 0.45, `red share ${reds}`);

// Tiny bots, four colours (gold/red/silver/blue).
assert.ok(swarm.every((b) => b.size < 0.4), 'bots are tiny');
for (const k of ['red','silver','gold','blue']) assert.ok(swarm.some((b) => b.kind === k), k);
// Device tiers + reduced-motion fallback.
assert.equal(nanoBotCount({ reducedMotion: true }), 0);
assert.equal(nanoBotCount({ deviceMemory: 2, hardwareConcurrency: 8 }), 350);
assert.equal(nanoBotCount({ deviceMemory: 8, hardwareConcurrency: 8, devicePixelRatio: 2 }), 1200);
assert.equal(nanoBotCount({}), 700);

// Portal swarm: starts on screen edges, targets inside viewport.
const portal = buildPortalSwarm(300, 390, 844, nanoRng(11));
for (const b of portal) {
  assert.ok(b.start[0] <= 0 || b.start[0] >= 390 || b.start[1] <= 0 || b.start[1] >= 844, 'edge start');
  assert.ok(b.target[0] > 0 && b.target[0] < 390 && b.target[1] > 0 && b.target[1] < 844, 'arch target in frame');
}

// Wiring: hub orbit retired, swarm + overlay mounted.
const home = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');
assert.ok(home.includes('<NanoSwarm active={appState === \'hub_intro\'}'));
assert.ok(!home.includes('(Math.PI * 2) / 14'), 'orbit round retired');
const overlay = readFileSync(new URL('../components/concourse/PortalSuckOverlay.jsx', import.meta.url), 'utf8');
assert.ok(overlay.includes('<NanoOverlay />'));

console.log('nano-loading: all assertions pass');
