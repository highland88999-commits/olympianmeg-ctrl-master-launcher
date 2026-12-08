// tests/memory-vault.test.mjs — THE MEMORY VAULT (Merlin, Dec 8, 2026):
// Ana Stelline's lab — the maker, the cabinets, the terminal, the copy
// rule, the disclaimers, the PIN rule. Pure lib + server PIN helpers +
// interior mount (registry, shell, portal, exit, seal gate) + static
// checks on the routes, the panel, and the scene wiring (those files
// need Next / WebGL, so the tests read their source, never run them).
// Run: node --test tests/memory-vault.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import {
  COPY_DISCLAIMER_CREATION,
  COPY_DISCLAIMER_TAKE,
  MEMORY_TYPES,
  VAULT_BUILDING_ID,
  VAULT_CABINETS,
  VAULT_GRAPHICS_AWAITED,
  VAULT_INDENTS_PER_SHELF,
  VAULT_MAX_BYTES,
  VAULT_ORB_INNER_RADIUS,
  VAULT_ORB_RADIUS,
  VAULT_PENDING_MESSAGE,
  VAULT_SHELVES_PER_CABINET,
  VAULT_TOTAL_INDENTS,
  copyAllowed,
  formatVaultDate,
  isVaultAddressValid,
  memoryTypeForMime,
  sanitizeVaultOrb,
  vaultAddresses,
  vaultAddressKey,
  vaultAddressLabel,
  vaultCopyItemFor,
  vaultIndentPosition,
  vaultOrbLabel,
  vaultOrbNeedsPin,
} from '../lib/blade-runner/memory-vault.js';
import {
  INTERIOR_REGISTRY,
  buildingBeacons,
  entryLocalPoint,
  exitPortalCrossing,
  exitPortalFor,
  fitCheck,
  interiorLayout,
  interiorPoiEntries,
  measureInteriorShell,
  portalCrossing,
  portalFor,
  roofPortalFor,
  sealCheck,
} from '../lib/blade-runner/interiors.js';
import { ORB_RADIUS } from '../lib/ships/orbs.js';

// Test-only loader maps '@/' to the repo root (memory-vault-server.js
// imports '@/lib/economy/...' like every route does).
register('./alias-loader.mjs', import.meta.url);
const server = await import('../lib/blade-runner/memory-vault-server.js');

const approx = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

const readyPublic = {
  id: 'orb-1', title: 'First rain', creator: 'Ana', createdAtMs: 1796688000000,
  memoryType: 'video', cabinet: 1, shelf: 1, indent: 1,
  isPublic: true, pinProtected: false, mine: false, status: 'ready',
};
const readyPrivate = { ...readyPublic, id: 'orb-2', isPublic: false, pinProtected: true };
const forming = { ...readyPublic, id: 'orb-3', status: 'uploading' };

// --- addresses ---------------------------------------------------------------

test('vault holds 24 indents: 4 cabinets x 2 shelves x 3 indents', () => {
  assert.equal(VAULT_CABINETS, 4);
  assert.equal(VAULT_SHELVES_PER_CABINET, 2);
  assert.equal(VAULT_INDENTS_PER_SHELF, 3);
  assert.equal(VAULT_TOTAL_INDENTS, 24);
  assert.equal(vaultAddresses().length, 24);
  const keys = new Set(vaultAddresses().map((a) => vaultAddressKey(a.cabinet, a.shelf, a.indent)));
  assert.equal(keys.size, 24);
});

test('indent addresses validate 1-based ranges only', () => {
  assert.equal(isVaultAddressValid(1, 1, 1), true);
  assert.equal(isVaultAddressValid(4, 2, 3), true);
  assert.equal(isVaultAddressValid(0, 1, 1), false);
  assert.equal(isVaultAddressValid(5, 1, 1), false);
  assert.equal(isVaultAddressValid(1, 3, 1), false);
  assert.equal(isVaultAddressValid(1, 1, 4), false);
  assert.equal(isVaultAddressValid(1.5, 1, 1), false);
  assert.equal(vaultAddressLabel(2, 1, 3), 'Cabinet 2, shelf 1, indent 3');
  assert.equal(vaultIndentPosition(5, 1, 1), null);
});

test('indent positions sit on the north-wall cabinets', () => {
  const p = vaultIndentPosition(1, 1, 1);
  assert.ok(approx(p.x, -9.2));
  assert.ok(approx(p.y, 1.02));
  assert.ok(approx(p.z, -7.05));
  const q = vaultIndentPosition(4, 2, 3);
  assert.ok(approx(q.x, 9.2));
  assert.ok(approx(q.y, 1.77));
  assert.ok(approx(q.z, -7.05));
});

