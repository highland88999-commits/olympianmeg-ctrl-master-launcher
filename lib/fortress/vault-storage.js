// Fortress of Solitude — vault storage layer.
// Server-only: never import from client components.
//
// PRIMARY STORE is Backblaze B2 (one shared private bucket, per-user
// prefixes) — see lib/fortress/vault-b2.js. Supabase Storage stays as a
// READ fallback for any file stored there before the B2 move, and GCS
// stays as the legacy fallback in lib/fortress/server.js. New uploads go
// to B2 only; when B2 is not configured the upload routes answer 503
// rather than silently writing to Supabase.
//
// Object keys keep the Supabase-era format everywhere:
//   fortress-<user_id>/vault/<name>
// — the same string is the B2 object key and the Supabase
// `bucket/path`, so stored keys never change shape and the ownership
// parsers in server.js keep working untouched.

import { VAULT_PER_FILE_LIMIT_BYTES, formatBytes } from './tiers.js';
import {
  isB2Configured,
  b2BucketName,
  signB2UploadUrl,
  signB2DownloadUrl,
  b2ObjectExists,
  listB2Objects,
  deleteB2Object,
} from './vault-b2.js';

// Every user gets their OWN private bucket: `fortress-<user_id>`.
// Buckets are created on first use with the service role (bypasses RLS).
// All paths below are validated to live inside the caller's own bucket —
// no cross-user access, ever.
//
// Storage key format (stored in crystal_matrix.fileStorageKey and
// fortress_shares.file_path):
//   NEW (B2, same string as Supabase used):  fortress-<user_id>/vault/<name>
//   LEGACY (GCS):    vaults/<user_id>/<name>
// The legacy GCS helpers remain in lib/fortress/server.js as a read
// fallback for files stored before the Supabase migration.

/** The caller's private bucket name. UUIDs are lowercase hex + dashes — safe. */
export function vaultBucketName(userId) {
  return `fortress-${userId}`;
}

/** True when the key is a Supabase per-user vault key owned by this user. */
export function isVaultKey(userId, key) {
  return typeof key === 'string' && key.startsWith(`${vaultBucketName(userId)}/`);
}

/** Split a vault key into { bucket, path }. Returns null when not a vault key. */
export function parseVaultKey(userId, key) {
  if (!isVaultKey(userId, key)) return null;
  const bucket = vaultBucketName(userId);
  const path = key.slice(bucket.length + 1);
  if (!path || path.includes('..')) return null;
  return { bucket, path };
}

/** Sanitize a client-supplied object name: no traversal, no leading slash. */
export function cleanObjectName(name) {
  const n = String(name || '').trim().replace(/^\/+/, '');
  if (!n || n.includes('..') || n.length > 256) return null;
  return n;
}

/**
 * Get-or-create the caller's vault (service role) — detailed form.
 * Idempotent: safe to call on every upload AND on first load.
 *
 * On B2 there is no per-user bucket to create — the shared bucket already
 * exists — so this reports the B2 bucket and the app-enforced per-file
 * cap (VAULT_PER_FILE_LIMIT_BYTES, still enforced by the client pre-check
 * and the quota gate). No capFallback: the "per-file size follows your
 * Supabase plan" copy must never appear for B2.
 *
 * On Supabase (B2 unconfigured) the original behaviour is preserved
 * verbatim below: cap alignment, the plan-cap fallback, honest errors.
 *
 * Returns { bucket, capAligned, previousFileSizeLimitBytes, fileSizeLimitBytes, capFallback? }.
 */
export async function ensureUserBucketDetailed(admin, userId) {
  if (isB2Configured()) {
    return {
      bucket: b2BucketName(),
      capAligned: false,
      previousFileSizeLimitBytes: null,
      fileSizeLimitBytes: VAULT_PER_FILE_LIMIT_BYTES,
    };
  }
  return ensureSupabaseBucketDetailed(admin, userId);
}

async function ensureSupabaseBucketDetailed(admin, userId) {
  const bucket = vaultBucketName(userId);
  const { data, error } = await admin.storage.getBucket(bucket);
  if (!error && data) {
    const live = data.file_size_limit ?? null;
    let capAligned = false;
    let previousFileSizeLimitBytes = live;
    if (
      live !== null &&
      live < VAULT_PER_FILE_LIMIT_BYTES &&
      typeof admin.storage.updateBucket === 'function'
    ) {
      try {
        await admin.storage.updateBucket(bucket, {
          fileSizeLimit: VAULT_PER_FILE_LIMIT_BYTES,
        });
        capAligned = true;
      } catch {
        // Alignment is best-effort — the old cap stays, and the live value
        // is reported so the UI shows the truth.
      }
    }
    return {
      bucket,
      capAligned,
      previousFileSizeLimitBytes,
      fileSizeLimitBytes: capAligned ? VAULT_PER_FILE_LIMIT_BYTES : live,
    };
  }
  // Not found (or any read hiccup) — create it. Private, with a sane cap.
  const { error: createError } = await admin.storage.createBucket(bucket, {
    public: false,
    fileSizeLimit: VAULT_PER_FILE_LIMIT_BYTES, // 500 MB per file; tiers gate total usage
  });
  if (createError) {
    if (/already exists|duplicate/i.test(createError.message)) {
      // The bucket landed after all (race) — report its LIVE cap, never
      // the constant, so the UI shows the truth.
      const { data: liveData } = await admin.storage.getBucket(bucket);
      return {
        bucket,
        capAligned: false,
        previousFileSizeLimitBytes: null,
        fileSizeLimitBytes: liveData?.file_size_limit ?? null,
      };
    }
    if (/exceed|maximum allowed size|limit/i.test(createError.message)) {
      // The plan-global file size limit is lower than our 500 MB request
      // (Supabase Free caps the global at 50 MB; a per-bucket cap above
      // the global is refused). Create WITHOUT a per-bucket cap instead —
      // size stays enforced in the app (client pre-check + quota gate) —
      // and flag the fallback so the UI never claims 500 MB it can't keep.
      const { error: retryError } = await admin.storage.createBucket(bucket, {
        public: false,
      });
      if (retryError && !/already exists|duplicate/i.test(retryError.message)) {
        throw new Error(
          `Could not prepare your vault: ${retryError.message} (vault files are limited to ${formatBytes(VAULT_PER_FILE_LIMIT_BYTES)} each)`
        );
      }
      const { data: liveData } = await admin.storage.getBucket(bucket);
      return {
        bucket,
        capAligned: false,
        previousFileSizeLimitBytes: null,
        fileSizeLimitBytes: liveData?.file_size_limit ?? null,
        capFallback: true,
      };
    }
    throw new Error(
      `Could not prepare your vault: ${createError.message} (vault files are limited to ${formatBytes(VAULT_PER_FILE_LIMIT_BYTES)} each)`
    );
  }
  return {
    bucket,
    capAligned: false,
    previousFileSizeLimitBytes: null,
    fileSizeLimitBytes: VAULT_PER_FILE_LIMIT_BYTES,
  };
}

