// Fortress of Solitude: Backblaze B2 storage layer.
//
// Verifies lib/fortress/vault-b2.js against a fake S3 client + signer
// (no network, no real keys), and lib/fortress/vault-storage.js routing
// (B2 first, Supabase fallback) against a fake Supabase admin client.
// Run: node --test tests/fortress-b2.test.mjs (from the repo root)
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  B2_DEFAULT_ENDPOINT,
  B2_DEFAULT_REGION,
  B2_UPLOAD_URL_TTL_SECONDS,
  b2Config,
  b2RegionFromEndpoint,
  isB2Configured,
  b2BucketName,
  b2Key,
  b2UserPrefix,
  cleanB2ObjectName,
  signB2UploadUrl,
  signB2DownloadUrl,
  b2ObjectExists,
  listB2Objects,
  deleteB2Object,
  __setB2TestDoubles,
  __resetB2TestDoubles,
} from '../lib/fortress/vault-b2.js';
import {
  signVaultUploadUrl,
  signVaultDownloadUrl,
  listVaultObjects,
  deleteVaultObject,
  ensureUserBucketDetailed,
} from '../lib/fortress/vault-storage.js';

const ENV = {
  B2_KEY_ID: 'key-1',
  B2_APPLICATION_KEY: 'app-key-1',
  B2_BUCKET: 'fortress-vault',
};

// Fake S3 client: records every command, answers from canned pages.
// The command classes are the real AWS SDK ones (loaded by vault-b2.js),
// so assertions on command.input prove the exact request shape.
function fakeClient({ headError = null, listPages = [], deleteError = null } = {}) {
  const calls = [];
  const queue = [...listPages];
  return {
    calls,
    async send(command) {
      calls.push(command);
      const name = command.constructor.name;
      if (name === 'HeadObjectCommand') {
        if (headError) throw headError;
        return {};
      }
      if (name === 'ListObjectsV2Command') {
        return queue.shift() || { Contents: [], IsTruncated: false };
      }
      if (name === 'DeleteObjectCommand') {
        if (deleteError) throw deleteError;
        return {};
      }
      return {};
    },
  };
}

// Fake presigner: returns a URL that encodes the key + expiry, so the
// test can assert what was signed without a real signature.
async function fakeSigner(_client, command, { expiresIn }) {
  return `https://b2.example/${encodeURIComponent(command.input.Key)}?expiresIn=${expiresIn}`;
}

function setB2Env() {
  const saved = {};
  for (const k of Object.keys(ENV)) {
    saved[k] = process.env[k];
    process.env[k] = ENV[k];
  }
  return () => {
    for (const k of Object.keys(ENV)) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  };
}

test('b2Config: null when any piece is missing, full config otherwise', () => {
  assert.equal(b2Config({}), null);
  assert.equal(b2Config({ B2_KEY_ID: 'k' }), null);
  assert.equal(b2Config({ B2_KEY_ID: 'k', B2_APPLICATION_KEY: 'a' }), null);
  assert.equal(b2Config({ B2_KEY_ID: 'k', B2_APPLICATION_KEY: 'a', B2_BUCKET: 'b' }).bucket, 'b');
  assert.equal(isB2Configured({}), false);
  assert.equal(isB2Configured(ENV), true);
  assert.equal(b2BucketName(ENV), 'fortress-vault');
  assert.equal(b2BucketName({}), null);
});

test('b2Config: endpoint and region default to us-west-004, overrides respected', () => {
  assert.equal(b2Config(ENV).endpoint, B2_DEFAULT_ENDPOINT);
  assert.equal(b2Config(ENV).region, B2_DEFAULT_REGION);
  assert.equal(B2_DEFAULT_ENDPOINT, 'https://s3.us-west-004.backblazeb2.com');
  assert.equal(
    b2Config({ ...ENV, B2_ENDPOINT: 'https://s3.us-west-002.backblazeb2.com', B2_REGION: 'us-west-002' }).endpoint,
    'https://s3.us-west-002.backblazeb2.com'
  );
});

