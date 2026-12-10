// Fortress of Solitude — Backblaze B2 storage layer (S3-compatible).
// Server-only: never import from client components.
//
// One shared private bucket, per-user prefixes. Object keys keep EXACTLY
// the format Supabase used — `fortress-<user_id>/vault/<name>` — so the
// key stored in crystal_matrix.fileStorageKey and fortress_shares.file_path
// never changes shape, and the ownership parsers in server.js
// (isOwnerKey / vaultKeyOwner / isVaultKey) keep working untouched.
//
// Config comes from env only: B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET,
// optional B2_ENDPOINT (default s3.us-west-004) and B2_REGION (default
// us-west-004). Missing config is a clean "not connected" error, never a
// crash — and a key value is never written to a log, an error message, or
// a file.
//
// The AWS SDK is loaded lazily (dynamic import) so this module can be
// imported even where the SDK is absent; only a B2 call pays for it.
// Tests pass a fake client + signer through `opts` and never touch the
// network.

export const B2_DEFAULT_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
export const B2_DEFAULT_REGION = 'us-west-004';

/**
 * Derive the signing region from a B2 S3 endpoint
 * (https://s3.<region>.backblazeb2.com). The endpoint is the source of
 * truth: signing with a different region than the endpoint's is rejected.
 * Returns null when the endpoint is not a B2 S3 endpoint.
 */
export function b2RegionFromEndpoint(endpoint) {
  const m = /^https?:\/\/s3\.([a-z0-9-]+)\.backblazeb2\.com\/?$/i.exec(String(endpoint || '').trim());
  return m ? m[1] : null;
}

/** B2 upload URLs are good for one hour. */
export const B2_UPLOAD_URL_TTL_SECONDS = 3600;

let sdkCache = null;

// Test seam: node --test replaces the S3 client + signer for the whole
// module, so vault-storage routing (B2-first vs Supabase fallback) can be
// tested without the network. Production never sets these.
let testClient = null;
let testSigner = null;
export function __setB2TestDoubles({ client = null, signer = null } = {}) {
  testClient = client;
  testSigner = signer;
}
export function __resetB2TestDoubles() {
  testClient = null;
  testSigner = null;
}

async function loadSdk() {
  if (sdkCache) return sdkCache;
  const s3 = await import('@aws-sdk/client-s3');
  const presigner = await import('@aws-sdk/s3-request-presigner');
  sdkCache = {
    S3Client: s3.S3Client,
    PutObjectCommand: s3.PutObjectCommand,
    GetObjectCommand: s3.GetObjectCommand,
    HeadObjectCommand: s3.HeadObjectCommand,
    ListObjectsV2Command: s3.ListObjectsV2Command,
    DeleteObjectCommand: s3.DeleteObjectCommand,
    getSignedUrl: presigner.getSignedUrl,
  };
  return sdkCache;
}

/**
 * Read B2 config from env. Returns null when incomplete — the caller
 * answers 503, never guesses. Values are never logged.
 */
export function b2Config(env = process.env) {
  const keyId = env?.B2_KEY_ID || null;
  const applicationKey = env?.B2_APPLICATION_KEY || null;
  const bucket = env?.B2_BUCKET || null;
  if (!keyId || !applicationKey || !bucket) return null;
  const endpoint = env?.B2_ENDPOINT || B2_DEFAULT_ENDPOINT;
  // Signing region follows the endpoint (the bucket's region) unless
  // B2_REGION is set explicitly. The live bucket is us-east-005; a
  // hardcoded us-west-004 here would sign every request wrong.
  const region = env?.B2_REGION || b2RegionFromEndpoint(endpoint) || B2_DEFAULT_REGION;
  return { keyId, applicationKey, bucket, endpoint, region };
}

/** True when B2 is fully configured. */
export function isB2Configured(env = process.env) {
  return b2Config(env) !== null;
}

/** The shared B2 bucket name, or null when unconfigured. */
export function b2BucketName(env = process.env) {
  return env?.B2_BUCKET || null;
}

/** Object key for one of the caller's vault files (same format as Supabase used). */
export function b2Key(userId, leafName) {
  return `fortress-${userId}/vault/${leafName}`;
}

/** Prefix under which one user's vault files live. */
export function b2UserPrefix(userId) {
  return `fortress-${userId}/vault/`;
}

/** Sanitize a client-supplied object name: no traversal, no leading slash. Mirrors cleanObjectName in vault-storage.js — keep in sync. */
export function cleanB2ObjectName(name) {
  const n = String(name || '').trim().replace(/^\/+/, '');
  if (!n || n.includes('..') || n.length > 256) return null;
  return n;
}

let cachedClient = null;
let cachedClientKey = '';

