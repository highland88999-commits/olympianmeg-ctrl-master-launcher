// tests/travelling-embodiment.test.mjs — TRAVELLING CHARACTER
// (Merlin, Dec 21 2026): the character you leave Skyscraper as
// is who you play as everywhere template, abilities travel.
// Pins the shared scene adapter
// (lib/characters/travelling-embodiment.js), the travelling
// pick chain it spawns from, the built-in ability read, and the
// host wiring (Middle-earth priority + NYC / Paris / Atlantis /
// Liberty / Hollow Earth). Exceptions (hub / Mars 2 / board /
// AR / vehicle-only / Enyo ADS / god orbit) stay untouched.
// Run: node --test tests/travelling-embodiment.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

globalThis.fetch = () => Promise.reject(new Error('offline (test stub)'));
const {
  createTravellingEmbodiment, travellingPoseFor, travellerShowing,
  travellerAbility, CHARACTER_PICK_EVENT,
} = await import('../lib/characters/travelling-embodiment.js');
const {
  PROFILE_CHARACTER_LS_KEY, surfacePickKey, writeSurfaceOverride,
  resolveSurfaceCharacter,
} = await import('../lib/characters/embodiment.js');

const WOLVERINE = 'q035-wolverine';
const IRON_MAN = 'q037-iron-man';
const NEO = 'q020-neo';
const JASON = 'q002-jason-voorhees';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

function fakeStorage(seed) {
  const m = new Map(Object.entries(seed || {}));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    _map: m,
  };
}

// Injectable Wave 0 scene: handles are ready immediately and
// record their pose updates, so the showing contract is exact.
function fakeEmbodimentScene() {
  const attached = [];
  return {
    attached,
    attach({ characterId, procSize, slotKey }) {
      const handle = {
        characterId, procSize, slotKey,
        group: new THREE.Group(),
        ready: Promise.resolve(true),
        updates: [],
        disposed: false,
        isReady() { return true; },
        isLiveGlb() { return true; },
        bodySize() { return procSize; },
        update(pose, dt, now, ctx) { handle.updates.push({ pose, dt, now, ctx }); },
        dispose() { handle.disposed = true; },
      };
      attached.push(handle);
      return handle;
    },
  };
}

function fakeEventTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (listeners.has(type)) listeners.get(type).delete(fn);
    },
    dispatch(type, detail) {
      for (const fn of listeners.get(type) || []) fn({ detail });
    },
    count(type) { return (listeners.get(type) || new Set()).size; },
  };
}

// ── pose + showing law ─────────────────────────────────────────────

test('pose law: explicit host pose wins, speed picks idle/walk/run', () => {
  assert.equal(travellingPoseFor({ pose: 'seated', speed: 9 }), 'seated');
  assert.equal(travellingPoseFor({ speed: 0 }), 'idle');
  assert.equal(travellingPoseFor({ speed: 3 }), 'walk');
  assert.equal(travellingPoseFor({ speed: 9 }), 'run');
  assert.equal(travellingPoseFor({ moving: true }), 'walk');
  assert.equal(travellingPoseFor(null), 'idle');
});

test('showing law: ready handle + host showing its figure', () => {
  assert.equal(travellerShowing({ hasHandle: true, ready: true, hidden: false }), true);
  assert.equal(travellerShowing({ hasHandle: true, ready: false, hidden: false }), false);
  assert.equal(travellerShowing({ hasHandle: true, ready: true, hidden: true }), false);
  assert.equal(travellerShowing({ hasHandle: false, ready: true, hidden: false }), false);
  assert.equal(travellerShowing(null), false);
});

// ── abilities travel ───────────────────────────────────────────────

test('ability read: built-in weapon travels with the character', () => {
  const wolv = travellerAbility(WOLVERINE);
  assert.equal(wolv.builtin.part, 'claws');
  assert.equal(wolv.builtin.kind, 'melee');
  assert.equal(wolv.builtin.mult, 2.0);
  const iron = travellerAbility(IRON_MAN);
  assert.equal(iron.builtin.label, 'Repulsor blast');
  assert.equal(iron.builtin.kind, 'ranged');
  // No built-in body weapon: ability read still answers, builtin null.
  assert.equal(travellerAbility(NEO).builtin, null);
  assert.equal(travellerAbility(null), null);
  assert.equal(travellerAbility('not-a-character'), null);
});

