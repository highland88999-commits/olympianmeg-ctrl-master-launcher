// tests/soul-population-control.test.mjs
// SOUL POPULATION CONTROL (Blade Runner round, soul part, Dec 6,
// 2026). Numbers from
// ~/workspace/your_files/omega-fury-heat-system-numbers.md
// (Muse's numbers, for Merlin's correction).
// Run: node --test tests/soul-population-control.test.mjs
//
// Covers: star fill math (100/star, 500 total, refill), fury
// threshold (40/10min, no decay, clears only on murder-drone
// kill), ascension split (half ascend), heaven payout math (10
// min of mine output per resource), daily cap 20% + midnight
// reset + minimum-one rule, final removal (no return to the Land
// of the Dead), the recordSoulArrival hook (kills counted,
// user-deaths skipped, duplicates counted once), the murder-drone
// dispatch (existing ARES command path first, local lake-landing
// fallback), and the Five Stars / Ascended UI.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  STAR_COUNT,
  KILLS_PER_STAR,
  KILLS_TO_FILL_STARS,
  FURY_WINDOW_MS,
  FURY_THRESHOLD,
  HEAVEN_PAYOUT_MINUTES,
  HEAVEN_DAILY_CAP_FRACTION,
} from '../lib/soul-control/constants.js';
import {
  emptySoulControlState,
  localDayString,
  starsFor,
  furyWindowCount,
  furyFor,
  recordKill,
  clearFuryOnDroneKill,
  heavenPayoutForRates,
  heavenDailyCap,
  heavenDayFor,
  recordHeavenKill,
  loadSoulControlState,
  saveSoulControlState,
  recordKillForArrival,
} from '../lib/soul-control/population.js';
import {
  heavenPayoutRates,
  heavenPayoutYields,
} from '../lib/soul-control/mars2-rates.js';
import {
  buildFuryOrder,
  dispatchMurderDrones,
  LAKE_LANDING_KEY,
  LAKE_OF_FIRE_ROUTE,
} from '../lib/soul-control/dispatch.js';
import { recordSoulArrival, createWanderingSoul } from '../lib/land-of-the-dead/souls.js';
import { FiveStars } from '../components/soul-control/FiveStars.js';
import { AscendedSouls } from '../components/soul-control/AscendedSouls.js';

// A fake localStorage-shaped store for the persistence tests.
function fakeStore() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    _data: data,
  };
}

// Kill `n` creatures at `at` (one per second apart, so they all
// sit inside one 10-minute fury window unless told otherwise).
function killMany(state, n, at, stepMs = 1000) {
  let st = state;
  let lastEvent = null;
  for (let i = 0; i < n; i++) {
    const soul = createWanderingSoul({
      kind: 'creature', name: `Victim ${i}`, origin: 'earth-2', diedAt: at + i * stepMs,
    });
    const res = recordKill(st, { soul, at: at + i * stepMs });
    st = res.state;
    lastEvent = res.event;
  }
  return { state: st, lastEvent };
}

const T0 = Date.UTC(2026, 11, 6, 12, 0, 0); // a fixed noon, user-local math uses the VM zone

describe('constants — the numbers Merlin was told', () => {
  it('five stars, 100 kills per star, 500 to fill', () => {
    assert.equal(STAR_COUNT, 5);
    assert.equal(KILLS_PER_STAR, 100);
    assert.equal(KILLS_TO_FILL_STARS, 500);
  });
  it('fury is 40 kills in 10 minutes', () => {
    assert.equal(FURY_THRESHOLD, 40);
    assert.equal(FURY_WINDOW_MS, 10 * 60 * 1000);
  });
  it('heaven pays 10 minutes of mine output, cap 20% of the day', () => {
    assert.equal(HEAVEN_PAYOUT_MINUTES, 10);
    assert.equal(HEAVEN_DAILY_CAP_FRACTION, 0.2);
  });
});

