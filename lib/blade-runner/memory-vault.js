// lib/blade-runner/memory-vault.js — THE MEMORY VAULT (Merlin, Dec 8, 2026).
//
// Ana Stelline's lab: the memory-maker's lab, a named Phase 4 interiors
// building (plan slug 'ana-stelline-lab' — the filled map carries it as
// TBD-stelline-lab with NO seeded building id, like Wallace HQ's
// 'wallace-hq' plan slug; do not guess a seeded id). The Vault lives
// there: the memory maker (creation orb station), glass cabinets on the
// wall (storage), and the terminal viewport.
//
// The orb is the address, not the disk: a memory is a file (video,
// photo, text, audio) that lives in Supabase Storage (bucket
// 'memory-vault-files'), and Supabase remembers which orb it belongs
// to and where that orb sits (cabinet + shelf + indent).
//
// COPY LOGIC (Merlin, Dec 8 — the rule, implemented exactly):
//   - Taking an orb takes a COPY, never the whole memory. The original
//     orb remains in its indent, in place, always. It never leaves.
//   - A user may copy orbs they uploaded themselves, or orbs uploaded
//     by someone else that are NOT password protected.
//   - A password-protected orb uploaded by someone else needs the PIN:
//     a correct PIN lets the taker take a copy (build-side reading,
//     reversible if Merlin says never copyable); no/wrong PIN blocks it.
//   - Every time a copy is taken, the uploader is notified with the
//     taker's email address (the copy record drives the in-app list).
//   - The copy is what the taker carries (backpack kind 'memory-orb'),
//     slots, and views.
//
// DISCLAIMERS (Merlin, Dec 8 — shown twice, each closeable by a plain
// circle orb): on creation at the maker, and on taking a copy.
//
// PIN: set at add time, stored only as a salted hash (never plain
// text — see lib/blade-runner/memory-vault-server.js). Only the owner
// sets or changes it. A private orb is visible in the cabinet but a
// copy cannot be taken without the PIN.
//
// Pure + client fetch helpers, no React, no three.js. The scene and
// the tests share these numbers. This module imports NOTHING from the
// repo (lib/blade-runner/interiors.js imports it — a cycle the other
// way would break the build).

// --- identity ---------------------------------------------------------------
export const VAULT_BUILDING_ID = 'ana-stelline-lab';
export const VAULT_BUILDING_NAME = "Ana Stelline's memory lab";
export const VAULT_BUCKET = 'memory-vault-files';

// --- orb size (build-side call, reversible) ---------------------------------
// The ship round's values, reused exactly (lib/ships/orbs.js):
// a clear glass sphere 0.14 m in radius with the starburst 0.09 m
// glowing inside it. The orb surface is clear glass, NEVER texture.
export const VAULT_ORB_RADIUS = 0.14;
export const VAULT_ORB_INNER_RADIUS = 0.09;

// --- cabinets (build-side call, reversible) ---------------------------------
// 4 cabinets on the wall, 2 shelves each, 3 indents per shelf:
// 24 orbs total. An indent is a storage address (cabinet + shelf +
// indent), which Supabase stores.
export const VAULT_CABINETS = 4;
export const VAULT_SHELVES_PER_CABINET = 2;
export const VAULT_INDENTS_PER_SHELF = 3;
export const VAULT_TOTAL_INDENTS = VAULT_CABINETS * VAULT_SHELVES_PER_CABINET * VAULT_INDENTS_PER_SHELF; // 24

// Cabinet centres on the Vault's north wall (local frame, metres):
// the exit lane (x -1.5..1.5) stays clear between cabinets 2 and 3.
export const VAULT_CABINET_X = { 1: -8.5, 2: -4.5, 3: 4.5, 4: 8.5 };
export const VAULT_CABINET_WIDTH = 2.4;
export const VAULT_CABINET_HEIGHT = 2.2;
export const VAULT_CABINET_DEPTH = 0.5;
// Carcass centre z: against the north liner's inner face (z -7.3).
export const VAULT_CABINET_Z = -7.05;
// Indent x offsets within a cabinet (3 across its 2.4 m width).
export const VAULT_INDENT_DX = { 1: -0.7, 2: 0, 3: 0.7 };
// Orb centre heights: shelf 1 (lower) and shelf 2 (upper).
export const VAULT_SHELF_ORB_Y = { 1: 1.02, 2: 1.77 };
// Shelf board tops the orbs rest on (orb centre = board top + radius).
export const VAULT_SHELF_BOARD_Y = { 1: 0.88, 2: 1.63 };
// Maker pedestal top (east wall) — the forming orb rests here.
export const VAULT_MAKER_ORB = { x: 10.4, y: 1.34, z: 0 };
// Terminal screen centre (west wall) — the glow shows when slotted.
export const VAULT_TERMINAL = { x: -10.05, y: 1.5, z: 0 };

