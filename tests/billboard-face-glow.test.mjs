// tests/billboard-face-glow.test.mjs
// Billboard faces glow like planets (Merlin, Dec 9, 2026 — "Make sure
// the billboards glow like planets and are light sources that make the
// graphic seen from a distance").
//
// The tower faces sit on ring 2 (~983 units from the hub centre) and
// the hub fog (FogExp2 density 0.0016, tuned for the ~180-unit tower
// field) swallows 91.6% of a face at that distance — the same fog
// question the god planets hit at ring 3 (their fix: fog:false on the
// hull, commit 4215cd94). The face wears the planet pattern on the
// shared 0.6 -> 1.0 distance ramp via the glow driver, fog:false.
//
// STABILISED FACES (sun/ads round, Dec 9, 2026 — "can you stabilize
// the ads please?"): the video showed the front face reading the
// banner while the backs/sides flipped to pure white. The image face
// is now a BASIC material wearing the banner's exact pixels — unlit,
// so the same graphic reads on every face from every angle with no
// lighting or specular to wash it out — and its COLOUR rides the
// unified ramp (colorScale), so it still matches the planets at every
// distance.
//
// LATE-TEXTURE TRAP (Dec 15, 2026 — "Coca-Cola ad only on one
// billboard face"): all 96 faces carry the banner, but the face
// material first compiled WITHOUT a map (the banner loads async)
// and a map assigned later is ignored by the compiled shader (no
// needsUpdate) — the colour flipped white and left a white
// rectangle; only a face first rendered after the load showed the
// banner. House fix (EarthKart orb / MoonScene flag): key-remount
// the material on texture presence, so it is created WITH the map.
// Run: node tests/billboard-face-glow.test.mjs (repo root).
// No browser, no network — asserts on the wired source (same grep
// style as the hub suites) and on the shared glow math.
//
// Rules under test:
// - GodTower imports registerGlowMaterial (no more
//   PLANET_SURFACE_EMISSIVE_INTENSITY — the face no longer uses an
//   emissive).
// - The image face material is a basic material with map={faceTex},
//   a white colour once the texture lands (dark navy until then, so
//   an unloaded face never glows early and never reads white),
//   toneMapped false, and fog={false}. No emissiveMap, no emissive.
// - The image face key-remounts on texture presence
//   (key={faceTex ? 'face-textured' : 'face-plain'}) so a late
//   banner is never ignored by a shader compiled without a map;
//   hover is not in the key (hovering re-colours, never remounts),
//   and no dispose={null} blocks R3F disposing the old material
//   (the texture is cache-owned and untouched by the remount).
// - The face registers with the glow driver with { colorScale: true },
//   anchored to its own mesh, and re-registers when the face texture,
//   the video branch or the hover state flips.
// - The video face is already full-bright (basic, toneMapped false)
//   and also ignores fog, so a video creative reads at ring 2.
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

// --- imports: the glow driver's registration (no emissive import) ---
t('GodTower imports registerGlowMaterial from lib/glow-distance',
  /import \{ registerGlowMaterial \} from '@\/lib\/glow-distance'/.test(godTower));
t('GodTower no longer imports PLANET_SURFACE_EMISSIVE_INTENSITY (no emissive on the face)',
  !/PLANET_SURFACE_EMISSIVE_INTENSITY/.test(godTower));

// --- the image face is a basic material wearing the banner's exact pixels ---
t('image face is a basic material with map={faceTex}',
  /<meshBasicMaterial\n\s+key=\{faceTex \? 'face-textured' : 'face-plain'\}\n\s+ref=\{faceMatRef\}\n\s+map=\{faceTex \|\| undefined\}/.test(godTower));
t('image face key-remounts on texture presence (late banner never ignored)',
  /key=\{faceTex \? 'face-textured' : 'face-plain'\}/.test(godTower));
t('hover is not in the remount key (hovering re-colours, never remounts)',
  !/key=\{[^}]*hovered/.test(godTower));
t('no dispose={null} blocks R3F disposing the remounted-away material',
  !/dispose=\{null\}/.test(godTower));
t('image face colour is white once the texture lands, dark navy until then',
  /color=\{faceTex \? \(hovered \? '#dddddd' : '#ffffff'\) : '#0a0f1e'\}/.test(godTower));
t('image face is unlit (toneMapped false)',
  /<meshBasicMaterial\n\s+key=\{faceTex \? 'face-textured' : 'face-plain'\}\n\s+ref=\{faceMatRef\}[\s\S]{0,300}?toneMapped=\{false\}/.test(godTower));
t('image face ignores fog (fog={false})',
  /<meshBasicMaterial\n\s+key=\{faceTex \? 'face-textured' : 'face-plain'\}\n\s+ref=\{faceMatRef\}[\s\S]{0,300}?fog=\{false\}/.test(godTower));
t('image face carries no emissiveMap (the old standard-material pattern is gone)',
  !/emissiveMap=\{faceTex/.test(godTower));
t('image face carries no emissive (the old standard-material pattern is gone)',
  !/emissive=\{faceTex \? '#ffffff' : '#000000'\}/.test(godTower));

// --- registration with the shared driver, anchored to the face ---
t('face material ref exists for registration',
  /const faceMatRef = useRef\(null\);/.test(godTower));
t('face registers with the glow driver with { colorScale: true }',
  /registerGlowMaterial\(m, faceRef\.current, \{ colorScale: true \}\)/.test(godTower));
t('registration re-runs when the face texture, the video branch or hover flips',
  /return registerGlowMaterial\(m, faceRef\.current, \{ colorScale: true \}\);[\s\S]{0,80}?\}, \[faceTex, videoState\.ready, hovered\]\)/.test(godTower));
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