describe('the five stars — star fill math', () => {
  it('starts empty: 0 stars, 100 kills to the first star', () => {
    const s = starsFor(emptySoulControlState());
    assert.equal(s.filledStars, 0);
    assert.equal(s.killsIntoStar, 0);
    assert.equal(s.killsToNextStar, 100);
    assert.equal(s.killsToFill, 500);
  });
  it('99 kills light no star; the 100th lights the first', () => {
    const { state: s99 } = killMany(emptySoulControlState(), 99, T0);
    assert.equal(starsFor(s99).filledStars, 0);
    assert.equal(starsFor(s99).killsIntoStar, 99);
    const { state: s100 } = killMany(emptySoulControlState(), 100, T0);
    assert.equal(starsFor(s100).filledStars, 1);
    assert.equal(starsFor(s100).killsIntoStar, 0);
  });
  it('250 kills light two stars and leave 50 into the third', () => {
    const { state } = killMany(emptySoulControlState(), 250, T0);
    const s = starsFor(state);
    assert.equal(s.filledStars, 2);
    assert.equal(s.killsIntoStar, 50);
    assert.equal(s.killsToNextStar, 50);
  });
  it('the 500th kill fills all five stars and fires the valve', () => {
    const { state, lastEvent } = killMany(emptySoulControlState(), 500, T0);
    assert.equal(lastEvent.starsFilled, true);
    assert.equal(starsFor(state).filledStars, 0); // cycle refilled
    assert.equal(starsFor(state).cycleKills, 0);
    assert.equal(starsFor(state).totalKills, 500);
    assert.equal(state.ascensionCount, 1);
  });
  it('stars refill after firing: the cycle repeats every 500 kills', () => {
    const { state: s500 } = killMany(emptySoulControlState(), 500, T0);
    const { state: s999, lastEvent: e999 } = killMany(s500, 499, T0 + 600000);
    assert.equal(e999.starsFilled, false);
    assert.equal(starsFor(s999).filledStars, 4);
    const { state: s1000, lastEvent: e1000 } = killMany(s999, 1, T0 + 600000 + 499000);
    assert.equal(e1000.starsFilled, true);
    assert.equal(s1000.ascensionCount, 2);
    assert.equal(s1000.ascended.length, 500);
  });
});

describe('ascension — half ascend, half stay', () => {
  it('at 500 kills exactly 250 ascend and 250 stay wandering', () => {
    const { state, lastEvent } = killMany(emptySoulControlState(), 500, T0);
    assert.equal(lastEvent.ascended.length, 250);
    assert.equal(state.ascended.length, 250);
    assert.equal(state.cycleKills.length, 0);
    // The ascended carry their personality (name/kind/origin).
    assert.equal(lastEvent.ascended[0].name, 'Victim 0');
    assert.equal(lastEvent.ascended[0].kind, 'creature');
    assert.equal(lastEvent.ascended[0].origin, 'earth-2');
  });
  it('ascended souls rotate across heaven realms', () => {
    const { state: s500 } = killMany(emptySoulControlState(), 500, T0);
    const firstRealm = s500.ascended[0].heavenRealm;
    assert.ok(['clouds-of-the-blessed', 'golden-city', 'sea-of-glass'].includes(firstRealm));
    const { state: s1000 } = killMany(s500, 500, T0 + 3600000);
    const secondRealm = s1000.ascended[250].heavenRealm;
    assert.notEqual(secondRealm, firstRealm); // next batch, next realm
  });
  it('no ascension before the stars fill', () => {
    const { state } = killMany(emptySoulControlState(), 499, T0);
    assert.equal(state.ascended.length, 0);
    assert.equal(state.ascensionCount, 0);
  });
});

