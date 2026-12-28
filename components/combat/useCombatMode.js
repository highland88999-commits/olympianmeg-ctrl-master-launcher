'use client';

// components/combat/useCombatMode.js — the universal combat
// controller (Merlin, Dec 15, 2026 19:43: the COD controls inside
// the orb are a universal thing). One hook every realm mounts
// beside AttackOrbCombat: it owns combat on/off, Enyo's aim
// stance machine (lib/enyo/aim.js as-is), the magazine, hold-to-
// fire pacing, AIM tap-toggle, SWAP/RELOAD/JUMP and the HUD
// snapshot. The host realm owns targeting + damage through
// onFire(profile, aiming) -> { hit } (or a boolean), and reads
// combatRef for stance scales / effect records / saber viewmodel.
//
// The equipped weapon is read live from the backpack, so the
// ATTACK orb always wears the current weapon class face and FIRE
// is hooked to that weapon type (lib/combat/core.js profile).

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COMBAT_NUMBERS,
  combatProfile,
  createMagazine,
  fireIntervalMs,
  isReloading,
  nextWeaponUid,
  settleReload,
  spendRound,
  startReload,
} from '@/lib/combat/core';
import { aimTapEnd, createAimState, setAimInput, setFiring } from '@/lib/enyo/aim';
import { backpackWeaponFacePath } from '@/lib/alien-predator/wraps';
import { hitFlash } from '@/lib/alien-predator/shared';
import { activeSecondaryEntry, equippedWeaponEntry, equippableEntries, setActiveWeapon } from '@/lib/backpack/backpack';
import {
  abilityReadyInMs, createSaberState, saberAbility, saberExhausted,
  saberGuardTick, saberParryReady, saberScaledProfile, saberStyleFor,
  saberSwing, settleSaber,
} from '@/lib/combat/saber';
import { getBackpackRecord, updateBackpack, useBackpack } from '@/lib/backpack/store';
import { getPowerups } from '@/lib/powerups/store';
import { damageMultiplier } from '@/lib/powerups/powerups';
import { POWERUP_MULT_CAP } from '@/lib/combat/damage-law';
import { permanentAttackMultiplier, useVitals } from '@/lib/vitals/store';
import { isSwordClass, swordFormFor } from '@/lib/combat/sword-forms';
import { weaponClassFor, weaponFormFor } from '@/lib/combat/weapon-forms';
import { offhandEntryFor, strikeHandFor } from '@/lib/combat/dual-wield';
import { reportContactHole } from '@/lib/combat/contact-holes';
import { playWeaponSound } from '@/lib/combat/weapon-sound';
import { forceProfileStamp } from '@/lib/combat/force-abilities';
import { attunementSummary } from '@/lib/combat/elemental-attunement';
import {
  LOCK_EVENTS, lockOrbTap, validateLock, targetLockStamp,
  projectLockMarker, targetFrameFor, setCurrentLock,
} from '@/lib/combat/target-lock';
import {
  currentAttunementMultiplier, currentWizardElemental,
  getAttunementSummary, useElementalAttunement,
} from '@/lib/combat/elemental-attunement-store';
import { stampWizardElementalAttack } from '@/lib/characters/wizard-elemental';
import {
  GAZE_LIMIT_STORAGE_KEY, parseGazeUses, serializeGazeUses,
} from '@/lib/combat/medusa-gaze';
import {
  ageGazeSnapshot, deviceGazeSnapshot, peekGazeAccount,
  spendGazeUseAccountFirst,
} from '@/lib/combat/medusa-gaze-client';
import { useMedusaStatues } from './useMedusaStatues';

// Elemental attunement (Merlin, Dec 22 2026): every fire profile
// carries the attunement summary + aura, so hosts can read it.
// Where the host KNOWS the target's element (Monsterverse
// monsters), it passes targetElement to useCombatMode (a string
// or () => string|null) and the matching/opposing multiplier is
// applied to profile.damage here, before onFire — one place,
// every realm. No known element = multiplier 1, never a tax.
function stampAttunement(fireProfile, targetElementRaw) {
  const targetElement = typeof targetElementRaw === 'function'
    ? targetElementRaw() : targetElementRaw;
  const elementalMultiplier = currentAttunementMultiplier(targetElement);
  const stamped = {
    ...fireProfile,
    attunement: getAttunementSummary(),
    targetElement: targetElement || null,
    elementalMultiplier,
  };
  if (elementalMultiplier !== 1 && stamped.damage) {
    stamped.damage = stamped.damage * elementalMultiplier;
  }
  return stamped;
}

// Wizard attacks (Merlin, Dec 23 2026): any weapon in a
// wizard's hands casts their multiverse-orb element, and a
// staff shoots severe elemental orbs. Stamped here, one place,
// every realm — hosts read profile.elemental / profile.orb
// and land the configured effect on the target.
function stampWizard(fireProfile) {
  const wizard = currentWizardElemental();
  return wizard
    ? stampWizardElementalAttack(fireProfile, wizard.characterId)
    : fireProfile;
}

