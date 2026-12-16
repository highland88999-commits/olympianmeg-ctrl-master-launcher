// Jaguar in the den + Lady Liberty wraps/form (Merlin, Dec 16 2026).
// CHECKED first: the Aethelgard den had only two floating eye spheres
// (no jaguar), and Liberty's real wraps sat cataloged-but-unwired
// while her GLB had no UVs at all (flat green cone on his phone).
// These tests pin: the jaguar state machine (idle/prowl/stalk/
// pounce-short/retreat/cooldown), solid collision, the procedural
// rosette coat, Liberty's form (7 crown spikes, folded robe, tablet,
// star fort), UVs on every GLB primitive, and all 7 catalog wraps
// wired with an always-rolling flame.
// Run: node --test tests/jaguar-liberty-wraps.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import {
  JAGUAR_DEN_COLLIDERS,
  JAGUAR_IDLE_SPOT,
  JAGUAR_POUNCE_COOLDOWN_S,
  JAGUAR_WAYPOINTS,
  createJaguarState,
  jaguarCoatTexture,
  resolveJaguarCollision,
  stepJaguar,
} from '../lib/aethelgard/jaguar.js';
import {
  CROWN_SPIKE_COUNT,
  TORCH_CUP,
  buildStatueGlb,
  buildStatueParts,
  genFlutedCylinder,
} from '../app/statue-of-liberty/glb.js';
import { TEXTURE_DATABASE } from '../lib/textures/catalog.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const jaguarSrc = read('../components/aethelgard/Jaguar.jsx');
const landmarksSrc = read('../components/aethelgard/Landmarks.jsx');
const sceneSrc = read('../components/aethelgard/RainforestScene.jsx');
const libertySrc = read('../app/statue-of-liberty/liberty3d.js');

function run(s, seconds, player = null, dt = 1 / 30) {
  const modes = new Set();
  for (let t = 0; t < seconds; t += dt) {
    stepJaguar(s, dt, player);
    modes.add(s.mode);
  }
  return modes;
}

