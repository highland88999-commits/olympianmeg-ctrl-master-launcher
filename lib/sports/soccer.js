// lib/sports/soccer.js — Soccer rules (pure, node-tested).
//
// 7v7 (FIFA Law 3 minimum: "A match may not start or continue if either
// team has fewer than seven players"): you + 6 AI vs 7 AI.
// Olympus Cup competition rules (Law 7): two 10-minute halves. Most goals wins.
// Implements: kickoff incl. change of ends (Law 8), ball in/out of play
// (Law 9), throw-ins (Law 15), goal kicks (Law 16), corners (Law 17),
// offside (Law 11), fouls / free kicks / penalties / cards (Laws 12-14).
// FIFA arcade style.

export const PITCH_W = 44;
export const PITCH_L = 68;
export const GOAL_W = 8;
export const HALF_SECONDS = 600;
export const COMPETITION = 'Olympus Cup';
export const FORMAT_LABEL = 'Olympus Cup · 2 x 10:00 halves · 7-a-side';
export const FORMAT_SHORT = 'Olympus Cup · 2×10:00';
// Normal ball (Merlin, Dec 16): the rendered ball was 0.8 m across —
// huge next to a 1.8 m player. A real ball is 0.22 m; 0.34 m reads
// at phone distance and still looks like a football, not a beach ball.
export const BALL_RADIUS = 0.17;
// Restart grace (Merlin, Dec 16 — the foul/penalty loop): after a
// free kick / penalty is set, no tackle may land for this long, and
// opponents are backed off the spot, so the kick can actually be
// taken instead of instantly re-fouling into another whistle.
export const RESTART_GRACE_S = 2.5;
export const RESTART_BACKOFF_M = 5;

// Penalty-area dimensions (scaled to this pitch).
const PEN_HALF_W = 12;
const PEN_DEPTH = 12;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const other = (t) => (t === 'blue' ? 'red' : 'blue');
// z of the goal a team DEFENDS this half (+/- PITCH_L/2). Swapped at half-time.
const ownGoalZ = (state, team) => state.sides[team] * (PITCH_L / 2);
// z of the goal a team ATTACKS this half. Exported: the page faces the
// players and the camera toward it (it swaps at half-time).
export const attackGoalZ = (state, team) => -ownGoalZ(state, team);

// Roster: [idSuffix, role, homeX, homeZ, number] — homeZ measured into
// the team's OWN half. Numbers are the blue team's; red wears its own
// set below (both keepers wear 1, as in real soccer).
const ROSTER = [
  ['gk', 'gk', 0, PITCH_L / 2 - 3, 1],
  ['d1', 'df', -9, 16, 2],
  ['d2', 'df', 9, 16, 3],
  ['m1', 'mf', -7, 7, 6],
  ['m2', 'mf', 7, 7, 8],
  ['f1', 'fw', -4, 2.5, 9],
  ['f2', 'fw', 4, 2.5, 10],
];
const RED_NUMBERS = { gk: 1, d1: 4, d2: 5, m1: 7, m2: 11, f1: 10, f2: 9 };

const AI_NAME = { gk: 'AI Keeper', df: 'AI Defender', mf: 'AI Midfielder', fw: 'AI Striker' };

export function createSoccer(playerName = 'You') {
  const mkTeam = (team) =>
    ROSTER.map(([suf, role, hx, hz, number]) => ({
      id: `${team}-${suf}`,
      name: team === 'blue' ? AI_NAME[role] : 'AI Opponent',
      team,
      isHuman: false,
      role,
      number: team === 'blue' ? number : RED_NUMBERS[suf],
      hx,
      hz,
      x: 0,
      z: 0,
      fouls: 0,   // fouls committed (persistent infringement tracking, Law 12)
      yellow: false,
      off: false, // sent off
      // Animation + action state (local, not synced in PvP snapshots):
      kickU: 0,   // 0..1 kick in progress (decays ~0.45 s) — drives the leg swing
      saveU: 0,   // 0..1 keeper dive amount — drives the goalie pose
      slideT: 0,  // s left in a slide-tackle lunge (human only)
      slideCd: 0, // s until the next slide is allowed (anti-spam recovery)
      slideX: 0, slideZ: 0, // slide lunge direction (unit)
      dirX: 0, dirZ: team === 'blue' ? -1 : 1, // facing / move direction (unit)
      touchT: 0,  // dribble touch phase — the ball pulses ahead of the carrier
    }));
  const players = [...mkTeam('blue'), ...mkTeam('red')];
  const you = players.find((p) => p.id === 'blue-f1');
  you.isHuman = true;
  you.name = playerName;
  const state = {
    status: 'kickoff',
    half: 1,
    clock: HALF_SECONDS,
    score: { blue: 0, red: 0 },
    sides: { blue: 1, red: -1 }, // own-goal z sign per team; swapped at half-time (Law 8)
    firstKickoff: 'blue',
    ball: { x: 0, z: 0, vx: 0, vz: 0, holder: null },
    lastTouch: null, // team that last touched the ball (for throw-in/corner/goal-kick awards)
    lastPass: null, // { to, t } — intended receiver of a pass/cross (chases it); t counts down
    deadball: null,  // { kind, team, x, z, t } — restart pending after a stoppage
    restartGraceT: 0, // s left where tackles cannot land (free kick / penalty being taken)
    offside: null,   // { team, ids:Set } — attackers flagged at the moment of a teammate's kick
    players,
    events: [],
    winner: null,
  };
  placeFormation(state, 'blue');
  return state;
}