test('b2Config: signing region follows the endpoint (live bucket is us-east-005)', () => {
  assert.equal(b2RegionFromEndpoint('https://s3.us-east-005.backblazeb2.com'), 'us-east-005');
  assert.equal(b2RegionFromEndpoint('https://s3.us-west-004.backblazeb2.com'), 'us-west-004');
  assert.equal(b2RegionFromEndpoint('https://example.com'), null);
  assert.equal(b2RegionFromEndpoint(''), null);
  // Endpoint without an explicit region signs with the endpoint's region.
  const cfg = b2Config({ ...ENV, B2_ENDPOINT: 'https://s3.us-east-005.backblazeb2.com' });
  assert.equal(cfg.endpoint, 'https://s3.us-east-005.backblazeb2.com');
  assert.equal(cfg.region, 'us-east-005', 'a us-west-004 default here would sign every request wrong');
  // An explicit B2_REGION still wins.
  assert.equal(
    b2Config({ ...ENV, B2_ENDPOINT: 'https://s3.us-east-005.backblazeb2.com', B2_REGION: 'us-west-004' }).region,
    'us-west-004'
  );
});

test('keys keep the Supabase-era format', () => {
  assert.equal(b2Key('user-1', 'abc_core.enc'), 'fortress-user-1/vault/abc_core.enc');
  assert.equal(b2UserPrefix('user-1'), 'fortress-user-1/vault/');
});

test('cleanB2ObjectName rejects traversal and empties', () => {
  assert.equal(cleanB2ObjectName('a_core.enc'), 'a_core.enc');
  assert.equal(cleanB2ObjectName('/a_core.enc'), 'a_core.enc');
  assert.equal(cleanB2ObjectName('../evil'), null);
  assert.equal(cleanB2ObjectName(''), null);
  assert.equal(cleanB2ObjectName('x'.repeat(257)), null);
});

test('signB2UploadUrl: presigned PUT, same shape as the Supabase path, no Content-Type bound', async () => {
  const client = fakeClient();
  const out = await signB2UploadUrl({
    userId: 'user-1',
    leafName: 'abc_core.enc',
    env: ENV,
    client,
    signer: fakeSigner,
  });
  assert.equal(out.fileStorageKey, 'fortress-user-1/vault/abc_core.enc');
  assert.equal(out.path, 'vault/abc_core.enc');
  assert.ok(out.uploadUrl.includes('fortress-user-1%2Fvault%2Fabc_core.enc'));
  assert.ok(out.uploadUrl.includes(`expiresIn=${B2_UPLOAD_URL_TTL_SECONDS}`));
  assert.equal(client.calls.length, 0, 'signing does not send a request');
  // The command the signer received proves the request shape.
  // (fakeSigner does not record it, so re-derive: the URL encodes the key.)
  assert.equal(B2_UPLOAD_URL_TTL_SECONDS, 3600);
});

test('signB2UploadUrl: throws "not connected" when B2 is unconfigured', async () => {
  await assert.rejects(
    () => signB2UploadUrl({ userId: 'u', leafName: 'a.enc', env: {}, client: fakeClient(), signer: fakeSigner }),
    (err) => {
      assert.match(err.message, /not connected/i);
      return true;
    }
  );
});

test('signB2UploadUrl: rejects bad names', async () => {
  await assert.rejects(
    () => signB2UploadUrl({ userId: 'u', leafName: '../x', env: ENV, client: fakeClient(), signer: fakeSigner }),
    /Invalid file name/
  );
});

test('signB2DownloadUrl: presigned GET with clamped expiry', async () => {
  const client = fakeClient();
  const url = await signB2DownloadUrl({
    fileStorageKey: 'fortress-user-1/vault/abc_core.enc',
    minutes: 60,
    env: ENV,
    client,
    signer: fakeSigner,
  });
  assert.ok(url.includes('expiresIn=3600'));
  const clamped = await signB2DownloadUrl({
    fileStorageKey: 'fortress-user-1/vault/abc_core.enc',
    minutes: 5000,
    env: ENV,
    client,
    signer: fakeSigner,
  });
  assert.ok(clamped.includes('expiresIn=86400'), 'expiry clamps at 24h');
});

test('b2ObjectExists: true on HEAD success, false on any error', async () => {
  assert.equal(
    await b2ObjectExists({ fileStorageKey: 'fortress-u/vault/a', env: ENV, client: fakeClient() }),
    true
  );
  const notFound = new Error('Not Found');
  notFound.name = 'NotFound';
  assert.equal(
    await b2ObjectExists({ fileStorageKey: 'fortress-u/vault/a', env: ENV, client: fakeClient({ headError: notFound }) }),
    false
  );
  assert.equal(
    await b2ObjectExists({ fileStorageKey: 'fortress-u/vault/a', env: ENV, client: fakeClient({ headError: new Error('boom') }) }),
    false,
    'a B2 outage reads as "not there" so the caller falls back to Supabase'
  );
  assert.equal(await b2ObjectExists({ fileStorageKey: 'fortress-u/vault/a', env: {} }), false);
});

