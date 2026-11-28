// Miles' vault (planet) lib pins (Nov 28, 2026): the re-homed Babel
// vault — same validation, same crypto, new table name. The page and
// the keeper gate are covered by the build + probe; these are the
// pure, headless-testable parts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VAULT_TABLE,
  VAULT_BUCKET,
  ITEM_TYPES,
  LIMITS,
  validateItem,
  describeItemType,
} from '../lib/miles-vault/vault.js';
import { encryptText, decryptText } from '../lib/miles-vault/crypto.js';

test('the vault table is the re-homed miles_vault_items', () => {
  assert.equal(VAULT_TABLE, 'miles_vault_items');
  // The storage bucket keeps its old name: the encrypted photos
  // already live there, and renaming a bucket would strand them.
  assert.equal(VAULT_BUCKET, 'babel-vault');
  assert.deepEqual([...ITEM_TYPES], ['photo', 'note', 'credential']);
});

test('validateItem: a good item passes, bad items say why in plain words', () => {
  const good = {
    itemType: 'note',
    name: 'For Miles',
    passphrase: 'correct horse battery',
    confirmPassphrase: 'correct horse battery',
    textContent: 'Something worth keeping.',
    fileInfo: null,
  };
  assert.deepEqual(validateItem(good), []);
  assert.ok(validateItem({ ...good, passphrase: 'short', confirmPassphrase: 'short' }).length > 0);
  assert.ok(validateItem({ ...good, confirmPassphrase: 'different' }).some((e) => /match/i.test(e)));
  assert.ok(validateItem({ ...good, name: '   ' }).length > 0);
  assert.ok(validateItem({ ...good, textContent: '  ' }).length > 0);
  assert.ok(validateItem({ ...good, itemType: 'photo', fileInfo: null }).length > 0);
  assert.ok(validateItem({
    ...good,
    itemType: 'photo',
    fileInfo: { type: 'application/pdf', size: 100 },
  }).length > 0);
  assert.ok(validateItem({
    ...good,
    itemType: 'photo',
    fileInfo: { type: 'image/png', size: LIMITS.photoMaxBytes + 1 },
  }).length > 0);
  assert.ok(validateItem({
    ...good,
    itemType: 'photo',
    fileInfo: { type: 'image/jpeg', size: 1024 },
  }).length === 0);
});

test('describeItemType names every kind', () => {
  assert.equal(describeItemType('photo'), 'Photo');
  assert.equal(describeItemType('note'), 'Note');
  assert.equal(describeItemType('credential'), 'Account credential');
});

test('the moved crypto still round-trips text (same AES-GCM, same KDF)', async () => {
  const { ciphertextB64, ivB64, saltB64 } = await encryptText('kept for Miles', 'a-long-enough-passphrase');
  assert.equal(await decryptText(ciphertextB64, 'a-long-enough-passphrase', ivB64, saltB64), 'kept for Miles');
  await assert.rejects(
    decryptText(ciphertextB64, 'wrong-passphrase', ivB64, saltB64),
    /decrypt|OperationError/i,
  );
});
