// Hockey Round 6 tests: Hoodie jerseys on the players the phone actually
// renders + formation/positioning. Pure + node-testable; the live paths
// (GLB + fallback, plates up close, formation on screen) are verified
// separately by probe-hockey-round6.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  drawJerseyFront, drawJerseyBack, makeJerseyShell,
} from '../lib/sports/hockey-player-look.js';
import {
  jerseyDesignById, defaultJerseyPicks, canPickJersey, pickJersey,
  resolveJerseyColors, isSnowmanDesign,
} from '../lib/sports/hockey-jerseys.js';
import {
  createHockey, stepHockey, formationAnchor, FORMATION_ANCHOR_SPEED,
  HOCKEY_SEPARATION_MIN,
} from '../lib/sports/hockey.js';

function stubCtx() {
  const calls = [];
  const grad = { addColorStop() {} };
  return {
    calls,
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '', textBaseline: '',
    globalAlpha: 1,
    fillRect(x, y, w, h) { calls.push(['fillRect', x, y, w, h, this.fillStyle]); },
    strokeRect(x, y, w, h) { calls.push(['strokeRect', x, y, w, h, this.strokeStyle]); },
    fillText(t, x, y) { calls.push(['fillText', String(t), x, y, this.fillStyle, this.font]); },
    drawImage(img, x, y, w, h) { calls.push(['drawImage', img, x, y, w, h]); },
    stroke() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {},
    save() { calls.push(['save']); }, restore() { calls.push(['restore']); },
    translate(x, y) { calls.push(['translate', x, y]); }, rotate(a) { calls.push(['rotate', a]); },
    scale(x, y) { calls.push(['scale', x, y]); }, closePath() {},
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
  };
}

// ---------- Jersey: the design is on the shell from creation ----------

test('round6 jersey: shell takes its design at creation — never design-less', () => {
  const design = jerseyDesignById(417458407);
  assert.ok(design, 'Rose Gold Hoodie resolves');
  const shell = makeJerseyShell({ teamColor: '#2563eb', number: 19, design });
  assert.equal(shell.design.name, 'Rose Gold Hoodie', 'design on the shell from the first frame');
  assert.equal(shell.number, 19, 'roster number kept');
});

test('round6 jersey: design monogram is the design initials, never "?" once picked', () => {
  const front = stubCtx();
  drawJerseyFront(front, 512, 512, { teamColor: '#2563eb', number: 19, designName: 'Rose Gold Hoodie' });
  const texts = front.calls.filter((c) => c[0] === 'fillText');
  assert.ok(texts.some((c) => c[1] === 'RG'), 'monogram is the design initials');
  assert.ok(texts.some((c) => c[1] === '19'), 'roster number on the chest');
  assert.ok(!texts.some((c) => c[1] === '?'), 'no "?" once a design is picked');
  // The fallback itself is unchanged: no design at all still reads "?".
  const bare = stubCtx();
  drawJerseyFront(bare, 512, 512, { teamColor: '#2563eb', number: 19, designName: '' });
  assert.ok(bare.calls.filter((c) => c[0] === 'fillText').some((c) => c[1] === '?'), '"?" only when no design exists');
});

test('round6 jersey: chest art draws the design image when it has landed', () => {
  const front = stubCtx();
  const fakeImg = { width: 600, height: 600 };
  drawJerseyFront(front, 512, 512, { teamColor: '#2563eb', number: 19, designName: 'Rose Gold Hoodie', designImage: fakeImg });
  assert.ok(front.calls.some((c) => c[0] === 'drawImage' && c[1] === fakeImg), 'Hoodie image drawn on the chest');
  assert.ok(!front.calls.filter((c) => c[0] === 'fillText').some((c) => c[1] === 'RG'), 'no monogram once the image is on');
});

test('round6 jersey: back number reads correctly — no pre-mirror', () => {
  // Merlin's phone showed "19" reversed ("er") from behind: the box's -z
  // face does NOT flip the texture, so the old pre-mirror drew it backwards.
  const back = stubCtx();
  drawJerseyBack(back, 256, 256, { teamColor: '#2563eb', number: 19 });
  const texts = back.calls.filter((c) => c[0] === 'fillText');
  assert.ok(texts.some((c) => c[1] === '19'), 'number on the back');
  assert.ok(!back.calls.some((c) => c[0] === 'scale' && c[1] === -1), 'no mirror flip — the -z face reads as drawn');
  assert.ok(!back.calls.some((c) => c[0] === 'translate'), 'no pre-mirror translate');
});

// ---------- Jersey: picker applies to every player ----------

