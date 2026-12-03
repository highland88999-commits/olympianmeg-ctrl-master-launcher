// lib/greeting-globes/server.js — the Greeting Globes row shape,
// price, share token and media-path rules (server-side).
//
// One globe is $1.00 flat (100 cents, CAD) in every category —
// including sympathy. No grief premium, no upsell tiers. Krampus
// globes stay FREE; the $1.00 is Greeting Globes only.
//
// A globe is bought by a signed-in buyer, paid through Stripe
// Checkout (mode 'payment', price created at checkout time), and
// settled by the webhook, which marks paid_at and issues the share
// token. The friend opens the globe FREE with just the link
// (/greeting-globes?globe=<share_token>) — no sign-in.
//
// Media lives in the public 'greeting-globes' bucket, namespaced
// greeting-globes/<user_id>/ with video- / song- / image- / photo-
// prefixes. Uploads arrive only through service-role signed URLs.
//
// Pure except for the token generator (crypto.randomUUID with a
// Date.now fallback): node tests drive the validators + shape.

import {
  isValidCategory, isValidLightningCount, isValidLightningIntensity,
} from './categories.js';
import {
  isValidNoteAlign, isValidNoteFont, isValidNoteSize,
  isValidParchmentBg, isValidGlobeBg, sanitizeNoteText,
  customFromRow as krampusCustomFromRow,
} from '../krampus/custom.js';

/** $1.00 per globe, flat, in cents (CAD). */
export const GREETING_PRICE_CENTS = 100;

/** The price as the buyer sees it. */
export const GREETING_PRICE_LABEL = '$1.00';

/** The storage bucket for globe media. */
export const GREETING_BUCKET = 'greeting-globes';

/** True for a Storage path that belongs to this user. */
export function isOwnGreetingMediaPath(path, userId) {
  if (typeof path !== 'string' || !path) return false;
  if (typeof userId !== 'string' || !userId) return false;
  return path.startsWith(`greeting-globes/${userId}/`);
}

/** A share token: 24 URL-safe characters. */
export function newShareToken() {
  const uuid = globalThis.crypto && globalThis.crypto.randomUUID
    ? globalThis.crypto.randomUUID().replace(/-/g, '')
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return uuid.slice(0, 24);
}

/** True for a share token shape the routes accept. */
export function isValidShareToken(value) {
  return typeof value === 'string' && /^[A-Za-z0-9]{16,32}$/.test(value);
}

/**
 * The customization of a greeting globe, from a greeting_globes row —
 * the same shape the world carries (the Krampus custom shape, plus
 * the condolences controls and the hosting choice). Null when the row
 * carries none.
 */
export function greetingCustomFromRow(row) {
  if (!row) return null;
  const custom = krampusCustomFromRow(row);
  const base = custom || {
    noteText: null, noteAlign: 'center', noteFont: 'krampus', noteSize: 'm',
    noteBg: 'cream', noteBgImageUrl: null, globeBg: null, globeBgImageUrl: null,
    videoUrl: null, songUrl: null,
  };
  return {
    ...base,
    photoUrl: typeof row.photo_url === 'string' && row.photo_url ? row.photo_url : null,
    lightningCount: isValidLightningCount(row.lightning_count) ? row.lightning_count : 0,
    lightningIntensity: isValidLightningIntensity(row.lightning_intensity) ? row.lightning_intensity : 'soft',
  };
}

/** The public shape of a greeting globe for the API + the world. */
export function greetingGlobeFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    buyerId: row.buyer_id,
    recipientName: typeof row.recipient_name === 'string' ? row.recipient_name : '',
    category: row.category,
    variant: row.variant === 1 ? 1 : 0,
    hosted: row.hosted === true,
    hall: row.hall,
    paid: !!row.paid_at,
    shareToken: typeof row.share_token === 'string' ? row.share_token : null,
    createdAt: row.created_at,
    custom: greetingCustomFromRow(row),
  };
}

/**
 * Validate a create body (POST /api/greeting-globes/globes).
 * Returns { ok: true, value } or { ok: false, error }.
 * The buyer picks the occasion, the recipient's name, the design
 * variant, and whether the globe is hosted in its category's hall.
 */
export function validateGlobeCreate(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Nothing to create.' };
  if (!isValidCategory(body.category)) {
    return { ok: false, error: 'Pick an occasion for your globe.' };
  }
  const recipientName = typeof body.recipientName === 'string' ? body.recipientName.trim().slice(0, 80) : '';
  const variant = body.variant === 1 ? 1 : 0;
  const hosted = body.hosted === true;
  return {
    ok: true,
    value: {
      category: body.category,
      hall: body.category,
      recipientName,
      variant,
      hosted,
    },
  };
}

/**
 * Validate a customize patch (POST /api/greeting-globes/globe/customize).
 * Returns { ok: true, patch } (the DB column patch) or { ok: false, error }.
 * The note keeps the buyer's exact characters — trimmed and capped,
 * never corrected. Media paths must belong to the caller.
 */
