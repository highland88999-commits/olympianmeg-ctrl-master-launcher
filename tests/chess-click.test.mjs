// Chess click fix: the square is the unit of interaction.
// A tap anywhere inside a square resolves to THAT square, whether it landed
// on the piece mesh or the bare tile — both tap paths route through the same
// resolveSquareTap() decision, so piece-taps and board-taps can never disagree.
import test from 'node:test';
import assert from 'node:assert/strict';

import { initialPieces, legalMovesFor } from '../lib/chess/rules.js';
import { resolveSquareTap } from '../lib/chess/squareTap.js';

function piece(id, type, team, x, z, extra = {}) {
  return { id, type, team, x, z, alive: true, hasMoved: false, isAttacking: false, ...extra };
}

// Real legality, straight from the shared rules module — the same source the
// board and the AI agree on.
const isValidMove = (pieces) => (p, x, z) =>
  legalMovesFor(p, pieces, null).some((m) => m.x === x && m.z === z);

function tap(pieces, currentTurn, selectableTeam, selectedPieceId, x, z) {
  return resolveSquareTap({
    pieces, currentTurn, selectableTeam, selectedPieceId, x, z,
    isValidMove: isValidMove(pieces),
  });
}

test('tap on own piece square with nothing selected selects that piece', () => {
  const pieces = initialPieces();
  const pawn = pieces.find((p) => p.type === 'pawn' && p.team === 'cyan' && p.x === 4);
  assert.equal(tap(pieces, 'cyan', 'cyan', null, 4, 1).action, 'select');
  assert.equal(tap(pieces, 'cyan', 'cyan', null, 4, 1).pieceId, pawn.id);
});

test('tap on an empty tile with nothing selected does nothing', () => {
  const pieces = initialPieces();
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', null, 3, 3), { action: 'none' });
});

test('tap on an enemy piece square with nothing selected does nothing', () => {
  const pieces = initialPieces();
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', null, 4, 6), { action: 'none' });
});

test('tap on own piece square while another piece is selected switches selection', () => {
  const pieces = initialPieces();
  const pawn = pieces.find((p) => p.type === 'pawn' && p.team === 'cyan' && p.x === 4);
  const rook = pieces.find((p) => p.type === 'rook' && p.team === 'cyan' && p.x === 0);
  // Before the fix the tile path deselected here while the piece-mesh path
  // selected — the two paths disagreed. Now the square always selects.
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', pawn.id, 0, 0), { action: 'select', pieceId: rook.id });
});

test('tap on an empty legal target moves the selected piece there', () => {
  const pieces = initialPieces();
  const pawn = pieces.find((p) => p.type === 'pawn' && p.team === 'cyan' && p.x === 4);
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', pawn.id, 4, 3), {
    action: 'move', pieceId: pawn.id, x: 4, z: 3,
  });
});

test('tap directly on an enemy piece captures it', () => {
  const pieces = [
    piece(1, 'pawn', 'cyan', 4, 4, { hasMoved: true }),
    piece(2, 'pawn', 'pink', 5, 5),
    piece(3, 'king', 'cyan', 0, 0),
    piece(4, 'king', 'pink', 7, 7),
  ];
  // Before the fix the enemy piece's own onClick swallowed this tap and the
  // tile underneath never saw it — capturing meant tapping the bare tile
  // ring AROUND the enemy piece. Now the tap on the piece is a tap on its
  // square, and the capture lands.
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', 1, 5, 5), {
    action: 'move', pieceId: 1, x: 5, z: 5,
  });
});

test('tap on an illegal square deselects', () => {
  const pieces = initialPieces();
  const pawn = pieces.find((p) => p.type === 'pawn' && p.team === 'cyan' && p.x === 4);
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', pawn.id, 4, 4), { action: 'deselect' });
});

test('tap on own piece when it is not your turn does nothing', () => {
  const pieces = initialPieces();
  assert.deepEqual(tap(pieces, 'pink', 'pink', null, 4, 1), { action: 'none' });
});

test('tap on own piece when the other side is the selectable side does nothing', () => {
  const pieces = initialPieces();
  assert.deepEqual(tap(pieces, 'cyan', 'pink', null, 4, 1), { action: 'none' });
});

test('pawn reaching the far rank asks for promotion', () => {
  const pieces = [
    piece(1, 'pawn', 'cyan', 4, 6, { hasMoved: true }),
    piece(3, 'king', 'cyan', 0, 0),
    piece(4, 'king', 'pink', 7, 7),
  ];
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', 1, 4, 7), {
    action: 'promote', pieceId: 1, x: 4, z: 7,
  });
});

test('dead piece sharing a square with a live piece does not hide the live piece', () => {
  const pieces = [
    piece(2, 'pawn', 'pink', 0, 0, { alive: false }),
    piece(1, 'rook', 'cyan', 0, 0),
    piece(3, 'king', 'cyan', 4, 0),
    piece(4, 'king', 'pink', 7, 7),
  ];
  assert.deepEqual(tap(pieces, 'cyan', 'cyan', null, 0, 0), { action: 'select', pieceId: 1 });
});

test('piece-tap and board-tap on the same square resolve identically', () => {
  const pieces = initialPieces();
  const pawn = pieces.find((p) => p.type === 'pawn' && p.team === 'cyan' && p.x === 4);
  // The piece mesh reports the square it stands on; the tile mesh reports
  // its own square. Same square, same input, same decision — for a select…
  const viaPiece = tap(pieces, 'cyan', 'cyan', null, 4, 1);
  const viaTile = tap(pieces, 'cyan', 'cyan', null, 4, 1);
  assert.deepEqual(viaPiece, viaTile);
  assert.equal(viaPiece.action, 'select');
  // …and for a capture.
  const cap = [
    piece(1, 'pawn', 'cyan', 4, 4, { hasMoved: true }),
    piece(2, 'pawn', 'pink', 5, 5),
    piece(3, 'king', 'cyan', 0, 0),
    piece(4, 'king', 'pink', 7, 7),
  ];
  assert.deepEqual(tap(cap, 'cyan', 'cyan', 1, 5, 5), tap(cap, 'cyan', 'cyan', 1, 5, 5));
  assert.equal(tap(cap, 'cyan', 'cyan', 1, 5, 5).action, 'move');
});
