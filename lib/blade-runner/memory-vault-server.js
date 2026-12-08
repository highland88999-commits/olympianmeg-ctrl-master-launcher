// lib/blade-runner/memory-vault-server.js — SERVER ONLY.
// PIN hashing for the Memory Vault + shared route helpers. The PIN is
// stored only as a salted hash, never in plain text (Vault plan PIN
// rule). Only the owner sets or changes it. Never import from client
// components — this uses node:crypto and the service-role client.

import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { VAULT_BUCKET } from './memory-vault.js';

/** Hash a PIN: { salt, hash } to store (salt + sha256(salt + ':' + pin)). */
export function hashPin(pin) {
  const salt = randomBytes(16).toString('hex');
  const hash = createHash('sha256').update(`${salt}:${pin}`).digest('hex');
  return { salt, hash };
}

/** True when the PIN matches the stored salt + hash. */
export function verifyPin(pin, salt, hash) {
  if (typeof pin !== 'string' || !pin) return false;
  if (typeof salt !== 'string' || !salt || typeof hash !== 'string' || !hash) return false;
  const candidate = createHash('sha256').update(`${salt}:${pin}`).digest('hex');
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** A PIN is 4–8 digits (build-side rule — the maker enforces it too). */
export function isValidPin(pin) {
  return typeof pin === 'string' && /^[0-9]{4,8}$/.test(pin);
}

/** The signed-in user for a Vault route, or { error, status }. */
export async function vaultUser(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return { error: auth.error, status: auth.status };
  return { user: auth.user };
}

/** The service client, or null when unconfigured. */
export async function vaultAdmin() {
  return getServiceClient();
}

/** The Vault bucket name. */
export const VAULT_STORAGE_BUCKET = VAULT_BUCKET;

/** One orb row as the client sees it (never the storage path, the
 *  PIN hash/salt, or the owner's email). */
export function vaultOrbToClient(row, userId) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    creator: row.creator_name,
    createdAtMs: row.created_at ? new Date(row.created_at).getTime() : 0,
    memoryType: row.memory_type,
    cabinet: row.cabinet,
    shelf: row.shelf,
    indent: row.indent,
    isPublic: row.is_public !== false,
    pinProtected: Boolean(row.pin_hash),
    mine: userId ? row.owner_id === userId : false,
    status: row.status,
  };
}

/** True when this user may take a copy of this orb row (the server's
 *  rule — the client mirrors it for the UI only). pinOk is the
 *  already-verified PIN result for private orbs. */
export function vaultCopyAllowed(row, user, pinOk = false) {
  if (!row || !user) return { ok: false, error: 'Not found.', status: 404 };
  if (row.status !== 'ready') return { ok: false, error: 'That memory is still forming — it cannot be picked up until it is fully rendered.', status: 409 };
  if (row.owner_id === user.id) return { ok: true };
  if (row.is_public && !row.pin_hash) return { ok: true };
  if (pinOk) return { ok: true };
  return { ok: false, error: 'That orb is password protected — enter its PIN to take a copy.', status: 403 };
}

/** A clean file name for Storage (same shape as the billboards route). */
export function vaultCleanName(name) {
  const base = String(name || 'memory').split(/[\\/]/).pop();
  const cleaned = base.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'memory';
}