describe('jaguar behaviour', () => {
  it('idles in the den mouth, then prowls the clearing loop', () => {
    const s = createJaguarState();
    assert.equal(s.mode, 'idle');
    assert.deepEqual({ x: s.x, z: s.z }, JAGUAR_IDLE_SPOT);
    const modes = run(s, 40);
    assert.ok(modes.has('prowl'), 'leaves idle and prowls');
    const moved = Math.hypot(s.x - JAGUAR_IDLE_SPOT.x, s.z - JAGUAR_IDLE_SPOT.z);
    assert.ok(moved > 1 || modes.has('retreat'), 'actually travels the loop');
    assert.ok(JAGUAR_WAYPOINTS.length >= 6, 'a real prowl loop, not a shuffle');
  });

  it('orbit/fly (no player) never stalks or pounces', () => {
    const s = createJaguarState();
    const modes = run(s, 90, null);
    assert.ok(!modes.has('stalk') && !modes.has('pounce'));
  });

  it('a close walker triggers stalk crouch, then a pounce that lands short', () => {
    const s = createJaguarState();
    const player = { x: s.x + 3, z: s.z + 6 }; // ~6.7 m away, in the clearing
    let sawStalk = false;
    let maxCrouch = 0;
    let sawPounce = false;
    let maxLeapY = 0;
    let landDist = null;
    for (let t = 0; t < 20; t += 1 / 30) {
      const before = s.mode;
      stepJaguar(s, 1 / 30, player);
      if (s.mode === 'stalk') {
        sawStalk = true;
        maxCrouch = Math.max(maxCrouch, s.crouch);
      }
      if (s.mode === 'pounce') {
        sawPounce = true;
        maxLeapY = Math.max(maxLeapY, s.y);
      }
      if (before === 'pounce' && s.mode === 'recover') {
        landDist = Math.hypot(player.x - s.x, player.z - s.z);
      }
      if (landDist !== null) break;
    }
    assert.ok(sawStalk, 'stalks first');
    assert.ok(maxCrouch > 0.5, `stalk crouch deepens (${maxCrouch.toFixed(2)})`);
    assert.ok(sawPounce, 'then pounces');
    assert.ok(maxLeapY > 0.6, `leap arc rises (${maxLeapY.toFixed(2)} m)`);
    assert.ok(landDist > 1.2, `lands short of the walker (${landDist.toFixed(2)} m) — warning, never contact`);
    assert.equal(s.cooldown, JAGUAR_POUNCE_COOLDOWN_S, 'cooldown starts on landing');
  });

  it('retreats to the den after the pounce and will not re-pounce on cooldown', () => {
    const s = createJaguarState();
    const player = { x: s.x, z: s.z + 5 };
    run(s, 6, player); // stalk + pounce + recover begins
    const modes = run(s, 8, null);
    assert.ok(modes.has('retreat') || s.mode === 'idle', 'heads home');
    // Park the walker right in front during cooldown: stalk yes, pounce no.
    s.mode = 'idle';
    s.cooldown = JAGUAR_POUNCE_COOLDOWN_S;
    const close = { x: s.x, z: s.z + 3 };
    const modes2 = run(s, 3, close);
    assert.ok(!modes2.has('pounce'), 'no second pounce while cooling down');
  });

  it('solid collision pushes the walker out of jaguar + den boulders', () => {
    const jaguar = { x: 35, z: -35, r: 0.95 };
    const inside = resolveJaguarCollision({ x: 35.2, z: -35 }, [jaguar]);
    assert.ok(inside.hit);
    assert.ok(Math.hypot(inside.x - 35, inside.z + 35) >= 0.95 + 0.45 - 1e-9);
    const rock = JAGUAR_DEN_COLLIDERS[2]; // centre boulder
    const inRock = resolveJaguarCollision({ x: rock.x, z: rock.z }, JAGUAR_DEN_COLLIDERS);
    assert.ok(inRock.hit);
    const clear = resolveJaguarCollision({ x: 0, z: 0 }, [jaguar, ...JAGUAR_DEN_COLLIDERS]);
    assert.equal(clear.hit, false);
    assert.deepEqual({ x: clear.x, z: clear.z }, { x: 0, z: 0 });
  });

  it('procedural rosette coat: deterministic, golden, dark rosettes, mirrored', () => {
    const a = jaguarCoatTexture('test-coat');
    const b = jaguarCoatTexture('test-coat');
    assert.equal(a, b, 'cached per seed');
    const d = a.image.data;
    let r = 0, g = 0, dark = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]; g += d[i + 1];
      if (d[i] < 80 && d[i + 1] < 65) dark++;
    }
    const n = d.length / 4;
    assert.ok(r / n > g / n, 'golden ground (red beats green)');
    assert.ok(dark / n > 0.04, `rosettes cover real area (${(dark / n * 100).toFixed(1)}% dark)`);
    assert.equal(a.wrapS, 1002, 'MirroredRepeatWrapping on S');
    assert.equal(a.wrapT, 1002, 'MirroredRepeatWrapping on T');
  });

  it('the den renders the animal, not floating eyes; walk rig collides', () => {
    assert.match(landmarksSrc, /import Jaguar from '\.\/Jaguar'/);
    assert.match(landmarksSrc, /<Jaguar nightFactor=\{nightFactor\} active=\{active\} sharedRef=\{jaguarRef\} \/>/);
    assert.doesNotMatch(landmarksSrc, /jaguar eyes in the dark/);
    assert.match(jaguarSrc, /stepJaguar\(s, rawDt, player\)/);
    assert.match(jaguarSrc, /jaguarCoatTexture\(\)/);
    assert.match(sceneSrc, /resolveJaguarCollision\(p, \[/);
    assert.match(sceneSrc, /active=\{mode === 'walk'\}/);
    assert.doesNotMatch(jaguarSrc, /pointLight|spotLight/i, 'no new lights');
  });
});