// GAZE RATE LIMIT (Merlin, Dec 28 2026): 10 uses per rolling
// 10 minutes, PER ACCOUNT (Supabase) — enforced HERE in the
// universal hook so every realm's GAZE orb obeys it. Signed in,
// the hook asks POST /api/combat/medusa-gaze before firing and
// the server's verdict is final across all devices. Signed out
// / offline / SQL not run yet: the device-local window below
// applies and the orb labels it "this device only" honestly.
// Firing is a use, hit or miss. The CHAIN secondary is not
// limited. Law + numbers: lib/combat/medusa-gaze.js; account
// flow: lib/combat/medusa-gaze-client.js.
function loadGazeUses(ref) {
  if (ref.current.gazeUses == null) {
    let raw = null;
    try { raw = window.localStorage.getItem(GAZE_LIMIT_STORAGE_KEY); } catch { /* private mode: session-only limit */ }
    ref.current.gazeUses = parseGazeUses(raw, Date.now());
  }
  return ref.current.gazeUses;
}
function saveGazeUses(ref) {
  try {
    window.localStorage.setItem(
      GAZE_LIMIT_STORAGE_KEY, serializeGazeUses(ref.current.gazeUses, Date.now()));
  } catch { /* private mode: the in-memory window still holds */ }
}
// Supabase bearer token for the account gaze limit, loaded on
// demand so realms without the head never pay for the client.
async function gazeAccessToken() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase.auth.getSession();
    return (data && data.session && data.session.access_token) || null;
  } catch { return null; }
}
// Orb-face snapshot: the account verdict when we have one
// (aged honestly), else the device window, labelled as such.
function currentGazeSnapshot(ref, nowMs) {
  const server = ageGazeSnapshot(ref.current.gazeServer, nowMs);
  return server || deviceGazeSnapshot(loadGazeUses(ref), nowMs);
}

