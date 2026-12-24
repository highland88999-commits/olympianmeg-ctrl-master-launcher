// tests/hawkins-black-screen.test.mjs
// Merlin, Dec 24 2026 (phone footage 02:26): "What happened to
// /hawkins" - black screen, HUD overlaps, feed reading both
// 'you are THANOS' and 'you are ELEVEN'.
// Pins: physical-light intensities at Hawkins scale (three >=
// 0.155 candela falloff - legacy 1.6 flashlight was ~zero),
// ambient floor + fog the town can be seen through, ONE identity
// announcement owned by announceIdentity, HUD clear of the shell
// STATS orb with a two-row top that cannot wrap into the stick.
// Run: node --test tests/hawkins-black-screen.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const engine = read('../app/hawkins/engine.js');
const page = read('../app/hawkins/page.jsx');

test('palette is a visible horror night, not near-black', () => {
  assert.match(engine, /hawkins: \{ fog: 0x200812, fogD: 0\.0026, sky: 0x180a12/);
  assert.match(engine, /upside:\s+\{ fog: 0x2c0a1c, fogD: 0\.0038/);
  assert.ok(!/fogD: 0\.005/.test(engine), 'old blinding fog density gone');
  assert.ok(!/amb: 0x220a12/.test(engine), 'old near-black ambient gone');
  assert.match(engine, /HemisphereLight/, 'ambient floor present');
});

test('lights carry physical intensities for Hawkins scale', () => {
  const flash = engine.match(/SpotLight\(0xffe8c0, (\d+),/);
  assert.ok(flash && Number(flash[1]) >= 5000, `flashlight candela: ${flash && flash[1]}`);
  const lamp = engine.match(/PointLight\(lampColor, kind === 'steady' \? (\d+) : (\d+),/);
  assert.ok(lamp && Number(lamp[1]) >= 2000, `lamp candela: ${lamp && lamp[1]}`);
  assert.match(engine, /PointLight\(0x9955ff, 4200, 240, 2\)/, 'portal light');
  assert.match(engine, /gt\.light\.intensity = 4200 \+ Math\.sin/, 'portal pulse at scale');
  assert.match(engine, /E\.muzzle\.intensity = 2600;/, 'muzzle flash at scale');
  assert.ok(!/SpotLight\(0xffe8c0, 1\.6/.test(engine), 'legacy flashlight gone');
  // Lamp flicker is relative to base, not absolute around 1.2.
  assert.match(engine, /l\.intensity \/ u\.base/);
  assert.ok(!/l\.intensity \/ 1\.2/.test(engine));
});

test('ground, road and houses are lifted off pure black', () => {
  assert.ok(!/color: 0x0b0508/.test(engine), 'old ground colour gone');
  // Dec 24 wraps round: surfaces wear catalog wraps under lifted
  // tints (was flat 0x33202a / 0x3a3a44 / 0x453e4c).
  assert.match(engine, /hawkinsWrapMaterial\(HAWKINS_WRAPS\.ground, \{ color: 0x9a7a82/, 'ground wrapped + lifted');
  assert.match(engine, /hawkinsWrapMaterial\(HAWKINS_WRAPS\.road, \{ color: 0x8a8a96/, 'road wrapped + lifted');
  assert.match(engine, /houseMat = hawkinsWrapMaterial\(HAWKINS_WRAPS\.house, \{ color: 0xb0a6b8/);
});

test('one identity announcement - never Thanos AND Eleven', () => {
  const feeds = engine.match(/hooks\.feed\('you are '/g) || [];
  assert.equal(feeds.length, 1, `exactly one 'you are' feed site, found ${feeds.length}`);
  assert.match(engine, /engine\.announceIdentity = function/);
  assert.match(engine, /_announcedIdentity === name/, 'announces only on change');
  assert.match(engine, /ability \? ability\.name\.toUpperCase\(\) : 'ELEVEN'/,
    'roster pick outranks native Eleven');
  // Native GLB load must not announce on its own.
  const native = engine.slice(engine.indexOf('engine.setPlayerCharacter'));
  assert.ok(!native.slice(0, 900).includes("feed('you are '"),
    'setPlayerCharacter does not feed identity');
});

test('HUD clears the shell STATS orb and cannot wrap into controls', () => {
  assert.match(page, /BANNER_CLEAR = 'calc\(env\(safe-area-inset-top, 0px\) \+ 138px\)'/);
  assert.match(page, /topRow: \{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'nowrap' \}/);
  // Ammo/vitals live in the top stats column, not over the stick.
  const top = page.slice(page.indexOf('styles.topRow'), page.indexOf('styles.topCenter'));
  assert.match(top, /AMMO — R TO RELOAD/);
  assert.match(top, /VITALS/);
  assert.match(top, /BackpackHud/);
  const bottom = page.slice(page.indexOf('styles.bottomCol'), page.indexOf('hw-stick'));
  assert.ok(!/AMMO|VITALS|BackpackHud/.test(bottom), 'bottom row carries no bars/buttons');
  assert.match(bottom, /dimLabel/, 'dimension label stays bottom-centre');
});
