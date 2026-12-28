/*
 * MIDDLE-EARTH — MORGOTH, the duel at the mountain's tip.
 *
 * Merlin, Nov 27: defeat CGI Morgoth in a lightsaber duel — a
 * lightsaber must be created to participate. He waits in the
 * volcano arena (volcano.js), at the far side from the door.
 *
 * THE GATE: the duel stays DORMANT until the player owns a
 * lightsaber (forged at the volcano forge). Dormant Morgoth is
 * a labelled figure, not a target: blade and bow pass over him
 * (the page checks state). With a saber, approaching within
 * 18 m wakes him — and entering the arena with a saber
 * auto-equips it, so the duel is fought with the blade.
 *
 * THE FIGHT (pure state machine, scene renders it):
 *   HP 800 (provisional). His red saber slashes are TELEGRAPHED
 *   — he raises the blade (0.9 s), then the slash lands: 20
 *   damage inside 3.2 m of him. From phase 2 he also casts a
 *   dark ring blast the Saruman way: a circle blooms at the
 *   player's feet (position snapshotted at cast), 1.1 s to move,
 *   then the burst: 18 damage inside 4 m.
 *   Phase 1 (>66%): a slash every 2.6 s.
 *   Phase 2 (33-66%): a slash every 2.2 s, a blast every 5 s.
 *   Phase 3 (<33%): a slash every 1.8 s, a blast every 3.6 s.
 * Invisibility (the Gondor ring): he will not wake for an
 * unseen player and casts nothing new while the player is
 * unseen — the duel is a duel, and an invisible hunter is
 * not a duellist. Pending slashes/blasts still resolve by
 * position, as Saruman's do.
 * Death opens the lava lake: the sacrifice prompt (page.jsx).
 */
import { recordSoulArrival } from '../../lib/land-of-the-dead/souls.js';

export const MORGOTH_POS = { x: 1200, z: 126 }; // arena far side, facing the door
export const MORGOTH_MAX_HP = 800;
export const MORGOTH_WAKE_DIST = 18;
export const MORGOTH_SLASH = { dmg: 20, range: 3.2, telegraph: 0.9 };
export const MORGOTH_BLAST = { dmg: 18, radius: 4, telegraph: 1.1 };

export function morgothPhase(hp) {
  if (hp <= 0) return 0;
  const f = hp / MORGOTH_MAX_HP;
  return f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
}

const PHASE_SLASH = { 1: 2.6, 2: 2.2, 3: 1.8 };
const PHASE_BLAST = { 1: Infinity, 2: 5, 3: 3.6 };

export function createMorgoth(x, z, hasLightsaber) {
  return {
    isMorgoth: true,
    x: x != null ? x : MORGOTH_POS.x,
    z: z != null ? z : MORGOTH_POS.z,
    yaw: Math.PI, // faces the door, toward the entering hunter
    hp: MORGOTH_MAX_HP, maxHp: MORGOTH_MAX_HP,
    state: hasLightsaber ? 'ready' : 'dormant', // dormant | ready | combat | dead
    stats: { scale: 1.35 },
    slashT: 1.2,
    blastT: 2.5,
    pending: [], // { kind: 'slash' | 'blast', x, z, t }
    flashT: 0, deathT: 0,
  };
}

/**
 * Advance Morgoth. player = { x, z, alive, invisible }.
 * Events: {type:'woke'} | {type:'slashTelegraph'} | {type:'telegraph', x, z, r} |
 * {type:'burst', x, z, r} | {type:'hitPlayer', dmg} | {type:'phase', phase} | {type:'died'}.
 */
