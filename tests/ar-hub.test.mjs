import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrMatrix } from '../lib/qr.js';
import { SKY_RING, SKY_CENTRE, AR_HUB_URL, skyAmount, skyGuidance, ringOffset, ringScale } from '../lib/hub/ar-sky.js';

test('QR for AR hub URL matches reference encoder (v3-M mask0)', () => {
  const q = qrMatrix(AR_HUB_URL);
  assert.equal(q.version, 3); assert.equal(q.size, 29);
  const rows = q.modules.map((r) => r.map((c) => (c ? '1' : '0')).join(''));
  // first/last rows + format row from reference (python qrcode, forced)
  assert.equal(rows[0], '11111110010100100111001111111');
  assert.equal(rows[8], '10101010000110001111100010010');
  assert.equal(rows[28], '11111110111000001101100100011');
  assert.equal(qrMatrix('x'.repeat(200)), null);
});
test('sky amount + guidance', () => {
  assert.equal(skyAmount(90), 0); assert.equal(skyAmount(0), 1);
  assert.match(skyGuidance(90, false), /Look up/);
  assert.match(skyGuidance(0, true), /hub is in the sky/);
  assert.match(skyGuidance(null, false), /Drag/);
});
test('ring offset wraps yaw and clamps', () => {
  assert.deepEqual(ringOffset({ alpha: 350, beta: 45 }, { alpha: 10, beta: 45 }), { x: -80, y: 0 });
  assert.equal(ringOffset({ alpha: 0, beta: 0 }, { alpha: 90, beta: 90 }).x, -90);
  assert.deepEqual(ringOffset(null, null), { x: 0, y: 0 });
  assert.ok(ringScale(0) > ringScale(90));
});
test('ring destinations unique, centre concourse', () => {
  assert.equal(SKY_RING.length, 12);
  assert.equal(new Set(SKY_RING.map((d) => d.href)).size, 12);
  assert.equal(SKY_CENTRE.href, '/?concourse=1');
});