// --- orb size + memory types ---------------------------------------------------

test('orb radius reuses the ship round value exactly (0.14 m)', () => {
  assert.equal(VAULT_ORB_RADIUS, 0.14);
  assert.equal(VAULT_ORB_RADIUS, ORB_RADIUS);
  assert.equal(VAULT_ORB_INNER_RADIUS, 0.09);
});

test('all four memory types in the model, with mime mapping + caps', () => {
  assert.deepEqual(MEMORY_TYPES, ['video', 'photo', 'text', 'audio']);
  assert.equal(memoryTypeForMime('video/mp4'), 'video');
  assert.equal(memoryTypeForMime('image/jpeg'), 'photo');
  assert.equal(memoryTypeForMime('audio/mpeg'), 'audio');
  assert.equal(memoryTypeForMime('text/plain'), 'text');
  assert.equal(memoryTypeForMime('application/pdf'), 'text');
  assert.equal(memoryTypeForMime('application/zip'), null);
  assert.equal(VAULT_MAX_BYTES.video, 50 * 1024 * 1024);
  assert.equal(VAULT_MAX_BYTES.photo, 8 * 1024 * 1024);
  assert.equal(VAULT_MAX_BYTES.audio, 20 * 1024 * 1024);
  assert.equal(VAULT_MAX_BYTES.text, 1 * 1024 * 1024);
});

// --- sanitize + labels ---------------------------------------------------------

test('sanitizeVaultOrb needs a title and drops unknown types', () => {
  assert.equal(sanitizeVaultOrb(null), null);
  assert.equal(sanitizeVaultOrb({ id: 'x' }), null);
  assert.equal(sanitizeVaultOrb({ id: 'x', title: 'T', memoryType: 'smell' }).memoryType, '');
  assert.equal(sanitizeVaultOrb({ id: 'x', title: 'T', memoryType: 'video' }).status, 'ready');
  assert.equal(sanitizeVaultOrb({ id: 'x', title: 'T', status: 'uploading' }).status, 'uploading');
});

test('orb label carries title + creator + date (parts drop when unknown)', () => {
  const label = vaultOrbLabel(readyPublic);
  assert.equal(label.title, 'First rain');
  assert.equal(label.byline, 'by Ana · Dec 8, 2026');
  assert.equal(formatVaultDate(0), '');
  assert.equal(vaultOrbLabel({ id: 'x', title: 'T', creator: '', createdAtMs: 0 }).byline, '');
});

test('a vault copy becomes a backpack memory-orb item', () => {
  const item = vaultCopyItemFor(readyPublic);
  assert.equal(item.kind, 'memory-orb');
  assert.equal(item.id, 'orb-1');
  assert.equal(item.name, 'First rain');
  assert.equal(item.meta.vaultOrbId, 'orb-1');
  assert.equal(item.meta.memoryType, 'video');
  assert.equal(vaultCopyItemFor(null), null);
});

// --- copy rules (client mirror) ------------------------------------------------

test('copyAllowed: owner always, public always, private needs a PIN, forming never', () => {
  assert.deepEqual(copyAllowed(readyPublic, {}), { ok: true });
  assert.deepEqual(copyAllowed(readyPublic, { isOwner: true }), { ok: true });
  assert.deepEqual(copyAllowed(readyPrivate, { isOwner: true }), { ok: true });
  assert.deepEqual(copyAllowed(readyPrivate, { pinVerified: true }), { ok: true });
  assert.deepEqual(copyAllowed(readyPrivate, {}), { ok: false, error: 'pin-required' });
  assert.deepEqual(copyAllowed(forming, { isOwner: true }), { ok: false, error: 'not-ready' });
  assert.deepEqual(copyAllowed(null, {}), { ok: false, error: 'bad-orb' });
});

test('vaultOrbNeedsPin: private from someone else only', () => {
  assert.equal(vaultOrbNeedsPin(readyPublic, {}), false);
  assert.equal(vaultOrbNeedsPin(readyPrivate, {}), true);
  assert.equal(vaultOrbNeedsPin(readyPrivate, { isOwner: true }), false);
  assert.equal(vaultOrbNeedsPin({ ...readyPrivate, mine: true }, {}), false);
});

