// Universal vitals only + creature law (Merlin Dec 21 2026):
// "delete any localized hp and such... this becomes our universal
// system" + "realistic health+shields all creatures species/size/
// tier law, Sentinel dragons invulnerable, companions".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  creatureVitalsFor, damageCreature, tickCreature, respawnCreature,
  creatureBarFractions, normalizeSpecies,
} from '../lib/combat/creature-vitals.js';
import {
  vitalsNow, vitalsDamage, vitalsHeal, vitalsRespawn,
  vitalsSpendStamina, __resetVitalsMemory,
} from '../lib/vitals/bridge.js';

test('bridge: one universal pool, shield-first via store record', () => {
  __resetVitalsMemory();
  assert.equal(vitalsNow().hp, 100);
  assert.equal(vitalsDamage(30).hp, 70);
  assert.equal(vitalsHeal(10).hp, 80);
  assert.equal(vitalsSpendStamina(9).stamina, 91);
  assert.equal(vitalsRespawn().hp, 100);
  assert.equal(vitalsDamage(999).dead, true);
  vitalsRespawn();
});

test('creature law: species, size, tier, shield', () => {
  assert.equal(creatureVitalsFor({ species: 'human' }).maxHp, 60);
  assert.equal(creatureVitalsFor({ species: 'rat' }).maxHp, 10);
  const tri = creatureVitalsFor({ species: 'triceratops' });
  assert.ok(tri.maxShield > 100); // armoured frill shield
  const boss = creatureVitalsFor({ species: 'orc', tier: 'boss' });
  assert.equal(boss.maxHp, 320); assert.equal(boss.maxShield, 112);
  // size scaling: baby raptor frailer than adult
  assert.ok(creatureVitalsFor({ species: 'raptor', sizeM: 1 }).maxHp
    < creatureVitalsFor({ species: 'raptor' }).maxHp);
  assert.equal(normalizeSpecies('Tyrannosaurus Rex'), 't-rex');
});

test('creature damage shield-first, regen, death, respawn', () => {
  const c = creatureVitalsFor({ species: 'dragon' });
  const r = damageCreature(c, 100, 1000);
  assert.equal(r.absorbed, 100); assert.equal(c.hp, c.maxHp);
  tickCreature(c, 10, 1000 + 7000);
  assert.ok(c.shield > c.maxShield - 100); // shield regens after delay
  damageCreature(c, 99999);
  assert.equal(c.dead, true);
  respawnCreature(c);
  assert.equal(c.hp, c.maxHp); assert.equal(c.dead, false);
  assert.deepEqual(creatureBarFractions(c), { hpFrac: 1, shieldFrac: 1 });
});

test('Sentinel dragons invulnerable; companions at Merlin sizes', () => {
  const s = creatureVitalsFor({ species: 'dragon', sentinel: true });
  const r = damageCreature(s, 99999);
  assert.equal(r.invulnerable, true); assert.equal(s.hp, s.maxHp);
  assert.equal(creatureVitalsFor({ species: 'raptor', sizeM: 1.5 }).maxHp, 53);
  const trex = creatureVitalsFor({ species: 't-rex', sizeM: 1.0 });
  assert.equal(trex.maxHp, 96); assert.ok(trex.maxShield > 0);
});

test('no localized player HP in converted hosts (pins)', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  for (const p of ['app/enyo/page.jsx', 'app/excalibur/scene.js',
    'app/middle-earth/orcs.js', 'lib/gta/player.js']) {
    assert.match(read(p), /vitalsDamage|vitalsNow|vitalsRespawn/, p);
  }
  assert.doesNotMatch(read('app/hawkins/engine.js'), /P\.health/);
  assert.match(read('lib/combat/creature-vitals.js'), /invulnerable/);
  assert.match(read('components/combat/CreatureHealthBar.jsx'), /INVULNERABLE/);
});

