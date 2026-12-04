// tests/enyo-pvp.test.mjs — ENYO PvP ROUND (Dec 4, 2026): matchmaking +
// win modes + knife melee. Pure logic only — the headless probe proves
// the wiring (lobby screen, 2:00 timer, bot-filled start, timed/point
// ends, knife kill). Run: node tests/enyo-pvp.test.mjs (from the repo root).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  WEAPONS,
  WEAPON_KEYS,
  fireInterval,
  createBot,
  botThink,
  meleeHit,
  resolveBotMelee,
  KNIFE_DAMAGE,
  KNIFE_RANGE,
  BOT_MELEE_APPROACH,
  BOT_MELEE_INTERVAL,
  mulberry32,
} from '../lib/enyo-bots.js';
import {
  MATCHMAKING_MAX_SECONDS,
  BOT_JOIN_INTERVAL_SECONDS,
  MATCH_FOUND_BEAT_SECONDS,
  LOBBY_BOT_COUNT,
  TIMED_MATCH_SECONDS,
  POINT_TARGET,
  WIN_MODES,
  WIN_MODE_KEYS,
  winModeByKey,
  createLobby,
  lobbyTick,
  lobbySlots,
  lobbyShouldStart,
  matchEndFor,
} from '../lib/enyo/matchmaking.js';
import {
  KNIFE_SWING_ID,
  KNIFE_HIT_ID,
  shotProfileId,
  reloadProfileId,
} from '../lib/enyo/sounds.js';

// --- defaults (Merlin's word owed — see the round's end-list) -----------------
test('defaults: 2:00 matchmaking max, 5:00 timed, first to 25', () => {
  assert.equal(MATCHMAKING_MAX_SECONDS, 120, 'matchmaking never waits longer than 2:00');
  assert.equal(TIMED_MATCH_SECONDS, 300, 'timed default 5:00');
  assert.equal(POINT_TARGET, 25, 'point default first to 25');
  assert.equal(BOT_JOIN_INTERVAL_SECONDS, 15, 'one bot joins every 15 s');
  assert.equal(LOBBY_BOT_COUNT, 5, 'you + 5 bots');
  assert.ok(MATCH_FOUND_BEAT_SECONDS > 0 && MATCH_FOUND_BEAT_SECONDS <= 2, 'short MATCH FOUND beat');
});

test('win modes: timed + points, timed is the default', () => {
  assert.deepEqual([...WIN_MODE_KEYS].sort(), ['points', 'timed']);
  assert.equal(winModeByKey('timed').key, 'timed');
  assert.equal(winModeByKey('points').key, 'points');
  assert.equal(winModeByKey('bogus').key, 'timed', 'unknown mode falls back to timed');
  assert.equal(WIN_MODES.timed.short, '5:00');
  assert.equal(WIN_MODES.points.short, 'First to 25');
});

// --- matchmaking: the 2:00 timer ----------------------------------------------
test('matchmaking: the timer caps at 2:00, then the lobby expires and starts', () => {
  const lobby = createLobby({ mode: 'ffa', winMode: 'timed' });
  assert.equal(lobby.secsLeft, MATCHMAKING_MAX_SECONDS);
  assert.equal(lobby.status, 'searching');
  assert.deepEqual(lobby.botsJoined, []);
  assert.equal(lobbyShouldStart(lobby), false, 'a fresh lobby does not start');
  let cur = lobby;
  for (let i = 0; i < MATCHMAKING_MAX_SECONDS; i++) cur = lobbyTick(cur, 1);
  // 120 s at 15 s per bot = 8 joins, capped at 5 — the lobby fills first.
  assert.equal(cur.status, 'found', 'full before the timer runs out');
  assert.equal(cur.botsJoined.length, 5);
  assert.equal(lobbyShouldStart(cur), true);
  // Terminal: further ticks change nothing.
  assert.equal(lobbyTick(cur, 60), cur);
});

