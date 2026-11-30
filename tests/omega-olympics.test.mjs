// tests/omega-olympics.test.mjs — Omega Olympia's pins (Merlin, Nov 29, 2026).
//
// The sports complex is renamed Omega Olympia's: the Olympics circles
// are omega symbols in five colours, billboarded to follow the user's
// screen; the island floats in eternal lava with a stone path from the
// spawn to the podium and the portals; it is steamy and hot; falling
// in the lava respawns you at the edge of the stone path. Portal videos
// rest paused and only play when you walk up to them; walking through
// a portal plays its video to the end, then the usual transportation
// system carries you to the sport.
//
// These tests pin the pure helpers in lib/sports/omega.js, the six new
// portal-video keys, the i18n title, and the page's wiring (imports,
// constants, overlays, respawn). The 3D scene itself is covered by the
// headless probe (STATE.md, ~/workspace/omega-olympics/).
// Run: node tests/omega-olympics.test.mjs (from the repo root).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  OMEGA_COLORS,
  OMEGA_SPAWN,
  OMEGA_ISLAND_R,
  OMEGA_PATH_HALF_W,
  OMEGA_PATH_Z0,
  OMEGA_PATH_Z1,
  OMEGA_VIDEO_PLAY_DIST,
  OMEGA_VIDEO_PAUSE_DIST,
  OMEGA_RING_ENTER_DIST,
  OMEGA_REARM_DIST,
  OMEGA_PODIUM_STEPS,
  omegaColorForIndex,
  isOnSafeGround,
  podiumHeight,
} from '../lib/sports/omega.js';
import { PORTAL_VIDEO_KEYS } from '../lib/portal-videos.js';
import { lavaMaps } from '../lib/sports/cgi.js';

describe('omega colours', () => {
  it('are exactly the five Merlin ordered (gold, silver, deep blood red, ocean blue, magenta)', () => {
    assert.deepEqual(OMEGA_COLORS, ['#ffd700', '#c0c0c0', '#8b0000', '#006994', '#ff00ff']);
  });
  it('cycle in order across the portals', () => {
    const cycle = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => omegaColorForIndex(i));
    assert.deepEqual(cycle, [
      '#ffd700', '#c0c0c0', '#8b0000', '#006994', '#ff00ff',
      '#ffd700', '#c0c0c0', '#8b0000', '#006994', '#ff00ff',
      '#ffd700', '#c0c0c0',
    ]);
  });
  it('negative and out-of-range indexes still land on a colour', () => {
    assert.equal(omegaColorForIndex(-1), '#ff00ff');
    assert.equal(omegaColorForIndex(12), '#8b0000');
  });
});

describe('safe ground (island + stone path; everything else is lava)', () => {
  it('the island disc is safe to its edge', () => {
    assert.equal(isOnSafeGround(0, 0), true);
    assert.equal(isOnSafeGround(0, 20), true);
    assert.equal(isOnSafeGround(39, 0), true);
    assert.equal(isOnSafeGround(0, -39), true);
    assert.equal(isOnSafeGround(41, 0), false);
    assert.equal(isOnSafeGround(0, -41), false);
  });
  it('the stone path is safe from the island edge to the spawn clearing', () => {
    assert.equal(isOnSafeGround(0, 50), true);
    assert.equal(isOnSafeGround(3, 50), true);
    assert.equal(isOnSafeGround(-3.4, 60), true);
    assert.equal(isOnSafeGround(0, 38), true);
    assert.equal(isOnSafeGround(0, 63), true);
    assert.equal(isOnSafeGround(0, 64), true);
    assert.equal(isOnSafeGround(0, 65), false);
    assert.equal(isOnSafeGround(4, 50), false);
    assert.equal(isOnSafeGround(-4, 50), false);
  });
  it('the lava ring between island and path is not safe', () => {
    assert.equal(isOnSafeGround(10, 50), false);
    assert.equal(isOnSafeGround(-10, 45), false);
    assert.equal(isOnSafeGround(30, 30), false);
  });
  it('the spawn itself is safe ground', () => {
    assert.equal(isOnSafeGround(OMEGA_SPAWN.x, OMEGA_SPAWN.z), true);
    assert.deepEqual(OMEGA_SPAWN, { x: 0, z: 62, yaw: 0 });
  });
  it('island and path constants match the page geometry', () => {
    assert.equal(OMEGA_ISLAND_R, 40);
    assert.equal(OMEGA_PATH_HALF_W, 3.5);
    assert.equal(OMEGA_PATH_Z0, 38);
    assert.equal(OMEGA_PATH_Z1, 64);
  });
});

describe('podium steps', () => {
  it('rise in three tiers under the trophy', () => {
    assert.deepEqual(OMEGA_PODIUM_STEPS, [
      { r: 5.5, h: 0.3 },
      { r: 4.0, h: 0.6 },
      { r: 2.6, h: 0.9 },
    ]);
  });
  it('podiumHeight follows the tiers', () => {
    assert.equal(podiumHeight(0, 0), 0.9);
    assert.equal(podiumHeight(2.5, 0), 0.9);
    assert.equal(podiumHeight(3, 0), 0.6);
    assert.equal(podiumHeight(4.5, 0), 0.3);
    assert.equal(podiumHeight(5.6, 0), 0);
    assert.equal(podiumHeight(6, 0), 0);
    assert.equal(podiumHeight(0, 20), 0);
  });
});

