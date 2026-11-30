// lib/monopoly/pieces.js — CGI player tokens + the hop-path pure helpers.
//
// The board markers are no longer coloured dots: each player gets a classic
// Monopoly token, drawn as inline SVG in app/monopoly/page.jsx (TokenIcon:
// flat fill + highlight + outline, so it reads as a little 3D object at
// tile size). Token order matches TOKEN_COLORS in engine.js: player 0 gold,
// 1 blue, 2 red, 3 green.
//
// Hop rules (presentation only — the engine owns the destination):
// a piece walks tile-by-tile only when the forward distance from its
// displayed tile to the engine tile equals the dice total just rolled.
// Anything else (jail, back-3, card teleports, a fresh game) snaps.

export const PLAYER_TOKENS = [
  { key: 'tophat', label: 'Top hat', color: '#ffd23f' },
  { key: 'car', label: 'Race car', color: '#3b82f6' },
  { key: 'dog', label: 'Dog', color: '#ef4444' },
  { key: 'thimble', label: 'Thimble', color: '#22c55e' },
];

export function tokenForPlayer(playerIndex) {
  return PLAYER_TOKENS[playerIndex % PLAYER_TOKENS.length];
}

// Spaces forward from `from` to `to` along the board path (0..39).
export function forwardDistance(from, to) {
  return (to - from + 40) % 40;
}

// The tiles a piece hops through for a `steps`-space forward move.
export function hopPath(from, steps) {
  const path = [];
  let pos = from;
  for (let i = 0; i < steps; i++) {
    pos = (pos + 1) % 40;
    path.push(pos);
  }
  return path;
}

// True when a move from `from` to `to` is exactly a dice walk of
// `diceTotal` spaces (2..12). Anything else is a teleport and must snap.
export function isDiceWalk(from, to, diceTotal) {
  return diceTotal >= 2 && diceTotal <= 12 && forwardDistance(from, to) === diceTotal;
}

// One hop per ~180 ms: slow enough to follow on a phone, fast enough that
// a 12-space walk finishes in about two seconds.
export const TOKEN_HOP_MS = 180;
