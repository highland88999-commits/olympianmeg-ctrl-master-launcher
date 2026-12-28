// tests/risk-mode.test.mjs — Risk Mode gates (Merlin Dec 27
// 2026): official rules, divided-map boards only, approved
// card/dice graphics, flag wrap minus omega, end video,
// Supabase PvP/agent/spectator wiring, floating orb fade.
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  createGame, tradeCards, placeTroops, attack, fortify, endTurn,
  aiTurn, isValidSet, tradeValue, startingArmies, reinforcementsFor,
  mulberry32, ownedBy, CARD_TYPES,
} from '../lib/risk-mode/engine.js';
import {
  continentTerritories, countryTerritories, clusterTerritories,
  BOARD_CONTINENTS, MAX_TERRITORIES, INTERNATIONAL_TERRITORIES,
  internationalTerritories, internationalAllocation, territoryForCountry,
  scopeLabel, fitDistance,
} from '../lib/risk-mode/board.js';
import { CANADA, CANADA_PROVINCES } from '../lib/master-world/world.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks += 1; };

// Official numbers.
assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(tradeValue),
  [4, 6, 8, 10, 12, 15, 20, 25]); checks += 1;
ok(startingArmies(2, 42) === 40 && startingArmies(6, 42) === 20,
  'official starting armies on the classic 42');
ok(isValidSet([{ type: 'land' }, { type: 'land' }, { type: 'land' }]), 'three of a kind');
ok(isValidSet([{ type: 'land' }, { type: 'airstrike' }, { type: 'nuke' }]), 'one of each');
ok(isValidSet([{ type: 'wild' }, { type: 'nuke' }, { type: 'land' }]), 'wild combo set');
ok(!isValidSet([{ type: 'land' }, { type: 'land' }, { type: 'nuke' }]), 'pair is not a set');
ok(CARD_TYPES.land.art.endsWith('card-land-troops.webp'), 'land troops card art');
ok(CARD_TYPES.airstrike.label === 'AIRSTRIKE', 'airstrike is missiles, not infantry');

// Divided boards from the real Master World register.
const layers = ['americas', 'europe', 'africa', 'asia', 'oceania']
  .flatMap((l) => JSON.parse(readFileSync(
    new URL(`../public/master-world/${l}.json`, import.meta.url))).countries);
ok(!BOARD_CONTINENTS.includes('Antarctica'), 'Antarctica is not a board');
for (const continent of BOARD_CONTINENTS) {
  const board = continentTerritories(layers, continent);
  if (continent === 'North America') continue; // Canada/USA join in the client
  ok(board.length >= 10, `${continent} divided into countries (${board.length})`);
  ok(board.every((t) => t.outlines.length && t.group), `${continent} tiles carry outlines+groups`);
}
const france = layers.find((c) => c.slug === 'france');
const fr = countryTerritories(france);
ok(fr.divisionCount > MAX_TERRITORIES && fr.territories.length <= MAX_TERRITORIES,
  'France divisions merged to a playable board, none dropped');
ok(fr.territories.every((t) => /France$/.test(t.group)), 'quadrant bonus groups');
const clustered = clusterTerritories(
  Array.from({ length: 80 }, (_, i) => ({
    id: `t${i}`, name: `T${i}`, lat: i % 9, lon: i % 13, outlines: [[[0, 0]]],
  })), 54);
ok(clustered.length === 54, 'clustering is deterministic and bounded');

// INTERNATIONAL mode: the whole mapped world divvied smartly
// by continent, country selection, official continent bonuses.
const intl = internationalTerritories(layers);
ok(intl.territories.length === INTERNATIONAL_TERRITORIES,
  `international board is ${INTERNATIONAL_TERRITORIES} territories`);
ok(Object.values(intl.allocation).reduce((n, x) => n + x, 0)
  === INTERNATIONAL_TERRITORIES, 'divvy allocation sums to the board');
ok(BOARD_CONTINENTS.every((c) => intl.allocation[c] >= 4),
  'every continent gets a real share of the board');
const members = intl.territories.flatMap((t) => t.members);
ok(members.length === intl.countryCount
  && new Set(members).size === members.length,
  `every mapped country in exactly one territory (${members.length})`);
