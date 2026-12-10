// God-planet glow shell (Merlin, Dec 9, 2026): the god planets
// should also have light inside so their graphics glow at the same
// lighting as everything else — the same additive atmosphere halo
// the hub planets (HomeScene PlanetGlowShell), Mars and Earth
// already wear, in each god's own colour. The sun stays slightly
// brighter than everything else (1.25x).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANET_GLOW_SHELL_SCALE } from '../lib/ships/glow.js';
import { GLOW_SUN_MULTIPLIER, sunColorScale, distanceGlowIntensity, GLOW_MIN, GLOW_MAX } from '../lib/glow-distance.js';

const RINGS = readFileSync(new URL('../components/GodOrbitRings.jsx', import.meta.url), 'utf8');
const HOME = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');

// Pull a shader template literal out of a function body by its prop
// name, normalised so indentation differences do not matter. Scoped
// to the named function: HomeScene has more than one shell shader
// (Mars's hardcodes orange; PlanetGlowShell takes a glowColor uniform),
// so an unscoped match would grab the wrong one.
function shaderInFunction(src, fnName, prop) {
  const fn = src.match(new RegExp('function ' + fnName + '\\([\\s\\S]*?\\n\\}'));
  assert.ok(fn, fnName + ' found');
  const m = fn[0].match(new RegExp(prop + '=\\{`([\\s\\S]*?)`\\}'));
  assert.ok(m, fnName + ' ' + prop + ' shader found');
  return m[1].split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
}

function shader(src, prop) {
  const m = src.match(new RegExp(prop + '=\\{`([\\s\\S]*?)`\\}'));
  assert.ok(m, prop + ' shader found');
  return m[1].split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
}

test('the glow shell scale is the hub planets’ 1.04', () => {
  assert.equal(PLANET_GLOW_SHELL_SCALE, 1.04);
});

test('each god planet renders a glow shell in its own god colour', () => {
  // The shell lives in HubSatellite (one per god planet), driven by
  // shellUniforms built from band.color — the colour the wrap is
  // generated from and the accent ring wears.
  assert.ok(RINGS.includes('const shellUniforms = useMemo('), 'shellUniforms memo');
  assert.ok(RINGS.includes('new THREE.Color(band.color)'), 'shell colour is band.color');
  assert.ok(RINGS.includes('uniforms={shellUniforms}'), 'shell wears shellUniforms');
  assert.ok(
    RINGS.includes('scale={[PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE]}'),
    'shell scaled by PLANET_GLOW_SHELL_SCALE',
  );
  assert.ok(RINGS.includes('blending={THREE.AdditiveBlending}'), 'shell is additive');
  assert.ok(RINGS.includes('side={THREE.BackSide}'), 'shell is BackSide');
});

test('the god-planet shell shader matches the hub planets’ PlanetGlowShell shader', () => {
  assert.equal(shader(RINGS, 'vertexShader'), shaderInFunction(HOME, 'PlanetGlowShell', 'vertexShader'), 'vertex shader identical');
  assert.equal(shader(RINGS, 'fragmentShader'), shaderInFunction(HOME, 'PlanetGlowShell', 'fragmentShader'), 'fragment shader identical');
});

test('the sun is slightly brighter than everything else (1.25x shared, hub sun boosted)', () => {
  assert.equal(GLOW_SUN_MULTIPLIER, 1.25);
  // 0.75 up close, 1.25 far away — the same ramp, times the sun multiplier.
  assert.equal(sunColorScale(0), GLOW_MIN * 1.25);
  assert.equal(sunColorScale(10000), GLOW_MAX * 1.25);
  assert.equal(distanceGlowIntensity(10000, 1, false), GLOW_MAX);
  // HomeScene's SunBackground scales the sun colour by sunColorScale
  // times the hub-only SUN_HUB_BOOST (Dec 9, 2026 — "the sun should
  // be brighter than the rest"): the hub sun is the brightest thing
  // in the hub, brighter than the shared 1.25x alone.
  assert.ok(HOME.includes('const s = sunColorScale(d) * SUN_HUB_BOOST;'), 'SunBackground uses sunColorScale times SUN_HUB_BOOST');
  assert.ok(HOME.includes('const SUN_HUB_BOOST = 1.6;'), 'SUN_HUB_BOOST is 1.6');
});
