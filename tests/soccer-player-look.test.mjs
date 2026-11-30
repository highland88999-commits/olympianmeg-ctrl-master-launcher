// tests/soccer-player-look.test.mjs — Soccer Round 2: the procedural
// soccer player (GLB fallback). Kit torso + shorts + socks + head at
// ~1.8 m; the kit material is re-pointable by the page (jerseyMat);
// keepers wear yellow. Mirrors tests/hockey-player-look.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeProceduralSoccerPlayer, GOALIE_KIT_COLOR } from '../lib/sports/soccer-player-look.js';

test('an outfield player wears the team colour on the kit', () => {
  const p = makeProceduralSoccerPlayer('#3b82f6', false);
  assert.ok(p.userData.jerseyMat, 'jerseyMat exposed for re-pointing');
  assert.equal(p.userData.jerseyMat.color.getHexString(), '3b82f6');
  // ~1.8 m tall: head top near 1.92, boots at the ground.
  assert.ok(p.children.length >= 8, `expected a full body, got ${p.children.length} parts`);
});

test('a goalie wears keeper yellow, not the team colour', () => {
  const gk = makeProceduralSoccerPlayer('#3b82f6', true);
  assert.equal(gk.userData.jerseyMat.color.getHexString(), GOALIE_KIT_COLOR.slice(1));
  assert.equal(GOALIE_KIT_COLOR, '#facc15');
});

test('emissive glow is applied when requested, skipped when not', () => {
  const lit = makeProceduralSoccerPlayer('#ef4444', false, { emissiveIntensity: 0.3 });
  assert.equal(lit.userData.jerseyMat.emissiveIntensity, 0.3);
  assert.equal(lit.userData.jerseyMat.emissive.getHexString(), 'ef4444');
  const flat = makeProceduralSoccerPlayer('#ef4444', false);
  assert.equal(flat.userData.jerseyMat.emissiveIntensity, 1, 'no glow requested — three.js default');
});

test('shirt numbers are skipped in node (no document) without breaking the player', () => {
  assert.equal(typeof document, 'undefined');
  const p = makeProceduralSoccerPlayer('#3b82f6', false, { number: 9 });
  assert.ok(p.userData.jerseyMat, 'player still built without the number plane');
});
