// lib/sentinels/enforcement.js — how the Sentinels fold into ARES.
//
// THE CHAIN, plainly:
//   Sentinels (people) WATCH and REPORT — patrols, sightings, standing.
//   The soul population control system COUNTS — five stars (500 kills,
//   half the souls ascend) and Omega Fury (40 kills in 10 minutes).
//   ARES ENFORCES — at Omega Fury the murder drones (dreadnought agent,
//   lib/soul-control/dispatch.js) kill the user, who wakes at the Lake
//   of Fire. Fury clears only on that kill.
//
// The heat symbol is the Five Stars display (components/soul-control/
// FiveStars.js): gold omega + five stars filling with kills; at fury
// the omega turns red and burns. There is no kill cam — the drones
// are the consequence, not a camera.
//
// HONEST LIMITS: this module only READS the device-local soul-control
// state. It never dispatches, never kills, never writes ARES state.
// Sentinel reports are device-local; feeding them to ARES server-side
// is staged until the ARES command path + SQL are live (dispatch.js
// documents that limit). The in-world fury kill already runs from
// Blade Runner itself.

import { loadSoulControlState, starsFor, furyFor } from '../soul-control/population.js';
import { FURY_THRESHOLD, KILLS_TO_FILL_STARS } from '../soul-control/constants.js';

export const ENFORCEMENT_CHAIN = Object.freeze([
  { id: 'watch', who: 'Sentinels', does: 'Watch the gates and streets. Report zombies, threats, travellers.' },
  { id: 'count', who: 'Soul population control', does: 'Counts every kill. Five stars fill at 500; Omega Fury trips at 40 kills in 10 minutes.' },
  { id: 'enforce', who: 'ARES', does: 'At Omega Fury, ARES murder drones kill the user. They wake at the Lake of Fire.' },
]);

/** Plain reading of this device's heat, for the Sentinels page. */
export function heatStatus(state, nowMs = Date.now()) {
  const st = state || loadSoulControlState();
  const stars = starsFor(st);
  const fury = furyFor(st, nowMs);
  return {
    filledStars: stars.filledStars,
    killsIntoCycle: stars.cycleKills ?? null,
    killsToFill: stars.killsToFill,
    killsToFillStars: KILLS_TO_FILL_STARS,
    windowCount: fury.windowCount,
    furyThreshold: FURY_THRESHOLD,
    furyActive: fury.active === true,
    plain: fury.active
      ? 'Omega Fury is active on this device. ARES enforcement is the consequence — murder drones, then the Lake of Fire.'
      : `Heat on this device: ${fury.windowCount} of ${FURY_THRESHOLD} kills in the last 10 minutes. ` +
        `${stars.filledStars} of 5 stars lit.`,
  };
}
