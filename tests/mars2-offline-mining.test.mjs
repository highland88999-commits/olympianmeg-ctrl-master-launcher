// tests/mars2-offline-mining.test.mjs
// MARS 2 OFFLINE MINING (Merlin, Dec 6, 2026 — "Yes" to sending it
// as a workstream): a mine a user has claimed keeps working while
// they are away, at 1/8th live speed, and NEVER past its cap. The
// cap is per-tier and rises with each upgrade (Merlin's addendum
// the same morning: "The cap increases with each upgrade"), so the
// credit reads the mine's CURRENT tier. Applies to ALL mines —
// every resource (iron-ore, silicon, titanium-ore, water-ice),
// every tier. The credit runs in the client on reopen; claims +
// last-seen timestamps also save to Supabase so a mine claimed on
// one device accrues on another. The same shared helper carries
// to helium mining on Jupiter 1 (spacecraft push) — the helium
// tests below prove it with helium-shaped numbers.
// Run: node --test tests/mars2-offline-mining.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMarsProfile } from '../lib/mars/engine.js';
import { MARS2_SEED } from '../lib/mars2/world.js';
import {
  OFFLINE_RATE_DIVISOR, offlineAccrual, latestLastSeen,
} from '../lib/economy/offline-mining.js';
import {
  plotsFor, miningAreasFor,
  MINE_OUTPUT_PER_MIN, MINE_CAPACITY, CREW_OUTPUT_PER_MIN,
  buildMine, upgradeBuilding, collectBuilding,
  emptyBuildState, sanitizeBuildState,
  loadBuildState, saveBuildState, BUILD_MODE_STORAGE_KEY,
  creditOfflineBuildings, mergeServerMineClaims, mineClaimsForSave,
  mineMaterialId, mineOutputPerMin, tickBuildings,
} from '../lib/mars2/build-mode.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

const profile = generateMarsProfile(MARS2_SEED);
const areas = miningAreasFor(profile);
const plots = plotsFor(profile);

const T0 = 1_000_000;
const MIN = 60 * 1000;