describe('proximity distances', () => {
  it('play inside 10 m, pause past 12 m, enter inside 2.2 m, re-arm past 4 m', () => {
    assert.equal(OMEGA_VIDEO_PLAY_DIST, 10);
    assert.equal(OMEGA_VIDEO_PAUSE_DIST, 12);
    assert.equal(OMEGA_RING_ENTER_DIST, 2.2);
    assert.equal(OMEGA_REARM_DIST, 4);
    assert.ok(OMEGA_VIDEO_PAUSE_DIST > OMEGA_VIDEO_PLAY_DIST, 'hysteresis: pause is further out than play');
    assert.ok(OMEGA_REARM_DIST > OMEGA_RING_ENTER_DIST, 're-arm is further out than enter');
  });
});

describe('portal videos', () => {
  it('the six new sports have portal-video keys (their videos ship this round)', () => {
    for (const key of ['baseball', 'boxing', 'cricket', 'golf', 'handball', 'rugby-league']) {
      assert.ok(PORTAL_VIDEO_KEYS.includes(key), `${key} has a portal-video key`);
    }
  });
  it('the new keys sit in alphabetical position in the list', () => {
    const idx = (k) => PORTAL_VIDEO_KEYS.indexOf(k);
    assert.ok(idx('air-hockey') < idx('baseball') && idx('baseball') < idx('boxing') && idx('boxing') < idx('cricket'));
    assert.ok(idx('dodgeball') < idx('golf') && idx('golf') < idx('handball'));
    assert.ok(idx('run-it-straight') < idx('rugby-league'));
  });
  it('the six new video files exist in the tree', () => {
    for (const key of ['baseball', 'boxing', 'cricket', 'golf', 'handball', 'rugby-league']) {
      const buf = readFileSync(new URL(`../public/videos/portals/${key}.mp4`, import.meta.url));
      assert.ok(buf.length > 1_000_000, `${key}.mp4 is a real video file (${buf.length} B)`);
      assert.equal(buf.subarray(4, 8).toString('ascii'), 'ftyp', `${key}.mp4 starts with an ftyp box`);
    }
  });
});

describe('lava coat', () => {
  it('lavaMaps is deterministic and differs by seed', () => {
    const a = lavaMaps(42);
    const b = lavaMaps(42);
    const c = lavaMaps(43);
    const bytes = (t) => Buffer.from(t.image.data.buffer, t.image.data.byteOffset, t.image.data.byteLength);
    assert.ok(bytes(a.map).equals(bytes(b.map)), 'same seed, same lava');
    assert.ok(!bytes(a.map).equals(bytes(c.map)), 'different seed, different lava');
  });
});

describe('i18n', () => {
  it('the complex is named Omega Olympia\'s in English', () => {
    const en = JSON.parse(readFileSync(new URL('../lib/i18n/locales/en.json', import.meta.url), 'utf8'));
    assert.equal(en['sat.sports-complex.title'], "Omega Olympia's");
    assert.ok(en['sat.sports-complex.subtitle'].length > 10, 'subtitle is a real sentence');
    assert.ok(en['sat.sports-complex.subtitle'].includes('lava'), 'subtitle names the lava');
  });
});

describe('page wiring', () => {
  const src = readFileSync(new URL('../app/sports-complex/page.jsx', import.meta.url), 'utf8');
  const audioSrc = readFileSync(new URL('../app/sports-complex/audio.js', import.meta.url), 'utf8');
  it('imports the omega helpers, the lava audio and both transport overlays', () => {
    for (const name of ['omegaColorForIndex', 'isOnSafeGround', 'podiumHeight', 'OMEGA_SPAWN', 'createLavaAudio', 'PortalSuckOverlay', 'PortalEnterOverlay', 'lavaMaps']) {
      assert.ok(src.includes(name), `page wires ${name}`);
    }
  });
  it('spawns on the stone path facing the podium, not in the plaza', () => {
    assert.ok(src.includes('const SPAWN = OMEGA_SPAWN'), 'spawn comes from the omega module');
    assert.ok(!src.includes('x: 0, z: 24, yaw: 0'), 'the old plaza spawn is gone');
  });
  it('the lava fall respawns at the path edge with a toast and a splash', () => {
    assert.ok(src.includes('walker.pos.x = SPAWN.x'), 'respawn resets x to the spawn');
    assert.ok(src.includes('walker.pos.z = SPAWN.z'), 'respawn resets z to the spawn');
    assert.ok(src.includes('The lava claims you'), 'respawn tells the walker what happened');
    assert.ok(src.includes('lavaAudio.splash()'), 'respawn splashes');
  });
  it('the lava audio follows the research recipe (quiet bed, glug, crack)', () => {
    assert.ok(audioSrc.includes('createLavaAudio'), 'the factory is exported');
    assert.ok(audioSrc.includes('isFxEnabled'), 'the master FX switch is honored');
    assert.ok(audioSrc.includes('splash'), 'a lava-fall splash exists');
    assert.ok(audioSrc.includes('start') && audioSrc.includes('stop') && audioSrc.includes('dispose'), 'the lifecycle is complete');
    assert.ok(audioSrc.includes('120') && audioSrc.includes('60'), 'the glug sweeps ~120 Hz down to ~60 Hz');
    assert.ok(audioSrc.includes('800') || audioSrc.includes('1400'), 'the crack sits in the mid frequencies');
  });
});
