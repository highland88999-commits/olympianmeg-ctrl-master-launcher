// lib/skyscraper/tunnel-wrap.js
// Merlin Dec 28 2026: wrap the skyscraper tunnels (exterior +
// interior) in the same light-loop graphic as the four node
// towers. Pure numbers only — Exterior.jsx clones the ONE shared
// towerWrapTex handle (no second video load) and applies these.
//
// Orientation law (same as the towers): texture u runs AROUND
// the body, texture v runs ALONG its long axis (tower height /
// tunnel length), so the light streaks flow the same way on
// both. TubeGeometry UVs are u = along, v = around, so the tube
// clone is rotated a quarter turn to swap them back; the deck
// and ramp ribbons carry u = across, v = along and need none.
// Every clone is MirroredRepeatWrapping on both axes (wrap law:
// mirrored in every edge), set where the clone is made.
//
// Tile law (same as TensegrityBuilding): 2 repeats around,
// one tile every 14 m along the long axis.
export const TUNNEL_WRAP_TILE_M = 14;
export const TUNNEL_WRAP_AROUND = 2;
// CatmullRom centreline length of the NeonTunnel curve
// (measured from the curve in Exterior.jsx: 1592.2 m).
export const TUNNEL_TUBE_LENGTH_M = 1592;
// Entrance ramp funnel span (RAMP_FUNNEL_Z_MIN..MAX in ramp.js).
export const TUNNEL_RAMP_LENGTH_M = 72;

export const tunnelWrapAlong = (lengthM) =>
    Math.max(2, Math.round(lengthM / TUNNEL_WRAP_TILE_M));

// Tube clone repeat: repeat.x scales geometry u (along the
// tunnel) before the quarter-turn rotation maps it onto
// texture v; repeat.y scales geometry v (around) onto
// texture u. So [along, around], not [around, along].
export const TUNNEL_TUBE_REPEAT = [
    tunnelWrapAlong(TUNNEL_TUBE_LENGTH_M),
    TUNNEL_WRAP_AROUND,
];
export const TUNNEL_TUBE_ROTATION = Math.PI / 2;
// Deck/ramp ribbon clone repeat: u across (one graphic width,
// the ribbon is 18 m / 30 m wide), v along at the tower tile.
export const TUNNEL_DECK_REPEAT = [1, tunnelWrapAlong(TUNNEL_TUBE_LENGTH_M)];
export const TUNNEL_RAMP_REPEAT = [1, tunnelWrapAlong(TUNNEL_RAMP_LENGTH_M)];