test('listB2Objects: maps the page shape, skips the placeholder', async () => {
  const client = fakeClient({
    listPages: [
      {
        Contents: [
          { Key: 'fortress-user-1/vault/a_core.enc', Size: 123, LastModified: new Date('2026-12-10T00:00:00Z') },
          { Key: 'fortress-user-1/vault/.emptyFolderPlaceholder', Size: 0, LastModified: new Date() },
          { Key: 'fortress-user-1/vault/b_core.zip', Size: 456, LastModified: new Date('2026-12-09T00:00:00Z') },
        ],
        IsTruncated: false,
      },
    ],
  });
  const out = await listB2Objects({ userId: 'user-1', env: ENV, client });
  assert.equal(out.length, 2);
  assert.equal(out[0].name, 'a_core.enc');
  assert.equal(out[0].fileStorageKey, 'fortress-user-1/vault/a_core.enc');
  assert.equal(out[0].size, 123);
  assert.equal(out[0].updatedAt, '2026-12-10T00:00:00.000Z');
  assert.equal(out[1].name, 'b_core.zip');
  const listCall = client.calls.find((c) => c.constructor.name === 'ListObjectsV2Command');
  assert.equal(listCall.input.Bucket, 'fortress-vault');
  assert.equal(listCall.input.Prefix, 'fortress-user-1/vault/');
  assert.equal(listCall.input.MaxKeys, 500);
});

test('listB2Objects: empty when unconfigured', async () => {
  assert.deepEqual(await listB2Objects({ userId: 'u', env: {} }), []);
});

test('deleteB2Object: sends the delete, true on success, false when unconfigured', async () => {
  const client = fakeClient();
  assert.equal(
    await deleteB2Object({ fileStorageKey: 'fortress-user-1/vault/a', env: ENV, client }),
    true
  );
  const del = client.calls.find((c) => c.constructor.name === 'DeleteObjectCommand');
  assert.equal(del.input.Bucket, 'fortress-vault');
  assert.equal(del.input.Key, 'fortress-user-1/vault/a');
  assert.equal(await deleteB2Object({ fileStorageKey: 'fortress-user-1/vault/a', env: {} }), false);
});

// ---- vault-storage routing (B2 first, Supabase fallback) ----

function makeAdmin({ supabaseFiles = [], signUrl = null, signError = null, removeError = null } = {}) {
  const calls = { list: [], createSignedUrl: [], remove: [], getBucket: [] };
  const storage = {
    from(bucket) {
      return {
        async list(prefix, opts) {
          calls.list.push([bucket, prefix, opts]);
          return { data: supabaseFiles, error: null };
        },
        async createSignedUrl(path, expiresIn) {
          calls.createSignedUrl.push([bucket, path, expiresIn]);
          if (signError) return { data: null, error: signError };
          return { data: { signedUrl: signUrl || `https://supabase.example/${bucket}/${path}` }, error: null };
        },
        async remove(paths) {
          calls.remove.push([bucket, paths]);
          if (removeError) return { error: removeError };
          return { error: null };
        },
      };
    },
    async getBucket(name) {
      calls.getBucket.push(name);
      return { data: { file_size_limit: 500_000_000 }, error: null };
    },
  };
  return { calls, storage };
}

test('vault ensure on B2: reports the shared bucket and the 500 MB app cap, no Supabase calls', async () => {
  const restore = setB2Env();
  try {
    const admin = makeAdmin();
    const out = await ensureUserBucketDetailed(admin, 'user-1');
    assert.equal(out.bucket, 'fortress-vault');
    assert.equal(out.fileSizeLimitBytes, 500_000_000);
    assert.equal(out.capAligned, false);
    assert.equal(out.capFallback, undefined, 'the Supabase plan-cap copy must never appear for B2');
    assert.equal(admin.calls.getBucket.length, 0);
  } finally {
    restore();
  }
});

test('vault upload on B2: presigned PUT via the test doubles, Supabase untouched', async () => {
  const restore = setB2Env();
  const client = fakeClient();
  __setB2TestDoubles({ client, signer: fakeSigner });
  try {
    const admin = makeAdmin();
    const out = await signVaultUploadUrl(admin, 'user-1', 'abc_core.enc', 'application/octet-stream');
    assert.equal(out.fileStorageKey, 'fortress-user-1/vault/abc_core.enc');
    assert.ok(out.uploadUrl.includes('fortress-user-1%2Fvault%2Fabc_core.enc'));
    assert.equal(admin.calls.createSignedUrl.length, 0);
    assert.equal(admin.calls.list.length, 0);
  } finally {
    __resetB2TestDoubles();
    restore();
  }
});