test('exact HUD layout: no overlaps phone sizes, columns even', async () => {
  const { hudRects, rectsOverlap, HUD_LEFT, HUD_RIGHT, HUD_ORB } =
    await import('../lib/world/hud-layout.js');
  for (const [w, h] of [[390, 844], [390, 660]]) {
    const r = hudRects(w, h); const ks = Object.keys(r);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      assert.equal(rectsOverlap(r[ks[i]], r[ks[j]]), false, `${w}x${h} ${ks[i]}/${ks[j]}`);
    }
  }
  assert.equal(HUD_LEFT.directory.top - HUD_LEFT.message.top, 68);
  assert.equal(HUD_LEFT.character.top - HUD_LEFT.directory.top, 68);
  assert.equal(HUD_RIGHT.attack.top - HUD_RIGHT.pack.top, 68);
  // JUMP bottom-right; FIRE/RELOAD/SWAP rest between PACK and JUMP.
  assert.equal(HUD_RIGHT.jump.bottom, 24);
  assert.ok(HUD_RIGHT.fire.bottom > HUD_RIGHT.jump.bottom);
  assert.ok(HUD_RIGHT.reload.bottom > HUD_RIGHT.fire.bottom);
  assert.ok(HUD_RIGHT.swap.bottom > HUD_RIGHT.reload.bottom);
  assert.ok(HUD_RIGHT.aim.right > HUD_RIGHT.fire.right);
  for (const o of [...Object.values(HUD_LEFT), HUD_RIGHT.pack, HUD_RIGHT.jump, HUD_RIGHT.attack]) {
    assert.equal(o.size, HUD_ORB);
  }
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('app/skyscraper/page.jsx'), /omega-letter/);
  assert.match(read('app/skyscraper/components/NexusEngine.jsx'), /DEMOGORGON/);
  assert.doesNotMatch(read('app/skyscraper/components/NexusEngine.jsx'), /TARGET \{Math\.ceil/);
  assert.match(read('components/vitals/VitalsHud.jsx'), /SOUL HEAT/);
});

test('universal vehicle entry: stop reach grab pull open sit, exit reverse, hijack heat', async () => {
  const { vehicleEntryPose, hijackConsequence, ENTRY_PHASES, ENTRY_DURATION_S } =
    await import('../lib/world/vehicle-entry.js');
  const car = { x: 10, z: 20, heading: 0 };
  assert.deepEqual(ENTRY_PHASES.map((p) => p.id),
    ['stop', 'reach', 'grab', 'pull', 'open', 'enter']);
  const reach = vehicleEntryPose(0.85, car);
  const pull = vehicleEntryPose(1.5, car);
  const open = vehicleEntryPose(2.0, car);
  const seated = vehicleEntryPose(ENTRY_DURATION_S, car);
  assert.ok(reach.char.reachArm < -1, 'near arm reaches handle');
  assert.ok(Math.abs(pull.doorAngle) > 0.1, 'pull unlatches door');
  assert.ok(open.char.otherArm < -1, 'other arm opens door');
  assert.ok(Math.abs(open.doorAngle) > Math.abs(pull.doorAngle));
  assert.equal(seated.char.seated, true);
  assert.equal(Math.abs(seated.doorAngle), 0, 'door shut once seated');
  const exitStart = vehicleEntryPose(0, car, { exiting: true });
  const exitEnd = vehicleEntryPose(ENTRY_DURATION_S, car, { exiting: true });
  assert.equal(exitStart.char.seated, true);
  assert.equal(exitEnd.char.seated, false);
  assert.equal(hijackConsequence({ hadDriver: false }).heat, 0);
  const hj = hijackConsequence({ hadDriver: true, witnesses: 5 });
  assert.equal(hj.driverEjected, true); assert.ok(hj.heat >= 1);
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('components/nyc/NycScene.jsx'), /vehicleEntryPose/);
  assert.match(read('app/new-york-city/page.jsx'), /GRAB CAR/);
  assert.match(read('app/statue-of-liberty/page.jsx'), /infoOpen && POIS\.map/);
});