/** All 24 storage addresses, in cabinet order. */
export function vaultAddresses() {
  const out = [];
  for (let cabinet = 1; cabinet <= VAULT_CABINETS; cabinet += 1) {
    for (let shelf = 1; shelf <= VAULT_SHELVES_PER_CABINET; shelf += 1) {
      for (let indent = 1; indent <= VAULT_INDENTS_PER_SHELF; indent += 1) {
        out.push({ cabinet, shelf, indent });
      }
    }
  }
  return out;
}

/** True when the address is a real indent (1-based, in range). */
export function isVaultAddressValid(cabinet, shelf, indent) {
  return Number.isInteger(cabinet) && cabinet >= 1 && cabinet <= VAULT_CABINETS
    && Number.isInteger(shelf) && shelf >= 1 && shelf <= VAULT_SHELVES_PER_CABINET
    && Number.isInteger(indent) && indent >= 1 && indent <= VAULT_INDENTS_PER_SHELF;
}

/** "cabinet 2 · shelf 1 · indent 3" for an address. */
export function vaultAddressKey(cabinet, shelf, indent) {
  return `${cabinet}:${shelf}:${indent}`;
}

/** "Cabinet 2, shelf 1, indent 3" — the human-readable address. */
export function vaultAddressLabel(cabinet, shelf, indent) {
  return `Cabinet ${cabinet}, shelf ${shelf}, indent ${indent}`;
}

/** The orb's resting point in the Vault local frame, or null. */
export function vaultIndentPosition(cabinet, shelf, indent) {
  if (!isVaultAddressValid(cabinet, shelf, indent)) return null;
  return {
    x: VAULT_CABINET_X[cabinet] + VAULT_INDENT_DX[indent],
    y: VAULT_SHELF_ORB_Y[shelf],
    z: VAULT_CABINET_Z,
  };
}

// --- memory types -----------------------------------------------------------
export const MEMORY_TYPES = ['video', 'photo', 'text', 'audio'];

/** The memory type for a file's MIME type, or null when unsupported. */
export function memoryTypeForMime(mime) {
  const m = String(mime || '').toLowerCase();
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('image/')) return 'photo';
  if (m.startsWith('audio/')) return 'audio';
  if (m === 'text/plain' || m === 'text/markdown' || m === 'application/pdf') return 'text';
  return null;
}

/** Max upload bytes per memory type (build-side caps). */
export const VAULT_MAX_BYTES = {
  video: 50 * 1024 * 1024,
  photo: 8 * 1024 * 1024,
  audio: 20 * 1024 * 1024,
  text: 1 * 1024 * 1024,
};

