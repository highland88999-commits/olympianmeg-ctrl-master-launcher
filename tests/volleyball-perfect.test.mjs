/* Volleyball perfect round (Dec 16 2026): spike after 3 volleys,
 * poses, PvP lobby, wraps, banner expiry.
 * Run: node --test tests/volleyball-perfect.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createVolleyball, serveBall, stepVolleyball, spikeBall } from '../lib/sports/volleyball.js';
import { computeVolleyPose } from '../lib/sports/volleyball-animation.js';
import {
  makeVolleyRoomCode, validVolleyRoomCode, volleyInviteUrl, parseVolleyRoom,
  createVolleyLobby, joinVolleyLobby, toggleVolleyReady, volleyLobbySummary,
} from '../lib/sports/volleyball-pvp.js';
import { VOLLEYBALL_WRAPS } from '../lib/sports/volleyball-wraps.js';

test('volleys count net crossings and SPIKE arms after 3', () => {
  const s = createVolleyball();
  serveBall(s, () => 0.5);
  assert.equal(s.volleys, 0);
  // Fly the serve across: step until first crossing registers.
  for (let i = 0; i < 240 && s.volleys < 1 && s.status === 'rally'; i++) {
    stepVolleyball(s, 1 / 60, { mx: 0, mz: 0, act: false }, () => 0.5);
  }
  assert.ok(s.volleys >= 1, 'serve crossing counted');
  // Force the count to the threshold with ball on blue side.
  s.volleys = 3;
  s.ball.z = 2; s.ball.y = 3; s.ball.vy = 0; s.ball.vz = 0;
  stepVolleyball(s, 1 / 60, { mx: 0, mz: 0, act: false }, () => 0.5);
  assert.equal(s.spikeReady, true);
});

test('spike is fast, steep, into the other court', () => {
  const s = createVolleyball();
  serveBall(s, () => 0.5);
  s.status = 'rally';
  s.ball.x = 0; s.ball.y = 3.2; s.ball.z = 1.5;
  s.ball.lastTouch = 'red';
  const you = s.players.find((p) => p.isHuman);
  assert.equal(spikeBall(s, you, () => 0.5), true);
  const speed = Math.hypot(s.ball.vx, s.ball.vy, s.ball.vz);
  assert.ok(speed > 14, `great force, got ${speed.toFixed(1)}`);
  assert.ok(s.ball.vz < 0, 'toward red court');
  assert.equal(s.ball.lastTouch, 'blue');
  assert.ok(s.events.some((e) => e.type === 'spike'));
});

test('poses: ready arms down, run swings, bump/set/spike differ', () => {
  const idle = computeVolleyPose({ speed: 0, time: 1 });
  assert.ok(idle.bones.LeftArm[0] < -0.5, 'arms down, no T-pose');
  assert.ok(idle.bones.LeftLeg[2] > 0.3, 'knees bent ready stance');
  const runA = computeVolleyPose({ speed: 5, phase: Math.PI / 2 });
  const runB = computeVolleyPose({ speed: 5, phase: Math.PI * 1.5 });
  assert.notEqual(runA.bones.LeftUpLeg[2].toFixed(3), runB.bones.LeftUpLeg[2].toFixed(3));
  const bump = computeVolleyPose({ action: 'bump', actionU: 0.5 });
  const set = computeVolleyPose({ action: 'set', actionU: 0.5 });
  assert.ok(set.bones.LeftArm[0] > bump.bones.LeftArm[0], 'set hands higher than bump platform');
  const spikeWind = computeVolleyPose({ action: 'spike', actionU: 0.4 });
  const spikeHit = computeVolleyPose({ action: 'spike', actionU: 0.8 });
  assert.ok(spikeWind.bones.RightArm[0] > spikeHit.bones.RightArm[0], 'cock then whip');
});

test('PvP lobby: codes, invite link, join, ready, honest summary', () => {
  const code = makeVolleyRoomCode(() => 0.42);
  assert.equal(validVolleyRoomCode(code), true);
  assert.equal(validVolleyRoomCode('IO0O0O'), false);
  assert.equal(parseVolleyRoom(`?room=${code}`), code);
  assert.match(volleyInviteUrl(code), new RegExp(`/volleyball\\?room=${code}$`));
  let lobby = createVolleyLobby(code, 'Merlin');
  assert.match(volleyLobbySummary(lobby), /waiting for a friend/);
  lobby = joinVolleyLobby(lobby, 'Devan');
  lobby = toggleVolleyReady(lobby, 'host');
  lobby = toggleVolleyReady(lobby, 'guest');
  assert.match(volleyLobbySummary(lobby), /Devan ready/);
  assert.match(volleyLobbySummary(lobby), /Lobby presence syncs live; rally plays vs AI with friend slot reserved\./);
  assert.equal(lobby.realtime, true);
});

test('wraps + page: sunset unify, banner expiry, spike orb, lobby', () => {
  assert.equal(VOLLEYBALL_WRAPS.length, 14);
  const page = readFileSync(new URL('../app/volleyball/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /volley-sky-sunset/);
  assert.match(page, /now - msgRef\.at > 2200/);
  assert.match(page, /hud\.spikeReady/);
  assert.match(page, /SPIKE/);
  assert.match(page, /FRIEND MATCH/);
  assert.match(page, /fetchFriends/);
  assert.match(page, /computeVolleyPose/);
  assert.doesNotMatch(page, /#87ceeb/); // flat blue gone
  const friends = readFileSync(new URL('../lib/friends.js', import.meta.url), 'utf8');
  assert.match(friends, /id: 'volleyball'/);
});