// --- disclaimers (Merlin, Dec 8 — exact wording) --------------------------------

test('creation disclaimer names the copy, the staying original, and the email notification', () => {
  assert.ok(COPY_DISCLAIMER_CREATION.includes('takes a copy'));
  assert.ok(COPY_DISCLAIMER_CREATION.includes('original stays in its indent'));
  assert.ok(COPY_DISCLAIMER_CREATION.includes('not password protected'));
  assert.ok(COPY_DISCLAIMER_CREATION.includes('notified with the taker'));
  assert.ok(COPY_DISCLAIMER_CREATION.includes('email address'));
});

test('take-copy disclaimer names the copy, the staying original, and the uploader notice', () => {
  assert.ok(COPY_DISCLAIMER_TAKE.includes('taking a copy'));
  assert.ok(COPY_DISCLAIMER_TAKE.includes('original stays in its indent'));
  assert.ok(COPY_DISCLAIMER_TAKE.includes('uploader will be notified with your email address'));
});

// --- PIN (server) -----------------------------------------------------------------

test('PIN hashes verify, wrong PINs fail, format is 4–8 digits', () => {
  const { salt, hash } = server.hashPin('4821');
  assert.equal(typeof salt, 'string');
  assert.ok(salt.length >= 16);
  assert.equal(typeof hash, 'string');
  assert.equal(hash.length, 64);
  assert.equal(server.verifyPin('4821', salt, hash), true);
  assert.equal(server.verifyPin('4822', salt, hash), false);
  assert.equal(server.verifyPin('', salt, hash), false);
  assert.equal(server.verifyPin('4821', '', hash), false);
  assert.equal(server.isValidPin('4821'), true);
  assert.equal(server.isValidPin('12345678'), true);
  assert.equal(server.isValidPin('123'), false);
  assert.equal(server.isValidPin('123456789'), false);
  assert.equal(server.isValidPin('48a1'), false);
  assert.equal(server.isValidPin(null), false);
});

test('server copy rule: owner / public / PIN / forming', () => {
  const me = { id: 'u1' };
  const other = { id: 'u2' };
  // Server rows are DB-shaped (snake_case), not client-shaped.
  const pubRow = { id: 'orb-1', owner_id: 'u1', is_public: true, pin_hash: null, status: 'ready' };
  const privRow = { id: 'orb-2', owner_id: 'u1', is_public: false, pin_hash: 'x', status: 'ready' };
  assert.deepEqual(server.vaultCopyAllowed(pubRow, me), { ok: true });
  assert.deepEqual(server.vaultCopyAllowed(pubRow, other), { ok: true });
  const priv = server.vaultCopyAllowed(privRow, other, false);
  assert.equal(priv.ok, false);
  assert.equal(priv.status, 403);
  assert.deepEqual(server.vaultCopyAllowed(privRow, other, true), { ok: true });
  assert.deepEqual(server.vaultCopyAllowed(privRow, me), { ok: true });
  const notReady = server.vaultCopyAllowed({ ...pubRow, status: 'uploading' }, me);
  assert.equal(notReady.ok, false);
  assert.equal(notReady.status, 409);
  assert.equal(server.vaultCopyAllowed(null, me).status, 404);
});

// --- interior mount -------------------------------------------------------------

test('registry holds Ana Stelline lab: Phase 4, named, built, POI, plan slug', () => {
  const e = INTERIOR_REGISTRY[VAULT_BUILDING_ID];
  assert.equal(e.id, 'ana-stelline-lab');
  assert.equal(e.name, "Ana Stelline's memory lab");
  assert.equal(e.city, 'gold-city');
  assert.equal(e.kind, 'named');
  assert.equal(e.phase, 4);
  assert.equal(e.status, 'built');
  assert.equal(e.poi, true);
  assert.equal(e.shellId, 'ana-stelline-lab');
  assert.ok(interiorPoiEntries().some((p) => p.id === 'ana-stelline-lab'));
});

test('vault shell is a pocket: 23 x 15 m room, 6 m tall, sealed pocket', () => {
  const shell = measureInteriorShell('ana-stelline-lab');
  assert.equal(shell.kind, 'pocket');
  assert.ok(approx(shell.x, 650));
  assert.ok(approx(shell.z, 470));
  assert.ok(approx(shell.w, 24));
  assert.ok(approx(shell.d, 16));
  assert.ok(approx(shell.h, 6));
  assert.ok(approx(shell.iw, 23));
  assert.ok(approx(shell.id, 15));
  assert.equal(shell.face, 1);
  assert.deepEqual(shell.pocket, { yMin: -116, yMax: 116 });
});

