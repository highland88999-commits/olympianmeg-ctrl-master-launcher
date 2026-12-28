// lib/vitals/bridge.js — synchronous universal vitals for plain-JS
// engines/logic hosts (Merlin Dec 21 2026: "delete any localized hp
// and such... this becomes our universal system"). One pool only:
// the same localStorage record lib/vitals/store.js owns, read fresh
// on every call so realm engines and the React store never diverge.
// Writes dispatch 'olympus:vitals-external' so the store adopts them
// (HUD + account sync). In node/tests (no localStorage) an in-memory
// copy of the SAME universal pool stands in — still no per-realm HP.
import {
  sanitizeVitals, emptyVitals, damageVitals, healVitals,
  respawnVitals, spendStaminaVitals, vitalsSummary,
} from './vitals.js';
import { reportContactHole, globalContactHoles } from '../combat/contact-holes.js';
import { executePvpRespawn } from './pvp-respawn-client.js';

const KEY = 'olympus:vitals:v1';
let memory = null;
let lastPersistAt = 0;
function read() {
  try {
    const r = typeof localStorage !== 'undefined' && localStorage.getItem(KEY);
    if (r) {
      const s = sanitizeVitals(JSON.parse(r));
      return s.hp <= 0 ? respawnVitals(s) : s; // never 0-health alive
    }
  } catch {}
  if (!memory) memory = sanitizeVitals(emptyVitals());
  return memory;
}
function write(state, force = true) {
  const s = sanitizeVitals(state);
  memory = s;
  // Per-frame stamina spend must not hammer storage/HUD: persist +
  // notify at most 4x/s unless forced (damage/heal/respawn/death).
  const now = Date.now();
  if (!force && now - lastPersistAt < 250) return s;
  lastPersistAt = now;
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('olympus:vitals-external', { detail: { state: s } }));
    }
  } catch {}
  return s;
}
/** Current universal pools: {hp,maxHp,shield,maxShield,stamina,maxStamina,exhausted,attackMult,...} */
export function vitalsNow() { return vitalsSummary(read()); }
/** Shield-first universal damage. Returns {hp,maxHp,shield,dead,absorbed,hpDamage}. */
export function vitalsDamage(amount, contact = null) {
  const r = damageVitals(read(), amount, Date.now(), contact);
  // Death respawns with pools refilled (Merlin Dec 21: health sat
  // at 0/100 while alive — a dead pool must never persist). The
  // verdict still reports dead so hosts run their ghost chain.
  const state = r.dead ? respawnVitals(r.state) : r.state;
  write(state);
  const s = vitalsSummary(state);
  // Bullet contact leaves a hole in the player (Merlin Dec 21);
  // universal health regeneration closes it as hp climbs back.
  if (r.hpDamage > 0) {
    reportContactHole({
      kind: 'body', weaponClass: (contact && contact.weaponClass) || 'firearm',
      damage: amount, hpDamage: r.hpDamage,
      hpAfter: r.dead ? 0 : s.hp, maxHp: s.maxHp,
      point: (contact && contact.point) || null,
      normal: (contact && contact.normal) || null,
      targetId: 'player', realm: (contact && contact.realm) || null,
      anchor: (contact && contact.anchor) || null,
      offset: (contact && contact.offset) || null,
    });
  }
  // PvP respawn law (Dec 28): player kill -> 400 m from the
  // kill spot, same realm, no reload. Heat/other deaths are
  // untouched — their hosts run their own travel.
  let pvpRespawn = null;
  if (r.dead && r.death && r.death.deathKind === 'player') {
    try { pvpRespawn = executePvpRespawn(r.death); } catch { pvpRespawn = null; }
  }
  return {
    ...s, dead: r.dead, respawned: r.dead, absorbed: r.absorbed,
    hpDamage: r.hpDamage, death: r.death, pvpRespawn,
  };
}
/**
 * Damage dealt BY another player (plain-JS hosts):
 * vitalsDamageByPlayer(25, { killerId, killerLabel, realm,
 * killSpot, killerPos }). Killing blow -> 400 m respawn.
 */
export function vitalsDamageByPlayer(amount, killer = {}) {
  return vitalsDamage(amount, { ...killer, sourceKind: 'player' });
}
export function vitalsHeal(amount) {
  const r = healVitals(read(), amount);
  if (r.healed > 0) {
    write(r.state);
    const s = vitalsSummary(r.state);
    globalContactHoles.updateTargetHealth('player', s.hp, s.maxHp);
  }
  return { ...vitalsSummary(r.state), healed: r.healed };
}
/** Refill shield to its universal max (no-op honestly if none mined yet). */
export function vitalsRefillShield() {
  const s = read(); const sum = vitalsSummary(s);
  if (sum.maxShield > 0 && s.shield < sum.maxShield) { s.shield = sum.maxShield; write(s); }
  return vitalsNow();
}
export function vitalsRespawn() { write(respawnVitals(read())); return vitalsNow(); }
/** Spend universal stamina (saber swings etc). {ok,stamina,maxStamina,exhausted} */
export function vitalsSpendStamina(amount) {
  const r = spendStaminaVitals(read(), amount);
  if (r.ok) write(r.state, r.state.exhausted);
  return { ...vitalsSummary(r.state), ok: r.ok };
}
export function vitalsRefillStamina() {
  const s = read(); const sum = vitalsSummary(s);
  s.stamina = sum.maxStamina; s.exhausted = false; write(s);
  return vitalsNow();
}
/** Test seam: reset the in-memory pool (node only; browser record untouched). */
export function __resetVitalsMemory() { memory = null; }
