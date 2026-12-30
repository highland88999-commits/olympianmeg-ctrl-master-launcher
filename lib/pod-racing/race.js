/*
 * POD RACING — the race law (pure: no three, no DOM).
 *
 * Merlin Dec 29, 2026, footage of Tatooine Beggar's Canyon: one
 * giant pod filling the screen, a checkpoint counter, no race.
 * His order: 5 pods shrunken to size, a start line, ships take
 * damage points, blow up and respawn. Star Wars podracing logic
 * (Episode I / Racer): a grid start under countdown, laps through
 * course gates, boost that builds engine heat, repair that
 * sacrifices speed, collisions and wall strikes that damage the
 * pod until it blows — then back on the track at the last gate.
 *
 * This module owns the rules; app/star-wars/page.jsx owns the
 * driving (vehicles.js stepVehicle) and the rendering.
 */

/* The pod builder is ~6.9 m wide / ~9.8 m long at scale 1; the old
 * grid staged it at 1.2 (~11.8 m — the giant in Merlin's footage).
 * 0.6 shrinks it to size: ~4.1 m wide, ~5.9 m long, five of them
 * fit the canyon grid. */
export const POD_RACE_SCALE = 0.6;
export const POD_RACE_COUNT = 5;
export const POD_RACE_LAPS = 3;
export const POD_RACE_COUNTDOWN = 3; // number seconds, derived
/* Start cutscene (Merlin Dec 29 frame footage): aerial sweep of
 * the start straight and grandstand rows, low across the grid,
 * engines ahead ignite with the purple arc between them, then
 * 3-2-1-GO. Sweep+ignite run before the numbers. */
