// lib/master-world/legibility.js — board legibility first
// (Merlin Dec 28 2026, phone footage): labels readable and
// never overlapping each other, panels minimize away and never
// cover the board, decoration never covers the board. Pure
// maths, pinned by tests/master-world-legibility.test.mjs.
//
// Three pieces:
//  1. declutterLabels — greedy label collision handling. Every
//     label used to draw unconditionally, so zoomed into the
//     Canada provinces (Atlantic Canada especially) names sat
//     on top of each other unreadable. Now candidates carry a
//     priority (bigger place wins; the selected place always
//     wins) and a label only draws if its whole box fits the
//     screen, clears the header/search and bottom-panel
//     obstacles, and touches no label already kept. Zooming in
//     spreads the centres apart, so hidden names come back on
//     their own — nothing is renamed or moved off its place.
//  2. masterWorldLayout — one geometry for header, search,
//     continent orbs, right orb column, RISK orb and the bottom
//     info panel, so no two controls can overlap at phone
//     portrait (~390px) or smaller. The old fixed bottom:96
//     orb columns assumed a 64px panel; the panel text wrapped
//     taller on a narrow phone and grew up underneath the
//     columns, clipping FREE ROAM / SAVE against panel text.
//     Now the panel height is capped (its text scrolls inside
//     it), the columns sit above that cap, and the panel
//     minimizes to a single INFO orb so the board is clear.
//  3. BLUE_STAR_WRAP — transparent blue star wrap over every
//     country/region flag fill (Merlin Dec 28): a translucent
//     blue wash plus a field of small translucent stars clipped
//     inside the shape, drawn OVER the flag image and UNDER
//     the border wrap and labels, so the one actual flag per
//     country stays visible beneath it. It is a wrap, not a
//     second flag. Small shapes get the wash only — a star
//     bigger than the place would cover the board.

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// Label size scales gently with zoom: readable floor far out,
// a little larger deep in, never so large it forces collisions.
export function labelFontPx(spanLon, basePx = 11) {
  const span = Math.max(4, Number(spanLon) || 105);
  return clamp(Math.round(basePx + Math.log2(105 / span) * 1.1), 9, 14);
}

const boxOf = (c) => ({
  x0: c.x - c.width / 2, x1: c.x + c.width / 2,
  y0: c.y - c.height / 2, y1: c.y + c.height / 2,
});
const overlaps = (a, b, pad) =>
  a.x0 - pad < b.x1 && b.x0 - pad < a.x1
  && a.y0 - pad < b.y1 && b.y0 - pad < a.y1;

// candidates: [{ id, text, x, y, width, height, priority,
// clamp? }] with x/y the label CENTRE in canvas px. Returns
// the kept candidates (highest priority first), each with its
// final x/y (clamped candidates are nudged fully on screen
// instead of being dropped — used for the selected place).
export function declutterLabels(candidates, viewport = {}) {
  const width = viewport.width || 0;
  const height = viewport.height || 0;
  const pad = viewport.pad == null ? 3 : viewport.pad;
  const margin = viewport.margin == null ? 2 : viewport.margin;
  const obstacles = viewport.obstacles || [];
  const sorted = [...(candidates || [])]
    .filter((c) => c && c.text && c.width > 0 && c.height > 0)
    .sort((a, b) => (b.priority || 0) - (a.priority || 0)
      || b.width - a.width);
  const kept = [];
  const keptBoxes = [];
  for (const c of sorted) {
    // Try the true centre first, then just above, just below,
    // then beside it — a name nudged one line off its centre
    // still reads as that place; hiding is the last resort.
    const dy = c.height + 6;
    const dx = c.width / 2 + 8;
    const tries = [[0, 0], [0, -dy], [0, dy], [-dx, 0], [dx, 0]];
    for (const [ox, oy] of tries) {
      let x = c.x + ox;
      let y = c.y + oy;
      if (c.clamp && width && height) {
        x = clamp(x, c.width / 2 + margin, width - c.width / 2 - margin);
        y = clamp(y, c.height / 2 + margin, height - c.height / 2 - margin);
      }
      const box = boxOf({ ...c, x, y });
      // Never clipped at a screen edge: a half-off name is not
      // readable, so it waits until pan/zoom brings it whole.
      if (width && (box.x0 < margin || box.x1 > width - margin)) continue;
      if (height && (box.y0 < margin || box.y1 > height - margin)) continue;
      if (obstacles.some((o) => overlaps(box, o, 0))) continue;
      if (keptBoxes.some((b) => overlaps(box, b, pad))) continue;
      kept.push({ ...c, x, y });
      keptBoxes.push(box);
      break;
    }
  }
  return kept;
}

