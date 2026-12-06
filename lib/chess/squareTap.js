// Square-tap resolver for /chess.
//
// The square is the unit of interaction: a tap anywhere inside a square
// resolves to THAT square, whether it landed on the piece mesh or the bare
// tile. Both tap paths (piece onClick and tile onClick) route through this
// one pure function, so a piece-tap and a board-tap on the same square can
// never disagree again.
//
// Decisions:
//   - select   : the tapped square holds a live piece of the side to move
//                (and that side is the selectable side) -> select it.
//   - move     : a piece is already selected and the tap is one of its
//                legal targets -> move it there (captures included: tapping
//                the enemy piece itself is a tap on its square).
//   - promote  : as move, but a pawn reaching the far rank -> ask first.
//   - deselect : a piece is selected and the tap is not a legal target.
//   - none     : nothing selected and the tap is not a selectable piece.
//
// Dead pieces are ignored as occupants: a captured piece keeps its x/z
// while its captor moves onto the same square, so the lookup must only
// ever see the live piece standing there.
export function resolveSquareTap({ pieces, currentTurn, selectableTeam, selectedPieceId, x, z, isValidMove }) {
  const occupant = pieces.find((p) => p.alive && p.x === x && p.z === z);
  if (occupant && occupant.team === currentTurn && occupant.team === selectableTeam) {
    return { action: 'select', pieceId: occupant.id };
  }
  if (selectedPieceId != null) {
    const piece = pieces.find((p) => p.id === selectedPieceId);
    if (piece && isValidMove(piece, x, z)) {
      const lastRank = piece.team === 'cyan' ? 7 : 0;
      if (piece.type === 'pawn' && z === lastRank) {
        return { action: 'promote', pieceId: piece.id, x, z };
      }
      return { action: 'move', pieceId: piece.id, x, z };
    }
    return { action: 'deselect' };
  }
  return { action: 'none' };
}