// Kicker for a kickoff: team's first striker (blue's is the human).
function kickerId(state, team) {
  const pref = state.players.find((p) => p.id === `${team}-f1` && !p.off);
  if (pref) return pref.id;
  const any = state.players.find((p) => p.team === team && !p.off);
  return any ? any.id : null;
}

// Kickoff formation (Law 8): everyone in their own half except the kicker,
// who stands with the ball on the centre mark. Non-kicking team's forwards
// drop back so they are clear of the centre.
function placeFormation(state, kickingTeam) {
  const kickId = kickerId(state, kickingTeam);
  for (const p of state.players) {
    if (p.off) continue;
    const side = state.sides[p.team];
    if (p.id === kickId) {
      p.x = 0;
      p.z = 0;
    } else if (p.team !== kickingTeam && p.role === 'fw') {
      p.x = p.hx;
      p.z = side * 10;
    } else {
      p.x = p.hx;
      p.z = side * p.hz;
    }
  }
  return kickId;
}

function doKickoff(state, team) {
  const kickId = placeFormation(state, team);
  state.ball.x = 0;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vz = 0;
  state.ball.holder = kickId;
  state.lastTouch = team;
  state.offside = null;
}

export function kickoff(state, team = 'blue') {
  doKickoff(state, team);
  state.deadball = null;
  state.status = 'play';
}

// Freeze play and schedule a restart. Law 9: the ball is out of play when
// the whistle blows / it fully crosses a line; restarts below cover Laws 8, 15, 16, 17.
function setDeadball(state, kind, team, x, z, t = 1.6) {
  state.ball.holder = null;
  state.ball.vx = 0;
  state.ball.vz = 0;
  state.ball.x = x;
  state.ball.z = z;
  state.lastTouch = team;
  state.offside = null;
  state.deadball = { kind, team, x, z, t };
}