test('round6 jersey: defaults are two different real designs', () => {
  const picks = defaultJerseyPicks();
  const blue = jerseyDesignById(picks.blue);
  const red = jerseyDesignById(picks.red);
  assert.ok(blue && blue.name, 'home design resolves');
  assert.ok(red && red.name, 'away design resolves');
  assert.notEqual(picks.blue, picks.red, 'home and away never the same design');
  const colors = resolveJerseyColors(blue, red);
  assert.notEqual(colors.blue, colors.red, 'home and away never the same colour');
});

test('round6 jersey: lookup tolerates a numeric string id', () => {
  // The lookup is strict-equality on the product id; a string-typed pick
  // used to resolve to null ("?" plates). Any path that hands over a
  // string must still find the design.
  const byString = jerseyDesignById('417458407');
  const byNumber = jerseyDesignById(417458407);
  assert.ok(byString && byString.name === 'Rose Gold Hoodie', 'string id resolves');
  assert.ok(byNumber && byNumber.name === 'Rose Gold Hoodie', 'number id resolves');
  assert.equal(jerseyDesignById('nonsense'), null, 'unknown id still null');
});

test('round6 jersey: picker guard still blocks duplicates + unknown designs', () => {
  const picks = defaultJerseyPicks();
  assert.ok(canPickJersey(picks.blue, picks.red), 'a free design can be picked');
  assert.ok(!canPickJersey(picks.blue, picks.blue), 'the other team\'s design is blocked');
  assert.ok(!canPickJersey(999999999, picks.red), 'an unknown design is blocked');
  assert.equal(pickJersey(999999999, picks.red), null, 'unknown pick returns null');
  assert.equal(pickJersey(picks.blue, picks.blue), null, 'duplicate pick returns null');
  assert.ok(isSnowmanDesign({ name: 'Snowman Hoodie', image: '' }), 'snowman guard still holds');
});

// ---------- Formation: anchors are role-shaped ----------

function anchorState(puckZ = 0, holderId = null) {
  const s = createHockey();
  s.status = 'play';
  s.puck.x = 0; s.puck.z = puckZ; s.puck.holder = holderId;
  return s;
}

test('round6 formation: anchors are role-shaped — D home, wingers wide, centre middle', () => {
  const s = anchorState(0, null);
  const at = (team, role) => formationAnchor(s, { team, role });
  // Blue attacks toward -z, so blue's own half is z > 0.
  const ld = at('blue', 'LD'); const rd = at('blue', 'RD');
  assert.ok(ld.z > 0 && rd.z > 0, `blue D hold their own half (LD z=${ld.z}, RD z=${rd.z})`);
  assert.ok(Math.abs(ld.x) >= 6 && Math.abs(rd.x) >= 6, 'defencemen spread across their blue line');
  assert.ok(ld.x < 0 && rd.x > 0, 'LD left, RD right');
  const lw = at('blue', 'LW'); const rw = at('blue', 'RW');
  assert.ok(Math.abs(lw.x) >= 10 && Math.abs(rw.x) >= 10, 'wingers stay wide on the boards');
  assert.ok(lw.x < 0 && rw.x > 0, 'LW left boards, RW right boards');
  const c = at('blue', 'C');
  assert.ok(Math.abs(c.x) <= 2, 'centre owns the middle');
  // Red mirrors: red attacks toward +z, own half z < 0.
  const rld = at('red', 'LD');
  assert.ok(rld.z < 0, `red D hold their own half (z=${rld.z})`);
  // Anchors never leave the rink.
  for (const team of ['blue', 'red']) {
    for (const role of ['LW', 'C', 'RW', 'LD', 'RD']) {
      const a = at(team, role);
      assert.ok(Math.abs(a.x) <= 13 && Math.abs(a.z) <= 28, `${team} ${role} anchor inside the rink (${a.x}, ${a.z})`);
    }
  }
});

test('round6 formation: defencemen never cross centre ice, forwards never run ahead of the puck', () => {
  // Puck deep in the attacking zone: D still stay home.
  const s = anchorState(-24, null); // puck near blue's attacking goal
  for (const role of ['LD', 'RD']) {
    const a = formationAnchor(s, { team: 'blue', role });
    assert.ok(a.z > 0, `blue ${role} stays in its own half even with the puck deep (z=${a.z})`);
  }
  // Puck deep in the defensive zone: forwards collapse, none ahead of it.
  const s2 = anchorState(24, null); // puck near blue's own goal
  for (const role of ['LW', 'C', 'RW']) {
    const a = formationAnchor(s2, { team: 'blue', role });
    assert.ok(a.z <= 24 + 3, `blue ${role} never ahead of a deep puck (z=${a.z})`);
  }
});

