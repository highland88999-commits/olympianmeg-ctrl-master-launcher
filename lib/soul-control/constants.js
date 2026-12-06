// lib/soul-control/constants.js
// SOUL POPULATION CONTROL — the numbers (Merlin's word via
// ~/workspace/your_files/omega-fury-heat-system-numbers.md, set by
// Muse Dec 5, 2026, "You set the numbers and tell me what they
// are" — all values are Muse's, for Merlin's correction).
//
// Design point: D = 1,000 active users — the formulas scale with D.
//
// THE FIVE STARS (population control, cumulative kills):
//   5 Land of the Dead realms (H), 1,000,000 souls per realm (M),
//   5,000,000 total capacity. The valve opens at 10% (500,000).
//   X = P x H x M / D = 500 kills to fill the five stars —
//   100 kills per star. The average user fills the stars in 25
//   days (20 kills/day). Stars refill after firing: the cycle
//   repeats every 500 kills.
//   When the stars fill, HALF of that user's killed souls ascend
//   as blue light particle ashes, visible in the Land of the Dead,
//   then roam heaven (rotating realm, same personality, can't
//   hurt anyone).
//
// OMEGA FURY (kill rate):
//   Window W = 10 minutes; fastest sustained legitimate kill rate
//   r = 2/min; safety factor f = 2. Y = f x r x W = 40 kills in
//   10 minutes (4/min sustained). A mass killer at 10/min trips
//   it in 4 minutes. Consequence: ARES murder drones kill the
//   user, who is sent to the Lake of Fire. The meter does NOT
//   decay with time; it clears ONLY when the murder drones kill
//   the user. Fury is rate-based and independent of the stars: a
//   burst killer trips fury before filling the stars; a slow
//   grinder fills the stars without tripping fury.
//
// HEAVEN KILLS (the reward + the final removal):
//   A killed heaven creature pays 10 minutes of the user's total
//   mine output, per resource (all four Mars-2 resources, each at
//   its own rate). Daily cap: paying heaven kills <= 20% of that
//   day's kill volume, reset at midnight user time. Minimum ONE
//   paying heaven kill per day even when 20% rounds to zero.
//   FINAL REMOVAL: the killed heaven soul is consumed — converted
//   into Mars-2 resources. It does NOT return to the Land of the
//   Dead. The ascension is a real exit, not a loop.
//   Honest limit (from the numbers doc): even with the sink, the
//   Land of the Dead still grows at half speed — the valve halves
//   growth, never stops it. The world expanding absorbs the rest.
//
// DEVICE-LOCAL FIRST: all of this state lives on the device
// (localStorage), like Mars-2 mining and the device-local soul
// arrivals. The only server touch is the existing soul-arrivals
// route (app/api/afterlife/soul-arrivals/route.js) through the
// existing recordSoulArrival path. NO new SQL — the balance
// ledger (supabase/souls.sql) is STAGED, NOT run, and this
// module never requires it.

// ── The five stars ──────────────────────────────────────────────
export const STAR_COUNT = 5;
export const KILLS_PER_STAR = 100;
export const KILLS_TO_FILL_STARS = STAR_COUNT * KILLS_PER_STAR; // 500
export const REALM_COUNT = 5;
export const SOULS_PER_REALM = 1000000;
export const TOTAL_SOUL_CAPACITY = REALM_COUNT * SOULS_PER_REALM; // 5,000,000
export const VALVE_OPEN_FRACTION = 0.1; // valve opens at 10% (500,000 souls)
export const ASCENSION_FRACTION = 0.5; // half of the cycle's souls ascend

// ── Omega fury ──────────────────────────────────────────────────
export const FURY_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const FURY_THRESHOLD = 40; // 40 kills in 10 minutes (4/min sustained)

// ── Heaven kills ────────────────────────────────────────────────
export const HEAVEN_PAYOUT_MINUTES = 10; // 10 minutes of mine output, per resource
export const HEAVEN_DAILY_CAP_FRACTION = 0.2; // paying heaven kills <= 20% of the day's kills
export const HEAVEN_DAILY_MINIMUM = 1; // minimum one paying heaven kill per day

// The four Mars-2 mine resources, each paid at its own rate.
export const MARS2_RESOURCE_IDS = Object.freeze([
  'iron-ore',
  'silicon',
  'titanium-ore',
  'water-ice',
]);

// Heaven's roaming grounds — the three areas of the one heaven
// realm (lib/afterlife/operators.js: heaven, route '/heaven').
// Ascended souls rotate across them, one area per ascension
// batch, so no single area holds every ascended soul.
export const HEAVEN_AREAS = Object.freeze([
  Object.freeze({ id: 'clouds-of-the-blessed', name: 'Clouds of the Blessed' }),
  Object.freeze({ id: 'golden-city', name: 'The Golden City' }),
  Object.freeze({ id: 'sea-of-glass', name: 'The Sea of Glass' }),
]);

// Device-local storage key for the whole soul-control state.
export const SOUL_CONTROL_STORAGE_KEY = 'olympus:soul-control:v1';

// How long the gold ring flares after the five stars fill (the
// video's flare beat): 30 seconds from the firing moment.
export const SOUL_RING_FLARE_MS = 30 * 1000;
