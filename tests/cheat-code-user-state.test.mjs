// tests/cheat-code-user-state.test.mjs — Cheat Code "where you
// left off" persistence (Merlin, Dec 28 2026). Pure-law +
// wiring pins; the SQL itself is staged, never run by tests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  sanitizeCheatCodeUserState,
  CHEAT_CODE_USER_STATE_DEFAULTS,
} from '../lib/social-media-cheat-code/user-state.js';
import { platformPieceCount } from '../lib/social-media-cheat-code/platforms.js';

let n = 0;
const eq = (a, b, msg) => { assert.deepEqual(a, b, msg); n += 1; };
const ok = (v, msg) => { assert.ok(v, msg); n += 1; };

// Non-objects rejected; garbage fields fall back, never stored raw.
eq(sanitizeCheatCodeUserState(null), null);
eq(sanitizeCheatCodeUserState([]), null);
eq(sanitizeCheatCodeUserState('x'), null);
eq(sanitizeCheatCodeUserState({}), { ...CHEAT_CODE_USER_STATE_DEFAULTS, gatekeeperId: null });

// A real saved place round-trips exactly.
eq(
  sanitizeCheatCodeUserState({
    mode: 'international', countryIso: 'mx', platformId: 'tiktok',
    pieceIndex: 3, view: 'first', gatekeeperId: 'x-me-wizard',
  }),
  { mode: 'international', countryIso: 'MX', platformId: 'tiktok', pieceIndex: 3, view: 'first', gatekeeperId: 'x-me-wizard' },
);

// Piece clamps inside the real count (Canada Facebook, and a
// small International country); negatives floor at 0.
const fbPieces = platformPieceCount('facebook');
eq(sanitizeCheatCodeUserState({ platformId: 'facebook', pieceIndex: 99999 }).pieceIndex, fbPieces - 1);
eq(sanitizeCheatCodeUserState({ pieceIndex: -5 }).pieceIndex, 0);
eq(sanitizeCheatCodeUserState({ pieceIndex: 'soon' }).pieceIndex, 0);
const mx = sanitizeCheatCodeUserState({ mode: 'international', countryIso: 'MX', platformId: 'facebook', pieceIndex: 99999 });
ok(mx.pieceIndex >= 0 && mx.pieceIndex < 99999, 'intl index clamped');

// Unknown platform/country/view/gatekeeper never survive.
const junk = sanitizeCheatCodeUserState({
  mode: 'mars', countryIso: 'ZZ', platformId: 'myspace',
  view: 'sideways', gatekeeperId: 'Bad Id!!',
});
eq(junk, { ...CHEAT_CODE_USER_STATE_DEFAULTS, gatekeeperId: null });

// SQL: one row per user, RLS own-rows, exact field checks,
// and the do-not-run gate is written in the file.
const sql = readFileSync(new URL('../supabase/cheat-code-user-state.sql', import.meta.url), 'utf8');
for (const pin of [
  'create table if not exists public.cheat_code_user_state',
  'user_id uuid primary key references auth.users (id) on delete cascade',
  "mode in ('canada', 'international')",
  "platform_id in ('facebook', 'tiktok', 'instagram', 'youtube')",
  'piece_index >= 0',
  "view in ('third', 'first')",
  'enable row level security',
  'auth.uid() = user_id',
  'DO NOT RUN without Merlin',
]) ok(sql.includes(pin), `sql pin: ${pin}`);
eq((sql.match(/create policy/g) || []).length, 3, 'select/insert/update policies');

// Route: handlers + dynamic only, own-row by auth id, honest
// 503 until the SQL runs, sanitized writes.
const route = readFileSync(new URL('../app/api/cheat-code/state/route.js', import.meta.url), 'utf8');
for (const pin of [
  "export const dynamic = 'force-dynamic'",
  'export const GET', 'export const POST',
  'getUserFromRequest', 'sanitizeCheatCodeUserState',
  "onConflict: 'user_id'", 'state_table_missing',
]) ok(route.includes(pin), `route pin: ${pin}`);
eq((route.match(/^export /gm) || []).length, 3, 'route exports handlers+dynamic only');

// Room wiring: restore + save through the route, no write
// before the saved place is read, prompt dismissal unsaved.
const room = readFileSync(new URL('../components/social-media-cheat-code/CheatCodeRoom.jsx', import.meta.url), 'utf8');
for (const pin of [
  "fetch('/api/cheat-code/state'",
  'applyUserState(loadLocalUserState())',
  'if (!stateReady) return undefined',
  'deepLinkRef',
  'state_table_missing'.length ? 'stateSyncOk' : '',
]) ok(room.includes(pin), `room pin: ${pin}`);
ok(!room.includes('promptDismissed') || !/saveLocalUserState\([^)]*prompt/.test(room), 'prompt never saved');

console.log(`cheat-code-user-state: ${n} checks pass`);