ok(intl.territories.every((t) => BOARD_CONTINENTS.includes(t.group)
  && t.outlines.length), 'international groups are the continents');
ok(scopeLabel({ kind: 'international' }).includes('International'),
  'international scope label');
const franceTerritory = territoryForCountry(intl.territories, 'France');
ok(franceTerritory
  && intl.territories.find((t) => t.id === franceTerritory)
    .members.includes('France'),
  'country selection finds the home territory');
ok(territoryForCountry(intl.territories, 'Atlantis') === '',
  'unknown country selects nothing, never invented');
const intlGame = createGame({
  scopeLabel: scopeLabel({ kind: 'international' }),
  territories: intl.territories,
  players: [
    { id: 'seat-0', name: 'Player 1', kind: 'human', flagCountry: 'France', flag: null },
    { id: 'seat-1', name: 'AI 2', kind: 'ai', flagCountry: 'Japan', flag: null },
    { id: 'seat-2', name: 'AI 3', kind: 'ai', flagCountry: 'Brazil', flag: null },
    { id: 'seat-3', name: 'Agent 4', kind: 'agent', flagCountry: 'Egypt', flag: null },
  ],
  seed: 11, homePicks: { 'seat-0': franceTerritory },
});
ok(intlGame.owners[franceTerritory] === 'seat-0',
  'picked home country dealt to the picker');
const bonusByGroup = Object.fromEntries(
  intlGame.groups.map((g) => [g.name, g.bonus]));
ok(bonusByGroup.Asia === 7 && bonusByGroup.Europe === 5
  && bonusByGroup.Africa === 3 && bonusByGroup.Oceania === 2,
  'official continent bonuses pay in international mode');
for (const t of intl.territories) {
  ok(intlGame.adjacency[t.id].length >= 2, `${t.name} has routes`);
}
const seenWorld = new Set([intl.territories[0].id]);
const stackWorld = [intl.territories[0].id];
while (stackWorld.length) {
  const id = stackWorld.pop();
  for (const n of intlGame.adjacency[id]) {
    if (!seenWorld.has(n)) { seenWorld.add(n); stackWorld.push(n); }
  }
}
ok(seenWorld.size === intl.territories.length,
  'international board is one connected world');

// A full game on the Europe divided board, AI vs agent.
const europe = continentTerritories(layers, 'Europe');
const players = [
  { id: 'seat-0', name: 'Player 1', kind: 'human', flagCountry: 'Canada', flag: '/flags/canada.png' },
  { id: 'seat-1', name: 'AI 2', kind: 'ai', flagCountry: 'Japan', flag: '/flags/asia/jp.png' },
  { id: 'seat-2', name: 'Agent 3', kind: 'agent', flagCountry: 'Brazil', flag: '/flags/americas/br.png' },
  { id: 'seat-3', name: 'AI 4', kind: 'ai', flagCountry: 'Egypt', flag: '/flags/africa/eg.png' },
];
let game = createGame({
  scopeLabel: 'Europe divided into its countries',
  territories: europe, players, seed: 42,
  homePicks: { 'seat-0': 'FR' },
});
ok(game.owners.FR === 'seat-0', 'home piece dealt to the picker');
ok(Object.keys(game.owners).length === europe.length, 'every tile dealt');
ok(Object.values(game.troops).every((n) => n >= 1), 'every tile held by soldiers');
for (const t of europe) {
  ok(game.adjacency[t.id].length >= 2, `${t.name} has routes`);
  for (const n of game.adjacency[t.id]) {
    ok(game.adjacency[n].includes(t.id), `route ${t.id}<->${n} is two-way`);
  }
}
ok(reinforcementsFor(game, 'seat-0') >= 3, 'official minimum reinforcements');

// Human turn: trade error, place, attack, fortify, end.
const rng = mulberry32(7);
ok(tradeCards(game, 'seat-0', ['nope']).error, 'bad trade refused');
while (game.reinforcements > 0) {
  const mine = ownedBy(game, 'seat-0')[0];
  const r = placeTroops(game, 'seat-0', mine, 1);
  assert.ok(!r.error, r.error); game = r.state; checks += 1;
}
ok(game.phase === 'attack', 'placing the last army opens the attack phase');
const source = ownedBy(game, 'seat-0')
  .find((id) => game.troops[id] >= 2
    && game.adjacency[id].some((n) => game.owners[n] !== 'seat-0'));
