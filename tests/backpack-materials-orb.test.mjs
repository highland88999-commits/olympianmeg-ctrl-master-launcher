// tests/backpack-materials-orb.test.mjs
// MATERIALS MINIMIZED INTO AN ORB (Merlin, Dec 28 2026 late):
// "make the materials in backpack section minimized into an orb
// by default. Clicking the orb expands the materials user has
// and clicking the orb again minimizes the list back into the
// orb?"
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MATERIALS_DEFAULT_EXPANDED,
  materialsAutoExpand,
  materialsSummary,
  toggleMaterialsExpanded,
} from '../lib/backpack/materials-orb.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks += 1; };
const eq = (a, b, msg) => { assert.equal(a, b, msg); checks += 1; };

// Default: minimized into the orb.
eq(MATERIALS_DEFAULT_EXPANDED, false, 'materials start minimized');

// Click expands, click again minimizes, forever.
let open = MATERIALS_DEFAULT_EXPANDED;
open = toggleMaterialsExpanded(open);
eq(open, true, 'first orb click expands the list');
open = toggleMaterialsExpanded(open);
eq(open, false, 'second orb click minimizes back into the orb');
open = toggleMaterialsExpanded(open);
eq(open, true, 'third click expands again');

// The minimized orb still says what the user holds.
const s = materialsSummary([
  { name: 'Fossil', qty: 3 },
  { name: 'Blood sac', qty: 2 },
  { name: 'Iron', qty: 10 },
]);
eq(s.kinds, 3, 'kinds counted');
eq(s.total, 15, 'total pieces counted');
eq(materialsSummary([]).total, 0, 'empty pack reads zero');
eq(materialsSummary(null).kinds, 0, 'missing list reads zero kinds');
eq(materialsSummary([{ qty: 'junk' }, { qty: -4 }, null, { qty: 2.9 }]).total, 2,
  'junk quantities never poison the count');

// Searching / Resources opens the list; plain open stays minimized.
eq(materialsAutoExpand({ query: '', category: 'all' }), false, 'plain open stays minimized');
eq(materialsAutoExpand({ query: 'fossil', category: 'all' }), true, 'search opens materials');
eq(materialsAutoExpand({ query: '  ', category: 'all' }), false, 'blank search does not open');
eq(materialsAutoExpand({ query: '', category: 'resources' }), true, 'Resources chip opens materials');
eq(materialsAutoExpand({ query: '', category: 'weapons' }), false, 'Weapons chip does not');
eq(materialsAutoExpand(), false, 'no args stays minimized');

// Both backpack surfaces ride the ONE law + ONE orb header.
const hud = readFileSync(new URL('../components/backpack/BackpackHud.jsx', import.meta.url), 'utf8');
const profile = readFileSync(new URL('../components/profile/BackpackSection.jsx', import.meta.url), 'utf8');
const orb = readFileSync(new URL('../components/backpack/MaterialsOrb.jsx', import.meta.url), 'utf8');
const orbButton = readFileSync(new URL('../components/backpack/OrbButton.jsx', import.meta.url), 'utf8');

for (const [name, src] of [['HUD', hud], ['profile', profile]]) {
  ok(src.includes("from '@/components/backpack/MaterialsOrb'"), `${name} uses the shared MaterialsOrb`);
  ok(src.includes('useState(MATERIALS_DEFAULT_EXPANDED)'), `${name} starts minimized by default`);
  ok(src.includes('toggleMaterialsExpanded'), `${name} orb toggles expand/minimize`);
}
ok(hud.includes("(!isMaterials || materialsOpen) && items.map"),
  'HUD renders the materials list only while expanded');
ok(profile.includes("(g.kind !== 'material' || materialsOpen)"),
  'profile renders the materials list only while expanded');
ok(hud.includes('if (!open) setMaterialsOpen(MATERIALS_DEFAULT_EXPANDED)'),
  'closing the pack resets materials to minimized for the next open');
ok(orb.includes('Expand materials') && orb.includes('Minimize materials'),
  'orb label names both directions');
ok(orb.includes('tap the orb to expand') && orb.includes('tap the orb to minimize'),
  'orb hint tells the user what the tap does');
ok(orbButton.includes("'aria-expanded': expanded"),
  'orb announces expanded/minimized to screen readers');

console.log(`backpack-materials-orb: ${checks} checks pass`);