export const POD_CUTSCENE_SWEEP = 4; // seconds before numbers
export const POD_CUTSCENE_TOTAL = POD_CUTSCENE_SWEEP + POD_RACE_COUNTDOWN;
export const POD_FINISH_CUTSCENE = 4.5; // celebration orbit
export const POD_PLAYER_SLOT = 2; // middle of the grid

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Unit forward for a heading (walker convention: yaw 0 = -z). */
export function raceForward(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/**
 * The starting grid: five slots behind the start line, staggered
 * 2 - 1 - 2, player in the middle. start = { x, z, yaw } on the
 * line, yaw facing down the course.
 */
export function gridSlots(start) {
  const f = raceForward(start.yaw);
  const right = { x: -f.z, z: f.x };
  const layout = [
    { lat: -3.6, back: 6 },
    { lat: 3.6, back: 6 },
    { lat: 0, back: 12.5 },
    { lat: -3.6, back: 19 },
    { lat: 3.6, back: 19 },
  ];
  return layout.map((s, i) => ({
    index: i,
    x: start.x - f.x * s.back + right.x * s.lat,
    z: start.z - f.z * s.back + right.z * s.lat,
    yaw: start.yaw,
  }));
}

/**
 * Race gates from a mission: the checkpoints after the start,
 * the target, then the first checkpoint again as the start/finish
 * line each lap.
 */
export function raceGates(mission) {
  const cps = (mission && mission.checkpoints) || [];
  if (cps.length < 2) return [];
  const gates = cps.slice(1).map((c) => ({ ...c }));
  if (mission.target) gates.push({ ...mission.target });
  gates.push({ ...cps[0], label: 'Start / Finish' });
  return gates;
}

export function createRace({ gates, laps = POD_RACE_LAPS, racers }) {
  return {
    phase: 'countdown', // countdown | racing | finished
    countdown: POD_CUTSCENE_TOTAL,
    time: 0,
    laps,
    gates,
    racers: racers.map((r, i) => ({
      id: r.id,
      name: r.name || r.id,
      ai: !!r.ai,
      skill: r.skill == null ? 1 : r.skill,
      slot: i,
      lap: 1,
      gate: 0, // next gate index
      lastGate: -1,
      damage: 0, // points, 100 = blow up
      heat: 0, // 0..100, boost builds it
      blownT: 0, // >0 while wrecked, counting to respawn
      finished: false,
      place: 0,
      finishTime: 0,
      progress: 0,
    })),
  };
}

/** Damage points from a pod-on-pod hit at a closing speed (m/s). */
export function collisionDamage(closingSpeed) {
  if (closingSpeed < 3) return 0;
  return Math.min(34, (closingSpeed - 3) * 1.6);
}

/** Damage points from striking a wall/collider at speed. */
export function wallDamage(speed, deficit) {
  if (deficit < 0.08 || speed < 6) return 0;
  return Math.min(30, (speed - 6) * 0.9 + deficit * 14);
}

/**
 * Apply damage points. Returns 'blown' when the pod blows up
 * (once — a wreck takes no more damage until it respawns).
 */
export function damagePod(race, id, points) {
  const r = race.racers.find((e) => e.id === id);
  if (!r || r.blownT > 0 || r.finished || !(points > 0)) return null;
  r.damage = Math.min(100, r.damage + points);
  if (r.damage >= 100) {
    r.blownT = 3; // wreck burns, then respawn (derived)
    return 'blown';
  }
  return null;
}

/**
 * Boost / heat / repair systems for one pod, one frame.
 * Star Wars logic: boost is fast and cooks the engines; repair
 * fixes damage and dumps heat but sacrifices speed; a hurt pod
 * is a slower pod. Returns the speed scale for the drive step.
 */
export function stepPodSystems(racer, dt, input = {}) {
  const boost = !!input.boost && !input.repair && racer.heat < 100 && racer.blownT <= 0;
  if (boost) racer.heat = Math.min(100, racer.heat + 26 * dt);
  else if (!(input.boost && racer.heat >= 100)) {
    /* Holding boost at full heat keeps cooking — let go or blow. */
    racer.heat = Math.max(0, racer.heat - (input.repair ? 34 : 15) * dt);
  }
  if (input.repair && racer.blownT <= 0) {
    racer.damage = Math.max(0, racer.damage - 9 * dt);
  }
  let overheated = false;
  if (racer.heat >= 100 && racer.blownT <= 0) {
    overheated = true;
    racer.damage = Math.min(100, racer.damage + 7 * dt);
    if (racer.damage >= 100) racer.blownT = 3;
  }
  const hurtCap = 1 - racer.damage / 240;
  const scale = input.repair ? 0.42 : (boost ? 1.45 : 1) * hurtCap;
  return { scale, boost, overheated };
}

/**
 * AI driving input toward the racer's next gate: steer at the
 * gate (with a per-racer lane offset so five pods don't stack),
 * ease off for sharp turns, boost on straights while cool,
 * repair when badly hurt.
 */
export function aiInput(race, racer, pos) {
  const gate = race.gates[racer.gate];
  if (!gate || racer.blownT > 0 || racer.finished) {
    return { fwd: 0, turn: 0, boost: false, repair: false };
  }
  const lane = (racer.slot - POD_PLAYER_SLOT) * 2.2;
  const gx = gate.x + lane;
  const gz = gate.z + lane * 0.4;
  const desired = Math.atan2(-(gx - pos.x), -(gz - pos.z));
  const diff = wrap(desired - pos.yaw);
  const turn = clamp(-diff * 1.5, -1, 1);
  const align = Math.cos(diff);
  const repair = racer.damage > 62;
  const boost = !repair && align > 0.94 && racer.heat < 55;
  const fwd = clamp(0.35 + 0.65 * align, 0.15, 1) * racer.skill;
  return { fwd, turn, boost, repair };
}

/** Where a blown pod respawns: last gate passed, facing the next. */
export function respawnPose(race, racer, slots) {
  const next = race.gates[racer.gate];
  const at = racer.lastGate >= 0 ? race.gates[racer.lastGate] : slots[racer.slot];
  const yaw = next
    ? Math.atan2(-(next.x - at.x), -(next.z - at.z))
    : at.yaw || 0;
  return { x: at.x, z: at.z, yaw };
}

/**
 * Advance the race one frame. positions: Map/object id -> {x,z}.
 * Returns events: {type:'go'|'gate'|'lap'|'finish'|'respawn', id, ...}
 */
export function stepRace(race, dt, positions) {
  const events = [];
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = 'racing';
      events.push({ type: 'go' });
    }
    return events;
  }
  if (race.phase !== 'racing') return events;
  race.time += dt;
  const posOf = (id) => (positions instanceof Map ? positions.get(id) : positions[id]);

  for (const r of race.racers) {
    if (r.finished) continue;
    if (r.blownT > 0) {
      r.blownT -= dt;
      if (r.blownT <= 0) {
        r.blownT = 0;
        r.damage = 45; // patched, not pristine (derived)
        r.heat = 0;
        events.push({ type: 'respawn', id: r.id });
      }
      continue;
    }
    const p = posOf(r.id);
    const gate = race.gates[r.gate];
    if (p && gate) {
      const dist = Math.hypot(p.x - gate.x, p.z - gate.z);
      r.progress = (r.lap - 1) * race.gates.length + r.gate
        + clamp(1 - dist / 220, 0, 0.99);
      if (dist <= (gate.r || 7) + 2.5) {
        r.lastGate = r.gate;
        r.gate += 1;
        events.push({ type: 'gate', id: r.id, gate: r.lastGate, lap: r.lap });
        if (r.gate >= race.gates.length) {
          r.gate = 0;
          if (r.lap >= race.laps) {
            r.finished = true;
            r.finishTime = race.time;
            r.place = race.racers.filter((e) => e.finished).length;
            events.push({ type: 'finish', id: r.id, place: r.place });
          } else {
            r.lap += 1;
            events.push({ type: 'lap', id: r.id, lap: r.lap });
          }
        }
      }
    }
  }
  if (race.racers.every((r) => r.finished)) race.phase = 'finished';
  return events;
}

