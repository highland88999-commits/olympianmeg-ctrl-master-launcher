'use client';
// lib/vitals/store.js — universal vitals persistence: localStorage
// instantly + /api/ui-state preferences.vitals when signed in
// (powerups/backpack pattern), so permanent health/shield/
// stamina/attack upgrades carry across every realm and device.
//
// Any realm can route player damage/heal/sprint through here:
//   import { damagePlayer, healPlayer, sprintDrain } from '@/lib/vitals/store';
// or without an import, via window events (engine/plain-JS hosts):
//   window.dispatchEvent(new CustomEvent('olympus:vitals-damage', { detail: { amount: 8 } }))
//   'olympus:vitals-heal' {amount} · 'olympus:vitals-sprint' {dtSec}
//   'olympus:vitals-respawn'
import { useSyncExternalStore } from 'react';
import { reportContactHole, globalContactHoles } from '@/lib/combat/contact-holes';
import {
  sanitizeVitals, emptyVitals, collectUpgrade, damageVitals,
  healVitals, drainStamina, tickVitals, respawnVitals,
  attackMultiplier, canSprint, vitalsSummary,
} from './vitals.js';
import { executePvpRespawn } from './pvp-respawn-client.js';

const KEY = 'olympus:vitals:v1';
let state = null; let loaded = false; let loadStarted = false;
const listeners = new Set(); let saveTimer = null;
function emit() { for (const fn of [...listeners]) { try { fn(); } catch {} } }
function readLocal() {
  try {
    const r = localStorage.getItem(KEY);
    if (!r) return sanitizeVitals(emptyVitals());
    const s = sanitizeVitals(JSON.parse(r));
    // Never 0-health alive (Merlin Dec 21): a persisted dead pool
    // respawns refilled on load.
    return s.hp <= 0 ? respawnVitals(s) : s;
  } catch { return sanitizeVitals(emptyVitals()); }
}
function setState(next, save = true) {
  state = sanitizeVitals(next);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  emit();
  if (save) { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 800); }
}
async function flush() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    await fetch('/api/ui-state', { method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ preferences: { vitals: state } }) });
  } catch {}
}
export function initVitals() {
  if (loadStarted) return; loadStarted = true;
  if (!loaded) { state = readLocal(); loaded = true; emit(); }
  if (typeof window !== 'undefined') {
    // detail may carry killer attribution ({sourceKind:'player',
    // killerId, killerLabel, realm, killSpot, killerPos}) — the
    // PvP respawn law reads it; heat-tagged damage never does.
    window.addEventListener('olympus:vitals-damage', (e) => damagePlayer(
      e.detail && e.detail.amount, e.detail || null));
    window.addEventListener('olympus:vitals-heal', (e) => healPlayer(e.detail && e.detail.amount));
    window.addEventListener('olympus:vitals-sprint', (e) => sprintDrain(e.detail && e.detail.dtSec));
    window.addEventListener('olympus:vitals-respawn', () => respawnPlayer());
    // Plain-JS engines write the same record via lib/vitals/bridge.js;
    // adopt their state so HUD/account sync stay the one pool.
    window.addEventListener('olympus:vitals-external', (e) => {
      if (e.detail && e.detail.state) setState(e.detail.state);
    });
  }
  (async () => {
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch('/api/ui-state', { headers: { Authorization: `Bearer ${session.access_token}` } });
      const data = await res.json().catch(() => null);
      const remote = data?.preferences?.vitals;
      if (remote && (remote.updatedAt || 0) > (state.updatedAt || 0)) {
        const s = sanitizeVitals(remote);
        setState(s.hp <= 0 ? respawnVitals(s) : s, false);
      }
    } catch {}
  })();
}
export function getVitals() { if (!loaded) { state = readLocal(); loaded = true; } return state; }
export function getVitalsSummary() { return vitalsSummary(getVitals()); }
/** Permanent ATTACK multiplier for the universal ATTACK profile. */
export function permanentAttackMultiplier() { initVitals(); return attackMultiplier(getVitals()); }
export function playerCanSprint() { initVitals(); return canSprint(getVitals()); }

