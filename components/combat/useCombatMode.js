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
import { equippedWeaponEntry, itemsOfKind, setActiveWeapon } from '@/lib/backpack/backpack';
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
import { forceProfileStamp } from '@/lib/combat/force-abilities';
import { attunementSummary } from '@/lib/combat/elemental-attunement';
import {
  currentAttunementMultiplier, getElementalAttunement, useElementalAttunement,
} from '@/lib/combat/elemental-attunement-store';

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
    attunement: attunementSummary(getElementalAttunement()),
    targetElement: targetElement || null,
    elementalMultiplier,
  };
  if (elementalMultiplier !== 1 && stamped.damage) {
    stamped.damage = stamped.damage * elementalMultiplier;
  }
  return stamped;
}

export function useCombatMode({ realm = 'combat', onFire, onJump, canFire, targetElement = null } = {}) {
  const backpackRecord = useBackpack();
  useVitals(); // re-render when permanent ATTACK upgrades land
  const attunementState = useElementalAttunement(); // aura/attunement on the profile
  const entry = equippedWeaponEntry(backpackRecord);
  const weapons = itemsOfKind(backpackRecord, 'weapon');
  // Dual wield (Merlin Dec 22): the OTHER weapon rides in the
  // free hand; strikes alternate main/off-hand.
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
  const canFireRef = useRef(canFire);
  canFireRef.current = canFire;
  const onJumpRef = useRef(onJump);
  onJumpRef.current = onJump;
  const targetElementRef = useRef(targetElement);
  targetElementRef.current = targetElement;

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
    fireDownAt: 0,
    airborne: false,
  });

  const syncHud = useCallback(() => {
    const c = combatRef.current;
    const now = Date.now();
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
    const snap = {
      aiming: !!c.aim.aiming,
      mag: c.magazine.mag,
      reloading: isReloading(c.magazine, now),
      hitFlash: Math.round(hitFlash(c) * 20) / 20,
    damagePop: c.damagePop && Date.now() - c.damagePop.atMs < 900 ? c.damagePop : null,
      saber: saberSnap,
    };
    const json = JSON.stringify(snap);
    if (json !== hudJsonRef.current) {
      hudJsonRef.current = json;
      setHud(snap);
    }
  }, []);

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
      fireProfile = stampAttunement(fireProfile, targetElementRef.current);
c.swingAtMs = now;
      c.player.weaponSwingAt = c.time;
      c.player.weaponClass = weaponClassFor(liveEntry);
      c.player.weaponForm = fireProfile.swordForm || weaponFormFor(c.player.weaponClass, c.aim.aiming ? 'guard' : 'light', c.weaponStep || 0);
      const liveOffhand = offhandEntryFor(itemsOfKind(getBackpackRecord(), 'weapon'),
        liveEntry ? liveEntry.uid : null, c.player.weaponClass);
      c.player.offhandWeapon = liveOffhand;
      c.player.offhandClass = liveOffhand
        ? ((liveOffhand.meta && liveOffhand.meta.weaponClass) || liveOffhand.weaponClass) : null;
      c.player.strikeHand = strikeHandFor(c.weaponStep || 0, !!liveOffhand);
      c.weaponStep = (c.weaponStep || 0) + 1;
      fireProfile.weaponForm = c.player.weaponForm;
      fireProfile.strikeHand = c.player.strikeHand;
      fireProfile.offhandClass = c.player.offhandClass;
let result = null;
    try {
      result = onFireRef.current ? onFireRef.current(fireProfile, c.aim.aiming, liveEntry) : null;
    } catch { result = null; }
    const hit = result === true || !!(result && result.hit);
    if (hit) {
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
  }, [syncHud]);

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
      setCombatOn(false);
    }
    syncHud();
  }, [syncHud]);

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
      fireProfile = stampAttunement(fireProfile, targetElementRef.current);
      let result = null;
      try { result = onFireRef.current(fireProfile, c.aim.aiming, liveEntry); } catch { result = null; }
      if (result === true || (result && result.hit)) {
        c.lastHitAt = c.time;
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
  }, [syncHud]);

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
    const nextUid = nextWeaponUid(itemsOfKind(record, 'weapon'), current ? current.uid : null);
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
    reload,
    swap,
    syncHud,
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
    onReload: combat.reload,
    onSwap: combat.swap,
    ...anchor,
  };
}