export function stepMorgoth(morgoth, dt, player) {
  const events = [];
  if (morgoth.state === 'dead') { morgoth.deathT += dt; return events; }
  if (morgoth.flashT > 0) morgoth.flashT -= dt;
  /* Ring powers (rings.js): foresight stretches the slash and
   * blast intervals and their telegraphs; shadowstep halves the
   * range at which Morgoth wakes. Both default to 1 — no ring,
   * no change. */
  const foresight = player.foresight != null && player.foresight > 0 ? player.foresight : 1;
  const sightMult = player.sightMult != null && player.sightMult > 0 ? player.sightMult : 1;
  const dist = Math.hypot(player.x - morgoth.x, player.z - morgoth.z);
  const unseen = !!player.invisible;
  if (morgoth.state === 'ready' && player.alive && !unseen && dist <= MORGOTH_WAKE_DIST * sightMult) {
    morgoth.state = 'combat';
    morgoth.slashT = 1.2;
    morgoth.blastT = 2.5;
    events.push({ type: 'woke' });
  }
  if (morgoth.state !== 'combat') return events;
  morgoth.yaw = Math.atan2(player.x - morgoth.x, player.z - morgoth.z);

  const phase = morgothPhase(morgoth.hp);
  if (!unseen && player.alive) {
    morgoth.slashT -= dt;
    if (morgoth.slashT <= 0 && dist <= MORGOTH_SLASH.range + 0.6) {
      morgoth.slashT = PHASE_SLASH[phase] * foresight;
      morgoth.pending.push({ kind: 'slash', t: MORGOTH_SLASH.telegraph * foresight });
      events.push({ type: 'slashTelegraph' });
    }
    const blastEvery = PHASE_BLAST[phase];
    if (Number.isFinite(blastEvery)) {
      morgoth.blastT -= dt;
      if (morgoth.blastT <= 0) {
        morgoth.blastT = blastEvery * foresight;
        morgoth.pending.push({ kind: 'blast', x: player.x, z: player.z, t: MORGOTH_BLAST.telegraph * foresight });
        events.push({ type: 'telegraph', x: player.x, z: player.z, r: MORGOTH_BLAST.radius });
      }
    }
  }
  for (let i = morgoth.pending.length - 1; i >= 0; i--) {
    const p = morgoth.pending[i];
    p.t -= dt;
    if (p.t > 0) continue;
    morgoth.pending.splice(i, 1);
    if (p.kind === 'slash') {
      const d = Math.hypot(player.x - morgoth.x, player.z - morgoth.z);
      if (player.alive && d <= MORGOTH_SLASH.range) {
        events.push({ type: 'hitPlayer', dmg: MORGOTH_SLASH.dmg });
      }
      continue;
    }
    events.push({ type: 'burst', x: p.x, z: p.z, r: MORGOTH_BLAST.radius });
    if (player.alive && Math.hypot(player.x - p.x, player.z - p.z) <= MORGOTH_BLAST.radius) {
      events.push({ type: 'hitPlayer', dmg: MORGOTH_BLAST.dmg });
    }
  }
  return events;
}

/** Damage Morgoth (saber route here from the page). */
export function damageMorgoth(morgoth, dmg) {
  if (!morgoth || morgoth.state !== 'combat') return [];
  const before = morgothPhase(morgoth.hp);
  morgoth.hp -= dmg;
  morgoth.flashT = 0.18;
  const events = [];
  if (morgoth.hp <= 0) {
    morgoth.hp = 0;
    morgoth.state = 'dead';
    morgoth.deathT = 0;
    morgoth.pending = [];
    // The Land of the Dead (Merlin, Nov 16 ~04:17): Morgoth's
    // fall arrives there too — additive only, the sacrifice
    // prompt the page drives off the 'died' event is untouched.
    recordSoulArrival({ kind: 'boss', name: 'Morgoth', origin: 'middle-earth', diedAt: Date.now() });
    events.push({ type: 'died' });
    return events;
  }
  const after = morgothPhase(morgoth.hp);
  if (after !== before) events.push({ type: 'phase', phase: after });
  return events;
}

/* ---------------- scene layer ----------------
 * A towering dark figure: black plate, horned helm, a red
 * saber that sleeps in his hand until he wakes — then it
 * ignites. No foundry model exists for him; this procedural
 * figure IS his model. */

