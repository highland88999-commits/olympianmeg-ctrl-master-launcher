// lib/krampus/custom.js — the Greeting Globes customization, folded
// into Krampus (Merlin, Dec 2 ~02:00: "Fold it into this Krampus
// build"; "Krampus won't be paid" — Krampus globes stay FREE, no
// charge, no checkout; the $1.00 price is Greeting Globes only).
//
// What folds in (Greeting Globes plan, ~/workspace/greeting-globes/
// PLAN.md §4.3, §5, §6, §7, §8):
//   - a parchment note on a globe: blank by default, the owner types
//     into a text box, alignment left/center/right, the parchment
//     size adjusts to the text, the words in the Krampus lettering
//     style by default with font style + size changeable, the
//     letters see-through with an outline that adjusts to the video
//     behind it so they are always visible, Gemini spell-check as
//     suggestions only (never a silent rewrite)
//   - customizable backgrounds, images, 1 video per globe (max
//     8 MB, 30 s, 720x720), 1 attached song (plays once when
//     opened, ends, replay orb at will)
//   - the base button on a globe opens/closes its attached
//     parchment (toggle); menus in the minimizable/expandable orb
//     shape where they apply
//   - NO payment anywhere in Krampus: no price, no checkout, no
//     paywall on any of this
//
// What does NOT fold in (the Greeting Globes program itself, a
// separate build): the $1.00 checkout, the category/occasion system,
// the occasion halls and holiday canyons, the house song library,
// the portal-roster registration for /greeting-globes.
//
// Who writes a note — FLAGGED READING (Dec 2 ~02:00, Merlin to
// correct): the note belongs to the globe's OWNER. "Friend globes"
// in the order is read as globes shared WITH a friend — the owner's
// note travels with the share link and the friend reads it. The
// hall's friend-photo globes have no owner in the system, so they
// carry no note and no parchment button. If Merlin meant the hall's
// friend globes to carry notes, that needs an owner/notes source
// for them.
//
// The video + song audio rule (Dec 2 ~02:00, builder's call): on
// entering a globe, if it has a video the video plays WITH audio —
// the video speaks first. The song then does NOT auto-play; the
// replay orb plays it once, and while the song replays the video
// plays silent (its sound comes back next time you step inside).
// With no video, the song plays once on entering, then stops.
// No auto-loop, ever.
//
// The song is the buyer's OWN recording only (their voice, singing,
// playing an instrument). No house library in this round (that is
// Greeting Globes Phase 5) and no lifted chart songs — the
// customizer says so in plain words at upload time.
//
// The video's 30 s / 720x720 limits are client-declared: the phone
// reports the file's duration before upload and the customizer shows
// the rule in plain words ("keep it under 30 seconds and 720x720").
// The server hard-enforces size (8 MB) and type (video/mp4); it
// cannot probe a file's duration without ffprobe, so duration and
// dimensions are not server-verified. Recorded honestly, not
// claimed otherwise.
//
// The spell-check is spelling ONLY, for every note (the plan's
// sad-globe rule — spelling, never tone or wording — applied to all
// Krampus notes, since Krampus globes carry no occasion category).
//
// Pure: no DOM, no React, no three.js — node tests drive this module.

import { SELF_GLOBE_IMAGE_TYPES, SELF_GLOBE_IMAGE_MAX_BYTES } from './halls.js';

// --- the note -----------------------------------------------------------

/** A note stays a note: long enough for a letter, short enough to read. */
export const NOTE_MAX_CHARS = 2000;

/** The alignment choices the buyer picks (left / center / right). */
export const NOTE_ALIGNMENTS = ['left', 'center', 'right'];

/**
 * The font styles for the note's words. 'krampus' is the default —
 * the Krampus lettering style (the ornate serif of the title card).
 * The families are web-safe stacks: the exact dripping-gold font
 * is owed (no such font exists in the repo), so the Krampus style
 * is Georgia serif, bold — the same family the title card was
 * rendered in.
 */
export const NOTE_FONTS = {
  krampus: { label: 'Krampus', family: 'Georgia, "Times New Roman", serif', weight: 700 },
  handwritten: { label: 'Handwritten', family: '"Segoe Script", "Bradley Hand", "Comic Sans MS", cursive', weight: 400 },
  serif: { label: 'Serif', family: 'Georgia, "Times New Roman", serif', weight: 400 },
  sans: { label: 'Plain', family: 'system-ui, -apple-system, sans-serif', weight: 400 },
};

/** The font sizes the buyer picks (pixels on the parchment). */
export const NOTE_SIZES = { s: 16, m: 20, l: 26 };

/** The parchment backgrounds (house set) + a free colour pick. */
export const PARCHMENT_BGS = {
  cream: '#f7ecd2',
  aged: '#e8d5a8',
  'pale-blue': '#dbe9f2',
  blush: '#f2dbe0',
};

// --- the globe's look ---------------------------------------------------

/** House presets for the globe's backdrop colour + a free colour pick. */
export const GLOBE_BG_PRESETS = ['#0a1226', '#1c2c4e', '#5a0e0e', '#0a1f14', '#241a10'];