if (source) {
  const target = game.adjacency[source].find((n) => game.owners[n] !== 'seat-0');
  const before = game.troops[source] + game.troops[target];
  const r = attack(game, 'seat-0', source, target, 3, rng);
  assert.ok(!r.error, r.error); game = r.state; checks += 1;
  ok(game.lastRoll.attacker.length <= 3 && game.lastRoll.defender.length <= 2,
    'official dice counts');
  ok(game.lastRoll.attacker.every((d) => d >= 1 && d <= 6), 'dice numbers 1-6');
  ok(game.troops[source] + game.troops[target] <= before, 'battle only loses armies');
}
const endR = endTurn(game, 'seat-0');
assert.ok(!endR.error, endR.error); game = endR.state; checks += 1;
ok(game.turn === 'seat-1' && game.phase === 'reinforce', 'turn passes with reinforcements');

// AI + agent seats play whole legal turns; game stays sound.
let guard = 0;
while (game.phase !== 'ended' && guard++ < 300) {
  const current = game.players.find((p) => p.id === game.turn);
  if (current.kind === 'human') {
    // Scripted human: place all, no attacks, end.
    while (game.reinforcements > 0) {
      game = placeTroops(game, current.id,
        ownedBy(game, current.id)[0], game.reinforcements).state;
    }
    game = endTurn(game, current.id).state;
  } else {
    game = aiTurn(game, current.id, rng);
  }
  ok(Object.values(game.troops).every((n) => n >= 1), 'no empty tile mid-game');
  ok(game.players.filter((p) => p.alive)
    .every((p) => ownedBy(game, p.id).length > 0), 'alive sides hold tiles');
}
ok(guard < 300, `game resolves (${guard} turns, winner ${game.winner})`);

// Fortify: one move only.
let g2 = createGame({
  scopeLabel: 'test', territories: europe.slice(0, 12),
  players: players.slice(0, 2), seed: 3,
});
g2 = { ...g2, phase: 'attack', reinforcements: 0 };
const own = ownedBy(g2, 'seat-0');
const pair = own.find((id) => g2.troops[id] >= 2
  && g2.adjacency[id].some((n) => g2.owners[n] === 'seat-0'));
if (pair) {
  const dest = g2.adjacency[pair].find((n) => g2.owners[n] === 'seat-0');
  const r = fortify(g2, 'seat-0', pair, dest, 1);
  assert.ok(!r.error, r.error); checks += 1;
  ok(fortify(r.state, 'seat-0', pair, dest, 1).error, 'second fortify refused');
}

// Approved graphics + end video + flag wrap minus omega exist.
for (const f of ['card-land-troops.webp', 'card-airstrike.webp',
  'card-nuke.webp', 'card-wild-combo.webp', 'dice-wrap.webp',
  'flag-wrap-minus-omega.webp', 'sheet.webp']) {
  const path = new URL(`../public/risk-mode/${f}`, import.meta.url);
  ok(existsSync(path) && statSync(path).size > 10000, `${f} staged`);
}
const video = new URL('../public/videos/risk-mode/dont-do-this.mp4', import.meta.url);
ok(existsSync(video) && statSync(video).size > 1000000, "Don't do this end video staged");

// SQL written, PvP/agent/spectator tables + realtime, not run here.
const sql = readFileSync(new URL('../supabase/risk-mode.sql', import.meta.url), 'utf8');
for (const needle of ['risk_lobbies', 'risk_players', 'risk_games', 'risk_moves',
  'supabase_realtime', 'is_spectator', "kind in ('human', 'ai', 'agent')",
  'DO NOT RUN']) {
  ok(sql.includes(needle), `SQL carries ${needle}`);
}

// Client wiring pins.
const mode = readFileSync(
  new URL('../components/risk-mode/RiskMode.jsx', import.meta.url), 'utf8');
