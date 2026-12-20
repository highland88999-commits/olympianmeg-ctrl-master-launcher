// tests/queue-games-wraps.test.mjs — Guillotine Head Chop game,
// Trampoline platform-jump, Maze wraps, universal victory/defeat
// end screen. Pure logic + registry/catalog/package contracts.
// Run: node --test tests/queue-games-wraps.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createHeadGame, HEAD_PHASES, reactionWindow } from '../app/guillotine/headGame.js';
import {
  createGame, step, generateClimb, bounceReach, bounceVelocity, scoreOf, WORLD,
} from '../lib/trampoline/engine.js';
import { buildEndScreen, deriveRewards, REWARD_RATE_FLAGGED } from '../lib/games/end-screen.js';
import { END_WRAPS, endWrapFor, endSurfacesFor } from '../lib/games/end-wraps.js';
import { TRAMPOLINE_WRAPS, trampolineWrapFor } from '../lib/trampoline/wraps.js';
import { LABYRINTH_WRAPS, labyrinthWrapFor, labyrinthStageSurfaces } from '../lib/labyrinth/wraps.js';
import { TEXTURE_DATABASE } from '../lib/textures/catalog.js';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(repo, rel), 'utf8');

// ── Guillotine Head Chop ────────────────────────────────────────────
test('head game: yank in the window escapes with speed points', () => {
  const g = createHeadGame({ rounds: 3, rng: () => 0 }); // min delay
  g.start();
  let events = [];
  for (let i = 0; i < 200 && !events.includes('drop'); i++) events = g.update(0.05);
  assert.equal(g.getState().phase, HEAD_PHASES.FALLING);
  assert.equal(g.yank(), 'escaped');
  const st = g.getState();
  assert.equal(st.escapes, 1);
  assert.ok(st.score >= 190, `fast yank should score high, got ${st.score}`);
  assert.ok(st.fastestYank != null && st.fastestYank < 0.1);
});

test('head game: too slow = chopped, then respawns into next round', () => {
  const g = createHeadGame({ rounds: 3, rng: () => 0 });
  g.start();
  let sawChopped = false;
  let sawRespawn = false;
  for (let i = 0; i < 400; i++) {
    const events = g.update(0.05);
    if (events.includes('chopped')) sawChopped = true;
    if (events.includes('respawned')) sawRespawn = true;
    if (g.getState().phase === HEAD_PHASES.READY && g.getState().round === 2) break;
  }
  assert.ok(sawChopped && sawRespawn);
  const st = g.getState();
  assert.equal(st.chops, 1);
  assert.equal(st.score, 25); // bravery points only
  assert.equal(st.round, 2);
});

test('head game: early yank flinches, same round retries, streak lost', () => {
  const g = createHeadGame({ rounds: 3, rng: () => 0.9 });
  g.start();
  assert.equal(g.yank(), 'flinched');
  for (let i = 0; i < 100 && g.getState().phase !== HEAD_PHASES.READY; i++) g.update(0.05);
  assert.equal(g.getState().round, 1);
  assert.equal(g.getState().flinches, 1);
  assert.equal(g.getState().score, 0);
});

test('head game: full run ends, outcome by escapes, window shrinks', () => {
  assert.ok(reactionWindow(1) > reactionWindow(10));
  const g = createHeadGame({ rounds: 2, rng: () => 0 });
  for (let r = 0; r < 2; r++) {
    g.start();
    let events = [];
    for (let i = 0; i < 200 && !events.includes('drop'); i++) events = g.update(0.05);
    g.yank();
    for (let i = 0; i < 100 && ![HEAD_PHASES.READY, HEAD_PHASES.DONE].includes(g.getState().phase); i++) {
      g.update(0.05);
    }
  }
  assert.equal(g.getState().phase, HEAD_PHASES.DONE);
  assert.equal(g.outcome(), 'victory');
});

// ── Trampoline engine ───────────────────────────────────────────────
test('trampoline: climb is provably reachable, gaps under platform reach', () => {
  for (const seed of [1, 7, 42, 99]) {
    const { platforms, goalY } = generateClimb(seed);
    assert.ok(platforms.at(-1).y >= goalY);
    for (let i = 1; i < platforms.length; i++) {
      const gap = platforms[i].y - platforms[i - 1].y;
      assert.ok(gap < bounceReach('platform-wood'), `seed ${seed} gap ${gap}`);
      assert.ok(gap > 0);
    }
  }
});