test('matchmaking: the expiry path starts a lobby at 0:00 even if it never filled', () => {
  // With the 15 s join schedule a bot-only lobby always fills by 75 s,
  // so 'expired' is the defensive path — reachable if joins are ever held
  // back (for example by real-player matching). A lobby at 0:00 with
  // slots still open starts with the bots it has.
  const almostOut = { ...createLobby({}), secsLeft: 1, elapsed: 0, botsJoined: [] };
  const expired = lobbyTick(almostOut, 1);
  assert.equal(expired.secsLeft, 0, 'the timer never goes below 0:00');
  assert.equal(expired.status, 'expired');
  assert.equal(lobbyShouldStart(expired), true, 'an expired lobby starts with the bots it has');
  // Terminal: further ticks change nothing.
  assert.equal(lobbyTick(expired, 60), expired);
});

test('matchmaking: bots join one per 15 s, so the roster visibly fills', () => {
  let cur = createLobby({ mode: 'ffa', winMode: 'timed' });
  cur = lobbyTick(cur, 14);
  assert.equal(cur.botsJoined.length, 0, 'nobody joins in the first 14 s');
  cur = lobbyTick(cur, 1);
  assert.deepEqual(cur.botsJoined, [0], 'first bot at 15 s');
  cur = lobbyTick(cur, 30);
  assert.deepEqual(cur.botsJoined, [0, 1, 2], 'three bots at 45 s');
  cur = lobbyTick(cur, 30);
  assert.deepEqual(cur.botsJoined, [0, 1, 2, 3, 4], 'full at 75 s');
  assert.equal(cur.status, 'found');
});

// --- matchmaking: the lobby fills empty slots with bots -----------------------
test('lobby fills empty slots with bots (FFA: you + 5)', () => {
  const fresh = createLobby({ mode: 'ffa' });
  const empty = lobbySlots(fresh);
  assert.equal(empty.all.length, 6, 'six slots');
  assert.equal(empty.all[0].kind, 'player', 'slot 0 is you');
  assert.ok(empty.all.slice(1).every((s) => s.kind === 'searching'), 'the rest are searching');
  let cur = fresh;
  for (let i = 0; i < 75; i++) cur = lobbyTick(cur, 1);
  const full = lobbySlots(cur);
  assert.ok(full.all.slice(1).every((s) => s.kind === 'bot'), 'every empty slot is a bot');
  assert.deepEqual(full.all.slice(1).map((s) => s.id), [0, 1, 2, 3, 4]);
});

test('lobby fills empty slots with bots (TDM: blue you + 2, red 3)', () => {
  const fresh = createLobby({ mode: 'tdm' });
  const slots = lobbySlots(fresh);
  assert.equal(slots.blue.length, 3, 'blue: you + 2 allies');
  assert.equal(slots.red.length, 3, 'red: 3 enemies');
  assert.equal(slots.blue[0].kind, 'player');
  assert.ok([...slots.blue.slice(1), ...slots.red].every((s) => s.kind === 'searching'));
  let cur = fresh;
  for (let i = 0; i < 75; i++) cur = lobbyTick(cur, 1);
  const full = lobbySlots(cur);
  assert.ok([...full.blue.slice(1), ...full.red].every((s) => s.kind === 'bot'));
});

