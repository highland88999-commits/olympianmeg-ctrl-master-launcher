// lib/master-world/bookmarks.js — per-user Master World
// bookmarks (Saved + Travelled) and the persistent overlay
// prefs (Merlin Dec 27 2026). Supabase is the home
// (supabase/master-world-bookmarks.sql — run + verified Dec 27
// on Merlin's green light); signed out, everything still works
// on this device and says so honestly.
// A minimized overlay stays minimized: prefs load first and
// the bookmark list is not fetched at all until the orb is
// tapped open again.
import { supabase } from '@/lib/supabase';
import {
  dedupeBookmarks, normaliseOverlayPrefs,
} from './omega-blend';

const DEVICE_KEY = 'master-world-bookmarks-v1';
const PREFS_KEY = 'master-world-overlay-v1';
export const SQL_WAITING = 'Bookmarks are on this device for now — '
  + 'per-user cloud bookmarks wait on the Master World bookmarks SQL '
  + '(supabase/master-world-bookmarks.sql).';

async function user() {
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user || null;
  } catch { return null; }
}
const cloudGone = (e) => /relation|does not exist|schema cache/i
  .test(e?.message || '');

function deviceRead() {
  try {
    const raw = JSON.parse(localStorage.getItem(DEVICE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}
function deviceWrite(list) {
  try { localStorage.setItem(DEVICE_KEY, JSON.stringify(list)); }
  catch { /* private mode: session-only, still works */ }
}
const rowToBookmark = (r) => ({
  id: r.id, kind: r.kind, name: r.name, lat: r.lat, lon: r.lon,
  spanLon: r.span_lon, viewMode: r.view_mode,
  travelMode: r.travel_mode, route: r.route, flag: r.flag,
  createdAt: r.created_at,
});

export async function loadBookmarks() {
  const me = await user();
  if (me) {
    const { data, error } = await supabase
      .from('master_world_bookmarks')
      .select('*').eq('user_id', me.id)
      .order('created_at', { ascending: false }).limit(120);
    if (!error) {
      return { items: dedupeBookmarks((data || []).map(rowToBookmark)),
        source: 'supabase', note: null };
    }
    if (!cloudGone(error)) {
      return { items: dedupeBookmarks(deviceRead()), source: 'device',
        note: error.message };
    }
  }
  return { items: dedupeBookmarks(deviceRead()), source: 'device',
    note: me ? SQL_WAITING : 'Signed out — bookmarks live on this device. Sign in and they follow you.' };
}

export async function addBookmark(b) {
  const item = {
    id: `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: b.kind === 'travelled' ? 'travelled' : 'saved',
    name: String(b.name || 'Master World place').slice(0, 180),
    lat: b.lat, lon: b.lon, spanLon: b.spanLon || 60,
    viewMode: b.viewMode || 'world',
    travelMode: b.travelMode || 'navigation',
    route: b.route || null, flag: b.flag || null,
    createdAt: new Date().toISOString(),
  };
  const me = await user();
  if (me) {
    const { data, error } = await supabase
      .from('master_world_bookmarks')
      .insert({
        user_id: me.id, kind: item.kind, name: item.name,
        lat: item.lat, lon: item.lon, span_lon: item.spanLon,
        view_mode: item.viewMode, travel_mode: item.travelMode,
        route: item.route, flag: item.flag,
      }).select().single();
    if (!error) return { item: rowToBookmark(data), source: 'supabase' };
    if (!cloudGone(error)) return { item, source: 'device', note: error.message };
  }
  deviceWrite(dedupeBookmarks([item, ...deviceRead()]));
  return { item, source: 'device', note: me ? SQL_WAITING : null };
}

export async function removeBookmark(item) {
  const me = await user();
  if (me && item && !String(item.id).startsWith('dev-')) {
    const { error } = await supabase.from('master_world_bookmarks')
      .delete().eq('id', item.id).eq('user_id', me.id);
    if (!error) return { source: 'supabase' };
  }
  deviceWrite(deviceRead().filter((x) => x.id !== (item && item.id)));
  return { source: 'device' };
}

export async function loadOverlayPrefs() {
  const me = await user();
  if (me) {
    const { data, error } = await supabase
      .from('master_world_overlay_prefs')
      .select('*').eq('user_id', me.id).maybeSingle();
    if (!error && data) {
      return { prefs: normaliseOverlayPrefs({
        minimized: data.minimized, tab: data.tab,
        travelMode: data.travel_mode,
        // Panel-minimized has no cloud column yet (no SQL in
        // this round): the device copy carries it, honest.
        panelMinimized: devicePrefs().panelMinimized,
      }), source: 'supabase' };
    }
    if (error && !cloudGone(error)) {
      return { prefs: devicePrefs(), source: 'device', note: error.message };
    }
    if (!error) return { prefs: devicePrefs(), source: 'supabase' };
  }
  return { prefs: devicePrefs(), source: 'device',
    note: me ? SQL_WAITING : null };
}
function devicePrefs() {
  try {
    return normaliseOverlayPrefs(
      JSON.parse(localStorage.getItem(PREFS_KEY) || 'null'));
  } catch { return normaliseOverlayPrefs(null); }
}

export async function saveOverlayPrefs(prefs) {
  const clean = normaliseOverlayPrefs(prefs);
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(clean)); }
  catch { /* session-only */ }
  const me = await user();
  if (me) {
    const { error } = await supabase.from('master_world_overlay_prefs')
      .upsert({
        user_id: me.id, minimized: clean.minimized, tab: clean.tab,
        travel_mode: clean.travelMode,
        updated_at: new Date().toISOString(),
      });
    if (!error) return { source: 'supabase' };
    if (!cloudGone(error)) return { source: 'device', note: error.message };
  }
  return { source: 'device', note: me ? SQL_WAITING : null };
}