export function buildMorgothFigure(R) {
  const g = new R.Group();
  g.name = 'morgoth';
  const body = new R.Group();
  g.add(body);
  const plate = new R.MeshStandardMaterial({ color: 0x14141a, flatShading: true, roughness: 0.45, metalness: 0.6 });
  const dark = new R.MeshStandardMaterial({ color: 0x0a0a0e, flatShading: true, roughness: 0.7, metalness: 0.4 });
  const bone = new R.MeshStandardMaterial({ color: 0xd8d2c4, flatShading: true, roughness: 1 });
  const ember = new R.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1808, emissiveIntensity: 1.4, flatShading: true });

  const skirt = new R.Mesh(new R.CylinderGeometry(0.5, 0.95, 1.7, 10), plate);
  skirt.position.y = 0.85;
  body.add(skirt);
  const torso = new R.Mesh(new R.CylinderGeometry(0.44, 0.56, 0.8, 10), plate);
  torso.position.y = 2.05;
  body.add(torso);
  const chest = new R.Mesh(new R.BoxGeometry(0.9, 0.5, 0.5), dark);
  chest.position.set(0, 2.1, 0.12);
  body.add(chest);
  // pauldrons — spiked
  for (const side of [-1, 1]) {
    const paul = new R.Mesh(new R.SphereGeometry(0.3, 8, 6), plate);
    paul.position.set(side * 0.62, 2.35, 0);
    paul.scale.y = 0.7;
    body.add(paul);
    const spike = new R.Mesh(new R.ConeGeometry(0.09, 0.4, 6), bone);
    spike.position.set(side * 0.62, 2.7, 0);
    body.add(spike);
  }
  // horned helm
  const helm = new R.Mesh(new R.SphereGeometry(0.26, 10, 8), dark);
  helm.position.y = 2.68;
  body.add(helm);
  for (const side of [-1, 1]) {
    const horn = new R.Mesh(new R.ConeGeometry(0.09, 0.62, 6), bone);
    horn.position.set(side * 0.34, 2.82, 0);
    horn.rotation.z = side * -0.7;
    body.add(horn);
  }
  const eyeL = new R.Mesh(new R.SphereGeometry(0.035, 6, 4), ember);
  eyeL.position.set(-0.09, 2.7, 0.22);
  body.add(eyeL);
  const eyeR = new R.Mesh(new R.SphereGeometry(0.035, 6, 4), ember);
  eyeR.position.set(0.09, 2.7, 0.22);
  body.add(eyeR);
  for (const side of [-1, 1]) {
    const arm = new R.Mesh(new R.CylinderGeometry(0.09, 0.11, 0.95, 6), plate);
    arm.position.set(side * 0.56, 1.95, 0.02);
    arm.rotation.z = side * 0.15;
    body.add(arm);
  }
  // the red saber, in his right hand — unlit until he wakes
  const saber = new R.Group();
  saber.position.set(-0.62, 1.5, 0.14);
  const hilt = new R.Mesh(new R.CylinderGeometry(0.04, 0.045, 0.32, 8), dark);
  hilt.position.y = 0.16;
  saber.add(hilt);
  const bladeMat = new R.MeshStandardMaterial({
    color: 0xffd0c8, emissive: 0xff1808, emissiveIntensity: 0.15,
    transparent: true, opacity: 0.25, roughness: 0.2,
  });
  const blade = new R.Mesh(new R.CylinderGeometry(0.028, 0.028, 1.15, 8), bladeMat);
  blade.position.y = 0.9;
  saber.add(blade);
  body.add(saber);

  const shadow = new R.Mesh(
    new R.CircleGeometry(0.85, 20),
    new R.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

  function update(t, dt, morgoth) {
    if (morgoth.state === 'dead') {
      const k = Math.min(1, morgoth.deathT / 0.9);
      g.rotation.x = -k * (Math.PI / 2) * 0.9;
      if (morgoth.deathT > 1.8) {
        const fade = Math.max(0, 1 - (morgoth.deathT - 1.8) / 1.2);
        g.traverse((o) => { if (o.isMesh && o.material) { o.material.transparent = fade < 1; o.material.opacity = fade; } });
      }
      return;
    }
    body.position.y = Math.abs(Math.sin(t * 0.8)) * 0.015; // lift-only (Dec 28 floor law)
    // the saber ignites when he wakes
    const lit = morgoth.state === 'combat';
    bladeMat.emissiveIntensity = lit ? 2.4 : 0.15;
    bladeMat.opacity = lit ? 1 : 0.25;
    if (morgoth.flashT > 0) {
      const f = Math.min(1, morgoth.flashT / 0.18);
      plate.emissive.setRGB(0.4 * f, 0.05 * f, 0.05 * f);
    } else {
      plate.emissive.setRGB(0, 0, 0);
    }
    if (morgoth.state === 'combat') saber.rotation.x = Math.sin(t * 2.2) * 0.1;
  }
  return { group: g, update };
}
