'use client';

/* THE TRAINING GROUND (Merlin, Nov 28 ~16:58–17:00) — a standalone
 * pocket space OUTSIDE of all realms, entered through a summoned
 * portal and left through a Leave/exit that returns the user to
 * where they came from (the Land of the Dead's return pattern).
 *
 * SAFE: no enemies spawn here, no damage is taken except the
 * opt-in practice striker's soft hits — and even those can only
 * drop you to your feet at the door, never a death. The ground
 * grants nothing: it only practices rings the user already owns
 * and wears (the One Ring practices all its powers here).
 *
 * One ground, one set of dummies, feedback for every power:
 * damage numbers (Tyranny, Anvil, blade strikes), healing
 * (Mending), sense readings (Dawnlight, Oresight — the two
 * practice props), detection ranges (Shadowstep, Gondor
 * invisibility — the sentry's ring), and the soft practice
 * striker for the saves (Second Wind, Stoneward). */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import { createWalker, stepWalker, applyLook, walkerCamera } from '@/lib/world/walk-controls';
import { createKeyInput, attachDragLook } from '@/lib/world/walk-input';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { loadCampaign } from '../middle-earth/campaign.js';
import { activeAbilities, ringEffects, ringDef, senseReading, resolveIncomingHit } from '../middle-earth/rings.js';
import { equippedDamageForSlot, equippedWeaponEntry } from '../../lib/backpack/backpack.js';
import { getBackpackRecord } from '../../lib/backpack/store.js';
import { isDinoItem, dinoStateOf, DINO_STATE_OUT } from '../../lib/earth2/breeding.js';
import {
  resolveTrainingOrigin, returnRouteForTrainingOrigin,
  storeTrainingOrigin, clearTrainingOrigin,
  TRAINING_GROUND_RETURN_RADIUS,
} from '../../lib/training-ground/return.js';
import {
  createDummies, hitDummy, stepDummies, nearestDummyInRange,
  createStriker, strikerShouldHit, sentryDetectionRadius, sentrySeesPlayer,
  TRAINING_STRIKER_DMG, TRAINING_STRIKER_INTERVAL_MS, TRAINING_STRIKER_RANGE_M,
  TRAINING_PRACTICE_CHEST, TRAINING_DRAGON_ECHO,
} from './training.js';
import { vitalsDamage, vitalsHeal, vitalsNow, vitalsRespawn } from '@/lib/vitals/bridge';

/** The ground: a stone circle, r 30. The walker is clamped inside
 *  it — the pocket ends at its edge, and the Leave is the way out. */
const GROUND_R = 30;
const WALK_BOUND = 28.5;
/** Spawn: south of the dummies, facing north toward them. */
const SPAWN = { x: 0, z: 8, yaw: 0 };
/** The return disc: south, behind the spawn. */
const RETURN_DISC = { x: 0, z: 16 };
/** The practice striker's post. */
const STRIKER_POS = { x: 12, z: -2 };
/** The sentry dummy, with its detection ring on the ground. */
const SENTRY_POS = { x: -12, z: 6 };
/** The native blade number (Middle-earth) — the strike's base when
 *  no rated weapon is equipped. */
const BLADE_BASE_DMG = 34;
/** The dino's practice strike base — the Anvil multiplier is the
 *  real thing being practiced; the base is a practice number. */
const DINO_BASE_DMG = 20;

