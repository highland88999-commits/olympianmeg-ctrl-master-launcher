// lib/world/overlay-prefs.js — persistent overlay minimize
// (Merlin Dec 27 2026): "minimize button, once minimized it
// won't load again per user."
//
// The realm INFO overlay (ControlsCore) used to auto-load on
// every entry for 7 s. Now it carries a MIN orb: tap it and the
// overlay never auto-loads again for that user — the INFO orb
// still opens it by hand, and opening it by hand un-minimizes
// (the user asked for it back). BACK still just closes it for
// this visit without touching the saved choice.
//
// Persistence, per user: Supabase public.overlay_prefs
// (supabase/overlay-prefs.sql — WRITTEN, NOT RUN; Merlin's SQL
// gate). Until he green-lights it, and signed out, the choice
// lives on the device and the UI note says so honestly — the
// Master World bookmarks pattern (lib/master-world/bookmarks.js).
//
// Why not reuse master_world_overlay_prefs (already run +
// verified)? That table is one row per user with ONE minimized
// flag, and that flag is the Master World bookmark overlay's.
// Sharing it would couple the two overlays: minimizing the realm
// INFO overlay would minimize the bookmarks and vice versa.
// overlay_prefs is keyed (user_id, overlay_key) so every overlay
// keeps its own minimized choice.
//
// The pure half (sanitize/keys) is node-tested; the store half
// lazy-imports supabase so importing this module never drags the
// client into a realm that only wants the constants.

export const INFO_OVERLAY_KEY = 'realm-info';
export const OVERLAY_PREFS_DEVICE_PREFIX = 'olympus:overlay-minimized:';
export const OVERLAY_SQL_WAITING = 'Overlay choice is on this device for now — '
  + 'per-user cloud overlay prefs wait on the overlay prefs SQL '
  + '(supabase/overlay-prefs.sql).';

/** Only a strictly-boolean minimized survives; default expanded. */
export function sanitizeOverlayMinimized(raw) {
  if (typeof raw === 'boolean') return raw;
  if (raw && typeof raw === 'object') return raw.minimized === true;
  return false;
}

export function overlayDeviceKey(overlayKey = INFO_OVERLAY_KEY) {
  return `${OVERLAY_PREFS_DEVICE_PREFIX}${overlayKey}`;
}

function deviceRead(overlayKey) {
  try {
    return sanitizeOverlayMinimized(
      JSON.parse(localStorage.getItem(overlayDeviceKey(overlayKey)) || 'null'));
  } catch { return false; }
}
function deviceWrite(overlayKey, minimized) {
  try {
    localStorage.setItem(overlayDeviceKey(overlayKey),
      JSON.stringify({ minimized: !!minimized }));
  } catch { /* private mode: session-only, still works */ }
}

const cloudGone = (e) => /relation|does not exist|schema cache/i
  .test((e && e.message) || '');

async function cloud() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase.auth.getUser();
    return { supabase, me: (data && data.user) || null };
  } catch { return { supabase: null, me: null }; }
}

/**
 * Load one overlay's minimized choice. Device copy answers
 * instantly (the overlay must not flash open before the cloud
 * replies — callers seed from `deviceMinimized()` first, then
 * reconcile with this). Cloud row, when it exists, wins.
 * Returns { minimized, source: 'supabase'|'device', note }.
 */
export function deviceMinimized(overlayKey = INFO_OVERLAY_KEY) {
  return deviceRead(overlayKey);
}

export async function loadOverlayMinimized(overlayKey = INFO_OVERLAY_KEY) {
  const { supabase, me } = await cloud();
  if (supabase && me) {
    const { data, error } = await supabase
      .from('overlay_prefs')
      .select('minimized')
      .eq('user_id', me.id).eq('overlay_key', overlayKey)
      .maybeSingle();
    if (!error && data) {
      const minimized = sanitizeOverlayMinimized(data);
      deviceWrite(overlayKey, minimized); // keep the instant copy true
      return { minimized, source: 'supabase', note: null };
    }
    if (error && !cloudGone(error)) {
      return { minimized: deviceRead(overlayKey), source: 'device', note: error.message };
    }
    if (!error) return { minimized: deviceRead(overlayKey), source: 'supabase', note: null };
  }
  return {
    minimized: deviceRead(overlayKey), source: 'device',
    note: me ? OVERLAY_SQL_WAITING : null,
  };
}

/** Save one overlay's minimized choice (device instantly, cloud per user). */
export async function saveOverlayMinimized(minimized, overlayKey = INFO_OVERLAY_KEY) {
  deviceWrite(overlayKey, minimized);
  const { supabase, me } = await cloud();
  if (supabase && me) {
    const { error } = await supabase.from('overlay_prefs').upsert({
      user_id: me.id, overlay_key: overlayKey,
      minimized: !!minimized, updated_at: new Date().toISOString(),
    });
    if (!error) return { source: 'supabase', note: null };
    if (!cloudGone(error)) return { source: 'device', note: error.message };
  }
  return { source: 'device', note: me ? OVERLAY_SQL_WAITING : null };
}