test('vault portal is the freestanding door on the plaza, facing south', () => {
  const p = portalFor('ana-stelline-lab');
  assert.ok(approx(p.x, 650));
  assert.ok(approx(p.z, 470.78));
  assert.equal(p.face, 1);
  assert.equal(p.width, 3);
  assert.equal(p.height, 4);
  assert.ok(approx(p.entryYaw, 0));
  assert.equal(p.city, 'gold-city');
  // A walker south of the door, walking north through it, enters.
  assert.equal(portalCrossing({ x: 650, z: 472 }, { x: 650, z: 470 }, p), 'enter');
  // A walker walking away does not.
  assert.equal(portalCrossing({ x: 650, z: 470 }, { x: 650, z: 472 }, p), null);
});

test('vault has no roof portal, and its beacon rises from the door', () => {
  assert.equal(roofPortalFor('ana-stelline-lab'), null);
  const beacons = buildingBeacons().filter((b) => b.buildingId === 'ana-stelline-lab');
  assert.equal(beacons.length, 1);
  assert.ok(approx(beacons[0].x, 650));
  assert.ok(approx(beacons[0].z, 470));
  assert.equal(beacons[0].baseY, 6);
});

test('vault exit is on the north wall, facing south at the plaza', () => {
  const e = exitPortalFor('ana-stelline-lab');
  assert.equal(e.localX, 0);
  assert.ok(approx(e.localZ, -6.9));
  assert.equal(e.axis, 'z');
  assert.equal(e.gapHeight, 4);
  assert.equal(e.streetName, 'GOLD CITY — TYRELL REACH');
  assert.equal(exitPortalCrossing({ x: 0, z: -6.5 }, { x: 0, z: -7.2 }, e, 7.5), 'exit');
  // Entry lands just inside the south entry wall.
  assert.deepEqual(entryLocalPoint('ana-stelline-lab', { x: 0.5, z: 0 }), { x: 0.5, z: 6 });
});

test('vault seal gate is green; fit fails by design (232 m pocket in a 6 m room)', () => {
  const seal = sealCheck('ana-stelline-lab');
  assert.equal(seal.ok, true, JSON.stringify(seal.violations.slice(0, 3)));
  assert.equal(seal.total, 0);
  assert.equal(fitCheck('ana-stelline-lab').ok, false);
  const layout = interiorLayout('ana-stelline-lab');
  assert.equal(layout.meshes.length, 43);
  assert.ok(layout.lights.length <= 6, 'light budget holds');
  assert.equal(layout.lights.length, 4);
  assert.equal(layout.groundSurfaces.length, 1);
  assert.equal(layout.exitPortal.buildingId, 'ana-stelline-lab');
  assert.ok(layout.meshes.some((m) => m.id === 'cabinet-1-back'));
  assert.ok(layout.meshes.some((m) => m.id === 'maker-pedestal'));
  assert.ok(layout.meshes.some((m) => m.id === 'terminal-console'));
  assert.ok(!layout.meshes.some((m) => m.kind === 'glass' && m.surface === 'glass'), 'no street-facing glass');
});

// --- graphics awaited -------------------------------------------------------------

test('seven surfaces await the Graphics Muse (nothing invented, nothing wired)', () => {
  assert.equal(VAULT_GRAPHICS_AWAITED.length, 7);
  const ids = VAULT_GRAPHICS_AWAITED.map((g) => g.promptId);
  assert.ok(ids.includes('vault-cabinet-front.jpg'));
  assert.ok(ids.includes('vault-terminal-screen.jpg'));
  assert.ok(ids.includes('vault-maker-station.jpg'));
  assert.ok(ids.includes('vault-lab-wall.jpg'));
  assert.ok(VAULT_GRAPHICS_AWAITED.every((g) => g.surface && g.promptId && g.where));
});

// --- SQL migration (static) ---------------------------------------------------------

