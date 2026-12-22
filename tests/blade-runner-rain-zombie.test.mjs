// tests/blade-runner-rain-zombie.test.mjs — Merlin Dec 15, 2026
// ("yes and yes"): the rain wrap + zombie soul-heat / Land-of-Dead
// wiring round. Rain wears the catalog rain texture mirrored with
// animated light; zombie kills arrive in the Land of the Dead and
// feed soul heat; a kill that trips/continues Omega Fury dispatches
// the murder drones once per latch; the orb stick/drag signs are
// true; INFO is a plain circle orb; souls.sql is hardened (not run).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copyForOrigin, allCopies, LOTD_EXTRA_ORIGIN_COPIES } from '../lib/land-of-the-dead/spirits.js';
import { portalRealmByKey, PORTAL_REALMS } from '../lib/portal/realms.js';
import { dispatchMurderDrones } from '../lib/soul-control/dispatch.js';
import { emptySoulControlState, furyFor } from '../lib/soul-control/population.js';
import { orbStep, summonOrbState } from '../lib/blade-runner/orb.js';
import { ZOMBIE_TYPES } from '../lib/blade-runner/zombies.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = read('app/blade-runner/page.jsx');
const world3d = read('app/blade-runner/world3d.js');
const orbCraft = read('app/blade-runner/OrbCraft.jsx');
const hud = read('components/blade-runner/ZombiesHud.jsx');
const sql = read('supabase/souls.sql');