describe('Lady Liberty form', () => {
  const parts = buildStatueParts();
  const tags = parts.map((p) => p.tag);

  it('seven crown spikes on a diadem', () => {
    assert.equal(CROWN_SPIKE_COUNT, 7);
    assert.equal(tags.filter((t) => t === 'crown-spike').length, 7);
    assert.ok(tags.includes('crown-diadem'));
  });

  it('folded robe, sash, hem — not a smooth cone', () => {
    for (const tag of ['robe-folds', 'robe-sash', 'robe-hem', 'torso']) {
      assert.ok(tags.includes(tag), `missing ${tag}`);
    }
    // The fluted robe's radius really ripples (fold ridges exist).
    const robe = genFlutedCylinder(0.62, 1.18, 4.5, 56, 9, 0.1, 0.55);
    const radii = [];
    for (let i = 0; i < robe.positions.length; i += 3) {
      radii.push(Math.hypot(robe.positions[i], robe.positions[i + 2]));
    }
    const spread = Math.max(...radii) - Math.min(...radii);
    assert.ok(spread > 0.25, `fold ripple spread ${spread.toFixed(2)}`);
  });

  it('framed tablet in the left arm, torch cup for the flame', () => {
    for (const tag of ['tablet', 'tablet-face', 'left-arm', 'right-arm', 'torch-handle', 'torch-cup']) {
      assert.ok(tags.includes(tag), `missing ${tag}`);
    }
    assert.ok(TORCH_CUP[1] > 12, 'cup up at torch height');
  });

  it('pedestal stands in an 11-point star fort with panels', () => {
    assert.ok(tags.includes('star-fort'));
    assert.equal(tags.filter((t) => t === 'pedestal-panel').length, 4);
  });

  it('GLB carries UVs on every primitive and split wrap materials', () => {
    const bytes = buildStatueGlb();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    assert.equal(view.getUint32(0, true), 0x46546c67, 'glTF magic');
    const jsonLen = view.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(bytes.slice(20, 20 + jsonLen)));
    const names = json.materials.map((m) => m.name);
    for (const name of ['verdigris-copper', 'pedestal-stone', 'gold-flame', 'liberty-crown', 'liberty-tablet']) {
      assert.ok(names.includes(name), `material ${name}`);
    }
    for (const prim of json.meshes[0].primitives) {
      assert.ok('TEXCOORD_0' in prim.attributes, 'every primitive has UVs');
      const posCount = json.accessors[prim.attributes.POSITION].count;
      const uvCount = json.accessors[prim.attributes.TEXCOORD_0].count;
      assert.equal(uvCount, posCount, 'one UV pair per vertex');
    }
  });
});

describe('Lady Liberty wraps wired', () => {
  const expected = {
    'liberty-robe': '/textures/god-planets/liberty-robe.jpg',
    'liberty-crown': '/textures/god-planets/liberty-crown.jpg',
    'liberty-tablet': '/textures/god-planets/liberty-tablet.jpg',
    'liberty-torch': '/textures/god-planets/liberty-torch.jpg',
    'liberty-pedestal': '/textures/god-planets/liberty-pedestal.jpg',
    'liberty-harbour-water': '/textures/god-planets/liberty-harbour-water.jpg',
    'liberty-harbour-sky': '/textures/god-planets/liberty-harbour-sky.jpg',
  };

  it('all 7 wrap files exist and are cataloged current', () => {
    for (const [id, file] of Object.entries(expected)) {
      assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), `${file} on disk`);
      const entry = TEXTURE_DATABASE.find((t) => t.id === id);
      assert.ok(entry, `${id} in catalog`);
      assert.equal(entry.file, file);
      assert.equal(entry.status, 'current', `${id} wired, not unassigned`);
    }
  });

  it('the scene loads every wrap, mirrored, with fallback paint', () => {
    for (const file of Object.values(expected)) {
      assert.ok(libertySrc.includes(file), `scene references ${file}`);
    }
    assert.match(libertySrc, /TextureLoader/);
    assert.match(libertySrc, /MirroredRepeatWrapping/);
    assert.match(libertySrc, /paintLibertyWrap/, 'canvas fallback kept');
    assert.match(libertySrc, /harbour-sky/);
    assert.match(libertySrc, /skyDome/);
  });

  it('the flame always rolls — rotation, counter-roll, scrolling wrap', () => {
    assert.match(libertySrc, /flameGroup\.rotation\.y = ft \* 2\.6/);
    assert.match(libertySrc, /flameTip\.rotation\.y = -ft \* 4\.2/);
    assert.match(libertySrc, /flameMat\.map\.offset\.y/);
    assert.match(libertySrc, /water\.material\.map\.offset\.x/, 'harbour water light animates');
    // Flame animation is unconditional in render (not night-only).
    const renderBody = libertySrc.slice(libertySrc.indexOf('function render(dt)'));
    assert.ok(renderBody.indexOf('flameGroup.rotation.y') < renderBody.indexOf('controls.update()'));
  });
});
