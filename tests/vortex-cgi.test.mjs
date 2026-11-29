// tests/vortex-cgi.test.mjs — the vortex CGI upgrade (Nov 2026):
// the flat 2D particle flight is replaced by the 3D CGI tube ride,
// tube skins are guaranteed textured, and the 2D fallback is retired.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const page = readFileSync('app/vortex/page.jsx', 'utf8');
const ride = readFileSync('app/nexus-vortex/components/VortexTubeRide.jsx', 'utf8');

test('vortex flight is the 3D tube ride, in the intro and in preview', () => {
  assert.match(page, /import VortexTubeRide from '\.\.\/nexus-vortex\/components\/VortexTubeRide\.jsx'/);
  assert.match(page, /import \{ pickVortexWraps \} from '\.\.\/\.\.\/lib\/vortex\/wraps'/);
  assert.match(page, /function VortexCgiFlight/);
  const uses = page.match(/<VortexCgiFlight/g) || [];
  assert.equal(uses.length, 2, 'intro + preview both fly the tube ride');
  assert.match(page, /duration={blueprint\.flightDuration}/);
  assert.match(page, /durationMs={duration \* 1000}/);
  assert.match(page, /destinationName={host}/);
  assert.match(page, /skinPalette={blueprint\.colorPalette}/);
});

test('no 2D-canvas flight engine remains in the vortex page', () => {
  assert.doesNotMatch(page, /VortexFlight/);
  assert.doesNotMatch(page, /getContext\('2d'\)/);
  assert.doesNotMatch(page, /vortex-flight-canvas/);
  assert.doesNotMatch(page, /requestAnimationFrame/);
  assert.doesNotMatch(page, /canvasRef/);
  assert.doesNotMatch(page, /fillRect/);
  // (The forge still prints the blueprint's particle count as text in its
  // spec line — that is display data, not the flight engine.)
});

test('each vortex flight draws fresh skins with no back-to-back repeats', () => {
  assert.match(page, /pickVortexWraps\(lastVortexSkins\)/);
  assert.match(page, /lastVortexSkins = pair/);
  assert.match(page, /skins\.outside/);
  assert.match(page, /skins\.inside/);
});

test('reduced motion still finishes at once, with no flight', () => {
  assert.match(page, /prefers-reduced-motion/);
  assert.match(page, /finishedRef/);
  assert.match(page, /vortex-flight-still/);
});

test('tube skins are guaranteed textured CGI — no flat-colour fallback', () => {
  assert.match(ride, /makeTubeSkinTexture/);
  assert.match(ride, /new THREE\.CanvasTexture\(cv\)/);
  assert.match(ride, /map: baseTex/);
  assert.match(ride, /emissiveMap: baseTex/);
  assert.doesNotMatch(ride, /0x0b0b14/);
  assert.doesNotMatch(ride, /keep the flat color/);
  // A photo skin layers over the procedural nebula when it arrives;
  // a failed load keeps the nebula.
  assert.match(ride, /baseTex\.dispose\(\)/);
  assert.match(ride, /the procedural nebula stays/);
});

test('the tube is lit 3D detail, not flat: lights + gold guide rings', () => {
  assert.match(ride, /new THREE\.MeshStandardMaterial\(\{/);
  assert.match(ride, /new THREE\.AmbientLight\(/);
  assert.match(ride, /new THREE\.PointLight\(/);
  assert.match(ride, /headlamp\.position\.copy\(camera\.position\)/);
  assert.match(ride, /TorusGeometry\(TUBE_RADIUS \* 0\.99, 0\.07/);
  assert.match(ride, /guideRingMat/);
});

test('the rider medallion is a textured 3D mesh, not a sprite', () => {
  assert.match(ride, /new THREE\.Mesh\(new THREE\.CircleGeometry\(1\.15, 48\)/);
  assert.match(ride, /new THREE\.Mesh\(new THREE\.PlaneGeometry\(4\.2, 4\.2\)/);
  assert.doesNotMatch(ride, /SpriteMaterial/);
  assert.doesNotMatch(ride, /new THREE\.Sprite\(/);
  assert.match(ride, /riderGroup\.lookAt\(camera\.position\)/);
});

test('the 2D fallback path is retired', () => {
  assert.equal(
    existsSync('app/nexus-vortex/components/VortexFallbackRide.jsx'),
    false,
    'VortexFallbackRide.jsx is deleted'
  );
  assert.doesNotMatch(ride, /VortexFallbackRide/);
  assert.doesNotMatch(ride, /<canvas/);
  // WebGL failure still completes the journey: a still frame, then onDone.
  assert.match(ride, /setWebglFailed\(true\)/);
  assert.match(ride, /if \(!webglFailed\) return undefined;/);
  assert.match(ride, /setTimeout\(\(\) => \{/);
});

test('the tube ride API is unchanged for its existing callers', () => {
  // nexus-vortex, collapse-run and VortexTravel pass no skinPalette —
  // it defaults, so they need no change.
  assert.match(ride, /skinPalette = null/);
  for (const prop of [
    'outsideSkin',
    'insideSkin',
    'destinationName',
    'durationMs = VORTEX_RIDE_MS',
    'onDone',
    'characterPreview = null',
    "perspective = '1st'",
  ]) {
    assert.ok(ride.includes(prop), 'ride still accepts ' + prop);
  }
});