test('rain: catalog drop sprite, mirrored both axes, alphaTest, shimmer', () => {
  assert.match(world3d, /import \{ getParticleTexture \} from '@\/lib\/particles\/sprites';/);
  const rain = world3d.slice(world3d.indexOf('function Rain('));
  assert.match(rain, /getParticleTexture\('drop'\)/);
  assert.match(rain, /tex\.wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(rain, /tex\.wrapT = THREE\.MirroredRepeatWrapping/);
  assert.match(rain, /map=\{rainTex \|\| undefined\}/);
  assert.match(rain, /alphaTest=\{0\.02\}/);
  assert.match(rain, /Math\.sin\(clock\.elapsedTime \* 2\.7\)/, 'light animates on the wrap');
  assert.match(rain, /playerRef\.current\.x/, 'seeded around the walker');
  // One Rain component for all three cities, drop count untouched.
  assert.equal((world3d.match(/<Rain /g) || []).length, 1);
  assert.match(read('lib/blade-runner/world.js'), /RAIN_DROPS = 1400/);
  // The catalog art already exists — no new graphics needed.
  assert.match(read('lib/textures/catalog.js'), /id: 'rain-drops'/);
});

test('zombie kill -> Land of the Dead arrival named by type, origin blade-runner', () => {
  assert.match(page, /recordSoulArrival\(\{\s*kind: 'monster',\s*name: \(ZOMBIE_TYPES\[zombie\.type\] \|\| \{\}\)\.name \|\| 'Zombie',\s*origin: 'blade-runner',/);
  for (const t of Object.values(ZOMBIE_TYPES)) assert.ok(t.name, 'every type names its soul');
  // Player downed -> user arrival, once per session.
  assert.match(page, /hurt\.downed && !z\.downedSoulRecorded/);
  assert.match(page, /recordSoulArrival\(\{ kind: 'user', origin: 'blade-runner', diedAt: now \}\)/);
  assert.match(page, /z\.downedSoulRecorded = false;/, 'reset per session');
});

test('omega fury: dispatch once per latch, only from a Blade Runner kill', () => {
  assert.match(page, /checkOmegaFury\(now\);/, 'checked after the kill');
  assert.match(page, /if \(furyDispatchRef\.current === latch\) return;/, 're-entry guard');
  assert.match(page, /dispatchMurderDrones\(state, \{/);
  assert.match(page, /saveSoulControlState\(cleared\)/, 'cleared state saved before travel');
  assert.match(page, /window\.location\.assign\(\(outcome && outcome\.travelTo\) \|\| '\/hell'\)/);
  // No dispatch on entry/load/poll: the only call site is the kill path.
  assert.equal((page.match(/checkOmegaFury\(now\)/g) || []).length, 1, 'kill call only — never on entry/poll');
});

test('dispatchMurderDrones clears fury and travels to the Lake of Fire', async () => {
  const state = emptySoulControlState();
  state.fury = { active: true, trippedAt: 1234 };
  assert.equal(furyFor(state).active, true);
  const store = { v: null, setItem(k, v) { this.v = [k, v]; } };
  const { state: cleared, outcome } = await dispatchMurderDrones(state, {
    origin: 'blade-runner', trippedAt: 1234, killCount: 40,
    fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    store,
  });
  assert.equal(furyFor(cleared).active, false, 'drone kill is the clearing event');
  assert.equal(outcome.travelTo, '/hell');
  assert.equal(outcome.wasFuryActive, true);
  assert.ok(store.v, 'lake-landing flag set');
});

test('orb rig signs: stick right turns right, drag right looks right', () => {
  assert.match(orbCraft, /turn: input\.strafe \|\| 0,/);
  assert.ok(!/turn: -\(input\.strafe/.test(orbCraft), 'stick no longer inverted');
  assert.match(orbCraft, /lookYawTarget\.current -= \(input\.lookDx \|\| 0\)/);
  assert.ok(!/lookYawTarget\.current \+=/.test(orbCraft), 'drag no longer inverted');
  // turn+ is turn-right in the flight model (yaw decreases, nose swings right).
  let s = summonOrbState(0, 0, 0);
  s = { ...s, mode: 'flying', y: 10, speed: 10 };
  const right = orbStep(s, { fwd: 0, turn: 1, up: false, down: false, liftOff: false, land: false }, 0.05);
  assert.ok(right.yaw < s.yaw, 'turn+ decreases yaw = turns right');
});

test('INFO orb: shared ControlsCore INFO, no bespoke info block/orb', () => {
  // Skyscraper template (Dec 21 2026): the core owns INFO (7 s fade
  // law inside ControlsCore), the fixed stick and the REALM panel;
  // the page passes its world info in and deletes its own orb/block.
  assert.match(page, /<ControlsCore/);
  assert.match(page, /world="blade-runner"/);
  assert.match(page, /infoTitle="BLADE RUNNER"/);
  assert.match(page, /topOffsetPx=\{54\}/, 'INFO/REALM drop below the compass strip');
  assert.ok(!page.includes('infoHidden'), 'bespoke info state deleted');
  assert.ok(!page.includes('Tap to show world info'), 'invisible zone deleted');
  assert.match(page, /You are in: \{region\} · \{MODE_LABEL\[mode\]\}/, 'live region/mode rides in the core info');
});

test('overlaps: panels stand controls down; pill capped single-line', () => {
  assert.match(page, /entered && !pickerOpen && !soulOpen && !packOpen && !vaultPanelOpen && \(\s*<ControlsCore/, 'core (stick/INFO/REALM) stands down under panels');
  assert.ok(!page.includes('onStickStart'), 'bespoke floating stick deleted');
  assert.match(page, /olympus:game-orbs/, 'Concourse orb yields to the mode column');
  assert.match(page, /compassOverlayOpen/, 'top row stands down under compass overlay');
  assert.match(page, /controlsHidden=\{soulOpen \|\| packOpen \|\| vaultPanelOpen \|\| combatOn\}/);
  assert.match(hud, /controlsHidden = false/);
  assert.match(hud, /const onFoot = mode === 'walk' && !controlsHidden;/);
  assert.match(hud, /width: 34/, 'bars narrower');
  assert.match(hud, /whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'/, 'notice single-line');
  assert.match(read('components/blade-runner/MemoryVaultPanel.jsx'), /onOpenChange\(open\)/);
});

test('FIRE hold-to-repeat with cleanup; backpack docked under Leave', () => {
  assert.match(hud, /onPointerDown=\{startFireRepeat\}/);
  assert.match(hud, /onPointerUp=\{stopFireRepeat\}/);
  assert.match(hud, /onPointerLeave=\{stopFireRepeat\}/);
  assert.match(hud, /onPointerCancel=\{stopFireRepeat\}/);
  assert.match(hud, /setInterval\(/);
  assert.match(page, /<BackpackHud\s+realm="blade-runner"/);
  assert.match(page, /left-4 top-\[134px\]/, 'docked under Leave');
  assert.match(page, /Realm controls \(train, cities, spinner, orb\) live inside the REALM orb/, 'mode orbs are REALM children');
});

test('presence honesty: late joiner starts on the trigger clock', () => {
  assert.match(page, /startedAtMs: trigger && Number\.isFinite\(trigger\.atMs\) \? trigger\.atMs : Date\.now\(\)/);
});

test('blade-runner names its Land-of-Dead copy without a hub portal door', () => {
  const copy = copyForOrigin('blade-runner');
  assert.equal(copy.key, 'blade-runner');
  assert.equal(copy.label, 'Blade Runner');
  assert.equal(copy.isHellscape, false);
  assert.equal(portalRealmByKey('blade-runner'), null, 'NOT in PORTAL_REALMS (hub registry)');
  assert.equal(PORTAL_REALMS.length, 24, 'portal count untouched');
  assert.equal(allCopies().length, PORTAL_REALMS.length + Object.keys(LOTD_EXTRA_ORIGIN_COPIES).length + 1);
});

test('souls.sql hardened, still NOT RUN', () => {
  assert.ok(sql.includes('*** NOT RUN ***'));
  assert.match(sql, /green-lit this file Dec 15, 2026/);
  for (const fn of ['soul_apply', 'soul_forge', 'soul_set_respawn']) {
    assert.match(sql, new RegExp(`revoke execute on function public\\.${fn}\\(`), `${fn} revoked`);
    assert.match(sql, new RegExp(`grant execute on function public\\.${fn}\\(`), `${fn} granted to service_role`);
  }
  assert.equal((sql.match(/from public, anon, authenticated;/g) || []).length, 3);
  assert.equal((sql.match(/to service_role;/g) || []).length, 3);
});
