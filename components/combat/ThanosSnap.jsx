'use client';
// components/combat/ThanosSnap.jsx — Thanos snap host (Merlin
// Dec 20 2026 night): gauntlet SNAP orb when the walker IS
// Thanos. Half the characters in the current world turn to
// dust, soul heat (40 kills / 10 min) still rules — excess
// chosen are protected, zero allowance fizzles, landing the
// 40th trips Omega Fury and the Sentinels dispatch (existing
// dispatchMurderDrones consequence: Lake of Fire). Every
// snapped soul rides the ghost chain (recordSoulArrival).
// Law: lib/combat/thanos-snap.js (pure, tested).
import { useEffect, useRef, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  isThanosCharacter, snapPlan, sanitizeSnapRegistry,
  SNAP_COOLDOWN_MS, SNAP_STORAGE_KEY,
  SNAP_REGISTRY_EVENT, SNAP_DUSTED_EVENT,
} from '@/lib/combat/thanos-snap';
import { loadSoulControlState } from '@/lib/soul-control/population';

// Infinity wrap worn full-bleed by the SNAP orb (Merlin Dec 27
// 2026: "that snap function button needs a wrap"). Same face in
// every realm; label pill rides over it (OrbButton art law).
export const SNAP_WRAP_ART = '/images/shadow-realm/ui/tron-snap.webp';

// SNAP never overlays menus (Merlin Dec 27 2026): while any menu /
// panel dialog is open (backpack, character roster, master portal,
// settings, concourse...) the orb hides; closing the menu brings it
// back. Menus announce themselves as role="dialog" house-wide.
export function useSnapMenuOpen() {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const check = () => {
      try {
        const open = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')]
          .some((el) => el.getClientRects().length > 0);
        setMenuOpen(open);
      } catch { setMenuOpen(false); }
    };
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    return () => mo.disconnect();
  }, []);
  return menuOpen;
}
import { recordSoulArrival } from '@/lib/land-of-the-dead/souls';

/**
 * Host hook. The page owns the character registry (training
 * sentinels + joined companions in the Omega Tower); this
 * hook owns the snap itself. Returns { isThanos, snap, toast,
 * dustEffects, cooldownLeftMs } — dustEffects feed the 3D
 * dust bursts in NexusEngine.
 */
