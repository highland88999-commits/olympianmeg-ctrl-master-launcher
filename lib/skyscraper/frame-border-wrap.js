// lib/skyscraper/frame-border-wrap.js
//
// Merlin Dec 28 2026: wrap the borders of the tower frames
// (OMEGA TOWER title frame + lightning door frames, both
// levels + inside exit) in his blue graphic, "correct from
// the center of the vertical axis of these frames, out and
// down into the ground".
//
// Law: the graphic's path distance s starts at 0 on the
// centre vertical axis, grows outward along the top border
// to each corner, keeps growing down each side border, and
// keeps growing along the ground apron strips that run out
// from the foot of each side. Left and right are mirror
// images about the centre axis (same s at mirrored points),
// so the wrap is correct/symmetric from the centre out.
// Light animates along s (centre -> out -> down -> ground);
// the texture is sampled at s/tile - t*speed with mirrored
// repeat, so no seam ever cuts the border.
//
// Borders sit OUTSIDE the frame they wrap, inner edge flush
// with the frame edge (edge to edge, no gap, no overlap of
// the video/title face). Border width 0.7 m is the existing
// city door-frame width, so the blue border lands exactly
// where the old wrapped frame stood (outer 7.1 m on the
// 5.7 m city door). Derived numbers for Merlin to ratify:
// border 0.7 m, ground apron run 3 m, tile 3.5 m, flow
// speed 0.12 tiles/s (Fortress beam rate).
export const FRAME_BORDER_FILE =
  '/textures/skyscraper/frame-border-blue.jpg';
export const FRAME_BORDER_WIDTH = 0.7;
export const FRAME_BORDER_GROUND_RUN = 3;
export const FRAME_BORDER_TILE_M = 3.5;
export const FRAME_BORDER_FLOW_SPEED = 0.12;

/** Border width for a frame of this size (Merlin Dec 28
 *  2026, all-frames sweep): the full 0.7 m on big frames,
 *  scaled down on small ones so the border never swallows
 *  the face. Derived: 8% of the smaller side, floor
 *  0.08 m, cap FRAME_BORDER_WIDTH. */
export function frameBorderWidthFor(width, height) {
  const m = Math.min(Math.abs(width) || 0, Math.abs(height) || 0);
  return Math.max(0.08, Math.min(FRAME_BORDER_WIDTH, m * 0.08));
}

/** Path distance s (m) for a point on a frame border.
 *  x: metres from the centre vertical axis (signed).
 *  yFromTop: metres below the top border's centre line
 *  (0 on the top border, frame height at the ground).
 *  groundOut: metres out along the ground apron (0 until
 *  the foot of the side border). Mirror law: s depends on
 *  |x| only, never the sign. */
export function frameBorderPathS(halfWidth, x, yFromTop = 0, groundOut = 0) {
  const ax = Math.min(Math.abs(x), halfWidth);
  if (yFromTop <= 0 && groundOut <= 0) return ax;
  return halfWidth + Math.max(0, yFromTop) + Math.max(0, groundOut);
}

/** Border segments for a frame width x height (m), centred
 *  on the local origin, front facing +z. Each segment is a
 *  rectangle with per-corner path distances so the shader
 *  can flow the graphic along s. kind: 'top' | 'side' |
 *  'bottom' | 'ground'. Top/bottom are split at the centre
 *  axis (s is V-shaped there); sides run the full height
 *  plus groundDrop below the frame into the ground; ground
 *  strips run groundRun metres out (+z) from each side's
 *  foot. bottom=false for doors (threshold stays clear;
 *  the border goes down the sides and into the ground
 *  instead). Returns plain data - unit-tested. */
export function frameBorderSegments(width, height, {
  border = FRAME_BORDER_WIDTH,
  bottom = true,
  groundDrop = 0,
  groundRun = 0,
} = {}) {
  const hw = width / 2;
  const hh = height / 2;
  const b = border;
  const segs = [];
  // Top border, left + right halves (centre axis s=0).
  for (const side of [-1, 1]) {
    segs.push({
      kind: 'top', side,
      x: side * (hw + b) / 2, y: hh + b / 2, z: 0,
      w: hw + b, h: b,
      sInner: 0, sOuter: hw + b,
    });
  }
  if (bottom) {
    for (const side of [-1, 1]) {
      segs.push({
        kind: 'bottom', side,
        x: side * (hw + b) / 2, y: -(hh + b / 2), z: 0,
        w: hw + b, h: b,
        // Flow still runs centre -> out along the bottom.
        sInner: 0, sOuter: hw + b,
      });
    }
  }
  // Side borders: corner (s = hw + b) down to the ground.
  const sideH = height + groundDrop;
  for (const side of [-1, 1]) {
    segs.push({
      kind: 'side', side,
      x: side * (hw + b / 2), y: hh - sideH / 2, z: 0,
      w: b, h: sideH,
      sTop: hw + b, sBottom: hw + b + sideH,
    });
    if (groundRun > 0) {
      segs.push({
        kind: 'ground', side,
        x: side * (hw + b / 2), y: -hh - groundDrop, z: groundRun / 2,
        w: b, h: groundRun,
        sNear: hw + b + sideH, sFar: hw + b + sideH + groundRun,
      });
    }
  }
  return segs;
}

/** Outer size of the bordered frame (edge to edge). */
export function frameBorderOuter(width, height, border = FRAME_BORDER_WIDTH) {
  return { width: width + 2 * border, height: height + 2 * border };
}