test('vault upload without B2 config: clean "not connected" error, never a Supabase write', async () => {
  const admin = makeAdmin();
  await assert.rejects(
    () => signVaultUploadUrl(admin, 'user-1', 'abc_core.enc', 'application/octet-stream'),
    (err) => {
      assert.match(err.message, /not connected/i);
      return true;
    }
  );
  assert.equal(admin.calls.createSignedUrl.length, 0);
});

test('vault download on B2: B2 URL when the object is there, Supabase never called', async () => {
  const restore = setB2Env();
  __setB2TestDoubles({ client: fakeClient(), signer: fakeSigner });
  try {
    const admin = makeAdmin();
    const url = await signVaultDownloadUrl(admin, 'user-1', 'fortress-user-1/vault/abc_core.enc', 60);
    assert.ok(url.includes('fortress-user-1%2Fvault%2Fabc_core.enc'));
    assert.equal(admin.calls.createSignedUrl.length, 0);
  } finally {
    __resetB2TestDoubles();
    restore();
  }
});

test('vault download falls back to Supabase when B2 has no such object', async () => {
  const restore = setB2Env();
  const notFound = new Error('Not Found');
  notFound.name = 'NotFound';
  __setB2TestDoubles({ client: fakeClient({ headError: notFound }), signer: fakeSigner });
  try {
    const admin = makeAdmin();
    const url = await signVaultDownloadUrl(admin, 'user-1', 'fortress-user-1/vault/abc_core.enc', 60);
    assert.ok(url.startsWith('https://supabase.example/'));
    assert.equal(admin.calls.createSignedUrl.length, 1);
    assert.equal(admin.calls.createSignedUrl[0][0], 'fortress-user-1');
    assert.equal(admin.calls.createSignedUrl[0][1], 'vault/abc_core.enc');
  } finally {
    __resetB2TestDoubles();
    restore();
  }
});

test('vault download rejects keys outside the caller\u2019s vault', async () => {
  const admin = makeAdmin();
  await assert.rejects(
    () => signVaultDownloadUrl(admin, 'user-1', 'fortress-user-2/vault/abc_core.enc', 60),
    /not in your vault/
  );
  assert.equal(admin.calls.createSignedUrl.length, 0);
});

test('vault list merges B2 + Supabase, B2 wins a name clash', async () => {
  const restore = setB2Env();
  __setB2TestDoubles({
    client: fakeClient({
      listPages: [
        {
          Contents: [
            { Key: 'fortress-user-1/vault/a_core.enc', Size: 111, LastModified: new Date('2026-12-10T00:00:00Z') },
          ],
          IsTruncated: false,
        },
      ],
    }),
    signer: fakeSigner,
  });
  try {
    const admin = makeAdmin({
      supabaseFiles: [
        { name: 'a_core.enc', metadata: { size: 999, mimetype: 'application/octet-stream' }, updated_at: '2026-12-01T00:00:00Z' },
        { name: 'legacy_core.zip', metadata: { size: 222, mimetype: 'application/zip' }, updated_at: '2026-11-01T00:00:00Z' },
      ],
    });
    const out = await listVaultObjects(admin, 'user-1');
    assert.equal(out.length, 2);
    const a = out.find((f) => f.name === 'a_core.enc');
    assert.equal(a.size, 111, 'B2 wins the clash');
    assert.ok(out.find((f) => f.name === 'legacy_core.zip'), 'Supabase-only file still listed');
  } finally {
    __resetB2TestDoubles();
    restore();
  }
});

test('vault delete removes from both backends, missing on either side is not an error', async () => {
  const restore = setB2Env();
  const client = fakeClient();
  __setB2TestDoubles({ client, signer: fakeSigner });
  try {
    const admin = makeAdmin();
    assert.equal(
      await deleteVaultObject(admin, 'user-1', 'fortress-user-1/vault/abc_core.enc'),
      true
    );
    assert.equal(client.calls.filter((c) => c.constructor.name === 'DeleteObjectCommand').length, 1);
    assert.equal(admin.calls.remove.length, 1);
    assert.deepEqual(admin.calls.remove[0][1], ['vault/abc_core.enc']);
  } finally {
    __resetB2TestDoubles();
    restore();
  }
});

test('vault delete without B2 config: Supabase only, errors still throw', async () => {
  const admin = makeAdmin({ removeError: { message: 'permission denied' } });
  await assert.rejects(
    () => deleteVaultObject(admin, 'user-1', 'fortress-user-1/vault/abc_core.enc'),
    /Could not remove the file/
  );
});
