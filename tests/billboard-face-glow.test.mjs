// tests/billboard-face-glow.test.mjs
// Billboard faces glow like planets (Merlin, Dec 9, 2026 — "Make sure
// the billboards glow like planets and are light sources that make the
// graphic seen from a distance").
//
// The tower faces sit on ring 2 (~983 units from the hub centre) and
// the hub fog (FogExp2 density 0.0016, tuned for the ~180-unit tower
// field) swallows 91.6% of a face at that distance — the same fog
// question the god planets hit at ring 3 (their fix: fog:false on the
// hull, commit 4215cd94). The face now wears the planet pattern:
// the face texture as its own emissiveMap, white emissive, the
// unified 0.6 -> 1.0 distance ramp via the shared glow driver,
// fog:false. Run: node tests/billboard-face-glow.test.mjs (repo root).
// No browser, no network — asserts on the wired source (same grep
// style as the hub suites) and on the shared glow math.
//
// Rules under test:
// - GodTower imports registerGlowMaterial + PLANET_SURFACE_EMISSIVE_INTENSITY.
// - The image face material carries emissiveMap={faceTex}, a white
//   emissive once the texture lands (black until then, so an unloaded
//   face never glows early), emissiveIntensity =
//   PLANET_SURFACE_EMISSIVE_INTENSITY (0.6), and fog={false}.
// - The face registers with the glow driver anchored to its own mesh
//   and re-registers when the face texture or the video branch flips.
// - The video face is already full-bright (basic, toneMapped false)
//   and now also ignores fog, so a video creative reads at ring 2.
// - The blank branch is untouched: still pure-black #000000.
// - The glow driver values are untouched (GLOW_MIN 0.6, GLOW_MAX 1.0,
//   near 25, far 250) and the fog density is untouched (0.0016) — the
//   ramp and the fog factor below are computed from the live values.
// - At ring-2 distance the driver reads the far maximum (1.0); at
//   the fog factor there (> 0.9) fog:false is what keeps the graphic
//   readable.
import { readFileSync } from 'node:fs';
import {
  GLOW_MIN, GLOW_MAX, GLOW_NEAR_DIST_M, GLOW_FAR_DIST_M,
  distanceGlowIntensity,
} from '../lib/glow-distance.js';
import { PLANET_SURFACE_EMISSIVE_INTENSITY } from '../lib/ships/glow.js';
import { BILLBOARDS_BLANK } from '../lib/billboards-blank.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

const godTower = readFileSync(new URL('../components/GodTower.jsx', import.meta.url), 'utf8');
const homeScene = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');

// --- the boards are on: the glow only matters with the banner showing ---
t('boards are on (BILLBOARDS_BLANK false)', BILLBOARDS_BLANK === false);

// --- imports: the planet pattern's two pieces ---
t('GodTower imports registerGlowMaterial from lib/glow-distance',
  /import \{ registerGlowMaterial \} from '@\/lib\/glow-distance'/.test(godTower));
t('GodTower imports PLANET_SURFACE_EMISSIVE_INTENSITY from lib/ships/glow',
  /import \{ PLANET_SURFACE_EMISSIVE_INTENSITY \} from '@\/lib\/ships\/glow'/.test(godTower));

// --- the image face wears the planet pattern ---
t('image face carries emissiveMap={faceTex}',
  /emissiveMap=\{faceTex \|\| undefined\}/.test(godTower));
t('image face emissiveMap prop appears exactly once (the face only — border/backing never glow)',
  (godTower.match(/emissiveMap=\{faceTex \|\| undefined\}/g) || []).length === 1);
t('image face emissive is white once the texture lands, black until then',
  /emissive=\{faceTex \? '#ffffff' : '#000000'\}/.test(godTower));
t('image face emissiveIntensity is PLANET_SURFACE_EMISSIVE_INTENSITY',
  /emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\}/.test(godTower));
t('planet surface intensity is the unified floor 0.6',
  PLANET_SURFACE_EMISSIVE_INTENSITY === 0.6);
t('image face ignores fog (fog={false})',
  /emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\}[\s\S]{0,200}?fog=\{false\}/.test(godTower));

// --- registration with the shared driver, anchored to the face ---
t('face material ref exists for registration',
  /const faceMatRef = useRef\(null\);/.test(godTower));
t('face registers with the glow driver anchored to its own mesh',
  /registerGlowMaterial\(m, faceRef\.current\)/.test(godTower));
t('registration re-runs when the face texture or the video branch flips',
  /return registerGlowMaterial\(m, faceRef\.current\);\n  \}, \[faceTex, videoState\.ready\]\)/.test(godTower));
t('registration effect guards a missing material (video/blank branch)',
  /const m = faceMatRef\.current;\n    if \(!m\) return undefined;/.test(godTower));

// --- the video face: already full-bright, now also unfogged ---
t('video face ignores fog too (fog={false})',
  /<meshBasicMaterial map=\{videoState\.texture\} color="#ffffff" toneMapped=\{false\} fog=\{false\} \/>/.test(godTower));

// --- the blank branch is untouched ---
t('blank branch still renders pure black #000000',
  /BILLBOARDS_BLANK \? \(\n\s*\/\/ All ads removed[\s\S]{0,400}?<meshBasicMaterial color="#000000" \/>/.test(godTower));

// --- the shared values are untouched: driver, fog density ---
t('glow driver floor is still 0.6 (untouched)', GLOW_MIN === 0.6);
t('glow driver max is still 1.0 (untouched)', GLOW_MAX === 1.0);
t('glow driver near distance is still 25 (untouched)', GLOW_NEAR_DIST_M === 25);
t('glow driver far distance is still 250 (untouched)', GLOW_FAR_DIST_M === 250);
const fogMatch = homeScene.match(/attach="fog" args=\{\[[^\]]*,\s*([0-9.]+)\]\}/);
t('hub fog density is still 0.0016 (untouched)',
  !!fogMatch && Number(fogMatch[1]) === 0.0016);

// --- the numbers that make the fix necessary and sufficient ---
// FogExp2 factor at distance d: 1 - exp(-(d * density)^2).
const density = 0.0016;
const ring2 = 982.8;
const fogFactorRing2 = 1 - Math.exp(-((ring2 * density) ** 2));
t(`fog factor at ring 2 (~983 units) is > 0.9 (${fogFactorRing2.toFixed(3)} — the fog would swallow the face)`,
  fogFactorRing2 > 0.9);
t('driver reads the far maximum at ring-2 distance (1.0)',
  distanceGlowIntensity(ring2, 1) === 1.0);
t('driver reads the floor up close (0.6 at 25 units)',
  distanceGlowIntensity(25, 1) === 0.6);
t('driver ramps between floor and max in between (180 units)',
  distanceGlowIntensity(180, 1) > 0.6 && distanceGlowIntensity(180, 1) < 1.0);

console.log(`billboard-face-glow: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
