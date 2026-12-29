import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  sanitizeSeedEntry, sanitizeSeedGallery, mergeSeedGalleries,
  upsertSeed, removeSeed, SEED_GALLERY_MAX,
} from '../lib/world-engine/seed-gallery.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n += 1; };

// sanitize
ok(sanitizeSeedEntry(null) === null, 'null junk');
ok(sanitizeSeedEntry({ seed: '  ' }) === null, 'blank seed junk');
ok(sanitizeSeedEntry({ seed: 'Amber Lagoon 742' }).seed === 'Amber-Lagoon-742', 'seed normalized');
ok(sanitizeSeedEntry({ seed: 'x'.repeat(90) }).seed.length === 64, 'seed capped 64');
ok(sanitizeSeedEntry({ seed: 'A', name: 'n'.repeat(90) }).name.length === 80, 'name capped 80');
ok(sanitizeSeedEntry({ seed: 'A', savedAt: 'junk' }).savedAt === null, 'bad date null');

// gallery dedupe/newest/cap
const g = sanitizeSeedGallery([
  { seed: 'A', savedAt: '2026-01-01T00:00:00Z' },
  { seed: 'A', savedAt: '2026-02-01T00:00:00Z', name: 'newer' },
  { seed: 'B' }, null, { seed: '' },
]);
ok(g.length === 2 && g[0].seed === 'A' && g[0].name === 'newer', 'dedupe newest first');
ok(sanitizeSeedGallery(Array.from({ length: 300 }, (_, i) => ({ seed: `S${i}` }))).length === SEED_GALLERY_MAX, 'cap');
ok(sanitizeSeedGallery('junk').length === 0, 'junk list empty');

// merge = migration, nothing lost
const merged = mergeSeedGalleries(
  [{ seed: 'Device-1', savedAt: '2026-01-01T00:00:00Z' }, { seed: 'Both', savedAt: '2026-03-01T00:00:00Z' }],
  [{ seed: 'Account-1', savedAt: '2026-02-01T00:00:00Z' }, { seed: 'Both', name: 'Named', savedAt: '2026-01-15T00:00:00Z' }],
);
ok(merged.length === 3, 'union');
ok(merged.find((e) => e.seed === 'Both').name === 'Named', 'name survives merge');
ok(merged[0].seed === 'Both', 'newest first after merge');

// upsert/remove
const up = upsertSeed([{ seed: 'Old' }], 'New Seed', 'World', '2026-04-01T00:00:00Z');
ok(up[0].seed === 'New-Seed' && up.length === 2, 'upsert top');
ok(removeSeed(up, 'New Seed').length === 1, 'remove');
ok(removeSeed(up, 'nope').length === 2, 'remove missing no-op');

// route + SQL + UI pins
const route = readFileSync(new URL('../app/api/hitchhiker/seeds/route.js', import.meta.url), 'utf8');
for (const pin of ['export const GET', 'export const POST', 'export const PUT', 'export const DELETE',
  'seed_table_missing', 'auth.user.id', 'mergeSeedGalleries']) ok(route.includes(pin), `route ${pin}`);
ok(!/export const (?!dynamic|GET|POST|PUT|DELETE)/.test(route), 'route exports only handlers/config');
const sql = readFileSync(new URL('../supabase/hitchhiker-seed-gallery.sql', import.meta.url), 'utf8');
for (const pin of ['hitchhiker_seed_gallery', 'enable row level security', 'auth.uid() = user_id',
  'for select', 'for insert', 'for update', 'for delete', 'primary key (user_id, seed)']) ok(sql.includes(pin), `sql ${pin}`);
const ui = readFileSync(new URL('../app/hitchhikers-guide/MultiverseWorld.jsx', import.meta.url), 'utf8');
for (const pin of ['/api/hitchhiker/seeds', 'Save this world', 'deleteSeed', 'shareSeed',
  'same worlds on every device', 'mergeSeedGalleries']) ok(ui.includes(pin), `ui ${pin}`);

console.log(`seed-gallery: ${n} checks passed`);
