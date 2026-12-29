// Backpack straight + Omega house video + courage posture +
// wizard staff combat (Merlin Dec 28 2026 late).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { couragePosture, staffCombatPose, STAFF_COMBO } from '../lib/combat/conviction.js';
import { backpackStraighten, BACKPACK_PANEL, BACKPACK_PANEL_LOCAL, BACKPACK_SHELL } from '../lib/world/facing-law.js';
import { BACKPACK_AD_PANEL } from '../lib/billboards/ad-surfaces.js';

let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// Courage: hunched profile stands straight, caps hold.
const c = couragePosture({ lean: 0.19, crouch: 0.1, headTilt: 0.2, sway: 0.065 });
ok(c.lean <= 0.025 && c.crouch <= 0.02 && c.headTilt <= 0.03, 'slouch taken out');
ok(c.chestLift > 0, 'chest open');
ok(couragePosture({}).lean <= 0.025, 'defaults straight');
// Staff combo cycle + guard + two-hand targets finite.
ok(STAFF_COMBO.length === 8, 'eight-move Skyrim-merged combo');
for (let s = 0; s < 8; s++) {
  const g = staffCombatPose({ step: s, p: 0.14 });
  const h = staffCombatPose({ step: s, p: 0.55 });
  ok(g.move === STAFF_COMBO[s], 'move cycles ' + s);
  ok(g.e < 0 && h.e > 0.9, 'gather then strike ' + s);
  for (const k of ['weaponArmX','freeArmX','weaponFlex','freeFlex','chestYaw','stepIn'])
    ok(Number.isFinite(h[k]), k + ' finite ' + s);
}
ok(staffCombatPose({ step: 9, p: 0.5 }).move === 'side', 'step wraps');
const guard = staffCombatPose({ guarding: true });
ok(guard.move === 'middle-block' && guard.guarding, 'middle block guard');
ok(staffCombatPose({ step: 2, p: 0.55 }).stepIn > staffCombatPose({ step: 0, p: 0.55 }).stepIn, 'thrust steps in deepest');
// Backpack straight: counter-rotation exact, panel fills shell.
const st = backpackStraighten({ gaitLeanX: -0.2, gaitRollZ: 0.07, gaitSquashY: 0.9 });
ok(Math.abs(st.rotationX - 0.2) < 1e-9 && Math.abs(st.rotationZ + 0.07) < 1e-9, 'counter-rotates gait tilt');
ok(Math.abs(st.scaleY - 1 / 0.9) < 1e-9, 'squash compensated');
ok(backpackStraighten({}).rotationX === 0, 'idle square');
ok(BACKPACK_PANEL.w < BACKPACK_SHELL.w && BACKPACK_PANEL.h < BACKPACK_SHELL.h, 'panel inside shell face');
ok(BACKPACK_PANEL_LOCAL.x === 0 && BACKPACK_PANEL_LOCAL.y === 0, 'panel centred');
ok(BACKPACK_PANEL_LOCAL.z > BACKPACK_SHELL.d / 2, 'panel proud of shell');
ok(BACKPACK_AD_PANEL.widthM === BACKPACK_PANEL.w && BACKPACK_AD_PANEL.heightM === BACKPACK_PANEL.h, 'ad inventory matches panel');
// Wiring pins.
const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const ad = read('app/skyscraper/components/AdPanel.jsx');
ok(ad.includes('houseVideoCache') && ad.includes('houseVideoSrc'), 'one shared house video load');
ok(ad.includes('enabled && creativeTex ? creativeTex : (houseVideoTex'), 'advertiser overrides house video');
const nx = read('app/skyscraper/components/NexusEngine.jsx');
ok(nx.includes('houseVideoSrc={OMEGA_FLAG_VIDEO_SRC}'), 'Omega video on backpack');
ok(nx.includes('backpackStraighten({'), 'pack counter-rotated in engine');
ok((nx.match(/courage: true/g) || []).length >= 4, 'courage on self updates');
ok(nx.includes("selfHandle.update('staff'"), 'staff form driven');
const pd = read('lib/kombat/pose-driver.js');
ok(pd.includes('couragePosture(profile)') && pd.includes("pose === 'staff'"), 'driver courage + staff branch');
const te = read('lib/characters/travelling-embodiment.js');
ok(te.includes('courage: true'), 'travelling body stands straight');
ok(staffCombatPose({ step: 7, p: 0.55 }).castTier === 'master-storm', 'finisher master storm');
ok(staffCombatPose({ step: 4, p: 0.55 }).castTier === 'rune', 'chain finisher rune');
ok(staffCombatPose({ counter: true, p: 0.55 }).move === 'counter', 'perfect counter out of block');
ok(staffCombatPose({ step: 5, p: 0.55 }).move === 'bash', 'block bash in combo');
console.log(`backpack-staff-courage ${n} checks pass`);
// Skyrim merge pins (appended checks run after the count above).