/** Mine an upgrade orb. Returns the collect verdict (ok/reason). */
export function collectUpgradeOrb(type) {
  initVitals();
  const r = collectUpgrade(getVitals(), type);
  if (r.ok) setState(r.state);
  return r;
}
/** Universal player damage: shield first, then health. */
export function damagePlayer(amount, contact = null) {
  initVitals();
  const r = damageVitals(getVitals(), amount, Date.now(), contact);
  // Death respawns refilled; verdict still reports dead for hosts.
  setState(r.dead ? respawnVitals(r.state) : r.state);
  // Contact hole in the player (Merlin Dec 21); regen closes it.
  if (r.hpDamage > 0) {
    const sum = vitalsSummary(r.state);
    reportContactHole({
      kind: 'body', weaponClass: (contact && contact.weaponClass) || 'firearm',
      damage: amount, hpDamage: r.hpDamage,
      hpAfter: r.dead ? 0 : sum.hp, maxHp: sum.maxHp,
      point: (contact && contact.point) || null,
      normal: (contact && contact.normal) || null,
      targetId: 'player', realm: (contact && contact.realm) || null,
      anchor: (contact && contact.anchor) || null,
      offset: (contact && contact.offset) || null,
    });
  }
  // PvP respawn law (Dec 28): killed by another player ->
  // reappear 400 m from the kill spot, same realm, no reload
  // (realm adapter setPose). Heat/other deaths never enter
  // here — their hosts keep their own travel (Land of the
  // Dead / Lake of Fire) exactly as before.
  let pvpRespawn = null;
  if (r.dead && r.death && r.death.deathKind === 'player') {
    try { pvpRespawn = executePvpRespawn(r.death); } catch { pvpRespawn = null; }
  }
  return { ...r, respawned: r.dead, pvpRespawn };
}
/**
 * Damage dealt BY another player — the one-line contract for
 * peer-damage callers: damagePlayerByPlayer(25, { killerId,
 * killerLabel, realm, killSpot, killerPos }). A killing blow
 * through here respawns the victim 400 m away, same realm.
 */
export function damagePlayerByPlayer(amount, killer = {}) {
  return damagePlayer(amount, { ...killer, sourceKind: 'player' });
}
export function healPlayer(amount) {
  initVitals();
  const r = healVitals(getVitals(), amount);
  if (r.healed > 0) {
    setState(r.state);
    const sum = vitalsSummary(r.state);
    globalContactHoles.updateTargetHealth('player', sum.hp, sum.maxHp);
  }
  return r;
}
export function sprintDrain(dtSec) {
  initVitals();
  setState(drainStamina(getVitals(), dtSec));
  return getVitals();
}
export function respawnPlayer() {
  initVitals();
  setState(respawnVitals(getVitals()));
  const sum = vitalsSummary(getVitals());
  globalContactHoles.updateTargetHealth('player', sum.hp, sum.maxHp);
  return getVitals();
}
/** Regen heartbeat (VitalsHud ticks this while mounted). */
export function tickPlayerVitals(dtSec) {
  initVitals();
  const before = getVitals();
  if (before.hp <= 0) { setState(respawnVitals(before)); return getVitals(); }
  const next = tickVitals(before, dtSec);
  // Health regeneration closes the player's contact holes.
  if (next.hp > before.hp) {
    const sum = vitalsSummary(next);
    globalContactHoles.updateTargetHealth('player', sum.hp, sum.maxHp);
  }
  const changed = Math.abs(next.hp - before.hp) > 0.01
    || Math.abs(next.shield - before.shield) > 0.01
    || Math.abs(next.stamina - before.stamina) > 0.01
    || next.exhausted !== before.exhausted;
  if (changed) setState(next);
  return getVitals();
}
export function useVitals() {
  initVitals();
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => getVitals(),
    () => sanitizeVitals(emptyVitals()));
}
