// lib/notepad/share.js — external note sharing, no server, no SQL.
// Notes live on the device (localStorage). A share link carries the note
// itself in the URL fragment (#n=...), which browsers never send to a
// server — so the note stays private between sender and whoever holds
// the link. Anyone with the link can read it; that is stated on the page.

export const SHARE_PARAM = "n";
// Past roughly this many encoded characters some apps truncate links;
// sharing still works via copy-text / download, and the UI says so.
export const SHARE_LINK_SOFT_LIMIT = 6000;

export function noteTitle(body) {
  const first = String(body || "").split("\n")[0].trim();
  return first ? first.slice(0, 60) : "Untitled note";
}

export function noteFileName(body, ext = "txt") {
  const slug = noteTitle(body).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return `${slug || "note"}.${ext}`;
}

function bytesToBase64Url(bytes) {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  const b64 = typeof btoa === "function"
    ? btoa(bin)
    : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(s) {
  const b64 = String(s).replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  if (typeof atob === "function") {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, "base64"));
}

export function encodeNoteShare(body, createdAt) {
  const payload = JSON.stringify({ v: 1, body: String(body || ""), ts: createdAt || Date.now() });
  return bytesToBase64Url(new TextEncoder().encode(payload));
}

export function decodeNoteShare(encoded) {
  try {
    if (!encoded || typeof encoded !== "string") return null;
    const json = new TextDecoder().decode(base64UrlToBytes(encoded.trim()));
    const data = JSON.parse(json);
    if (!data || data.v !== 1 || typeof data.body !== "string") return null;
    return { body: data.body, createdAt: typeof data.ts === "number" ? data.ts : null };
  } catch {
    return null;
  }
}

export function shareUrl(origin, body, createdAt) {
  const encoded = encodeNoteShare(body, createdAt);
  const base = String(origin || "").replace(/\/+$/, "");
  return {
    url: `${base}/notepad/shared#${SHARE_PARAM}=${encoded}`,
    encodedLength: encoded.length,
    tooLong: encoded.length > SHARE_LINK_SOFT_LIMIT,
  };
}

/** Parse a location.hash like "#n=..." into a shared note, or null. */
export function noteFromHash(hash) {
  const m = String(hash || "").match(new RegExp(`[#&]${SHARE_PARAM}=([^&]+)`));
  if (!m) return null;
  try { return decodeNoteShare(decodeURIComponent(m[1])); }
  catch { return decodeNoteShare(m[1]); }
}
