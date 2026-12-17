// lib/tetrus/classic.js
// TETRUS 2D CLASSIC — pure headless logic (Merlin, Dec 16 2026: "we
// should have a 2D option and this 3D option"). The same Tartarus
// story, depths, scoring voice and event stream as the 3D pit, played
// flat: a 10 x 20 well, seven four-stone pieces, full rows seal the
// floor and free the children's lights. No DOM, no rendering — the
// page drains state.events exactly as it does for the 3D engine, and
// the HUD reads the same field names, so both modes share one shell.

import { levelConfig, mulberry32, MAX_LEVEL } from './levels.js';

export const CLASSIC_W = 10;
export const CLASSIC_H = 20;

// Seven classic stones. Ids/names/colours match the 3D tetracubes so
// Next Stones, wraps and the leaderboard speak one language.
export const CLASSIC_PIECES = {
  spear:   { name: 'Spear of Athena',   color: '#22d3ee', cells: [[0,0],[1,0],[2,0],[3,0]] },
  altar:   { name: 'Altar Stone',       color: '#fbbf24', cells: [[0,0],[1,0],[0,1],[1,1]] },
  trident: { name: 'Trident',           color: '#f97316', cells: [[0,0],[1,0],[2,0],[2,1]] },
  aegis:   { name: 'Aegis',             color: '#a78bfa', cells: [[0,0],[1,0],[2,0],[1,1]] },
  serpent: { name: 'Serpent',           color: '#34d399', cells: [[1,0],[2,0],[0,1],[1,1]] },
  helixA:  { name: 'Helix of Daedalus', color: '#60a5fa', cells: [[0,0],[1,0],[2,0],[0,1]] },
  helixB:  { name: 'Helix Mirrored',    color: '#f87171', cells: [[0,0],[1,0],[1,1],[2,1]] },
};
export const CLASSIC_IDS = Object.keys(CLASSIC_PIECES);
export const CLASSIC_INDEX = Object.fromEntries(CLASSIC_IDS.map((id, i) => [id, i]));
export const CLASSIC_COLORS = ['#8a6d3b', ...CLASSIC_IDS.map((id) => CLASSIC_PIECES[id].color)];

export const CLASSIC_LINE_POINTS = [0, 100, 300, 600, 1000];
export const CLASSIC_LOCK_DELAY = 0.45;
const MAX_LOCK_RESETS = 15;

export const classicKey = (x, y) => `${x},${y}`;

function emit(state, type, extra = {}) { state.events.push({ type, ...extra }); }
export function drainClassicEvents(state) {
  const out = state.events;
  state.events = [];
  return out;
}

/** Rotate 2D offsets 90 degrees. dir +1 = clockwise on screen (y up). */
export function rotateClassicOffsets(cells, dir = 1) {
  const n = (v) => (v === 0 ? 0 : v);
  return dir < 0
    ? cells.map(([x, y]) => [n(-y), x])
    : cells.map(([x, y]) => [y, n(-x)]);
}

export function classicCollides(state, cells, pos) {
  for (const [cx, cy] of cells) {
    const x = pos.x + cx;
    const y = pos.y + cy;
    if (x < 0 || x >= CLASSIC_W || y < 0) return true;
    if (y >= CLASSIC_H) continue; // open sky while spawning
    if (state.grid.has(classicKey(x, y))) return true;
  }
  return false;
}

export function classicCells(piece) {
  return piece.cells.map(([cx, cy]) => ({ x: piece.pos.x + cx, y: piece.pos.y + cy }));
}

export function classicGhostY(state) {
  const p = state.active;
  if (!p) return 0;
  let y = p.pos.y;
  while (!classicCollides(state, p.cells, { x: p.pos.x, y: y - 1 })) y--;
  return y;
}

