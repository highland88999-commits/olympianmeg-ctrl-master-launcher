// tests/coming-soon-round-a.test.mjs — Dec 20 coming-soon elimination
// (Task A files): honest wording, soul banking route, phone motion
// steps, Predator HUNTED, volleyball lobby realtime, EndScreen
// handler-less actions hidden. Source checks + pure logic, no network.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPredatorRun, predatorSnapshot } from '../lib/alien-predator/predator-logic.js';
import { buildEndScreen } from '../lib/games/end-screen.js';
import { followButtonState } from '../lib/agora/social.js';
import { createVolleyLobby, volleyLobbySummary } from '../lib/sports/volleyball-pvp.js';
import { ENTRY } from '../lib/coney-island/park.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const TASK_A_FILES = [
  '../app/agora/page.jsx', '../app/agora/people/page.jsx',
  '../app/agora/post/[id]/page.jsx', '../components/agora/FollowButton.jsx',
  '../components/agora/CommentSection.jsx', '../lib/agora/social.js',
  '../app/api/friends/presence/route.js', '../app/store/page.jsx',
  '../components/olympus/CartDrawer.jsx', '../app/auction-house/page.jsx',
  '../app/browsers-castle/page.jsx', '../app/checker-tracks/page.jsx',
  '../app/land-of-the-dead/page.jsx', '../lib/land-of-the-dead/spirits.js',
  '../app/phone-home/page.tsx', '../app/predator/page.jsx',
  '../app/raptor-rush/page.jsx', '../components/games/EndScreen.jsx',
  '../lib/games/end-screen.js', '../components/radio/RadioBar.jsx',
  '../components/ships/ShipConsole.jsx', '../lib/coney-island/park.js',
  '../lib/sports/volleyball-pvp.js', '../app/volleyball/page.jsx',
  '../app/api/land-of-the-dead/bank/route.js',
];

test('no coming-soon wording anywhere in Task A files (comments too)', () => {
  for (const f of TASK_A_FILES) {
    assert.doesNotMatch(src(f), /coming soon/i, f);
  }
});

test('exact honest wording', () => {
  assert.ok(src('../components/agora/FollowButton.jsx').includes('FOLLOW · OFFLINE'));
  assert.ok(src('../components/agora/FollowButton.jsx').includes('Follow — offline'));
  assert.ok(src('../app/api/friends/presence/route.js')
    .includes('Presence table is not switched on yet — try again shortly.'));
  assert.ok(src('../app/store/page.jsx')
    .includes('Card checkout opens after ID + Stripe setup Monday'));
  assert.ok(src('../components/olympus/CartDrawer.jsx')
    .includes('Card checkout opens after ID + Stripe setup Monday'));
  assert.ok(src('../app/auction-house/page.jsx').includes('Files not in vault yet'));
  const castle = src('../app/browsers-castle/page.jsx');
  assert.ok(castle.includes('No Mac/Windows build exists — castle runs in your browser here.'));
  assert.doesNotMatch(castle, /Mac —|Windows —/);
  assert.ok(src('../app/checker-tracks/page.jsx').includes('TRAILER — AWAITING LICENCE'));
  assert.equal(ENTRY.sign, 'Entry $2 — free until Merlin switches charging on');
  assert.ok(src('../components/radio/RadioBar.jsx').includes('Full Vault (${vaultCount})'));
  assert.ok(src('../app/raptor-rush/page.jsx')
    .includes('The scoreboard table is not switched on yet — try again shortly.'));
  assert.ok(src('../app/land-of-the-dead/page.jsx')
    .includes('ACQUIRED SOULS BANK TO YOUR SOUL BALANCE WHEN SIGNED IN'));
  assert.ok(src('../app/phone-home/page.tsx')
    .includes('Type steps, or tap Count and walk with phone in hand — browser counts motion, no Health app access.'));
  assert.ok(src('../app/predator/page.jsx')
    .includes('Hunt with honour — or pick HUNTED and be the prey.'));
});

test('follow state offline, never a promise', () => {
  assert.equal(
    followButtonState({ viewerId: 'a', targetId: 'b', following: false, backendReady: false }),
    'offline',
  );
});

test('EndScreen hides handler-less actions, keeps handled + href', () => {
  const end = buildEndScreen({
    outcome: 'victory',
    score: 10,
    actions: [
      { id: 'share', label: 'Share' },
      { id: 'again', label: 'Again', primary: true, onSelect: true },
      { id: 'next', label: 'Next', onSelect: () => {} },
      { id: 'home', label: 'Worlds', href: '/' },
    ],
  });
  assert.deepEqual(end.actions.map((a) => a.id), ['again', 'next', 'home']);
  assert.equal(end.actions.filter((a) => a.primary).length, 1);
  assert.equal(end.actions[0].primary, true);
});

test('soul banking route: auth, ledger delta, idem key, caps', () => {
  const route = src('../app/api/land-of-the-dead/bank/route.js');
  assert.ok(route.includes('getUserFromRequest'));
  assert.ok(route.includes("from('soul_ledger')"));
  assert.ok(route.includes("'lotd:bank'"));
  assert.ok(route.includes('meta->>copy'));
  assert.ok(route.includes('creditSoul'));
  assert.ok(route.includes('lotd-bank:${auth.user.id}:${copyKey}:${acquired}'));
  assert.ok(route.includes('acquired > 100000'));
  assert.ok(route.includes('delta > 1000'));
  assert.ok(route.includes('status: 422'));
  const page = src('../app/land-of-the-dead/page.jsx');
  assert.ok(page.includes('/api/land-of-the-dead/bank'));
  assert.ok(page.includes('supabase.auth.getSession()'));
  assert.ok(page.includes('Sign in to bank acquired souls to your soul balance.'));
});

test('phone motion steps: permission, peaks, adds to input', () => {
  const page = src('../app/phone-home/page.tsx');
  assert.ok(page.includes('Count my steps'));
  assert.ok(page.includes('requestPermission'));
  assert.ok(page.includes("addEventListener('devicemotion'"));
  assert.ok(page.includes("removeEventListener('devicemotion'"));
});

test('Predator HUNTED: alien incursion present from the start', () => {
  const page = src('../app/predator/page.jsx');
  assert.ok(page.includes("label: 'HUNTED'"));
  const g = createPredatorRun({
    ground: 'jungle',
    incursion: { species: 'alien', health: 100, maxHealth: 100, honour: 0, infestation: 0.6, aggro: 0.25 },
  });
  assert.ok(g.incursion, 'incursion alien present');
  assert.equal(g.incursion.species, 'alien');
  assert.equal(g.incursion.health, 100);
  assert.equal(predatorSnapshot(g).incursionHealth, 100);
  // Plain hunt still has no alien.
  assert.equal(createPredatorRun({ ground: 'jungle' }).incursion, null);
});

test('volleyball lobby realtime: channel, presence, ready, summary', () => {
  const lobby = createVolleyLobby('ABC234', 'You');
  assert.equal(lobby.realtime, true);
  assert.match(
    volleyLobbySummary(lobby),
    /Lobby presence syncs live; rally plays vs AI with friend slot reserved\./,
  );
  const page = src('../app/volleyball/page.jsx');
  assert.ok(page.includes('supabase.channel(`volley-${code}`'));
  assert.ok(page.includes("channel.on('presence', { event: 'sync' }"));
  assert.ok(page.includes("event: 'ready'"));
  assert.ok(page.includes('removeChannel'));
});
