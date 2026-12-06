// lib/soul-control/mars2-rates.js
// SOUL POPULATION CONTROL — heaven payout rates from Mars-2 mines
// (Blade Runner round, soul part, Dec 6, 2026).
//
// A killed heaven creature pays 10 minutes of the user's TOTAL
// mine output, per resource — all four Mars-2 resources, each at
// its own rate. This module is the ONLY soul-control file that
// imports the Mars-2 build engine (lib/mars2/build-mode.js):
// population.js stays engine-free so lib/land-of-the-dead/souls.js
// can import it without dragging the Mars terrain + world modules
// into every page that records a soul arrival. Only a caller that
// already holds a Mars-2 build state imports this file.
//
// READ-ONLY: these helpers only read the build state — they never
// modify it, never build, never spend, never collect. The payout
// itself is credited by the caller with walletAdd (same helper
// the Mars-2 page uses), from the yields this module returns.
//
// Rates follow the live mine rules exactly (mineOutputPerMin):
// tier rate + crew, x2 on a rich vein, x2 while boosted. A dual
// vein's second resource pays at its own 1/min (mineSecondary-
// OutputPerMin). A mine with no crew, no vein and no boost pays
// its bare tier rate — 2/min at tier 1, 5 at tier 2, 10 at tier 3.

import {
  mineOutputPerMin,
  mineSecondaryOutputPerMin,
  mineSecondaryMaterialId,
  mineMaterialId,
} from '../mars2/build-mode.js';
import { MARS2_RESOURCE_IDS, HEAVEN_PAYOUT_MINUTES } from './constants.js';

// The material a mine yields, from its plot id alone
// (mine-<material>-<n>) — the fallback when the caller has a
// build state but no plots list. Same shape as the engine's own
// mineMaterialIdFromPlotId (lib/mars2/build-mode.js).
function materialIdFromPlotId(plotId) {
  const m = typeof plotId === 'string'
    ? /^mine-(iron-ore|silicon|titanium-ore|water-ice)-[1-5]$/.exec(plotId)
    : null;
  return m ? m[1] : null;
}

/**
 * Total mine output per minute, per resource, for a build state.
 * Pure given the state: { 'iron-ore': n, silicon: n,
 * 'titanium-ore': n, 'water-ice': n }. Mines that are not mines,
 * or whose material cannot be resolved, contribute nothing.
 * `plots` is the caller's plots list (plotsFor(profile)); when
 * omitted, the plot id is parsed directly.
 */
export function heavenPayoutRates(buildState, plots = null, nowMs = Date.now()) {
  const rates = { 'iron-ore': 0, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 };
  const buildings = (buildState && Array.isArray(buildState.buildings)) ? buildState.buildings : [];
  for (const b of buildings) {
    if (!b || b.kind !== 'mine') continue;
    const matId = (plots ? mineMaterialId(b, plots) : null) || materialIdFromPlotId(b.plotId);
    if (matId && rates[matId] !== undefined) {
      rates[matId] += mineOutputPerMin(b, nowMs);
    }
    const secondaryId = mineSecondaryMaterialId(b);
    if (secondaryId && rates[secondaryId] !== undefined) {
      rates[secondaryId] += mineSecondaryOutputPerMin(b);
    }
  }
  return rates;
}

/**
 * What one heaven kill pays from a build state: 10 minutes of
 * total mine output per resource. Returns { perResource, yields }
 * — perResource has all four ids (0 when the user mines none of
 * it), yields is the walletAdd-shaped [{ id, qty }] list with
 * zero-quantity resources dropped. The caller credits yields
 * with walletAdd; this module never touches the wallet.
 */
export function heavenPayoutYields(buildState, plots = null, nowMs = Date.now()) {
  const rates = heavenPayoutRates(buildState, plots, nowMs);
  const perResource = {};
  const yields = [];
  for (const id of MARS2_RESOURCE_IDS) {
    const qty = Math.floor(Math.max(0, Number(rates[id]) || 0) * HEAVEN_PAYOUT_MINUTES);
    perResource[id] = qty;
    if (qty > 0) yields.push({ id, qty });
  }
  return { perResource, yields };
}
