// tests/hamunaptra-fixes.test.mjs — HAMUNAPTRA FIX ROUND (Dec 2, 2026).
//
// Merlin's order from his phone video of LIVE /hamunaptra: (1) universal
// controls in here, (2) the sand wrapped in the sandstone texture.
//
// Pins: the sandstone wrap resolves through the texture database
// (never a bare string) and the ground — and ONLY the ground — wears
// it, mirrored in every edge; the scene runs the house walker
// (ControlsCore + walker, the Krampus pattern) instead of
// OrbitControls, at scene scale (eye 50, speed 350 — the minions
// run at 350); the drag turns the facing a full swipe = 180° with
// 20/s damping; combat is tap-only (a look-drag never shoots);
// the wave HUD and the ESCAPE link sit clear of the new controls.
//
// Run: node --test tests/hamunaptra-fixes.test.mjs (repo root).
// No browser, no network — pure maths + source audits.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { textureById, texturePath } from '../lib/textures/catalog.js';
import { SANDSTONE_IMAGE, SAND_GROUND_REPEAT } from '../lib/hamunaptra/sand-texture.js';
import { createWalker, stepWalker, walkerCamera } from '../lib/world/walk-controls.js';
import { dragLookStep } from '../lib/world/controls-core.js';
import { lookTurnForDrag, dampLookAngle } from '../lib/planet-walker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

const SCENE = read('app/skyscraper/components/HamunaptraUniverseScene.jsx');
const PAGE = read('app/hamunaptra/page.jsx');

// The scene's scale overrides (kept in step with the scene file —
// the tests below prove the numbers, the pins below prove they are
// the ones the scene passes to the walker).
const EYE = 50;
const SPEED = 350;
const GRAVITY = 150;
const JUMP_V = 60;

// The tunnel ground height, exactly as the scene defines it: the
// old camera block's targetY (max(-80, 50 - (400 - dist) * 0.4)
// within 400 of the origin and z > 0) minus the eye.
function hamunaptraGroundHeight(x, z) {
  const dist = Math.sqrt(x * x + z * z);
  if (dist < 400 && z > 0) return Math.max(-130, -((400 - dist) * 0.4));
  return 0;
}
const WORLD = {
  eye: EYE,
  speed: SPEED,
  gravity: GRAVITY,
  jumpV: JUMP_V,
  groundHeight: hamunaptraGroundHeight,
  bounds: { kind: 'box', max: 9000 },
};

// ── item 2: the sand wears the sandstone wrap ──────────────────────

test('sandstone resolves through the texture database, never a bare string', () => {
  assert.equal(SANDSTONE_IMAGE, '/textures/rock/sandstone.jpg');
  assert.equal(texturePath('rock-sandstone'), '/textures/rock/sandstone.jpg');
  assert.equal(SAND_GROUND_REPEAT, 1, 'the geometry UV tiles it — repeat stays 1');
  assert.ok(SCENE.includes("useTexture(SANDSTONE_IMAGE)"), 'scene loads the catalog path');
  assert.ok(!SCENE.includes("useTexture('/textures/rock/sandstone.jpg')"), 'no bare texture string in the scene');
  const entry = textureById('rock-sandstone');
  assert.equal(entry.status, 'current');
  assert.equal(entry.md5, 'bbb5a5d410118cbcf9d283b852ff5f9e');
  assert.ok(entry.use.includes('Hamunaptra'), 'catalog records the second home');
});

test('the sand texture is mirrored in every edge (the standing wrap rule)', () => {
  const sandBlock = SCENE.slice(SCENE.indexOf('const sandTex'), SCENE.indexOf('const sandMat'));
  assert.ok(sandBlock.includes('sandTex.wrapS = sandTex.wrapT = THREE.MirroredRepeatWrapping'), 'wrapS + wrapT mirrored (chained, same form as the wall texture)');
  assert.ok(sandBlock.includes('sandTex.colorSpace = THREE.SRGBColorSpace'), 'sRGB colour space');
});

test('ONLY the ground wears the sandstone — pyramids, castle, sphinx, tunnels keep the wall texture', () => {
  assert.ok(SCENE.includes('material={sandMat} geometry={groundGeo}'), 'ground wears sandMat');
  const wallUsers = SCENE.match(/material=\{wallMat\}/g) || [];
  assert.ok(wallUsers.length >= 8, `wallMat still on the structures (${wallUsers.length} uses: pyramids x3, castle x3, sphinx x3, tunnels x3, floor x1)`);
  assert.ok(!SCENE.includes('material={sandMat} geometry={pyramidGeo}'), 'pyramids do not wear sand');
  assert.ok(!SCENE.includes('material={sandMat} geometry={tunnelFloorGeo}'), 'tunnels do not wear sand');
});