export function useThanosSnap({
  walkerPick, dummies, setDummies, companions, dismissCompanion,
  engineStateRef, combatVisualRef, pushFx,
}) {
  const isThanos = isThanosCharacter(walkerPick);
  const [toast, setToast] = useState('');
  const [dustEffects, setDustEffects] = useState([]);
  const [cooldownLeftMs, setCooldownLeftMs] = useState(0);
  const toastTimer = useRef(null);
  const dustSeq = useRef(0);

  const showToast = (msg, ms = 5200) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), ms);
  };
  const refreshCooldown = () => {
    try {
      const last = Number(localStorage.getItem(SNAP_STORAGE_KEY)) || 0;
      setCooldownLeftMs(Math.max(0, SNAP_COOLDOWN_MS - (Date.now() - last)));
    } catch { setCooldownLeftMs(0); }
  };
  useEffect(() => {
    refreshCooldown();
    const id = setInterval(refreshCooldown, 1000);
    return () => clearInterval(id);
  }, [isThanos]);

  const snap = () => {
    if (!isThanos) return;
    const now = Date.now();
    const es = engineStateRef.current || { x: 0, y: -478.3, z: 148 };
    // Registry: every character in this world the page owns —
    // living training sentinels + joined dino companions.
    // (Peer players are not faked: snapping another user needs
    // a presence kill protocol; the law takes any registry.)
    const registry = [
      ...dummies.filter((d) => d.hp > 0).map((d) => ({
        id: d.id, name: `Training Sentinel ${d.id.replace('sentinel-', '')}`,
        kind: 'sentinel', pos: d.pos,
      })),
      ...companions.map((item, i) => ({
        id: `companion-${item.uid}`,
        name: (item.meta && (item.meta.name || item.meta.species)) || 'Companion',
        kind: 'companion', item,
        pos: [es.x + (i % 2 === 0 ? -6 : 6), es.y, es.z - 4],
      })),
    ];
    const soulState = loadSoulControlState();
    let lastSnapAt = 0;
    try { lastSnapAt = Number(localStorage.getItem(SNAP_STORAGE_KEY)) || 0; } catch { /* device copy optional */ }
    const plan = snapPlan({
      characters: registry, killTimes: soulState.killTimes,
      lastSnapAt, now, seed: now,
    });
    // Gauntlet raise + snap gesture on the character.
    if (combatVisualRef) {
      combatVisualRef.current = {
        on: true, weaponClass: 'builtin', strikeAt: now, limb: 'right-hand',
      };
    }
    if (plan.fizzle) {
      // Sparks off the gauntlet, nobody dies.
      if (pushFx) {
        pushFx({
          from: [es.x, es.y + 1.6, es.z], to: [es.x, es.y + 2.2, es.z],
          boom: false, color: '#c9a7ff',
        });
      }
      showToast(plan.message);
      return;
    }
    try { localStorage.setItem(SNAP_STORAGE_KEY, String(now)); } catch { /* ignore */ }
    refreshCooldown();
    const byId = new Map(registry.map((c) => [c.id, c]));
    // Dust bursts at each victim; protected souls shimmer.
    const bursts = plan.killIds.map((id) => ({
      id: ++dustSeq.current, pos: byId.get(id).pos, at: now,
    }));
    setDustEffects((prev) => [...prev, ...bursts]);
    setTimeout(() => {
      setDustEffects((prev) => prev.filter((b) => !bursts.some((x) => x.id === b.id)));
    }, 2800);
    for (const id of plan.protectedIds) {
      const c = byId.get(id);
      if (pushFx && c) {
        pushFx({
          from: [c.pos[0], c.pos[1] + 0.2, c.pos[2]],
          to: [c.pos[0], c.pos[1] + 2.4, c.pos[2]],
          boom: false, color: '#7df9ff',
        });
      }
    }
    // Victims: sentinels dust (respawn later, training law);
    // companions dust back to the pack — never deleted.
    const deadSentinels = new Set(plan.killIds.filter((id) => byId.get(id).kind === 'sentinel'));
    if (deadSentinels.size > 0) {
      setDummies((prev) => prev.map((d) => (deadSentinels.has(d.id) ? { ...d, hp: 0 } : d)));
      setTimeout(() => {
        setDummies((prev) => prev.map((d) => (deadSentinels.has(d.id) && d.hp <= 0
          ? { ...d, hp: d.maxHp } : d)));
      }, 20000);
    }
    for (const id of plan.killIds) {
      const c = byId.get(id);
      if (c.kind === 'companion' && dismissCompanion) dismissCompanion(c.item);
      // Ghost chain: the soul arrives in the Land of the Dead
      // and the kill counts toward soul heat / Omega Fury.
      recordSoulArrival({
        kind: 'creature', name: c.name, origin: 'skyscraper-snap', diedAt: now,
      });
    }
    showToast(plan.message, plan.furyWillTrip ? 9000 : 5200);
    if (plan.furyWillTrip) {
      // Omega Fury consequence (Merlin Dec 20 night): the
      // Sentinel DRAGONS are dispatched — ARES agents wake
      // Ashmaw, Sootwing and Pyrelord, who hunt by fastest
      // physical route and kill ONLY the target. The page's
      // fury watch sees the latched fury and the engine flies
      // them; the dragon kill runs the Lake of Fire dispatch
      // and clears fury. No instant travel any more.
      showToast('OMEGA FURY — SENTINEL DRAGONS DISPATCHED', 9000);
    }
  };

  return { isThanos, snap, toast, dustEffects, cooldownLeftMs };
}

/** SNAP orb + exact-count toast. Plain circle orb, centre
 *  bottom (driving orbs own that slot only while DRIVING;
 *  the snap shows in FREE_ROAM). */
export function ThanosSnapOrb({ snapState, visible }) {
  const menuOpen = useSnapMenuOpen();
  if (!visible || !snapState.isThanos || menuOpen) return null;
  const cooling = snapState.cooldownLeftMs > 0;
  return (
    <>
      {snapState.toast && (
        <div role="status" style={{
          position: 'absolute', top: '112px', left: '50%', transform: 'translateX(-50%)',
          zIndex: 29, background: 'rgba(26,10,40,0.9)', border: '1px solid #c9a7ff',
          borderRadius: 999, padding: '7px 16px', color: '#e6d5ff', fontSize: 12,
          fontWeight: 'bold', letterSpacing: 1, pointerEvents: 'none',
          maxWidth: '92vw', textAlign: 'center',
        }}>{snapState.toast}</div>
      )}
      <div style={{
        position: 'absolute', bottom: '168px', left: '50%', transform: 'translateX(-50%)',
        // Under every menu/panel (was 8000, painted over menus).
        zIndex: 29, opacity: cooling ? 0.55 : 1,
      }}>
        <OrbButton
          art={SNAP_WRAP_ART} accent="#c9a7ff" size={72} active={!cooling}
          ariaLabel={cooling
            ? `Gauntlet cooling, snap ready in ${Math.ceil(snapState.cooldownLeftMs / 1000)} seconds`
            : 'Snap the gauntlet — half the characters in this world turn to dust'}
          onClick={snapState.snap}
        >
          <OrbLabel>{cooling ? `${Math.ceil(snapState.cooldownLeftMs / 1000)}s` : 'SNAP'}</OrbLabel>
        </OrbButton>
      </div>
    </>
  );
}

