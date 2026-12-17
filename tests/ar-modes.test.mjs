import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AR_REALMS, arRealmById, arRoomHeight, AR_ROOM_CAP_M } from '../lib/ar/registry.js';
import { AR_ALL_WRAPS } from '../lib/ar/wraps.js';

const root = path.join(process.cwd());

test('focus realms wired with themed objects', () => {
  const e = arRealmById('earth-2');
  assert.ok(e.objects.some((o) => o.kind === 'dino'));
  assert.ok(e.objects.some((o) => o.kind === 'parcel'));
  assert.equal(e.arRoute, '/earth-2/ar');
  const m = arRealmById('monsterverse');
  assert.ok(m.objects.some((o) => o.kind === 'kaiju'));
  assert.equal(m.route, '/hollow-earth');
  const b = arRealmById('blade-runner');
  assert.ok(b.objects.some((o) => o.kind === 'spinner'));
  assert.equal(b.particles, 'rain');
});

test('registry is broad and every entry is complete', () => {
  assert.ok(AR_REALMS.length >= 25, `registry ${AR_REALMS.length}`);
  const ids = new Set();
  for (const r of AR_REALMS) {
    assert.ok(!ids.has(r.id), `dup ${r.id}`); ids.add(r.id);
    assert.ok(r.name && r.route.startsWith('/') && r.arRoute.startsWith('/'));
    assert.ok(r.objects.length >= 1);
    for (const o of r.objects) assert.ok(o.label && o.kind && o.heightM > 0 && o.color && o.emissive);
    // back-route realm page exists in the repo
    assert.ok(fs.existsSync(path.join(root, 'app', r.route.slice(1), 'page.jsx')), `missing realm ${r.route}`);
  }
});

test('room scale caps titans, keeps small things true', () => {
  assert.equal(arRoomHeight(120), AR_ROOM_CAP_M);
  assert.equal(arRoomHeight(1.8), 1.8);
  assert.equal(arRoomHeight(0), 1);
  assert.ok(arRoomHeight(0.05) >= 0.2);
});

test('routes and component exist, circle orbs, honest framing', () => {
  for (const p of ['app/ar/page.jsx', 'app/ar/[realm]/page.jsx', 'app/earth-2/ar/page.jsx',
    'app/blade-runner/ar/page.jsx', 'app/hollow-earth/ar/page.jsx', 'app/monsterverse/ar/page.jsx',
    'components/ar/UniversalAR.jsx']) {
    assert.ok(fs.existsSync(path.join(root, p)), p);
  }
  const c = fs.readFileSync(path.join(root, 'components/ar/UniversalAR.jsx'), 'utf8');
  assert.match(c, /borderRadius: '50%'/);
  assert.match(c, /cannot pin them to real surfaces/);
  assert.match(c, /getUserMedia/);
  assert.match(c, /deviceorientation/);
  assert.match(c, /7000/); // INFO fades after 7 s
  assert.match(c, /AROrb on=\{camOn\} onClick=\{toggleAR\}/);
  const orb = fs.readFileSync(path.join(root, 'components/ar/AROrb.jsx'), 'utf8');
  assert.match(orb, />AR<\/text>/);
  assert.match(orb, /position: 'fixed', top, right/);
  for (const [page, href] of [['app/earth-2/page.jsx','/earth-2/ar'],['app/blade-runner/page.jsx','/blade-runner/ar'],['app/hollow-earth/page.jsx','/monsterverse/ar']])
    assert.ok(fs.readFileSync(path.join(root, page), 'utf8').includes(`AROrb href="${href}"`), page);
});

test('wraps: 33 across universal + three focus realms', () => {
  assert.equal(AR_ALL_WRAPS.length, 33);
  assert.equal(new Set(AR_ALL_WRAPS.map((w) => w.id)).size, 33);
  assert.ok(AR_ALL_WRAPS.some((w) => w.id === 'ar-toggle-orb'));
  for (const w of AR_ALL_WRAPS) assert.match(w.prompt, /original art only/);
});