async function createClient(cfg, sdk) {
  const key = `${cfg.endpoint}|${cfg.region}|${cfg.keyId}`;
  if (cachedClient && cachedClientKey === key) return cachedClient;
  cachedClient = new sdk.S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    credentials: { accessKeyId: cfg.keyId, secretAccessKey: cfg.applicationKey },
    forcePathStyle: false,
  });
  cachedClientKey = key;
  return cachedClient;
}

function notConnected() {
  return new Error('Vault storage is not connected yet.');
}

/**
 * Short-lived presigned URL the browser PUTs the file to.
 * Content-Type is deliberately NOT bound into the signature: the client
 * sends application/octet-stream today, but any caller sending another
 * type must still work — the stored blob is opaque ciphertext either way.
 * Returns { uploadUrl, fileStorageKey, path } — the same shape the
 * Supabase path returned, so routes and clients do not change.
 */
export async function signB2UploadUrl({ userId, leafName, env = process.env, client = null, signer = null, sdk = null } = {}) {
  const cfg = b2Config(env);
  if (!cfg) throw notConnected();
  const clean = cleanB2ObjectName(leafName);
  if (!clean) throw new Error('Invalid file name.');
  const key = b2Key(userId, clean);
  const s = sdk || (await loadSdk());
  const s3 = client || testClient || (await createClient(cfg, s));
  const sign = signer || testSigner || s.getSignedUrl;
  const url = await sign(
    s3,
    new s.PutObjectCommand({ Bucket: cfg.bucket, Key: key }),
    { expiresIn: B2_UPLOAD_URL_TTL_SECONDS }
  );
  return { uploadUrl: url, fileStorageKey: key, path: `vault/${clean}` };
}

/** Short-lived presigned URL the browser GETs the file from. */
export async function signB2DownloadUrl({ fileStorageKey, minutes = 60, env = process.env, client = null, signer = null, sdk = null } = {}) {
  const cfg = b2Config(env);
  if (!cfg) throw notConnected();
  const clamped = Math.max(1, Math.min(Number(minutes) || 60, 24 * 60));
  const s = sdk || (await loadSdk());
  const s3 = client || testClient || (await createClient(cfg, s));
  const sign = signer || testSigner || s.getSignedUrl;
  return sign(
    s3,
    new s.GetObjectCommand({ Bucket: cfg.bucket, Key: fileStorageKey }),
    { expiresIn: clamped * 60 }
  );
}

/**
 * True when the object exists on B2. Any error (not found, B2 down, bad
 * credentials) reads as "not there" — the caller falls back to Supabase
 * rather than failing the read over a backend hiccup.
 */
export async function b2ObjectExists({ fileStorageKey, env = process.env, client = null, sdk = null } = {}) {
  const cfg = b2Config(env);
  if (!cfg) return false;
  try {
    const s = sdk || (await loadSdk());
    const s3 = client || testClient || (await createClient(cfg, s));
    await s3.send(new s.HeadObjectCommand({ Bucket: cfg.bucket, Key: fileStorageKey }));
    return true;
  } catch {
    return false;
  }
}

/** List one user's vault files (name, size, updated_at). Empty vault is []. */
export async function listB2Objects({ userId, prefix = 'vault', env = process.env, client = null, sdk = null } = {}) {
  const cfg = b2Config(env);
  if (!cfg) return [];
  const s = sdk || (await loadSdk());
  const s3 = client || testClient || (await createClient(cfg, s));
  const fullPrefix = `fortress-${userId}/${String(prefix).replace(/^\/+|\/+$/g, '')}/`;
  const out = [];
  let token;
  do {
    const page = await s3.send(
      new s.ListObjectsV2Command({
        Bucket: cfg.bucket,
        Prefix: fullPrefix,
        MaxKeys: 500,
        ...(token ? { ContinuationToken: token } : {}),
      })
    );
    for (const o of page?.Contents || []) {
      const name = o.Key.slice(fullPrefix.length);
      if (!name || name === '.emptyFolderPlaceholder') continue;
      out.push({
        name,
        fileStorageKey: o.Key,
        size: o.Size ?? null,
        updatedAt: o.LastModified ? new Date(o.LastModified).toISOString() : null,
        mimeType: null,
      });
    }
    token = page?.IsTruncated ? page?.NextContinuationToken : null;
  } while (token && out.length < 500);
  return out.slice(0, 500);
}

/**
 * Delete one object. S3 deletes are idempotent — deleting a missing key
 * succeeds silently, so a B2 delete never fails over a file that was
 * never there (or already went).
 */
export async function deleteB2Object({ fileStorageKey, env = process.env, client = null, sdk = null } = {}) {
  const cfg = b2Config(env);
  if (!cfg) return false;
  const s = sdk || (await loadSdk());
  const s3 = client || testClient || (await createClient(cfg, s));
  await s3.send(new s.DeleteObjectCommand({ Bucket: cfg.bucket, Key: fileStorageKey }));
  return true;
}
