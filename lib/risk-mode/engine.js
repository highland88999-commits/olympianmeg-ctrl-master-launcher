// lib/risk-mode/engine.js — Olympus Risk Mode rules engine
// (Merlin, Dec 27 2026). Official Risk rules on the Master
// World divided map: the board is ONE divided view — a
// continent divided into its countries, or one country divided
// into its provinces/states/regions. Never province/state deep.
// Pure + serializable state, so the same engine runs local AI
// games and Supabase PvP/agent turns (state jsonb, versioned).
//
// Official rules carried: starting armies by player count
// (2:40 3:35 4:30 5:25 6:20 on the classic 42, scaled to the
// divided board's territory count), reinforcements
// max(3, territories/3) + whole-group bonuses, card sets
// (three of a kind / one of each / wild) worth
// 4-6-8-10-12-15 then +5, +2 on an owned card territory,
// attack with up to 3 dice vs up to 2, ties to the defender,
// conquer move-in at least the dice rolled, one fortify move,
// a card for conquering, elimination takes the cards, last
// side standing wins. Card faces are the approved sheet:
// Army = LAND TROOPS (3D soldiers), AIRSTRIKE = missiles (not
// infantry), NUKE = mushroom cloud, WILD COMBO = any.

export const CARD_TYPES = Object.freeze({
  land: { id: 'land', label: 'LAND TROOPS', sub: 'Deploy ground forces', art: '/risk-mode/card-land-troops.webp' },
  airstrike: { id: 'airstrike', label: 'AIRSTRIKE', sub: 'Precision missile strike', art: '/risk-mode/card-airstrike.webp' },
  nuke: { id: 'nuke', label: 'NUKE', sub: 'Massive destruction', art: '/risk-mode/card-nuke.webp' },
  wild: { id: 'wild', label: 'WILD COMBO', sub: 'Choose any Risk action', art: '/risk-mode/card-wild-combo.webp' },
});
export const TRADE_VALUES = Object.freeze([4, 6, 8, 10, 12, 15]);
export const OFFICIAL_START = Object.freeze({ 2: 40, 3: 35, 4: 30, 5: 25, 6: 20 });
// Official continent bonuses, used when a board group IS that
// continent; divided-board sub-groups use the derived bonus
// below (flagged for Merlin to ratify in the round STATE).
export const OFFICIAL_GROUP_BONUS = Object.freeze({
  'North America': 5, 'South America': 2, Europe: 5,
  Africa: 3, Asia: 7, Oceania: 2,
});
export const SEAT_COLORS = Object.freeze(
  ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#a855f7', '#06b6d4']);

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const tradeValue = (tradeCount) => (tradeCount < TRADE_VALUES.length
  ? TRADE_VALUES[tradeCount]
  : 15 + 5 * (tradeCount - TRADE_VALUES.length + 1));
export function startingArmies(playerCount, territoryCount) {
  const official = OFFICIAL_START[playerCount] || 20;
  const scaled = Math.round(official * territoryCount / 42);
  return Math.max(Math.ceil(territoryCount / playerCount) + 2, scaled);
}
export const groupBonus = (name, size) => OFFICIAL_GROUP_BONUS[name]
  ?? Math.min(7, Math.max(2, Math.round(size / 4)));

// --- Board: adjacency from the real divided outlines. Land
// neighbours share/nearly share a border (outline vertices
// close); islands and gaps get honest sea routes to their
// nearest neighbours so the board is always one connected
// Risk board. Every territory ends with at least two routes.
function sampledPoints(t) {
  const pts = [];
  for (const outline of t.outlines || []) {
    const stride = Math.max(1, Math.floor(outline.length / 36));
    for (let i = 0; i < outline.length; i += stride) pts.push(outline[i]);
  }
  return pts.length ? pts : [[t.lat, t.lon]];
}
const dist2 = (a, b) => {
  let dLon = Math.abs(a[1] - b[1]); if (dLon > 180) dLon = 360 - dLon;
  const dLat = a[0] - b[0];
  return dLat * dLat + dLon * dLon;
};
export function buildAdjacency(territories) {
  const pts = territories.map(sampledPoints);
  const adj = territories.map(() => new Set());
  const link = (i, j) => { adj[i].add(j); adj[j].add(i); };
  const centroidD = territories.map((t, i) => territories.map((u, j) =>
    (i === j ? Infinity : dist2([t.lat, t.lon], [u.lat, u.lon]))));
  for (let i = 0; i < territories.length; i++) {
    for (let j = i + 1; j < territories.length; j++) {
      let best = Infinity;
      for (const p of pts[i]) for (const q of pts[j]) {
        const d = dist2(p, q); if (d < best) best = d;
      }
      // ~1.4 degrees: shared borders in simplified outlines,
      // narrow straits count as Risk sea routes.
      if (best < 2.0) link(i, j);
    }
  }
  // Sea routes: nobody stranded, minimum two routes each.
  territories.forEach((t, i) => {
    const nearest = territories.map((_, j) => j)
      .filter((j) => j !== i)
      .sort((a, b) => centroidD[i][a] - centroidD[i][b]);
    for (const j of nearest) {
      if (adj[i].size >= 2) break;
      link(i, j);
    }
  });
  // One connected board (official Risk is one board): bridge
  // components by their closest pair until connected.
  for (;;) {
    const seen = new Set([0]); const stack = [0];
    while (stack.length) {
      const i = stack.pop();
      for (const j of adj[i]) if (!seen.has(j)) { seen.add(j); stack.push(j); }
    }
    if (seen.size === territories.length) break;
    let bi = -1; let bj = -1; let bd = Infinity;
    for (const i of seen) {
      territories.forEach((_, j) => {
        if (!seen.has(j) && centroidD[i][j] < bd) { bd = centroidD[i][j]; bi = i; bj = j; }
      });
    }
    if (bi < 0) break;
    link(bi, bj);
  }
  const out = {};
  territories.forEach((t, i) => {
    out[t.id] = [...adj[i]].map((j) => territories[j].id).sort();
  });
  return out;
}

export function boardGroups(territories) {
  const groups = {};
  for (const t of territories) {
    if (!groups[t.group]) groups[t.group] = [];
    groups[t.group].push(t.id);
  }
  return Object.entries(groups).map(([name, ids]) => ({
    name, ids, bonus: groupBonus(name, ids.length),
    official: OFFICIAL_GROUP_BONUS[name] != null,
  }));
}

// players: [{id,name,kind:'human'|'ai'|'agent',flagCountry,flag}]
// Each side wears a RANDOM country side: its flag wraps every
// tile it holds. homePicks: {playerId: territoryId} optional —
// the country/province/state/region/continent piece the user
// picked is dealt to them.
export function createGame({ scopeLabel, territories, players, seed = 1, homePicks = {} }) {
  const rng = mulberry32(seed);
  const adjacency = buildAdjacency(territories);
  const ids = territories.map((t) => t.id);
  const owners = {}; const troops = {};
  const dealt = shuffle(ids.filter((id) =>
    !Object.values(homePicks).includes(id)), rng);
  Object.entries(homePicks).forEach(([pid, tid]) => { owners[tid] = pid; });
  dealt.forEach((tid, i) => { owners[tid] = players[i % players.length].id; });
  ids.forEach((tid) => { troops[tid] = 1; });
  // Remaining starting armies: borders first, then random —
  // the official setup, placed for every side.
  const start = startingArmies(players.length, ids.length);
  for (const p of players) {
    const mine = ids.filter((id) => owners[id] === p.id);
    let left = start - mine.length;
    const border = mine.filter((id) =>
      adjacency[id].some((n) => owners[n] !== p.id));
    const pool = border.length ? border : mine;
    while (left > 0 && pool.length) {
      troops[pool[Math.floor(rng() * pool.length)]] += 1;
      left -= 1;
    }
  }
  const types = ['land', 'airstrike', 'nuke'];
  const deck = shuffle([
    ...ids.map((tid, i) => ({ id: `card-${tid}`, territoryId: tid, type: types[i % 3] })),
    { id: 'card-wild-1', territoryId: null, type: 'wild' },
    { id: 'card-wild-2', territoryId: null, type: 'wild' },
  ], rng);
  const state = {
    version: 1, scopeLabel, seed,
    territories: territories.map((t) => ({
      id: t.id, name: t.name, group: t.group, lat: t.lat, lon: t.lon,
      flag: t.flag || null, accent: t.accent || null,
    })),
    adjacency, groups: boardGroups(territories),
    players: players.map((p, i) => ({ ...p, color: p.color || SEAT_COLORS[i % 6], alive: true })),
    owners, troops,
    turn: players[0].id, phase: 'reinforce',
    reinforcements: 0, tradeCount: 0,
    cards: Object.fromEntries(players.map((p) => [p.id, []])),
    deck, discard: [], conqueredThisTurn: false, fortified: false,
    winner: null, lastRoll: null, lastEvent: null,
    log: [`${scopeLabel}: ${players.length} sides, ${ids.length} territories. ${players[0].name} to move.`],
  };
  state.reinforcements = reinforcementsFor(state, state.turn);
  return state;
}

export const clone = (s) => JSON.parse(JSON.stringify(s));
export const ownedBy = (s, pid) => s.territories
  .filter((t) => s.owners[t.id] === pid).map((t) => t.id);
export function reinforcementsFor(s, pid) {
  const mine = new Set(ownedBy(s, pid));
  let total = Math.max(3, Math.floor(mine.size / 3));
  for (const g of s.groups) {
    if (g.ids.every((id) => mine.has(id))) total += g.bonus;
  }
  return total;
}
const say = (s, msg) => { s.log = [...s.log.slice(-39), msg]; };
const nameOf = (s, tid) => (s.territories.find((t) => t.id === tid) || {}).name || tid;
const playerOf = (s, pid) => s.players.find((p) => p.id === pid);

export function isValidSet(cards) {
  if (!cards || cards.length !== 3) return false;
  const types = cards.map((c) => c.type);
  if (types.includes('wild')) return true;
  return new Set(types).size === 1 || new Set(types).size === 3;
}
export function findSet(hand) {
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      for (let k = j + 1; k < hand.length; k++) {
        const set = [hand[i], hand[j], hand[k]];
        if (isValidSet(set)) return set;
      }
    }
  }
  return null;
}
// Trade at the start of the turn (official); forced at 5+ cards.
export function tradeCards(s0, pid, cardIds) {
  const s = clone(s0);
  if (s.turn !== pid || s.phase !== 'reinforce') return { state: s0, error: 'Cards trade at the start of your turn.' };
  const hand = s.cards[pid] || [];
  const set = cardIds.map((id) => hand.find((c) => c.id === id)).filter(Boolean);
  if (!isValidSet(set)) return { state: s0, error: 'Not a set: three of a kind, one of each, or a Wild Combo.' };
  const value = tradeValue(s.tradeCount);
  s.tradeCount += 1;
  s.cards[pid] = hand.filter((c) => !cardIds.includes(c.id));
  s.discard.push(...set);
  s.reinforcements += value;
  // Official +2 on an owned territory pictured on a traded card.
  const pictured = set.find((c) => c.territoryId && s.owners[c.territoryId] === pid);
  if (pictured) s.troops[pictured.territoryId] += 2;
  s.lastEvent = { kind: 'trade', types: set.map((c) => c.type), value,
    territoryId: pictured?.territoryId || ownedBy(s, pid)[0], at: Date.now() };
  say(s, `${playerOf(s, pid).name} trades ${set.map((c) => CARD_TYPES[c.type].label).join(' + ')} for ${value} armies${pictured ? ` (+2 on ${nameOf(s, pictured.territoryId)})` : ''}.`);
  s.version += 1;
  return { state: s };
}
export function placeTroops(s0, pid, tid, count) {
  const s = clone(s0);
  if (s.turn !== pid || s.phase !== 'reinforce') return { state: s0, error: 'Not your reinforcement phase.' };
  if (s.owners[tid] !== pid) return { state: s0, error: 'Place on your own territory.' };
  const n = Math.max(1, Math.min(count || 1, s.reinforcements));
  if (s.reinforcements <= 0) return { state: s0, error: 'No armies left to place.' };
  s.troops[tid] += n; s.reinforcements -= n;
  s.lastEvent = { kind: 'deploy', territoryId: tid, count: n, at: Date.now() };
  if (s.reinforcements === 0) s.phase = 'attack';
  s.version += 1;
  return { state: s };
}
export const maxAttackDice = (s, from) => Math.min(3, s.troops[from] - 1);
export const maxDefendDice = (s, to) => Math.min(2, s.troops[to]);
export function attack(s0, pid, from, to, diceCount, rng) {
  const s = clone(s0);
  if (s.turn !== pid || s.phase !== 'attack') return { state: s0, error: 'Not your attack phase.' };
  if (s.owners[from] !== pid || s.owners[to] === pid) return { state: s0, error: 'Attack from your territory into an enemy one.' };
  if (!s.adjacency[from].includes(to)) return { state: s0, error: 'Those territories do not touch (no route).' };
  const aDice = Math.max(1, Math.min(diceCount || 3, maxAttackDice(s, from)));
  if (aDice < 1 || s.troops[from] < 2) return { state: s0, error: 'You need at least 2 armies to attack.' };
  const dDice = maxDefendDice(s, to);
  const roll = (n) => Array.from({ length: n }, () => 1 + Math.floor(rng() * 6))
    .sort((a, b) => b - a);
  const aRoll = roll(aDice); const dRoll = roll(dDice);
  let aLoss = 0; let dLoss = 0;
  for (let i = 0; i < Math.min(aDice, dDice); i++) {
    if (aRoll[i] > dRoll[i]) dLoss += 1; else aLoss += 1; // ties: defender
  }
  s.troops[from] -= aLoss; s.troops[to] -= dLoss;
  const defender = s.owners[to];
  let conquered = false;
  if (s.troops[to] <= 0) {
    conquered = true;
    s.owners[to] = pid;
    const moveIn = Math.min(aDice, s.troops[from] - 1);
    s.troops[to] = Math.max(1, moveIn);
    s.troops[from] -= s.troops[to];
    s.conqueredThisTurn = true;
    say(s, `${playerOf(s, pid).name} conquers ${nameOf(s, to)} from ${nameOf(s, from)}.`);
    if (ownedBy(s, defender).length === 0) {
      playerOf(s, defender).alive = false;
      s.cards[pid].push(...(s.cards[defender] || []));
      s.cards[defender] = [];
      say(s, `${playerOf(s, defender).name} is eliminated — their cards pass to ${playerOf(s, pid).name}.`);
    }
    if (ownedBy(s, pid).length === s.territories.length) {
      s.winner = pid; s.phase = 'ended';
      say(s, `${playerOf(s, pid).name} holds the whole divided map.`);
    }
  } else {
    say(s, `${nameOf(s, from)} attacks ${nameOf(s, to)}: ${aRoll.join('-')} vs ${dRoll.join('-')} (attacker loses ${aLoss}, defender loses ${dLoss}).`);
  }
  s.lastRoll = { attacker: aRoll, defender: dRoll, from, to, conquered, at: Date.now() };
  s.lastEvent = { kind: conquered ? 'conquer' : 'battle', from, to, at: Date.now() };
  s.version += 1;
  return { state: s, roll: s.lastRoll };
}
export function fortify(s0, pid, from, to, count) {
  const s = clone(s0);
  if (s.turn !== pid || !['attack', 'fortify'].includes(s.phase)) return { state: s0, error: 'Fortify comes after attacking.' };
  if (s.fortified) return { state: s0, error: 'One fortify move per turn (official).' };
  if (s.owners[from] !== pid || s.owners[to] !== pid) return { state: s0, error: 'Fortify between your own territories.' };
  if (!s.adjacency[from].includes(to)) return { state: s0, error: 'Those territories do not touch.' };
  const n = Math.max(1, Math.min(count || 1, s.troops[from] - 1));
  if (s.troops[from] < 2) return { state: s0, error: 'Leave at least 1 army behind.' };
  s.troops[from] -= n; s.troops[to] += n; s.fortified = true; s.phase = 'fortify';
  s.lastEvent = { kind: 'fortify', from, to, count: n, at: Date.now() };
  say(s, `${playerOf(s, pid).name} fortifies ${nameOf(s, to)} with ${n} from ${nameOf(s, from)}.`);
  s.version += 1;
  return { state: s };
}
export function endTurn(s0, pid) {
  const s = clone(s0);
  if (s.turn !== pid || s.phase === 'ended') return { state: s0, error: 'Not your turn to end.' };
  if (s.phase === 'reinforce' && s.reinforcements > 0) {
    return { state: s0, error: `Place your ${s.reinforcements} armies first.` };
  }
  if (s.conqueredThisTurn) {
    if (!s.deck.length) { s.deck = shuffle(s.discard, mulberry32(s.version + 7)); s.discard = []; }
    const card = s.deck.pop();
    if (card) {
      s.cards[pid].push(card);
      say(s, `${playerOf(s, pid).name} draws a ${CARD_TYPES[card.type].label} card.`);
    }
  }
  const alive = s.players.filter((p) => p.alive);
  const idx = alive.findIndex((p) => p.id === pid);
  const next = alive[(idx + 1) % alive.length];
  s.turn = next.id; s.phase = 'reinforce'; s.conqueredThisTurn = false;
  s.fortified = false; s.lastRoll = null;
  s.reinforcements = reinforcementsFor(s, next.id);
  say(s, `${next.name} to move — ${s.reinforcements} armies coming.`);
  s.version += 1;
  return { state: s };
}

