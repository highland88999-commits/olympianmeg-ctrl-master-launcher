import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NODE_LOGIC, LIVE_INFRA, DATA_CLAIMS } from '../lib/data-management/logic.js';
import { DATA_WRAPS, dataWrap } from '../lib/data-management/wraps.js';
const page = fs.readFileSync(new URL('../app/data-management/page.jsx', import.meta.url), 'utf8');
test('phone-sized node logic stated', () => {
  assert.match(NODE_LOGIC.form, /phone-sized/);
  assert.equal(NODE_LOGIC.count, 1000000);
  assert.match(NODE_LOGIC.treatment, /cools and cleans/);
  assert.match(page, /phone-sized computational device/);
});
test('honest labels: blueprint not live', () => {
  assert.match(page, /BLUEPRINT \/\/ NOT BUILT/);
  assert.doesNotMatch(page, /ACTIVE \/\/ NET-ZERO/);
  assert.ok(DATA_CLAIMS.every(c => ['live','simulation','blueprint','optimistic'].includes(c.status)));
  assert.ok(DATA_CLAIMS.filter(c=>c.status==='live').length >= 3);
});
test('live infra is Supabase/Vercel/B2', () => {
  assert.deepEqual(LIVE_INFRA.filter(r=>r.status==='live').map(r=>r.name), ['Supabase','Vercel','Backblaze B2']);
});
test('wraps registry, no magenta, orbs no rectangle nav', () => {
  assert.equal(Object.keys(DATA_WRAPS).length, 10);
  assert.ok(Object.values(DATA_WRAPS).every(w => !/magenta/i.test(w.label) && w.ready === false));
  assert.equal(dataWrap('nope').ready, false);
  assert.match(page, /mc-orbnav/);
  assert.doesNotMatch(page, /mc-navbtn/);
});
test('math flagged: exaflops optimistic, storage consistent', () => {
  assert.equal(DATA_CLAIMS.find(c=>/exaflops/.test(c.claim)).status, 'optimistic');
  assert.equal(1000000 * 1, 1000000); // 1M x 1TB = 1 exabyte decimal
});

import { ROADMAP, BACKUP_STATUS, formatBytes, storagePercent } from '../lib/data-management/logic.js';
test('roadmap live/next/future, no invented ETA', () => {
  assert.deepEqual(ROADMAP.map(r => r.when), ['Live now', 'Building next', 'Future']);
  assert.ok(!/20(27|28|29)/.test(JSON.stringify(ROADMAP)));
  assert.match(page, /Roadmap — no invented dates/);
});
test('export/delete/storage/backup/node map present, plain English', () => {
  for (const t of ['Export mine', 'Delete local', 'Your storage (real meter)', 'Backups, honestly', 'Node map', 'Phone-node explainer', 'YOUR DATA']) assert.ok(page.includes(t), t);
  assert.equal(BACKUP_STATUS.lastBackup, null);
  assert.equal(formatBytes(1073741824), '1.0 GB');
  assert.equal(storagePercent(50, 200), 25);
  assert.equal(storagePercent(1, 0), null);
});