/**
 * Universal snap host (Merlin Dec 27 2026: the snap move in
 * EVERY realm). ControlsCore mounts this when the traveller is
 * Thanos; `style`/`toastStyle`/`size` come from the shared
 * orientation layout so the orb never overlaps another control
 * in portrait or landscape. The realm answers the registry
 * request with its characters (contract in lib/combat/
 * thanos-snap.js); the law — half, soul heat, cooldown, ghost
 * chain — is the same law the Skyscraper host obeys. The
 * Skyscraper keeps its bespoke host (dummies/companions/dust
 * bursts) and passes hideThanosSnap to ControlsCore so the orb
 * never doubles.
 */
export function UniversalThanosSnap({ world, accent = '#c9a7ff', size = 72, style, toastStyle }) {
  const menuOpen = useSnapMenuOpen();
  const [toast, setToast] = useState('');
  const [cooldownLeftMs, setCooldownLeftMs] = useState(0);
  const toastTimer = useRef(null);

  const showToast = (msg, ms = 5200) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), ms);
  };
  const refreshCooldown = () => {
    try {
      const last = Number(localStorage.getItem(SNAP_STORAGE_KEY)) || 0;
      setCooldownLeftMs(Math.max(0, SNAP_COOLDOWN_MS - (Date.now() - last)));
    } catch { setCooldownLeftMs(0); }
  };
  useEffect(() => {
    refreshCooldown();
    const id = setInterval(refreshCooldown, 1000);
    return () => clearInterval(id);
  }, []);

  const snap = () => {
    const now = Date.now();
    // Ask the realm who is here. Synchronous bus: listeners push
    // their characters into detail.characters before dispatch
    // returns. No answer = empty world, said honestly.
    const detail = { world, characters: [] };
    try {
      window.dispatchEvent(new CustomEvent(SNAP_REGISTRY_EVENT, { detail }));
    } catch { /* bus is a courtesy */ }
    const registry = sanitizeSnapRegistry(detail.characters);
    const soulState = loadSoulControlState();
    let lastSnapAt = 0;
    try { lastSnapAt = Number(localStorage.getItem(SNAP_STORAGE_KEY)) || 0; } catch { /* device copy optional */ }
    const plan = snapPlan({
      characters: registry, killTimes: soulState.killTimes,
      lastSnapAt, now, seed: now,
    });
    if (plan.fizzle) { showToast(plan.message); return; }
    try { localStorage.setItem(SNAP_STORAGE_KEY, String(now)); } catch { /* ignore */ }
    refreshCooldown();
    const byId = new Map(registry.map((c) => [c.id, c]));
    for (const id of plan.killIds) {
      const c = byId.get(id);
      if (c && c.onDust) { try { c.onDust(); } catch { /* realm's dust, realm's problem */ } }
      // Ghost chain: same as any kill — Land of the Dead, soul
      // heat counts it, nobody is deleted from existence.
      recordSoulArrival({
        kind: 'creature', name: c ? c.name : 'Character',
        origin: `${world}-snap`, diedAt: now,
      });
    }
    try {
      window.dispatchEvent(new CustomEvent(SNAP_DUSTED_EVENT, {
        detail: {
          world, killIds: plan.killIds, protectedIds: plan.protectedIds,
          survivorIds: plan.survivorIds, message: plan.message,
        },
      }));
    } catch { /* bus is a courtesy */ }
    showToast(plan.furyWillTrip
      ? 'OMEGA FURY — THE SENTINELS ARE DISPATCHED'
      : plan.message, plan.furyWillTrip ? 9000 : 5200);
  };

  const cooling = cooldownLeftMs > 0;
  if (menuOpen) return null; // never overlay menus; returns on close
  return (
    <>
      {toast && (
        <div role="status" style={{
          position: 'absolute', zIndex: 29,
          background: 'rgba(26,10,40,0.9)', border: '1px solid #c9a7ff',
          borderRadius: 999, padding: '7px 16px', color: '#e6d5ff',
          fontSize: 12, fontWeight: 'bold', letterSpacing: 1,
          pointerEvents: 'none', textAlign: 'center',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          ...toastStyle,
        }}>{toast}</div>
      )}
      <div style={{ position: 'absolute', zIndex: 9, pointerEvents: 'auto', opacity: cooling ? 0.55 : 1, ...style }}>
        <OrbButton
          art={SNAP_WRAP_ART} accent={accent} size={size} active={!cooling}
          ariaLabel={cooling
            ? `Gauntlet cooling, snap ready in ${Math.ceil(cooldownLeftMs / 1000)} seconds`
            : 'Snap the gauntlet — half the characters in this realm turn to dust'}
          onClick={snap}
        >
          <OrbLabel>{cooling ? `${Math.ceil(cooldownLeftMs / 1000)}s` : 'SNAP'}</OrbLabel>
        </OrbButton>
      </div>
    </>
  );
}
