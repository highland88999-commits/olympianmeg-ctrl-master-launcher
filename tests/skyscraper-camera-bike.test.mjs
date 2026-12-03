// tests/skyscraper-camera-bike.test.mjs
// Headless tests for the Skyscraper camera + lightcycle round
// (Dec 2, 2026): camera controls on the shared Universal Controls
// Core (fixed joystick, JUMP orb, fullscreen orb, hint that fades),
// the lightcycle actually rides (Neo seated facing forward, bike
// full-size, camera forward down the nose), the mount/ride/elevator
// controls as plain circle orbs, no overlaps, and the elevator
// callable from the floor. Run: node tests/skyscraper-camera-bike.test.mjs
import { readFileSync } from 'fs';
import {
  dragLookStep, dampDragLook, recenterLookOffset,
  lookTurnForDrag,
} from '../lib/world/controls-core.js';
import { lookOffsetFromHeading } from '../lib/planet-walker.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
const read = (p) => readFileSync(p, 'utf8');
const near = (a, b, eps) => Math.abs(a - b) <= eps;

const page = read('app/skyscraper/page.jsx');
const engine = read('app/skyscraper/components/NexusEngine.jsx');
const radial = read('app/skyscraper/components/RadialMenu.jsx');
const elevator = read('app/skyscraper/components/Elevator.jsx');

// --- item 1: camera on the shared core ------------------------------------
// The page renders the Universal Controls Core for this world — the
// fixed joystick, the JUMP orb, the fullscreen orb and the fading
// hint all come from the core, never a per-page copy.
t('page renders ControlsCore world="skyscraper" accent #00f0ff',
  page.includes('<ControlsCore') && page.includes('world="skyscraper"') && page.includes('accent="#00f0ff"'));
t('core hint teaches the drag-look and the ride',
  /hint="[^"]*Drag to look[^"]*Ride the lightcycle[^"]*"/.test(page));
t('page passes the shared move + jump refs to the core and the engine',
  page.includes('onMove={(x, y)') && page.includes('joyRef.current') && page.includes('onJump={() => { jumpRef.current = true; }')
  && page.includes('joyRef={joyRef}') && page.includes('jumpRef={jumpRef}'));
t('page has a fullscreen toggle for the core orb',
  page.includes('onToggleFullscreen={toggleFullscreen}') && page.includes('requestFullscreen'));
t('no floating joystick div on the page (the core stick is fixed)',
  !page.includes('id="joystick-base"') && !page.includes('joystick-stick'));
t('no page-level 6 s hint div (the core hint owns it, 5 s)',
  !page.includes('Ride the lightcycle • Enter the tower • Find Hamunaptra') && !page.includes('showHint'));

// The engine runs the shared drag-look step (full swipe = 180°,
// 20/s finger tracking, 0.8/s ease-back to the drag-start heading)
// on pointer handlers over the canvas — the bespoke document
// touch/mouse look is gone.
t('engine imports the shared drag-look helpers',
  engine.includes('dragLookStep') && engine.includes('dampDragLook') && engine.includes('recenterLookOffset'));
t('engine imports lookOffsetFromHeading from planet-walker, not the core (the core does not export it)',
  engine.includes("import { lookOffsetFromHeading } from '@/lib/planet-walker'") && !/from '@\/lib\/world\/controls-core'[^;]*lookOffsetFromHeading/.test(engine));
t('engine drag-look rides on canvas pointer handlers',
  engine.includes('gl.domElement') && engine.includes("addEventListener('pointerdown'") && engine.includes("addEventListener('pointercancel'"));
t('engine has no document-level touch/mouse look handlers',
  !engine.includes('touchSurface.addEventListener') && !engine.includes("getElementById('joystick-base')"));
t('engine reads the shared joystick ref for walk + steer',
  engine.includes('joyRef') && engine.includes('joyRef.current') && engine.includes('bikeSteer.current -='));
t('engine consumes the shared jump ref (a hop, not a button of its own)',
  engine.includes('jumpRef') && engine.includes('jumpRef.current'));

// --- shared look law, pure -----------------------------------------------
// Full swipe = half a circle; half the screen = a quarter circle.
t('lookTurnForDrag: full viewport width = π (180°)',
  near(lookTurnForDrag(390, 390), Math.PI, 1e-9));
t('lookTurnForDrag: half the width = π/2 (90°)',
  near(lookTurnForDrag(195, 390), Math.PI / 2, 1e-9));
// dragLookStep: drag right looks right (yaw decreases, the
// three.js convention); drag up looks up (pitch rises), clamped.
t('dragLookStep: 195 px right on a 390 px screen turns yaw −90°',
  near(dragLookStep({ yaw: 0, pitch: 0 }, 195, 0, 390).yaw, -Math.PI / 2, 1e-9));
t('dragLookStep: drag up raises the pitch, clamped to the limit',
  near(dragLookStep({ yaw: 0, pitch: 0 }, 0, -1000, 390).pitch, 1.25, 1e-9));
// dampDragLook: the 20/s finger tracking converges in a few frames.
{
  let cur = { yaw: 0, pitch: 0 };
  for (let i = 0; i < 5; i++) cur = dampDragLook(cur, { yaw: 1, pitch: 0.5 }, 0.1);
  t('dampDragLook: 5 frames at dt=0.1 lands within 0.01 of the target',
    near(cur.yaw, 1, 0.01) && near(cur.pitch, 0.5, 0.01));
}
// recenterLookOffset: the 0.8/s ease-back is nearly home in 5 s.
{
  const eased = recenterLookOffset({ yaw: 1, pitch: 0.5 }, 5);
  t('recenterLookOffset: a 1 rad offset decays below 0.02 in 5 s',
    Math.abs(eased.yaw) < 0.02 && Math.abs(eased.pitch) < 0.02);
}
t('lookOffsetFromHeading wraps to the shortest arc',
  Math.abs(Math.abs(lookOffsetFromHeading(0, Math.PI)) - Math.PI) < 1e-9);

