// lib/venus-wifi/server.js
// Server-only helpers for the Venus WiFi routes. Never import from
// client components.
//
// Access pattern (same shape as the ORACLE / wallet features):
//  * The venus_wifi_spots table has RLS on and NO public policies, so
//    direct PostgREST access is deny-all. Every read and write flows
//    through these routes with the service client.
//  * Reads select PUBLIC_SPOT_COLUMNS — an explicit list that omits
//    contributor_id — so who logged a spot can never leak. Contributions
//    are published anonymously: network name + location only.
//  * Writes require a signed-in user (Bearer token), verified here.
//
// The accuracy_m column arrives with supabase/venus-wifi-spots.sql
// (Merlin, Dec 24 2026). Until that SQL runs, reads and writes fall
// back to the original column set instead of failing, so the map
// keeps working in either order: code first or SQL first.

import { getServiceClient } from '@/lib/economy/supabase';
import { expiryCutoffIso } from './spots.js';

export { getServiceClient };

// The explicit public column list. contributor_id is private, forever.
export const PUBLIC_SPOT_COLUMNS =
  'id, ssid, open_free, lat, lng, note, confirmations, accuracy_m, first_seen, last_confirmed, updated_at';
export const PUBLIC_SPOT_COLUMNS_LEGACY =
  'id, ssid, open_free, lat, lng, note, confirmations, first_seen, last_confirmed, updated_at';

const MAX_ROWS = 10000; // community-map scale guard for JS-side geo math

/** True when an error is the not-yet-added accuracy_m column. */
export function isMissingAccuracyColumn(error) {
  const msg = String(error?.message || error || '');
  return /accuracy_m/.test(msg) && /(does not exist|column|schema cache)/i.test(msg);
}

/** Require a signed-in user. Throws with .status (401) like the wallet gate. */
export async function requireUser(req, admin) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    const e = new Error('Sign in to add to the map.');
    e.status = 401;
    throw e;
  }
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    const e = new Error('Your session has expired. Please sign in again.');
    e.status = 401;
    throw e;
  }
  return data.user;
}

/** All live (not expired) spots, public columns only, freshest first. */
export async function fetchLiveSpots(admin, now = Date.now()) {
  const run = (columns) =>
    admin
      .from('venus_wifi_spots')
      .select(columns)
      .gte('last_confirmed', expiryCutoffIso(now))
      .order('last_confirmed', { ascending: false })
      .limit(MAX_ROWS);
  let { data, error } = await run(PUBLIC_SPOT_COLUMNS);
  if (error && isMissingAccuracyColumn(error)) {
    ({ data, error } = await run(PUBLIC_SPOT_COLUMNS_LEGACY));
  }
  if (error) throw new Error('Could not load the WiFi map.');
  return data || [];
}

/** Candidate rows for the duplicate merge: same SSID, any age. */
export async function fetchMergeCandidates(admin, ssid) {
  // Escape ilike wildcards so an SSID containing % or _ matches literally.
  const pattern = String(ssid).replace(/[%_\\]/g, (c) => `\\${c}`);
  const run = (columns) =>
    admin.from('venus_wifi_spots').select(columns).ilike('ssid', pattern).limit(500);
  let { data, error } = await run(PUBLIC_SPOT_COLUMNS);
  if (error && isMissingAccuracyColumn(error)) {
    ({ data, error } = await run(PUBLIC_SPOT_COLUMNS_LEGACY));
  }
  if (error) throw new Error('Could not check for a duplicate spot.');
  return data || [];
}

/**
 * Insert or update a spot, keeping GPS accuracy when the column
 * exists and retrying without it until the SQL has run. `build`
 * receives the column list to select back and whether accuracy may
 * be written, and returns the Supabase query promise.
 */
export async function writeSpotWithAccuracyFallback(build) {
  let result = await build(PUBLIC_SPOT_COLUMNS, true);
  if (result.error && isMissingAccuracyColumn(result.error)) {
    result = await build(PUBLIC_SPOT_COLUMNS_LEGACY, false);
  }
  return result;
}