function shuffledBag(rng) {
  const bag = CLASSIC_IDS.slice();
  for (let i = bag.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}
function refillQueue(state) {
  while (state.queue.length < 5) state.queue.push(...shuffledBag(state.rng));
}

export function createClassicGame(level = 1, seed = null) {
  const startLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level) || 1));
  const state = {
    mode: '2d',
    level: startLevel,
    score: 0,
    layers: 0, // rows sealed this run (HUD "Floors")
    childrenFreed: 0,
    bestCombo: 0,
    piecesPlaced: 0,
    status: 'ready',
    statusTimer: 1.4,
    time: 0,
    events: [],
    grid: new Map(), // "x,y" -> colour value (piece index + 1, 0 = rubble)
    boardVersion: 0,
    active: null,
    queue: [],
    softDrop: false,
    rng: mulberry32(seed == null ? (Math.random() * 0xffffffff) >>> 0 : seed >>> 0),
  };
  loadClassicLevel(state, startLevel);
  return state;
}

export function loadClassicLevel(state, level) {
  const cfg = levelConfig(level);
  state.level = level;
  // Same depth tuning as 3D; classic falls a touch faster (one plane).
  state.cfg = { ...cfg, dropInterval: Math.max(cfg.dropInterval * 0.9, 0.06) };
  state.grid = new Map();
  state.layersThisLevel = 0;
  state.comboChain = 0;
  state.queue = [];
  refillQueue(state);
  if (cfg.prefillLayers > 0) {
    const rng = mulberry32(cfg.seed ^ 0x51ab3);
    for (let y = 0; y < cfg.prefillLayers; y++) {
      for (let x = 0; x < CLASSIC_W; x++) {
        if (rng() < cfg.prefillDensity) state.grid.set(classicKey(x, y), 0);
      }
      if (rowFull(state, y)) state.grid.delete(classicKey(0, y));
    }
  }
  state.boardVersion++;
  spawnPiece(state);
  state.status = 'ready';
  state.statusTimer = 1.4;
}

function rowFull(state, y) {
  for (let x = 0; x < CLASSIC_W; x++) if (!state.grid.has(classicKey(x, y))) return false;
  return true;
}

function spawnPiece(state) {
  refillQueue(state);
  const id = state.queue.shift();
  refillQueue(state);
  const def = CLASSIC_PIECES[id];
  const piece = {
    id,
    cells: def.cells.map((c) => c.slice()),
    pos: { x: 3, y: CLASSIC_H - 2 },
  };
  const maxOffY = Math.max(...piece.cells.map((c) => c[1]));
  if (piece.pos.y + maxOffY > CLASSIC_H - 1) piece.pos.y = CLASSIC_H - 1 - maxOffY;
  state.active = piece;
  state.dropAcc = 0;
  state.lockTimer = 0;
  state.lockResets = 0;
  state.grounded = false;
  if (classicCollides(state, piece.cells, piece.pos)) {
    state.status = 'gameover';
    emit(state, 'gameover', { score: state.score });
  } else {
    emit(state, 'spawn', { piece: id });
  }
}

function afterShift(state) {
  if (state.grounded && state.lockResets < MAX_LOCK_RESETS) {
    state.lockTimer = 0;
    state.lockResets++;
  }
}

/** Slide left/right. Returns true if it moved. */
export function moveClassic(state, dx) {
  if (state.status !== 'playing' || !state.active) return false;
  const p = state.active;
  const next = { x: p.pos.x + dx, y: p.pos.y };
  if (classicCollides(state, p.cells, next)) return false;
  p.pos = next;
  afterShift(state);
  return true;
}

const KICKS = [[0,0],[1,0],[-1,0],[2,0],[-2,0],[0,1],[1,1],[-1,1],[0,-1]];

/** Rotate the flat stone. dir +1 clockwise, -1 counter. */
export function rotateClassic(state, dir = 1) {
  if (state.status !== 'playing' || !state.active) return false;
  const p = state.active;
  if (p.id === 'altar') { emit(state, 'rotate', { axis: 'flat' }); return true; }
  const rotated = rotateClassicOffsets(p.cells, dir);
  for (const [kx, ky] of KICKS) {
    const next = { x: p.pos.x + kx, y: p.pos.y + ky };
    if (!classicCollides(state, rotated, next)) {
      p.cells = rotated;
      p.pos = next;
      afterShift(state);
      emit(state, 'rotate', { axis: 'flat' });
      return true;
    }
  }
  return false;
}

export function setClassicSoftDrop(state, on) { state.softDrop = !!on; }

export function hardDropClassic(state) {
  if (state.status !== 'playing' || !state.active) return 0;
  const p = state.active;
  const target = classicGhostY(state);
  const fell = p.pos.y - target;
  p.pos.y = target;
  if (fell > 0) state.score += fell * 2;
  emit(state, 'hardDrop', { cells: fell });
  lockPiece(state);
  return fell;
}

