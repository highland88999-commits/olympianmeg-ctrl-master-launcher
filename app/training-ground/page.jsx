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
 * Dec 26 2026 (Merlin: "/training-grounds needs a wrap and
 * training should be for each fighting and weapons style/type?"):
 * the whole ground now wears the training-ground wrap pack (sky,
 * ground, curb, pillars, dummies, striker, sentry, props, return
 * disc, HUD panels, title letters, orb faces — mirrored, glowing
 * with itself), and every fighting/weapon style can be drilled
 * on the dummies (lib/training-ground/styles.js): martial arts
 * combos, blade, saber + Force, axe, blunt, spear, wizard staff
 * elemental orbs, cane, bow, firearm, built-in weapon. Each
 * drill cycles that style's real form register, ranged styles
 * shoot a visible projectile with distance falloff, and per-style
 * progress (hits, best streak, mastery) is kept on the device.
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
import { equippedWeaponEntry } from '../../lib/backpack/backpack.js';
import { getBackpackRecord } from '../../lib/backpack/store.js';
import { isDinoItem, dinoStateOf, DINO_STATE_OUT } from '../../lib/earth2/breeding.js';
import {
  resolveTrainingOrigin, returnRouteForTrainingOrigin,
  storeTrainingOrigin, clearTrainingOrigin,
  TRAINING_GROUND_RETURN_RADIUS,
} from '../../lib/training-ground/return.js';
import {
  TRAINING_STYLES, styleById, formsForStyle, formLabel, styleRangeM,
  drillDamage, createStyleProgress, recordStyleHit, styleMastered,
  TRAINING_MASTERY_HITS,
} from '../../lib/training-ground/styles.js';
import {
  createDummies, hitDummy, stepDummies,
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
/** The dino's practice strike base — the Anvil multiplier is the
 *  real thing being practiced; the base is a practice number. */
const DINO_BASE_DMG = 20;
/** Landed hits inside this window keep the combo streak alive
 *  (the martial-arts combo window). */
const STREAK_WINDOW_MS = 2500;
const PROGRESS_KEY = 'training-ground-style-progress-v1';

/** The training-ground wrap pack, mirrored on every surface. */
const WRAPS = Object.freeze({
  background: '/textures/worlds-seasonal-play/training-ground-background.jpg',
  hero: '/textures/worlds-seasonal-play/training-ground-hero.jpg',
  letter: '/textures/worlds-seasonal-play/training-ground-letter.jpg',
  orbs: '/textures/worlds-seasonal-play/training-ground-orbs.jpg',
  panel: '/textures/worlds-seasonal-play/training-ground-panel.jpg',
});
const letterStyle = {
  backgroundImage: `url(${WRAPS.letter})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  filter: 'drop-shadow(0 0 8px rgba(216,178,92,0.5))',
};
const panelStyle = {
  backgroundImage: `linear-gradient(rgba(10,8,4,0.72), rgba(10,8,4,0.72)), url(${WRAPS.panel})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    if (raw && typeof raw === 'object') return { ...createStyleProgress(), ...raw };
  } catch { /* fresh progress */ }
  return createStyleProgress();
}

export default function TrainingGroundPage() {
  const router = useRouter();
  const mountRef = useRef(null);
  const joyRef = useRef({ fwd: 0, strafe: 0 });
  const [hud, setHud] = useState(null);
  const [styleId, setStyleId] = useState('martial');
  const [progress, setProgress] = useState(null);
  const apiRef = useRef(null);
  const walkerRef = useRef(null);
  const discGraceUntilRef = useRef(0);
  const styleRef = useRef('martial');
  const progressRef = useRef(createStyleProgress());

  useEffect(() => {
    const loaded = loadProgress();
    progressRef.current = loaded;
    setProgress(loaded);
  }, []);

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
    const streakRef = { current: { styleId: null, count: 0, lastMs: 0, formIdx: 0 } };
    const pushLog = (line) => {
      logRef.current = [...logRef.current.slice(-4), line];
    };
    if (worn) pushLog(`💍 Wearing ${worn.name} — ${worn.abilityLabel}. Practice away.`);
    else pushLog('No ring worn — wear a ring in Middle-earth to practice its power.');
    pushLog('Pick a style above, step to a dummy, and drill. Ranged styles shoot from anywhere on the ground.');

    /* ---------- the scene ---------- */
    const mount = mountRef.current;
    if (!mount) return () => {};
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a3550);
    scene.fog = new THREE.Fog(0x2a3550, 46, 110);
    // Drones follow the character in world — created here, after
    // the scene exists (they used to scene.add above its const:
    // TDZ throw on entry, sweep Dec 24 2026).
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group);
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 260);
    scene.add(new THREE.HemisphereLight(0xdfeaff, 0x5a5a48, 1.15));
    scene.add(new THREE.AmbientLight(0xffffff, 0.32));
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.9);
    sun.position.set(20, 30, 10);
    scene.add(sun);

    // Wrap materials: catalog graphic mirrored in every edge, the
    // same graphic as emissive map so it glows with itself.
    const texCache = new Map();
    const disposables = [];
    function wrapTex(file, rx, ry) {
      if (!texCache.has(file)) {
        const tex = new THREE.TextureLoader().load(file);
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        texCache.set(file, tex);
        disposables.push(tex);
      }
      const tex = texCache.get(file).clone();
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.needsUpdate = true;
      disposables.push(tex);
      return tex;
    }
    function mat(file, rx = 1, ry = 1, opts = {}) {
      const map = wrapTex(file, rx, ry);
      const m = new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: opts.emissive ?? 0xffffff,
        emissiveIntensity: opts.glow ?? 0.3,
        color: opts.color ?? 0xffffff,
        roughness: opts.roughness ?? 0.74,
        metalness: opts.metalness ?? 0.12,
        transparent: !!opts.transparent,
        opacity: opts.opacity ?? 1,
        side: opts.side ?? THREE.FrontSide,
      });
      disposables.push(m);
      return m;
    }
    function mesh(geo, material, x = 0, y = 0, z = 0) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      disposables.push(geo);
      scene.add(m);
      return m;
    }

    // Sky dome in the background wrap.
    const dome = mesh(
      new THREE.SphereGeometry(120, 32, 20),
      new THREE.MeshBasicMaterial({ map: wrapTex(WRAPS.background, 4, 2), side: THREE.BackSide, color: 0xa8b6d8 }),
    );
    disposables.push(dome.material);

    const ground = mesh(
      new THREE.CircleGeometry(GROUND_R, 56),
      mat(WRAPS.background, 8, 8, { glow: 0.22 }),
    );
    ground.rotation.x = -Math.PI / 2;
    const curb = mesh(
      new THREE.TorusGeometry(GROUND_R - 0.15, 0.32, 10, 72),
      mat(WRAPS.panel, 24, 1, { glow: 0.4 }),
      0, 0.16, 0,
    );
    curb.rotation.x = Math.PI / 2;
    // Centre medallion the drills turn around.
    const medallion = mesh(
      new THREE.CircleGeometry(3.2, 40),
      mat(WRAPS.hero, 2, 2, { glow: 0.45 }),
      0, 0.03, -2,
    );
    medallion.rotation.x = -Math.PI / 2;
    const medallionRing = mesh(
      new THREE.TorusGeometry(3.2, 0.09, 8, 56),
      mat(WRAPS.orbs, 16, 1, { glow: 0.65 }),
      0, 0.06, -2,
    );
    medallionRing.rotation.x = Math.PI / 2;

    // Standing pillars around the circle — one per style drilled,
    // each capped with a wrapped orb.
    TRAINING_STYLES.forEach((s, i) => {
      const a = (i / TRAINING_STYLES.length) * Math.PI * 2 + Math.PI / TRAINING_STYLES.length;
      const x = Math.cos(a) * (GROUND_R - 2.2);
      const z = Math.sin(a) * (GROUND_R - 2.2);
      mesh(new THREE.CylinderGeometry(0.42, 0.55, 4.6, 10), mat(WRAPS.panel, 2, 3, { glow: 0.32 }), x, 2.3, z);
      mesh(new THREE.SphereGeometry(0.62, 20, 14), mat(WRAPS.orbs, 1, 1, { glow: 0.7 }), x, 5.15, z);
      mesh(new THREE.CylinderGeometry(0.8, 0.95, 0.35, 10), mat(WRAPS.hero, 2, 1, { glow: 0.3 }), x, 0.18, z);
    });

    /* the dummies: capsule body, head, red target ring — wrapped. */
    const dummyMeshes = {};
    const dummyColliders = [];
    for (const d of dummiesRef.current) {
      const g = new THREE.Group();
      g.position.set(d.x, 0, d.z);
      const bodyMat = mat(WRAPS.hero, 2, 2, { glow: 0.3 });
      bodyMat.emissive = new THREE.Color(0xff3020);
      bodyMat.emissiveIntensity = 0;
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 4, 12), bodyMat);
      body.position.y = 1.0;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat(WRAPS.orbs, 1, 1, { glow: 0.4 }));
      head.position.y = 1.95;
      g.add(head);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.05, 8, 24),
        mat(WRAPS.orbs, 6, 1, { glow: 0.8, color: 0xd8322a, emissive: 0xd8322a }),
      );
      ring.position.set(0, 1.15, 0.36);
      g.add(ring);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.15, 16), mat(WRAPS.panel, 2, 1, { glow: 0.3 }));
      base.position.y = 0.075;
      g.add(base);
      disposables.push(body.geometry, head.geometry, ring.geometry, base.geometry);
      g.userData.bodyMat = bodyMat;
      scene.add(g);
      dummyMeshes[d.id] = g;
      flashRef[d.id] = 0;
      dummyColliders.push({ x: d.x, z: d.z, r: 0.6 });
    }

    /* the practice striker: a padded post, amber-capped, wrapped. */
    const strikerGroup = new THREE.Group();
    strikerGroup.position.set(STRIKER_POS.x, 0, STRIKER_POS.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.8, 12), mat(WRAPS.panel, 2, 2, { glow: 0.32 }));
    post.position.y = 0.9;
    strikerGroup.add(post);
    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      mat(WRAPS.orbs, 1, 1, { glow: 0.75, color: 0xffb03a, emissive: 0xffb03a }),
    );
    pad.position.y = 2.0;
    strikerGroup.add(pad);
    disposables.push(post.geometry, pad.geometry);
    scene.add(strikerGroup);

    /* the sentry: a taller dummy with its detection ring on the
     * ground — the ring's size IS the worn ring's answer. */
    const sentryGroup = new THREE.Group();
    sentryGroup.position.set(SENTRY_POS.x, 0, SENTRY_POS.z);
    const sentryBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.2, 4, 12), mat(WRAPS.panel, 2, 2, { glow: 0.34, color: 0x9ab0c0 }));
    sentryBody.position.y = 1.2;
    sentryGroup.add(sentryBody);
    const sentryHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(WRAPS.hero, 1, 1, { glow: 0.45 }));
    sentryHead.position.y = 2.2;
    sentryGroup.add(sentryHead);
    disposables.push(sentryBody.geometry, sentryHead.geometry);
    scene.add(sentryGroup);
    const sentryRadius = sentryDetectionRadius({ shadowstep: abilities.includes('shadowstep'), invisible: abilities.includes('invisibility') });
    const sentryRing = mesh(
      new THREE.RingGeometry(0.94, 1, 56),
      mat(WRAPS.orbs, 18, 1, { glow: 0.8, color: 0xd8b25c, emissive: 0xd8b25c, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
      SENTRY_POS.x, 0.05, SENTRY_POS.z,
    );
    sentryRing.rotation.x = -Math.PI / 2;
    if (sentryRadius != null) sentryRing.scale.set(sentryRadius, sentryRadius, 1);
    else sentryRing.visible = false;

    /* the practice props: a chest for Oresight, a dragon echo for
     * Dawnlight. Props only — labelled as such, never real. */
    const chestProp = new THREE.Group();
    chestProp.position.set(TRAINING_PRACTICE_CHEST.x, 0, TRAINING_PRACTICE_CHEST.z);
    const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), mat(WRAPS.panel, 1, 1, { glow: 0.35 }));
    chestBox.position.y = 0.25;
    chestProp.add(chestBox);
    const chestLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.18, 0.6),
      mat(WRAPS.orbs, 1, 1, { glow: 0.6, color: 0xc9a227, emissive: 0xc9a227 }),
    );
    chestLid.position.y = 0.58;
    chestProp.add(chestLid);
    disposables.push(chestBox.geometry, chestLid.geometry);
    scene.add(chestProp);
    const echo = mesh(
      new THREE.OctahedronGeometry(0.6),
      mat(WRAPS.hero, 1, 1, { glow: 0.95, color: 0xff8c2a, emissive: 0xff8c2a }),
      TRAINING_DRAGON_ECHO.x, 1.4, TRAINING_DRAGON_ECHO.z,
    );

    /* the return disc: wrapped, gold-rimmed, south behind spawn. */
    const returnDisc = mesh(
      new THREE.CircleGeometry(TRAINING_GROUND_RETURN_RADIUS, 36),
      mat(WRAPS.orbs, 2, 2, { glow: 0.65, color: 0x7fd8d0, emissive: 0x2a8a80, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
      RETURN_DISC.x, 0.06, RETURN_DISC.z,
    );
    returnDisc.rotation.x = -Math.PI / 2;
    const returnRim = mesh(
      new THREE.RingGeometry(TRAINING_GROUND_RETURN_RADIUS - 0.12, TRAINING_GROUND_RETURN_RADIUS, 36),
      mat(WRAPS.panel, 10, 1, { glow: 0.7, color: 0xc9a227, emissive: 0xc9a227, side: THREE.DoubleSide }),
      RETURN_DISC.x, 0.07, RETURN_DISC.z,
    );
    returnRim.rotation.x = -Math.PI / 2;

    // Ranged drill projectiles: pooled glowing shots (bullets,
    // arrows, elemental orbs) that fly walker -> dummy.
    const projectiles = [];
    for (let i = 0; i < 8; i++) {
      const m = mesh(
        new THREE.SphereGeometry(0.14, 14, 10),
        mat(WRAPS.orbs, 1, 1, { glow: 1.0 }),
      );
      m.visible = false;
      projectiles.push({ mesh: m, active: false, t: 0, dur: 0.25, from: null, to: null, land: null });
    }
    function fireProjectile(to, color, big, land) {
      const p = projectiles.find((x) => !x.active) || projectiles[0];
      p.active = true;
      p.t = 0;
      p.from = { x: walker.pos.x, y: 1.5, z: walker.pos.z };
      p.to = { x: to.x, y: 1.15, z: to.z };
      p.dur = Math.max(0.12, Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z) / 42);
      p.land = land;
      p.mesh.visible = true;
      p.mesh.scale.setScalar(big ? 2.6 : 1);
      p.mesh.material.color = new THREE.Color(color);
      p.mesh.material.emissive = new THREE.Color(color);
      p.mesh.position.set(p.from.x, p.from.y, p.from.z);
    }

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
    const nearestDummy = (rangeM) => {
      let best = null;
      let bestD = rangeM;
      for (const d of dummiesRef.current) {
        const dist = Math.hypot(d.x - walker.pos.x, d.z - walker.pos.z);
        if (dist <= bestD) { best = d; bestD = dist; }
      }
      return best ? { dummy: best, dist: bestD } : null;
    };
    const landHit = (dummy, dmg, line) => {
      const res = hitDummy(dummiesRef.current, dummy.id, dmg, Date.now());
      dummiesRef.current = res.dummies;
      flashRef[dummy.id] = 1;
      let out = `${dummy.name} ${res.text} — ${line}`;
      const after = res.dummies.find((x) => x.id === dummy.id);
      if (after && after.hp <= 0) {
        out += ' — down!';
        if (fx.healOnKill > 0) {
          vitalsHeal(fx.healOnKill); // universal heal
          out += ` Wraith +${fx.healOnKill} health.`;
        }
      }
      pushLog(out);
      syncHud();
    };
    const strike = (kind) => {
      if (kind === 'dino') {
        const found = nearestDummy(4);
        if (!found) { pushLog('No dummy in reach — step closer.'); syncHud(); return; }
        const mult = fx.companionDmgMult;
        const dmg = Math.max(1, Math.round(DINO_BASE_DMG * mult));
        landHit(found.dummy, dmg, `dino strike (base ${DINO_BASE_DMG}${mult > 1 ? ` × Anvil ${mult}` : ''})`);
        return;
      }
      const style = styleById(styleRef.current);
      const found = nearestDummy(styleRangeM(style));
      if (!found) {
        pushLog(style.ranged
          ? `No dummy within ${styleRangeM(style)}m — move closer to drill ${style.label}.`
          : `No dummy in reach — step closer to drill ${style.label}.`);
        syncHud();
        return;
      }
      const now = Date.now();
      const streakState = streakRef.current;
      if (streakState.styleId !== style.id || now - streakState.lastMs > STREAK_WINDOW_MS) {
        streakState.count = 0;
        streakState.formIdx = 0;
      }
      streakState.styleId = style.id;
      streakState.count += 1;
      streakState.lastMs = now;
      const forms = formsForStyle(style);
      const form = forms[streakState.formIdx % forms.length];
      streakState.formIdx += 1;
      const read = drillDamage(style, { streak: streakState.count, equipped, distanceM: found.dist });
      const mult = fx.dmgDealtMult;
      const dmg = Math.max(1, Math.round(read.dmg * mult));
      const line = `${style.icon} ${style.label}: ${formLabel(form)} (${read.note}${mult > 1 ? ` × Tyranny ${mult}` : ''}) · streak ${streakState.count}`;
      progressRef.current = recordStyleHit(progressRef.current, style.id, streakState.count);
      setProgress(progressRef.current);
      try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressRef.current)); } catch { /* device keeps it in memory */ }
      if (style.ranged) {
        const color = style.elemental ? 0x38bdf8 : style.id === 'bow' ? 0xfbbf24 : 0xfde68a;
        fireProjectile(found.dummy, color, !!style.elemental, () => landHit(found.dummy, dmg, line));
        pushLog(`${style.icon} ${style.label}: ${formLabel(form)} loosed at ${found.dummy.name}…`);
        syncHud();
      } else {
        landHit(found.dummy, dmg, line);
      }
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
        streak: streakRef.current.count,
        streakStyle: streakRef.current.styleId,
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
      dummiesRef.current = stepDummies(dummiesRef.current, nowMs, dt);
      /* ranged drill shots fly, then land their damage. */
      for (const p of projectiles) {
        if (!p.active) continue;
        p.t += dt / p.dur;
        if (p.t >= 1) {
          p.active = false;
          p.mesh.visible = false;
          if (p.land) p.land();
          p.land = null;
        } else {
          p.mesh.position.set(
            p.from.x + (p.to.x - p.from.x) * p.t,
            p.from.y + (p.to.y - p.from.y) * p.t + Math.sin(p.t * Math.PI) * 0.35,
            p.from.z + (p.to.z - p.from.z) * p.t,
          );
        }
      }
      /* the striker: soft, telegraphed, and Foresight stretches
       * its interval — the wind-up you can feel. */
      const inRange = Math.hypot(walker.pos.x - STRIKER_POS.x, walker.pos.z - STRIKER_POS.z) <= TRAINING_STRIKER_RANGE_M;
      const interval = TRAINING_STRIKER_INTERVAL_MS * fx.foresight;
      const s = strikerShouldHit(strikerRef.current, nowMs, inRange, interval);
      if (s.hit) {
        strikerRef.current = s.striker;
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
      for (const d of disposables) { try { d.dispose(); } catch { /* noop */ } }
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const GOLD = '#d8b25c';
  const style = styleById(styleId);
  const styleProgress = progress && progress[styleId];
  const mastered = styleMastered(progress, styleId);

  const pickStyle = (id) => {
    styleRef.current = id;
    setStyleId(id);
  };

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
    <div style={{ position: 'fixed', inset: 0, background: '#2a3550', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      {/* top band: title, worn ring, senses, sentry, dummies */}
      <div style={{ position: 'absolute', top: 'max(0.75rem, env(safe-area-inset-top))', left: '0.75rem', right: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', pointerEvents: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ ...letterStyle, fontWeight: 800, fontSize: '1.25rem', letterSpacing: '0.04em' }}>
            🎓 Training Ground
          </span>
          {hud && hud.wornName && (
            <span style={{ color: '#ffe9a8', fontSize: '0.85rem', textShadow: '0 1px 4px rgba(0,0,0,0.7)' }}>
              💍 {hud.wornName} — {hud.wornAbility}
            </span>
          )}
          <OrbButton accent={GOLD} art={WRAPS.orbs} onClick={() => apiRef.current && apiRef.current.leave()}
            ariaLabel={`Leave the training ground — back to ${hud ? hud.homeLabel : 'Middle-earth'}`}
            style={{ pointerEvents: 'auto', marginLeft: 'auto' }}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>✕</span>
            <OrbLabel>LEAVE</OrbLabel>
          </OrbButton>
        </div>
        {hud && hud.senseLine && (
          <div style={{ ...panelStyle, color: '#fff', fontSize: '0.85rem', borderRadius: '0.5rem', padding: '0.2rem 0.55rem', alignSelf: 'flex-start' }}>{hud.senseLine}</div>
        )}
        {hud && (
          <div style={{ ...panelStyle, color: '#fff', fontSize: '0.85rem', borderRadius: '0.5rem', padding: '0.2rem 0.55rem', alignSelf: 'flex-start' }}>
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
              <span key={d.id} style={{ ...panelStyle, color: d.hp <= 0 ? '#ff9a8a' : '#fff', borderRadius: '999px', padding: '0.15rem 0.55rem', fontSize: '0.8rem' }}>
                {d.name} {d.hp}
              </span>
            ))}
          </div>
        )}
        {/* style picker: one plain circle orb per fighting/weapon style */}
        <div
          style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', pointerEvents: 'auto', padding: '0.15rem 0.1rem', maxWidth: '100%' }}
          role="group"
          aria-label="Pick a fighting or weapon style to drill"
        >
          {TRAINING_STYLES.map((s) => (
            <OrbButton
              key={s.id}
              accent={GOLD}
              art={WRAPS.orbs}
              size={54}
              active={s.id === styleId}
              onClick={() => pickStyle(s.id)}
              ariaLabel={`Drill ${s.label}${styleMastered(progress, s.id) ? ' (mastered)' : ''}`}
              aria-pressed={s.id === styleId}
              style={{ flex: '0 0 auto' }}
            >
              <span aria-hidden="true" style={{ fontSize: 17, lineHeight: 1 }}>{s.icon}</span>
              <OrbLabel>{s.label.split(' ')[0].toUpperCase()}</OrbLabel>
            </OrbButton>
          ))}
        </div>
        <div style={{ ...panelStyle, color: '#fff', fontSize: '0.85rem', borderRadius: '0.5rem', padding: '0.3rem 0.6rem', alignSelf: 'flex-start', maxWidth: 'min(34rem, 92vw)' }}>
          <strong>{style.icon} {style.label}</strong>
          {mastered ? ' · ★ mastered' : ''}
          {styleProgress ? ` · ${styleProgress.hits}/${TRAINING_MASTERY_HITS} hits · best streak ${styleProgress.bestStreak}` : ''}
          {hud && hud.streakStyle === styleId && hud.streak > 1 ? ` · streak ${hud.streak}` : ''}
          <div style={{ opacity: 0.9 }}>{style.drill}</div>
        </div>
      </div>
      {/* damage log */}
      {hud && hud.log.length > 0 && (
        <div style={{ position: 'absolute', left: '0.75rem', bottom: '11rem', maxWidth: 'min(22rem, 80vw)', display: 'flex', flexDirection: 'column', gap: '0.2rem', pointerEvents: 'none' }}>
          {hud.log.map((line, i) => (
            <div key={`${i}-${line}`} style={{ ...panelStyle, color: '#fff', borderRadius: '0.5rem', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}>{line}</div>
          ))}
        </div>
      )}
      {/* controls: joystick left, strike orbs right */}
      <div style={{ position: 'absolute', left: '1rem', bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        <ControlsCore world="training-ground" accent={GOLD} onMove={(x, y) => { joyRef.current.strafe = x; joyRef.current.fwd = y; }} size={120}>
          <OrbButton accent={GOLD} art={WRAPS.orbs} size={60} onClick={() => apiRef.current && apiRef.current.strike('style')}
            ariaLabel={`Drill ${style.label} on the nearest dummy`}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>{style.icon}</span>
            <OrbLabel>DRILL</OrbLabel>
          </OrbButton>
          {hud && hud.hasDino && (
            <OrbButton accent={GOLD} art={WRAPS.orbs} size={56} onClick={() => apiRef.current && apiRef.current.strike('dino')}
              ariaLabel="Dino strike the nearest dummy">
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🦕</span>
              <OrbLabel>DINO</OrbLabel>
            </OrbButton>
          )}
        </ControlsCore>
      </div>
      <div style={{ position: 'absolute', right: '1rem', bottom: 'max(1.5rem, env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
        <OrbButton accent={GOLD} art={WRAPS.orbs} size={56} active={!!(hud && hud.strikerOn)} onClick={() => apiRef.current && apiRef.current.toggleStriker()}
          ariaLabel={hud && hud.strikerOn ? 'Rest the practice striker' : 'Wake the practice striker'}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🥊</span>
          <OrbLabel>{hud && hud.strikerOn ? 'REST' : 'STRIKER'}</OrbLabel>
        </OrbButton>
      </div>
    </div>
  );
}