function richWallet() {
  return { 'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000 };
}

function stubStorage(initial = {}) {
  const store = { ...initial };
  globalThis.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
  return store;
}

/** A mine on the first plot of an area, at a tier, with crew. */
function mineState(areaId, tier = 1, crew = 0, accrued = 0, lastTickMs = T0) {
  const plot = plots.find((p) => p.kind === 'mine' && p.areaId === areaId);
  return sanitizeBuildState({
    v: 1, nextBuilding: 2, crewTotal: crew,
    buildings: [{ id: 'b-1', plotId: plot.id, kind: 'mine', tier, crew, accrued, lastTickMs }],
  }, plots);
}

describe('shared helper — 1/8th speed, never past the cap', () => {
  it('the divisor is 8', () => {
    assert.equal(OFFLINE_RATE_DIVISOR, 8, 'offline mining runs at 1/8th live speed');
  });

  it('one hour away pays one eighth of the live hour', () => {
    const { credited, accrued } = offlineAccrual({
      ratePerMin: 2, cap: 60, accrued: 0, lastSeenMs: T0, nowMs: T0 + 60 * MIN,
    });
    assert.equal(credited, 15, 'T1 live hour is 120, offline hour is 15');
    assert.equal(accrued, 15);
  });

  it('a long absence stops exactly at the cap and never exceeds it', () => {
    const { credited, accrued } = offlineAccrual({
      ratePerMin: 2, cap: 60, accrued: 0, lastSeenMs: T0, nowMs: T0 + 30 * 24 * 60 * MIN,
    });
    assert.equal(accrued, 60, '30 days offline still stops at the T1 cap');
    assert.equal(credited, 60);
    // Already at the cap: zero more, however long.
    const full = offlineAccrual({
      ratePerMin: 10, cap: 300, accrued: 300, lastSeenMs: T0, nowMs: T0 + 30 * 24 * 60 * MIN,
    });
    assert.equal(full.credited, 0, 'a full mine earns nothing offline');
    assert.equal(full.accrued, 300);
  });

  it('zero or negative elapsed time credits nothing', () => {
    const same = offlineAccrual({ ratePerMin: 2, cap: 60, accrued: 5, lastSeenMs: T0, nowMs: T0 });
    assert.equal(same.credited, 0);
    assert.equal(same.accrued, 5);
    const backwards = offlineAccrual({ ratePerMin: 2, cap: 60, accrued: 5, lastSeenMs: T0 + MIN, nowMs: T0 });
    assert.equal(backwards.credited, 0, 'a clock that went backwards pays nothing');
  });

  it('the clock restarts at the reopen, so the span cannot pay twice', () => {
    const first = offlineAccrual({ ratePerMin: 2, cap: 60, accrued: 0, lastSeenMs: T0, nowMs: T0 + 60 * MIN });
    assert.equal(first.lastSeenMs, T0 + 60 * MIN);
    const second = offlineAccrual({ ratePerMin: 2, cap: 60, accrued: first.accrued, lastSeenMs: first.lastSeenMs, nowMs: T0 + 60 * MIN });
    assert.equal(second.credited, 0, 'reopening at the same instant pays nothing more');
  });

  it('latestLastSeen takes the newest known stamp and ignores junk', () => {
    assert.equal(latestLastSeen(100, 200), 200);
    assert.equal(latestLastSeen(200, 100), 200);
    assert.equal(latestLastSeen(100, null), 100);
    assert.equal(latestLastSeen(undefined, 200), 200);
    assert.equal(latestLastSeen(null, undefined), null);
    assert.equal(latestLastSeen(NaN, 200), 200);
  });
});

describe('every resource, every tier — 1/8th speed, capped at the current tier', () => {
  for (const area of areas) {
    it(`${area.name} (${area.materialId}) mines offline at 1/8th at every tier`, () => {
      for (let tier = 1; tier <= 3; tier++) {
        const st = mineState(area.id, tier, 0, 0, T0);
        const credited = creditOfflineBuildings(st, T0 + 60 * MIN);
        const mine = credited.buildings[0];
        const expect = Math.min(
          MINE_CAPACITY[tier - 1],
          (MINE_OUTPUT_PER_MIN[tier - 1] * 60) / 8,
        );
        assert.equal(mine.accrued, expect, `${area.materialId} T${tier}: 60 min offline`);
        assert.equal(mineOutputPerMin(mine), MINE_OUTPUT_PER_MIN[tier - 1]);
        assert.equal(mineMaterialId(mine, plots), area.materialId, 'the mine still yields its own area material');
      }
    });
  }

  it('crew raises the offline rate, still capped', () => {
    // T1 (2/min) + 2 crew (1/min each) = 4/min live, 0.5/min offline.
    const st = mineState(areas[0].id, 1, 2, 0, T0);
    const credited = creditOfflineBuildings(st, T0 + 60 * MIN);
    assert.equal(credited.buildings[0].accrued, 30, '4/min live for an hour offline is 30');
    const longAway = creditOfflineBuildings(st, T0 + 30 * 24 * 60 * MIN);
    assert.equal(longAway.buildings[0].accrued, MINE_CAPACITY[0], 'crew cannot push past the cap either');
  });

  it('the cap rises with the upgrade — the credit reads the CURRENT tier', () => {
    // T1 mine filled to its cap (60), then upgraded to T2 (cap 150):
    // the next hour offline pays at the T2 rate up to the T2 cap.
    const plot = plots.find((p) => p.kind === 'mine' && p.areaId === areas[0].id);
    const built = buildMine(emptyBuildState(), plots, plot.id, richWallet(), T0);
    assert.ok(built.ok);
    const full = {
      ...built.state,
      buildings: built.state.buildings.map((b) => ({ ...b, accrued: MINE_CAPACITY[0], lastTickMs: T0 })),
    };
    const up = upgradeBuilding(full, 'b-1', richWallet(), T0);
    assert.ok(up.ok, 'upgrade succeeds from a full T1 mine');
    assert.equal(up.state.buildings[0].tier, 2);
    const credited = creditOfflineBuildings(up.state, T0 + 60 * MIN);
    assert.equal(
      credited.buildings[0].accrued,
      MINE_CAPACITY[0] + (MINE_OUTPUT_PER_MIN[1] * 60) / 8,
      '60 at the T1 cap + 37.5 at the T2 rate = 97.5, under the T2 cap of 150',
    );
    const longAway = creditOfflineBuildings(up.state, T0 + 30 * 24 * 60 * MIN);
    assert.equal(longAway.buildings[0].accrued, MINE_CAPACITY[1], 'a long absence stops at the NEW tier cap');
  });

  it('barracks hold nothing offline — only mines accrue', () => {
    const st = sanitizeBuildState({
      v: 1, nextBuilding: 3, crewTotal: 0,
      buildings: [
        { id: 'b-1', plotId: plots.find((p) => p.kind === 'mine').id, kind: 'mine', tier: 1, crew: 0, accrued: 0, lastTickMs: T0 },
        { id: 'b-2', plotId: plots.find((p) => p.kind === 'barracks').id, kind: 'barracks', tier: 1, crew: 0, accrued: 0, lastTickMs: T0 },
      ],
    }, plots);
    const credited = creditOfflineBuildings(st, T0 + 60 * MIN);
    assert.equal(credited.buildings.find((b) => b.kind === 'mine').accrued, 15);
    assert.equal(credited.buildings.find((b) => b.kind === 'barracks').accrued, 0);
    assert.equal(credited.buildings.find((b) => b.kind === 'barracks').lastTickMs, T0, 'barracks clocks are untouched');
  });

  it('offline yield banks into the backpack on collect, like live yield', () => {
    const st = mineState(areas[0].id, 1, 0, 0, T0);
    const credited = creditOfflineBuildings(st, T0 + 60 * MIN);
    const res = collectBuilding(credited, 'b-1');
    assert.ok(res.ok);
    assert.equal(res.qty, 15, 'an hour away collects 15 at T1');
  });
});

describe('loadBuildState — a load is a reopen, not a new session', () => {
  it('an hour closed pays 1/8th on load and restarts the clock', () => {
    const st = mineState(areas[0].id, 1, 0, 0, Date.now() - 60 * MIN);
    stubStorage({ [BUILD_MODE_STORAGE_KEY]: JSON.stringify(st) });
    const before = Date.now();
    const loaded = loadBuildState(plots);
    const after = Date.now();
    // 60 min closed pays 15 at T1 — within a hair of 15, because a
    // millisecond or two passes between the stub stamp and the load.
    assert.ok(Math.abs(loaded.buildings[0].accrued - 15) < 0.01, `60 min closed pays ~15 at T1, got ${loaded.buildings[0].accrued}`);
    assert.ok(loaded.buildings[0].lastTickMs >= before, 'clock restarted at load');
    assert.ok(loaded.buildings[0].lastTickMs <= after, 'clock is now, not the future');
  });

  it('a day closed pays 1/8th up to the cap on load', () => {
    const st = mineState(areas[0].id, 1, 0, 0, Date.now() - 24 * 60 * MIN);
    stubStorage({ [BUILD_MODE_STORAGE_KEY]: JSON.stringify(st) });
    const loaded = loadBuildState(plots);
    assert.equal(loaded.buildings[0].accrued, MINE_CAPACITY[0], '24 h closed stops at the T1 cap of 60');
  });

  it('a load does not rewrite storage — the tick saves', () => {
    const st = mineState(areas[0].id, 1, 0, 0, T0);
    const store = stubStorage({ [BUILD_MODE_STORAGE_KEY]: JSON.stringify(st) });
    loadBuildState(plots);
    assert.equal(store[BUILD_MODE_STORAGE_KEY], JSON.stringify(st), 'load is a read, not a write');
  });

  it('the live tick still credits full speed while the page is open', () => {
    const built = buildMine(emptyBuildState(), plots, plots.find((p) => p.kind === 'mine').id, {}, T0);
    const ticked = tickBuildings(built.state, T0 + 30 * MIN);
    assert.equal(ticked.buildings[0].accrued, MINE_OUTPUT_PER_MIN[0] * 30, '30 min open pays 30 min of T1 output');
  });
});

describe('mergeServerMineClaims — cross-device, newest last-seen wins', () => {
  it('a mine claimed on another device restores here, credited to now', () => {
    const plot = plots.find((p) => p.kind === 'mine' && p.areaId === areas[1].id);
    const server = [{ plotId: plot.id, tier: 1, crew: 0, accrued: 10, lastSeenMs: T0 }];
    const merged = mergeServerMineClaims(emptyBuildState(), server, plots, T0 + 60 * MIN);
    assert.equal(merged.buildings.length, 1, 'the server-only mine is restored');
    const mine = merged.buildings[0];
    assert.equal(mine.plotId, plot.id);
    assert.equal(mine.id, `b-srv-${plot.id}`, 'restored mines carry a synthetic id');
    assert.equal(mine.accrued, 10 + 15, 'server holding + one offline hour at 1/8th');
    assert.equal(mine.lastTickMs, T0 + 60 * MIN);
    assert.equal(mineMaterialId(mine, plots), areas[1].materialId);
  });

  it('the same plot on both sides: the newer record wins, credited once, never over cap', () => {
    const plot = plots.find((p) => p.kind === 'mine' && p.areaId === areas[0].id);
    // Local: T1, last seen at T0, holding 0. Server: same mine, last
    // seen an hour later (played on another device), holding 40.
    const local = mineState(areas[0].id, 1, 0, 0, T0);
    const server = [{ plotId: plot.id, tier: 1, crew: 0, accrued: 40, lastSeenMs: T0 + 60 * MIN }];
    const merged = mergeServerMineClaims(local, server, plots, T0 + 120 * MIN);
    assert.equal(merged.buildings.length, 1, 'one mine per plot — no duplicate');
    // Server base (40) + one offline hour from its last-seen (15) = 55.
    // The local path (0 + two offline hours = 30) is smaller; max wins.
    assert.equal(merged.buildings[0].accrued, 55, 'server base + offline hour from the newest stamp');
    assert.ok(merged.buildings[0].accrued <= MINE_CAPACITY[0]);
  });

  it('an older server record never takes yield away from the local one', () => {
    const plot = plots.find((p) => p.kind === 'mine' && p.areaId === areas[0].id);
    const local = mineState(areas[0].id, 1, 0, 50, T0 + 60 * MIN);
    const server = [{ plotId: plot.id, tier: 1, crew: 0, accrued: 5, lastSeenMs: T0 }];
    const merged = mergeServerMineClaims(local, server, plots, T0 + 120 * MIN);
    assert.equal(merged.buildings.length, 1);
    // Local base (50) + one offline hour (15) = 65, capped at 60.
    assert.equal(merged.buildings[0].accrued, MINE_CAPACITY[0], 'local holding stands; the stale server row cannot shrink it');
  });

  it('a server claim for a plot that no longer exists is dropped', () => {
    const merged = mergeServerMineClaims(emptyBuildState(), [
      { plotId: 'mine-iron-ore-99', tier: 1, crew: 0, accrued: 10, lastSeenMs: T0 },
      { plotId: 'barracks-1', tier: 1, crew: 0, accrued: 10, lastSeenMs: T0 },
    ], plots, T0 + 60 * MIN);
    assert.equal(merged.buildings.length, 0);
  });

  it('no server claims leaves the state untouched', () => {
    const local = mineState(areas[0].id, 1, 0, 7, T0);
    assert.deepEqual(mergeServerMineClaims(local, [], plots, T0 + 60 * MIN), local);
    assert.deepEqual(mergeServerMineClaims(local, null, plots, T0 + 60 * MIN), local);
  });

  it('mineClaimsForSave ships one row per mine, keyed by plot', () => {
    const st = mineState(areas[2].id, 3, 2, 44, T0);
    const claims = mineClaimsForSave(st);
    assert.equal(claims.length, 1);
    assert.deepEqual(claims[0], {
      plotId: plots.find((p) => p.kind === 'mine' && p.areaId === areas[2].id).id,
      tier: 3, crew: 2, accrued: 44, lastSeenMs: T0,
    });
    assert.equal(mineClaimsForSave(emptyBuildState()).length, 0, 'no mines, no claims');
  });
});

describe('helium carry-over — the same helper, helium-shaped numbers', () => {
  it('a Jupiter 1 helium mine accrues offline the same way (rate 3/min, cap 90)', () => {
    const hour = offlineAccrual({ ratePerMin: 3, cap: 90, accrued: 0, lastSeenMs: T0, nowMs: T0 + 60 * MIN });
    assert.equal(hour.credited, 22.5, '3/min live for an hour offline is 22.5');
    const longAway = offlineAccrual({ ratePerMin: 3, cap: 90, accrued: 0, lastSeenMs: T0, nowMs: T0 + 30 * 24 * 60 * MIN });
    assert.equal(longAway.accrued, 90, 'a long absence stops exactly at the helium cap');
    const full = offlineAccrual({ ratePerMin: 3, cap: 90, accrued: 90, lastSeenMs: T0, nowMs: T0 + 60 * MIN });
    assert.equal(full.credited, 0, 'a full helium mine earns nothing offline');
  });

  it('the helper takes no world constants — Mars and helium share it', () => {
    const helper = read('lib/economy/offline-mining.js');
    // Comments name the worlds that call it; the CODE must not.
    const code = helper.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/mars/i.test(code), 'no Mars in the shared helper code');
    assert.ok(!/jupiter/i.test(code), 'no Jupiter in the shared helper code');
    assert.ok(!/helium/i.test(code), 'no helium in the shared helper code');
    assert.ok(!/MINE_/.test(code), 'no Mars mine constants in the shared helper code');
    assert.ok(helper.includes('OFFLINE_RATE_DIVISOR'), 'the 1/8th rule lives here once');
  });
});