// --- AI / Supabase agent seat: one full honest turn through
// the same rules (trade, reinforce the weakest border, attack
// only favourable odds, fortify interior -> border, end).
export function aiTurn(s0, pid, rng) {
  let s = s0;
  const apply = (r) => { if (!r.error) s = r.state; return !r.error; };
  if (s.turn !== pid || s.phase === 'ended') return s;
  // Trade: forced at 5+, otherwise when a set is held.
  for (;;) {
    const hand = s.cards[pid] || [];
    const set = findSet(hand);
    if (!set || (hand.length < 5 && rng() < 0.35)) break;
    if (!apply(tradeCards(s, pid, set.map((c) => c.id)))) break;
  }
  const borderScore = (tid) => s.adjacency[tid]
    .filter((n) => s.owners[n] !== pid)
    .reduce((sum, n) => sum + s.troops[n], 0);
  while (s.reinforcements > 0) {
    const mine = ownedBy(s, pid);
    const target = mine.sort((a, b) =>
      (borderScore(b) - s.troops[b]) - (borderScore(a) - s.troops[a]))[0];
    if (!target || !apply(placeTroops(s, pid, target, s.reinforcements))) break;
  }
  let guard = 0;
  while (s.phase === 'attack' && guard++ < 40) {
    let best = null;
    for (const from of ownedBy(s, pid)) {
      if (s.troops[from] < 3) continue;
      for (const to of s.adjacency[from]) {
        if (s.owners[to] === pid) continue;
        const edge = s.troops[from] - s.troops[to];
        if (edge >= 1 && (!best || edge > best.edge)) best = { from, to, edge };
      }
    }
    if (!best) break;
    if (!apply(attack(s, pid, best.from, best.to, 3, rng))) break;
    if (s.phase === 'ended') return s;
  }
  // Fortify: strongest interior stack to its weakest border.
  const interiors = ownedBy(s, pid).filter((tid) =>
    s.troops[tid] > 1 && s.adjacency[tid].every((n) => s.owners[n] === pid));
  for (const from of interiors) {
    const dest = s.adjacency[from]
      .filter((n) => s.owners[n] === pid && borderScore(n) > 0)
      .sort((a, b) => s.troops[a] - s.troops[b])[0];
    if (dest && apply(fortify(s, pid, from, dest, s.troops[from] - 1))) break;
  }
  apply(endTurn(s, pid));
  return s;
}