// --- win modes ------------------------------------------------------------------
test('timed mode ends at 0:00 with the leader winning (target ignored)', () => {
  const base = { winMode: 'timed', battleMode: 'ffa', timeLeft: 0 };
  assert.deepEqual(
    matchEndFor({ ...base, playerKills: 10, leaderKills: 8 }),
    { won: true, reason: 'Time up — you led' }
  );
  assert.deepEqual(
    matchEndFor({ ...base, playerKills: 8, leaderKills: 10 }),
    { won: false, reason: 'Time up — a rival led' }
  );
  assert.equal(
    matchEndFor({ ...base, playerKills: 10, leaderKills: 10 }).won, true,
    'a tie on time goes to the player (house rule)'
  );
  assert.equal(
    matchEndFor({ ...base, timeLeft: 60, playerKills: 25, leaderKills: 0 }), null,
    'the target never ends a timed match — only the clock does'
  );
  assert.deepEqual(
    matchEndFor({ winMode: 'timed', battleMode: 'tdm', timeLeft: 0, blueScore: 12, redScore: 9 }),
    { won: true, reason: 'Time up — your team led' }
  );
  assert.deepEqual(
    matchEndFor({ winMode: 'timed', battleMode: 'tdm', timeLeft: 0, blueScore: 9, redScore: 12 }),
    { won: false, reason: 'Time up — the enemy led' }
  );
});

test('point mode ends at the target score (clock ignored)', () => {
  const ffa = { winMode: 'points', battleMode: 'ffa', timeLeft: 9999 };
  assert.deepEqual(
    matchEndFor({ ...ffa, playerKills: 25, leaderKills: 10 }),
    { won: true, reason: 'Victory — first to 25 kills' }
  );
  assert.deepEqual(
    matchEndFor({ ...ffa, playerKills: 10, leaderKills: 25 }),
    { won: false, reason: 'A rival reached 25 kills' }
  );
  assert.equal(matchEndFor({ ...ffa, playerKills: 24, leaderKills: 24 }), null);
  assert.equal(matchEndFor({ ...ffa, playerKills: 25, leaderKills: 25 }).won, true, 'you win a race to the target');
  const tdm = { winMode: 'points', battleMode: 'tdm', timeLeft: 9999 };
  assert.equal(matchEndFor({ ...tdm, blueScore: 25, redScore: 10 }).won, true);
  assert.equal(matchEndFor({ ...tdm, blueScore: 10, redScore: 25 }).won, false);
  assert.equal(matchEndFor({ ...tdm, blueScore: 24, redScore: 24 }), null);
});

// --- knife ----------------------------------------------------------------------
test('knife: melee, 65 damage, 2 m range, no ammo, no sight, fast swing', () => {
  const k = WEAPONS.knife;
  assert.equal(WEAPON_KEYS.includes('knife'), true);
  assert.equal(k.melee, true);
  assert.equal(k.damage, KNIFE_DAMAGE);
  assert.equal(k.damage, 65);
  assert.equal(k.range, KNIFE_RANGE);
  assert.equal(k.range, 2);
  assert.equal(k.magSize, 0, 'no magazine');
  assert.equal(k.reserveAmmo, 0, 'no reserve');
  assert.equal(k.reloadTime, 0, 'nothing to reload');
  assert.equal(k.adsFov, 75, 'no zoom — hip FOV');
  assert.equal(k.recoilKick, 0, 'no kick');
  assert.equal(k.spreadDeg, 0, 'no cone of fire');
  assert.ok(fireInterval(k) <= 0.5 + 1e-9, 'a swing every 0.5 s or faster');
});

test('knife swing hits only inside ~2 m and inside the forward cone', () => {
  assert.equal(meleeHit(1.5, 0.9), true, 'close and facing: hit');
  assert.equal(meleeHit(2, 0.9), true, 'exactly 2 m: hit');
  assert.equal(meleeHit(2.01, 0.9), false, 'past 2 m: whiff');
  assert.equal(meleeHit(1.5, 0.5), false, 'on the cone edge (dot 0.5): whiff');
  assert.equal(meleeHit(1.5, 0.51), true, 'just inside the cone: hit');
  assert.equal(meleeHit(1.5, -0.9), false, 'behind you: whiff');
});

test('knife sounds: swing + hit ids, swing is the knife shot/reload', () => {
  assert.equal(KNIFE_SWING_ID, 'enyo-knife-swing');
  assert.equal(KNIFE_HIT_ID, 'enyo-knife-hit');
  assert.equal(shotProfileId('knife'), KNIFE_SWING_ID);
  assert.equal(reloadProfileId('knife'), KNIFE_SWING_ID);
});

