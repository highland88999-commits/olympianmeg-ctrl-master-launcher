// Streaming drones (Merlin, Dec 6, 2026): the in-app drone system —
// 4 CGI drone cameras above the walker, one per angle, director cuts,
// service links recorded as intent only (no OAuth, no fake LIVE),
// gold wrap scrolling UP rapidly, no antennas, no propellers, and
// ONE live render (a single active feed angle) at all times.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DRONE_COUNT,
  DRONE_ANGLES,
  DRONE_FORMATION,
  DRONE_FOLLOW_RATE,
  droneIds,
  slotForAngle,
  slotForDrone,
  formationTarget,
  spawnDroneSwarm,
  stepDroneTowards,
  distanceBetween,
  updateDroneSwarm,
  droneSettled,
  directorPick,
  createFeedState,
  activeFeedAngles,
  setFeedAngle,
  lockFeedAngle,
  unlockFeedAngle,
  directorCut,
} from '../lib/drones/drone-agent.js';
import {
  STREAM_SERVICES,
  STREAM_SERVICE_IDS,
  DEFAULT_LINK_MODE,
  DRONE_LINKS_KEY,
  createDroneLinks,
  isStreamService,
  attachService,
  detachDrone,
  detachService,
  serviceForDrone,
  isDroneLinked,
  linkedServices,
  linkedDroneCount,
  loadDroneLinks,
  saveDroneLinks,
} from '../lib/drones/stream-links.js';
import {
  DRONE_GOLD_MAP,
  DRONE_BODY_RADIUS_M,
  DRONE_LENS_RADIUS_M,
  DRONE_LENS_OMEGA_RADIUS_M,
  DRONE_LENS_METALNESS,
  DRONE_LENS_ROUGHNESS,
  DRONE_SCROLL_UP,
  DRONE_GEOMETRY_SPEC,
  makeDroneGoldTexture,
  makeDroneBodyMaterial,
  makeDroneLensMaterial,
  makeDroneGoldMaterial,
  scrollDroneGold,
} from '../lib/drones/drone-look.js';

