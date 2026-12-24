// tests/water-slide.test.mjs — wraps + distance options, perfected.
// Merlin, Dec 23 2026: "add wraps, add distance options, perfect that
// program". Pure-lib behaviour + static page guards (three.js scene
// itself needs a browser; Merlin's phone is the proof).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  SLIDE_DISTANCES, SLIDE_THEMES, SLIDE_WRAPS,
  slidePoints, poolCentre, approxLengthM, slideStep, formatRideTime,
  WATER_FLOW_SPEED_MPS, waterFlowOffsetRate,
  distanceOrbLabel, splashProfile,
} from '../lib/water-slide/slide.js';

const page = readFileSync(new URL('../app/water-slide/page.jsx', import.meta.url), 'utf8');
const pub = (f) => new URL(`../public${f}`, import.meta.url);

test('seven distance options, 90 m to 4,800 m, generated length honest', () => {
  assert.equal(SLIDE_DISTANCES.length, 7);
  assert.deepEqual(SLIDE_DISTANCES.map((d) => d.targetM), [90, 180, 360, 720, 1200, 3600, 4800]);
  // Triple and quadruple are exactly 3x / 4x the Olympus (Merlin).
  assert.equal(SLIDE_DISTANCES[5].targetM, 3 * SLIDE_DISTANCES[4].targetM);
  assert.equal(SLIDE_DISTANCES[6].targetM, 4 * SLIDE_DISTANCES[4].targetM);
  assert.equal(distanceOrbLabel(90), '90');
  assert.equal(distanceOrbLabel(1200), '1.2k');
  assert.equal(distanceOrbLabel(3600), '3.6k');
  assert.equal(distanceOrbLabel(4800), '4.8k');
  for (const d of SLIDE_DISTANCES) {
    const len = approxLengthM(d);
    assert.ok(Math.abs(len - d.targetM) / d.targetM < 0.08, `${d.id} ${len} vs ${d.targetM}`);
  }
  const lens = SLIDE_DISTANCES.map(approxLengthM);
  assert.deepEqual([...lens].sort((a, b) => a - b), lens, 'longer option = longer ride');
});

test('slide only goes down and ends level at the pool', () => {
  for (const d of SLIDE_DISTANCES) {
    const pts = slidePoints(d);
    for (let i = 1; i < pts.length; i++) {
      assert.ok(pts[i][1] <= pts[i - 1][1] + 0.01, `${d.id} rises at ${i}`);
    }
    const pool = poolCentre(d);
    const last = pts[pts.length - 1];
    assert.ok(Math.hypot(last[0] - pool[0], last[2] - pool[2]) < 0.1);
    assert.ok(last[1] <= 0.4);
    assert.equal(pts[0][1], d.towerM);
  }
});

test('six wrap themes, every wrap file exists in public/', () => {
  assert.equal(SLIDE_THEMES.length, 6);
  for (const t of SLIDE_THEMES) {
    assert.ok(existsSync(pub(t.flume)), t.flume);
    assert.ok(existsSync(pub(t.env)), t.env);
  }
  for (const f of Object.values(SLIDE_WRAPS)) assert.ok(existsSync(pub(f)), f);
});

test('physics: downhill speeds up, lean helps, never stalls or runs away', () => {
  const down = slideStep({ speed: 6, slope: -0.25, lean: 0, dt: 0.5 });
  const flat = slideStep({ speed: 6, slope: 0, lean: 0, dt: 0.5 });
  const lean = slideStep({ speed: 6, slope: -0.25, lean: 1, dt: 0.5 });
  assert.ok(down > flat && lean > down);
  assert.ok(slideStep({ speed: 3.2, slope: 0.1, lean: 0, dt: 1 }) >= 3.2);
  assert.ok(slideStep({ speed: 34, slope: -1, lean: 1, dt: 1 }) <= 34);
  assert.equal(formatRideTime(42.34), '42.3s');
  assert.equal(formatRideTime(75.2), '1:15.2');
});

