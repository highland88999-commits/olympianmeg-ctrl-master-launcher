// lib/wraps/flow.js — graphic flow law (Merlin Dec 26 2026):
// graphics move like the Fortress of Solitude light beam
// (lib/fortress/blue-light.js: offset.y rising = pattern falls).
// WATER graphics flow DOWN; every other graphic flows UP.
export const FLOW_DOWN = 1;   // offset.y += : pattern falls
export const FLOW_UP = -1;    // offset.y -= : pattern rises
export const BEAM_FLOW_SPEED = 0.12; // Fortress outer beam rate
export function flowDirection(kind) {
  return /water|ocean|sea|pool|splash|falls|river|stream/i.test(kind || '') ? FLOW_DOWN : FLOW_UP;
}
export function scrollGraphic(tex, dt, kind, speed = BEAM_FLOW_SPEED) {
  if (!tex || !tex.offset) return;
  const d = flowDirection(kind) * speed * dt;
  tex.offset.y = (((tex.offset.y + d) % 1) + 1) % 1;
}