describe('Omega Fury — kill rate', () => {
  it('39 kills in 10 minutes do not trip fury; the 40th does', () => {
    const { state: s39, lastEvent: e39 } = killMany(emptySoulControlState(), 39, T0);
    assert.equal(e39.furyTripped, false);
    assert.equal(furyFor(s39, T0 + 39000).active, false);
    const { state: s40, lastEvent: e40 } = killMany(s39, 1, T0 + 39000);
    assert.equal(e40.furyTripped, true);
    assert.equal(furyFor(s40, T0 + 39000).active, true);
    assert.equal(furyFor(s40, T0 + 39000).windowCount, 40);
  });
  it('kills spread wider than 10 minutes do not trip fury', () => {
    // 40 kills, one a minute apart — never 40 inside any 10 minutes.
    let st = emptySoulControlState();
    let tripped = false;
    for (let i = 0; i < 40; i++) {
      const soul = createWanderingSoul({ kind: 'creature', name: `Slow ${i}`, origin: 'earth-2', diedAt: T0 + i * 60000 });
      const res = recordKill(st, { soul, at: T0 + i * 60000 });
      st = res.state;
      if (res.event.furyTripped) tripped = true;
    }
    assert.equal(tripped, false);
    assert.equal(furyWindowCount(st, T0 + 39 * 60000), 10); // only the trailing window counts
  });
  it('the meter does NOT decay: fury stays latched hours later', () => {
    const { state } = killMany(emptySoulControlState(), 40, T0);
    assert.equal(furyFor(state, T0).active, true);
    // Six hours later, no kills since — still active. Only the
    // murder drones clear it.
    assert.equal(furyFor(state, T0 + 6 * 60 * 60 * 1000).active, true);
    assert.equal(furyFor(state, T0 + 6 * 60 * 60 * 1000).windowCount, 0);
  });
  it('fury clears ONLY when the murder drones kill the user', () => {
    const { state } = killMany(emptySoulControlState(), 40, T0);
    const { state: cleared, wasActive } = clearFuryOnDroneKill(state, { at: T0 + 1000 });
    assert.equal(wasActive, true);
    assert.equal(furyFor(cleared, T0 + 1000).active, false);
    assert.equal(furyFor(cleared, T0 + 1000).trippedAt, null);
    // Clearing a calm state reports it was not active.
    const second = clearFuryOnDroneKill(cleared, { at: T0 + 2000 });
    assert.equal(second.wasActive, false);
  });
  it('fury is independent of the stars: a burst trips fury long before 500', () => {
    const { state, lastEvent } = killMany(emptySoulControlState(), 40, T0);
    assert.equal(lastEvent.furyTripped, true);
    assert.equal(lastEvent.starsFilled, false);
    assert.equal(starsFor(state).filledStars, 0);
  });
});

describe('heaven kills — payout math', () => {
  it('pays 10 minutes of mine output per resource, each at its own rate', () => {
    const payout = heavenPayoutForRates({ 'iron-ore': 2, silicon: 5, 'titanium-ore': 10, 'water-ice': 0 });
    assert.deepEqual(payout.perResource, { 'iron-ore': 20, silicon: 50, 'titanium-ore': 100, 'water-ice': 0 });
    assert.deepEqual(payout.yields, [
      { id: 'iron-ore', qty: 20 },
      { id: 'silicon', qty: 50 },
      { id: 'titanium-ore', qty: 100 },
    ]);
  });
  it('floors fractional output to whole units', () => {
    const payout = heavenPayoutForRates({ 'iron-ore': 0.15, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 });
    assert.equal(payout.perResource['iron-ore'], 1);
  });
  it('no mines, no payout', () => {
    const payout = heavenPayoutForRates({});
    assert.deepEqual(payout.perResource, { 'iron-ore': 0, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 });
    assert.deepEqual(payout.yields, []);
  });
  it('rates come from a real build state: tier-1 mine pays 2/min', () => {
    const buildState = {
      buildings: [
        { kind: 'mine', tier: 1, crew: 0, plotId: 'mine-iron-ore-1' },
        { kind: 'mine', tier: 2, crew: 3, plotId: 'mine-silicon-1' },
      ],
    };
    // Tier 1: 2/min. Tier 2 + 3 crew: 5 + 3 = 8/min.
    const rates = heavenPayoutRates(buildState);
    assert.equal(rates['iron-ore'], 2);
    assert.equal(rates.silicon, 8);
    const { perResource } = heavenPayoutYields(buildState);
    assert.equal(perResource['iron-ore'], 20);
    assert.equal(perResource.silicon, 80);
  });
  it('a rich vein doubles the mine rate; a dual vein pays its second resource at 1/min', () => {
    const buildState = {
      buildings: [
        { kind: 'mine', tier: 1, crew: 0, plotId: 'mine-iron-ore-1', vein: { kind: 'rich', secondaryId: null } },
        { kind: 'mine', tier: 1, crew: 0, plotId: 'mine-silicon-1', vein: { kind: 'dual', secondaryId: 'titanium-ore' } },
      ],
    };
    const rates = heavenPayoutRates(buildState);
    assert.equal(rates['iron-ore'], 4); // rich x2
    assert.equal(rates.silicon, 2);
    assert.equal(rates['titanium-ore'], 1); // dual second resource
  });
});

