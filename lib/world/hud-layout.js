// lib/world/hud-layout.js — THE exact HUD layout (Merlin Dec 21
// 2026): left column MESSAGE (Omega seal wrap) / DIRECTORY above
// CHARACTER, same size, evenly spaced, NEXUS same size bottom-left;
// right top PACK, ATTACK under it (closes combat when open);
// JUMP bottom-right; the rest of the right column rests cleanly
// between PACK top and JUMP bottom — SWAP, RELOAD, FIRE stacked
// above JUMP, AIM left of FIRE (Merlin Dec 21 night); stats top-centre (health/shield/stamina/attack/weapon/
// ammo) visible attack open AND closed; kill/soul heat above stats,
// centred. No overlaps at phone sizes; multitouch via OrbButton
// pointer ownership (joystick/buttons/camera simultaneous).
export const HUD_ORB = 56; // every column orb, same size
export const HUD_PITCH = 68; // evenly spaced: 56 orb + 12 gap
export const HUD_EDGE = 14;
export const HUD_COLUMN_TOP = 118; // below top-centre stats block
export const HUD_STATS = { width: 224, top: 72, height: 104 }; // below Search/INFO row, clear of PACK
/** Stats panel width at a viewport: capped so the centred panel
 *  never touches the left/right orb columns (56 orb + 14 edge +
 *  14 clearance each side = 176 px reserved). Merlin Dec 22
 *  footage: ring rows grew the panel into MESSAGE/PACK. */
export function statsWidthForViewport(w) {
  const vw = Number.isFinite(w) ? w : 390;
  return Math.min(HUD_STATS.width, Math.max(150, vw - 176));
}
export const HUD_LEFT = Object.freeze({
  message:   { left: HUD_EDGE, top: HUD_COLUMN_TOP, size: HUD_ORB },
  directory: { left: HUD_EDGE, top: HUD_COLUMN_TOP + HUD_PITCH, size: HUD_ORB },
  character: { left: HUD_EDGE, top: HUD_COLUMN_TOP + 2 * HUD_PITCH, size: HUD_ORB },
  nexus:     { left: HUD_EDGE, bottom: 140, size: HUD_ORB }, // above joystick
});
export const HUD_RIGHT = Object.freeze({
  pack:   { right: HUD_EDGE, top: HUD_COLUMN_TOP, size: HUD_ORB },
  attack: { right: HUD_EDGE, top: HUD_COLUMN_TOP + HUD_PITCH, size: HUD_ORB },
  // Bottom stack, evenly spaced (12 gap): JUMP floor, FIRE 72
  // above it, RELOAD, SWAP — all between PACK and JUMP.
  jump:   { right: HUD_EDGE, bottom: 24, size: HUD_ORB },
  fire:   { right: HUD_EDGE, bottom: 92, size: 72 },
  reload: { right: HUD_EDGE, bottom: 176, size: HUD_ORB },
  swap:   { right: HUD_EDGE, bottom: 244, size: HUD_ORB },
  // Inner column aligned with the right column rows: AIM left
  // of FIRE, 1ST/3RD left of RELOAD, GRAPPLE left of SWAP.
  aim:    { right: HUD_EDGE + 84, bottom: 100, size: HUD_ORB },
  view:   { right: HUD_EDGE + 84, bottom: 176, size: HUD_ORB },
  grapple: { right: HUD_EDGE + 84, bottom: 244, size: HUD_ORB },
  // LOCK (target lock, Merlin Dec 23 2026): inner column above
  // GRAPPLE, clear of ATTACK (top 186..242), REALM (top 254,
  // right column) and the saber ability row (top ~190).
  lock:    { right: HUD_EDGE + 84, bottom: 312, size: HUD_ORB },
  // SECONDARY FIRE (Merlin, Dec 27 2026; moved Dec 28 phone
  // footage): chain/head active = CHAIN/GAZE orb in the third
  // column ABOVE the SNAP orb. The old bottom-176 slot sat
  // exactly on SNAP (centre, bottom 168, 72 px) — CHAIN painted
  // over SNAP on Merlin's phone. Bottom 252 clears SNAP's top
  // (240) by 12, clears 1ST/GRAPPLE (inner column), LOCK and
  // the joystick at 320 wide too.
  secondary: { right: HUD_EDGE + 168, bottom: 252, size: HUD_ORB },
  // SNAP (Thanos, Merlin Dec 27 2026): centre-bottom 72 orb,
  // bottom 168 — the bespoke Skyscraper spot and the universal
  // ControlsCore spot agree, so the rect lives here for the
  // no-overlap proof against every combat orb.
  snap: { bottom: 168, size: 72 },
  // SABER ABILITIES (GRIP/THROW/SPIN, Merlin Dec 28 footage):
  // 44 px plain circle orbs on a 52 pitch, row ending 8 px clear
  // of ATTACK (was 48/54 ending 6 px away and visually touching
  // it; at 320 wide the row now starts at x=94, 24 px clear of
  // the DIRECTORY/CHARACTER column). Centre-aligned with ATTACK,
  // hard against the right edge column — scene centre stays clear.
  saber: { size: 44, pitch: 52, gap: 8, top: HUD_COLUMN_TOP + HUD_PITCH + 6 },
  // MOUNT (lightcycle, Merlin Dec 28 footage): a FIXED HUD slot,
  // never a world-projected Html orb — projection parked it on
  // the CHARACTER orb + name label at spawn. Portrait: left edge
  // above NEXUS (bottom 208 = NEXUS top edge 196 + 12 gap).
  // Compact/landscape: bottom row right of the joystick
  // (left 118, bottom 10). CSS clamps in NexusEngine mirror
  // mountRect() below exactly.
  mount: { left: 14, bottom: 208, size: 56 },
});
/** Saber ability rects (3 orbs, index 0 nearest ATTACK). */
export function saberRects(w) {
  const s = HUD_RIGHT.saber;
  return [0, 1, 2].map((i) => ({
    x: w - HUD_EDGE - HUD_RIGHT.attack.size - s.gap - s.size - i * s.pitch,
    y: s.top, w: s.size, h: s.size,
  }));
}
/** MOUNT orb rect at a viewport (mirrors the NexusEngine CSS clamps). */
export function mountRect(w, h) {
  const size = HUD_RIGHT.mount.size;
  const left = Math.max(14, Math.min(118, w - 549));
  const bottom = Math.max(10, Math.min(208, h - 432));
  return { x: left, y: h - bottom - size, w: size, h: size };
}
/** Centre banner stack slot: between the orb columns (84 px each
 *  side reserved), below the STATS orb (bottom ~124 + 8), three
 *  wrapped lines tall — clear of the saber row (top 192). */