// ── item 1: universal controls — the walker, not OrbitControls ─────

test('OrbitControls is gone; the scene runs the house walker', () => {
  assert.ok(!SCENE.includes('<OrbitControls'), 'no OrbitControls JSX');
  assert.ok(!SCENE.includes('OrbitControls,'), 'no OrbitControls import');
  assert.ok(SCENE.includes('createWalker({ x: 0, z: 1000, yaw: 0, pitch: 0 })'), 'spawn where the old camera sat, facing -Z');
  assert.ok(SCENE.includes('stepWalker(walker, { fwd, strafe, jump }, dt,'), 'walker steps each frame');
  assert.ok(SCENE.includes('eye: HAMUNAPTRA_EYE'), 'scene-scale eye');
  assert.ok(SCENE.includes('speed: HAMUNAPTRA_WALK_SPEED'), 'scene-scale speed');
  assert.ok(SCENE.includes('bounds: { kind: \'box\', max: 9000 }'), 'the old ±9000 clamp lives in the walker bounds');
  assert.ok(SCENE.includes("state.camera.rotation.set(walker.pitch, walker.yaw, 0, 'YXZ')"), 'camera follows the walker facing');
  assert.ok(SCENE.includes('camYRef.current += (cam.y - camYRef.current)'), 'camera height eases — the ground steps 130 at the tunnel mouth’s z = 0 edge, no hard pop');
});

test('the page wires ControlsCore (joystick, JUMP, fullscreen, hint) into the scene', () => {
  assert.ok(PAGE.includes("world=\"hamunaptra\""), 'world slug');
  assert.ok(PAGE.includes('accent="#d4af37"'), 'gold accent, matching ESCAPE');
  assert.ok(PAGE.includes('onMove={(x, y) => { joyRef.current = { x, y }; }}'), 'joystick into joyRef');
  assert.ok(PAGE.includes('onJump={() => { jumpRef.current = true; }}'), 'JUMP into jumpRef');
  assert.ok(PAGE.includes('hint="Joystick to walk · drag to look"'), 'hint pill');
  assert.ok(PAGE.includes('onToggleFullscreen={toggleFullscreen}'), 'fullscreen orb wired');
  assert.ok(PAGE.includes('<HamunaptraScene moveRef={joyRef} jumpRef={jumpRef} persistPose />'), 'refs reach the scene; standalone route opts into pose persistence');
  assert.ok(PAGE.includes("ssr: false"), 'dynamic import stays client-only');
});

test('the ESCAPE link and the wave HUD sit clear of the new controls', () => {
  assert.ok(PAGE.includes("bottom: 'calc(150px + env(safe-area-inset-bottom))'"), 'ESCAPE above the control row (bottom-centre)');
  assert.ok(!PAGE.includes("top: '20px', right: '20px'"), 'ESCAPE no longer top-right — that corner is the fullscreen orb now');
  assert.ok(SCENE.includes("top: '76px'"), 'wave HUD below the hint pill and the fullscreen orb');
  assert.ok(!SCENE.includes("top: '20px'"), 'no HUD left at the old top-20px spot');
});

// ── the drag: full swipe = 180°, eased at 20/s, turns the facing ───

test('a full swipe turns 180° (dragLookStep, shared)', () => {
  const turn = lookTurnForDrag(390, 390);
  assert.ok(approx(turn, Math.PI), 'full-viewport drag right is a 180° turn');
  const next = dragLookStep({ yaw: 0, pitch: 0 }, 390, 0, 390);
  assert.ok(approx(next.yaw, -Math.PI), 'drag right turns the facing by -PI (three.js convention: yaw decreases, look right)');
  const half = dragLookStep({ yaw: 0, pitch: 0 }, 195, 0, 390);
  assert.ok(approx(half.yaw, -Math.PI / 2), 'half swipe is 90°');
});

test('the live facing eases toward the drag target at 20/s', () => {
  let yaw = 0;
  for (let i = 0; i < 60; i++) yaw = dampLookAngle(yaw, -Math.PI, 1 / 60);
  assert.ok(Math.abs(yaw + Math.PI) < 0.01, `1 s of damping nearly reaches the target (yaw ${yaw})`);
  const quick = dampLookAngle(0, -Math.PI, 1 / 60);
  assert.ok(quick < 0 && quick > -Math.PI, 'one frame moves part-way, never snaps');
});