for (const needle of ['spectatorLink', 'joinLink', 'COPY CODE', 'SHARE SPECTATOR',
  'Lobby timer', 'REMATCH', 'dont-do-this.mp4', 'REROLL FLAGS',
  'Your home piece', 'agent', 'DIVIDED', 'INTERNATIONAL',
  'Pick your home country', 'Home country', 'Country for',
  'internationalTerritories', "mode') === 'international'"]) {
  ok(mode.includes(needle), `RiskMode carries ${needle}`);
}
const board3d = readFileSync(
  new URL('../components/risk-mode/RiskBoard3D.jsx', import.meta.url), 'utf8');
for (const needle of ['flag-wrap-minus-omega', 'Soldier', 'Ω',
  'BattleFx', 'mushroom', 'CameraRig']) {
  ok(board3d.toLowerCase().includes(needle.toLowerCase()),
    `RiskBoard3D carries ${needle}`);
}
const master = readFileSync(
  new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(master.includes('RISK MODE') && master.includes('tooDeep')
  && master.includes("opacity: tooDeep ? 0 : 1"),
'floating plain orb fades too deep');
ok(master.includes('/risk-mode?country=') && master.includes('/risk-mode?continent='),
  'orb carries the map clicked');

// Dec 28 2026 phone footage fixes: STATS overlap, stale SQL
// text, white flag tiles, tiny labels, panels over the board,
// transparent blue star wrap, board legibility first.
const supa = readFileSync(
  new URL('../lib/risk-mode/supabase.js', import.meta.url), 'utf8');
for (const src of [mode, supa]) {
  ok(!/green.?light/i.test(src), 'no stale green-light text');
  ok(!/coming soon/i.test(src), "no 'coming soon'");
  ok(!/waiting on the Risk Mode SQL|needs the Risk Mode SQL/i.test(src),
    'no stale SQL-waiting text');
}
ok(mode.includes('Cloud PvP is live'), 'cloud PvP stated live');
ok(mode.includes('var(--olympus-stats-bottom'),
  'game screen reserves the STATS orb space, no overlap');
ok(!mode.includes("position: 'absolute'"),
  'no panel floats over the board');
for (const needle of ["dockOrb('players', 'PLAYERS')", "dockOrb('info', 'INFO')",
  "dockOrb('play', 'PLAY')", "dockOrb('log', 'LOG')", 'FIT MAP',
  'Minimize', 'Expand']) {
  ok(mode.includes(needle), `minimizable docked panel: ${needle}`);
}
for (const needle of ['blueStarWrap', 'transparent blue star',
  'meshBasicMaterial', 'toneMapped={false}', 'enablePan',
  'fitDistance', 'badgeBase', 'strokeText']) {
  ok(board3d.includes(needle), `RiskBoard3D legibility: ${needle}`);
}
ok(!board3d.includes('intensity={220}'), 'point light no longer blows flags white');
// Canada board: the 13 provinces/territories, each one tile.
const canada = {
  iso2: 'CA', slug: 'canada', name: 'Canada', flag: CANADA.flag,
  accent: '#e11d48',
  admin1: CANADA_PROVINCES.map((prov) => ({
    name: prov.name, slug: prov.slug,
    lat: (prov.bounds.latMin + prov.bounds.latMax) / 2,
    lon: (prov.bounds.lonMin + prov.bounds.lonMax) / 2,
    outlines: [prov.outline], flag: prov.flag,
  })),
};
const ca = countryTerritories(canada);
ok(ca.territories.length === 13 && ca.merged === 0,
  `Canada divided into its 13 tiles (${ca.territories.length})`);
ok(ca.territories.every((t) => t.flag
  && existsSync(new URL(`../public${t.flag}`, import.meta.url))),
  'every Canada tile flag file exists');
// Camera fit: portrait frames closer than a full-width fit
// (labels stay readable, pan covers the rest); landscape
// fits the board; always bounded.
const portrait = fitDistance(68, 40, 0.46);
const landscape = fitDistance(68, 40, 2.16);
ok(portrait > landscape, 'portrait pulls back further than landscape');
ok(portrait <= 86, `portrait stays readable-close (${portrait.toFixed(1)})`);
ok(landscape >= 55 && landscape <= 75,
  `landscape frames Canada (${landscape.toFixed(1)})`);
ok(fitDistance(68, 40, 0.3) <= 150 && fitDistance(4, 4, 2) >= 34,
  'fit distance bounded');

console.log(`risk-mode: ${checks} checks passed`);
