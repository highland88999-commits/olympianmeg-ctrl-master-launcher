// lib/mars2/compass.js
// MARS 2 COMPASS math (Merlin, Nov 25, 2026).
//
// Bearings are degrees clockwise from north, where north is world
// -Z (the same -Z the rover model faces and the camera looks down
// in walk mode). A marker's screen position on the strip is its
// bearing relative to the heading, wrapped to [-180, 180].
// Pure, node-safe: no DOM, no React, no THREE.
//
// MINE MARKERS (Merlin, Dec 16, 2026): first-time builders could
// not find the four mining areas, so each area now rides the
// compass as its own marker — a distinct icon and colour per
// resource, its distance on the strip, and edge-clamped with a
// turn arrow when it sits outside the visible window, so a new
// builder always sees which way every mine lies.

/** Wrap degrees to [-180, 180). */
export function wrapDeg(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

/** Bearing from `from` to `to`, degrees clockwise from north (-Z). */
export function bearingBetween(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const rad = Math.atan2(dx, -dz);
  const deg = (rad * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/** A target's bearing relative to the heading: 0 = dead ahead. */
export function relativeBearing(headingDeg, targetBearingDeg) {
  return wrapDeg(targetBearingDeg - headingDeg);
}

/** Straight-line distance in metres. */
export function distanceBetween(from, to) {
  return Math.hypot(to.x - from.x, to.z - from.z);
}

/** Human distance: metres under 1 km, km above. */
export function formatDistance(m) {
  if (!Number.isFinite(m)) return '—';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

/** The 8-point compass label for a bearing. */
export function compassPoint(bearingDeg) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((bearingDeg % 360) + 360) % 360) / 45) % 8;
  return points[idx];
}

/**
 * Markers laid out on the strip: each target gets its bearing from
 * the player, its relative bearing, its distance, and its screen
 * position as a fraction across the visible window (0 = left edge,
 * 1 = right edge). Targets outside the window are flagged offscreen
 * so the strip can hide them — the strip shows halfWidthDeg either
 * side of the heading, and the carousel wraps.
 */
export function compassMarkers({ headingDeg, position, targets, halfWidthDeg = 60 }) {
  return (targets || []).map((t) => {
    const bearing = bearingBetween(position, t);
    const rel = relativeBearing(headingDeg, bearing);
    const dist = distanceBetween(position, t);
    const offscreen = Math.abs(rel) > halfWidthDeg;
    return {
      ...t,
      bearing,
      relativeBearing: rel,
      distanceM: dist,
      distance: formatDistance(dist),
      point: compassPoint(bearing),
      offscreen,
      // 0..1 across the window; 0.5 is dead ahead.
      xFrac: 0.5 + rel / (halfWidthDeg * 2),
    };
  });
}

/**
 * The carousel ticks: every tickDeg degrees of absolute bearing a
 * tick, labelled every labelDeg. Each tick carries its relative
 * bearing so the strip can place it — the strip renders the window
 * around the heading and the ticks wrap with it.
 */
export function compassTicks(headingDeg, halfWidthDeg = 60, tickDeg = 15, labelDeg = 45) {
  const ticks = [];
  const start = Math.floor((headingDeg - halfWidthDeg) / tickDeg) * tickDeg;
  const end = headingDeg + halfWidthDeg;
  for (let b = start; b <= end; b += tickDeg) {
    const rel = relativeBearing(headingDeg, b);
    if (Math.abs(rel) > halfWidthDeg) continue;
    const norm = ((b % 360) + 360) % 360;
    ticks.push({
      bearing: norm,
      relativeBearing: rel,
      xFrac: 0.5 + rel / (halfWidthDeg * 2),
      label: norm % labelDeg === 0 ? compassPoint(norm) : null,
      major: norm % labelDeg === 0,
    });
  }
  return ticks;
}

// ── Mine markers ────────────────────────────────────────────────
// One style per Mars 2 material: icon + short name + colour, all
// distinct from each other and from home green / friend blue, so
// the four areas never read as one another (or as an outpost) at
// a glance. Colours brighten the materials' own hues for the dark
// strip; silicon goes violet because its material grey and
// titanium's slate would be twins on the compass.
export const MINE_MARKER_STYLES = Object.freeze({
  'iron-ore': Object.freeze({ icon: '⛏', short: 'IRON', resource: 'Iron Ore', color: '#ff9a4d' }),
  silicon: Object.freeze({ icon: '◆', short: 'SILICA', resource: 'Silicon', color: '#c792ff' }),
  'titanium-ore': Object.freeze({ icon: '⬡', short: 'TITAN', resource: 'Titanium Ore', color: '#e8edf5' }),
  'water-ice': Object.freeze({ icon: '❄', short: 'ICE', resource: 'Water Ice', color: '#38b6ff' }),
});

/**
 * Compass targets for the mining areas (lib/mars2/build-mode.js
 * miningAreasFor): one target per area, wearing its resource's
 * icon, colour and short name. Unknown materials still get a
 * marker — a mine a builder cannot see is the bug this fixes.
 */
export function mineCompassTargets(areas) {
  return (areas || [])
    .filter((a) => a && Number.isFinite(a.x) && Number.isFinite(a.z))
    .map((a) => {
      const style = MINE_MARKER_STYLES[a.materialId] || { icon: '⛏', short: 'MINE', resource: a.materialId || 'Ore', color: '#ffd24d' };
      return {
        id: `mine-${a.id}`,
        kind: 'mine',
        areaId: a.id,
        materialId: a.materialId,
        label: `${a.name} — ${style.resource} mining area`,
        name: style.short,
        icon: style.icon,
        color: style.color,
        resource: style.resource,
        x: a.x,
        z: a.z,
      };
    });
}

/**
 * Edge clamp: a marker near the strip edge keeps its whole label
 * on the strip. Returns the clamped xFrac for a label `labelFrac`
 * wide (half on each side of the pin).
 */
export function clampCompassXFrac(xFrac, labelFrac = 0.24) {
  const half = labelFrac / 2;
  return Math.max(half, Math.min(1 - half, xFrac));
}

/**
 * Lay markers out for display: in-window markers at their true
 * bearing, mine markers ALWAYS shown — one outside the window
 * clamps to the edge it lies beyond and carries a turn arrow
 * (◀ turn left, ▶ turn right), so all four mining areas point
 * the way even from behind the builder. Home/friend markers keep
 * the old law and hide offscreen. Colliding labels queue apart
 * by minGapFrac instead of stacking (no-overlap law); with more
 * markers than the strip can hold the gap squeezes rather than
 * pushing a label off the edge.
 */
export function compassLabelText(m) {
  if (!m) return '';
  if (m.kind === 'home') return 'HOME';
  if (m.kind === 'mine') return `${m.name} ${m.distance}`;
  return m.name || '';
}

/** Estimated label width as a strip fraction (9 px font on a
 *  ~390 px phone strip, ~5.5 px per character plus padding). */
export function compassLabelFrac(m) {
  const len = compassLabelText(m).length;
  return Math.max(0.1, Math.min(0.26, 0.035 + len * 0.0145));
}

export function layoutCompassMarkers(markers) {
  // Width-aware two-row layout (Merlin, Dec 16: labels overlapped).
  // The old fixed 0.17 gap was narrower than the labels themselves
  // (~0.20), so queued labels sat on each other. Now each label
  // carries its estimated width, markers keep their true bearing
  // where possible, and a label that would collide drops to the
  // second row instead of stacking. Heading (left) and INFO orb
  // (right) zones are reserved.
  const LEFT = 0.15;
  const RIGHT = 0.9;
  const shown = (markers || [])
    .filter((m) => m && (!m.offscreen || m.kind === 'mine'))
    .map((m) => {
      const labelFrac = compassLabelFrac(m);
      return {
        ...m,
        labelFrac,
        labelRow: 0,
        edgeSide: m.offscreen ? (m.relativeBearing < 0 ? 'left' : 'right') : null,
        edgeArrow: m.offscreen ? (m.relativeBearing < 0 ? '◀' : '▶') : null,
        displayXFrac: Math.max(LEFT + labelFrac / 2, Math.min(RIGHT - labelFrac / 2, m.xFrac)),
      };
    })
    .sort((a, b) => a.displayXFrac - b.displayXFrac);
  const rowEnds = [-Infinity, -Infinity];
  for (const m of shown) {
    const half = m.labelFrac / 2;
    let placed = false;
    for (let row = 0; row < 2; row += 1) {
      if (m.displayXFrac - half >= rowEnds[row] + 0.008) {
        m.labelRow = row;
        rowEnds[row] = m.displayXFrac + half;
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Both rows busy here: take the row that frees up first and
      // queue right of it (still inside the reserved bounds).
      const row = rowEnds[0] <= rowEnds[1] ? 0 : 1;
      m.labelRow = row;
      m.displayXFrac = Math.min(RIGHT - half, rowEnds[row] + 0.008 + half);
      rowEnds[row] = m.displayXFrac + half;
    }
  }
  return shown;
}
