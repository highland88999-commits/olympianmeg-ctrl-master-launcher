// lib/solar/custom-graphics.js
// CUSTOM GRAPHICS — THE GUARD (Solar Suite Round 7, Merlin
// "Continue?" Dec 13, 2026; plan §6 + §13 Round 7).
//
// The user supplies their own graphic for a from-scratch planet's
// surface; the planet wears it the way it wears a catalog wrap
// (mirrored in every edge, light animated — lib/solar/render.js).
// Mechanism (plan §14 call 28, built as file upload — the
// established house pattern: Greeting Globe customizer accept
// list, Memory Vault signed upload URL + confirm): the browser
// PUTs the file straight to private storage on a signed URL, then
// the confirm step verifies the actual bytes server-side before
// the graphic becomes usable. Scope (call 29): from-scratch
// planet surfaces, the decided scope; bases, ports and placed
// blueprints stay catalog-only until Merlin says otherwise.
//
// The moderation guard (REINS DECISION Dec 9, plan §6):
//   1. Hard validation — JPEG/PNG/WebP only, 8 MB cap, and the
//      file's magic bytes must match its declared type, checked
//      server-side at confirm (never trust the client). No house
//      upload route did magic-byte checking before this round;
//      the signed-URL routes trust the declared type (sweep
//      finding, reported, not fixed elsewhere).
//   2. Private by default — a private storage bucket, no public
//      list, never in the house catalog. A graphic is served
//      (short-lived signed URL) only to someone who already holds
//      its id from visiting the owner's system, and only while
//      its status is 'ready'.
//   3. Report — any visitor who sees one can report it.
//   4. Takedown first, review after — a report hides the graphic
//      at once; the house reviews and restores or removes it.
// No automated content check exists in the repo; the guard is
// validation + private-by-default + report + takedown-first, and
// says so plainly.
//
// A custom graphic is a distinct graphic for the free allowance
// (20 free per system, 5 cents beyond recorded — Round 8
// charges; lib/solar/wraps.js counts it).
//
// Pure, node-safe. The API route owns storage + auth.

/** Image types a custom graphic may be (Greeting Globe accept list). */
export const CUSTOM_GRAPHIC_TYPES = Object.freeze([
  'image/jpeg', 'image/png', 'image/webp',
]);
/** Size cap: 8 MB (the Memory Vault photo cap, plan §6). */
export const CUSTOM_GRAPHIC_MAX_BYTES = 8 * 1024 * 1024;
/** File-input accept string, same list as the Globe customizer. */
export const CUSTOM_GRAPHIC_ACCEPT = 'image/jpeg,image/png,image/webp';
/** Private bucket the graphics live in (supabase/solar-custom-graphics.sql). */
export const CUSTOM_GRAPHIC_BUCKET = 'solar-custom-graphics';
/** How long a served signed URL lives (seconds). */
export const CUSTOM_GRAPHIC_URL_SECONDS = 3600;

const EXT_BY_TYPE = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
});

/** File extension for a custom-graphic type, or null. */
export function customGraphicExt(contentType) {
  return EXT_BY_TYPE[contentType] || null;
}

/**
 * Sniff an image type from its magic bytes — the server-side
 * truth about what a file is, whatever the client declared.
 * `bytes` is a Uint8Array (or array) of at least the first 12
 * bytes. Returns the MIME type or null.
 */
export function sniffImageType(bytes) {
  if (!bytes || bytes.length < 3) return null;
  const b = bytes;
  // JPEG: FF D8 FF
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (b.length >= 8
    && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
    && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
    return 'image/png';
  }
  // WebP: "RIFF" .... "WEBP"
  if (b.length >= 12
    && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46
    && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    return 'image/webp';
  }
  return null;
}

/**
 * Validate the declared upload before a signed URL is minted:
 * type on the accept list, size a positive number within the
 * cap. This is the declared half only — the bytes themselves
 * are verified at confirm (verifyCustomGraphicBytes).
 * Returns { ok: true } or { error, message }.
 */
export function validateCustomGraphicUpload({ contentType, sizeBytes } = {}) {
  if (!CUSTOM_GRAPHIC_TYPES.includes(contentType)) {
    return {
      error: 'wrong-type',
      message: 'Your own graphic must be a JPEG, PNG or WebP picture.',
    };
  }
  const size = Number(sizeBytes);
  if (!Number.isFinite(size) || size <= 0) {
    return { error: 'bad-size', message: 'That picture could not be read.' };
  }
  if (size > CUSTOM_GRAPHIC_MAX_BYTES) {
    return {
      error: 'too-large',
      message: 'That picture is over the 8 MB limit for your own graphic.',
    };
  }
  return { ok: true };
}