test('bot melee resolves like a bot shot (pure, same rng contract)', () => {
  const rng = mulberry32(7);
  const res = resolveBotMelee(1.5, rng, 'regular');
  assert.equal(typeof res.hit, 'boolean');
  assert.ok(res.dmg === 0 || (res.dmg >= 55 && res.dmg <= 85), 'a connect is ~65 damage');
  assert.equal(res.hit ? res.dmg > 0 : res.dmg === 0, true);
  // A veteran connects more often than a recruit over many swings.
  let vet = 0;
  let rec = 0;
  const N = 2000;
  const rv = mulberry32(11);
  const rr = mulberry32(11);
  for (let i = 0; i < N; i++) {
    if (resolveBotMelee(1.5, rv, 'veteran').hit) vet += 1;
    if (resolveBotMelee(1.5, rr, 'recruit').hit) rec += 1;
  }
  assert.ok(vet > rec, `veterans land more swings (${vet} vs ${rec})`);
});

// --- bot melee behaviour ----------------------------------------------------------
test('bot at knife range swings instead of shooting', () => {
  const rng = mulberry32(42);
  const bot = createBot(0, 'red', { x: 0, z: 0 });
  bot.fireT = 0;
  bot.reactT = 0;
  const close = [{ id: 'player', team: 'blue', pos: { x: 0, z: 1.5 }, dead: false }];
  const ins = botThink(bot, close, 0.016, rng);
  assert.equal(bot.state, 'melee');
  assert.ok(ins.some((x) => x.type === 'melee' && x.targetId === 'player'), 'melee intent on the player');
  assert.equal(ins.some((x) => x.type === 'fire'), false, 'no gunfire at knife range');
  assert.equal(ins.some((x) => x.type === 'move'), false, 'plants its feet to swing');
});

test('bot at 2–3 m closes in for the knife instead of backing off', () => {
  const rng = mulberry32(42);
  const bot = createBot(0, 'red', { x: 0, z: 0 });
  bot.fireT = 0;
  bot.reactT = 0;
  const near = [{ id: 'player', team: 'blue', pos: { x: 0, z: 2.5 }, dead: false }];
  const ins = botThink(bot, near, 0.016, rng);
  assert.equal(bot.state, 'seek', 'walks at the player');
  const mv = ins.find((x) => x.type === 'move');
  assert.ok(mv && mv.dz > 0, 'moves toward the player, not away');
  assert.equal(ins.some((x) => x.type === 'fire'), false, 'no gunfire while closing in');
  assert.equal(ins.some((x) => x.type === 'melee'), false, 'too far to swing yet');
});

test('bot melee has a swing cooldown (about one swing per 0.9 s)', () => {
  const rng = mulberry32(42);
  const bot = createBot(0, 'red', { x: 0, z: 0 });
  bot.fireT = 0;
  bot.reactT = 0;
  const close = [{ id: 'player', team: 'blue', pos: { x: 0, z: 1.5 }, dead: false }];
  const first = botThink(bot, close, 0.016, rng);
  assert.ok(first.some((x) => x.type === 'melee'), 'first swing lands');
  let secondAt = -1;
  for (let i = 0; i < 40; i++) {
    const ins = botThink(bot, close, 0.05, rng);
    if (ins.some((x) => x.type === 'melee')) { secondAt = i; break; }
  }
  // 0.9 s at 0.05 s/tick = 18 ticks (float drift allows one extra).
  assert.ok(secondAt === 17 || secondAt === 18, `second swing after ~0.9 s (tick ${secondAt})`);
  assert.equal(BOT_MELEE_INTERVAL, 0.9);
});