describe('heaven kills — daily cap, midnight reset, minimum one', () => {
  it('cap is 20% of the day kill volume', () => {
    assert.equal(heavenDailyCap(10), 2);
    assert.equal(heavenDailyCap(100), 20);
    assert.equal(heavenDailyCap(25), 5);
  });
  it('minimum one paying heaven kill per day even when 20% rounds to zero', () => {
    assert.equal(heavenDailyCap(0), 1);
    assert.equal(heavenDailyCap(3), 1); // floor(0.6) = 0 -> 1
    assert.equal(heavenDailyCap(4), 1); // floor(0.8) = 0 -> 1
    assert.equal(heavenDailyCap(5), 1); // floor(1.0) = 1
  });
  it('paying heaven kills stop at the cap within a day', () => {
    // 10 kills today -> cap 2.
    const { state: killed } = killMany(emptySoulControlState(), 10, T0);
    const rates = { 'iron-ore': 2, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 };
    const first = recordHeavenKill(killed, { soulId: 'soul-a', ratesByResource: rates, at: T0 + 10000 });
    assert.equal(first.paid, true);
    assert.equal(first.payout.perResource['iron-ore'], 20);
    const second = recordHeavenKill(first.state, { soulId: 'soul-b', ratesByResource: rates, at: T0 + 11000 });
    assert.equal(second.paid, true);
    const third = recordHeavenKill(second.state, { soulId: 'soul-c', ratesByResource: rates, at: T0 + 12000 });
    assert.equal(third.paid, false);
    assert.equal(third.reason, 'daily-cap');
    assert.equal(third.payout, null);
  });
  it('the cap resets at midnight user time', () => {
    const { state: killed } = killMany(emptySoulControlState(), 10, T0);
    const rates = { 'iron-ore': 2, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 };
    const first = recordHeavenKill(killed, { soulId: 'soul-a', ratesByResource: rates, at: T0 + 10000 });
    const second = recordHeavenKill(first.state, { soulId: 'soul-b', ratesByResource: rates, at: T0 + 11000 });
    assert.equal(second.paid, true);
    // Next local day: the counter restarts (cap counts the new day).
    const nextDay = T0 + 24 * 60 * 60 * 1000;
    assert.notEqual(localDayString(nextDay), localDayString(T0));
    const dayInfo = heavenDayFor(second.state, nextDay);
    assert.equal(dayInfo.paidToday, 0);
    const third = recordHeavenKill(second.state, { soulId: 'soul-c', ratesByResource: rates, at: nextDay });
    assert.equal(third.paid, true); // minimum one, even with 0 kills that day
  });
});

describe('heaven kills — final removal', () => {
  it('a paid heaven kill consumes the soul: it leaves the ascended roster', () => {
    const { state: s500 } = killMany(emptySoulControlState(), 500, T0);
    const victim = s500.ascended[0];
    assert.equal(s500.ascended.length, 250);
    const res = recordHeavenKill(s500, {
      soulId: victim.soulId,
      ratesByResource: { 'iron-ore': 2, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 },
      at: T0 + 600000,
    });
    assert.equal(res.paid, true);
    assert.equal(res.consumed, true);
    assert.equal(res.state.ascended.length, 249);
    assert.equal(res.state.ascended.some((a) => a.soulId === victim.soulId), false);
    // It does NOT return to the Land of the Dead: it is not
    // re-recorded anywhere — not in the cycle, not in the roster.
    assert.equal(res.state.cycleKills.some((k) => k.soulId === victim.soulId), false);
  });
  it('a heaven kill over the daily cap does NOT consume the soul', () => {
    const { state: killed } = killMany(emptySoulControlState(), 10, T0);
    const rates = { 'iron-ore': 0, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 };
    const s1 = recordHeavenKill(killed, { soulId: 'x', ratesByResource: rates, at: T0 + 10000 }).state;
    const s2 = recordHeavenKill(s1, { soulId: 'y', ratesByResource: rates, at: T0 + 11000 }).state;
    const over = recordHeavenKill(s2, { soulId: 'z', ratesByResource: rates, at: T0 + 12000 });
    assert.equal(over.paid, false);
    assert.equal(over.consumed, false);
  });
});