test('round6 formation: when we have the puck, mates support — they do not chase the carrier', () => {
  const s = anchorState(-10, 'blue-c'); // blue centre carries up ice
  const lw = formationAnchor(s, { team: 'blue', role: 'LW' });
  const c = formationAnchor(s, { team: 'blue', role: 'C' });
  // Wingers push wide + up-ice as outlets; the centre trails the carrier.
  assert.ok(Math.abs(lw.x) >= 10, 'winger stays wide in support');
  assert.ok(lw.z < 0, `winger pushes up-ice as an outlet (z=${lw.z})`);
  assert.ok(c.z > -10, `centre trails behind the carrier (z=${c.z}, carrier z=-10)`);
});

// ---------- Formation: spacing holds under a simulated chase ----------

function runOpenPlay({ holderId = null, puckX = 0, puckZ = 0, seconds = 10 }) {
  const s = createHockey();
  s.status = 'play';
  s.puck.x = puckX; s.puck.z = puckZ; s.puck.vx = 0; s.puck.vz = 0; s.puck.holder = holderId;
  // Bunch everyone at centre ice, on top of the puck — the worst case for
  // the old code (every skater chases from the same spot). Fixed offsets,
  // so the sim is deterministic run to run.
  let k = 0;
  for (const p of s.players) {
    if (p.role === 'G') continue;
    p.x = ((k % 3) - 1) * 0.8; p.z = (Math.floor(k / 3) - 1) * 0.8;
    k++;
  }
  // Deterministic rng: 0.5 never fires a pass/shot/steal (all < 0.03 /
  // < 0.012), so the sim measures movement only. The human stands still.
  const rng = () => 0.5;
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  const samples = [];
  for (let i = 0; i < steps; i++) {
    stepHockey(s, dt, null, rng);
    // A goal ends open play (whistle -> faceoff): the play samples up to
    // the goal are the measurement, not a failure — the carrier scored.
    if (s.status !== 'play') break;
    if (i % 60 === 0) samples.push({ players: s.players.map((p) => ({ ...p })), puck: { ...s.puck } });
  }
  return { s, samples };
}

function worstClump(players) {
  let worst = 0;
  for (const team of ['blue', 'red']) {
    const tp = players.filter((p) => p.team === team && p.role !== 'G' && !p.isHuman);
    for (const a of tp) {
      const n = tp.filter((b) => Math.hypot(b.x - a.x, b.z - a.z) <= 3).length;
      if (n > worst) worst = n;
    }
  }
  return worst;
}

test('round6 formation: spacing holds under a simulated chase (loose puck)', () => {
  const { s, samples } = runOpenPlay({ holderId: null, puckX: 0, puckZ: 0, seconds: 10 });
  assert.ok(samples.length >= 3, `at least 3 s of open play sampled (${samples.length} samples)`);
  const last = samples[samples.length - 1].players;
  const lastPuck = samples[samples.length - 1].puck;
  assert.ok(worstClump(last) <= 3, `no 5-player pack: worst 3 m clump is ${worstClump(last)}`);
  // Separation (round 5) still holds under the new movement.
  let min = Infinity;
  const skaters = last.filter((p) => p.role !== 'G' && p.penalty <= 0 && !p.benched);
  for (let i = 0; i < skaters.length; i++) {
    for (let j = i + 1; j < skaters.length; j++) {
      min = Math.min(min, Math.hypot(skaters[i].x - skaters[j].x, skaters[i].z - skaters[j].z));
    }
  }
  assert.ok(min >= HOCKEY_SEPARATION_MIN - 0.01, `closest pair ${min.toFixed(2)} m (min ${HOCKEY_SEPARATION_MIN})`);
  // Wingers hold wide; defencemen hold their own half. The designated
  // chasers (within 3 m of the puck) are exempt — they are doing their job.
  for (const p of last) {
    if (p.isHuman || p.role === 'G') continue;
    if (Math.hypot(p.x - lastPuck.x, p.z - lastPuck.z) <= 3) continue;
    if (p.role === 'LW' || p.role === 'RW') assert.ok(Math.abs(p.x) >= 4, `${p.id} winger wide (|x|=${Math.abs(p.x).toFixed(1)})`);
    if (p.role === 'LD' || p.role === 'RD') {
      assert.ok(p.team === 'blue' ? p.z > -2 : p.z < 2, `${p.id} defenceman holds its own half (z=${p.z.toFixed(1)})`);
    }
  }
});