// --- video + song -------------------------------------------------------
// Greeting Globes plan §6 (video) and §8 (song): the max-size decisions.

/** One video per globe: H.264 + AAC in mp4, max 8 MB, 30 s, 720x720. */
export const GLOBE_VIDEO_TYPES = new Set(['video/mp4']);
export const GLOBE_VIDEO_MAX_BYTES = 8 * 1024 * 1024;
export const GLOBE_VIDEO_MAX_SECONDS = 30;
export const GLOBE_VIDEO_SIZE = 720;

/** One song per globe: MP3 or AAC at 128 kbps, max 5 MB, 3 min. */
export const GLOBE_SONG_TYPES = new Set(['audio/mpeg', 'audio/aac', 'audio/mp4']);
export const GLOBE_SONG_MAX_BYTES = 5 * 1024 * 1024;
export const GLOBE_SONG_MAX_SECONDS = 180;

export const GLOBE_SONG_EXT_BY_TYPE = {
  'audio/mpeg': 'mp3',
  'audio/aac': 'aac',
  'audio/mp4': 'm4a',
};

/** Images (globe backdrop, parchment background): the photo rules. */
export const GLOBE_IMAGE_TYPES = SELF_GLOBE_IMAGE_TYPES;
export const GLOBE_IMAGE_MAX_BYTES = SELF_GLOBE_IMAGE_MAX_BYTES;

// --- validators ---------------------------------------------------------

/** True for a #rrggbb colour (the free colour pick). */
export function isValidHex(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

/** True for a note alignment the customizer offers. */
export function isValidNoteAlign(value) {
  return typeof value === 'string' && NOTE_ALIGNMENTS.includes(value);
}

/** True for a note font style the customizer offers. */
export function isValidNoteFont(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NOTE_FONTS, value);
}

/** True for a note size key (s / m / l). */
export function isValidNoteSize(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NOTE_SIZES, value);
}

/**
 * True for a parchment background: a house preset key or a free #hex
 * colour. The background never fights the ink: the page checks the
 * luminance (see parchmentLuminance) and picks the outline from it.
 */
export function isValidParchmentBg(value) {
  if (typeof value !== 'string' || !value) return false;
  if (Object.prototype.hasOwnProperty.call(PARCHMENT_BGS, value)) return true;
  return isValidHex(value);
}

/** True for a globe backdrop colour: a house preset or a free #hex. */
export function isValidGlobeBg(value) {
  if (typeof value !== 'string' || !value) return false;
  if (GLOBE_BG_PRESETS.includes(value)) return true;
  return isValidHex(value);
}

/** The note text, kept exactly as the buyer spelled it — trimmed and capped, never corrected. */
export function sanitizeNoteText(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, NOTE_MAX_CHARS);
}

/** True for a video upload the routes accept: mp4, in size. */
export function isValidGlobeVideoUpload(contentType, sizeBytes) {
  if (!GLOBE_VIDEO_TYPES.has(contentType)) return false;
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return false;
  return sizeBytes <= GLOBE_VIDEO_MAX_BYTES;
}

/** True for a song upload the routes accept: MP3/AAC, in size. */
export function isValidGlobeSongUpload(contentType, sizeBytes) {
  if (!GLOBE_SONG_TYPES.has(contentType)) return false;
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return false;
  return sizeBytes <= GLOBE_SONG_MAX_BYTES;
}

/** True for a backdrop/parchment image upload: an image, in size. */
export function isValidGlobeImageUpload(contentType, sizeBytes) {
  if (!GLOBE_IMAGE_TYPES.has(contentType)) return false;
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return false;
  return sizeBytes <= GLOBE_IMAGE_MAX_BYTES;
}

/** True for a client-declared video length (seconds, 30 s cap). */
export function isValidGlobeVideoSeconds(seconds) {
  if (seconds === null || seconds === undefined) return true; // unknown: size + type are the hard gates
  return Number.isFinite(seconds) && seconds > 0 && seconds <= GLOBE_VIDEO_MAX_SECONDS;
}

/** True for a client-declared song length (seconds, 3 min cap). */
export function isValidGlobeSongSeconds(seconds) {
  if (seconds === null || seconds === undefined) return true;
  return Number.isFinite(seconds) && seconds > 0 && seconds <= GLOBE_SONG_MAX_SECONDS;
}

/**
 * True when a Storage path belongs to this user: the path must sit
 * under krampus-globes/<userId>/, so a customize call can never
 * point a globe at another user's media.
 */
export function isOwnMediaPath(path, userId) {
  if (typeof path !== 'string' || !path) return false;
  if (typeof userId !== 'string' || !userId) return false;
  return path.startsWith(`krampus-globes/${userId}/`);
}

// --- the customization shape --------------------------------------------
// One object rides the API (GET list, mine) and the world: the globe's
// customization, or null when the globe carries none. Blank by
// default — a globe with no customization has no note, no video,
// no song, no custom background.