describe('the hook — recordSoulArrival counts kills', () => {
  it('a monster arrival counts as a kill (device-local, no server)', () => {
    const store = fakeStore();
    const event = recordKillForArrival(
      createWanderingSoul({ kind: 'monster', name: 'Stormwing', origin: 'jupiter-2', diedAt: T0 }),
      { at: T0, store },
    );
    assert.equal(event.counted, true);
    const loaded = loadSoulControlState(store);
    assert.equal(loaded.totalKills, 1);
    assert.equal(loaded.cycleKills.length, 1);
  });
  it('a user death is NOT a kill', () => {
    const store = fakeStore();
    const event = recordKillForArrival(
      createWanderingSoul({ kind: 'user', name: 'A fallen traveller', origin: 'hollow-earth', diedAt: T0 }),
      { at: T0, store },
    );
    assert.equal(event.counted, false);
    assert.equal(loadSoulControlState(store).totalKills, 0);
  });
  it('the same death reported twice counts once', () => {
    const store = fakeStore();
    const soul = createWanderingSoul({ kind: 'boss', name: 'Korus', origin: 'hollow-earth', diedAt: T0 });
    assert.equal(recordKillForArrival(soul, { at: T0, store }).counted, true);
    assert.equal(recordKillForArrival(soul, { at: T0 + 5000, store }).counted, false);
    assert.equal(loadSoulControlState(store).totalKills, 1);
  });
  it('recordSoulArrival itself still records the arrival (ledger untouched)', () => {
    // The hook runs inside recordSoulArrival; the arrival path
    // keeps its own behaviour — here in node (no localStorage)
    // the arrival is built and returned, never thrown.
    const soul = recordSoulArrival({ kind: 'monster', name: 'Volta', origin: 'hollow-earth', diedAt: T0 });
    assert.equal(soul.kind, 'monster');
    assert.equal(soul.name, 'Volta');
    assert.equal(soul.state, 'wandering');
  });
  it('persistence round-trips through load/save', () => {
    const store = fakeStore();
    const { state } = killMany(emptySoulControlState(), 150, T0);
    assert.equal(saveSoulControlState(state, store), true);
    const loaded = loadSoulControlState(store);
    assert.equal(loaded.totalKills, 150);
    assert.equal(starsFor(loaded).filledStars, 1);
    assert.equal(starsFor(loaded).killsIntoStar, 50);
  });
});

describe('murder-drone dispatch', () => {
  it('builds a Dreadnought order for the existing ARES command path', () => {
    const order = buildFuryOrder({ origin: 'earth-2', trippedAt: T0, killCount: 40 });
    assert.equal(order.agentId, 'dreadnought');
    assert.match(order.direction, /Omega Fury/);
    assert.match(order.direction, /40 in 10 minutes/);
    assert.match(order.direction, /Lake of Fire/);
    assert.equal(order.inputs.fury, 'omega');
    assert.equal(order.inputs.killsInWindow, 40);
  });
  it('dispatches via /api/ares/command when the path answers', async () => {
    const seen = [];
    const fetchImpl = async (url, opts) => {
      seen.push({ url, body: JSON.parse(opts.body) });
      return { ok: true, status: 200, json: async () => ({ id: 'task-1' }) };
    };
    const { state } = killMany(emptySoulControlState(), 40, T0);
    const store = fakeStore();
    const { state: cleared, outcome } = await dispatchMurderDrones(state, {
      origin: 'earth-2', trippedAt: T0, killCount: 40, fetchImpl, store,
    });
    assert.equal(outcome.via, 'ares-command');
    assert.equal(outcome.ares.ok, true);
    assert.equal(outcome.ares.taskId, 'task-1');
    assert.equal(seen[0].url, '/api/ares/command');
    assert.equal(seen[0].body.agentId, 'dreadnought');
    assert.equal(outcome.lakeLanding, true);
    assert.equal(outcome.travelTo, LAKE_OF_FIRE_ROUTE);
    assert.equal(outcome.wasFuryActive, true);
    assert.equal(furyFor(cleared).active, false); // the drone kill cleared fury
    assert.equal(store.getItem(LAKE_LANDING_KEY) !== null, true);
  });
  it('falls back to the local lake-landing kill when ARES is unreachable', async () => {
    const fetchImpl = async () => { throw new Error('down'); };
    const { state } = killMany(emptySoulControlState(), 40, T0);
    const store = fakeStore();
    const { state: cleared, outcome } = await dispatchMurderDrones(state, {
      origin: 'earth-2', trippedAt: T0, killCount: 40, fetchImpl, store,
    });
    assert.equal(outcome.via, 'local-only');
    assert.equal(outcome.ares.reason, 'unreachable');
    assert.equal(outcome.killed, true);
    assert.equal(outcome.lakeLanding, true);
    assert.equal(outcome.travelTo, '/hell');
    assert.equal(furyFor(cleared).active, false);
  });
  it('falls back to local when the ARES route answers 503 (table staged, not run)', async () => {
    const fetchImpl = async () => ({
      ok: false, status: 503, json: async () => ({ reason: 'souls_setup_required' }),
    });
    const { state } = killMany(emptySoulControlState(), 40, T0);
    const { outcome } = await dispatchMurderDrones(state, { fetchImpl, store: fakeStore() });
    assert.equal(outcome.via, 'local-only');
    assert.equal(outcome.ares.status, 503);
    assert.equal(outcome.killed, true);
  });
});

