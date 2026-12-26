// tests/life-3d-training-styles.test.mjs — Merlin, Dec 26 2026:
// "/life should be converted to a 3d game" + "/training-grounds
// needs a wrap and training should be for each fighting and
// weapons style/type?"
// Run: node tests/life-3d-training-styles.test.mjs (repo root).
import { readFileSync, existsSync } from 'fs';
import assert from 'node:assert/strict';
import {
  LIFE_WRAPS, WORLD_W, worldHeight, toWorldX, toWorldY, ringPose, bodyPose, sparkPose,
} from '../lib/life/world.js';
import { createMatrix, bodyAngle } from '../app/life/orbits.js';
import { createGame, startGame } from '../app/life/game.js';
import {
  TRAINING_STYLES, WEAPON_FORM_CLASSES, styleById, formsForStyle, formLabel,
  styleRangeM, drillDamage, createStyleProgress, recordStyleHit, styleMastered,
  drilledWeaponClasses, TRAINING_MASTERY_HITS,
} from '../lib/training-ground/styles.js';

let passed = 0;
function t(name, cond) {
  assert.ok(cond, name);
  passed++;
}
const read = (rel) => readFileSync(rel, 'utf8');

/* --- Life 3D world law --- */
for (const [k, file] of Object.entries(LIFE_WRAPS)) {
  t(`life wrap ${k} exists on disk`, existsSync(`public${file}`));
}
{
  const g = createGame(800, 600, 7);
  t('world x maps centre to 0', Math.abs(toWorldX(g, 400)) < 1e-9);
  t('world x maps edges to ±W/2', Math.abs(toWorldX(g, 800) - WORLD_W / 2) < 1e-9);
  t('world y flips screen down to up', toWorldY(g, 0) > 0 && toWorldY(g, 600) < 0);
  const portrait = createGame(390, 844, 7);
  t('portrait field stretches taller', worldHeight(portrait) > worldHeight(g));
  startGame(g);
  const sp = sparkPose(g);
  t('spark pose finite', Number.isFinite(sp.x) && Number.isFinite(sp.y));
}
{
  const m = createMatrix(12345);
  t('six rings', m.orbits.length === 6);
  m.orbits.forEach((orbit, i) => {
    const rp = ringPose(orbit, i);
    t(`ring ${i} radius positive, behind playfield`, rp.radius > 3 && rp.z < 0);
    orbit.bodies.forEach((body) => {
      const bp = bodyPose(orbit, body, i, 10);
      const a = bodyAngle(orbit, body, 10);
      t('body keeps matrix angle sync',
        Math.abs(bp.x - Math.cos(a) * rp.radius) < 1e-9
        && Math.abs(bp.y - Math.sin(a) * rp.radius) < 1e-9);
    });
  });
}
{
  const page = read('app/life/page.jsx');
  const world = read('components/life/LifeWorld.jsx');
  t('life page mounts the 3D world', page.includes('LifeWorld'));
  t('life 2D canvas renderer deleted', !existsSync('app/life/canvas.js'));
  t('life title letters wear the letter wrap', page.includes('LIFE_WRAPS.letter'));
  t('life orbs wear the orbs wrap', page.includes('art={LIFE_WRAPS.orbs}'));
  t('life joystick is universal controls', page.includes('ControlsCore'));
  t('life world: no bare flat mesh materials',
    !/MeshStandardMaterial\(\{\s*color:/.test(world));
  t('life world: wraps mirrored', world.includes('MirroredRepeatWrapping'));
  t('life world: webgl failure honest', world.includes('onWebglFail'));
}

/* --- Training styles register --- */
{
  t('eleven styles drilled', TRAINING_STYLES.length === 11);
  const drilled = drilledWeaponClasses();
  for (const cls of WEAPON_FORM_CLASSES) {
    t(`weapon class ${cls} has training`, drilled.includes(cls));
  }
  const ids = TRAINING_STYLES.map((s) => s.id);
  t('style ids unique', new Set(ids).size === ids.length);
  for (const s of TRAINING_STYLES) {
    t(`${s.id} has forms`, formsForStyle(s).length >= 3);
    t(`${s.id} has a drill line`, s.drill.length > 20);
    t(`${s.id} range sane`, styleRangeM(s) >= 4);
  }
  t('martial drills the taught cycle', formsForStyle('martial').includes('round-kick'));
  t('saber weaves the Force', formsForStyle('saber').includes('force-throw')
    && formsForStyle('saber').includes('force-grip'));
  t('staff is ranged elemental', styleById('staff').ranged && styleById('staff').elemental);
  t('form labels human', formLabel('diagonal-right') === 'Diagonal right');
  // Damage law reads.
  t('martial combo climbs to 200%', drillDamage('martial', { streak: 1 }).dmg === 10
    && drillDamage('martial', { streak: 7 }).dmg === 40);
  t('built-in finisher 200%', drillDamage('builtin', { streak: 4 }).dmg === 40);
  const near = drillDamage('bow', { distanceM: 3 }).dmg;
  const far = drillDamage('bow', { distanceM: 29 }).dmg;
  t('ranged falloff with distance', far < near);
  const equipped = { name: 'Test Axe', meta: { weaponClass: 'axe', damage: 55 } };
  const withWeapon = drillDamage('axe', { equipped });
  t('equipped weapon rating drives its style', withWeapon.dmg === 55 && withWeapon.usedEquipped);
  const wrongStyle = drillDamage('blade', { equipped });
  t('equipped weapon does not leak into other styles', !wrongStyle.usedEquipped);
  // Progress.
  let progress = createStyleProgress();
  for (let i = 0; i < TRAINING_MASTERY_HITS; i++) progress = recordStyleHit(progress, 'blade', 3);
  t('mastery at the hit count', styleMastered(progress, 'blade'));
  t('other styles not mastered', !styleMastered(progress, 'bow'));
  t('best streak kept', progress.blade.bestStreak === 3);
}
{
  const page = read('app/training-ground/page.jsx');
  for (const file of [
    'training-ground-background.jpg', 'training-ground-hero.jpg',
    'training-ground-letter.jpg', 'training-ground-orbs.jpg',
    'training-ground-panel.jpg',
  ]) {
    t(`training wrap ${file} on disk`, existsSync(`public/textures/worlds-seasonal-play/${file}`));
    t(`training page wears ${file}`, page.includes(file));
  }
  t('training: no bare flat mesh materials',
    !/MeshStandardMaterial\(\{\s*color:/.test(page));
  t('training: wraps mirrored', page.includes('MirroredRepeatWrapping'));
  t('training: style picker orbs', page.includes('TRAINING_STYLES.map'));
  t('training: ranged projectiles fly', page.includes('fireProjectile'));
  t('training: progress saved on device', page.includes('PROGRESS_KEY'));
  t('training: ring practice kept', page.includes('resolveIncomingHit') && page.includes('sentryDetectionRadius'));
  const config = read('next.config.js');
  t('plural /training-grounds lands on the ground',
    config.includes("source: '/training-grounds'") && config.includes("destination: '/training-ground'"));
}

console.log(`life-3d-training-styles: ${passed} passed`);
