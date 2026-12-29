// tests/alexandria-programs.test.mjs
// Pins: every Alexandria-related program (Merlin's two sorted
// sections, Dec 24 2026) is reachable from /alexandria itself.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ALEXANDRIA_PROGRAM_GROUPS, ALEXANDRIA_PROGRAMS } from '../lib/alexandria/programs.js';

let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass += 1; };

ok(ALEXANDRIA_PROGRAM_GROUPS.length === 2, 'two sections');
ok(ALEXANDRIA_PROGRAM_GROUPS[0].programs.length === 9, 'books section holds 9 (Playbook added Dec 26)');
ok(ALEXANDRIA_PROGRAM_GROUPS[1].programs.length === 4, 'learning section holds 4');
ok(ALEXANDRIA_PROGRAMS.length === 13, '13 related programs (Playbook Dec 26)');

const routes = ALEXANDRIA_PROGRAMS.map((p) => p.route);
ok(new Set(routes).size === 13, 'no duplicate routes');
for (const expected of [
  '/alexandria', '/manuscript-forge', '/publisher-studio', '/nexus-codex',
  '/journal', '/notepad', '/nv2-video-library', '/hitchhikers-guide',
  '/education', '/olympian-education', '/languages', '/museum',
]) {
  ok(routes.includes(expected), `register carries ${expected}`);
  const dir = new URL(`../app${expected}/`, import.meta.url);
  ok(existsSync(dir), `route exists on disk: ${expected}`);
}
for (const p of ALEXANDRIA_PROGRAMS) {
  ok(p.name && p.blurb, `${p.route} has plain-English name and blurb`);
  ok(['here', 'studio', 'route'].includes(p.action), `${p.route} action is known`);
}

const page = readFileSync(new URL('../app/alexandria/page.tsx', import.meta.url), 'utf8');
ok(page.includes("from '@/lib/alexandria/programs'"), 'page imports the register');
ok(page.includes('searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, searchQuery).map'), 'page renders every section (one search filters them)');
ok(page.includes('openAlexandriaProgram'), 'page opens programs from the directory');
ok(page.includes('Alexandria programs'), 'directory is labelled in plain English');
// The pieces that were already reachable stay reachable.
ok(page.includes("import('@/app/publisher-studio/page')"), 'Publisher Studio mounts in its pane (no iframe)');
ok(page.includes("'/manuscript-forge'") || page.includes('Manuscript Forge'), 'Manuscript Forge stays reachable');
ok(page.includes("import('@/components/profile/ReaderVault')"), 'Reader Vault mounts in its pane (no iframe)');
ok(page.includes('href="/profile#vault"'), 'Vault pane still links the one profile vault section');
ok(!page.includes('<iframe'), 'Alexandria has no iframe fragmentation left');

console.log(`alexandria-programs PASS ${pass}`);