test('trampoline: bounce kinds ordered, ground bounce loops, score real', () => {
  assert.ok(bounceVelocity('spring') > bounceVelocity('gold'));
  assert.ok(bounceVelocity('gold') > bounceVelocity('trampoline'));
  assert.ok(bounceVelocity('trampoline') > bounceVelocity('platform-wood'));
  const g = createGame(7);
  for (let i = 0; i < 600; i++) step(g, 1 / 60, {});
  assert.equal(g.phase, 'playing'); // idle on the ground trampoline
  assert.ok(g.bounces >= 3);
  assert.equal(scoreOf(g), Math.floor(g.peakY) + g.starsCollected * 25);
});

test('trampoline: sky gate victory and fall defeat both reachable', () => {
  const win = createGame(3);
  win.player.y = WORLD.goalHeight - 1;
  win.player.vy = 30;
  win.peakY = WORLD.goalHeight - 1;
  let events = [];
  for (let i = 0; i < 120 && win.phase === 'playing'; i++) events.push(...step(win, 1 / 60, {}));
  assert.equal(win.phase, 'victory');
  assert.ok(events.includes('victory'));

  const lose = createGame(3);
  lose.peakY = 120;
  lose.player.y = 120 - WORLD.fallLimit - 5;
  lose.player.vy = -10;
  step(lose, 1 / 60, {});
  assert.equal(lose.phase, 'defeat');
});

test('trampoline: steering wraps around the sides (no barriers)', () => {
  const g = createGame(5);
  g.player.x = 0.2;
  g.player.vx = -14;
  g.player.y = 50;
  g.player.vy = 0;
  step(g, 1 / 30, { left: true });
  assert.ok(g.player.x > WORLD.width - 2, `wrapped to ${g.player.x}`);
});

// ── End screen logic ────────────────────────────────────────────────
test('end screen: rewards derived, flagged, never granted by default', () => {
  const end = buildEndScreen({ outcome: 'victory', score: 180, actions: [] });
  assert.equal(end.rewards.length, 1);
  assert.equal(end.rewards[0].amount, 180);
  assert.equal(end.rewards[0].granted, false);
  assert.equal(end.rewards[0].status, 'derived-preview');
  assert.equal(end.hasPreviewRewards, true);
  assert.equal(REWARD_RATE_FLAGGED.flagged, true);
  // Cap holds; defeat previews nothing.
  assert.equal(deriveRewards({ outcome: 'victory', score: 99999 })[0].amount,
    REWARD_RATE_FLAGGED.goldCapPerRun);
  assert.deepEqual(deriveRewards({ outcome: 'defeat', score: 500 }), []);
});

test('end screen: fake grants are re-flagged, real stats only, honest actions', () => {
  const end = buildEndScreen({
    outcome: 'defeat',
    stats: [
      { label: 'Moves', value: 42 },
      { label: 'Fake', value: NaN },
      { label: '', value: 1 },
      { label: 'Empty', value: null },
    ],
    rewards: [{ label: 'Gold', amount: 50, granted: true }], // no status proof
    actions: [
      { id: 'again', label: 'Again', onSelect: true },
      { id: 'share', label: 'Share' },
      { id: 'home', label: 'Worlds', href: '/' },
    ],
  });
  assert.deepEqual(end.stats, [{ label: 'Moves', value: '42' }]);
  assert.equal(end.rewards[0].granted, false);
  // Handler-less actions are hidden, never rendered dead.
  assert.equal(end.actions.find((a) => a.id === 'share'), undefined);
  assert.ok(end.actions.find((a) => a.id === 'again'), 'onSelect:true action kept');
  assert.ok(end.actions.find((a) => a.id === 'home'), 'href action kept');
  assert.equal(end.actions.filter((a) => a.primary).length, 1);
  assert.equal(end.title, 'DEFEAT');
});

// ── Wrap registries vs catalog ──────────────────────────────────────
const REGISTRIES = [
  ['end', END_WRAPS, endWrapFor],
  ['trampoline', TRAMPOLINE_WRAPS, trampolineWrapFor],
  ['labyrinth', LABYRINTH_WRAPS, labyrinthWrapFor],
];