export function bannerRect(w) {
  const width = Math.min(340, Math.max(120, w - 168));
  return { x: (w - width) / 2, y: 130, w: width, h: 56 };
}
/** Rects at a viewport size, for the no-overlap proof. */
export function hudRects(w, h) {
  const r = (o) => ({
    x: o.left != null ? o.left : w - o.right - o.size,
    y: o.top != null ? o.top : h - o.bottom - o.size,
    w: o.size, h: o.size,
  });
  return {
    stats: { x: (w - statsWidthForViewport(w)) / 2, y: HUD_STATS.top, w: statsWidthForViewport(w), h: HUD_STATS.height },
    message: r(HUD_LEFT.message), directory: r(HUD_LEFT.directory),
    character: { ...r(HUD_LEFT.character), h: HUD_LEFT.character.size + 17 }, // orb + name label
    nexus: r(HUD_LEFT.nexus),
    pack: r(HUD_RIGHT.pack), jump: r(HUD_RIGHT.jump), attack: r(HUD_RIGHT.attack),
    fire: r(HUD_RIGHT.fire), aim: r(HUD_RIGHT.aim),
    reload: r(HUD_RIGHT.reload), swap: r(HUD_RIGHT.swap),
    grapple: r(HUD_RIGHT.grapple), view: r(HUD_RIGHT.view),
    lock: r(HUD_RIGHT.lock), secondary: r(HUD_RIGHT.secondary),
    snap: { x: (w - HUD_RIGHT.snap.size) / 2, y: h - HUD_RIGHT.snap.bottom - HUD_RIGHT.snap.size, w: HUD_RIGHT.snap.size, h: HUD_RIGHT.snap.size },
    joystick: { x: 14, y: h - 14 - 124, w: 124, h: 124 },
    saber0: saberRects(w)[0], saber1: saberRects(w)[1], saber2: saberRects(w)[2],
    mount: mountRect(w, h), banner: bannerRect(w),
    fullscreen: { x: w - 14 - 56, y: 14, w: 56, h: 56 },
    info: { x: w - 14 - 56, y: 14, w: 56, h: 56 },
    search: { x: 14, y: 14, w: 112, h: 48 },
  };
}
/** Search/directory panels park BELOW the stats block (top 8 +
 * height 104 = 112), never over health/shield/stamina stats. */
export const SEARCH_PANEL_TOP_PX = HUD_STATS.top + HUD_STATS.height + 6;
export function masterOrbClearPosition(pos, w, h) {
  const r = hudRects(w, h);
  const orb = { x: pos.x, y: pos.y, w: HUD_ORB, h: HUD_ORB };
  const blocked = [r.search, r.stats, r.info, r.pack];
  if (!blocked.some((b) => rectsOverlap(orb, b))) return pos;
  return { x: Math.max(14, w - HUD_EDGE - HUD_ORB), y: 186 };
}
export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
