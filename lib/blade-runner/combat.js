// lib/blade-runner/combat.js — Blade Runner's seat of the
// universal combat system (lib/combat/core.js, Dec 15, 2026):
// the core re-exported with Blade Runner's yaw-forward wrappers,
// plus the compass deconfliction helpers (this realm's strip).

import { forwardForYaw } from './zombies-runtime.js';
import {
  combatShotEndpoint as coreShotEndpoint,
  saberGuardBlocks as coreSaberGuardBlocks,
} from '../combat/core.js';

export * from '../combat/core.js';

/** Miss endpoint in Blade Runner yaw convention (forward -sin,-cos). */
export function combatShotEndpoint(player, rangeM) {
  return coreShotEndpoint(player, rangeM, forwardForYaw(player ? player.yaw : 0));
}

/** Saber guard in Blade Runner yaw convention. */
export function saberGuardBlocks(args) {
  return coreSaberGuardBlocks({
    ...args,
    forward: forwardForYaw(args && args.player ? args.player.yaw : 0),
  });
}

/**
 * Compass deconfliction (Dec 15): markers whose labels would sit on
 * top of each other on the strip. WALLACE stands at the Gold City
 * centre, so the two pins share a bearing from everywhere — the
 * city diamond yields to the building pin when they collide (the
 * building is the more useful mark), and any other near-collision
 * keeps the nearer target. Input/output: compassMarkers() rows
 * (xFrac 0..1 across the strip). `minGapFrac` is the label width
 * as a strip fraction (derived from the 390 px phone strip).
 */
export function deconflictCompassMarkers(markers, minGapFrac = 0.16) {
  const visible = (Array.isArray(markers) ? markers : []).filter((m) => m && !m.offscreen);
  const priority = (m) => (m.kind === 'building' ? 0 : 1);
  const sorted = [...visible].sort(
    (a, b) => priority(a) - priority(b) || (a.distanceM || 0) - (b.distanceM || 0),
  );
  const kept = [];
  for (const m of sorted) {
    if (kept.some((k) => Math.abs(k.xFrac - m.xFrac) < minGapFrac)) continue;
    kept.push(m);
  }
  return kept.sort((a, b) => a.xFrac - b.xFrac);
}

/**
 * Edge clamp: a marker near the strip edge keeps its whole label
 * on the strip. Returns the clamped xFrac for a label `labelFrac`
 * wide (half on each side of the pin).
 */
export function clampCompassXFrac(xFrac, labelFrac = 0.16) {
  const half = labelFrac / 2;
  return Math.max(half, Math.min(1 - half, xFrac));
}