// --- page wiring (source-level pins) ------------------------------------------------
test('page: FIND MATCH opens the lobby, the lobby shows the timer + roster', () => {
  const page = readFileSync(new URL('../app/enyo/page.jsx', import.meta.url), 'utf8');
  assert.ok(/FIND MATCH/.test(page), 'menu button is FIND MATCH, not DEPLOY');
  assert.ok(/onClick=\{findMatch\}/.test(page), 'FIND MATCH calls findMatch');
  assert.ok(/phase === 'lobby'/.test(page), 'a lobby phase exists');
  assert.ok(/fmtTime\(lobby\.secsLeft\)/.test(page), 'the lobby shows the countdown');
  assert.ok(/aria-label="Start now"/.test(page), 'START NOW orb');
  assert.ok(/aria-label="Cancel matchmaking"/.test(page), 'CANCEL orb');
  assert.ok(/lobbySlots\(lobby\)/.test(page), 'the roster renders from lobbySlots');
  assert.ok(/MATCH FOUND/.test(page), 'MATCH FOUND beat');
  assert.ok(!/onClick=\{deploy\}/.test(page) || /PLAY AGAIN/.test(page), 'deploy is only the rematch path');
});

test('page: win-mode orbs on the menu, HUD shows the mode', () => {
  const page = readFileSync(new URL('../app/enyo/page.jsx', import.meta.url), 'utf8');
  assert.ok(/Win condition/.test(page), 'win-condition section');
  assert.ok(/WIN_MODE_KEYS\.map/.test(page), 'one orb per win mode');
  assert.ok(/hud\.winMode === 'timed'/.test(page), 'HUD branches on the win mode');
  assert.ok(/First to \{hud\.pointTarget\}/.test(page), 'HUD shows the target in point mode');
  assert.ok(/MELEE — NO AMMO/.test(page), 'HUD names the knife as melee');
  assert.ok(/w\.melee\) return tryMelee\(\)/.test(page), 'FIRE with the knife swings');
  assert.ok(/it\.type === 'melee'/.test(page), 'the loop handles bot melee intents');
  assert.ok(/winMode === 'timed'/.test(page), 'the clock only runs in timed mode');
});

test('page: the knife has no ADS anywhere it could engage', () => {
  const page = readFileSync(new URL('../app/enyo/page.jsx', import.meta.url), 'utf8');
  assert.ok(/weaponByKey\(player\.weaponKey\)\.melee\) setAimInput\(aim, true\)/.test(page), 'right mouse cannot aim with the knife');
  assert.ok(/if \(v && weaponByKey\(player\.weaponKey\)\.melee\) return;/.test(page), 'the AIM orb cannot aim with the knife');
  assert.ok(/if \(w\.melee\) setAimInput\(aim, false\);/.test(page), 'drawing the knife drops ADS');
  assert.ok(/hud\.weaponKey === 'knife'\) return;/.test(page), 'the AIM orb tap is a no-op with the knife');
});

// --- real-player matching: the SQL is run-ready, the round ships without it -----
// The bot-filled lobby works with no SQL. The table is the foundation for
// real players joining a lobby, and its green light is given (Dec 4 ~02:54)
// — it runs when the join client is built, not before (nothing here reads
// it yet).
test('real-player matching SQL is run-ready and enforces the 2:00 max', () => {
  const sqlPath = new URL('../supabase/enyo-lobbies.sql', import.meta.url);
  assert.ok(existsSync(sqlPath), 'supabase/enyo-lobbies.sql exists');
  const sql = readFileSync(sqlPath, 'utf8');
  assert.ok(/RUN-READY/.test(sql), 'marked run-ready');
  assert.ok(/GREEN LIGHT GIVEN/.test(sql), 'green light recorded');
  assert.ok(/SHIPS WITHOUT this table/.test(sql), 'this round ships without it');
  assert.ok(/enyo_lobbies/.test(sql), 'lobby table');
  assert.ok(/interval '2 minutes'/.test(sql), 'the 2:00 maximum is a column default');
  assert.ok(/jsonb_array_length\(slots\) < max_players/.test(sql), 'the join guard cannot overfill');
});
