// lib/skyscraper/lightcycle.js — underground red light
// (Merlin Dec 21 2026): entering the underground turns the
// Lightcycle light red for 10 minutes, then it reverts to
// normal. Pure state law; the page persists it in
// localStorage so it survives realm/session reloads sensibly:
// reload underground inside the window stays red with the
// same expiry; reload after expiry stays normal until the
// rider leaves and re-enters (no retrigger by reloading).
export const LIGHTCYCLE_RED_MS = 10 * 60 * 1000; // Merlin: 10 minutes
export const LIGHTCYCLE_RED_COLOR = '#ff1a1a';
export const LIGHTCYCLE_NORMAL_COLOR = '#00ffff';
export const LIGHTCYCLE_RED_STORAGE_KEY = 'olympus-lightcycle-red';

// state: { until, underground } — until = expiry epoch ms.
export function stepLightcycleRed(state, underground, now = Date.now()) {
  const prev = state || { until: 0, underground: false };
  let until = prev.until || 0;
  if (underground && !prev.underground && now >= until) {
    until = now + LIGHTCYCLE_RED_MS; // fresh entry triggers
  }
  return {
    until,
    underground: !!underground,
    red: now < until,
    remainingMs: Math.max(0, until - now),
  };
}
export function lightcycleColor(state, now = Date.now()) {
  return state && now < (state.until || 0)
    ? LIGHTCYCLE_RED_COLOR : LIGHTCYCLE_NORMAL_COLOR;
}
export function formatRedTimer(remainingMs) {
  const s = Math.max(0, Math.ceil(remainingMs / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