export function validateGlobeCustomize(body, userId) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Nothing to save.' };
  const patch = {};
  if ('noteText' in body) {
    if (typeof body.noteText !== 'string') return { ok: false, error: 'The note has to be text.' };
    patch.note_text = sanitizeNoteText(body.noteText) || null;
  }
  if ('noteAlign' in body) {
    if (!isValidNoteAlign(body.noteAlign)) return { ok: false, error: 'Pick left, center or right for the note.' };
    patch.note_align = body.noteAlign;
  }
  if ('noteFont' in body) {
    if (!isValidNoteFont(body.noteFont)) return { ok: false, error: 'That note style is not offered.' };
    patch.note_font = body.noteFont;
  }
  if ('noteSize' in body) {
    if (!isValidNoteSize(body.noteSize)) return { ok: false, error: 'Pick a note size.' };
    patch.note_size = body.noteSize;
  }
  if ('noteBg' in body) {
    if (!isValidParchmentBg(body.noteBg)) return { ok: false, error: 'That parchment background is not offered.' };
    patch.note_bg = body.noteBg;
  }
  if ('globeBg' in body) {
    if (body.globeBg !== null && !isValidGlobeBg(body.globeBg)) {
      return { ok: false, error: 'That globe background is not offered.' };
    }
    patch.globe_bg = body.globeBg;
  }
  if ('recipientName' in body) {
    if (typeof body.recipientName !== 'string') return { ok: false, error: "The recipient's name has to be text." };
    patch.recipient_name = body.recipientName.trim().slice(0, 80);
  }
  if ('hosted' in body) {
    if (typeof body.hosted !== 'boolean') return { ok: false, error: 'Hosted has to be yes or no.' };
    patch.hosted = body.hosted;
  }
  if ('lightningCount' in body) {
    if (!isValidLightningCount(body.lightningCount)) {
      return { ok: false, error: 'Lightning strikes 0, 1, 2 or 3 times.' };
    }
    patch.lightning_count = body.lightningCount;
  }
  if ('lightningIntensity' in body) {
    if (!isValidLightningIntensity(body.lightningIntensity)) {
      return { ok: false, error: 'Pick soft, strong or fierce for the lightning.' };
    }
    patch.lightning_intensity = body.lightningIntensity;
  }
  const ownPath = (path, prefix) => {
    if (typeof path !== 'string' || !path) return false;
    if (!isOwnGreetingMediaPath(path, userId)) return false;
    return path.startsWith(`greeting-globes/${userId}/${prefix}`);
  };
  const mediaPair = (pathKey, urlKey, pathCol, urlCol, prefix) => {
    if (!(pathKey in body) && !(urlKey in body)) return { ok: true };
    if (!ownPath(body[pathKey], prefix)) return { ok: false, error: 'That file does not belong to you.' };
    if (typeof body[urlKey] !== 'string' || !body[urlKey].startsWith('http')) {
      return { ok: false, error: 'That file link is not valid.' };
    }
    patch[pathCol] = body[pathKey];
    patch[urlCol] = body[urlKey];
    return { ok: true };
  };
  for (const [pk, uk, pc, uc, prefix] of [
    ['noteBgImagePath', 'noteBgImageUrl', 'note_bg_image_path', 'note_bg_image_url', 'image-'],
    ['globeBgImagePath', 'globeBgImageUrl', 'globe_bg_image_path', 'globe_bg_image_url', 'image-'],
    ['photoPath', 'photoUrl', 'photo_path', 'photo_url', 'photo-'],
    ['videoPath', 'videoUrl', 'video_path', 'video_url', 'video-'],
    ['songPath', 'songUrl', 'song_path', 'song_url', 'song-'],
  ]) {
    const r = mediaPair(pk, uk, pc, uc, prefix);
    if (!r.ok) return r;
  }
  if (body.removeVideo) { patch.video_path = null; patch.video_url = null; }
  if (body.removeSong) { patch.song_path = null; patch.song_url = null; }
  if (body.removePhoto) { patch.photo_path = null; patch.photo_url = null; }
  if (body.removeNoteBgImage) { patch.note_bg_image_path = null; patch.note_bg_image_url = null; }
  if (body.removeGlobeBgImage) { patch.globe_bg_image_path = null; patch.globe_bg_image_url = null; }
  if (Object.keys(patch).length === 0) return { ok: false, error: 'Nothing to save.' };
  return { ok: true, patch };
}

/** The columns the customize route may touch (for the missing-column fallback). */
export const GREETING_CUSTOM_COLUMNS = [
  'recipient_name', 'hosted', 'note_text', 'note_align', 'note_font', 'note_size', 'note_bg',
  'note_bg_image_path', 'note_bg_image_url', 'globe_bg',
  'globe_bg_image_path', 'globe_bg_image_url',
  'photo_path', 'photo_url', 'video_path', 'video_url', 'song_path', 'song_url',
  'lightning_count', 'lightning_intensity',
];