test('migration defines both tables, the private bucket, RLS, and the address unique key', () => {
  const sql = read('../supabase/memory-vault.sql');
  assert.ok(sql.includes('create table if not exists public.memory_vault_orbs'));
  assert.ok(sql.includes('create table if not exists public.memory_vault_copies'));
  assert.ok(sql.includes("insert into storage.buckets (id, name, public)"));
  assert.ok(sql.includes("'memory-vault-files', 'memory-vault-files', false"));
  assert.ok(sql.includes('unique (cabinet, shelf, indent)'));
  assert.ok(sql.includes('pin_hash'));
  assert.ok(sql.includes('taker_email'));
  assert.ok(sql.includes('auth.uid() = owner_id'));
  assert.ok(sql.includes('enable row level security'));
  assert.ok(sql.includes('GREEN-LIT Dec 8, 2026'));
});

// --- routes (static: handlers only, no leaked exports) --------------------------------

test('vault routes export only handlers + route config', () => {
  const files = [
    '../app/api/memory-vault/orbs/route.js',
    '../app/api/memory-vault/orbs/[id]/route.js',
    '../app/api/memory-vault/orbs/[id]/confirm/route.js',
    '../app/api/memory-vault/copy/route.js',
    '../app/api/memory-vault/slot/route.js',
    '../app/api/memory-vault/notifications/route.js',
  ];
  for (const f of files) {
    const src = read(f);
    const exports = [...src.matchAll(/export const (\w+)/g)].map((m) => m[1]);
    assert.ok(exports.length > 0, `${f}: no exports`);
    assert.ok(exports.every((e) => ['GET', 'POST', 'PATCH', 'DELETE', 'dynamic'].includes(e)),
      `${f}: unexpected export ${exports.join(', ')}`);
  }
});

test('copy route records the copy and returns the take disclaimer; slot needs a copy record', () => {
  const copySrc = read('../app/api/memory-vault/copy/route.js');
  assert.ok(copySrc.includes("from('memory_vault_copies')"));
  assert.ok(copySrc.includes('.insert({ orb_id: row.id, taker_id: auth.user.id, taker_email:'));
  assert.ok(copySrc.includes('COPY_DISCLAIMER_TAKE'));
  assert.ok(copySrc.includes('verifyPin'));
  const slotSrc = read('../app/api/memory-vault/slot/route.js');
  assert.ok(slotSrc.includes("from('memory_vault_copies')"));
  assert.ok(slotSrc.includes('Take a copy of that orb first'));
  assert.ok(slotSrc.includes('createSignedUrl'));
  const orbsSrc = read('../app/api/memory-vault/orbs/route.js');
  assert.ok(orbsSrc.includes('createSignedUploadUrl'));
  assert.ok(orbsSrc.includes('COPY_DISCLAIMER_CREATION'));
  assert.ok(orbsSrc.includes("status: 503"));
});

// --- panel + scene wiring (static) ------------------------------------------------------

test('panel shows both disclaimers, circle-orb close + fullscreen, and the pending state', () => {
  const src = read('../components/blade-runner/MemoryVaultPanel.jsx');
  assert.ok(src.includes('COPY_DISCLAIMER_CREATION'));
  assert.ok(src.includes('COPY_DISCLAIMER_TAKE'));
  assert.ok(src.includes('VAULT_PENDING_MESSAGE'));
  assert.ok(src.includes('forming'));
  assert.ok(src.includes('OrbButton'));
  assert.ok(src.includes('requestFullscreen'));
  assert.ok(src.includes("Take it out of the slot"));
  assert.ok(src.includes('addMemoryOrbItem'));
});

test('scene mounts the VaultRoom with orbs + forming + slotted, and the HUD snap carries insideVault', () => {
  const src = read('../app/blade-runner/world3d.js');
  assert.ok(src.includes('function VaultRoom'));
  assert.ok(src.includes("buildingId === VAULT_BUILDING_ID"));
  assert.ok(src.includes('blade-runner-proj-starburst'));
  assert.ok(src.includes('insideVault'));
  assert.ok(src.includes("'ana-stelline-lab': '#ff8c1a'"));
  assert.ok(!src.includes('blade-runner-proj-orbs'), 'the 50-orb sheet is never used');
  const page = read('../app/blade-runner/page.jsx');
  assert.ok(page.includes('MemoryVaultPanel'));
  assert.ok(page.includes('insideVault'));
  assert.ok(page.includes('vaultOrbs={vaultOrbs}'));
  assert.ok(page.includes('vaultSlottedId={vaultSlotted ? vaultSlotted.orbId : null}'));
});

test('pending message is honest: no fake orbs, no pretending the data layer is live', () => {
  assert.ok(VAULT_PENDING_MESSAGE.includes('not set up yet'));
  assert.ok(VAULT_PENDING_MESSAGE.includes('no memories are shown'));
});
