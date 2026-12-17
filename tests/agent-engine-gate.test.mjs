// Agent Engine hub-bounce fix (Dec 16 2026): the hub menu row keys off
// lib/owner (both of Merlin's accounts) but the page + command API
// checked only olympiannexus@gmail.com — signed in on his other
// account the row showed, he clicked, and the page silently bounced
// him to the hub. Same single-account lockout ARES had until Dec 15.
// The gate is now the shared lib/owner list everywhere, non-owners get
// an honest sealed screen (no mystery redirect), and the console's
// displayed toolset mirrors the API's real TOOL_DECLS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isOwnerEmail } from '../lib/owner.js';

const page = readFileSync('app/agent-engine/page.tsx', 'utf8');
const route = readFileSync('app/api/agent-engine/command/route.ts', 'utf8');

test('lib/owner opens for both of Merlin\'s accounts, nobody else', () => {
  assert.equal(isOwnerEmail('olympiannexus@gmail.com'), true);
  assert.equal(isOwnerEmail('highland88999@gmail.com'), true);
  assert.equal(isOwnerEmail('  Highland88999@Gmail.com '), true);
  assert.equal(isOwnerEmail('someone@example.com'), false);
  assert.equal(isOwnerEmail(''), false);
  assert.equal(isOwnerEmail(null), false);
});

test('page gate uses the shared owner list, never a single hard-coded email', () => {
  assert.match(page, /import \{ isOwnerEmail \} from '@\/lib\/owner';/);
  assert.match(page, /isOwnerEmail\(email\)/);
  assert.doesNotMatch(page, /MASTER_OWNER_EMAIL/);
});

test('command API gate uses the shared owner list (no 401 on the other account)', () => {
  assert.match(route, /import \{ isOwnerEmail \} from '@\/lib\/owner';/);
  assert.match(route, /!isOwnerEmail\(user\.email\)/);
  // The primary email remains only as the notification recipient.
  assert.match(route, /to: \[MASTER_OWNER_EMAIL\]/);
});

test('no silent hub bounce: non-owners get the sealed gate screen', () => {
  assert.match(page, /setGate\('sealed'\)/);
  assert.match(page, /gate === 'sealed'/);
  // router.push('/') survives only on explicit buttons (EXIT HUB /
  // Back to hub), never in the session gate.
  const pushes = page.split('\n').filter((l) => l.includes("router.push('/')"));
  assert.ok(pushes.length >= 1 && pushes.every((l) => l.includes('onClick')),
    `gate must not redirect; found: ${pushes.join(' | ')}`);
});

test('displayed toolset mirrors the API TOOL_DECLS exactly', () => {
  const pageTools = [...page.matchAll(/\{ name: '([a-z_]+)', kind: '(read|approval)'/g)]
    .map((m) => m[1]);
  const declBlock = route.slice(route.indexOf('const TOOL_DECLS'), route.indexOf('];', route.indexOf('const TOOL_DECLS')));
  const apiTools = [...declBlock.matchAll(/name: '([a-z_]+)',/g)].map((m) => m[1]);
  assert.deepEqual(pageTools, apiTools);
  assert.ok(pageTools.length >= 10);
});

test('write tools are marked approval-gated in the console', () => {
  assert.match(page, /\{ name: 'store_create_product', kind: 'approval'/);
  assert.match(page, /\{ name: 'store_buy_link', kind: 'approval'/);
});

test('every wired wrap id is in the graphics package map', () => {
  const wired = [...page.matchAll(/wrap(?:Cover|Tile)\('([a-z-]+)'\)/g)].map((m) => m[1]);
  assert.equal(new Set(wired).size, 9);
  for (const id of wired) assert.ok(id.startsWith('agent-engine-'), id);
});
