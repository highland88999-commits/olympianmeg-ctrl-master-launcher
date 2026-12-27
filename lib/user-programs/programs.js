// lib/user-programs/programs.js — User Programs (Merlin Dec 26
// 2026): the four empty god planets — Hades, Mictlan, Naraka,
// Plutus, god names kept — come back as the User Programs
// category. Each carries 14 claimable "Add your link" portals.
// A claim is a link plus a video or still for the doorway face;
// no duplicates anywhere (one normalized link, one slot, one
// portal per person per planet — unique constraints in
// supabase/user-programs.sql, written but NOT run: Merlin's SQL
// gate). Until that SQL runs the gate is honestly locked.
//
// Pure module: no JSX, no DOM at import time.

export const USER_PROGRAM_GODS = Object.freeze([
  'Hades', 'Mictlan', 'Naraka', 'Plutus',
]);
export const USER_PROGRAM_SLOTS = 14;
export const USER_PROGRAM_CATEGORY = 'User Programs';

export const USER_PROGRAMS_LOCKED_MESSAGE =
  'This gate is locked for now — claims open once Merlin runs the User Programs tables. Your link is not saved yet.';

/** Is this god one of the four User Programs planets? */
export function isUserProgramGod(god) {
  return USER_PROGRAM_GODS.some(
    (g) => g.toLowerCase() === String(god || '').toLowerCase());
}

/** Canonical god name ('hades' -> 'Hades'), or null. */
export function userProgramGod(god) {
  return USER_PROGRAM_GODS.find(
    (g) => g.toLowerCase() === String(god || '').toLowerCase()) || null;
}

const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|ref$|si$)/;

/**
 * Normalize a claim link for duplicate detection: https only,
 * host lowercased without www, tracking params and fragment
 * dropped, trailing slash dropped. Null when not a real
 * https link a portal can stand on.
 */
export function normalizeProgramUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || '').trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (!host.includes('.')) return null;
  const params = [...url.searchParams.entries()]
    .filter(([k]) => !TRACKING_PARAMS.test(k))
    .sort(([a], [b]) => a.localeCompare(b));
  const query = params.length
    ? '?' + params.map(([k, v]) => `${k}=${v}`).join('&') : '';
  const path = url.pathname.replace(/\/+$/, '') || '';
  return `https://${host}${path}${query}`;
}

const VIDEO_EXT = /\.(mp4|webm|mov)(\?|$)/i;
const STILL_EXT = /\.(png|jpe?g|webp|gif|avif)(\?|$)/i;

/** 'video' | 'still' | null for a doorway media link. */
export function mediaKindFor(mediaUrl) {
  const s = String(mediaUrl || '');
  if (VIDEO_EXT.test(s)) return 'video';
  if (STILL_EXT.test(s)) return 'still';
  return null;
}

/**
 * Validate one claim. Returns { ok, value } or { ok:false, error }
 * with a plain-English reason the gate can show as-is.
 */
export function validateClaim(body) {
  const god = userProgramGod(body?.god);
  if (!god) return { ok: false, error: 'That planet does not take user programs.' };
  const slot = Number(body?.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > USER_PROGRAM_SLOTS) {
    return { ok: false, error: `Pick a portal from 1 to ${USER_PROGRAM_SLOTS}.` };
  }
  const title = String(body?.title || '').trim().replace(/\s+/g, ' ');
  if (title.length < 2 || title.length > 60) {
    return { ok: false, error: 'Give your program a name (2 to 60 characters).' };
  }
  const url = String(body?.url || '').trim();
  const normalizedUrl = normalizeProgramUrl(url);
  if (!normalizedUrl) {
    return { ok: false, error: 'Your link must be a real https:// address.' };
  }
  const mediaUrl = String(body?.mediaUrl || '').trim();
  let mediaKind = null;
  if (mediaUrl) {
    if (!normalizeProgramUrl(mediaUrl)) {
      return { ok: false, error: 'The video or picture link must be a real https:// address.' };
    }
    mediaKind = mediaKindFor(mediaUrl);
    if (!mediaKind) {
      return { ok: false, error: 'The doorway face needs a video (.mp4/.webm) or a picture (.png/.jpg/.webp).' };
    }
  }
  return {
    ok: true,
    value: { god, slot, title, url, normalizedUrl, mediaUrl: mediaUrl || null, mediaKind },
  };
}

/**
 * The 14 portals standing on a User Programs planet, claimed
 * rows folded in. Unclaimed portals read "Add your link" and
 * carry no route — tapping one opens the claim gate, never a
 * dead doorway. Claimed portals link out to the user's program.
 */
export function slotPortals(god, claimedRows) {
  const canonical = userProgramGod(god);
  if (!canonical) return [];
  const bySlot = new Map(
    (claimedRows || [])
      .filter((r) => userProgramGod(r.god) === canonical)
      .map((r) => [Number(r.slot), r]));
  return Array.from({ length: USER_PROGRAM_SLOTS }, (_, i) => {
    const slot = i + 1;
    const row = bySlot.get(slot) || null;
    return {
      key: `user-${canonical.toLowerCase()}-${slot}`,
      route: row ? row.url : null,
      title: row ? row.title : 'Add your link',
      userProgram: true,
      god: canonical,
      slot,
      claimed: Boolean(row),
      mediaUrl: row ? (row.media_url || row.mediaUrl || null) : null,
      mediaKind: row ? (row.media_kind || row.mediaKind || null) : null,
    };
  });
}

/**
 * Example prompts to hand Muse for a portal video — shown in
 * the claim gate so a user can copy one, fill in their program,
 * and bring back a doorway face that fits the portal.
 */
export const PORTAL_VIDEO_PROMPT_EXAMPLES = Object.freeze([
  'Muse, make me a 10-second looping portal video for my program "[name]": [what it does in one line]. Portrait 3:4, no text, no logos, slow push-in, ends where it starts so it loops clean.',
  'Muse, I need a doorway face for my Olympus portal. Program: [name] — [one line]. Style: [colors / mood]. 10 seconds, portrait, seamless loop, nothing that needs reading.',
  'Muse, turn this picture into a living portal video: gentle motion, light breathing through it, 10-second seamless loop, portrait 3:4, no text added.',
  'Muse, no video yet — make me a still doorway picture for "[name]": [scene], portrait 3:4, bold shapes that read from far away, no words.',
]);