/** The customization of a globe, from a krampus_self_globes row. Null when the row carries none. */
export function customFromRow(row) {
  if (!row) return null;
  const custom = {
    noteText: typeof row.note_text === 'string' && row.note_text ? row.note_text : null,
    noteAlign: isValidNoteAlign(row.note_align) ? row.note_align : 'center',
    noteFont: isValidNoteFont(row.note_font) ? row.note_font : 'krampus',
    noteSize: isValidNoteSize(row.note_size) ? row.note_size : 'm',
    noteBg: isValidParchmentBg(row.note_bg) ? row.note_bg : 'cream',
    noteBgImageUrl: typeof row.note_bg_image_url === 'string' && row.note_bg_image_url ? row.note_bg_image_url : null,
    globeBg: isValidGlobeBg(row.globe_bg) ? row.globe_bg : null,
    globeBgImageUrl: typeof row.globe_bg_image_url === 'string' && row.globe_bg_image_url ? row.globe_bg_image_url : null,
    videoUrl: typeof row.video_url === 'string' && row.video_url ? row.video_url : null,
    songUrl: typeof row.song_url === 'string' && row.song_url ? row.song_url : null,
  };
  if (
    !custom.noteText && !custom.noteBgImageUrl && !custom.globeBg
    && !custom.globeBgImageUrl && !custom.videoUrl && !custom.songUrl
  ) return null;
  return custom;
}

/** True when a globe carries no customization at all. */
export function isCustomEmpty(custom) {
  return customFromRow({
    note_text: custom && custom.noteText,
    note_align: custom && custom.noteAlign,
    note_font: custom && custom.noteFont,
    note_size: custom && custom.noteSize,
    note_bg: custom && custom.noteBg,
    note_bg_image_url: custom && custom.noteBgImageUrl,
    globe_bg: custom && custom.globeBg,
    globe_bg_image_url: custom && custom.globeBgImageUrl,
    video_url: custom && custom.videoUrl,
    song_url: custom && custom.songUrl,
  }) === null;
}

/** The parchment background colour for a customization (preset key or #hex resolved to a colour). */
export function parchmentBgColor(custom) {
  const bg = custom && typeof custom.noteBg === 'string' ? custom.noteBg : 'cream';
  if (Object.prototype.hasOwnProperty.call(PARCHMENT_BGS, bg)) return PARCHMENT_BGS[bg];
  return isValidHex(bg) ? bg : PARCHMENT_BGS.cream;
}

/**
 * The luminance of a #rrggbb colour (0 dark, 1 light) — the contrast
 * check: the parchment's outline (and the page's ink) is picked
 * from the background's luminance, so the text never washes out.
 */
export function hexLuminance(hex) {
  if (!isValidHex(hex)) return 1;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const f = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/**
 * The outline colour for see-through letters over a background of
 * the given luminance: dark ink over a light background, pale ink
 * over a dark one. The letters are transparent-filled with this
 * outline (the video or parchment behind shows through the fill
 * while the outline keeps them standing out).
 */
export function outlineForLuminance(luminance) {
  return luminance > 0.5 ? '#1a1206' : '#fff8e0';
}

// --- the spell-check -----------------------------------------------------
// Gemini returns corrections as a SUGGESTION LIST — each one showing
// the original and the suggested change — and the buyer taps to
// accept or ignores each one. Nothing is rewritten without the
// buyer's tap. Spelling only, never tone or wording.

/** The system prompt for the spell-check: spelling only, JSON only. */
export const SPELLCHECK_SYSTEM_PROMPT = [
  'You are a spell-checker for a short greeting note.',
  'Return ONLY a JSON array of suggestions, each {"original": "...", "suggestion": "..."}.',
  'Correct SPELLING only. Never reword, never change tone, never change wording, never add or remove words.',
  'Keep the user\'s exact words otherwise. If there are no spelling errors, return [].',
].join(' ');

/**
 * Pull the suggestion list out of Gemini's reply text. Tolerant:
 * the model may wrap the JSON in prose or a code fence, so the
 * first [...] block is taken. Returns [] when nothing parses, and
 * drops any entry that is not {original, suggestion} strings.
 */
export function parseSpellSuggestions(text) {
  if (typeof text !== 'string' || !text) return [];
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start < 0 || end <= start) return [];
  let parsed = null;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out = [];
  for (const s of parsed) {
    if (!s || typeof s.original !== 'string' || typeof s.suggestion !== 'string') continue;
    if (!s.original || !s.suggestion || s.original === s.suggestion) continue;
    out.push({ original: s.original, suggestion: s.suggestion });
  }
  return out;
}

/**
 * Apply ONE accepted suggestion to a note: replace the first
 * occurrence of the original with the suggestion, and leave the
 * rest of the note untouched (the buyer's words stand).
 */
export function applySuggestion(noteText, suggestion) {
  if (typeof noteText !== 'string') return '';
  if (!suggestion || typeof suggestion.original !== 'string' || !suggestion.original) return noteText;
  if (typeof suggestion.suggestion !== 'string') return noteText;
  const i = noteText.indexOf(suggestion.original);
  if (i < 0) return noteText;
  return noteText.slice(0, i) + suggestion.suggestion + noteText.slice(i + suggestion.original.length);
}