describe('wiring — the page fetches + saves mine claims, the tick stays local', () => {
  it('the page fetches server claims on mount and saves them throttled', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('fetchMyMineClaims'), 'mount fetches the server claims');
    assert.ok(page.includes('mergeServerMineClaims'), 'mount merges them into local state');
    assert.ok(page.includes('saveMyMineClaims'), 'claims save back to the server');
    assert.ok(page.includes('mineClaimsForSave'), 'claims are shaped by the engine');
    assert.ok(page.includes("document.visibilityState === 'hidden'"), 'hiding the page saves');
    assert.ok(page.includes("beforeunload"), 'unloading the page saves');
  });

  it('the mines route exists, exports handlers only, and 503s when the table is missing', () => {
    assert.ok(fs.existsSync(path.join(repo, 'app/api/mars2/mines/route.js')), 'mines route exists');
    const route = read('app/api/mars2/mines/route.js');
    assert.ok(route.includes('export const GET'), 'GET handler');
    assert.ok(route.includes('export const POST'), 'POST handler');
    assert.ok(!/^export const (?!GET|POST|dynamic)/m.test(route), 'no extra exported consts (route type check)');
    assert.ok(route.includes('42P01'), 'missing table answers 503, not 500');
    assert.ok(route.includes("from('mars2_mine_claims')"), 'the route reads the claims table');
    assert.ok(route.includes("rpc('save_mars2_mine_claims'"), 'saves go through the SECURITY DEFINER function');
  });

  it('the staged migration creates the claims table + save function, and nothing else', () => {
    assert.ok(fs.existsSync(path.join(repo, 'supabase/mars2-mine-claims.sql')), 'migration staged in the tree');
    const sql = read('supabase/mars2-mine-claims.sql');
    assert.ok(sql.includes('create table if not exists public.mars2_mine_claims'), 'claims table');
    assert.ok(sql.includes('primary key (user_id, plot_id)'), 'one row per user per mine');
    assert.ok(sql.includes('last_seen_ms bigint not null'), 'last-seen timestamp column');
    assert.ok(sql.includes('enable row level security'), 'RLS on');
    assert.ok(sql.includes('own mine claims readable'), 'own-row read policy');
    assert.ok(!/create policy "[^"]*"[\s\S]*?for (insert|update|delete)/i.test(sql), 'no direct write policies');
    assert.ok(sql.includes('save_mars2_mine_claims'), 'SECURITY DEFINER save function');
    assert.ok(sql.includes('STAGED'), 'staged, not run — awaiting the green light');
  });

  it('the client helpers mirror the outposts shape (token, no-store, 503 → unavailable)', () => {
    const client = read('lib/mars2/mines-client.js');
    assert.ok(client.includes("cache: 'no-store'"), 'no-store fetch');
    assert.ok(client.includes('503'), '503 means unavailable, never an error to show');
    assert.ok(client.includes('fetchMyMineClaims'), 'fetch helper');
    assert.ok(client.includes('saveMyMineClaims'), 'save helper');
    assert.ok(client.includes('keepalive'), 'hide/unload saves outlive the page');
  });
});