/**
 * Verify the landed bytes server-side at confirm: the actual
 * size is within the cap and the magic bytes match the declared
 * type. A mismatch is refused and the object is removed by the
 * caller — the graphic never becomes usable.
 * Returns { ok: true, contentType } or { error, message }.
 */
export function verifyCustomGraphicBytes({ declaredType, actualSizeBytes, headBytes } = {}) {
  const size = Number(actualSizeBytes);
  if (!Number.isFinite(size) || size <= 0) {
    return { error: 'empty', message: 'The picture did not finish uploading.' };
  }
  if (size > CUSTOM_GRAPHIC_MAX_BYTES) {
    return {
      error: 'too-large',
      message: 'That picture is over the 8 MB limit for your own graphic.',
    };
  }
  const sniffed = sniffImageType(headBytes);
  if (!sniffed) {
    return {
      error: 'not-an-image',
      message: 'That file is not a JPEG, PNG or WebP picture, whatever it was named.',
    };
  }
  if (sniffed !== declaredType) {
    return {
      error: 'mime-mismatch',
      message: 'That picture is not the type it claimed to be, so it was refused.',
    };
  }
  return { ok: true, contentType: sniffed };
}

/** True for a well-formed custom graphic id (uuid shape). */
export function isCustomGraphicId(id) {
  return typeof id === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

/** Distinct-graphics counting key for a custom graphic. */
export function customGraphicKey(id) {
  return `custom:${id}`;
}

// ── Status + the takedown-first guard ─────────────────────────
// uploading -> ready (confirm verified the bytes)
// ready -> hidden (a report lands: takedown first)
// hidden -> ready (house review restores) | removed (house review)
// Only 'ready' is ever served.

export const CUSTOM_GRAPHIC_STATUSES = Object.freeze([
  'uploading', 'ready', 'hidden', 'removed',
]);

/** Only a ready graphic is served to a visitor. */
export function canServeCustomGraphic(status) {
  return status === 'ready';
}

/**
 * What a report does to a graphic's status: takedown first.
 * A ready graphic hides at once; anything else stays as it is
 * (the report is still recorded by the caller).
 */
export function statusAfterReport(status) {
  return status === 'ready' ? 'hidden' : status;
}

/**
 * House review after a takedown: restore a hidden graphic to
 * ready, or remove it for good. Anything else is refused.
 * Returns the new status or null.
 */
export function statusAfterReview(status, decision) {
  if (status !== 'hidden') return null;
  if (decision === 'restore') return 'ready';
  if (decision === 'remove') return 'removed';
  return null;
}

/**
 * The client shape of a graphic row. Private by default: the
 * storage path and the owner's id never leave the server; the
 * owner sees their own graphic's status, a visitor never gets a
 * list at all (there is no public list to get).
 */
export function customGraphicToClient(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name || 'Your graphic',
    contentType: row.content_type,
    sizeBytes: row.size_bytes,
    status: row.status,
    createdAtMs: row.created_at ? Date.parse(row.created_at) : null,
  };
}

// ── Wearing it ────────────────────────────────────────────────

/** Every custom graphic a system wears: [{ planetId, graphicId }]. */
export function systemCustomGraphics(system) {
  const out = [];
  for (const planet of (system && system.planets) || []) {
    if (planet && isCustomGraphicId(planet.customGraphicId)) {
      out.push({ planetId: planet.id, graphicId: planet.customGraphicId });
    }
  }
  return out;
}

/**
 * Dress a from-scratch planet's surface with the owner's own
 * graphic. The catalog wrap underneath stays as the fallback
 * read if the graphic is ever hidden. Refuses pre-built planets
 * (the decided scope, plan §6; extending it is call 29).
 * Ownership + ready status are verified by the caller against
 * the server record before this runs (the picker only offers
 * the owner's ready graphics; the connector route re-checks).
 */
export function applyCustomGraphic(system, planetId, graphicId) {
  if (!isCustomGraphicId(graphicId)) return { error: 'unknown-custom-graphic' };
  const planet = system && (system.planets || []).find((p) => p.id === planetId);
  if (!planet) return { error: 'unknown-planet' };
  if (planet.source !== 'scratch') return { error: 'custom-graphic-scope' };
  return {
    system: {
      ...system,
      planets: system.planets.map((p) => (p.id === planetId
        ? { ...p, customGraphicId: graphicId }
        : p)),
    },
  };
}

/** Take the owner's own graphic off a planet (wrap underneath shows). */
export function removeCustomGraphic(system, planetId) {
  const planet = system && (system.planets || []).find((p) => p.id === planetId);
  if (!planet) return { error: 'unknown-planet' };
  if (!planet.customGraphicId) return { error: 'no-custom-graphic' };
  return {
    system: {
      ...system,
      planets: system.planets.map((p) => (p.id === planetId
        ? { ...p, customGraphicId: null }
        : p)),
    },
  };
}
