// tests/enyo-ads.test.mjs — headless tests for the ENYO ADS round
// (lib/enyo/aim.js + per-weapon ADS stats in lib/enyo-bots.js +
// engine wiring in app/enyo/page.jsx). Run: node tests/enyo-ads.test.mjs
// (repo root). No browser, no network — asserts on the pure stance
// state machine, the weapon stats, and source-level pins on the engine.
// Proves:
//   * ADS — tighter spread than hip at every movement state, per weapon
//   * FOV — zooms in with the aim blend, per weapon
//   * STANCES — sprint cancels ADS, firing cancels sprint, aim held
//     while sprinting engages when the sprint ends
//   * SPEED/SENSITIVITY — ADS slows movement and steadies the look
//   * POSE — viewmodel carries per-weapon hip/aim poses, sprint lowers
//     the gun; the engine wires right-mouse + AIM orb + FOV + pose
import { readFileSync } from 'fs';
import { WEAPONS, WEAPON_KEYS } from '../lib/enyo-bots.js';
import {
  HIP_FOV,
  ADS_MOVE_SCALE,
  ADS_LOOK_SCALE,
  createAimState,
  setAimInput,
  setSprintHeld,
  setFiring,
  updateAim,
  moveSpeedScale,
  lookScale,
  spreadFor,
  fovFor,
} from '../lib/enyo/aim.js';

let passed = 0;
let failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// --- weapon ADS stats ---------------------------------------------------------
for (const k of WEAPON_KEYS) {
  const w = WEAPONS[k];
  t(`${k}: ADS spread tighter than hip`, w.adsSpreadDeg > 0 && w.adsSpreadDeg < w.spreadDeg);
  t(`${k}: ADS move spread sane`, w.adsMoveSpreadDeg >= 0 && w.adsMoveSpreadDeg < w.moveSpreadDeg + 2);
  t(`${k}: ADS FOV zooms in (hip ${HIP_FOV})`, w.adsFov > 30 && w.adsFov < HIP_FOV);
  t(`${k}: ADS still tighter than hip moving`, w.adsSpreadDeg < w.spreadDeg + w.moveSpreadDeg);
}
t('marksman zooms hardest', WEAPONS.marksman.adsFov < WEAPONS.rifle.adsFov && WEAPONS.rifle.adsFov < WEAPONS.smg.adsFov);
t('marksman ADS tightest', WEAPONS.marksman.adsSpreadDeg < WEAPONS.rifle.adsSpreadDeg && WEAPONS.rifle.adsSpreadDeg < WEAPONS.smg.adsSpreadDeg);

// --- spreadFor ------------------------------------------------------------------
for (const k of WEAPON_KEYS) {
  const w = WEAPONS[k];
  t(`${k}: ADS planted tightest`, spreadFor(w, false, true) < spreadFor(w, false, false));
  t(`${k}: ADS moving beats hip moving`, spreadFor(w, true, true) < spreadFor(w, true, false));
  t(`${k}: ADS moving worse than ADS planted`, spreadFor(w, true, true) > spreadFor(w, false, true));
  t(`${k}: hip moving worse than hip planted`, spreadFor(w, true, false) > spreadFor(w, false, false));
}

// --- fovFor -----------------------------------------------------------------------
t('fov: hip blend 0 is HIP_FOV', approx(fovFor(WEAPONS.rifle, 0), HIP_FOV));
t('fov: full blend is the weapon ADS FOV', approx(fovFor(WEAPONS.rifle, 1), WEAPONS.rifle.adsFov));
t('fov: half blend is the midpoint', approx(fovFor(WEAPONS.rifle, 0.5), (HIP_FOV + WEAPONS.rifle.adsFov) / 2));
t('fov: marksman zooms further than rifle', fovFor(WEAPONS.marksman, 1) < fovFor(WEAPONS.rifle, 1));

// --- stance state machine ---------------------------------------------------------
{
  const s = createAimState();
  t('state: fresh is hip, gun up', !s.aiming && !s.sprinting && !s.firing && s.blend === 0 && s.sprintBlend === 0);
  t('state: hold aim engages ADS', setAimInput(s, true) === true && s.aiming);
  t('state: release aim drops ADS', setAimInput(s, false) === false && !s.aiming);
}
{
  // Sprint cancels ADS; aim held through the sprint engages when it ends.
  const s = createAimState();
  setAimInput(s, true);
  t('state: sprint cancels ADS', setSprintHeld(s, true) === true && s.sprinting && !s.aiming);
  t('state: aim held during sprint does nothing', setAimInput(s, true) === false && !s.aiming);
  setSprintHeld(s, false);
  t('state: sprint end with aim held re-engages ADS', s.aiming === true);
  setAimInput(s, false);
  t('state: release after re-engage drops ADS', !s.aiming);
}
{
  // Firing cancels the sprint and blocks a new one while held.
  const s = createAimState();
  setSprintHeld(s, true);
  t('state: firing cancels sprint', setFiring(s, true) === true && !s.sprinting);
  t('state: sprint blocked while trigger held', setSprintHeld(s, true) === false && !s.sprinting);
  setFiring(s, false);
  t('state: sprint allowed once trigger released', setSprintHeld(s, true) === true && s.sprinting);
  t('state: aim while sprinting still blocked', setAimInput(s, true) === false);
}
{
  // Blends ease toward the stance and settle exactly.
  const s = createAimState();
  setAimInput(s, true);
  for (let i = 0; i < 120; i++) updateAim(s, 1 / 60); // 2 s
  t('blend: reaches 1 while aiming', s.blend === 1);
  t('blend: sprint blend stays 0 while aiming', s.sprintBlend === 0);
  setAimInput(s, false);
  for (let i = 0; i < 120; i++) updateAim(s, 1 / 60);
  t('blend: returns to 0 on release', s.blend === 0);
  setSprintHeld(s, true);
  for (let i = 0; i < 120; i++) updateAim(s, 1 / 60);
  t('blend: sprint blend reaches 1 while sprinting', s.sprintBlend === 1);
  t('blend: aim blend stays 0 while sprinting', s.blend === 0);
  setSprintHeld(s, false);
  for (let i = 0; i < 120; i++) updateAim(s, 1 / 60);
  t('blend: sprint blend returns to 0', s.sprintBlend === 0);
}
{
  // Speed + sensitivity follow the stance, not the blend.
  const s = createAimState();
  t('speed: hip is full speed', moveSpeedScale(s) === 1);
  t('look: hip is full sensitivity', lookScale(s) === 1);
  setAimInput(s, true);
  t('speed: ADS slows movement', moveSpeedScale(s) === ADS_MOVE_SCALE && ADS_MOVE_SCALE < 1);
  t('look: ADS steadies the look', lookScale(s) === ADS_LOOK_SCALE && ADS_LOOK_SCALE < 1);
  setSprintHeld(s, true);
  t('speed: sprint is full speed (ADS cancelled)', moveSpeedScale(s) === 1);
  t('look: sprint is full sensitivity', lookScale(s) === 1);
}