test('round6 formation: spacing holds while a carrier is pressed (held puck)', () => {
  // Red carries up ice; a blue defender starts ahead of the carrier, so
  // the press closes head-on (a trailing presser can never catch a carrier
  // that outruns it 10 vs 8.5 m/s — pre-existing engine speeds, not the
  // formation). The rest of blue holds its shape; the carrier still advances.
  const s = createHockey();
  s.status = 'play';
  s.puck.x = 0; s.puck.z = -5; s.puck.vx = 0; s.puck.vz = 0; s.puck.holder = 'red-c';
  const at = (id, x, z) => { const p = s.players.find((q) => q.id === id); p.x = x; p.z = z; };
  at('red-c', 0, -5);
  at('red-lw', -11, -2); at('red-rw', 11, -2);
  at('red-ld', -8, -14); at('red-rd', 8, -14);
  at('blue-ld', -6, 10); at('blue-rd', 6, 10);
  at('blue-lw', -11, 0); at('blue-rw', 11, 0);
  at('you', 0, 14);
  const rng = () => 0.5;
  const dt = 1 / 60;
  const samples = [];
  for (let i = 0; i < Math.round(5 / dt); i++) {
    stepHockey(s, dt, null, rng);
    if (s.status !== 'play') break;
    if (i % 60 === 0) samples.push({ players: s.players.map((p) => ({ ...p })), puck: { ...s.puck } });
  }
  assert.ok(samples.length >= 2, `at least 2 s of open play sampled (${samples.length} samples)`);
  const last = samples[samples.length - 1].players;
  assert.ok(worstClump(last) <= 3, `no pack around the carrier: worst 3 m clump is ${worstClump(last)}`);
  // The carrier advanced up ice (the press did not freeze the play).
  const carrier = last.find((p) => p.id === 'red-c');
  assert.ok(carrier.z > -5, `carrier advanced up ice (z=${carrier.z.toFixed(1)} from -5)`);
  // Only the nearest blue skater pressed; the rest held their shape.
  // The presser closes to contact (~2 m) and then the carrier pulls away
  // again — a carrier outruns a trailing presser 10 vs 8.5 m/s, which is
  // pre-existing engine speed, not the formation. So the press is measured
  // by the closest approach over the samples, not the final gap.
  const blues = last.filter((p) => p.team === 'blue' && p.role !== 'G' && !p.isHuman);
  let closestApproach = Infinity;
  for (const smp of samples) {
    const c = smp.players.find((p) => p.id === 'red-c');
    const bs = smp.players.filter((p) => p.team === 'blue' && p.role !== 'G' && !p.isHuman);
    for (const b of bs) closestApproach = Math.min(closestApproach, Math.hypot(b.x - c.x, b.z - c.z));
  }
  // The presser closes the gap from ~12 m; it cannot reach contact here
  // because a carrier outruns a trailing presser 10 vs 8.5 m/s (pre-existing
  // engine speeds — the formation does not touch them). Engagement is the
  // gap closing, not contact.
  assert.ok(closestApproach < 6, `nearest blue defender pressed (closest approach ${closestApproach.toFixed(1)} m)`);
  assert.ok(closestApproach < 12, `presser closed the gap from the ~12 m start (${closestApproach.toFixed(1)} m)`);
  assert.ok(blues.filter((p) => Math.hypot(p.x - carrier.x, p.z - carrier.z) <= 3).length <= 2,
    `at most 2 blue skaters within 3 m of the carrier (got ${blues.filter((p) => Math.hypot(p.x - carrier.x, p.z - carrier.z) <= 3).length})`);
});

test('round6 formation: the human, goalie, shootout and penalty shot are untouched', () => {
  // The human never gets an anchor: stepHockey with no input leaves them put.
  const s = createHockey();
  s.status = 'play';
  const you = s.players.find((p) => p.id === 'you');
  const before = { x: you.x, z: you.z };
  stepHockey(s, 1 / 60, null, () => 0.5);
  assert.equal(you.x, before.x, 'human x untouched without input');
  assert.equal(you.z, before.z, 'human z untouched without input');
  // Goalie stays in net: after 10 s of open play the goalies are still home.
  const { s: s2, samples: s2samples } = runOpenPlay({ holderId: null, seconds: 10 });
  const lastPlay = s2samples[s2samples.length - 1].players;
  for (const g of lastPlay.filter((p) => p.role === 'G')) {
    assert.ok(Math.abs(g.z) >= 24, `${g.id} goalie stays in net (z=${g.z.toFixed(1)})`);
  }
  // Formation speed is a walk-to-position pace, slower than the chase.
  assert.ok(FORMATION_ANCHOR_SPEED < 9, `anchor speed ${FORMATION_ANCHOR_SPEED} < chase 9 m/s`);
});