function nearestPlayer(state, team, x, z, { aiOnly = true, roles = null } = {}) {
  let list = state.players.filter((p) => p.team === team && !p.off);
  if (roles) list = list.filter((p) => roles.includes(p.role));
  if (!list.length) list = state.players.filter((p) => p.team === team && !p.off);
  const ai = list.filter((p) => !p.isHuman);
  if (aiOnly && ai.length) list = ai;
  let best = null;
  let bd = Infinity;
  for (const p of list) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

function executeDeadball(state, db) {
  const { kind, team } = db;
  if (kind === 'kickoff') {
    doKickoff(state, team);
  } else {
    let bx = db.x;
    let bz = db.z;
    if (kind === 'throwin') {
      bx = Math.sign(db.x || 1) * (PITCH_W / 2 - 0.6);
      bz = clamp(db.z, -PITCH_L / 2 + 2, PITCH_L / 2 - 2);
    } else if (kind === 'goalkick') {
      const gz = ownGoalZ(state, team);
      bx = clamp(db.x, -6, 6);
      bz = gz - Math.sign(gz) * 5.5;
    } else if (kind === 'corner') {
      const gz = attackGoalZ(state, team);
      bx = Math.sign(db.x || 1) * (PITCH_W / 2 - 1);
      bz = gz - Math.sign(gz) * 1;
    } else if (kind === 'penalty') {
      const gz = attackGoalZ(state, team);
      bx = clamp(db.x, -10, 10);
      bz = gz - Math.sign(gz) * 7;
    }
    // freekick: taken at the spot of the offence.
    // The human takes their own penalty (and a free kick if nearest):
    // the old aiOnly pick handed Merlin's penalty to an AI teammate.
    const human = state.players.find((q) => q.team === team && q.isHuman && !q.off);
    const taker = kind === 'penalty'
      ? (human || nearestPlayer(state, team, bx, bz, { roles: ['fw', 'mf'] }))
      : nearestPlayer(state, team, bx, bz, { aiOnly: false });
    bx = clamp(bx, -PITCH_W / 2 + 1, PITCH_W / 2 - 1);
    bz = clamp(bz, -PITCH_L / 2 + 1, PITCH_L / 2 - 1);
    if (taker) {
      taker.x = bx;
      taker.z = bz;
      state.ball.holder = taker.id;
    }
    state.ball.x = bx;
    state.ball.z = bz;
    state.ball.vx = 0;
    state.ball.vz = 0;
    state.lastTouch = team;
    if (kind === 'freekick' || kind === 'penalty') {
      // Opponents back off the spot (Law 13/14 distance, scaled) and
      // tackles are frozen for the grace window — the loop fix.
      for (const q of state.players) {
        if (q.team === team || q.off || q.role === 'gk') continue;
        const dx = q.x - bx;
        const dz = q.z - bz;
        const d = Math.hypot(dx, dz);
        if (d < RESTART_BACKOFF_M) {
          const push = d > 0.01 ? RESTART_BACKOFF_M / d : 0;
          q.x = clamp(bx + (d > 0.01 ? dx * push : RESTART_BACKOFF_M), -PITCH_W / 2 + 1, PITCH_W / 2 - 1);
          q.z = clamp(bz + (d > 0.01 ? dz * push : 0), -PITCH_L / 2 + 1, PITCH_L / 2 - 1);
        }
      }
      state.restartGraceT = RESTART_GRACE_S;
    }
  }
  state.events.push({ type: kind, team });
}

function scoreGoal(state, team) {
  state.score[team] += 1;
  state.events.push({ type: 'goal', team, score: { ...state.score } });
  // Law 8: kick-off is taken by the team that CONCEDED the goal.
  setDeadball(state, 'kickoff', other(team), 0, 0, 2.2);
}

// Law 11: snapshot offside positions at the moment the ball is played by a
// teammate. An attacker is flagged when, in the opponents' half, they are
// nearer to the opponents' goal line than both the ball and the
// second-last opponent. Flagged players commit an offence only if they then
// become involved in active play (touch the ball).
function snapshotOffside(state, kicker) {
  const s = Math.sign(attackGoalZ(state, kicker.team));
  const a = (z) => z * s;
  const opps = state.players
    .filter((p) => p.team !== kicker.team && !p.off)
    .map((p) => a(p.z))
    .sort((x, y) => y - x);
  const secondLast = opps.length > 1 ? opps[1] : -Infinity;
  const ids = new Set();
  for (const tm of state.players) {
    if (tm.team !== kicker.team || tm.id === kicker.id || tm.off) continue;
    if (a(tm.z) > 0 && a(tm.z) > a(state.ball.z) && a(tm.z) > secondLast) ids.add(tm.id);
  }
  state.offside = ids.size ? { team: kicker.team, ids } : null;
}

// Returns true when the pickup IS an offside offence (dead ball awarded).
function checkOffside(state, p) {
  const os = state.offside;
  if (!os) return false;
  if (os.team === p.team && os.ids.has(p.id)) {
    state.events.push({ type: 'offside', playerId: p.id });
    // Law 11: indirect free kick to the defending team where the offence occurred.
    setDeadball(state, 'freekick', other(p.team), p.x, p.z, 1.6);
    return true;
  }
  if (os.team !== p.team) state.offside = null; // opponent's touch starts a new phase
  return false;
}

// Every kick in open play: release the ball, record last touch, judge offside.
function kickBall(state, player, vx, vz) {
  state.ball.holder = null;
  state.ball.vx = vx;
  state.ball.vz = vz;
  state.lastTouch = player.team;
  snapshotOffside(state, player);
}

// Law 12: a tackle is a foul when it is careless/reckless — here, tackles
// from behind are much more likely to be penalised. Returns 'foul' | 'clean'.
function attemptTackle(state, tackler, carrier, rng) {
  // Restart grace: the free kick / penalty is being taken — no
  // tackle (clean or foul) may land until it expires.
  if ((state.restartGraceT || 0) > 0) return 'grace';
  const agz = attackGoalZ(state, carrier.team);
  const behind = Math.abs(tackler.z - agz) > Math.abs(carrier.z - agz) + 0.5;
  const foulP = behind ? 0.4 : 0.12;
  if (rng() < foulP) {
    whistle(state, tackler, carrier, rng);
    return 'foul';
  }
  state.ball.holder = tackler.id;
  state.lastTouch = tackler.team;
  if (state.offside && state.offside.team !== tackler.team) state.offside = null;
  state.events.push({ type: 'steal', playerId: tackler.id });
  return 'clean';
}

function inOwnBox(state, team, x, z) {
  const gz = ownGoalZ(state, team);
  return Math.sign(z) === Math.sign(gz) && Math.abs(x) < PEN_HALF_W && Math.abs(z) > PITCH_L / 2 - PEN_DEPTH;
}

// Law 12-14: blow the whistle on a foul — free kick at the spot (penalty if
// inside the offender's own box), plus cards for serious or repeated fouls.
function whistle(state, tackler, victim, rng) {
  tackler.fouls += 1;
  state.events.push({ type: 'foul', playerId: tackler.id, victimId: victim.id });
  const severity = rng();
  const x = victim.x;
  const z = victim.z;
  if (severity < 0.06 || (tackler.yellow && (severity < 0.25 || tackler.fouls >= 3))) {
    sendOff(state, tackler, 'red');
  } else if (severity < 0.25 || tackler.fouls >= 3) {
    if (tackler.yellow) {
      sendOff(state, tackler, 'red'); // second yellow
    } else {
      tackler.yellow = true;
      state.events.push({ type: 'card', color: 'yellow', playerId: tackler.id });
    }
  }
  if (state.status !== 'play') return; // match was abandoned by the sending-off
  // Law 14: foul inside the offender's own penalty area = penalty kick,
  // otherwise a direct free kick (Law 13) at the spot of the offence.
  if (inOwnBox(state, tackler.team, x, z)) {
    setDeadball(state, 'penalty', victim.team, x, z, 2.0);
  } else {
    setDeadball(state, 'freekick', victim.team, x, z, 1.6);
  }
}

// Law 12: sending-off. Law 3: the match cannot continue if a team drops
// below seven players, so a red at 7-a-side abandons the match.
function sendOff(state, p, color) {
  p.off = true;
  if (state.ball.holder === p.id) state.ball.holder = null;
  state.events.push({ type: 'card', color, playerId: p.id });
  const remaining = state.players.filter((q) => q.team === p.team && !q.off).length;
  if (remaining < 7) {
    state.status = 'done';
    state.winner = other(p.team);
    state.deadball = null;
    state.events.push({ type: 'abandoned', team: p.team, winner: state.winner });
  }
}

// The ball reads as controlled, not glued: it sits ahead of the carrier's
// movement direction and pulses with each touch (0.65–0.9 m out).
function placeDribbleBall(state, p, dt) {
  const ball = state.ball;
  p.touchT = (p.touchT || 0) + dt;
  const touch = 0.65 + 0.25 * (0.5 + 0.5 * Math.sin(p.touchT * 14));
  ball.x = p.x + (p.dirX || 0) * touch;
  ball.z = p.z + (p.dirZ || 0) * touch;
}

// Press target: the nearest presser (rank 0) goes straight at the ball;
// the second presser (rank 1) holds off 2.5 m toward their own home, so
// the two pressers never pile onto the same spot (the old clump, in
// miniature — two players standing on each other still reads as a bunch).
function pressTarget(state, p, rank) {
  if (rank !== 1) return { x: state.ball.x, z: state.ball.z };
  const side = state.sides[p.team];
  const hx = p.hx - state.ball.x;
  const hz = side * p.hz - state.ball.z;
  const hd = Math.hypot(hx, hz) || 1;
  return { x: state.ball.x + (hx / hd) * 2.5, z: state.ball.z + (hz / hd) * 2.5 };
}

// Hold the formation zone: drift back toward the player's home spot (own
// half) when far from it; stand when close. Keeps the shape instead of
// bunching on the ball — the pressers (nearest 1–2) do the chasing.
function holdZone(state, p, dt) {
  const side = state.sides[p.team];
  const dx = p.hx - p.x;
  const dz = side * p.hz - p.z;
  const d = Math.hypot(dx, dz);
  if (d > 6) {
    p.x += (dx / d) * 4 * dt;
    p.z += (dz / d) * 4 * dt;
  }
}

// Short pass to the best teammate in the facing direction: prefer
// teammates ahead (dot with the passer's move dir), 6–18 m away. The ball
// is led a step toward the attack goal so the receiver meets it.
function doPass(state, p) {
  const team = state.players.filter((q) => q.team === p.team && !q.off && q.id !== p.id);
  if (!team.length) return;
  const fx = p.dirX || 0;
  const fz = p.dirZ || 0;
  let best = null;
  let bestScore = -Infinity;
  for (const q of team) {
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    const ahead = (dx * fx + dz * fz) / d; // 1 = straight ahead
    const score = ahead * 2 - Math.abs(d - 12) * 0.08;
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  if (!best) return;
  const agz = attackGoalZ(state, p.team);
  const leadX = best.x + (best.x - p.x) * 0.1;
  const leadZ = best.z + Math.sign(agz - best.z) * 1.5;
  const dx = leadX - state.ball.x;
  const dz = leadZ - state.ball.z;
  const dist = Math.hypot(dx, dz) || 1;
  kickBall(state, p, (dx / dist) * 16, (dz / dist) * 16);
  p.kickU = 1;
  state.lastPass = { to: best.id, t: 2.0 };
  state.events.push({ type: 'pass', playerId: p.id, to: best.id });
}

// Cross into the box: toward the far post, or a teammate in the area led
// toward goal. Far post = the post on the opposite side from the carrier.
function doCross(state, p) {
  const agz = attackGoalZ(state, p.team);
  const farX = p.x > 0 ? -6 : 6;
  let tx = farX;
  let tz = agz - Math.sign(agz) * 6;
  const inBox = state.players.filter((q) => q.team === p.team && !q.off && q.id !== p.id
    && Math.abs(q.x) < PEN_HALF_W && Math.abs(q.z - agz) < PEN_DEPTH);
  let receiver = null;
  if (inBox.length) {
    receiver = inBox[0];
    for (const c of inBox) {
      if (Math.hypot(c.x - farX, c.z - tz) < Math.hypot(receiver.x - farX, receiver.z - tz)) receiver = c;
    }
    tx = receiver.x;
    tz = receiver.z + Math.sign(agz - receiver.z) * 1.5;
  }
  const dx = tx - state.ball.x;
  const dz = tz - state.ball.z;
  const dist = Math.hypot(dx, dz) || 1;
  kickBall(state, p, (dx / dist) * 24, (dz / dist) * 24);
  p.kickU = 1;
  state.lastPass = receiver ? { to: receiver.id, t: 2.0 } : null;
  state.events.push({ type: 'cross', playerId: p.id });
}

// One human player's step: move, pick the ball up, shoot, pass, cross,
// slide tackle. `p` is the player, `input` is that client's input
// ({mx, mz, act, pass, cross, slide}). Solo and PvP run the same code;
// PvP just calls it once per human.
function stepHumanPlayer(state, p, input, dt, rng) {
  const ball = state.ball;
  const speed = 11;
  // Slide tackle in progress: lunge, ignore the joystick. The lunge ends
  // on contact (a tackle attempt) or when its time runs out.
  if (p.slideT > 0) {
    p.slideT = Math.max(0, p.slideT - dt);
    p.x = clamp(p.x + p.slideX * 16 * dt, -PITCH_W / 2 + 1, PITCH_W / 2 - 1);
    p.z = clamp(p.z + p.slideZ * 16 * dt, -PITCH_W / 2 + 1, PITCH_L / 2 - 1);
    const holder = ball.holder ? state.players.find((q) => q.id === ball.holder) : null;
    if (holder && holder.team !== p.team) {
      const d = Math.hypot(holder.x - p.x, holder.z - p.z);
      if (d < 1.6) {
        attemptTackle(state, p, holder, rng);
        p.slideT = 0;
      }
    }
    if (!ball.holder && Math.hypot(ball.x - p.x, ball.z - p.z) < 1.6) {
      if (!checkOffside(state, p)) {
        ball.holder = p.id;
        state.lastTouch = p.team;
      }
    }
    return;
  }
  const mx = input.mx || 0;
  const mz = input.mz || 0;
  p.x = clamp(p.x + mx * speed * dt, -PITCH_W / 2 + 1, PITCH_W / 2 - 1);
  p.z = clamp(p.z + mz * speed * dt, -PITCH_W / 2 + 1, PITCH_L / 2 - 1);
  if (Math.hypot(mx, mz) > 0.1) {
    const len = Math.hypot(mx, mz) || 1;
    p.dirX = mx / len;
    p.dirZ = mz / len;
  }
  if (!ball.holder && Math.hypot(ball.x - p.x, ball.z - p.z) < 1.6) {
    if (!checkOffside(state, p)) {
      ball.holder = p.id;
      state.lastTouch = p.team;
    }
  }
  // Slide tackle (defensive only — not while carrying the ball, and never
  // toward a teammate holding it): lunge toward the ball, then a short
  // recovery so it cannot be spammed.
  const slideHolder = ball.holder ? state.players.find((q) => q.id === ball.holder) : null;
  if (input.slide && ball.holder !== p.id && (!slideHolder || slideHolder.team !== p.team)
    && (p.slideCd || 0) <= 0) {
    const dx = ball.x - p.x;
    const dz = ball.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    p.slideX = dx / d;
    p.slideZ = dz / d;
    p.slideT = 0.35;
    p.slideCd = 1.2;
    state.events.push({ type: 'slide', playerId: p.id });
    return;
  }
  if (input.act && ball.holder === p.id) {
    const targetZ = attackGoalZ(state, p.team);
    // Aim (Merlin, Dec 16): input.aim is world-space lateral -1..1
    // (the page converts joystick-right to the correct world side
    // for the half/end, lib/sports/soccer-input.js) — hold right,
    // the shot goes right. No aim input = old slight random spread.
    // Power: input.power 0..1 from the hold-to-charge meter.
    const aimX = Number.isFinite(input.aim)
      ? Math.max(-1, Math.min(1, input.aim)) * (GOAL_W / 2 - 0.4)
      : (rng() - 0.5) * GOAL_W;
    const dx = aimX - ball.x;
    const dz = targetZ - ball.z;
    const dist = Math.hypot(dx, dz) || 1;
    const power = Number.isFinite(input.power)
      ? 16 + 18 * Math.max(0, Math.min(1, input.power))
      : 30;
    kickBall(state, p, (dx / dist) * power, (dz / dist) * power);
    p.kickU = 1;
    state.events.push({ type: 'shot', playerId: p.id });
  }
  if (input.pass && ball.holder === p.id) doPass(state, p);
  if (input.cross && ball.holder === p.id) doCross(state, p);
  if (ball.holder === p.id) placeDribbleBall(state, p, dt);
}

// `human` drives the single human (solo). `humanInputs` is the PvP map
// { playerId: input } — one human per client, host-authoritative. When
// the map is given, `human` is ignored. Both paths run the same
// per-player logic in stepHumanPlayer.
export function stepSoccer(state, dt, human, rng = Math.random, humanInputs = null) {
  state.events.length = 0;
  if (state.status !== 'play') return;

  state.clock -= dt;
  if (state.clock <= 0) {
    if (state.half === 1) {
      state.half = 2;
      state.clock = HALF_SECONDS;
      // Law 8: teams change ends at half-time; the other team kicks off.
      state.sides.blue *= -1;
      state.sides.red *= -1;
      setDeadball(state, 'kickoff', other(state.firstKickoff), 0, 0, 2.5);
      state.events.push({ type: 'half', half: 2 });
    } else {
      state.status = 'done';
      state.winner = state.score.blue > state.score.red ? 'blue' : state.score.red > state.score.blue ? 'red' : 'tie';
      state.events.push({ type: 'win', winner: state.winner });
    }
    return;
  }

  // Stoppage: freeze play, count down to the restart.
  if (state.deadball) {
    state.deadball.t -= dt;
    if (state.deadball.t <= 0) {
      const db = state.deadball;
      state.deadball = null;
      executeDeadball(state, db);
    }
    return;
  }

  const ball = state.ball;

  if (humanInputs) {
    for (const p of state.players) {
      if (!p.isHuman || p.off) continue;
      const input = humanInputs[p.id];
      if (input) stepHumanPlayer(state, p, input, dt, rng);
    }
  } else {
    const you = state.players.find((p) => p.isHuman);
    if (you && human && !you.off) stepHumanPlayer(state, you, human, dt, rng);
  }

  state.restartGraceT = Math.max(0, (state.restartGraceT || 0) - dt);
  // Action timers decay every step (kick swing ~0.45 s, slide recovery).
  // The intended receiver of a pass/cross chases it for up to 2 s.
  for (const p of state.players) {
    p.kickU = Math.max(0, (p.kickU || 0) - dt / 0.45);
    p.slideCd = Math.max(0, (p.slideCd || 0) - dt);
  }
  if (state.lastPass) {
    state.lastPass.t -= dt;
    if (state.lastPass.t <= 0) state.lastPass = null;
  }

  // Formation: who presses, who holds. The nearest TWO outfielders per
  // team to the ball press; everyone else holds their zone (drifts home).
  // The intended receiver of a pass/cross always goes to meet it.
  // Rank 0 goes straight at the ball; rank 1 holds off (pressTarget).
  const pressByTeam = { blue: new Map(), red: new Map() };
  for (const team of ['blue', 'red']) {
    const cands = state.players
      .filter((q) => q.team === team && !q.off && q.role !== 'gk' && !q.isHuman)
      .map((q) => ({ q, d: Math.hypot(ball.x - q.x, ball.z - q.z) }))
      .sort((a, b) => a.d - b.d);
    for (const [idx, { q, d }] of cands.slice(0, 2).entries()) {
      if (d < 20) pressByTeam[team].set(q.id, idx);
    }
  }
  if (state.lastPass && state.lastPass.to) {
    const r = state.players.find((q) => q.id === state.lastPass.to);
    if (r && !r.off) {
      // The receiver goes straight at the ball; anyone already ranked 0
      // drops to the hold-off spot so the two never pile up.
      for (const [id, rank] of pressByTeam[r.team]) {
        if (rank === 0 && id !== r.id) pressByTeam[r.team].set(id, 1);
      }
      pressByTeam[r.team].set(r.id, 0);
    }
  }

  for (const p of state.players) {
    if (p.isHuman || p.off) continue;
    const targetGoalZ = attackGoalZ(state, p.team);

    if (ball.holder === p.id) {
      const dx = -p.x * 0.3;
      const dz = targetGoalZ - p.z;
      const dist = Math.hypot(dx, dz) || 1;
      const sp = p.role === 'gk' ? 6 : 9;
      p.x += (dx / dist) * sp * dt;
      p.z += (dz / dist) * sp * dt;
      p.dirX = dx / dist;
      p.dirZ = dz / dist;
      placeDribbleBall(state, p, dt);
      if (Math.abs(p.z - targetGoalZ) < 16 && rng() < 0.025) {
        const sdx = (rng() - 0.5) * GOAL_W - ball.x;
        const sdz = targetGoalZ - ball.z;
        const sdist = Math.hypot(sdx, sdz) || 1;
        kickBall(state, p, (sdx / sdist) * 28, (sdz / sdist) * 28);
        p.kickU = 1;
        state.events.push({ type: 'shot', playerId: p.id });
      }
    } else if (!ball.holder) {
      // Loose ball: the nearest 1–2 per team press; the keeper reads
      // shots and dives; everyone else holds their zone.
      if (p.role === 'gk') {
        const gz = ownGoalZ(state, p.team);
        const shotAtMe = Math.hypot(ball.vx || 0, ball.vz || 0) > 6
          && Math.sign(ball.vz || 0) === Math.sign(gz - ball.z)
          && Math.abs(ball.z - gz) < 15
          && Math.abs(ball.x) < GOAL_W / 2 + 2;
        p.saveU = shotAtMe
          ? Math.min(1, (p.saveU || 0) + dt * 3)
          : Math.max(0, (p.saveU || 0) - dt * 2);
        if (shotAtMe) {
          // Dive: come off the line toward the ball, at a capped speed
          // that ramps with saveU (reaction time) — the keeper cannot
          // teleport across the mouth, so corner shots and tap-ins beat
          // them while central shots get saved. Catch radius 1.2 m is
          // an arm's reach: a ball 1 m from the line with the keeper
          // 2 m away scores (Law 8 kickoff test pins that).
          const ddx = clamp(ball.x, -GOAL_W / 2, GOAL_W / 2) - p.x;
          const ddz = ball.z - p.z;
          const dd = Math.hypot(ddx, ddz) || 1;
          const maxStep = 9 * (p.saveU || 0) * dt;
          const diveStep = Math.min(dd, maxStep);
          p.x += (ddx / dd) * diveStep;
          p.z += (ddz / dd) * diveStep;
          if (Math.hypot(ball.x - p.x, ball.z - p.z) < 1.2) {
            state.events.push({ type: 'save', playerId: p.id });
            // Parry it clear upfield (same as the close-range pickup).
            // saveU is NOT zeroed here — it decays over ~0.5 s, so the
            // dive pose lingers after the save instead of snapping off.
            kickBall(state, p, (rng() - 0.5) * 10, -Math.sign(ownGoalZ(state, p.team)) * 22);
          }
        } else {
          p.x += (clamp(ball.x, -4, 4) - p.x) * 2 * dt;
          p.z += (gz - p.z) * 2 * dt;
          if (Math.hypot(ball.x - p.x, ball.z - p.z) < 1.8) {
            ball.holder = p.id;
            // Keeper clears it upfield
            kickBall(state, p, (rng() - 0.5) * 10, -Math.sign(ownGoalZ(state, p.team)) * 22);
          }
        }
      } else if (pressByTeam[p.team].has(p.id)) {
        const t = pressTarget(state, p, pressByTeam[p.team].get(p.id));
        const dx = t.x - p.x;
        const dz = t.z - p.z;
        const td = Math.hypot(dx, dz) || 1;
        p.x += (dx / td) * 8.5 * dt;
        p.z += (dz / td) * 8.5 * dt;
        if (Math.hypot(ball.x - p.x, ball.z - p.z) < 1.6 && !checkOffside(state, p)) {
          ball.holder = p.id;
          state.lastTouch = p.team;
        }
      } else {
        holdZone(state, p, dt);
      }
    } else {
      // Opponent has the ball: the nearest 1–2 press and tackle; the
      // keeper holds the line; everyone else holds their zone.
      const holder = state.players.find((q) => q.id === ball.holder);
      if (!holder || holder.team === p.team) {
        holdZone(state, p, dt);
        p.x = clamp(p.x, -PITCH_W / 2 + 1, PITCH_W / 2 - 1);
        p.z = clamp(p.z, -PITCH_L / 2 + 1, PITCH_L / 2 - 1);
        continue;
      }
      if (p.role === 'gk') {
        const gz = ownGoalZ(state, p.team);
        p.x += (clamp(ball.x, -4, 4) - p.x) * 2 * dt;
        p.z += (gz - p.z) * 2 * dt;
      } else if (pressByTeam[p.team].has(p.id)) {
        const t = pressTarget(state, p, pressByTeam[p.team].get(p.id));
        const tdx = t.x - p.x;
        const tdz = t.z - p.z;
        if (Math.hypot(tdx, tdz) > 2) {
          const td = Math.hypot(tdx, tdz) || 1;
          p.x += (tdx / td) * 8 * dt;
          p.z += (tdz / td) * 8 * dt;
        }
      } else {
        holdZone(state, p, dt);
      }
      // Tackle range is measured to the CARRIER, not the ball: the ball
      // sits 0.65-0.9 m ahead of the carrier (dribble touches), so a
      // ball-measured range lets a tackler on the carrier's heels never
      // reach it (broke the Law 12 tackle tests).
      const tackleDist = Math.hypot(holder.x - p.x, holder.z - p.z);
      if (tackleDist < 1.4 && rng() < 0.012) attemptTackle(state, p, holder, rng);
    }
    p.x = clamp(p.x, -PITCH_W / 2 + 1, PITCH_W / 2 - 1);
    p.z = clamp(p.z, -PITCH_L / 2 + 1, PITCH_L / 2 - 1);
  }

  if (!ball.holder) {
    ball.x += ball.vx * dt;
    ball.z += ball.vz * dt;
    ball.vx *= 1 - 0.8 * dt;
    ball.vz *= 1 - 0.8 * dt;
    // Law 9/15: fully over the touchline = out — throw-in to the opponents
    // of the team that last touched it, from where it crossed.
    if (Math.abs(ball.x) > PITCH_W / 2 - 0.5) {
      const side = Math.sign(ball.x);
      setDeadball(state, 'throwin', other(state.lastTouch || 'blue'), side * (PITCH_W / 2), clamp(ball.z, -PITCH_L / 2 + 2, PITCH_L / 2 - 2));
      return;
    }
    // Law 9/16/17: over the goal line — goal, or goal kick / corner.
    if (Math.abs(ball.z) > PITCH_L / 2 - 0.5) {
      // goalSign: which goal line was crossed (+1 / -1).
      const goalSign = Math.sign(ball.z);
      if (Math.abs(ball.x) < GOAL_W / 2) {
        // Scorer = the team attacking this goal line (ends swap at half-time).
        scoreGoal(state, state.sides.blue === -goalSign ? 'blue' : 'red');
        return;
      }
      const defending = state.sides.blue === goalSign ? 'blue' : 'red';
      if ((state.lastTouch || 'blue') === defending) {
        // Defender touched it last: corner to the attackers (Law 17).
        setDeadball(state, 'corner', other(defending), ball.x, goalSign * (PITCH_L / 2), 1.6);
      } else {
        // Attacker touched it last: goal kick to the defenders (Law 16).
        setDeadball(state, 'goalkick', defending, ball.x, goalSign * (PITCH_L / 2), 1.6);
      }
      return;
    }
  }
}
