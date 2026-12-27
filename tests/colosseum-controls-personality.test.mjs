// Dec 26 night: Colosseum universal fighting controls, CSS
// overlap fixes, character motion (arm/gun steady outside
// recoil, arms swing moving, heads turn to look), expanded
// personality profiles for all 59, Concourse function fix.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ColosseumGame } from '../lib/colosseum/game.js';
import { shouldMountConcoursePortals } from '../lib/hub-loaded.js';
import { personalityProfileCoverage, personalityProfileFor } from '../lib/characters/personality-profiles.js';
import { agentPersonalitySummary, agentLine, AGENT_PERSONALITY } from '../lib/characters/agent-personality.js';
import { CHARACTERS } from '../lib/characters/roster.js';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

describe('colosseum universal fighting controls', () => {
  it('joystick moves the player body and heading turns to travel', () => {
    const g = new ColosseumGame('arena', { seed: 7 });
    g.setMove(1, 0);
    for (let i = 0; i < 30; i += 1) g.update(1 / 30);
    assert.ok(g.player.x > 3, `moved right x=${g.player.x}`);
    assert.ok(Math.abs(g.player.heading) < 0.01);
    g.setMove(0, 1);
    const z0 = g.player.z;
    for (let i = 0; i < 30; i += 1) g.update(1 / 30);
    assert.ok(g.player.z < z0, 'forward moves away');
    assert.ok(g.snapshot().player.moving);
  });
  it('player stays inside the pit wall', () => {
    const g = new ColosseumGame('arena', { seed: 7 });
    g.setMove(1, 0);
    for (let i = 0; i < 300; i += 1) g.update(1 / 30);
    assert.ok(Math.hypot(g.player.x, g.player.z) <= 28.01);
  });
  it('ATTACK strikes nearest in reach and steps toward far ones; JUMP hops', () => {
    const g = new ColosseumGame('boss', { seed: 7, championId: 'q033-hulk' });
    assert.equal(g.enemies.length, 1);
    const before = Math.hypot(g.player.x, g.player.z);
    assert.equal(g.attackNearest(), true);
    assert.ok(Math.hypot(g.player.x, g.player.z) > before, 'stepped toward champion');
    g.player.x = Math.cos(g.enemies[0].angle) * g.enemies[0].dist;
    g.player.z = Math.sin(g.enemies[0].angle) * g.enemies[0].dist;
    const hp = g.enemies[0].hp + (g.enemies[0].shield || 0);
    g.strikeTimer = 0;
    assert.equal(g.attackNearest(), true);
    assert.ok(g.enemies.length === 0 || g.enemies[0].hp + (g.enemies[0].shield || 0) < hp, 'strike landed');
    assert.equal(g.jump(), true);
    assert.equal(g.jump(), false, 'no double jump');
  });
  it('page mounts ControlsCore with ATTACK label, no HUD rectangles', () => {
    const page = read('app/colosseum/page.jsx');
    assert.ok(page.includes('<ControlsCore'));
    assert.ok(page.includes('fireLabel="ATTACK"'));
    assert.ok(page.includes('onMove={(x, y) => g.setMove(x, y)}'));
    assert.ok(!page.includes('rounded-2xl px-4 py-2 backdrop-blur'), 'old rectangle HUD gone');
  });
});

describe('concourse function', () => {
  it('tap intent mounts the menu even before hub-loaded signal', () => {
    assert.equal(shouldMountConcoursePortals({ hubLoaded: false, onHub: true, openIntent: true }), true);
    assert.equal(shouldMountConcoursePortals({ hubLoaded: false, onHub: true }), false);
  });
});

describe('expanded personality profiles, all 59', () => {
  it('coverage complete with every field', () => {
    const c = personalityProfileCoverage();
    assert.equal(c.total, 59);
    assert.equal(c.covered, 59, `missing ${c.missing}`);
    for (const ch of CHARACTERS) {
      const p = personalityProfileFor(ch.id);
      for (const f of ['habits', 'fears', 'loyalties', 'humour', 'speech', 'fight', 'flee', 'help']) {
        assert.ok(p[f] && p[f].length > 3, `${ch.id} ${f}`);
      }
      assert.ok(agentPersonalitySummary(ch.id).profile, `${ch.id} summary profile`);
    }
  });
  it('silent characters never speak', () => {
    for (const ch of CHARACTERS) {
      const a = AGENT_PERSONALITY[ch.id];
      const p = personalityProfileFor(ch.id);
      assert.equal(p.silent, !!a.silent, `${ch.id} silent agreement`);
      if (a.silent) {
        assert.match(p.speech, /never speaks/);
        assert.equal(agentLine(ch.id, 'greet', 1), a.cue);
      }
    }
  });
});

describe('character motion + overlap law in source', () => {
  it('pose driver: head to look, weapon arm steady outside recoil, arms swing', () => {
    const d = read('lib/kombat/pose-driver.js');
    assert.ok(d.includes('ctx.lookYaw'));
    assert.ok(d.includes('ctx.weaponHeld'));
    assert.ok(d.includes('ctx.recoil'));
    assert.ok(d.includes('add(wUp, \'x\', -s * swing)'), 'unarmed both arms swing full');
  });
  it('panels sit below stats and stats hides under panels', () => {
    assert.ok(read('components/characters/CharacterPicker.jsx').includes("top: 182"));
    assert.ok(read('components/world/ControlsCore.jsx').includes('top: 182 + topOffsetPx'));
    assert.ok(read('components/vitals/VitalsHud.jsx').includes('olympus:panel-open'));
    assert.ok(read('components/backpack/BackpackHud.jsx').includes('olympus:panel-open'));
  });
});