// A fake localStorage for the persistence tests.
function fakeStorage(initial) {
  const store = new Map(Object.entries(initial || {}));
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

const WALKER = { x: 10, y: 3, z: -5 };

test('formation: exactly 4 drones, one per angle, all hovering ABOVE the walker', () => {
  assert.equal(DRONE_COUNT, 4);
  assert.equal(DRONE_FORMATION.length, 4);
  assert.deepEqual([...DRONE_ANGLES].sort(), ['close-up', 'high', 'monument', 'wide']);
  const angles = DRONE_FORMATION.map((slot) => slot.angle);
  assert.equal(new Set(angles).size, 4, 'one drone per angle, no duplicates');
  for (const slot of DRONE_FORMATION) {
    assert.ok(slot.offset.y > 0, `${slot.angle} hovers above the walker`);
    const target = formationTarget(slot, WALKER);
    assert.ok(target.y > WALKER.y, `${slot.angle} target sits above the walker`);
    assert.equal(slotForAngle(slot.angle), slot);
    assert.equal(slotForDrone(slot.droneId), slot);
  }
  assert.deepEqual(droneIds(), DRONE_FORMATION.map((slot) => slot.droneId));
});

test('spawn: the swarm starts on-slot above the walker', () => {
  const swarm = spawnDroneSwarm(WALKER);
  assert.equal(swarm.length, 4);
  for (const drone of swarm) {
    const slot = slotForDrone(drone.droneId);
    assert.deepEqual(drone.position, formationTarget(slot, WALKER));
    assert.ok(droneSettled(drone, WALKER));
  }
});

test('follow: a drone eases toward its slot — never snaps, never overshoots, converges', () => {
  const start = { x: 0, y: 0, z: 0 };
  const target = { x: 10, y: 5, z: 0 };
  const half = stepDroneTowards(start, target, 0.5, DRONE_FOLLOW_RATE);
  const fullGap = distanceBetween(start, target);
  const halfGap = distanceBetween(half, target);
  assert.ok(halfGap > 0 && halfGap < fullGap, 'moves part of the way, not all of it');
  // A longer step closes more of the gap; a zero step does not move.
  const longer = stepDroneTowards(start, target, 2, DRONE_FOLLOW_RATE);
  assert.ok(distanceBetween(longer, target) < halfGap, 'longer step closes more');
  assert.deepEqual(stepDroneTowards(start, target, 0), start, 'zero dt does not move');
  // Repeated steps converge onto the slot.
  let pos = { ...start };
  for (let i = 0; i < 200; i++) pos = stepDroneTowards(pos, target, 1 / 60);
  assert.ok(distanceBetween(pos, target) < 0.01, 'converges onto the target');
});

test('update: the swarm follows a moving walker and settles above them', () => {
  const swarm = spawnDroneSwarm(WALKER);
  const moved = { x: 40, y: 3, z: 25 };
  for (let i = 0; i < 600; i++) updateDroneSwarm(swarm, moved, 1 / 60);
  for (const drone of swarm) {
    assert.ok(droneSettled(drone, moved), `${drone.droneId} settles above the moved walker`);
    assert.ok(drone.position.y > moved.y, `${drone.droneId} stays above the walker`);
  }
  assert.deepEqual(updateDroneSwarm(null, moved, 1 / 60), null);
  assert.deepEqual(updateDroneSwarm([], moved, 1 / 60), []);
});

test('director: nearest point of interest picks the angle by band', () => {
  assert.equal(directorPick([], WALKER), 'wide', 'nothing near: Wide default');
  assert.equal(directorPick([{ x: 12, y: 3, z: -5 }], WALKER), 'close-up', '2 m away: Close Up');
  assert.equal(directorPick([{ x: 30, y: 3, z: -5 }], WALKER), 'wide', '20 m away: Wide');
  assert.equal(directorPick([{ x: 80, y: 3, z: -5 }], WALKER), 'monument', '70 m away: Monument');
  assert.equal(
    directorPick([{ x: 80, y: 20, z: -5 }], WALKER),
    'high',
    'far but high overhead: High wins over distance',
  );
  // The NEAREST point of interest decides, not the farthest.
  assert.equal(
    directorPick(
      [{ x: 80, y: 3, z: -5 }, { x: 11, y: 3, z: -5 }],
      WALKER,
    ),
    'close-up',
    'nearest POI decides',
  );
});

test('one-render invariant: exactly one active feed angle at all times', () => {
  const feed = createFeedState();
  assert.deepEqual(activeFeedAngles(feed), ['wide']);
  assert.equal(activeFeedAngles(feed).length, 1, 'one live render, never four');
  for (const angle of DRONE_ANGLES) {
    const next = setFeedAngle(feed, angle);
    assert.deepEqual(activeFeedAngles(next), [angle], `cut to ${angle}: still exactly one`);
    // Cutting to the angle already live ('wide' here) is not a cut.
    assert.equal(next.cuts, angle === 'wide' ? 0 : 1, 'a cut is counted');
  }
  // An unknown angle never becomes the active one.
  assert.deepEqual(activeFeedAngles(setFeedAngle(feed, 'no-such-angle')), ['wide']);
  // A cut to the angle already live is not a cut.
  assert.equal(setFeedAngle(feed, 'wide').cuts, 0);
});

test('director cut: auto-switches until the user locks an angle', () => {
  const near = [{ x: 11, y: 3, z: -5 }];
  const far = [{ x: 90, y: 3, z: -5 }];
  let feed = directorCut(createFeedState(), near, WALKER);
  assert.equal(feed.activeAngle, 'close-up', 'director cuts to Close Up');
  feed = directorCut(feed, far, WALKER);
  assert.equal(feed.activeAngle, 'monument', 'director cuts to Monument as the action moves');
  const locked = lockFeedAngle(feed, 'high');
  assert.equal(locked.lockedAngle, 'high');
  assert.equal(locked.activeAngle, 'high');
  assert.equal(directorCut(locked, near, WALKER).activeAngle, 'high', 'locked: director cannot cut');
  const unlocked = unlockFeedAngle(locked);
  assert.equal(unlocked.lockedAngle, null);
  assert.equal(directorCut(unlocked, near, WALKER).activeAngle, 'close-up', 'unlocked: director resumes');
  assert.equal(lockFeedAngle(feed, 'no-such-angle').lockedAngle, null, 'unknown angle cannot lock');
});

test('attach mode B (default): ALL FOUR drones register to the chosen service', () => {
  const links = attachService(createDroneLinks(), { service: 'twitch' });
  assert.equal(links.mode, DEFAULT_LINK_MODE);
  assert.equal(linkedDroneCount(links), 4);
  for (const id of ['drone-close-up', 'drone-wide', 'drone-high', 'drone-monument']) {
    assert.equal(serviceForDrone(links, id), 'twitch');
    assert.ok(isDroneLinked(links, id));
  }
  assert.deepEqual(linkedServices(links), ['twitch']);
});

test('attach mode A: one drone attaches to one service, up to 4 services', () => {
  let links = createDroneLinks();
  links = attachService(links, { service: 'twitch', mode: 'per-drone', droneId: 'drone-close-up' });
  links = attachService(links, { service: 'tiktok', mode: 'per-drone', droneId: 'drone-wide' });
  links = attachService(links, { service: 'facebook', mode: 'per-drone', droneId: 'drone-high' });
  assert.equal(linkedDroneCount(links), 3);
  assert.equal(serviceForDrone(links, 'drone-close-up'), 'twitch');
  assert.equal(serviceForDrone(links, 'drone-wide'), 'tiktok');
  assert.equal(serviceForDrone(links, 'drone-high'), 'facebook');
  assert.equal(serviceForDrone(links, 'drone-monument'), null, 'fourth drone stays unlinked');
  assert.deepEqual(linkedServices(links), ['twitch', 'tiktok', 'facebook']);
  // Attaching a second service to the same drone replaces its link, never adds a fifth.
  links = attachService(links, { service: 'facebook', mode: 'per-drone', droneId: 'drone-close-up' });
  assert.equal(serviceForDrone(links, 'drone-close-up'), 'facebook');
  assert.equal(linkedDroneCount(links), 3);
  // Unknown service / drone / mode attach nothing.
  assert.equal(linkedDroneCount(attachService(links, { service: 'nope', mode: 'per-drone', droneId: 'drone-wide' })), 3);
  assert.equal(linkedDroneCount(attachService(links, { service: 'twitch', mode: 'per-drone', droneId: 'drone-nope' })), 3);
  // Mode B over mode A re-registers all four to the one service.
  const allFour = attachService(links, { service: 'twitch', mode: 'all-four' });
  assert.equal(linkedDroneCount(allFour), 4);
  assert.deepEqual(linkedServices(allFour), ['twitch']);
});

test('detach: one drone, or a service everywhere, unlinks cleanly', () => {
  let links = attachService(createDroneLinks(), { service: 'twitch' });
  links = detachDrone(links, 'drone-high');
  assert.equal(serviceForDrone(links, 'drone-high'), null);
  assert.equal(linkedDroneCount(links), 3);
  links = detachService(links, 'twitch');
  assert.equal(linkedDroneCount(links), 0);
  assert.deepEqual(linkedServices(links), []);
});

test('services: exactly Twitch, TikTok, Facebook — nothing else', () => {
  assert.deepEqual(STREAM_SERVICE_IDS, ['twitch', 'tiktok', 'facebook']);
  assert.deepEqual(
    STREAM_SERVICES.map((s) => s.label),
    ['Twitch', 'TikTok', 'Facebook'],
  );
  assert.ok(isStreamService('twitch'));
  assert.ok(!isStreamService('youtube'));
});

test('persistence: links round-trip through storage, and corrupt data resets clean', () => {
  const storage = fakeStorage();
  const links = attachService(createDroneLinks(), { service: 'tiktok', mode: 'per-drone', droneId: 'drone-wide' });
  assert.ok(saveDroneLinks(storage, links));
  assert.equal(storage.getItem(DRONE_LINKS_KEY), JSON.stringify(links));
  const loaded = loadDroneLinks(storage);
  assert.deepEqual(loaded, links);
  // Empty storage loads a fresh, unlinked record in the default mode.
  assert.deepEqual(loadDroneLinks(fakeStorage()), createDroneLinks());
  // Corrupt JSON, unknown services and unknown modes reset clean, never throw.
  assert.deepEqual(loadDroneLinks(fakeStorage({ [DRONE_LINKS_KEY]: '{not json' })), createDroneLinks());
  const dirty = loadDroneLinks(
    fakeStorage({
      [DRONE_LINKS_KEY]: JSON.stringify({
        version: 1,
        mode: 'mystery-mode',
        attachments: { 'drone-wide': 'tiktok', 'drone-high': 'nope' },
      }),
    }),
  );
  assert.equal(dirty.mode, DEFAULT_LINK_MODE);
  assert.equal(serviceForDrone(dirty, 'drone-wide'), 'tiktok');
  assert.equal(serviceForDrone(dirty, 'drone-high'), null);
  // No storage at all: load is fresh, save reports false, never throws.
  assert.deepEqual(loadDroneLinks(null), createDroneLinks());
  assert.equal(saveDroneLinks(null, links), false);
});

test('gold wrap: the catalog path resolves and the streaks scroll UP rapidly', () => {
  assert.equal(DRONE_GOLD_MAP, '/textures/drones/gold-streaks.jpg');
  // House fire convention (lib/textures/fire.js): scrolling UP means
  // offset.y FALLS. Rapid: 4x the fire wrap's 0.15 units/s.
  assert.equal(DRONE_SCROLL_UP, 0.6);
  assert.ok(DRONE_SCROLL_UP > 0.15, 'faster than the fire wrap — rapid, not a drift');
  const tex = { offset: { x: 0, y: 0.5 } };
  scrollDroneGold(tex, 0.5);
  assert.ok(tex.offset.y < 0.5, 'half a second of scroll moves offset.y DOWN (the image moves UP)');
  assert.ok(Math.abs(tex.offset.y - (0.5 - DRONE_SCROLL_UP * 0.5)) < 1e-9, 'falls by exactly the scroll rate');
  // Wraps into [0, 1) instead of running away.
  const edge = { offset: { x: 0, y: 0.1 } };
  scrollDroneGold(edge, 1);
  assert.ok(edge.offset.y >= 0 && edge.offset.y < 1, 'offset stays in [0, 1)');
  assert.equal(scrollDroneGold(null, 1), undefined, 'no texture, no throw');
  assert.equal(scrollDroneGold({}, 1), undefined, 'no offset, no throw');
});

test('look invariants: NO antennas, NO propellers — the spec says so', () => {
  assert.equal(DRONE_GEOMETRY_SPEC.body, 'sphere');
  assert.equal(DRONE_GEOMETRY_SPEC.antennas, false, 'no antennas');
  assert.equal(DRONE_GEOMETRY_SPEC.propellers, false, 'no propellers');
  assert.deepEqual(
    [...DRONE_GEOMETRY_SPEC.parts].sort(),
    ['body', 'lens', 'lens-omega', 'omega-arch-inlays', 'panel-lines'],
  );
  // The lens is the circle in the centre, smaller than the body, with a
  // smaller gold omega inside it — and the mirror finish is high
  // metalness, low roughness.
  assert.ok(DRONE_LENS_RADIUS_M < DRONE_BODY_RADIUS_M, 'lens fits inside the body');
  assert.ok(DRONE_LENS_OMEGA_RADIUS_M < DRONE_LENS_RADIUS_M, 'lens omega fits inside the lens');
  assert.equal(DRONE_LENS_METALNESS, 1.0);
  assert.ok(DRONE_LENS_ROUGHNESS <= 0.1, 'glossy, not matte');
});

test('look factories: gold texture is mirrored both edges; materials carry the right finish', () => {
  const calls = [];
  const stubLoader = {
    load: (path) => {
      calls.push(path);
      return { wrapS: null, wrapT: null, repeat: { set: () => {} } };
    },
  };
  const stubThree = {
    MirroredRepeatWrapping: 'mirrored',
    MeshStandardMaterial: class {
      constructor(props) {
        Object.assign(this, props);
      }
    },
  };
  const tex = makeDroneGoldTexture(stubThree, stubLoader);
  assert.equal(calls[0], DRONE_GOLD_MAP);
  assert.equal(tex.wrapS, 'mirrored', 'mirrored on S (standing wrap rule)');
  assert.equal(tex.wrapT, 'mirrored', 'mirrored on T (standing wrap rule)');
  const body = makeDroneBodyMaterial(stubThree, stubLoader);
  assert.equal(body.map, body.emissiveMap, 'gold photo is map AND emissiveMap — the streaks glow');
  assert.equal(body.emissive, '#ffffff');
  const lens = makeDroneLensMaterial(stubThree);
  assert.equal(lens.metalness, DRONE_LENS_METALNESS);
  assert.equal(lens.roughness, DRONE_LENS_ROUGHNESS);
  const gold = makeDroneGoldMaterial(stubThree);
  assert.equal(gold.emissive, '#d4af37', 'omega inlays glow gold');
});
