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

/** Miss endpoint in Blade Runner yaw convention (forward -sin,-cos),
 *  from the barrel/bow tip of the fired weapon class. */
export function combatShotEndpoint(player, rangeM, weaponClass) {
  return coreShotEndpoint(player, rangeM, forwardForYaw(player ? player.yaw : 0), weaponClass);
}

/** Saber guard in Blade Runner yaw convention. */
export function saberGuardBlocks(args) {
  return coreSaberGuardBlocks({
    ...args,
    forward: forwardForYaw(args && args.player ? args.player.yaw : 0),
  });
}

/**
 * Compass deconfliction (Dec 15; reworked Dec 28 2026 — labels
 * overlap fix + Umbrella findable): marker LABELS never overlap.
 * Instead of dropping colliding markers (which could hide the
 * Umbrella pin Merlin asked to always find), labels are spread
 * apart on the strip: sorted by bearing position, each label is
 * shifted the minimum needed to keep `minGapFrac` from its
 * neighbour, then the whole row is clamped inside the strip.
 * Pins move a few px off true bearing only when crowded. Only if
 * more markers are on-strip than can physically fit are the
 * lowest-priority ones dropped — Umbrella first kept, then
 * buildings, then city diamonds, nearer over farther.
 * Input/output: compassMarkers() rows (xFrac 0..1); output rows
 * carry labelXFrac (where the pin+label render). `minGapFrac` is
 * the widest label (UMBRELLA/BRADBURY at 9 px) as a strip
 * fraction on the 390 px phone strip.
 */
export function deconflictCompassMarkers(markers, minGapFrac = 0.15) {
  const visible = (Array.isArray(markers) ? markers : [])
    .filter((m) => m && !m.offscreen && Number.isFinite(m.xFrac));
  const priority = (m) => (m.kind === 'umbrella' ? 0 : m.kind === 'building' ? 1 : 2);
  const half = minGapFrac / 2;
  const maxFit = Math.max(1, Math.floor((1 - minGapFrac) / minGapFrac) + 1);
  let kept = visible;
  if (visible.length > maxFit) {
    kept = [...visible]
      .sort((a, b) => priority(a) - priority(b) || (a.distanceM || 0) - (b.distanceM || 0))
      .slice(0, maxFit);
  }
  const sorted = [...kept].sort((a, b) => a.xFrac - b.xFrac);
  const xs = sorted.map((m) => Math.max(half, Math.min(1 - half, m.xFrac)));
  for (let i = 1; i < xs.length; i++) {
    if (xs[i] - xs[i - 1] < minGapFrac) xs[i] = xs[i - 1] + minGapFrac;
  }
  if (xs.length && xs[xs.length - 1] > 1 - half) {
    xs[xs.length - 1] = 1 - half;
    for (let i = xs.length - 2; i >= 0; i--) {
      if (xs[i + 1] - xs[i] < minGapFrac) xs[i] = xs[i + 1] - minGapFrac;
    }
  }
  return sorted.map((m, i) => ({ ...m, labelXFrac: xs[i] }));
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