// --- item 2: the lightcycle rides ------------------------------------------
// The DRIVING ground raycast runs ONLY over the named DRIVE_ floor
// meshes — never scene.children. The old scene-wide raycast hit the
// SkyCycle sun-glow Sprite and threw (three r164 Sprite.raycast
// reads raycaster.camera.matrixWorld, and that raycaster never set
// .camera), aborting the whole DRIVING branch every frame: the bike
// never moved, the camera never drove, the view froze.
t('DRIVING raycast never runs over scene.children',
  !engine.includes('intersectObjects(scene.children'));
t('DRIVING raycast sets raycaster.camera (the Sprite throw)',
  engine.includes('raycaster.camera = camera'));
t('DRIVING ground raycast targets the named DRIVE_ floor meshes',
  engine.includes("startsWith('DRIVE_')") && engine.includes('driveGround'));
// The bike stays full-size while driving (the 0.05 shrink made it
// a 12 cm toy, the rider 0.35 m, and the chase camera 0.3 m behind
// the bike — inside it). The rider wrapper is 1.0: the host is
// already the 2 m figure, and the drive pose crouches it.
t('bike stays full-size while driving (no 0.05 shrink)',
  !engine.includes('lerp(currentScaleRef.current, 0.05') && engine.includes('lerp(currentScaleRef.current, 1.0, 0.1)'));
t('rider wrapper is 1.0, not 3.5 (the rider was ~3x the bike)',
  !engine.includes('scale={[3.5, 3.5, 3.5]}'));
t('driving camera looks forward down the bike nose',
  engine.includes('camera.lookAt(lookTarget)') && engine.includes('localForward'));
// MOUNT is a plain circle orb wearing the mount face — the old
// rectangle Html label is gone.
t('MOUNT label is a circle orb with the tron-mount face',
  engine.includes("borderRadius: '50%'") && engine.includes('tron-mount.webp') && !engine.includes("borderRadius: '4px'"));

// --- orbs + overlap -------------------------------------------------------
// DISMOUNT / GRID LOCK / FREE ROAM are plain circle orbs (the law),
// parked bottom-centre clear of the fixed stick (bottom 150 px).
t('DISMOUNT is an OrbButton fn="dismount"',
  page.includes('fn="dismount"') && page.includes('<OrbButton'));
t('GRID LOCK / FREE ROAM is one OrbButton fn="orbit" with a mode label',
  page.includes('fn="orbit"') && page.includes("'GRID'") && page.includes("'FREE'"));
t('no rectangle DISMOUNT / GRID LOCK / FREE ROAM buttons remain',
  !page.includes('> DISMOUNT</button>') && !page.includes('FREE ROAM: ON') && !page.includes('GRID LOCK: ON'));
t('driving orbs sit bottom-centre clear of the fixed joystick',
  page.includes("bottom: '150px'"));
t('driving orbs are tappable: the container sets pointerEvents auto (the core renders children bare, so the caller must — the probe caught the orbs dead on tap without it)',
  /bottom: '150px'[^}]*pointerEvents: 'auto'/.test(page));
// The NEXUS orb home parks above the fixed joystick (the stick
// spans bottom 14–138; the 90 px orb home puts its bottom edge at
// 152, top edge at 242) instead of under it.
t('NEXUS home is above the fixed joystick (innerHeight - 242)',
  radial.includes('window.innerHeight - 242') && !radial.includes('window.innerHeight - 110'));
// The fullscreen orb owns the top-right; SYSTEM LOGIN drops below
// it instead of under it.
t('SYSTEM LOGIN sits below the fullscreen orb (top 80px)',
  page.includes("top: '80px'"));

// --- item 3: the elevator is callable -------------------------------------
// The call button is a labelled plate at a reachable height —
// the old 0.8x1.2 m red square sat 8 m up the wall, with an 8 m
// camera-distance gate the trailing camera could almost never pass.
t('elevator call button is at reachable height (y 1.2, not 8)',
  elevator.includes('[3, 1.2, 6.05]') && !elevator.includes('[3, 8, 6.05]'));
t('elevator call button is labelled ELEVATOR (a visible Text over it)',
  elevator.includes('>ELEVATOR<'));
t('elevator tap range is generous (25 m, not the 8 m gate)',
  elevator.includes('e.distance < 25') && !elevator.includes('e.distance < 8'));
// Portal arrival: the portal used to drop the player INSIDE the
// elevator's 12x16x12 box, button behind them, walking out through
// the wall. Now they step out south of the box, facing it.
t('portal arrival steps the player out of the elevator footprint',
  engine.includes('prevFloorRef') && engine.includes('playerPos.current.set(0, 0, 10)'));

// --- item 4: elevator wrap — OPEN ITEM ------------------------------------
// No wrap in the texture database fits the Skyscraper's glass/neon
// theme (the 14 entries are Fortress ice/snow/rock, fire, rain,
// ocean, blood, acid), so no database wrap is claimed here — the
// elevator keeps its image/video POM until Merlin sends (or a wrap
// round makes) a glass/neon elevator wrap.
t('elevator claims no texture-database wrap (open item, none fits)',
  !/texturePath|TEXTURE_DATABASE|fortress-blue-light|fortress-crystal/.test(elevator));

console.log(`\nskyscraper-camera-bike: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
