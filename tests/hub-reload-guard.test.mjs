// Hub reload-loop crash guard (Merlin, Dec 16 2026 04:53 footage:
// assembling -> landing setup -> white flash -> reload, repeat).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  landingSetupSeen, markLandingSetupSeen, hubIntroSeen,
  recordHubBoot, markHubStable, hubLiteArmed,
} from '../lib/hub-reload-guard.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('landing setup seen latch persists across a tab-kill restore', () => {
  const s = fakeStorage();
  assert.equal(landingSetupSeen(s), false);
  markLandingSetupSeen(s);
  // A restored tab = fresh JS, same localStorage.
  assert.equal(landingSetupSeen(s), true);
});

test('first boot plays intro, repeat unstable boot goes lite + skips', () => {
  const s = fakeStorage();
  const first = recordHubBoot(1000, s);
  assert.equal(first.skipIntro, false);
  assert.equal(first.lite, false);
  const second = recordHubBoot(2000, s);
  assert.equal(second.lite, true);
  assert.equal(second.skipIntro, true);
  assert.equal(hubLiteArmed(s), true);
});

test('stable freeroam clears boots/lite and marks intro seen', () => {
  const s = fakeStorage();
  recordHubBoot(1000, s);
  recordHubBoot(2000, s);
  markHubStable(s);
  assert.equal(hubLiteArmed(s), false);
  assert.equal(hubIntroSeen(s), true);
  const next = recordHubBoot(3000, s);
  assert.equal(next.lite, false);
  assert.equal(next.skipIntro, true, 'intro is first-visit only');
});

test('wiring: page, landing host, scene lite, greeting deferral', () => {
  const page = read('app/page.jsx');
  assert.ok(page.includes('recordHubBoot()'), 'boot guard on hub load');
  assert.ok(page.includes('HUB_STABLE_EVENT'), 'stable signal dispatched');
  const host = read('components/FintracExplanation.jsx');
  assert.ok(host.includes('landingSetupSeen()'), 'seen latch checked');
  assert.ok(host.includes('markLandingSetupSeen()'), 'seen written at open/close');
  assert.ok(!host.includes('sessionStorage.getItem'), 'session latch retired');
  assert.ok(host.includes('HUB_STABLE_EVENT'), 'waits for stable hub, not window load');
  const scene = read('components/HomeScene.jsx');
  assert.ok(scene.includes('recordHubBoot().lite'), 'lite mode read (child effect runs first)');
  assert.ok(scene.includes('hubLite ? [1, 1]'), 'lite DPR 1');
  assert.ok(scene.includes('!hubLite && appState'), 'Bloom off in lite/intro');
  const overlay = read('components/ChristmasOverlay.jsx');
  assert.ok(overlay.includes("preload={seedChecked ? 'auto' : 'none'}"), 'greeting video deferred until seen-check');
});