/** "50 MB" for a byte cap. */
export function vaultCapLabel(bytes) {
  if (bytes >= 1024 * 1024) return `${Math.round(bytes / (1024 * 1024))} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

// --- disclaimers (Merlin, Dec 8 — exact wording) ----------------------------
// Shown at the maker on creation, and to the taker on taking a copy.
// Each can be closed out by the user (plain circle orb close control).
export const COPY_DISCLAIMER_CREATION = 'Taking an orb takes a copy, not the original. The original stays in its indent. A copy can be taken by you or by anyone else if the orb is not password protected. You will be notified with the taker\u2019s email address every time a copy is taken.';
export const COPY_DISCLAIMER_TAKE = 'You are taking a copy, not the original. The original stays in its indent. The uploader will be notified with your email address.';

// --- labels -----------------------------------------------------------------
// The label rule (Vault plan): timestamp + memory name + creator name.
// The user enters the memory's name and the creator name at creation;
// the timestamp is stamped automatically when the memory is made.

/** "Dec 8, 2026" for a ms timestamp ('' when there is none). */
export function formatVaultDate(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  try {
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

/** { title, byline } for an orb's label — byline is "by {creator}
 *  · {date}", with the "by" part dropped when the creator is
 *  unknown and the date dropped when there is none. */
export function vaultOrbLabel(orb) {
  const clean = sanitizeVaultOrb(orb);
  if (!clean) return { title: '', byline: '' };
  const date = formatVaultDate(clean.createdAtMs);
  const parts = [];
  if (clean.creator) parts.push(`by ${clean.creator}`);
  if (date) parts.push(date);
  return { title: clean.title, byline: parts.join(' · ') };
}

// --- orb records ------------------------------------------------------------
// A Vault orb as the client sees it (the API never sends the storage
// path, the PIN hash, or anyone's email except the taker's own in the
// notifications list):
// { id, title, creator, createdAtMs, memoryType, cabinet, shelf,
//   indent, isPublic, pinProtected, mine, status }.
// status: 'ready' (viewable/copyable) | 'uploading' (still forming —
// the maker's orb, not yet in a cabinet).

/** Clean one orb record from the API; null when it cannot name an orb. */
export function sanitizeVaultOrb(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : null;
  const title = typeof raw.title === 'string' && raw.title ? raw.title.slice(0, 90) : null;
  if (!id || !title) return null;
  const cabinet = Number(raw.cabinet);
  const shelf = Number(raw.shelf);
  const indent = Number(raw.indent);
  return {
    id,
    title,
    creator: typeof raw.creator === 'string' ? raw.creator.slice(0, 60) : '',
    createdAtMs: Number.isFinite(raw.createdAtMs) ? raw.createdAtMs : 0,
    memoryType: MEMORY_TYPES.includes(raw.memoryType) ? raw.memoryType : '',
    cabinet: Number.isInteger(cabinet) ? cabinet : 0,
    shelf: Number.isInteger(shelf) ? shelf : 0,
    indent: Number.isInteger(indent) ? indent : 0,
    isPublic: raw.isPublic !== false,
    pinProtected: raw.pinProtected === true,
    mine: raw.mine === true,
    status: raw.status === 'uploading' ? 'uploading' : 'ready',
  };
}

/** The backpack item input for a Vault copy (kind 'memory-orb',
 *  lib/backpack/backpack.js — the copy is what the taker carries). */
export function vaultCopyItemFor(orb) {
  const clean = sanitizeVaultOrb(orb);
  if (!clean) return null;
  return {
    kind: 'memory-orb',
    id: clean.id,
    name: clean.title,
    meta: {
      title: clean.title,
      creator: clean.creator,
      createdAtMs: clean.createdAtMs,
      memoryType: clean.memoryType,
      vaultOrbId: clean.id,
    },
  };
}

// --- copy rules (pure) ------------------------------------------------------
// copyAllowed(orb, { isOwner, pinVerified }) — the client-side mirror
// of the server's rule (the server re-checks; this only drives the UI).
//   owner → always; public → always; private + PIN verified → yes;
//   private without a PIN → 'pin-required'; not ready → 'not-ready'.
export function copyAllowed(orb, opts = {}) {
  const clean = sanitizeVaultOrb(orb);
  if (!clean) return { ok: false, error: 'bad-orb' };
  if (clean.status !== 'ready') return { ok: false, error: 'not-ready' };
  if (opts.isOwner || clean.mine) return { ok: true };
  if (clean.isPublic && !clean.pinProtected) return { ok: true };
  if (!clean.isPublic || clean.pinProtected) {
    if (opts.pinVerified) return { ok: true };
    return { ok: false, error: 'pin-required' };
  }
  return { ok: true };
}

/** True when the orb needs a PIN from this viewer to copy. */
export function vaultOrbNeedsPin(orb, opts = {}) {
  if (!orb) return false;
  if (opts.isOwner || orb.mine) return false;
  return orb.pinProtected === true || orb.isPublic === false;
}

// --- data-layer pending -----------------------------------------------------
// When the Vault SQL has not run yet the routes answer 503 and the
// panel shows this — never a crash, never fake orbs.
export const VAULT_PENDING_MESSAGE = 'The Vault data layer is not set up yet. The memory maker, cabinets and terminal will work once the host adds the Vault database tables — nothing is lost, and no memories are shown until then.';

// --- graphics still awaited -------------------------------------------------
// The new graphics from the Graphics Muse are NOT here yet. The Vault
// is built with plain/procedural materials where they will go; the
// wiring round picks each surface up when its graphic arrives
// (register in the catalog, add WRAP_PLAN['ana-stelline-lab'] rows, and
// the layout meshes — which already carry these promptIds — wear them).
// The starburst (blade-runner-proj-starburst) already existed and is
// the only Vault graphic in this round.
export const VAULT_GRAPHICS_AWAITED = [
  { surface: 'cabinet-front', promptId: 'vault-cabinet-front.jpg', where: 'glass cabinet fronts on the north wall' },
  { surface: 'cabinet-frame', promptId: 'vault-cabinet-frame.jpg', where: 'cabinet carcass + shelf trim' },
  { surface: 'terminal-screen', promptId: 'vault-terminal-screen.jpg', where: 'the terminal viewport frame (the memory itself plays on the screen, never as a texture)' },
  { surface: 'maker-station', promptId: 'vault-maker-station.jpg', where: 'the memory maker pedestal, east wall' },
  { surface: 'lab-wall', promptId: 'vault-lab-wall.jpg', where: 'lab wall liners' },
  { surface: 'lab-floor', promptId: 'vault-lab-floor.jpg', where: 'lab floor' },
  { surface: 'lab-ceiling', promptId: 'vault-lab-ceiling.jpg', where: 'lab ceiling' },
];

// --- client fetch helpers ---------------------------------------------------
// Same shape as lib/blade-runner/player-state-client.js: pass the
// Supabase access token, fetch with no-store. A 503 means the Vault
// SQL has not run yet — the caller treats that as "data layer
// pending", never as an error to show. A 401 means signed out.

async function vaultFetch(token, path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 503) return { ok: false, unavailable: true, error: data.error || VAULT_PENDING_MESSAGE };
  if (!res.ok) return { ok: false, error: data.error || `Request failed (${res.status}).` };
  return { ok: true, ...data };
}

async function vaultSend(token, path, method, body) {
  const res = await fetch(path, {
    method,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 503) return { ok: false, unavailable: true, error: data.error || VAULT_PENDING_MESSAGE };
  if (!res.ok) return { ok: false, error: data.error || `Request failed (${res.status}).` };
  return { ok: true, ...data };
}

/** All ready orbs in the cabinets (+ my own uploading ones). */
export async function fetchVaultOrbs(token) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  const data = await vaultFetch(token, '/api/memory-vault/orbs');
  if (!data.ok) return data;
  return { ok: true, orbs: (Array.isArray(data.orbs) ? data.orbs : []).map(sanitizeVaultOrb).filter(Boolean) };
}

/** The copies I hold (what I can slot at the terminal). */
export async function fetchMyVaultCopies(token) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  const data = await vaultFetch(token, '/api/memory-vault/copy');
  if (!data.ok) return data;
  return { ok: true, copies: Array.isArray(data.copies) ? data.copies : [] };
}

/** "Who took a copy of my memory" — the uploader's notifications. */
export async function fetchVaultNotifications(token) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  const data = await vaultFetch(token, '/api/memory-vault/notifications');
  if (!data.ok) return data;
  return { ok: true, notifications: Array.isArray(data.notifications) ? data.notifications : [] };
}

/** Start a memory at the maker: reserves the indent and returns the
 *  signed upload URL. The file itself is PUT to Storage by the
 *  caller (uploadVaultFile, with progress). */
export async function requestVaultUpload(token, input) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, '/api/memory-vault/orbs', 'POST', input);
}

/** PUT the memory file to its signed URL, reporting 0..1 progress.
 *  fetch cannot report upload progress, so this uses XHR. */
export function uploadVaultFile(uploadUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.max(0, Math.min(1, e.loaded / e.total)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve({ ok: true });
      else reject(new Error(`Upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error('Upload failed — check the connection and try again.'));
    xhr.send(file);
  });
}

