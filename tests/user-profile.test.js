// tests/user-profile.test.js — Reader shelf in the ONE profile.
// Run: node tests/user-profile.test.js (from repo root).
import { readFileSync } from 'fs';
const shelf = readFileSync('components/profile/ReaderShelf.jsx', 'utf8');
const lib = readFileSync('lib/profile/reader-shelf.js', 'utf8');
const redirect = readFileSync('app/user-profile/page.jsx', 'utf8');
const vault = readFileSync('app/vault/page.tsx', 'utf8');
let passed = 0, failed = 0;
const t = (name, cond) => { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } };
t('old route redirects to one profile', /ProfileRedirect/.test(redirect));
t('vault redirects to reading shelf', /ProfileRedirect/.test(vault));
t('plain heading', /Your reading shelf/.test(shelf));
t('reading name editing', /Reading name/.test(shelf));
t('about you editing', /About you/.test(shelf));
t('avatar upload', /Upload profile picture/.test(shelf));
t('all shelf tabs plain', /label: 'Library'/.test(lib) && /label: 'Borrowed'/.test(lib) && /label: 'Saved'/.test(lib));
t('browse inside shelf', /Browse/.test(shelf) && /Search the library/.test(shelf));
t('can add books', /Add book/.test(shelf));
t('borrowed due dates plain', /Due back in/.test(lib) && /Due back in \(days\)/.test(shelf));
t('remove has undo', /Undo/.test(shelf));
t('no jargon', !/Anonymous Node|Network Alias|Bio Matrix|INITIALIZE CODEX|Reader Vault/.test(shelf));
t('data keys preserved', /'reader-vault'/.test(lib) && /reader_vault_bookmarks_v1/.test(lib));
t('private by default stated', /private unless you share/.test(shelf));
t('no external URLs', !/https?:\/\//.test(shelf));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