// --- engine wiring (source-level pins on page.jsx) --------------------------------
{
  const page = readFileSync(new URL('../app/enyo/page.jsx', import.meta.url), 'utf8');
  t('page: imports the aim module', /from '@\/lib\/enyo\/aim'/.test(page));
  t('page: right mouse holds aim', /e\.button === 2[\s\S]{0,200}setAimInput\(aim, true\)/.test(page));
  t('page: right mouse release drops aim', /e\.button === 2[\s\S]{0,120}setAimInput\(aim, false\)/.test(page));
  t('page: context menu suppressed for right-click aim', /addEventListener\('contextmenu'/.test(page));
  t('page: spread comes from spreadFor', /const spread = spreadFor\(w, moving, aim\.aiming\)/.test(page));
  t('page: firing syncs the stance machine', /setFiring\(aim, player\.firing \|\| player\.triggerHeld\)/.test(page));
  t('page: sprint resolved through the stance machine', /setSprintHeld\(aim, wantSprint\)/.test(page));
  t('page: ADS slows movement in the loop', /moveSpeedScale\(aim\)/.test(page));
  t('page: look sensitivity scales with ADS (mouse)', /0\.0022 \* lookScale\(aim\)/.test(page));
  t('page: look sensitivity scales with ADS (touch)', /0\.0048 \* lookScale\(aim\)/.test(page));
  t('page: FOV follows the aim blend', /const targetFov = fovFor\(w, aim\.blend\)/.test(page));
  t('page: FOV writes back to the camera', /camera\.fov = targetFov;[\s\S]{0,80}camera\.updateProjectionMatrix\(\)/.test(page));
  t('page: viewmodel lerps to the ADS pose', /hip\.z \+ \(ap\.z - hip\.z\) \* b/.test(page));
  t('page: sprint lowers the viewmodel', /SPRINT_LOWER_Y \* sb/.test(page));
  t('page: sprint tilts the muzzle down', /SPRINT_TILT \* sb/.test(page));
  t('page: fire kick leaves from the blended rest pose', /hipPose\.z \+ \(.*aimPose\.z - .*hipPose\.z\) \* aim\.blend/.test(page));
  t('page: death drops the stance', /Death drops the stance/.test(page));
  t('page: lock loss drops the aim', /losing the lock drops the aim/.test(page));
  t('page: engine exposes setAiming', /setAiming\(v\) \{[\s\S]{0,160}setAimInput\(aim, v\)/.test(page));
  t('page: viewmodel carries hip + aim poses', /hipPose: \{ x: 0\.28, y: -0\.26, z: -0\.5 \}/.test(page) && /aimPose: \{ x: 0, y: -sightY, z: -0\.42 \}/.test(page));
  t('page: sight heights per weapon', /weaponKey === 'marksman' \? 0\.145 : weaponKey === 'smg' \? 0\.115 : 0\.125/.test(page));
  // CoD toggle (Dec 3 pick — supersedes hold-to-aim): every press flips ADS
  // on/off via aimTapEnd (pure flip, no press-duration measurement — a slow
  // frame rate misreads taps as holds). The orb is still a plain circle in
  // the FIRE cluster; only its press handler grew, so the window below is
  // wider than the ADS round's.
  t('page: AIM orb is a plain circle, tap to toggle', /aimTapEnd\(aimToggleRef\.current\.latched/.test(page) && /aria-label="Aim down sights"/.test(page));
  t('page: AIM orb has no overlap class (sits in the FIRE cluster)', /flex items-end gap-3[\s\S]{0,1400}aria-label="Aim down sights"/.test(page));
  t('page: reticle tightens while aiming', /aiming \? 'scale-75' : ''/.test(page));
  t('page: menu teaches right-click aim', /Right click<\/span> — aim down sights/.test(page));
  t('page: menu teaches touch AIM', /tap AIM to aim \(tap again to leave\)/.test(page));
  t('page: no ADS rectangle (orb law)', !/AIM[^<]{0,80}rounded-lg|rounded-\[10px\][^<]{0,40}AIM/.test(page));
}

console.log(`\nenyo-ads: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