export default function TrainingGroundPage() {
  const router = useRouter();
  const mountRef = useRef(null);
  const joyRef = useRef({ fwd: 0, strafe: 0 });
  const [hud, setHud] = useState(null);
  const apiRef = useRef(null);
  const walkerRef = useRef(null);
  const discGraceUntilRef = useRef(0);

  useEffect(() => {
    /* the way home: the origin travels in ?from= and in
     * sessionStorage; the return consumes it (single-use). */
    const origin = resolveTrainingOrigin(window.location.search, window.sessionStorage);
    const home = returnRouteForTrainingOrigin(origin);
    storeTrainingOrigin(origin || home, window.sessionStorage);

    /* what the user brings in: their worn ring (campaign) and
     * their pack (weapon, dino). A ringless visitor still gets
     * the ground — the strike works bare, the senses stay quiet. */
    let campaign = null;
    let pack = null;
    try { campaign = loadCampaign(); } catch { campaign = null; }
    try { pack = getBackpackRecord(); } catch { pack = null; }
    const ringsState = campaign ? campaign.rings : null;
    const abilities = activeAbilities(ringsState);
    const fx = ringEffects(abilities);
    const worn = ringsState && ringsState.enabled && ringsState.activeId ? ringDef(ringsState.activeId) : null;
    // No local HP pool/max (Merlin Dec 21): universal vitals only.
    // fx.maxHpBonus no longer invents a local max — permanent health
    // upgrades raise the universal max.
    const hasDinoOut = (() => {
      try {
        const items = (pack && pack.items) || [];
        return items.some((it) => isDinoItem(it) && dinoStateOf(it) === DINO_STATE_OUT);
      } catch { return false; }
    })();
    const equipped = (() => {
      try { return equippedWeaponEntry(pack); } catch { return null; }
    })();

    const walker = createWalker({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw });
    walkerRef.current = walker;
    const joy = joyRef.current;
    const keys = createKeyInput();
    keys.attach();

    const dummiesRef = { current: createDummies() };
    const strikerRef = { current: createStriker() };
    const wardLastRef = { current: null };
    const secondWindUsedRef = { current: false };
    const leavingRef = { current: false };
    const logRef = { current: [] };
    const flashRef = {};
    const pushLog = (line) => {
      logRef.current = [...logRef.current.slice(-4), line];
    };
    if (worn) pushLog(`💍 Wearing ${worn.name} — ${worn.abilityLabel}. Practice away.`);
    else pushLog('No ring worn — wear a ring in Middle-earth to practice its power.');

    /* ---------- the scene ---------- */
    const mount = mountRef.current;
    if (!mount) return () => {};
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87a8c8);
    scene.fog = new THREE.Fog(0x87a8c8, 40, 90);
    // Drones follow the character in world — created here, after
    // the scene exists (they used to scene.add above its const:
    // TDZ throw on entry, sweep Dec 24 2026).
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group);
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xdfeaff, 0x5a5a48, 1.1));
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
    sun.position.set(20, 30, 10);
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(GROUND_R, 48),
      new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const curb = new THREE.Mesh(
      new THREE.TorusGeometry(GROUND_R - 0.15, 0.3, 8, 64),
      new THREE.MeshStandardMaterial({ color: 0x6a6f76, roughness: 0.9 }),
    );
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.15;
    scene.add(curb);

    /* the dummies: capsule body, head, red target ring. */
    const dummyMeshes = {};
    const dummyColliders = [];
    for (const d of dummiesRef.current) {
      const g = new THREE.Group();
      g.position.set(d.x, 0, d.z);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.8, emissive: 0xff3020, emissiveIntensity: 0 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 4, 12), bodyMat);
      body.position.y = 1.0;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8c49a, roughness: 0.8 }));
      head.position.y = 1.95;
      g.add(head);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: 0xd8322a, roughness: 0.6 }));
      ring.position.set(0, 1.15, 0.36);
      g.add(ring);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.15, 16), new THREE.MeshStandardMaterial({ color: 0x5a5a52, roughness: 0.9 }));
      base.position.y = 0.075;
      g.add(base);
      g.userData.bodyMat = bodyMat;
      scene.add(g);
      dummyMeshes[d.id] = g;
      flashRef[d.id] = 0;
      dummyColliders.push({ x: d.x, z: d.z, r: 0.6 });
    }

    /* the practice striker: a padded post, amber-capped. */
    const strikerGroup = new THREE.Group();
    strikerGroup.position.set(STRIKER_POS.x, 0, STRIKER_POS.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.8, 12), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.8 }));
    post.position.y = 0.9;
    strikerGroup.add(post);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffb03a, roughness: 0.6 }));
    pad.position.y = 2.0;
    strikerGroup.add(pad);
    scene.add(strikerGroup);

    /* the sentry: a taller dummy with its detection ring on the
     * ground — the ring's size IS the worn ring's answer. */
    const sentryGroup = new THREE.Group();
    sentryGroup.position.set(SENTRY_POS.x, 0, SENTRY_POS.z);
    const sentryBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.2, 4, 12), new THREE.MeshStandardMaterial({ color: 0x7a8a9a, roughness: 0.8 }));
    sentryBody.position.y = 1.2;
    sentryGroup.add(sentryBody);
    const sentryHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshStandardMaterial({ color: 0x9ab0c0, roughness: 0.8 }));
    sentryHead.position.y = 2.2;
    sentryGroup.add(sentryHead);
    scene.add(sentryGroup);
    const sentryRadius = sentryDetectionRadius({ shadowstep: abilities.includes('shadowstep'), invisible: abilities.includes('invisibility') });
    const sentryRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 48),
      new THREE.MeshBasicMaterial({ color: 0xd8b25c, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    );
    sentryRing.rotation.x = -Math.PI / 2;
    sentryRing.position.set(SENTRY_POS.x, 0.05, SENTRY_POS.z);
    if (sentryRadius != null) sentryRing.scale.set(sentryRadius, sentryRadius, 1);
    else sentryRing.visible = false;
    scene.add(sentryRing);

    /* the practice props: a chest for Oresight, a dragon echo for
     * Dawnlight. Props only — labelled as such, never real. */
    const chestProp = new THREE.Group();
    chestProp.position.set(TRAINING_PRACTICE_CHEST.x, 0, TRAINING_PRACTICE_CHEST.z);
    const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.7, metalness: 0.3 }));
    chestBox.position.y = 0.25;
    chestProp.add(chestBox);
    const chestLid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.6), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.5, metalness: 0.6 }));
    chestLid.position.y = 0.58;
    chestProp.add(chestLid);
    scene.add(chestProp);
    const echo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.6),
      new THREE.MeshStandardMaterial({ color: 0xff8c2a, emissive: 0xff8c2a, emissiveIntensity: 1.2, roughness: 0.4 }),
    );
    echo.position.set(TRAINING_DRAGON_ECHO.x, 1.4, TRAINING_DRAGON_ECHO.z);
    scene.add(echo);

    /* the return disc: teal, gold-rimmed, south behind the spawn. */
    const returnDisc = new THREE.Mesh(
      new THREE.CircleGeometry(TRAINING_GROUND_RETURN_RADIUS, 32),
      new THREE.MeshBasicMaterial({ color: 0x7fd8d0, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
    );
    returnDisc.rotation.x = -Math.PI / 2;
    returnDisc.position.set(RETURN_DISC.x, 0.06, RETURN_DISC.z);
    scene.add(returnDisc);
    const returnRim = new THREE.Mesh(
      new THREE.RingGeometry(TRAINING_GROUND_RETURN_RADIUS - 0.12, TRAINING_GROUND_RETURN_RADIUS, 32),
      new THREE.MeshBasicMaterial({ color: 0xc9a227, side: THREE.DoubleSide }),
    );
    returnRim.rotation.x = -Math.PI / 2;
    returnRim.position.set(RETURN_DISC.x, 0.07, RETURN_DISC.z);
    scene.add(returnRim);

    const colliders = [
      ...dummyColliders,
      { x: STRIKER_POS.x, z: STRIKER_POS.z, r: 0.7 },
      { x: SENTRY_POS.x, z: SENTRY_POS.z, r: 0.6 },
      { x: TRAINING_PRACTICE_CHEST.x, z: TRAINING_PRACTICE_CHEST.z, r: 0.6 },
      { x: TRAINING_DRAGON_ECHO.x, z: TRAINING_DRAGON_ECHO.z, r: 0.5 },
    ];

    /* ---------- actions ---------- */
    const leave = () => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      try { clearTrainingOrigin(window.sessionStorage); } catch { /* noop */ }
      router.push(home);
    };
    const strike = (kind) => {
      const d = nearestDummyInRange(dummiesRef.current, walker.pos.x, walker.pos.z);
      if (!d) { pushLog(kind === 'dino' ? 'No dummy in reach — step closer.' : 'No dummy in reach — step closer.'); syncHud(); return; }
      const base = kind === 'dino'
        ? DINO_BASE_DMG
        : (equippedDamageForSlot(equipped, 'melee') ?? BLADE_BASE_DMG);
      const mult = kind === 'dino' ? fx.companionDmgMult : fx.dmgDealtMult;
      const dmg = Math.max(1, Math.round(base * mult));
      const res = hitDummy(dummiesRef.current, d.id, dmg, Date.now());
      dummiesRef.current = res.dummies;
      flashRef[d.id] = 1;
      const multNote = mult > 1 ? ` × ${kind === 'dino' ? 'Anvil' : 'Tyranny'} ${mult}` : '';
      let line = `${d.name} ${res.text} (base ${base}${multNote})`;
      const after = res.dummies.find((x) => x.id === d.id);
      if (after && after.hp <= 0) {
        line += ' — down!';
        if (fx.healOnKill > 0) {
          vitalsHeal(fx.healOnKill); // universal heal
          line += ` Wraith +${fx.healOnKill} health.`;
        }
      }
      pushLog(line);
      syncHud();
    };
    const toggleStriker = () => {
      strikerRef.current = { ...strikerRef.current, active: !strikerRef.current.active };
      pushLog(strikerRef.current.active
        ? '🥊 The practice striker wakes — it hits softly (10 damage). Step away to stop it.'
        : '🥊 The practice striker rests.');
      syncHud();
    };
    apiRef.current = { strike, toggleStriker, leave };

    /* ---------- the HUD sync ---------- */
    function syncHud() {
      const distSentry = Math.hypot(walker.pos.x - SENTRY_POS.x, walker.pos.z - SENTRY_POS.z);
      const parts = [];
      if (fx.dragonSense) {
        const r = senseReading([{ x: TRAINING_DRAGON_ECHO.x, z: TRAINING_DRAGON_ECHO.z }], walker.pos.x, walker.pos.z);
        if (r) parts.push(`🐉 Dragon-sign: practice echo ${r.distM}m ${r.dir}`);
      }
      if (fx.chestSense) {
        const r = senseReading([{ x: TRAINING_PRACTICE_CHEST.x, z: TRAINING_PRACTICE_CHEST.z }], walker.pos.x, walker.pos.z);
        if (r) parts.push(`💍 Chest-sign: practice chest ${r.distM}m ${r.dir}`);
      }
      setHud({
        dummies: dummiesRef.current.map((x) => ({ id: x.id, name: x.name, hp: Math.round(x.hp), maxHp: x.maxHp })),
        log: [...logRef.current],
        strikerOn: strikerRef.current.active,
        sentrySees: sentrySeesPlayer(distSentry, sentryRadius),
        sentryRadius,
        senseLine: parts.join(' · '),
        wornName: worn ? worn.name : null,
        wornAbility: worn ? worn.abilityLabel : null,
        hasDino: hasDinoOut,
        homeLabel: home === '/middle-earth' ? 'Middle-earth' : home,
      });
    }

    /* ---------- the loop ---------- */
    let raf = 0;
    let last = performance.now();
    let hudAcc = 0;
    const detachLook = attachDragLook(renderer.domElement, {
      onLook: (dx, dy) => applyLook(walker, dx, dy),
    });
    const onResize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);
    const tick = (nowMs) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (nowMs - last) / 1000);
      last = nowMs;
      const fwd = (keys.state.fwd || 0) + joy.fwd;
      const strafe = (keys.state.strafe || 0) + joy.strafe;
      stepWalker(walker, { fwd, strafe, sprint: !!keys.state.sprint, jump: keys.consumeJump() }, dt, {
        speed: 10 * fx.moveSpeedMult,
        groundHeight: () => 0,
        colliders,
        bounds: { max: WALK_BOUND },
        snapY: true,
        eye: 1.6,
      });
      /* No local regen: universal vitals regen (root VitalsHud tick)
         owns recovery now, Mending included in spirit. */
      dummiesRef.current = stepDummies(dummiesRef.current, nowMs, dt);
      /* the striker: soft, telegraphed, and Foresight stretches
       * its interval — the wind-up you can feel. */
      const inRange = Math.hypot(walker.pos.x - STRIKER_POS.x, walker.pos.z - STRIKER_POS.z) <= TRAINING_STRIKER_RANGE_M;
      const interval = TRAINING_STRIKER_INTERVAL_MS * fx.foresight;
      const s = strikerShouldHit(strikerRef.current, nowMs, inRange, interval);
      if (s.hit) {
        strikerRef.current = s.striker;
        // Ring math decides block/Second Wind/damage against the
        // universal pool (hp+shield = effective life, shield first);
        // the damage itself lands on universal vitals only.
        const v0 = vitalsNow();
        const res = resolveIncomingHit({
          hp: v0.hp + v0.shield, maxHp: v0.maxHp + v0.maxShield, dmg: TRAINING_STRIKER_DMG,
          abilities, wardLastMs: wardLastRef.current,
          secondWindUsed: secondWindUsedRef.current, nowMs,
        });
        wardLastRef.current = res.wardLastMs;
        if (res.blocked) pushLog('⛰ Stoneward turns the striker’s blow aside.');
        else if (res.secondWind) {
          secondWindUsedRef.current = true;
          vitalsDamage(Math.max(0, v0.hp + v0.shield - 1)); // land at 1 HP
          pushLog('🌑 Second Wind holds you — 1 health left.');
        } else {
          if (res.dmg > 0) vitalsDamage(res.dmg);
          if (res.died) {
            /* the ground is safe: a fall only puts you back at the
             * door, whole — no death, no soul recorded. */
            vitalsRespawn();
            walker.pos.x = SPAWN.x;
            walker.pos.z = SPAWN.z;
            walker.yaw = SPAWN.yaw;
            pushLog('The striker drops you — you rise again at the door. The ground is safe.');
          } else if (res.dmg > 0) {
            pushLog(`🥊 The striker taps you — ${res.dmg}.`);
          }
        }
      }
      /* the return disc: stepping onto it is the way home. */
      if (Date.now() > discGraceUntilRef.current && Math.hypot(walker.pos.x - RETURN_DISC.x, walker.pos.z - RETURN_DISC.z) < TRAINING_GROUND_RETURN_RADIUS) {
        leave();
      }
      /* the echo bobs; hit dummies flash. */
      echo.position.y = 1.4 + Math.sin(nowMs / 600) * 0.2;
      echo.rotation.y = nowMs / 900;
      for (const id of Object.keys(flashRef)) {
        if (flashRef[id] > 0) {
          flashRef[id] = Math.max(0, flashRef[id] - dt * 2);
          const m = dummyMeshes[id];
          if (m) m.userData.bodyMat.emissiveIntensity = flashRef[id] * 0.9;
        }
      }
      const cam = walkerCamera(walker, { eye: 1.6 });
      camera.position.set(cam.x, cam.y, cam.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = walker.yaw;
      camera.rotation.x = walker.pitch;
      droneSwarm.update(dt, walker);
renderer.render(scene, camera);
      hudAcc += dt;
      if (hudAcc >= 0.5) { hudAcc = 0; syncHud(); }
    };
    syncHud();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      detachLook();
      keys.detach();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const GOLD = '#d8b25c';

  // Spawn persistence + return-to-base: resume where you left on
  // the ground; BASE is the door spawn. A restore on the return
  // disc gets a grace window so it never sends you home unseen.
  useWorldPersistence({
    key: 'training-ground', route: '/training-ground', label: 'Training Ground door',
    base: { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 },
    canReturn: () => !!walkerRef.current,
    getPose: () => {
      const w = walkerRef.current;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 };
    },
    setPose: (pose) => {
      const w = walkerRef.current;
      if (!w) return;
      w.pos.x = pose.x; w.pos.z = pose.z; w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      w.jumpY = 0; w.jumpV = 0; w.grounded = true;
      discGraceUntilRef.current = Date.now() + 3000;
    },
  });

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#87a8c8', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      {/* top band: worn ring, senses, sentry (HP is the root universal bars) */}
      <div style={{ position: 'absolute', top: 'max(0.75rem, env(safe-area-inset-top))', left: '0.75rem', right: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', pointerEvents: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: '#fff', fontWeight: 700, textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
            🎓 Training Ground
          </span>
          {hud && hud.wornName && (
            <span style={{ color: '#ffe9a8', fontSize: '0.85rem', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              💍 {hud.wornName} — {hud.wornAbility}
            </span>
          )}
          <OrbButton accent={GOLD} onClick={() => apiRef.current && apiRef.current.leave()}
            ariaLabel={`Leave the training ground — back to ${hud ? hud.homeLabel : 'Middle-earth'}`}
            style={{ pointerEvents: 'auto', marginLeft: 'auto' }}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>✕</span>
            <OrbLabel>LEAVE</OrbLabel>
          </OrbButton>
        </div>
        {hud && hud.senseLine && (
          <div style={{ color: '#fff', fontSize: '0.85rem', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>{hud.senseLine}</div>
        )}
        {hud && (
          <div style={{ color: '#fff', fontSize: '0.85rem', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
            {hud.sentryRadius == null
              ? '👁 Sentry: cannot see you — you are unseen.'
              : hud.sentrySees
                ? `👁 Sentry: SEES YOU (within ${hud.sentryRadius}m)`
                : `👁 Sentry: cannot see you (range ${hud.sentryRadius}m)`}
            {hud.strikerOn ? ' · 🥊 Striker awake' : ''}
          </div>
        )}
        {hud && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {hud.dummies.map((d) => (
              <span key={d.id} style={{ background: 'rgba(0,0,0,0.45)', color: d.hp <= 0 ? '#ff9a8a' : '#fff', borderRadius: '999px', padding: '0.15rem 0.55rem', fontSize: '0.8rem' }}>
                {d.name} {d.hp}
              </span>
            ))}
          </div>
        )}
      </div>
      {/* damage log */}
      {hud && hud.log.length > 0 && (
        <div style={{ position: 'absolute', left: '0.75rem', bottom: '11rem', maxWidth: 'min(22rem, 80vw)', display: 'flex', flexDirection: 'column', gap: '0.2rem', pointerEvents: 'none' }}>
          {hud.log.map((line, i) => (
            <div key={`${i}-${line}`} style={{ background: 'rgba(0,0,0,0.55)', color: '#fff', borderRadius: '0.5rem', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}>{line}</div>
          ))}
        </div>
      )}
      {/* controls: joystick left, strike orbs right */}
      <div style={{ position: 'absolute', left: '1rem', bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        <ControlsCore world="training-ground" accent={GOLD} onMove={(x, y) => { joyRef.current.strafe = x; joyRef.current.fwd = y; }} size={120}>
          <OrbButton accent={GOLD} size={56} onClick={() => apiRef.current && apiRef.current.strike('blade')}
            ariaLabel="Strike the nearest dummy">
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⚔️</span>
            <OrbLabel>STRIKE</OrbLabel>
          </OrbButton>
          {hud && hud.hasDino && (
            <OrbButton accent={GOLD} size={56} onClick={() => apiRef.current && apiRef.current.strike('dino')}
              ariaLabel="Dino strike the nearest dummy">
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🦕</span>
              <OrbLabel>DINO</OrbLabel>
            </OrbButton>
          )}
        </ControlsCore>
      </div>
      <div style={{ position: 'absolute', right: '1rem', bottom: 'max(1.5rem, env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
        <OrbButton accent={GOLD} size={56} active={!!(hud && hud.strikerOn)} onClick={() => apiRef.current && apiRef.current.toggleStriker()}
          ariaLabel={hud && hud.strikerOn ? 'Rest the practice striker' : 'Wake the practice striker'}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🥊</span>
          <OrbLabel>{hud && hud.strikerOn ? 'REST' : 'STRIKER'}</OrbLabel>
        </OrbButton>
      </div>
    </div>
  );
}
