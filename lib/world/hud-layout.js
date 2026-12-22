// lib/world/hud-layout.js — THE exact HUD layout (Merlin Dec 21
// 2026): left column MESSAGE (Omega seal wrap) / DIRECTORY above
// CHARACTER, same size, evenly spaced, NEXUS same size bottom-left;
// right top PACK, button under it aligned same size, ATTACK under
// those (closes combat when open); attack functions right side —
// FIRE bottom-right, RELOAD above FIRE, SWAP above RELOAD, AIM left
// of FIRE; stats top-centre (health/shield/stamina/attack/weapon/
// ammo) visible attack open AND closed; kill/soul heat above stats,
// centred. No overlaps at phone sizes; multitouch via OrbButton
// pointer ownership (joystick/buttons/camera simultaneous).
export const HUD_ORB = 56; // every column orb, same size
export const HUD_PITCH = 68; // evenly spaced: 56 orb + 12 gap
export const HUD_EDGE = 14;
export const HUD_COLUMN_TOP = 118; // below top-centre stats block
export const HUD_STATS = { width: 242, top: 8, height: 104 };
export const HUD_LEFT = Object.freeze({
  message:   { left: HUD_EDGE, top: HUD_COLUMN_TOP, size: HUD_ORB },
  directory: { left: HUD_EDGE, top: HUD_COLUMN_TOP + HUD_PITCH, size: HUD_ORB },
  character: { left: HUD_EDGE, top: HUD_COLUMN_TOP + 2 * HUD_PITCH, size: HUD_ORB },
  nexus:     { left: HUD_EDGE, bottom: 140, size: HUD_ORB }, // above joystick
});
export const HUD_RIGHT = Object.freeze({
  pack:   { right: HUD_EDGE, top: HUD_COLUMN_TOP, size: HUD_ORB },
  jump:   { right: HUD_EDGE, top: HUD_COLUMN_TOP + HUD_PITCH, size: HUD_ORB },
  attack: { right: HUD_EDGE, top: HUD_COLUMN_TOP + 2 * HUD_PITCH, size: HUD_ORB },
  fire:   { right: HUD_EDGE, bottom: 96, size: 72 },
  aim:    { right: HUD_EDGE + 84, bottom: 104, size: HUD_ORB },
  reload: { right: HUD_EDGE, bottom: 180, size: HUD_ORB },
  swap:   { right: HUD_EDGE, bottom: 248, size: HUD_ORB },
  // GRAPPLE universal (Merlin Dec 21 2026): inner column above
  // the 1ST/3RD toggle (right 98, bottom 180), left of SWAP.
  grapple: { right: HUD_EDGE + 84, bottom: 264, size: HUD_ORB },
  view:   { right: HUD_EDGE + 84, bottom: 180, size: HUD_ORB },
});
/** Rects at a viewport size, for the no-overlap proof. */
export function hudRects(w, h) {
  const r = (o) => ({
    x: o.left != null ? o.left : w - o.right - o.size,
    y: o.top != null ? o.top : h - o.bottom - o.size,
    w: o.size, h: o.size,
  });
  return {
    stats: { x: (w - HUD_STATS.width) / 2, y: HUD_STATS.top, w: HUD_STATS.width, h: HUD_STATS.height },
    message: r(HUD_LEFT.message), directory: r(HUD_LEFT.directory),
    character: r(HUD_LEFT.character), nexus: r(HUD_LEFT.nexus),
    pack: r(HUD_RIGHT.pack), jump: r(HUD_RIGHT.jump), attack: r(HUD_RIGHT.attack),
    fire: r(HUD_RIGHT.fire), aim: r(HUD_RIGHT.aim),
    reload: r(HUD_RIGHT.reload), swap: r(HUD_RIGHT.swap),
    grapple: r(HUD_RIGHT.grapple), view: r(HUD_RIGHT.view),
    joystick: { x: 14, y: h - 14 - 124, w: 124, h: 124 },
    fullscreen: { x: w - 14 - 56, y: 14, w: 56, h: 56 },
  };
}
/** Search/directory panels park BELOW the stats block (top 8 +
 * height 104 = 112), never over health/shield/stamina stats. */
export const SEARCH_PANEL_TOP_PX = HUD_STATS.top + HUD_STATS.height + 6;
export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