/** String form of ensureUserBucketDetailed — the shape existing callers use. */
export async function ensureUserBucket(admin, userId) {
  const { bucket } = await ensureUserBucketDetailed(admin, userId);
  return bucket;
}

/**
 * Short-lived signed URL the browser PUTs the file to.
 * B2 only — when B2 is not configured this throws "Vault storage is not
 * connected yet." (routes map that to 503) rather than writing to
 * Supabase, so the migration never silently accumulates Supabase files.
 */
export async function signVaultUploadUrl(admin, userId, objectName, contentType) {
  const clean = cleanObjectName(objectName);
  if (!clean) throw new Error('Invalid file name.');
  // `admin` is unused on the B2 path (kept in the signature so existing
  // callers do not change); Supabase is read-fallback only now.
  void admin;
  void contentType;
  return signB2UploadUrl({ userId, leafName: clean });
}

/** Short-lived signed URL the browser GETs the file from. B2 first, Supabase fallback. */
export async function signVaultDownloadUrl(admin, userId, fileStorageKey, minutes = 60) {
  const parsed = parseVaultKey(userId, fileStorageKey);
  if (!parsed) throw new Error('That file is not in your vault.');
  if (isB2Configured() && (await b2ObjectExists({ fileStorageKey }))) {
    return signB2DownloadUrl({ fileStorageKey, minutes });
  }
  const { data, error } = await admin.storage
    .from(parsed.bucket)
    .createSignedUrl(parsed.path, Math.max(1, Math.min(minutes, 24 * 60)) * 60);
  if (error || !data?.signedUrl) {
    throw new Error(`Could not open the file: ${error?.message || 'unknown error'}`);
  }
  return data.signedUrl;
}

/**
 * List the caller's vault files (name, size, updated_at). B2 first,
 * Supabase merged in for any pre-migration file (B2 wins on a name
 * clash — same name means the same file, re-uploaded). A Supabase list
 * failure never hides the B2 list.
 */
export async function listVaultObjects(admin, userId, prefix = 'vault') {
  const b2Files = isB2Configured() ? await listB2Objects({ userId, prefix }) : [];
  let supabaseFiles = [];
  try {
    supabaseFiles = await listSupabaseObjects(admin, userId, prefix);
  } catch (err) {
    if (!isB2Configured()) throw err;
    supabaseFiles = [];
  }
  const byName = new Map();
  for (const f of supabaseFiles) byName.set(f.name, f);
  for (const f of b2Files) byName.set(f.name, f);
  return [...byName.values()];
}

async function listSupabaseObjects(admin, userId, prefix = 'vault') {
  const bucket = vaultBucketName(userId);
  const { data, error } = await admin.storage.from(bucket).list(prefix, {
    limit: 500,
    sortBy: { column: 'updated_at', order: 'desc' },
  });
  if (error) {
    // No bucket yet (or empty vault) is not an error — it's an empty vault.
    if (/not found|does not exist/i.test(error.message)) return [];
    throw new Error(`Could not list your vault: ${error.message}`);
  }
  return (data || [])
    .filter((o) => o.name !== '.emptyFolderPlaceholder')
    .map((o) => ({
      name: o.name,
      fileStorageKey: `${bucket}/${prefix}/${o.name}`,
      size: o.metadata?.size ?? null,
      updatedAt: o.updated_at,
      mimeType: o.metadata?.mimetype ?? null,
    }));
}

/**
 * Delete one of the caller's vault files. Deletes from B2 when configured
 * and from Supabase best-effort, so a file stored on either side is gone.
 * A missing file on either side is not an error. When B2 is unconfigured,
 * Supabase errors throw exactly as before.
 */
export async function deleteVaultObject(admin, userId, fileStorageKey) {
  const parsed = parseVaultKey(userId, fileStorageKey);
  if (!parsed) throw new Error('That file is not in your vault.');
  const b2Configured = isB2Configured();
  if (b2Configured) {
    await deleteB2Object({ fileStorageKey });
  }
  const { error } = await admin.storage.from(parsed.bucket).remove([parsed.path]);
  if (error) {
    if (/not found|does not exist/i.test(error.message)) return true;
    if (b2Configured) return true; // live file is already gone from B2; legacy cleanup failure is not user-facing
    throw new Error(`Could not remove the file: ${error.message}`);
  }
  return true;
}