// ── the walker at scene scale ───────────────────────────────────────

test('the walker crosses the desert at scene speed (350/s, the minions’ pace)', () => {
  const w = createWalker({ x: 0, z: 1000, yaw: 0, pitch: 0 });
  for (let i = 0; i < 60; i++) stepWalker(w, { fwd: 1, strafe: 0 }, 1 / 60, WORLD);
  assert.ok(approx(w.pos.z, 650, 1), `1 s forward covers ~350 (z ${w.pos.z}, was 1000)`);
  assert.ok(approx(w.pos.x, 0, 1e-9), 'straight ahead, no strafe drift');
  const cam = walkerCamera(w, { eye: EYE, groundHeight: hamunaptraGroundHeight });
  assert.ok(approx(cam.y, EYE, 1e-9), `camera flies at the scene altitude, eye 50 (y ${cam.y})`);
});

test('the walker stays inside the arena (±9000 box)', () => {
  const w = createWalker({ x: 0, z: 1000, yaw: 0, pitch: 0 });
  for (let i = 0; i < 60 * 60; i++) stepWalker(w, { fwd: 1, strafe: 0 }, 1 / 60, WORLD);
  assert.ok(w.pos.z >= -9000, `never past the far wall (z ${w.pos.z})`);
  assert.ok(approx(w.pos.z, -9000, 1), 'clamped at the far wall');
});

test('JUMP hops and lands back at the scene altitude', () => {
  const w = createWalker({ x: 0, z: 1000, yaw: 0, pitch: 0 });
  stepWalker(w, { fwd: 0, strafe: 0, jump: true }, 1 / 60, WORLD);
  assert.ok(!w.grounded, 'jump leaves the ground');
  assert.ok(w.jumpY > 0, 'airborne height grows');
  let airborne = 0;
  for (let i = 0; i < 120 && !w.grounded; i++) {
    stepWalker(w, { fwd: 0, strafe: 0 }, 1 / 60, WORLD);
    airborne++;
  }
  assert.ok(w.grounded, 'lands again');
  assert.ok(airborne >= 30 && airborne <= 60, `a visible hop, ~0.8 s in the air (${airborne} frames)`);
  const cam = walkerCamera(w, { eye: EYE, groundHeight: hamunaptraGroundHeight });
  assert.ok(approx(cam.y, EYE, 1e-9), 'lands back at eye 50');
});

test('the tunnel descension survives: the eye lands at -80 just inside the mouth', () => {
  assert.equal(hamunaptraGroundHeight(0, 1000), 0, 'flat desert outside the mouth');
  assert.equal(hamunaptraGroundHeight(0, 0), 0, 'the old rule only descends for z > 0 — the exact origin line stays flat');
  assert.equal(hamunaptraGroundHeight(0, 1), -130, 'tunnel floor just inside the mouth');
  const cam = walkerCamera(createWalker({ x: 0, z: 1, yaw: 0, pitch: 0 }), { eye: EYE, groundHeight: hamunaptraGroundHeight });
  assert.ok(approx(cam.y, -80, 1e-9), `camera at -80 just inside the mouth (y ${cam.y}) — the old descension height`);
  assert.ok(hamunaptraGroundHeight(0, 300) < 0 && hamunaptraGroundHeight(0, 300) > -130, 'halfway in, halfway down');
  assert.equal(hamunaptraGroundHeight(0, -100), 0, 'behind the origin (z < 0) stays flat');
});

// ── combat is tap-only ──────────────────────────────────────────────

test('combat fires on click with a delta guard — a look-drag never shoots', () => {
  assert.ok(SCENE.includes('onClick={(e) => { if (e.delta > 12) return; hitMinion(e); }}'), 'minions: tap-only');
  assert.ok(SCENE.includes('onClick={(e) => { if (e.delta > 12) return; hitAnubis(e); }}'), 'Anubis: tap-only');
  assert.ok(!SCENE.includes('onPointerDown={hitMinion}'), 'no pointer-down minion fire');
  assert.ok(!SCENE.includes('onPointerDown={hitAnubis}'), 'no pointer-down Anubis fire');
  assert.ok(SCENE.includes('enemies[id].hp -= 50'), 'minion damage untouched: -50, two shots');
  assert.ok(SCENE.includes('prev - 10'), 'Anubis damage untouched: -10');
});