test('wraps: existing entries match the catalog exactly and files exist', () => {
  for (const [name, registry] of REGISTRIES) {
    for (const [id, wrap] of Object.entries(registry)) {
      assert.ok(wrap.fallback && wrap.fallback !== '#ffffff', `${name}/${id} fallback`);
      assert.ok(!/ff00ff|magenta/i.test(wrap.fallback), `${name}/${id} no magenta`);
      if (wrap.status === 'existing') {
        const entry = TEXTURE_DATABASE.find((t) => t.id === wrap.catalogId);
        assert.ok(entry, `${name}/${id} catalogId ${wrap.catalogId} in catalog`);
        assert.equal(wrap.path, entry.file, `${name}/${id} path matches catalog`);
        assert.ok(fs.existsSync(path.join(repo, 'public', wrap.path)), `${name}/${id} file on disk`);
      } else {
        assert.match(wrap.path, /^\/textures\/(end-screen|trampoline|labyrinth)\//, `${name}/${id} delivery path`);
      }
    }
  }
});

test('wraps: unknown surfaces get a safe fallback, stage/outcome maps sane', () => {
  for (const [, , forFn] of REGISTRIES) {
    const w = forFn('nope-not-real');
    assert.ok(w.fallback && w.path === null);
  }
  assert.notEqual(labyrinthStageSurfaces(0).wall, labyrinthStageSurfaces(2).wall);
  assert.notEqual(endSurfacesFor('victory').backdrop, endSurfacesFor('defeat').backdrop);
});

test('packages: CSVs list exactly the missing surfaces, relay present', () => {
  const packs = [
    ['trampoline', TRAMPOLINE_WRAPS, 'trampoline-graphics/trampoline-graphics-map.csv'],
    ['maze', LABYRINTH_WRAPS, 'maze-graphics/maze-graphics-map.csv'],
    ['end-screen', END_WRAPS, 'end-screen-graphics/end-screen-graphics-map.csv'],
  ];
  for (const [name, registry, rel] of packs) {
    const csvPath = path.join(repo, '..', '..', 'your_files', rel);
    if (!fs.existsSync(csvPath)) continue; // package lives outside the repo tree
    const csv = fs.readFileSync(csvPath, 'utf8');
    const missing = Object.entries(registry).filter(([, w]) => w.status === 'missing');
    for (const [id] of missing) assert.ok(csv.includes(id), `${name} csv has ${id}`);
    const relay = fs.readFileSync(path.join(path.dirname(csvPath), 'relay-message.txt'), 'utf8');
    assert.ok(relay.includes('original art only'), `${name} relay rules`);
    assert.ok(relay.includes(String(missing.length)), `${name} relay count`);
  }
});

// ── Wiring (source contracts) ───────────────────────────────────────
test('wiring: all three games end on the universal EndScreen', () => {
  for (const rel of ['app/guillotine/page.jsx', 'app/trampoline/page.jsx', 'app/labyrinth/page.jsx']) {
    const src = read(rel);
    assert.ok(src.includes("from '@/components/games/EndScreen'"), rel);
    assert.ok(src.includes('buildEndScreen'), rel);
  }
});

test('wiring: INFO 7s + circle orbs + press-glow on the game pages', () => {
  for (const rel of ['app/guillotine/page.jsx', 'app/trampoline/page.jsx', 'app/labyrinth/page.jsx']) {
    const src = read(rel);
    assert.ok(src.includes('7000'), `${rel} INFO 7s`);
    assert.ok(src.includes('rounded-full'), `${rel} circle orbs`);
    assert.ok(src.includes('active:shadow'), `${rel} press-glow`);
    assert.ok(src.includes('Fullscreen'), `${rel} fullscreen orb`);
  }
});

test('wiring: maze scene loads wraps mirrored with procedural fallback', () => {
  const src = read('app/labyrinth/scene.js');
  assert.ok(src.includes('labyrinthWrapFor'));
  assert.ok(src.includes('MirroredRepeatWrapping'));
  assert.ok(src.includes('stoneWallTexture')); // painters remain the fallback
  const page = read('app/labyrinth/page.jsx');
  assert.ok(page.includes('stageIndex'));
});

test('wiring: guillotine head mode is playful (stars/respawn, no gore copy)', () => {
  const scene = read('app/guillotine/scene.js');
  assert.ok(scene.includes('triggerChop'));
  assert.ok(scene.includes('respawnHead'));
  assert.ok(scene.includes('burstStars'));
  const page = read('app/guillotine/page.jsx');
  assert.ok(page.includes('HEAD_PHASES'));
  assert.ok(!/blood|gore/i.test(page.replace(/no gore/gi, '')));
});
