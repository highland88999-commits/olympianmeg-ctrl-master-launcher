import assert from 'node:assert';
import {
  isTwoHanded, canOffhand, isYoda, offhandEntryFor, freeHandFor,
  strikeHandFor, dualWieldPose, staffCombatFormFor, yodaStaffPose,
  STAFF_COMBAT_FORMS,
} from '../lib/combat/dual-wield.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n += 1; };

ok(isTwoHanded('bow') && isTwoHanded('staff') && !isTwoHanded('saber'), 'two-handed classes');
ok(canOffhand('blade') && canOffhand('firearm') && !canOffhand('bow'), 'offhand classes');
ok(isYoda('q015-yoda') && isYoda('', 'Yoda') && !isYoda('q001-luke', 'Luke'), 'yoda match');

const pack = [
  { uid: 'a', name: 'Saber', meta: { weaponClass: 'saber' } },
  { uid: 'b', name: 'Blaster', meta: { weaponClass: 'firearm' } },
  { uid: 'c', name: 'Bow', meta: { weaponClass: 'bow' } },
];
ok(offhandEntryFor(pack, 'a', 'saber') === null, 'one-weapon law: unused stays in backpack');
ok(offhandEntryFor(pack, 'a', 'bow') === null, 'two-handed main: no offhand');
ok(offhandEntryFor([pack[0]], 'a', 'saber') === null, 'one weapon: free hand empty');
ok(offhandEntryFor([pack[0], pack[2]], 'a', 'saber') === null, 'bow cannot offhand');

const yodaSaber = freeHandFor({ characterId: 'q015-yoda', equippedUid: 'a', mainClass: 'saber' });
ok(yodaSaber === null, 'yoda saber equipped: staff stays put, never both');
const yodaStaff = freeHandFor({ characterId: 'q015-yoda', equippedUid: null, mainClass: 'unarmed' });
ok(yodaStaff.kind === 'staff' && yodaStaff.weaponClass === 'staff', 'yoda nothing equipped: staff held');
const luke = freeHandFor({ characterId: 'q001-luke', equippedUid: 'a', mainClass: 'saber' });
ok(luke === null, 'one weapon held; the rest stay in the backpack');
ok(freeHandFor({ weapons: [], mainClass: 'unarmed' }) === null, 'unarmed no pack: null');

ok(strikeHandFor(0, true) === 'main' && strikeHandFor(1, true) === 'main'
  && strikeHandFor(2, true) === 'main', 'one weapon: strikes always main hand');

const mainHit = dualWieldPose({ hand: 'main', ageS: 0.17 });
ok(mainHit.form === 'main-strike' && mainHit.main.rx < -1, 'main swings through arc');
const offHit = dualWieldPose({ hand: 'offhand', ageS: 0.17 });
ok(offHit.form === 'main-strike' && offHit.offhand.rx === -0.18, 'free hand holds nothing, rests');
const guard = dualWieldPose({ guarding: true });
ok(guard.form === 'guard' && guard.main.rx < 0 && guard.offhand.rx === -0.18, 'single-weapon guard');

ok(STAFF_COMBAT_FORMS.length === 6, 'six staff combat forms');
ok(staffCombatFormFor(0) === 'around-body-spin' && staffCombatFormFor(6) === 'around-body-spin', 'form cycle');

const caneIdle = yodaStaffPose({ mode: 'walk', moving: false, tS: 3 });
ok(caneIdle.form === 'cane-plant-step' && caneIdle.spin === 0 && caneIdle.pos.x < 0, 'cane in left hand, no spin');
const caneWalkA = yodaStaffPose({ mode: 'walk', moving: true, tS: 0 });
const caneWalkB = yodaStaffPose({ mode: 'walk', moving: true, tS: 0.3 });
ok(caneWalkA.pos.z !== caneWalkB.pos.z, 'cane plants ahead each step');

for (let step = 0; step < 6; step += 1) {
  const p = yodaStaffPose({ mode: 'combat', step, tS: 1.2, strikeAgeS: 0.2 });
  ok(p.form === STAFF_COMBAT_FORMS[step], `combat form ${step} ${p.form}`);
  ok(Number.isFinite(p.pos.x + p.pos.y + p.pos.z + p.rot.x + p.rot.y + p.rot.z), 'finite pose');
}
const spinA = yodaStaffPose({ mode: 'combat', step: 0, tS: 0 });
const spinB = yodaStaffPose({ mode: 'combat', step: 0, tS: 0.4 });
ok(spinA.pos.x !== spinB.pos.x && spinB.spin > 0, 'around-body spin keeps moving');
const thrust = yodaStaffPose({ mode: 'combat', step: 4, strikeAgeS: 0.2 });
ok(thrust.pos.z < -0.7, 'thrust punches forward');

console.log(`dual-wield ${n} checks pass`);
