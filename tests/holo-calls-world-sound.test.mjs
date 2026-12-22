// Holo calls tab + mini hologram + world-sound mute (Merlin Dec 21).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HOLO_TYPES, HOLO_ORB, holoRects, holoReducer,
  bluetoothOutput, canRouteOutput, outputStatus,
} from '../lib/social/holo-call.js';
import { isWorldRoute, shouldMuteWorldSound, worldSoundsOff } from '../lib/world/world-sound.js';
import { rectsOverlap, HUD_ORB } from '../lib/world/hud-layout.js';

test('mini hologram orb: orb-button size, left column below character above NEXUS, no overlaps', () => {
  assert.equal(HOLO_ORB.size, HUD_ORB);
  for (const [w, h] of [[390, 844], [390, 660]]) {
    const r = holoRects(w, h);
    assert.ok(r.orb.y > r.character.y + r.character.h, 'below character');
    assert.ok(r.orb.y + r.orb.h < r.nexus.y, 'above NEXUS');
    assert.equal(r.orb.x, r.character.x, 'aligned left column');
    for (const key of ['stats', 'message', 'directory', 'character', 'nexus', 'joystick', 'pack', 'jump', 'fullscreen']) {
      assert.equal(rectsOverlap(r.orb, r[key]), false, `orb vs ${key} ${w}x${h}`);
    }
    for (const c of r.controls) {
      for (const key of ['stats', 'message', 'directory', 'character', 'nexus', 'joystick', 'pack', 'jump', 'fullscreen']) {
        assert.equal(rectsOverlap(c, r[key]), false, `control vs ${key} ${w}x${h}`);
      }
    }
  }
});

test('call state machine never auto-answers', () => {
  assert.equal(holoReducer('idle', { type: 'incoming' }), 'incoming');
  assert.equal(holoReducer('incoming', { type: 'connected' }), 'incoming');
  assert.equal(holoReducer('incoming', { type: 'accept' }), 'active');
  assert.equal(holoReducer('idle', { type: 'call' }), 'calling');
  assert.equal(holoReducer('calling', { type: 'connected' }), 'active');
  assert.equal(holoReducer('active', { type: 'end' }), 'idle');
  assert.equal(HOLO_TYPES.offer, 'holo_offer');
});

test('bluetooth/speaker output status is honest', () => {
  const devices = [
    { kind: 'audiooutput', deviceId: 'spk', label: 'Speaker' },
    { kind: 'audiooutput', deviceId: 'bt1', label: 'AirPods Pro' },
    { kind: 'audioinput', deviceId: 'mic', label: 'AirPods Pro' },
  ];
  assert.equal(bluetoothOutput(devices).deviceId, 'bt1');
  assert.equal(outputStatus({ devices, sinkId: 'bt1', routable: true }).kind, 'bluetooth');
  assert.match(outputStatus({ devices, sinkId: '', routable: false }).label, /phone routes it/);
  assert.equal(canRouteOutput({ setSinkId() {} }), true);
  assert.equal(canRouteOutput({}), false);
});

test('world sounds off in worlds only; music/programs keep sound', () => {
  for (const p of ['/', '/skyscraper', '/hub', '/earth-2', '/earth-2/ar', '/excalibur', '/god-realm/ares', '/new-york-city', '/perfect-storm']) {
    assert.equal(isWorldRoute(p), true, p);
    assert.equal(shouldMuteWorldSound(p), true, `muted ${p}`);
  }
  for (const p of ['/music', '/phone-home', '/omega-comms', '/store', '/wallet', '/sound-studio', '/persymphony', '/calculator', '/agora', '/profile']) {
    assert.equal(isWorldRoute(p), false, p);
    assert.equal(shouldMuteWorldSound(p), false, `audible ${p}`);
  }
  // Reversible: stored '0' turns world sounds back on.
  const storage = { getItem: () => '0' };
  assert.equal(worldSoundsOff(storage), false);
  assert.equal(shouldMuteWorldSound('/earth-2', storage), false);
});

test('wiring: Holo tab in Messages, keep-sound on music + call, guard in layout', () => {
  const social = readFileSync(new URL('../components/social/SocialLayer.jsx', import.meta.url), 'utf8');
  assert.match(social, /'notifications', 'direct', 'holo'/);
  assert.match(social, /<HoloCalls panelVisible=\{inboxOpen && tab === 'holo'\} \/>/);
  const holo = readFileSync(new URL('../components/social/HoloCalls.jsx', import.meta.url), 'utf8');
  assert.match(holo, /data-keep-sound="call"/);
  assert.match(holo, /sgc_messages/);
  const music = readFileSync(new URL('../lib/music/playback.js', import.meta.url), 'utf8');
  assert.match(music, /keepSound = 'music'/);
  const layout = readFileSync(new URL('../app/layout.jsx', import.meta.url), 'utf8');
  assert.match(layout, /<WorldSoundGuard \/>/);
  const guard = readFileSync(new URL('../components/world/WorldSoundGuard.jsx', import.meta.url), 'utf8');
  assert.match(guard, /dataset\.keepSound/);
});
