// tests/sun-brightest.test.mjs
// The hub sun is the brightest thing in the hub (Merlin, Dec 9, 2026 —
// "The sun should be brighter than the rest").
//
// The video showed the sun as a dull brown-orange disc at ~700 units,
// dimmer than the god planets and the billboard faces. Two causes:
//   1. The sun's materials had fog on: the hub fog (FogExp2 0.0016)
//      swallows ~72% of the sun at 700 units, so only ~28% survived.
//   2. The sun's map averages dimmer than the brightest god planet
//      (sun map avg luminance 125 vs Helheim 131), so the shared sun
//      ramp alone (1.25x far) cannot make it the brightest.
// The fix: fog:false on the sun disc, both additive shells and the
// halo sprite, plus a hub-only SUN_HUB_BOOST (1.6x) on top of the
// shared sun ramp — the shared GLOW_SUN_MULTIPLIER is untouched, and
// the sun's size, position and pull flare are untouched.
// Run: node tests/sun-brightest.test.mjs (repo root). No browser, no
// network — asserts on the wired source and on the luminance math
// from the measured image stats (see the constants below).
import { readFileSync } from 'node:fs';
import { sunColorScale, distanceGlowIntensity } from '../lib/glow-distance.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

const homeScene = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');

// --- the boost exists and is hub-only ---
const boostMatch = homeScene.match(/const SUN_HUB_BOOST = ([0-9.]+);/);
t('SUN_HUB_BOOST is defined in HomeScene', !!boostMatch);
const boost = boostMatch ? Number(boostMatch[1]) : 0;
t('SUN_HUB_BOOST is greater than 1 (the sun goes up)', boost > 1);
t('the sun colour uses sunColorScale(d) * SUN_HUB_BOOST',
  /const s = sunColorScale\(d\) \* SUN_HUB_BOOST;/.test(homeScene));

// --- the sun ignores fog (disc, both shells, halo) ---
t('sun disc material ignores fog',
  /<meshBasicMaterial ref=\{sunMatRef\} map=\{sunMap\} color="#ffcc66" toneMapped=\{false\} fog=\{false\} \/>/.test(homeScene));
t('inner additive shell ignores fog',
  /<meshBasicMaterial color="#ffaa55"[^>]*fog=\{false\} \/>/.test(homeScene));
t('outer additive shell ignores fog',
  /<meshBasicMaterial color="#ff6600"[^>]*fog=\{false\} \/>/.test(homeScene));
t('halo sprite ignores fog',
  /<spriteMaterial[\s\S]{0,400}?fog=\{false\}/.test(homeScene));

// --- the shared sun multiplier and the sun itself are untouched ---
t('shared GLOW_SUN_MULTIPLIER is still 1.25 (untouched)',
  /GLOW_SUN_MULTIPLIER = 1\.25/.test(readFileSync(new URL('../lib/glow-distance.js', import.meta.url), 'utf8')));
t('sun size is untouched (radius 67.5)',
  /<sphereGeometry args=\{\[67\.5, 64, 64\]\} \/>/.test(homeScene));
t('sun position is untouched (0, 158.75, 662.5)',
  /<group position=\{\[0, 158\.75, 662\.5\]\}>/.test(homeScene));

// --- the luminance math: the sun beats the brightest planet + banner ---
// Measured Rec. 709 luminance (0..1) from the real image files:
//   sun map IMG_0035.jpeg: avg (196.7, 112.6, 39.8), p90 (225, 154, 61)
//   brightest god planet (Helheim): avg (73.9, 146.2, 149.3), max (233, 255, 255)
//   banner: avg (132.1, 59.9, 46.8), max (255, 255, 255)
// Sun colour = (1, 0.8, 0.4) * sunColorScale(d) * boost, capped at 2.
// Planets + billboards render at the shared ramp distanceGlowIntensity(d, 1).
const lum = (rgb) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
const sunAvg = [196.7 / 255, 112.6 / 255, 39.8 / 255];
const sunP90 = [225 / 255, 154 / 255, 61 / 255];
const planetAvg = [73.9 / 255, 146.2 / 255, 149.3 / 255];
const planetMax = [233 / 255, 1, 1];
const bannerAvg = [132.1 / 255, 59.9 / 255, 46.8 / 255];
const bannerMax = [1, 1, 1];
for (const d of [30, 700]) {
  const s = sunColorScale(d) * boost;
  const col = [Math.min(1 * s, 2), Math.min(0.8 * s, 2), Math.min(0.4 * s, 2)];
  const sunAvgLum = lum([sunAvg[0] * col[0], sunAvg[1] * col[1], sunAvg[2] * col[2]]);
  const sunP90Lum = lum([sunP90[0] * col[0], sunP90[1] * col[1], sunP90[2] * col[2]]);
  const g = distanceGlowIntensity(d, 1);
  const planetAvgLum = lum(planetAvg.map((v) => v * g));
  const planetMaxLum = lum(planetMax.map((v) => v * g));
  const bannerAvgLum = lum(bannerAvg.map((v) => v * g));
  const bannerMaxLum = lum(bannerMax.map((v) => v * g));
  t(`sun avg brighter than brightest planet avg at ${d} units (${sunAvgLum.toFixed(3)} vs ${planetAvgLum.toFixed(3)})`,
    sunAvgLum > planetAvgLum);
  t(`sun avg brighter than banner avg at ${d} units (${sunAvgLum.toFixed(3)} vs ${bannerAvgLum.toFixed(3)})`,
    sunAvgLum > bannerAvgLum);
  if (d === 700) {
    t(`sun bright regions beat the brightest planet max at video distance (${sunP90Lum.toFixed(3)} vs ${planetMaxLum.toFixed(3)})`,
      sunP90Lum > planetMaxLum);
    t(`sun bright regions beat the banner max at video distance (${sunP90Lum.toFixed(3)} vs ${bannerMaxLum.toFixed(3)})`,
      sunP90Lum > bannerMaxLum);
  }
}

console.log(`sun-brightest: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