describe('UI — FiveStars follows the reference video', () => {
  it('renders the black disc, gold omega, red bars, five stars, and captions', () => {
    const html = renderToStaticMarkup(React.createElement(FiveStars, { state: emptySoulControlState() }));
    assert.match(html, /Land of the dead/);
    assert.match(html, /Soul population control system/);
    assert.match(html, /soul-disc/);
    assert.match(html, /soul-red-bars/);
    assert.match(html, /Ω/);
    assert.equal((html.match(/class="soul-star"/g) || []).length, 5);
    assert.equal((html.match(/class="soul-star lit"/g) || []).length, 0);
  });
  it('lights the stars gold one by one as kills fill them', () => {
    const { state: s250 } = killMany(emptySoulControlState(), 250, T0);
    const html = renderToStaticMarkup(React.createElement(FiveStars, { state: s250, nowMs: T0 + 250000 }));
    assert.equal((html.match(/class="soul-star lit"/g) || []).length, 2);
    assert.match(html, /250 kills into this cycle/);
  });
  it('flares the gold ring when all five stars fill, then settles', () => {
    // The 500th kill lands at T0 + 499000; the ring flares for
    // 30 s after the firing, then settles back to plain gold.
    const { state: s500 } = killMany(emptySoulControlState(), 500, T0);
    assert.equal(s500.lastAscensionAt, T0 + 499000);
    const htmlFlaring = renderToStaticMarkup(React.createElement(FiveStars, { state: s500, nowMs: T0 + 499000 }));
    assert.match(htmlFlaring, /soul-ring flare/);
    const htmlSettled = renderToStaticMarkup(React.createElement(FiveStars, { state: s500, nowMs: T0 + 499000 + 60000 }));
    assert.doesNotMatch(htmlSettled, /soul-ring flare/);
    // 499 kills: four stars lit, no flare.
    const at499 = killMany(emptySoulControlState(), 499, T0).state;
    const html499 = renderToStaticMarkup(React.createElement(FiveStars, { state: at499, nowMs: T0 + 499000 }));
    assert.equal((html499.match(/class="soul-star lit"/g) || []).length, 4);
    assert.doesNotMatch(html499, /soul-ring flare/);
  });
  it('turns the omega RED and burning at Omega Fury', () => {
    const { state } = killMany(emptySoulControlState(), 40, T0);
    const html = renderToStaticMarkup(React.createElement(FiveStars, { state, nowMs: T0 + 40000 }));
    assert.match(html, /soul-omega burning/);
    assert.match(html, /OMEGA FURY/);
    const calm = renderToStaticMarkup(React.createElement(FiveStars, { state: emptySoulControlState() }));
    assert.doesNotMatch(calm, /soul-omega burning/);
  });
  it('controls are plain circle orbs, not rectangles', () => {
    let tapped = 0;
    const html = renderToStaticMarkup(React.createElement(FiveStars, {
      state: emptySoulControlState(),
      onViewAscended: () => { tapped += 1; },
      onDismiss: () => { tapped += 1; },
    }));
    assert.equal((html.match(/class="soul-orb"/g) || []).length, 2);
    assert.equal(tapped, 0); // render does not fire callbacks
  });
});

describe('UI — AscendedSouls shows the blue light ashes', () => {
  it('renders one blue mote per ascended soul, with its heaven realm', () => {
    const { state: s500 } = killMany(emptySoulControlState(), 500, T0);
    const html = renderToStaticMarkup(React.createElement(AscendedSouls, { ascended: s500.ascended }));
    assert.equal((html.match(/class="soul-ascended-mote"/g) || []).length, 250);
    assert.match(html, /250 souls ascended/);
    assert.match(html, /Victim 0/);
  });
  it('is honest when nothing has ascended yet', () => {
    const html = renderToStaticMarkup(React.createElement(AscendedSouls, { ascended: [] }));
    assert.match(html, /No soul has ascended yet/);
    assert.equal((html.match(/class="soul-ascended-mote"/g) || []).length, 0);
  });
});
