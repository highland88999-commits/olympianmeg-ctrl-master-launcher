import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PHONE_HOME_WRAPS, phoneHomeWrapStyle } from '../lib/phone-home/wraps.js';

const page = readFileSync(new URL('../app/phone-home/page.tsx', import.meta.url), 'utf8');
const contacts = readFileSync(new URL('../app/phone-home/contacts-tab.tsx', import.meta.url), 'utf8');
const banner = readFileSync(new URL('../app/phone-home/advisory-banner.tsx', import.meta.url), 'utf8');

test('14 wraps, no magenta, planned paths', () => {
  assert.equal(PHONE_HOME_WRAPS.length, 14);
  for (const w of PHONE_HOME_WRAPS) {
    assert.ok(!/magenta|#f0f|#ff00ff/i.test(JSON.stringify(w)), w.id);
    assert.match(w.planned_path, /^public\/textures\/phone-home\/.+\.jpg$/);
    assert.ok(phoneHomeWrapStyle(w.id).background.includes(w.fallback_base));
  }
});

test('one panel at a time — no swipe carousel, no peeking cards', () => {
  assert.ok(!page.includes('600%'));
  assert.ok(!page.includes('translateX'));
  assert.ok(!page.includes('onTouchStart'));
  for (const p of ['Audio', 'Video', 'Dial', 'Text', 'Steps', 'Contacts']) assert.ok(page.includes(`label: '${p}'`), p);
});

test('no ghost double-text: no backdrop blur anywhere', () => {
  for (const [n, s] of [['page', page], ['contacts', contacts], ['banner', banner]]) {
    assert.ok(!s.includes('backdrop-blur'), n);
    assert.ok(!s.includes('bg-black/40'), n);
  }
});

test('exit and background are separate orbs, no EXIT MATRIX overlap', () => {
  assert.ok(!page.includes('EXIT MATRIX'));
  assert.ok(page.includes('aria-label="Exit Phone Home"'));
  assert.ok(page.includes('aria-label="Cycle background"'));
});

test('honest wiring labels', () => {
  assert.ok(page.includes('Real-number calling is not set up yet'));
  assert.ok(page.includes('not SMS'));
  assert.ok(page.includes('Type steps, or tap Count and walk with phone in hand — browser counts motion, no Health app access.'));
  assert.ok(page.includes('Count my steps'));
  assert.ok(page.includes('Your Phone Home code'));
  assert.ok(page.includes('Text did not send'));
  assert.ok(!page.includes('PSTN Trunk Gateway'));
  assert.ok(!page.includes('Peer Node Hash'));
});

test('bottom clearance for master orb / radio bar', () => {
  assert.ok(page.includes('pb-[132px]'));
});
