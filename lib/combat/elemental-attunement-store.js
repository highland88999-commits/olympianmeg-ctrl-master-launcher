'use client';
// lib/combat/elemental-attunement-store.js — attunement
// persistence: localStorage instantly + /api/ui-state
// preferences.elemental_attunement when signed in (the vitals /
// powerups pattern), so the attunement earned in the
// Monsterverse travels into every world and across devices.
// The route allowlists the key and sanitizes with the pure law
// (lib/combat/elemental-attunement.js) — no SQL, no new table.
//
// Earn hook for a collect site (Hollow Earth orb pickup):
//   import { earnElementalOrb } from '@/lib/combat/elemental-attunement-store';
//   for (const o of collected) earnElementalOrb(o.element);
// Plain-JS hosts without an import can dispatch instead:
//   window.dispatchEvent(new CustomEvent(
//     'olympus:elemental-orb-earned', { detail: { element: 'fire' } }))
// Every earn/equip also broadcasts 'olympus:elemental-attunement'
// { state, summary } so scene hosts can refresh an aura live.
import { useSyncExternalStore } from 'react';
import {
  ATTUNEMENT_STORAGE_KEY, ATTUNEMENT_UI_STATE_KEY,
  attunementDamageMultiplier, attunementSummary, auraFor,
  earnAttunement, emptyAttunement, equipPrimary, equipSecondary,
  mergeAttunement, sanitizeAttunement,
} from './elemental-attunement.js';
import {
  effectiveAttunementForCharacter, effectiveAttunementSummary,
  wizardElementalFor, wizardElementalSummary,
} from '../characters/wizard-elemental.js';

let state = null;
let loaded = false;
let loadStarted = false;
const listeners = new Set();
let saveTimer = null;

function emit() {
  for (const fn of [...listeners]) { try { fn(); } catch {} }
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('olympus:elemental-attunement', {
        detail: { state, summary: attunementSummary(state) },
      }));
    }
  } catch {}
}

function readLocal() {
  try {
    const raw = localStorage.getItem(ATTUNEMENT_STORAGE_KEY);
    return raw ? sanitizeAttunement(JSON.parse(raw)) : emptyAttunement();
  } catch {
    return emptyAttunement();
  }
}

function setState(next, save = true) {
  state = sanitizeAttunement(next);
  try { localStorage.setItem(ATTUNEMENT_STORAGE_KEY, JSON.stringify(state)); } catch {}
  emit();
  if (save) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 800);
  }
}

async function flush() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    await fetch('/api/ui-state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ preferences: { [ATTUNEMENT_UI_STATE_KEY]: state } }),
    });
  } catch {}
}

export function initElementalAttunement() {
  if (loadStarted) return;
  loadStarted = true;
  if (!loaded) { state = readLocal(); loaded = true; }
  if (typeof window !== 'undefined') {
    window.addEventListener('olympus:elemental-orb-earned', (e) => {
      const detail = (e && e.detail) || {};
      earnElementalOrb(detail.element, detail.count || 1);
    });
  }
  (async () => {
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch('/api/ui-state', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => null);
      const remote = data?.preferences?.[ATTUNEMENT_UI_STATE_KEY];
      if (!remote) {
        // Signed in, nothing stored yet: push the device copy up
        // so orbs earned before sign-in reach the account.
        if (state && state.updatedAt > 0) flush();
        return;
      }
      // Lifetime counts merge by per-element max (permanent —
      // a stale copy never un-earns); equip choices follow the
      // newer copy. If the merge grew past the account copy,
      // push it back so both sides converge.
      const merged = mergeAttunement(state, remote);
      const grewPastRemote = JSON.stringify(merged) !== JSON.stringify(sanitizeAttunement(remote));
      setState(merged, grewPastRemote);
    } catch {}
  })();
}

export function getElementalAttunement() {
  if (!loaded) { state = readLocal(); loaded = true; }
  return state;
}

/** The embodied character id the wizard-elemental law reads:
 *  an Earth extension wizard pick wins on Earth, otherwise the
 *  travelling/profile pick. Device mirrors only — the account
 *  attunement ledger itself is never touched by innate power. */
function currentCharacterId() {
  try {
    const ext = localStorage.getItem('olympus.earthCharacterExt');
    if (ext && wizardElementalFor(ext)) return ext;
    return localStorage.getItem('olympus.profileCharacterId');
  } catch {
    return null;
  }
}

/** The current character's wizard elemental assignment, or
 *  null when the embodied character is not a wizard. */
export function currentWizardElemental() {
  return wizardElementalSummary(currentCharacterId());
}

/** Effective attunement: wizard innate primary leads, earned
 *  account attunement rides underneath (wizard-elemental.js).
 *  Pass a characterId to read for a specific character. */
export function getEffectiveElementalAttunement(characterId) {
  initElementalAttunement();
  return effectiveAttunementForCharacter(
    getElementalAttunement(),
    characterId === undefined ? currentCharacterId() : characterId,
  );
}

/** Summary rows + aura + progress for HUDs. Slots/aura are the
 *  effective (wizard-led) read; earned counts stay honest. */
export function getAttunementSummary() {
  initElementalAttunement();
  return effectiveAttunementSummary(getElementalAttunement(), currentCharacterId());
}

/** The travelling aura read, or null when nothing is equipped
 *  and the embodied character carries no innate element. */
export function currentAura() {
  return auraFor(getEffectiveElementalAttunement());
}

/**
 * Damage multiplier against a target element (1 when the target
 * element is unknown/absent — realms with no elements are never
 * taxed). Combat hosts call this where the target element is
 * known; useCombatMode applies it when given targetElement.
 */
export function currentAttunementMultiplier(targetElement, characterId) {
  return attunementDamageMultiplier(
    getEffectiveElementalAttunement(characterId), targetElement);
}

/**
 * Earn orbs of an element — THE collect hook. Returns the pure
 * verdict { ok, firstUnlock, autoEquipped,
 * secondaryJustUnlocked, totalEarned, state, ... } so the host
 * can notice a first unlock / secondary unlock.
 */
export function earnElementalOrb(element, count = 1) {
  initElementalAttunement();
  const verdict = earnAttunement(getElementalAttunement(), element, count);
  if (verdict.ok) setState(verdict.state);
  return verdict;
}

/** Equip/clear the primary element. Returns { ok, reason, state }. */
export function equipPrimaryElement(element) {
  initElementalAttunement();
  const verdict = equipPrimary(getElementalAttunement(), element);
  if (verdict.ok) setState(verdict.state);
  return verdict;
}

/** Equip/clear the secondary element. Returns { ok, reason, state }. */
export function equipSecondaryElement(element) {
  initElementalAttunement();
  const verdict = equipSecondary(getElementalAttunement(), element);
  if (verdict.ok) setState(verdict.state);
  return verdict;
}

export function useElementalAttunement() {
  initElementalAttunement();
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => getElementalAttunement(),
    () => emptyAttunement(),
  );
}
