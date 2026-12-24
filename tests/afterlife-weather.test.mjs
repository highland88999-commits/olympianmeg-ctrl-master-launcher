// tests/afterlife-weather.test.mjs
// HEAVEN & HELL WEATHER (Merlin, Dec 24 2026): "Add weather
// effects to all the heaven and hell scapes that reflect their
// description." These tests pin the register (every portal
// realm covered, description basis named, layers sane and
// phone-budgeted) and the wiring (rig prop, 24 scenes, Land of
// the Dead copies) — no browser, no WebGL.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AFTERLIFE_WEATHER,
  WEATHER_MOTIONS,
  weatherForRealm,
  weatherRealmKeys,
  weatherPointCount,
} from '../lib/afterlife/weather.js';
import { PORTAL_REALMS } from '../lib/portal/realms.js';
import { PARTICLE_SPRITE_KINDS } from '../lib/particles/sprites.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

describe('afterlife weather register', () => {
  it('covers every heaven and hell portal realm (24/24)', () => {
    assert.equal(PORTAL_REALMS.length, 24);
    for (const realm of PORTAL_REALMS) {
      const w = weatherForRealm(realm.key);
      assert.ok(w, `${realm.key} has no weather`);
      assert.equal(w.side, realm.side, `${realm.key} side drifted`);
    }
  });

  it('covers the Land of the Dead copies without a portal realm', () => {
    assert.ok(weatherForRealm('the-fields'));
    assert.ok(weatherForRealm('blade-runner'));
    assert.equal(weatherForRealm('not-a-realm'), null);
    assert.equal(weatherPointCount('not-a-realm'), 0);
  });

  it('every realm names the description its weather reflects', () => {
    for (const key of weatherRealmKeys()) {
      const w = AFTERLIFE_WEATHER[key];
      assert.ok(w.basis && w.basis.length > 20, `${key} basis missing`);
      assert.ok(w.weather && w.weather.length > 10, `${key} weather line missing`);
      assert.ok(w.layers.length >= 2, `${key} needs layered weather, not one effect`);
    }
  });

  it('layers are sane: house sprites, known motions, phone budget', () => {
    for (const key of weatherRealmKeys()) {
      const w = AFTERLIFE_WEATHER[key];
      assert.ok(weatherPointCount(key) <= 1500, `${key} over point budget`);
      for (const layer of w.layers) {
        assert.ok(PARTICLE_SPRITE_KINDS.includes(layer.kind), `${key} sprite ${layer.kind}`);
        assert.ok(WEATHER_MOTIONS.includes(layer.motion), `${key} motion ${layer.motion}`);
        assert.ok(layer.count >= 80 && layer.count <= 1000, `${key} count ${layer.count}`);
        assert.match(layer.color, /^#[0-9a-f]{6}$/i, `${key} color`);
        assert.ok(layer.size > 0 && layer.size <= 20, `${key} size`);
        assert.ok(layer.speed > 0 && layer.speed <= 15, `${key} speed`);
        assert.ok(layer.opacity > 0 && layer.opacity <= 1, `${key} opacity`);
        assert.ok(layer.height[0] >= 0 && layer.height[1] > layer.height[0], `${key} height band`);
        assert.ok(layer.radius >= 40 && layer.radius <= 140, `${key} radius`);
        assert.equal(layer.wind.length, 2, `${key} wind`);
      }
    }
  });

  it('weather matches the descriptions it claims', () => {
    const kinds = (key) => AFTERLIFE_WEATHER[key].layers.map((l) => l.kind);
    const motions = (key) => AFTERLIFE_WEATHER[key].layers.map((l) => l.motion);
    // Cold misty Helheim snows; it does not burn.
    assert.ok(kinds('helheim').includes('flake'));
    assert.ok(kinds('helheim').includes('mist'));
    assert.ok(!kinds('helheim').includes('ember'));
    // Burning Hell rises embers; Annwn is mist, not fire.
    assert.ok(kinds('hell').includes('ember') && motions('hell').includes('rise'));
    assert.ok(kinds('annwn').includes('mist') && !kinds('annwn').includes('ember'));
    // Mictlan's obsidian winds streak sideways.
    assert.ok(kinds('mictlan').includes('shard') && motions('mictlan').includes('streak'));
    // Damp Yomi/Nav drizzle; Kur is dust; Tlalocan rains.
    assert.ok(kinds('yomi').includes('drop'));
    assert.ok(kinds('nav').includes('drop') && kinds('nav').includes('wisp'));
    assert.ok(kinds('kur').includes('grain'));
    assert.ok(kinds('tlalocan').includes('drop') && kinds('tlalocan').includes('petal'));
    // Orun is explicitly not a hell: no embers, no ash.
    assert.ok(!kinds('orun').includes('ember') && !kinds('orun').includes('ash'));
    // Heavens never rain ash or embers (Valhalla hearth sparks aside).
    for (const realm of PORTAL_REALMS.filter((r) => r.side === 'heaven')) {
      assert.ok(!kinds(realm.key).includes('ash'), `${realm.key} rains ash`);
      assert.ok(!kinds(realm.key).includes('ember'), `${realm.key} rains embers`);
    }
  });

  it('no two realms wear identical weather', () => {
    const seen = new Map();
    for (const key of weatherRealmKeys()) {
      const sig = JSON.stringify(AFTERLIFE_WEATHER[key].layers);
      assert.ok(!seen.has(sig), `${key} duplicates ${seen.get(sig)}`);
      seen.set(sig, key);
    }
  });
});

describe('afterlife weather wiring', () => {
  it('DayNightRig performs weatherRealm and defaults to none', () => {
    const rig = read('components/DayNightRig.jsx');
    assert.match(rig, /weatherRealm = null/);
    assert.match(rig, /<AfterlifeWeather realm=\{weatherRealm\} followRef=\{followRef\} \/>/);
    assert.match(rig, /import AfterlifeWeather from '\.\/AfterlifeWeather';/);
  });

  it('all 24 heaven/hell scenes pass their realm key', () => {
    for (const realm of PORTAL_REALMS) {
      const route = realm.route.replace(/^\//, '');
      const scene = read(`app/${route}/world3d.js`);
      assert.ok(
        scene.includes(`weatherRealm="${realm.key}"`),
        `${route} does not pass weatherRealm="${realm.key}"`,
      );
    }
  });

  it('Land of the Dead copies wear their origin realm weather', () => {
    const page = read('app/land-of-the-dead/page.jsx');
    const scene = read('app/land-of-the-dead/world3d.js');
    assert.match(page, /copyKey=\{copy\.key\}/);
    assert.match(scene, /<AfterlifeWeather realm=\{copyKey\} followRef=\{playerRef\} \/>/);
  });

  it('renderer rides with the walker and honours reduced motion', () => {
    const comp = read('components/AfterlifeWeather.jsx');
    assert.match(comp, /prefers-reduced-motion/);
    assert.match(comp, /group\.position\.set\(fp\.x, 0, fp\.z\)/);
    assert.match(comp, /getParticleTexture\(layer\.kind\)/);
    assert.match(comp, /frustumCulled=\{false\}/);
  });
});