function clearFullRows(state) {
  const full = [];
  for (let y = 0; y < CLASSIC_H; y++) if (rowFull(state, y)) full.push(y);
  if (!full.length) return 0;
  const cleared = new Set(full);
  const next = new Map();
  for (const [k, v] of state.grid) {
    const [x, y] = k.split(',').map(Number);
    if (cleared.has(y)) continue;
    const drop = full.filter((fy) => fy < y).length;
    next.set(classicKey(x, y - drop), v);
  }
  state.grid = next;
  state.boardVersion++;
  return full.length;
}

function lockPiece(state) {
  const p = state.active;
  if (!p) return;
  const value = CLASSIC_INDEX[p.id] + 1;
  for (const c of classicCells(p)) {
    if (c.y >= 0 && c.y < CLASSIC_H) state.grid.set(classicKey(c.x, c.y), value);
  }
  state.boardVersion++;
  state.piecesPlaced++;
  state.active = null;
  emit(state, 'lock', { piece: p.id });

  const cleared = clearFullRows(state);
  if (cleared > 0) {
    state.comboChain++;
    state.bestCombo = Math.max(state.bestCombo, state.comboChain);
    const base = (CLASSIC_LINE_POINTS[Math.min(cleared, 4)] || 0) * state.level;
    const comboBonus = state.comboChain > 1 ? 50 * (state.comboChain - 1) * state.level : 0;
    const pts = base + comboBonus;
    state.score += pts;
    state.layers += cleared;
    state.layersThisLevel += cleared;
    const freed = cleared * 4 + (state.comboChain > 1 ? state.comboChain : 0);
    state.childrenFreed += freed;
    emit(state, 'clear', { layers: cleared, points: pts, combo: state.comboChain, comboBonus, childrenFreed: freed });
    if (state.comboChain > 1) emit(state, 'combo', { combo: state.comboChain, points: comboBonus });
  } else {
    state.comboChain = 0;
  }

  if (state.status !== 'playing') return;
  if (state.layersThisLevel >= state.cfg.layersGoal) {
    const bonus = state.level * 250;
    state.score += bonus;
    state.status = 'levelclear';
    state.statusTimer = 2.0;
    emit(state, 'levelClear', { level: state.level, bonus });
    return;
  }
  spawnPiece(state);
}

/** Advance the classic simulation by dt seconds (fixed step, e.g. 1/120). */
export function stepClassic(state, dt) {
  if (state.status === 'gameover' || state.status === 'won') return;
  state.time += dt;
  if (state.status === 'ready') {
    state.statusTimer -= dt;
    if (state.statusTimer <= 0) {
      state.status = 'playing';
      emit(state, 'start', { level: state.level });
    }
    return;
  }
  if (state.status === 'levelclear') {
    state.statusTimer -= dt;
    if (state.statusTimer <= 0) {
      if (state.level >= MAX_LEVEL) {
        state.status = 'won';
        emit(state, 'won', { score: state.score });
      } else {
        loadClassicLevel(state, state.level + 1);
        emit(state, 'levelStart', { level: state.level });
      }
    }
    return;
  }
  if (state.status !== 'playing' || !state.active) return;

  const interval = state.softDrop ? state.cfg.dropInterval / 18 : state.cfg.dropInterval;
  state.dropAcc = (state.dropAcc || 0) + dt;
  const p = state.active;
  state.grounded = classicCollides(state, p.cells, { x: p.pos.x, y: p.pos.y - 1 });
  if (state.grounded) {
    state.lockTimer += dt;
    if (state.lockTimer >= CLASSIC_LOCK_DELAY) { lockPiece(state); return; }
  } else {
    state.lockTimer = 0;
  }
  while (state.dropAcc >= interval && state.active) {
    state.dropAcc -= interval;
    const cur = state.active;
    if (!classicCollides(state, cur.cells, { x: cur.pos.x, y: cur.pos.y - 1 })) {
      cur.pos.y -= 1;
      if (state.softDrop) state.score += 1;
    } else {
      state.dropAcc = 0;
      break;
    }
  }
}
