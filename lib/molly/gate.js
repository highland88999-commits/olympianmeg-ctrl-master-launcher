// lib/molly/gate.js
//
// Molly's door — pure helpers, no framework, no logging, no storage.
//
// The gate keeps a testing sandbox out of casual sight. It is NOT a vault:
// the sandbox behind it holds no secrets by design (the real Molly stays
// sealed in her own private repo), and the check below is a privacy screen,
// not a security boundary.
//
// The passcode itself is NEVER stored, logged, or displayed anywhere —
// only its SHA-256 hash lives in the route that uses this helper. The
// hash comparison runs server-side only; the browser bundle never sees it.

import { createHash, timingSafeEqual } from 'node:crypto';

// The one PIN hash (Merlin's PIN — the same one opens Molly's door,
// the ARES console and, since Dec 16 2026, the Ad Spaces manager).
// Server-side only: this module imports node:crypto and must never
// reach a client bundle. The PIN itself is stored nowhere.
export const MOLLY_GATE_HASH =
  '731c883e561fe35d7c33b5c97f6e6d35ffda8f7b22e3fb64058a0b47ee4bd42a';

export function sha256Hex(value) {
  return createHash('sha256').update(String(value), 'utf8').digest('hex');
}

export function checkMollyPasscode(input, expectedHash) {
  if (typeof input !== 'string' || input.length === 0) return false;
  if (typeof expectedHash !== 'string' || expectedHash.length !== 64) return false;
  const a = Buffer.from(sha256Hex(input), 'utf8');
  const b = Buffer.from(expectedHash, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