// ── the travelling pick chain ──────────────────────────────────────

test('a pick anywhere becomes the travelling pick everywhere', () => {
  const storage = fakeStorage();
  // Leave Skyscraper as Wolverine...
  assert.equal(writeSurfaceOverride('skyscraper', WOLVERINE, storage), true);
  assert.equal(storage.getItem(PROFILE_CHARACTER_LS_KEY), WOLVERINE);
  // ...spawn as Wolverine in Middle-earth, even over a stale
  // per-surface override left from an older character.
  storage.setItem(surfacePickKey('middle-earth'), JASON);
  assert.equal(resolveSurfaceCharacter('middle-earth', { storage }).id, WOLVERINE);
  assert.equal(resolveSurfaceCharacter('new-york-city', { storage }).id, WOLVERINE);
});

// ── adapter: spawn, frame, live swap, fallback, dispose ───────────

test('adapter spawns as the travelling pick and shows over the native figure', () => {
  const storage = fakeStorage({ [PROFILE_CHARACTER_LS_KEY]: WOLVERINE });
  const parent = new THREE.Group();
  const embScene = fakeEmbodimentScene();
  const traveller = createTravellingEmbodiment({
    parent, surface: 'middle-earth',
    procSize: { x: 0.7, y: 1.85, z: 0.7 },
    storage, embodimentScene: embScene, eventTarget: fakeEventTarget(),
  });
  assert.equal(traveller.characterId(), WOLVERINE);
  assert.equal(parent.children.includes(traveller.group), true);
  assert.equal(embScene.attached[0].slotKey, 'traveller:middle-earth');
  assert.equal(embScene.attached[0].procSize.y, 1.85);

  const showing = traveller.update({
    x: 4, y: 1.2, z: -3, yaw: 0.5, speed: 4, dt: 0.016, now: 2,
  });
  assert.equal(showing, true);
  assert.equal(traveller.group.visible, true);
  assert.deepEqual(
    [traveller.group.position.x, traveller.group.position.y, traveller.group.position.z],
    [4, 1.2, -3],
  );
  assert.equal(traveller.group.rotation.y, 0.5);
  assert.equal(embScene.attached[0].updates[0].pose, 'walk');

  // First person / driving: host hides its figure, traveller too.
  assert.equal(traveller.update({ x: 4, y: 1.2, z: -3, hidden: true, dt: 0.016, now: 2 }), false);
  assert.equal(traveller.group.visible, false);
  traveller.dispose();
  assert.equal(parent.children.includes(traveller.group), false);
  assert.equal(embScene.attached[0].disposed, true);
});

test('no pick = native figure stands (no handle, never showing)', () => {
  const traveller = createTravellingEmbodiment({
    parent: new THREE.Group(), surface: 'middle-earth',
    storage: fakeStorage(), embodimentScene: fakeEmbodimentScene(),
    eventTarget: fakeEventTarget(),
  });
  assert.equal(traveller.characterId(), null);
  assert.equal(traveller.hasHandle(), false);
  assert.equal(traveller.update({ x: 0, y: 0, z: 0, speed: 4, dt: 0.016, now: 0 }), false);
  assert.equal(traveller.ability(), null);
  traveller.dispose();
});

test('live CHARACTER orb picks swap this world only; null restores native', () => {
  const events = fakeEventTarget();
  const embScene = fakeEmbodimentScene();
  const traveller = createTravellingEmbodiment({
    parent: new THREE.Group(), surface: 'middle-earth',
    storage: fakeStorage(), embodimentScene: embScene, eventTarget: events,
  });
  // Another world's pick never touches this host.
  events.dispatch(CHARACTER_PICK_EVENT, { world: 'paris', characterId: IRON_MAN });
  assert.equal(traveller.characterId(), null);
  // This world's pick swaps live, ability included.
  events.dispatch(CHARACTER_PICK_EVENT, { world: 'middle-earth', characterId: IRON_MAN });
  assert.equal(traveller.characterId(), IRON_MAN);
  assert.equal(traveller.ability().builtin.label, 'Repulsor blast');
  // Unknown ids are refused, current kept.
  assert.equal(traveller.setCharacter('not-a-character'), false);
  assert.equal(traveller.characterId(), IRON_MAN);
  // Clearing returns to the native figure.
  events.dispatch(CHARACTER_PICK_EVENT, { world: 'middle-earth', characterId: null });
  assert.equal(traveller.characterId(), null);
  assert.equal(traveller.hasHandle(), false);
  traveller.dispose();
  assert.equal(events.count(CHARACTER_PICK_EVENT), 0);
});

