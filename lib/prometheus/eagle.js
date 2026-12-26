// lib/prometheus/eagle.js — the Prometheus eagle loop (Merlin,
// Dec 26 2026): you fly the eagle yourself to Prometheus, chained
// to the cliff; the eagle takes his liver; the liver regrows; it
// happens again, over and over — the myth as it is told, depicted
// plainly, not gory for its own sake. Pure state machine, testable;
// app/prometheus/page.jsx renders it in 3D.

export const CLIFF = { x: 0, y: 26, z: -30 }; // Prometheus chained here
export const LIVER_POS = { x: 0, y: 25.2, z: -28.6 };
export const EAGLE_START = { x: 34, y: 34, z: 26 };
export const STRIKE_RANGE = 7; // close enough to strike
export const REGROW_SECONDS = 18; // liver fully regrown (derived, ratify)
export const EAGLE_SPEED = 16;
export const EAGLE_BOOST_SPEED = 26;

export function createEagleState() {
  return {
    pos: { ...EAGLE_START },
    heading: Math.atan2(CLIFF.x - EAGLE_START.x, CLIFF.z - EAGLE_START.z),
    pitch: 0,
    phase: 'fly', // fly | strike | carry | regrow-wait (regrow runs in all)
    phaseTime: 0,
    liver: 1, // 0..1 regrown fraction; 1 = whole
    cycles: 0, // completed takings
    carrying: false,
  };
}

/**
 * input: {turn -1..1, pitch -1..1, thrust 0..1, strike bool}
 * Returns events: 'strike' | 'liver-taken' | 'liver-regrown' | 'too-far'
 */
export function stepEagle(state, input, dt) {
  const events = [];
  state.phaseTime += dt;

  // The liver regrows whenever it is not whole — the loop of the myth.
  if (state.liver < 1) {
    const before = state.liver;
    state.liver = Math.min(1, state.liver + dt / REGROW_SECONDS);
    if (before < 1 && state.liver >= 1) events.push('liver-regrown');
  }

  if (state.phase === 'strike') {
    // Swoop the last stretch to the liver, take it, climb away.
    const t = Math.min(1, state.phaseTime / 1.1);
    const from = state.strikeFrom || state.pos;
    state.pos = {
      x: from.x + (LIVER_POS.x - from.x) * t,
      y: from.y + (LIVER_POS.y - from.y) * t - Math.sin(t * Math.PI) * 1.2,
      z: from.z + (LIVER_POS.z - from.z) * t,
    };
    state.heading = Math.atan2(LIVER_POS.x - from.x, LIVER_POS.z - from.z);
    if (t >= 1) {
      state.liver = 0;
      state.carrying = true;
      state.cycles += 1;
      state.phase = 'carry';
      state.phaseTime = 0;
      events.push('liver-taken');
    }
    return events;
  }

  if (state.phase === 'carry') {
    // Climb and circle away with it; control returns after the climb.
    state.heading += dt * 0.55;
    state.pitch = Math.min(0.5, state.pitch + dt * 0.6);
    const sp = EAGLE_BOOST_SPEED;
    state.pos.x += Math.sin(state.heading) * Math.cos(state.pitch) * sp * dt;
    state.pos.y += Math.sin(state.pitch) * sp * dt;
    state.pos.z += Math.cos(state.heading) * Math.cos(state.pitch) * sp * dt;
    if (state.phaseTime > 2.4) {
      state.phase = 'fly';
      state.phaseTime = 0;
      state.carrying = false; // eaten on the wing; the liver regrows below
    }
    return events;
  }

  // Free flight — the user flies the eagle.
  state.heading += (input.turn || 0) * 1.5 * dt;
  state.pitch = Math.max(-0.85, Math.min(0.85,
    state.pitch + (input.pitch || 0) * 1.1 * dt));
  const thrust = Math.max(0, Math.min(1, input.thrust ?? 0.45));
  const sp = 6 + thrust * (EAGLE_BOOST_SPEED - 6);
  state.pos.x += Math.sin(state.heading) * Math.cos(state.pitch) * sp * dt;
  state.pos.y += Math.sin(state.pitch) * sp * dt;
  state.pos.z += Math.cos(state.heading) * Math.cos(state.pitch) * sp * dt;
  // Soft world: no barriers — the eagle banks back toward the cliff
  // only when very far, and the ground fire stays below.
  state.pos.y = Math.max(3, Math.min(90, state.pos.y));
  const dCliff = Math.hypot(state.pos.x - CLIFF.x, state.pos.z - CLIFF.z);
  if (dCliff > 190) {
    const home = Math.atan2(CLIFF.x - state.pos.x, CLIFF.z - state.pos.z);
    let dh = home - state.heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    state.heading += Math.max(-dt, Math.min(dt, dh));
  }

  if (input.strike) {
    const d = Math.hypot(
      state.pos.x - LIVER_POS.x,
      state.pos.y - LIVER_POS.y,
      state.pos.z - LIVER_POS.z,
    );
    if (d <= STRIKE_RANGE && state.liver >= 0.35) {
      state.phase = 'strike';
      state.phaseTime = 0;
      state.strikeFrom = { ...state.pos };
      events.push('strike');
    } else if (d > STRIKE_RANGE) {
      events.push('too-far');
    } else {
      events.push('not-regrown');
    }
  }
  return events;
}

export function distanceToPrometheus(state) {
  return Math.hypot(
    state.pos.x - LIVER_POS.x,
    state.pos.y - LIVER_POS.y,
    state.pos.z - LIVER_POS.z,
  );
}
