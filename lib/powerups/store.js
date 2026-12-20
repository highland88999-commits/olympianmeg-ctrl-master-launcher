'use client';
// lib/powerups/store.js — persistence: localStorage instantly +
// /api/ui-state preferences.powerups when signed in (backpack pattern),
// so powerups carry across realms and devices.
import { useSyncExternalStore } from 'react';
import { emptyPowerups, sanitizePowerups, grantPowerup, absorbDamage } from './powerups.js';
const KEY = 'olympus:powerups:v1';
let state = null; let loaded = false; let loadStarted = false;
const listeners = new Set(); let saveTimer = null;
function emit() { for (const fn of [...listeners]) { try { fn(); } catch {} } }
function readLocal() {
  try { const r = localStorage.getItem(KEY); return r ? sanitizePowerups(JSON.parse(r)) : emptyPowerups(); }
  catch { return emptyPowerups(); }
}
function setState(next, save = true) {
  state = sanitizePowerups(next);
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
      body: JSON.stringify({ preferences: { powerups: state } }) });
  } catch {}
}
export function initPowerups() {
  if (loadStarted) return; loadStarted = true;
  if (!loaded) { state = readLocal(); loaded = true; emit(); }
  (async () => {
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch('/api/ui-state', { headers: { Authorization: `Bearer ${session.access_token}` } });
      const data = await res.json().catch(() => null);
      const remote = data?.preferences?.powerups;
      if (remote && (remote.updatedAt || 0) > (state.updatedAt || 0)) setState(remote, false);
    } catch {}
  })();
}
export function getPowerups() { if (!loaded) { state = readLocal(); loaded = true; } return state; }
export function grantPowerupDrop(type) { initPowerups(); setState(grantPowerup(getPowerups(), type)); return getPowerups(); }
export function absorbWithShield(dmg) {
  initPowerups();
  const r = absorbDamage(getPowerups(), dmg);
  if (r.absorbed > 0) setState(r.state);
  return r;
}
export function usePowerups() {
  initPowerups();
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => getPowerups(),
    () => emptyPowerups());
}