// --- Layout -------------------------------------------------------
// All px, CSS pixels, safe-area added by the component on top
// of headerTop/searchTop/riskTop. Boxes are {x0,y0,x1,y1} so
// tests can prove pairwise non-overlap at phone sizes.
export function masterWorldLayout(width, height, opts = {}) {
  const w = Math.max(280, width || 390);
  const h = Math.max(320, height || 844);
  const panelMinimized = !!opts.panelMinimized;
  const edge = 12;
  // Header: title + one short line; search directly under it.
  const headerTop = 8;
  const headerH = 52;
  const searchTop = headerTop + headerH + 8; // 68
  const searchH = 42;
  const searchW = Math.min(400, w - 32);
  const search = {
    x0: (w - searchW) / 2, x1: (w + searchW) / 2,
    y0: searchTop, y1: searchTop + searchH,
  };
  // Bottom info panel: capped height, text scrolls inside it.
  // Minimized it is gone entirely — one INFO orb (plus ENTER
  // when a place is picked) in the bottom-left corner.
  const panelMaxH = Math.round(clamp(h * 0.22, 118, 190));
  const panel = panelMinimized
    ? { x0: edge, x1: edge + 48, y0: h - edge - 64, y1: h - edge }
    : { x0: edge, x1: w - edge, y0: h - edge - panelMaxH, y1: h - edge };
  // Orb columns sit ABOVE the panel's tallest possible top
  // (or above the minimized INFO/ENTER row), never under it.
  const columnBottom = panelMinimized
    ? edge + 64 + 12
    : edge + panelMaxH + 14;
  // Left continent column: 8 plain circle orbs. On short
  // screens they fold to two columns of four instead of
  // climbing into the search bar.
  const continentOrb = 40;
  const continentGap = 4;
  const oneColH = 8 * continentOrb + 7 * continentGap; // 348
  const roomAbovePanel = h - columnBottom - (search.y1 + 10);
  const continentCols = oneColH <= roomAbovePanel ? 1 : 2;
  const continentRows = Math.ceil(8 / continentCols);
  const continentW = continentCols * continentOrb
    + (continentCols - 1) * continentGap;
  const continentH = continentRows * continentOrb
    + (continentRows - 1) * continentGap;
  const continentColumn = {
    x0: edge, x1: edge + continentW,
    y0: h - columnBottom - continentH, y1: h - columnBottom,
  };
  // Right column: STREET + Omega bookmarks + SAVE + the two
  // travel-mode orbs. Sizes shrink on short screens so the
  // column still clears the RISK orb above it.
  const riskOrb = 56;
  const risk = {
    x0: w - edge - riskOrb, x1: w - edge,
    y0: search.y1 + 10, y1: search.y1 + 10 + riskOrb,
  };
  const rightRoom = h - columnBottom - (risk.y1 + 10);
  // Natural heights: 56+56+56+64+64 + 4 gaps of 8 = 328.
  const rightScale = clamp(rightRoom / 328, 0.66, 1);
  const rightOrb = Math.floor(56 * rightScale); // STREET/Omega/SAVE
  const modeOrb = Math.floor(64 * rightScale); // FREE ROAM/NAVIGATION
  const rightGap = 8;
  const rightH = 3 * rightOrb + 2 * modeOrb + 4 * rightGap;
  const rightColumn = {
    x0: w - edge - modeOrb, x1: w - edge,
    y0: h - columnBottom - rightH, y1: h - columnBottom,
  };
  // Search results are a transient overlay: while they are
  // open the component hides the orb columns and RISK orb, so
  // results never cover a control (see MasterWorld.jsx).
  return {
    width: w, height: h, edge, panelMinimized,
    headerTop, headerH, searchTop, searchH, search,
    panelMaxH, panel, columnBottom,
    continentOrb, continentGap, continentCols, continentColumn,
    riskOrb, risk, rightOrb, modeOrb, rightGap, rightColumn,
    // Canvas-label obstacles: names never draw under the
    // header/search or under the bottom panel/minimized row.
    labelObstacles: [
      { x0: 0, x1: w, y0: 0, y1: search.y1 + 4 },
      { x0: 0, x1: w, y0: panel.y0 - 4, y1: h },
    ],
  };
}

// --- Transparent blue star wrap -----------------------------------
export const BLUE_STAR_WRAP = Object.freeze({
  // Translucent: the actual flag beneath stays clearly visible.
  wash: 'rgba(37,99,235,0.14)',
  star: 'rgba(147,197,253,0.5)',
  starRadius: 7,
  minShapePx: 30, // smaller shapes: wash only, no star clutter
  maxStars: 220, // per shape, so drag redraws stay cheap
  label: 'Transparent blue star wrap over the flag — flag visible beneath',
});

// One five-pointed star polygon centred at (cx, cy).
export function starPoints(cx, cy, radius) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

// Star centres for a shape's pixel bbox {x0,y0,x1,y1}: a
// staggered grid aligned to screen coordinates, so the wrap
// reads as one continuous field across shared borders. Empty
// when the shape is too small to wear stars legibly.
export function starWrapCentres(bbox) {
  if (!bbox) return [];
  const w = bbox.x1 - bbox.x0;
  const h = bbox.y1 - bbox.y0;
  if (w < BLUE_STAR_WRAP.minShapePx || h < BLUE_STAR_WRAP.minShapePx) {
    return [];
  }
  const spacing = Math.max(42,
    Math.sqrt((w * h) / BLUE_STAR_WRAP.maxStars));
  const centres = [];
  let row = 0;
  for (let y = Math.floor(bbox.y0 / spacing) * spacing + spacing / 2;
    y < bbox.y1; y += spacing, row++) {
    const offset = row % 2 ? spacing / 2 : 0;
    for (let x = Math.floor(bbox.x0 / spacing) * spacing
      + spacing / 2 + offset; x < bbox.x1; x += spacing) {
      if (x > bbox.x0 && y > bbox.y0) centres.push([x, y]);
      if (centres.length >= BLUE_STAR_WRAP.maxStars) return centres;
    }
  }
  return centres;
}