test('quaternion hosts (Hollow Earth plate) copy orientation verbatim', () => {
  const traveller = createTravellingEmbodiment({
    parent: new THREE.Group(), surface: 'hollow-earth',
    characterId: NEO, embodimentScene: fakeEmbodimentScene(),
    eventTarget: fakeEventTarget(),
  });
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.7);
  assert.equal(traveller.update({
    x: 1, y: 2, z: 3, quaternion: q, pose: 'seated', dt: 0.016, now: 1,
  }), true);
  assert.ok(Math.abs(traveller.group.quaternion.x - q.x) < 1e-9);
  assert.ok(Math.abs(traveller.group.quaternion.w - q.w) < 1e-9);
  traveller.dispose();
});

// ── host wiring (source guards; node cannot import JSX) ───────────

test('Middle-earth: traveller swap + builtin strike + PLAYABLE fallback', () => {
  const me = read('../app/middle-earth/page.jsx');
  assert.match(me, /createTravellingEmbodiment\(\{\s*parent: scene,\s*surface: 'middle-earth'/);
  // Fallback is the PLAYABLE hero (ranger default), never a hole.
  assert.match(me, /PLAYABLE\[DEFAULT_HERO\] \|\| PLAYABLE\.ranger/);
  assert.match(me, /if \(showing\) playerFig\.group\.visible = false;/);
  assert.match(me, /pose: travellerBlend > 0\.5 \? 'seated' : undefined/);
  assert.match(me, /hidden: viewModeRef\.current === 'first'/);
  // Built-in ability in the strike path, equipped weapon wins.
  assert.match(me, /const ability = traveller\.ability\(\);/);
  assert.match(me, /ability && !equippedRef\.current \? ability\.builtin : null/);
  assert.match(me, /builtinStrikeDamage\(\)/);
  assert.match(me, /comboDamage\(travellerCombo\.streak\)/);
  // CHARACTER orb forwards picks; up/down + ride logic untouched.
  assert.match(me, /onCharacterPick=\{\(id\) => \{ setPickedId\(id\); if \(travellerRef\.current\) travellerRef\.current\.setCharacter\(id\); \}\}/);
  assert.match(me, /traveller\.dispose\(\)/);
});

test('template hosts wired: NYC / Paris / Atlantis / Liberty / Hollow Earth', () => {
  const hosts = [
    ['../components/nyc/NycScene.jsx', 'new-york-city'],
    ['../components/paris/ParisScene.jsx', 'paris'],
    ['../components/atlantis/AtlantisScene.jsx', 'atlantis'],
    ['../components/liberty/LibertyWorldScene.jsx', 'statue-of-liberty'],
    ['../app/hollow-earth/page.jsx', 'hollow-earth'],
  ];
  for (const [rel, surface] of hosts) {
    const src = read(rel);
    assert.ok(src.includes('createTravellingEmbodiment'), `${rel} imports adapter`);
    assert.ok(src.includes(`surface: '${surface}'`), `${rel} surface ${surface}`);
    assert.ok(src.includes('traveller.update({'), `${rel} per-frame update`);
    assert.ok(src.includes('traveller.dispose()'), `${rel} dispose`);
  }
});

test('exceptions untouched: Mars 2 keeps hideCharacterPicker, no traveller', () => {
  const mars = read('../app/mars-2/page.jsx');
  assert.match(mars, /hideCharacterPicker/);
  assert.equal(mars.includes('createTravellingEmbodiment'), false);
});