export function useCombatMode({ realm = 'combat', onFire, onSecondaryFire, onJump, canFire, targetElement = null, getLockFrame = null, statueMode = 'shared' } = {}) {
  // Persistent statues, ALL realms (Merlin, Dec 28 2026):
  // the shared statue path keyed by realm — load on entry,
  // record a host's petrified rows, direct-hit crumble with
  // 3 s pieces. Hosts that render/record statues themselves
  // (Skyscraper's Demogorgon models) pass statueMode:'host'
  // and wire lib/combat/medusa-statues* directly; every
  // other combat realm gets the shared layer here and mounts
  // <MedusaStatues statues={combat.statues.list} /> in its
  // Canvas. Device-only fallback is labelled via statues.note.
  const statues = useMedusaStatues(statueMode === 'host' ? null : realm, {
    getToken: gazeAccessToken,
  });
  const statuesRef = useRef(statues);
  statuesRef.current = statues;
  const backpackRecord = useBackpack();
  useVitals(); // re-render when permanent ATTACK upgrades land
  const attunementState = useElementalAttunement(); // aura/attunement on the profile
  const entry = equippedWeaponEntry(backpackRecord);
  // SECONDARY (Merlin, Dec 27 2026): chain/head active beside
  // the primary — its fire orb appears only while active.
  const secondaryEntry = activeSecondaryEntry(backpackRecord);
  const secondaryProfile = secondaryEntry ? combatProfile(secondaryEntry) : null;
  const secondary = secondaryEntry ? {
    label: secondaryEntry.kind === 'flaming-chain' ? 'CHAIN' : 'GAZE',
    name: secondaryEntry.name,
    kind: secondaryEntry.kind,
    // GAZE only: { remaining, limit, retryInMs, ready, label }
    // for the orb face — '7/10', or the '9:32' cooldown at zero.
    gaze: null, // filled below, after combatRef exists (TDZ)
  } : null;
  // SWAP cycle: weapons + the Flaming Chain (equippable held
  // weapon, Merlin Dec 27) — one held at a time.
  const weapons = equippableEntries(backpackRecord);
  // One-weapon law (Merlin correction Dec 22): only the equipped
  // weapon is held/used; every other weapon stays in the backpack.
  const offhandEntry = offhandEntryFor(weapons, entry ? entry.uid : null, weaponClassFor(entry));
  const baseProfile = combatProfile(entry);
  const permAttack = permanentAttackMultiplier();
  const profile = {
    ...(permAttack !== 1 && baseProfile.damage
      ? { ...baseProfile, damage: baseProfile.damage * permAttack }
      : baseProfile),
    attunement: attunementSummary(attunementState),
  };
  const [combatOn, setCombatOn] = useState(false);
  const [hud, setHud] = useState({
    aiming: false, mag: COMBAT_NUMBERS.magSize, reloading: false, hitFlash: 0,
    saber: null,
  });
  const hudJsonRef = useRef('');
  const onFireRef = useRef(onFire);
  onFireRef.current = onFire;
  const onSecondaryFireRef = useRef(onSecondaryFire);
  onSecondaryFireRef.current = onSecondaryFire;
  const canFireRef = useRef(canFire);
  canFireRef.current = canFire;
  const onJumpRef = useRef(onJump);
  onJumpRef.current = onJump;
  const targetElementRef = useRef(targetElement);
  targetElementRef.current = targetElement;
  const getLockFrameRef = useRef(getLockFrame);
  getLockFrameRef.current = getLockFrame;
  const realmRef = useRef(realm);
  realmRef.current = realm;

  const combatRef = useRef({
    on: false,
    aim: createAimState(),
    latched: false,
    magazine: createMagazine(),
    fireHeld: false,
    firePointers: new Set(),
    fireTimer: null,
    lastFireAt: 0,
    swingAtMs: -1e9,
    combatEffects: [],
    combatEffectSeq: 0,
    time: 0,
    lastHitAt: null,
    player: { backpackWeapon: null, saberSwingAt: null },
    ramLastHitById: {},
    ramCheckedAt: 0,
    onVehicleRam: null,
    saber: createSaberState(),
    // Target lock (Merlin Dec 23 2026): state machine in
    // lib/combat/target-lock.js; lockInfo is the HUD/registry
    // snapshot refreshed on the heartbeat.
    lockState: { targetId: null, seenIds: [] },
    lockInfo: null,
    lockMissAt: 0,
    gazeUses: null, // device rolling window, lazy-loaded (fallback + mirror)
    gazeServer: null, // last account verdict {remaining, retryInMs, atMs}
    gazePending: false, // an account spend is in flight — no double-tap
    fireDownAt: 0,
    airborne: false,
  });

  // GAZE snapshot for the orb face (see secondary above).
  if (secondary && secondary.kind === 'medusa-head') {
    secondary.gaze = currentGazeSnapshot(combatRef, Date.now());
  }

  // Target-lock frame: host option wins, else the realm's
  // registered provider (lib/combat/target-lock.js bridge).
  const lockFrame = useCallback(() => {
    try {
      const frame = getLockFrameRef.current
        ? getLockFrameRef.current() : targetFrameFor(realmRef.current);
      return frame && Array.isArray(frame.candidates) ? frame : null;
    } catch { return null; }
  }, []);

  const emitLock = useCallback((action, info) => {
    setCurrentLock(realmRef.current, info);
    try {
      window.dispatchEvent(new CustomEvent(LOCK_EVENTS.change, {
        detail: { realm: realmRef.current, action, lock: info },
      }));
    } catch { /* bus is a courtesy */ }
  }, []);

  // Validate/refresh the held lock against a fresh host frame.
  // Death / break-range / vanished drops it honestly — never
  // a silent jump to a stranger.
  const refreshLock = useCallback(() => {
    const c = combatRef.current;
    if (!c.lockState.targetId) { c.lockInfo = null; return null; }
    const frame = lockFrame();
    if (!frame) {
      c.lockState = { targetId: null, seenIds: [] };
      c.lockInfo = null;
      emitLock('release', null);
      return null;
    }
    const verdict = validateLock(c.lockState.targetId, frame, frame.candidates);
    if (!verdict.held) {
      c.lockState = { targetId: null, seenIds: [] };
      c.lockInfo = null;
      emitLock('release', null);
      return null;
    }
    const stamp = targetLockStamp(frame, verdict.scored);
    const aspect = typeof window !== 'undefined' && window.innerHeight
      ? window.innerWidth / window.innerHeight : 0.5;
    c.lockInfo = {
      ...stamp,
      screen: projectLockMarker(frame, verdict.scored.candidate, {
        fovDeg: frame.fovDeg || 62, aspect: frame.aspect || aspect,
      }),
    };
    setCurrentLock(realmRef.current, c.lockInfo);
    return c.lockInfo;
  }, [lockFrame, emitLock]);

  const syncHud = useCallback(() => {
    const c = combatRef.current;
    const now = Date.now();
    if (c.on) refreshLock();
    c.magazine = settleReload(c.magazine, now);
    const liveEntry = equippedWeaponEntry(getBackpackRecord());
    // ALL swords same (Merlin Dec 21): blade + lightsaber share
    // forms, guards, swings, blocks, spins and abilities.
    const isSaber = !!(liveEntry && liveEntry.meta && isSwordClass(liveEntry.meta.weaponClass));
    let saberSnap = null;
    c.player.swordGuarding = isSaber && !!c.aim.aiming;
    c.player.weaponGuarding = !!c.aim.aiming;
    c.player.weaponClass = weaponClassFor(liveEntry);
    if (isSaber) {
      settleSaber(c.saber, now);
      saberGuardTick(c.saber, !!c.aim.aiming, now);
      const style = saberStyleFor(liveEntry);
      saberSnap = {
        style: style.name,
        stamina: Math.round(c.saber.stamina),
        exhausted: saberExhausted(c.saber, now),
        guarding: !!c.aim.aiming,
        combo: c.saber.comboStep,
        abilities: style.abilities.map((a) => ({
          id: a.id, label: a.label, kind: a.kind,
          readyInMs: abilityReadyInMs(c.saber, a, now),
        })),
      };
    }
    const liveSecondary = activeSecondaryEntry(getBackpackRecord());
    const gazeSnap = liveSecondary && liveSecondary.kind === 'medusa-head'
      ? currentGazeSnapshot(combatRef, now) : null;
    const snap = {
      gaze: gazeSnap
        ? {
          remaining: gazeSnap.remaining,
          retrySec: Math.ceil(gazeSnap.retryInMs / 1000),
          source: gazeSnap.source,
        }
        : null,
      aiming: !!c.aim.aiming,
      mag: c.magazine.mag,
      reloading: isReloading(c.magazine, now),
      hitFlash: Math.round(hitFlash(c) * 20) / 20,
    damagePop: c.damagePop && Date.now() - c.damagePop.atMs < 900 ? c.damagePop : null,
      saber: saberSnap,
      lock: c.lockInfo ? {
        id: c.lockInfo.id,
        name: c.lockInfo.name,
        distanceM: Math.round(c.lockInfo.distanceM * 10) / 10,
        screen: c.lockInfo.screen ? {
          x: Math.round(c.lockInfo.screen.x * 200) / 200,
          y: Math.round(c.lockInfo.screen.y * 200) / 200,
          visible: c.lockInfo.screen.visible,
        } : null,
      } : (now - c.lockMissAt < 1400 ? { miss: true } : null),
    };
    const json = JSON.stringify(snap);
    if (json !== hudJsonRef.current) {
      hudJsonRef.current = json;
      setHud(snap);
    }
  }, [refreshLock]);

  // GAZE account snapshot for the orb face: peek (spends
  // nothing) when the head becomes the active secondary, so
  // the face shows the ACCOUNT remaining — including uses
  // fired on other devices — not just this device's window.
  // Signed out / offline / SQL waiting: peek returns null and
  // the face keeps the honestly-labelled device window.
  const secondaryKind = secondaryEntry ? secondaryEntry.kind : null;
  useEffect(() => {
    if (secondaryKind !== 'medusa-head') return undefined;
    let live = true;
    peekGazeAccount({ getToken: gazeAccessToken }).then((snap) => {
      if (!live || !snap) return;
      combatRef.current.gazeServer = {
        remaining: snap.remaining, retryInMs: snap.retryInMs, atMs: Date.now(),
      };
      syncHud();
    }).catch(() => {});
    return () => { live = false; };
  }, [secondaryKind, syncHud]);

  // LOCK orb tap: acquire the looked-at target, cycle on the
  // next taps, release past the last (target-lock law).
  const tapLock = useCallback(() => {
    const c = combatRef.current;
    if (!c.on) return;
    const frame = lockFrame();
    if (!frame || !frame.candidates.length) {
      c.lockMissAt = Date.now();
      syncHud();
      return;
    }
    const result = lockOrbTap(c.lockState, frame, frame.candidates);
    if (result.action === 'none') {
      c.lockMissAt = Date.now();
      syncHud();
      return;
    }
    c.lockState = { targetId: result.targetId, seenIds: result.seenIds };
    const info = refreshLock();
    emitLock(result.action, info);
    syncHud();
  }, [lockFrame, refreshLock, emitLock, syncHud]);

  const releaseLock = useCallback(() => {
    const c = combatRef.current;
    if (!c.lockState.targetId) return;
    c.lockState = { targetId: null, seenIds: [] };
    c.lockInfo = null;
    emitLock('release', null);
    syncHud();
  }, [emitLock, syncHud]);

  // Desktop parity: T taps LOCK, Shift+T releases. Only while
  // combat is on, never while typing in a field.
  useEffect(() => {
    const onKey = (e) => {
      if (!combatRef.current.on || e.repeat) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.code === 'KeyT') {
        e.preventDefault();
        if (e.shiftKey) releaseLock(); else tapLock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tapLock, releaseLock]);

  // One shot: interval gate + ammo spend here, targeting in the
  // host. A landed hit stamps the reticle marker.
  const fireOnce = useCallback(() => {
    const c = combatRef.current;
    if (!c.on) return false;
    if (canFireRef.current && !canFireRef.current()) return false;
    const now = Date.now();
    const liveEntry = equippedWeaponEntry(getBackpackRecord());
    const liveProfile = combatProfile(liveEntry);
    if (now - c.lastFireAt < fireIntervalMs(liveProfile)) return false;
    c.magazine = settleReload(c.magazine, now);
    if (liveProfile.spendsAmmo) {
      const spent = spendRound(c.magazine, now);
      c.magazine = spent.magazine;
      if (!spent.fired) { syncHud(); return false; }
    }
    c.lastFireAt = now;
    setFiring(c.aim, true); // firing cancels the sprint (Enyo law)
    let fireProfile = liveProfile;
    if (isSwordClass(liveProfile.weaponClass)) {
      // Battlefront saber law: combo chain on taps, heavy on a
      // held FIRE, leaping strike airborne, parry riposte right
      // after a blocked clash; stamina gates every swing.
      const heldMs = c.fireDownAt ? now - c.fireDownAt : 0;
      const kind = saberParryReady(c.saber, now) ? 'parry'
        : c.airborne ? 'jump'
        : heldMs >= 380 && !c.heavySpent ? 'heavy' : 'light';
      if (kind === 'heavy') c.heavySpent = true;
      const stepBefore = c.saber.comboStep;
      const swing = saberSwing(c.saber, kind, now);
      if (!swing.ok) { syncHud(); return false; }
      fireProfile = saberScaledProfile(liveProfile, { scale: swing.scale, kind });
      fireProfile.swordForm = swordFormFor(kind, stepBefore);
      c.swingAtMs = now;
      c.player.saberSwingAt = c.time;
      c.player.saberMove = kind;
      c.player.swordForm = fireProfile.swordForm;
      c.player.swordStep = stepBefore;
    }
          // Cross-realm powerups: Damage Up / Ammo Cache multiply every
      // ATTACK realm's profile damage (Merlin Dec 20 2026).
      const puMult = Math.min(POWERUP_MULT_CAP, damageMultiplier(getPowerups()));
      // Permanent ATTACK upgrades (Merlin Dec 21): mined attack
      // orbs raise universal ATTACK damage forever (+2% each,
      // +100% cap, derived) — separate from the timed-powerup cap.
      const permMult = permanentAttackMultiplier();
      const totalMult = puMult * permMult;
      if (totalMult !== 1 && fireProfile.damage) fireProfile = { ...fireProfile, damage: fireProfile.damage * totalMult };
      fireProfile = stampWizard(stampAttunement(fireProfile, targetElementRef.current));
      // Target lock: the strike resolves against the locked
      // target (host reads profile.targetLock; cone waived
      // inside weapon range, character turns to it).
      const lockInfo = refreshLock();
      if (lockInfo) {
        const frame = lockFrame();
        const verdict = frame
          ? validateLock(lockInfo.id, frame, frame.candidates) : null;
        fireProfile.targetLock = verdict && verdict.held
          ? targetLockStamp(frame, verdict.scored, {
              projectileSpeedMps: fireProfile.projectileSpeedMps || null,
            })
          : lockInfo;
      }
c.swingAtMs = now;
      c.player.weaponSwingAt = c.time;
      c.player.weaponClass = weaponClassFor(liveEntry);
      c.player.weaponForm = fireProfile.swordForm || weaponFormFor(c.player.weaponClass, c.aim.aiming ? 'guard' : 'light', c.weaponStep || 0);
      c.player.offhandWeapon = null;
      c.player.offhandClass = null;
      c.player.strikeHand = strikeHandFor();
      c.weaponStep = (c.weaponStep || 0) + 1;
      fireProfile.weaponForm = c.player.weaponForm;
      fireProfile.strikeHand = c.player.strikeHand;
      fireProfile.offhandClass = c.player.offhandClass;
// Statue crumble (Merlin, Dec 28): a player's direct hit
    // on a standing statue crumbles it — pieces 3 s, then
    // gone — instead of striking through it. Only where the
    // host supplies a lock frame (player place + facing);
    // misses and area/splash never crumble (shared law).
    if (statueMode !== 'host' && !fireProfile.medusa && !fireProfile.chain) {
      const frame = lockFrame();
      const player = frame && frame.player;
      if (player && Number.isFinite(player.x) && Number.isFinite(player.z)
        && statuesRef.current.tryCrumble({
          x: player.x, z: player.z,
          heading: frame.cameraYaw ?? frame.heading ?? 0,
          rangeM: fireProfile.range || 3.2,
          profile: fireProfile,
        })) {
        c.lastHitAt = c.time;
        syncHud();
        return true;
      }
    }
let result = null;
    // Weapon sound (Merlin, Dec 28 2026: all weapon logic
    // sound): fire answers for every class, hit answers on a
    // landed strike — one place, every universal-combat realm.
    playWeaponSound(fireProfile.weaponClass || c.player.weaponClass, 'fire');
    try {
      result = onFireRef.current ? onFireRef.current(fireProfile, c.aim.aiming, liveEntry) : null;
    } catch { result = null; }
    const hit = result === true || !!(result && result.hit);
    if (hit) {
      playWeaponSound(fireProfile.weaponClass || c.player.weaponClass, 'hit');
      c.lastHitAt = c.time;
      // Contact hole where the shot landed (Merlin Dec 21): hosts
      // report point/target/health; regen closes body holes.
      if (result && (result.point || result.anchor)) {
        reportContactHole({
          kind: 'body', weaponClass: fireProfile.weaponClass,
          damage: result.damage ?? fireProfile.damage,
          hpDamage: result.hpDamage ?? result.damage ?? fireProfile.damage,
          hpAfter: result.hpAfter ?? null, maxHp: result.maxHp ?? null,
          point: result.point || null, normal: result.normal || null,
          targetId: result.targetId || null, realm,
          anchor: result.anchor || null, offset: result.offset || null,
        });
      }
      // Damage number pop: hosts may report the landed amount
      // ({hit, damage, killed}); fall back to the profile's.
      const amount = result && Number.isFinite(result.damage)
        ? Math.round(result.damage) : Math.round(fireProfile.damage || 0);
      if (amount > 0) c.damagePop = { amount, killed: !!(result && result.killed), atMs: now };
    }
    syncHud();
    return true;
  }, [syncHud, refreshLock, lockFrame]);

  // SECONDARY FIRE (Merlin, Dec 27 2026): chain throws/pulls,
  // head gazes/petrifies. Broadcast for realms mounting their
  // own handler (useChainThrow / petrify), then host callback:
  // onSecondaryFire if given, else onFire with the secondary
  // profile + entry (hosts keying profile.chain / entry.kind
  // keep working unchanged).
  const deliverSecondary = useCallback((prof, isChain, liveSecondary) => {
    const c = combatRef.current;
    try {
      window.dispatchEvent(new CustomEvent(isChain ? 'olympus:chain-fire' : 'olympus:medusa-gaze', {
        detail: { realm: realmRef.current, secondary: true },
      }));
    } catch { /* bus is a courtesy */ }
    c.swingAtMs = Date.now();
    playWeaponSound(isChain ? 'chain' : 'medusa', 'fire');
    let result = null;
    try {
      result = onSecondaryFireRef.current
        ? onSecondaryFireRef.current(prof, c.aim.aiming, liveSecondary)
        : (onFireRef.current ? onFireRef.current(prof, c.aim.aiming, liveSecondary) : null);
    } catch { result = null; }
    if (result === true || (result && result.hit)) {
      c.lastHitAt = c.time;
      playWeaponSound(isChain ? 'chain' : 'medusa', 'hit');
    }
    // Shared statue record: a host that petrified creatures
    // returns statueRows [{creatureKind,name,pos,heading}]
    // and the statues stand across sessions for everyone.
    // Hosts recording themselves (Skyscraper) return no rows.
    if (!isChain && statueMode !== 'host' && result
      && Array.isArray(result.statueRows) && result.statueRows.length) {
      void statuesRef.current.record(result.statueRows);
    }
    syncHud();
    return true;
  }, [syncHud]);

  const secondaryFire = useCallback(() => {
    const c = combatRef.current;
    if (!c.on) return false;
    if (canFireRef.current && !canFireRef.current()) return false;
    const liveSecondary = activeSecondaryEntry(getBackpackRecord());
    if (!liveSecondary) return false;
    const prof = { ...combatProfile(liveSecondary), secondary: true };
    const isChain = liveSecondary.kind === 'flaming-chain';
    if (isChain) return deliverSecondary(prof, true, liveSecondary);

    // GAZE rate limit (Merlin Dec 28): 10 uses / rolling
    // 10 min, PER ACCOUNT. Ask the server first when signed
    // in; its refusal is final even if this device is fresh.
    // Signed out / offline / SQL waiting: device window,
    // honestly labelled on the orb. Refused = no broadcast,
    // no host call, no use spent. One spend in flight at a
    // time — a double-tap never spends two uses for one gaze.
    if (c.gazePending) return false;
    c.gazePending = true;
    spendGazeUseAccountFirst({
      getToken: gazeAccessToken,
      localUses: loadGazeUses(combatRef),
      nowMs: Date.now(),
    }).then((spend) => {
      c.gazePending = false;
      c.gazeUses = spend.localUses;
      saveGazeUses(combatRef);
      c.gazeServer = spend.source === 'account'
        ? {
          remaining: spend.snapshot.remaining,
          retryInMs: spend.snapshot.retryInMs,
          atMs: Date.now(),
        }
        : null; // device verdict: face labels itself device-only
      if (!spend.ok) { syncHud(); return; }
      prof.gazeRemaining = spend.snapshot.remaining;
      prof.gazeSource = spend.source;
      deliverSecondary(prof, false, liveSecondary);
    }).catch(() => {
      // spendGazeUseAccountFirst never throws by contract; if
      // it somehow does, refuse rather than gaze uncounted.
      c.gazePending = false;
      syncHud();
    });
    return true;
  }, [syncHud, deliverSecondary]);

  const stopFire = useCallback((e) => {
    const c = combatRef.current;
    // Pointer ownership (multitouch law): only a finger that
    // pressed FIRE can release it; another finger lifting off
    // the orb never cancels the held trigger. No event = force.
    if (e && e.pointerId != null) {
      c.firePointers.delete(e.pointerId);
      if (c.firePointers.size > 0) return;
    } else {
      c.firePointers.clear();
    }
    c.fireHeld = false;
    c.fireDownAt = 0;
    c.heavySpent = false;
    if (c.fireTimer) { clearInterval(c.fireTimer); c.fireTimer = null; }
    setFiring(c.aim, false);
  }, []);

  const startFire = useCallback((e) => {
    const c = combatRef.current;
    if (!c.on) return;
    if (e && e.pointerId != null) c.firePointers.add(e.pointerId);
    if (c.fireHeld) return;
    c.fireHeld = true;
    c.fireDownAt = Date.now();
    c.heavySpent = false;
    fireOnce();
    if (c.fireTimer) clearInterval(c.fireTimer);
    c.fireTimer = setInterval(() => fireOnce(), 60);
  }, [fireOnce]);

  const setMode = useCallback((on) => {
    const c = combatRef.current;
    if (on) {
      c.on = true;
      c.player.backpackWeapon = equippedWeaponEntry(getBackpackRecord());
      setCombatOn(true);
    } else {
      c.on = false;
      c.latched = false;
      c.aim = createAimState();
      c.player.backpackWeapon = null;
      c.player.saberSwingAt = null;
      if (c.fireTimer) { clearInterval(c.fireTimer); c.fireTimer = null; }
      c.fireHeld = false;
      c.firePointers.clear();
      c.lockState = { targetId: null, seenIds: [] };
      c.lockInfo = null;
      emitLock('release', null);
      setCombatOn(false);
    }
    syncHud();
  }, [syncHud, emitLock]);

  const toggle = useCallback(() => {
    setMode(!combatRef.current.on);
  }, [setMode]);

  // AIM tap-toggle (Enyo): press engages, release flips the latch.
  const aimDown = useCallback(() => {
    setAimInput(combatRef.current.aim, true);
    syncHud();
  }, [syncHud]);
  const aimUp = useCallback(() => {
    const c = combatRef.current;
    const r = aimTapEnd(c.latched);
    c.latched = r.latched;
    setAimInput(c.aim, r.aiming);
    syncHud();
  }, [syncHud]);
  const aimCancel = useCallback(() => {
    const c = combatRef.current;
    c.latched = false;
    setAimInput(c.aim, false);
    syncHud();
  }, [syncHud]);
  // Desktop right-mouse hold: release returns to the latch.
  const aimHoldEnd = useCallback(() => {
    setAimInput(combatRef.current.aim, combatRef.current.latched);
    syncHud();
  }, [syncHud]);

  const jump = useCallback(() => {
    if (!combatRef.current.on) return;
    combatRef.current.airborne = true;
    setTimeout(() => { combatRef.current.airborne = false; }, 900);
    if (onJumpRef.current) onJumpRef.current();
  }, []);

  // Saber ability orb: style ability through the same host fire
  // path with a scaled profile (throw/dash/spin/push/...).
  const saberAbilityFire = useCallback((abilityId) => {
    const c = combatRef.current;
    if (!c.on) return false;
    if (canFireRef.current && !canFireRef.current()) return false;
    const now = Date.now();
    const liveEntry = equippedWeaponEntry(getBackpackRecord());
    if (!liveEntry || !liveEntry.meta || !isSwordClass(liveEntry.meta.weaponClass)) return false;
    const style = saberStyleFor(liveEntry);
    const cast = saberAbility(c.saber, style, abilityId, now);
    if (!cast.ok) { syncHud(); return false; }
    const a = cast.ability;
    c.swingAtMs = now;
    c.player.saberSwingAt = c.time;
    c.player.saberMove = a.kind;
    c.player.swordForm = swordFormFor(a.kind, 0);
    c.player.swordStep = 0;
    c.lastFireAt = now;
    if (a.damageScale > 0 && onFireRef.current) {
      const liveProfile = combatProfile(liveEntry);
      let fireProfile = saberScaledProfile(liveProfile, {
        scale: a.damageScale, rangeM: a.rangeM, coneRad: a.coneRad, kind: a.kind,
      });
      fireProfile = forceProfileStamp(fireProfile, a.kind);
      // Powerup parity: abilities carry the same capped
      // multiplier as FIRE (damage-law audit Dec 20).
      const puMult = Math.min(POWERUP_MULT_CAP, damageMultiplier(getPowerups()));
      // Permanent ATTACK upgrades (Merlin Dec 21): mined attack
      // orbs raise universal ATTACK damage forever (+2% each,
      // +100% cap, derived) — separate from the timed-powerup cap.
      const permMult = permanentAttackMultiplier();
      const totalMult = puMult * permMult;
      if (totalMult !== 1 && fireProfile.damage) fireProfile = { ...fireProfile, damage: fireProfile.damage * totalMult };
      fireProfile = stampWizard(stampAttunement(fireProfile, targetElementRef.current));
      const abilityLock = refreshLock();
      if (abilityLock) fireProfile.targetLock = abilityLock;
      let result = null;
      playWeaponSound(fireProfile.weaponClass || 'saber', 'fire');
      try { result = onFireRef.current(fireProfile, c.aim.aiming, liveEntry); } catch { result = null; }
      if (result === true || (result && result.hit)) {
        c.lastHitAt = c.time;
        playWeaponSound(fireProfile.weaponClass || 'saber', 'hit');
        if (result && (result.point || result.anchor)) {
          reportContactHole({
            kind: 'body', weaponClass: fireProfile.weaponClass,
            damage: result.damage ?? fireProfile.damage,
            hpDamage: result.hpDamage ?? result.damage ?? fireProfile.damage,
            hpAfter: result.hpAfter ?? null, maxHp: result.maxHp ?? null,
            point: result.point || null, normal: result.normal || null,
            targetId: result.targetId || null, realm,
            anchor: result.anchor || null, offset: result.offset || null,
          });
        }
        const amount = result && Number.isFinite(result.damage)
          ? Math.round(result.damage) : Math.round(fireProfile.damage || 0);
        if (amount > 0) c.damagePop = { amount, killed: !!(result && result.killed), atMs: now };
      }
    }
    syncHud();
    return true;
  }, [syncHud, refreshLock]);

  const reload = useCallback(() => {
    const c = combatRef.current;
    if (!c.on) return;
    const now = Date.now();
    c.magazine = startReload(settleReload(c.magazine, now), now);
    syncHud();
  }, [syncHud]);

  const swap = useCallback(() => {
    const c = combatRef.current;
    if (!c.on) return;
    const record = getBackpackRecord();
    const current = equippedWeaponEntry(record);
    const nextUid = nextWeaponUid(equippableEntries(record), current ? current.uid : null);
    if (!nextUid) return;
    try {
      updateBackpack((rec) => setActiveWeapon(rec, nextUid, realm));
    } catch { /* pack unavailable — keep the current weapon */ }
    c.magazine = createMagazine();
    c.player.backpackWeapon = equippedWeaponEntry(getBackpackRecord());
    syncHud();
  }, [realm, syncHud]);

  // Keep the saber viewmodel entry live; heartbeat for reload
  // settle + hit-marker decay + stance changes the rig resolves.
  useEffect(() => {
    if (combatRef.current.on) combatRef.current.player.backpackWeapon = entry;
  }, [entry]);
  useEffect(() => {
    const id = setInterval(() => {
      if (combatRef.current.on) {
        // Hosts with a rig tick combat.time per frame; the
        // heartbeat keeps the hit marker honest without one.
        combatRef.current.time += 0.1;
        syncHud();
      }
    }, 100);
    return () => clearInterval(id);
  }, [syncHud]);
  useEffect(() => () => {
    const c = combatRef.current;
    if (c.fireTimer) clearInterval(c.fireTimer);
  }, []);

  return {
    combatOn,
    hud,
    profile,
    entry,
    secondary,
    secondaryEntry,
    secondaryProfile,
    secondaryFire,
    offhandEntry,
    weapons,
    facePath: entry ? backpackWeaponFacePath(entry) : backpackWeaponFacePath('firearm'),
    combatRef,
    toggle,
    setMode,
    aimDown,
    aimUp,
    aimCancel,
    aimHoldEnd,
    startFire,
    stopFire,
    fireOnce,
    jump,
    saberAbilityFire,
    tapLock,
    releaseLock,
    reload,
    swap,
    syncHud,
    statues,
  };
}

/** Props bundle for <AttackOrbCombat {...combat.hudProps} />. */
export function combatHudProps(combat, anchor = {}) {
  return {
    combatOn: combat.combatOn,
    aiming: combat.hud.aiming,
    profile: combat.profile,
    facePath: combat.facePath,
    mag: combat.hud.mag,
    magSize: COMBAT_NUMBERS.magSize,
    reloading: combat.hud.reloading,
    hitFlash: combat.hud.hitFlash,
    damagePop: combat.hud.damagePop,
    canSwap: combat.weapons.length > 0,
    onToggleCombat: combat.toggle,
    onAimDown: combat.aimDown,
    onAimUp: combat.aimUp,
    onAimCancel: combat.aimCancel,
    onFireDown: combat.startFire,
    onFireUp: combat.stopFire,
    onJump: combat.jump,
    saber: combat.hud.saber,
    onSaberAbility: combat.saberAbilityFire,
    lock: combat.hud.lock,
    onLockTap: combat.tapLock,
    secondary: combat.secondary,
    onSecondaryFire: combat.secondaryFire,
    onReload: combat.reload,
    onSwap: combat.swap,
    ...anchor,
  };
}
