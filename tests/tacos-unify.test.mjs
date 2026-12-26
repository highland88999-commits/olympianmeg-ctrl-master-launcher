// Tacos unify (Merlin, Dec 26 2026): /user-profile, /profile,
// /creator and /vault are ONE program now — /profile, with
// Creator Studio and Reader Vault as sections. The three
// duplicate routes are deleted, redirected, and out of every
// registry; every old entry point lands on the one roof.
import assert from 'node:assert';
import fs from 'node:fs';
import {
  PROFILE_SECTIONS, unifiedRedirect,
} from '../lib/profile/unified.js';
import {
  BOOKMARKS_KEY, artifactUrl, isSaved, parseBookmarks, toggleBookmarkList,
} from '../lib/profile/reader-vault.js';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const exists = (rel) => fs.existsSync(new URL(`../${rel}`, import.meta.url));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// One roof, sections for everything the four carried.
ok(PROFILE_SECTIONS.some((s) => s.id === 'creator'), 'creator section in nav');
ok(PROFILE_SECTIONS.some((s) => s.id === 'vault'), 'vault section in nav');
const page = read('app/profile/page.jsx');
for (const keep of ['CreatorStudio', 'ReaderVault', 'id="creator"', 'id="vault"', 'id="wallet"']) {
  ok(page.includes(keep), `profile mounts ${keep}`);
}

// Old routes redirect into sections, never dead-end.
assert.equal(unifiedRedirect('/user-profile'), '/profile#identity'); n++;
assert.equal(unifiedRedirect('/creator'), '/profile#creator'); n++;
assert.equal(unifiedRedirect('/vault'), '/profile#vault'); n++;
const config = read('next.config.js');
for (const [src, dst] of [['/user-profile', '/profile#identity'], ['/creator', '/profile#creator'], ['/vault', '/profile#vault']]) {
  ok(config.includes(`source: '${src}'`) && config.includes(`destination: '${dst}'`),
    `redirect ${src} -> ${dst}`);
}

// Duplicate routes and their media are gone.
for (const gone of [
  'app/user-profile/page.jsx', 'app/creator/page.jsx', 'app/vault/page.tsx',
  'public/images/menu/programs/user-profile.webp',
  'public/images/menu/programs/vault.webp',
  'public/videos/portals/user-profile.mp4', 'public/videos/portals/vault.mp4',
]) ok(!exists(gone), `deleted ${gone}`);

// No registry still lists a deleted route as a program.
for (const rel of [
  'lib/i18n/satellites.ts', 'lib/god-menus.js', 'app/world-nexus/world-names.js',
  'lib/portal-videos.js', 'lib/skyscraper/realm-routes.js',
  'lib/skyscraper/tower-directory.js', 'lib/all-links/wrap-map.js',
  'lib/seo-descriptions.js', 'lib/seo-routes.js',
]) {
  const src = read(rel);
  for (const route of ['/user-profile', '/creator', '/vault']) {
    ok(!src.includes(`"${route}"`) && !src.includes(`'${route}'`),
      `${rel} has no ${route} program entry`);
  }
}

// Entry points rewired to the one roof.
ok(read('app/alexandria/page.tsx').includes('src="/profile#vault"'), 'Alexandria vault pane -> profile vault');
ok(read('app/data-management/page.jsx').includes("'/profile#vault'"), 'data-management vault -> profile vault');
ok(read('lib/skyscraper/tower-halls.js').includes("['Creator','/profile#creator']"), 'hall creator door -> profile creator');
ok(read('lib/god-realms/planet-portals.js').includes("'/profile', '/wallet'"),
  'Athena placement inherited by /profile');

// Vault data path preserved exactly: same shelf key, same rows.
assert.equal(BOOKMARKS_KEY, 'reader_vault_bookmarks_v1'); n++;
assert.deepEqual(parseBookmarks('[{"id":7,"title":"T","author":"A"}]'),
  [{ id: 7, title: 'T', author: 'A' }]); n++;
assert.deepEqual(parseBookmarks('junk'), []); n++;
let shelf = toggleBookmarkList([], { id: 7, title: 'T', author: 'A', extra: 1 });
assert.deepEqual(shelf, [{ id: 7, title: 'T', author: 'A' }]); n++;
ok(isSaved(shelf, '7'), 'saved by string id');
shelf = toggleBookmarkList(shelf, { id: 7 });
assert.deepEqual(shelf, []); n++;
assert.equal(artifactUrl(7), '/alexandria/artifact?id=7'); n++;
const vault = read('components/profile/ReaderVault.jsx');
for (const keep of ["from('profiles')", "from('manuscripts')", 'BOOKMARKS_KEY', 'Reader alias', 'Reader bio']) {
  ok(vault.includes(keep), `vault keeps ${keep}`);
}

// Creator data paths preserved: same APIs, no second list.
const creator = read('components/profile/CreatorStudio.jsx');
for (const keep of ['/api/creator/earnings', '/api/creator/listings', '/api/creator/list', 'CREATOR_STEPS']) {
  ok(creator.includes(keep), `creator keeps ${keep}`);
}

console.log(`tacos-unify PASS ${n}`);