test('page: every material is a mirrored wrap, no bare colours', () => {
  assert.match(page, /MirroredRepeatWrapping/);
  assert.match(page, /function wrapMat\(/);
  assert.match(page, /function canvasWrap\(/);
  // No MeshStandardMaterial with a flat color anywhere.
  assert.doesNotMatch(page, /MeshStandardMaterial\(\{\s*color/);
  assert.doesNotMatch(page, /color: '#[0-9a-f]{6}', roughness/);
  for (const surface of ['sky', 'ground', 'flume', 'water', 'pillar', 'tower', 'deck', 'poolMesh', 'rim', 'flag', 'mat', 'body', 'sign']) {
    assert.ok(page.includes(surface), surface);
  }
  assert.match(page, /SLIDE_WRAPS\.waterFlow/);
  assert.match(page, /SLIDE_WRAPS\.splashPool/);
  // Splash water wears the SAME graphic as the flume water.
  assert.match(page, /loadWrap\(SLIDE_WRAPS\.waterFlow\)/);
  assert.doesNotMatch(page, /loadWrap\(SLIDE_WRAPS\.splashSpray\)/);
  assert.match(page, /th\.flume/);
  assert.match(page, /th\.env/);
});

test('page: distance orbs, theme/view/slide orbs, no rectangle controls', () => {
  assert.match(page, /SLIDE_DISTANCES\.map/);
  assert.match(page, /ariaLabel=\{`\$\{d\.name\} slide, \$\{approxLengthM\(d\)\} metres`\}/);
  // Theme selector carries ALL the graphics: one orb per theme,
  // each wearing its own flume wrap, tapped directly (no cycling).
  assert.match(page, /SLIDE_THEMES\.map/);
  assert.match(page, /art=\{t\.flume\}/);
  assert.match(page, /onClick=\{\(\) => setThemeId\(t\.id\)\}/);
  assert.doesNotMatch(page, /cycleTheme/);
  assert.match(page, /<OrbLabel>\{night \? 'DAY' : 'NIGHT'\}<\/OrbLabel>/);
  assert.match(page, /<OrbLabel>SLIDE<\/OrbLabel>/);
  assert.match(page, /<OrbLabel>STOP<\/OrbLabel>/);
  assert.match(page, /<OrbLabel>INFO<\/OrbLabel>/);
  assert.doesNotMatch(page, /<button/);
  assert.match(page, /requestFullscreen/);
  assert.match(page, /water-slide-best-/);
});

// Merlin, Dec 24 2026: water graphics move downwards, visibly.
test('water flow runs downhill at a real, visible speed', () => {
  assert.equal(WATER_FLOW_SPEED_MPS, 9);
  // 1207 m Olympus slide, repeat ~302: rate ~2.25 offset/s, and the
  // pattern speed back-computed from it is exactly 9 m/s downhill.
  const rate = waterFlowOffsetRate(1207, 302);
  assert.ok(Math.abs((rate / 302) * 1207 - 9) < 1e-9);
  assert.ok(rate > 2, 'far faster than the old invisible 0.55/s');
  assert.equal(waterFlowOffsetRate(0, 10), 0);
  // Page scrolls offset.x DOWN (pattern toward pool) at that rate,
  // and the pool surface drifts too.
  assert.match(page, /waterMat\.map\.offset\.x -= dt \* waterFlowOffsetRate\(curveLen, waterRepeatX\)/);
  assert.match(page, /poolMat\.map\.offset\.x -=/);
  assert.match(page, /waterMat\.emissiveMap = waterMat\.map/);
});

// Merlin, Dec 24 2026: splash on touchdown, realistic, splash water
// wrapped in the same graphic as the water graphic.
test('touchdown splash: profile scales with entry speed, crown+spray+mist+foam', () => {
  const gentle = splashProfile(4);
  const hard = splashProfile(30);
  assert.ok(hard.crownCount > gentle.crownCount);
  assert.ok(hard.sprayCount > gentle.sprayCount);
  assert.ok(hard.crownHeightMps > gentle.crownHeightMps);
  assert.ok(hard.foamRadiusM > gentle.foamRadiusM);
  assert.ok(splashProfile(999).crownCount <= 220, 'clamped to layer size');
  assert.ok(splashProfile(0).crownCount >= 90, 'even a gentle entry splashes');
  // Page births all three layers + foam rings from the profile,
  // droplets fall under real gravity and die on the pool surface.
  assert.match(page, /splashProfile\(ride\.speed\)/);
  assert.match(page, /prof\.crownCount/);
  assert.match(page, /prof\.sprayCount/);
  assert.match(page, /prof\.mistCount/);
  assert.match(page, /foamRings/);
  assert.match(page, /grav = li === 2 \? 2\.6 : 9\.81/);
  assert.match(page, /wrapMat\(SLIDE_WRAPS\.waterFlow, 6, 1/);
});

// Merlin, Dec 24 2026: night mode, at night all graphics glow.
test('night mode: every wrapped graphic glows, selector too', () => {
  assert.match(page, /const \[night, setNight\] = useState\(false\)/);
  assert.match(page, /\[distanceId, themeId, night\]/);
  // Traverse gives EVERY standard material its wrap as emissiveMap.
  assert.match(page, /m\.isMeshStandardMaterial && m\.map/);
  assert.match(page, /m\.emissiveMap = m\.map/);
  assert.match(page, /m\.emissiveIntensity = \(obj === sky \|\| obj === ground\) \? 0\.42 : 0\.72/);
  assert.match(page, /night \? '#050914' : '#0a2a44'/);
  // Selector graphics glow at night as well.
  assert.match(page, /brightness\(1\.45\)/);
});