/** Confirm the upload finished: the orb becomes ready for pickup. */
export async function confirmVaultUpload(token, orbId) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, `/api/memory-vault/orbs/${orbId}/confirm`, 'POST', {});
}

/** Take a copy of an orb (the original stays in its indent). */
export async function takeVaultCopy(token, orbId, pin) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, '/api/memory-vault/copy', 'POST', { orbId, pin: pin || undefined });
}

/** Slot a copy at the terminal: returns the signed view URL. */
export async function slotVaultCopy(token, orbId, pin) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, '/api/memory-vault/slot', 'POST', { orbId, pin: pin || undefined });
}

/** Move my orb to a different indent (the storage is mine to arrange). */
export async function moveVaultOrb(token, orbId, cabinet, shelf, indent) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, `/api/memory-vault/orbs/${orbId}`, 'PATCH', { action: 'move', cabinet, shelf, indent });
}

/** Set, change, or remove (pin: null) my orb's PIN. Owner only. */
export async function setVaultPin(token, orbId, pin) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, `/api/memory-vault/orbs/${orbId}`, 'PATCH', { action: 'pin', pin: pin === null ? null : pin });
}

/** Delete my orb (row + memory file). Owner only. */
export async function deleteVaultOrb(token, orbId) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return vaultSend(token, `/api/memory-vault/orbs/${orbId}`, 'DELETE', null);
}