/** Standings, best first: finishers by place, then by progress. */
export function standings(race) {
  return [...race.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.place - b.place;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

export function racerPlace(race, id) {
  return standings(race).findIndex((r) => r.id === id) + 1;
}

/** Cutscene stage at an elapsed time since mounting the pod. */
export function cutsceneState(elapsed) {
  if (elapsed < 2.2) return { stage: 'sweep', banner: 'Beggar\'s Canyon — on the grid', ignite: 0, number: 0 };
  if (elapsed < POD_CUTSCENE_SWEEP) {
    return { stage: 'ignite', banner: 'Engines ignite', ignite: clamp((elapsed - 2.2) / 1.8, 0, 1), number: 0 };
  }
  if (elapsed < POD_CUTSCENE_TOTAL) {
    return { stage: 'countdown', banner: '', ignite: 1, number: Math.ceil(POD_CUTSCENE_TOTAL - elapsed) };
  }
  return { stage: 'go', banner: 'GO!', ignite: 1, number: 0 };
}

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

/**
 * Start cutscene camera: aerial over the grandstand rows down
 * the start straight, sweeping low across the five-pod grid,
 * settling behind the player pod for the numbers. start is the
 * start-line pose; groundY its terrain height.
 */
export function startCutsceneCamera(elapsed, start, groundY = 0) {
  const f = raceForward(start.yaw);
  const right = { x: -f.z, z: f.x };
  const at = (back, lat, up) => ({
    x: start.x - f.x * back + right.x * lat,
    y: groundY + up,
    z: start.z - f.z * back + right.z * lat,
  });
  const keys = [
    { t: 0, pos: at(55, -34, 30), look: at(0, 0, 1) },     // aerial, grandstands + straight
    { t: 2.2, pos: at(26, 16, 9), look: at(12, 0, 1.2) },  // sweep across the grid rows
    { t: 4, pos: at(24, -7, 3.2), look: at(6, 0, 1.4) },   // low: engines ahead, arc ignites
    { t: POD_CUTSCENE_TOTAL, pos: at(21, 0, 4.2), look: at(0, 0, 1.2) }, // behind player, GO
  ];
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (elapsed <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
  }
  const u = smooth((elapsed - a.t) / Math.max(0.001, b.t - a.t));
  return {
    x: lerp(a.pos.x, b.pos.x, u), y: lerp(a.pos.y, b.pos.y, u), z: lerp(a.pos.z, b.pos.z, u),
    lx: lerp(a.look.x, b.look.x, u), ly: lerp(a.look.y, b.look.y, u), lz: lerp(a.look.z, b.look.z, u),
  };
}

/** Finish celebration camera: slow orbit around the player pod. */
export function finishCutsceneCamera(t, pod, groundY = 0) {
  const ang = (pod.yaw || 0) + t * 0.55;
  return {
    x: pod.x + Math.sin(ang) * 13, y: groundY + 5 + Math.sin(t * 1.4) * 1.2,
    z: pod.z + Math.cos(ang) * 13,
    lx: pod.x, ly: groundY + 1.4, lz: pod.z,
  };
}
