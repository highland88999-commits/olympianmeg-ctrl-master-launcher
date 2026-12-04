// tests/earth2-transylvania-gold.test.mjs
// EARTH 2 — TRANSYLVANIA TRAVEL + GOLD COLLECTION (Merlin, Dec 3,
// 2026, from his two Earth 2 phone videos):
// - Part 1: "Bring sacs to Dracula" must BRING the user to
//   Transylvania — the castle doorstep — instead of opening the
//   exchange panel. The exchange stays reachable through its own
//   buttons and the Count himself.
// - Part 2: the gold collection system, end to end — the forge
//   claim (which credited nothing whenever any engagement gold had
//   already landed that day), Dracula's gifts (gold that never
//   reached the balance; a weapons stat that counted every weapon
//   in the pack), rent (verified, pinned), and the ledger display
//   (which mixed every user's rows together).
//
// Run: node --test tests/earth2-transylvania-gold.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  transylvaniaTravelTarget,
  CASTLE_PARCEL_ID,
  CASTLE_PARCEL_INDEX,
  isCastleParcel,
} from '../lib/earth2/transylvania-travel.js';
import { draculaCourt, parcelCenterWorld } from '../lib/earth2/world.js';
import {
  CASTLE_PARCEL_ID as PARCELS_CASTLE_ID,
  CASTLE_PARCEL_INDEX as PARCELS_CASTLE_INDEX,
  castleParcel,
} from '../lib/earth2/parcels.js';
import { forgeClaimPlan, FORGE_DAILY_CAP_GOLD } from '../lib/earth2/forge.js';
import { engagementHeadroomToday } from '../lib/economy/engagement-cap.js';
import { GIFT_TABLE, GIFT_WEIGHT_TOTAL, rollGift } from '../lib/earth2/gifts.js';
import {
  bloodStateFromRecord,
  offerSacInRecord,
  collectSacInRecord,
} from '../lib/backpack/earth2-bridge.js';
import { emptyBackpackRecord, addItem } from '../lib/backpack/backpack.js';
import { weaponItemForName } from '../lib/backpack/weapons.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

describe('Part 1 — the travel target is the castle doorstep', () => {
  it('lands on parcel E2-2476, the castle plot', () => {
    const t = transylvaniaTravelTarget();
    assert.equal(t.parcelId, 'E2-2476');
    assert.equal(t.parcelIndex, 2475);
    assert.equal(t.parcelId, CASTLE_PARCEL_ID);
    assert.equal(t.parcelIndex, CASTLE_PARCEL_INDEX);
    // One source of truth: the travel ids are the parcels module's.
    assert.equal(CASTLE_PARCEL_ID, PARCELS_CASTLE_ID);
    assert.equal(CASTLE_PARCEL_INDEX, PARCELS_CASTLE_INDEX);
    assert.equal(isCastleParcel('E2-2476'), true);
    assert.equal(isCastleParcel('E2-0875'), false);
  });

  it('is the court spot — 31 m from the castle centre, on the flat terrace — not the parcel centre', () => {
    const t = transylvaniaTravelTarget();
    const court = draculaCourt();
    const centre = parcelCenterWorld(castleParcel());
    const distToCentre = Math.hypot(t.x - centre.x, t.z - centre.z);
    assert.ok(Math.abs(distToCentre - 31) < 0.01, `doorstep is 31 m from the castle centre, got ${distToCentre}`);
    assert.ok(distToCentre < 54, 'inside the 54 m levelled terrace');
    assert.equal(t.x, court.spot.x);
    assert.equal(t.z, court.spot.z);
    // Not the parcel centre: the centre is the castle itself.
    assert.ok(Math.hypot(t.x - centre.x, t.z - centre.z) > 1);
  });

  it('faces the castle from the doorstep (the world’s (−sin, −cos) forward)', () => {
    const t = transylvaniaTravelTarget();
    const centre = parcelCenterWorld(castleParcel());
    const forward = { x: -Math.sin(t.yaw), z: -Math.cos(t.yaw) };
    const toCastle = { x: centre.x - t.x, z: centre.z - t.z };
    const len = Math.hypot(toCastle.x, toCastle.z);
    const dot = (forward.x * toCastle.x + forward.z * toCastle.z) / len;
    assert.ok(dot > 0.99, `yaw faces the castle (dot ${dot})`);
  });
});

describe('Part 1 — the buttons travel, the exchange stays reachable', () => {
  it('the walking world’s CONTROLS row travels; the Count click still opens the exchange', () => {
    const src = read('components/earth2/Earth2World.jsx');
    assert.ok(src.includes('onClick={() => travelToTransylvaniaRef.current()}'), 'CONTROLS row calls travel');
    assert.ok(src.includes('travelToTransylvaniaRef.current = () => {'), 'travel ref exists');
    assert.ok(src.includes('else if (obj.userData.dracula) openExchangeRef.current();'), 'Count click keeps the exchange');
  });

  it('the Bay’s row travels; the Bay’s 3D Count click still opens the exchange', () => {
    const src = read('components/earth2/DinosaurBay.jsx');
    assert.ok(src.includes('onClick={() => travelToTransylvaniaRef.current()}'), 'Bay row calls travel');
    assert.ok(src.includes('else if (obj.userData.dracula) openExchangeRef.current();'), 'Bay Count click keeps the exchange');
  });

  it('the frame loop teleports the walker by direct assignment on a new nonce', () => {
    const src = read('components/earth2/Earth2World.jsx');
    assert.ok(src.includes('walker.x = travelReq.x;'), 'loop assigns the walker x');
    assert.ok(src.includes('walker.z = travelReq.z;'), 'loop assigns the walker z');
    assert.ok(src.includes('travelReq.nonce !== appliedTravelNonceRef.current'), 'loop keys on the nonce');
    assert.ok(src.includes("if (buildModeRef.current.active) buildExitRef.current();"), 'loop exits build mode first');
    assert.ok(src.includes('syncParcel(true);'), 'loop re-syncs the parcel after the move');
  });

  it('the page travels in-world when walking and opens the world at the doorstep otherwise', () => {
    const src = read('app/earth-2/page.jsx');
    assert.ok(src.includes('setTravelTo({ x: target.x, z: target.z, yaw: target.yaw, nonce: Date.now() })'), 'walking: travelTo prop');
    assert.ok(src.includes('setTravelSpawn({ x: target.x, z: target.z, yaw: target.yaw, parcelId: target.parcelId })'), 'chamber/Bay: travel spawn');
    assert.ok(src.includes('spawnPoint={travelSpawn || (buildSpawnId ? null : lastLeftSpawn)}'), 'world spawns on the travel point');
    assert.ok(src.includes('travelTo={travelTo}'), 'world receives travelTo');
    assert.ok(src.includes('onTravelToTransylvania={goToTransylvania}'), 'world and Bay receive the travel handler');
    assert.ok(src.includes('setTravelSpawn(null);'), 'exit clears the travel spawn');
    assert.ok(src.includes('setTravelTo(null);'), 'exit clears the travel request');
  });
});

describe('Part 2 — the forge claim plan (the video bug)', () => {
  it('pays the full accrued amount when the day has room', () => {
    const plan = forgeClaimPlan({ accrued: 1000, headroom: 1000 });
    assert.equal(plan.claim, 1000);
    assert.equal(plan.cappedPartial, false);
    assert.equal(plan.forfeited, 0);
  });

  it('pays only the headroom when the day is nearly spent — the old code paid nothing at all', () => {
    // The video's shape: 1000 ready, a day of heartbeat gold already
    // credited. The old claim of the full 1000 was rejected whole;
    // the plan pays what fits instead of nothing.
    const plan = forgeClaimPlan({ accrued: 1000, headroom: 60 });
    assert.equal(plan.claim, 60);
    assert.equal(plan.cappedPartial, true);
    assert.equal(plan.forfeited, 940);
  });

  it('pays nothing when the ceiling is already spent, and never goes negative', () => {
    assert.equal(forgeClaimPlan({ accrued: 1000, headroom: 0 }).claim, 0);
    assert.equal(forgeClaimPlan({ accrued: 0, headroom: 1000 }).claim, 0);
    assert.equal(forgeClaimPlan({ accrued: 0, headroom: 1000 }).cappedPartial, false);
    assert.equal(forgeClaimPlan({ accrued: -5, headroom: -5 }).claim, 0);
    assert.equal(forgeClaimPlan({ accrued: 500, headroom: 1000 }).claim, 500);
  });

  it('the forge route credits the plan (not the blind accrued amount) under an engagement: reason', () => {
    const src = read('app/api/earth2/forge/route.js');
    assert.ok(src.includes("reason: 'engagement:earth2-forge'"), 'forge gold counts toward the engagement ceiling');
    assert.ok(src.includes('forgeClaimPlan({ accrued, headroom })'), 'route plans the claim');
    assert.ok(src.includes('amountGold: plan.claim'), 'route credits the planned amount');
    assert.ok(src.includes('amount_gold: plan.claim'), 'ledger row records what was actually credited');
    assert.ok(src.includes('engagementHeadroomToday(user.id, db, FORGE_DAILY_CAP_GOLD)'), 'route reads the day’s headroom');
    assert.ok(!src.includes("reason: 'earth2-forge'"), 'the old non-counting reason is gone');
  });

  it('the state route returns the claimable amount and filters the ledger to the requesting user', () => {
    const src = read('app/api/earth2/state/route.js');
    assert.ok(src.includes('forge: { accrued, claimable: plan.claim, headroom, lastClaim }'), 'state carries claimable + headroom');
    assert.ok(src.includes(".eq('user_id', user.id)"), 'ledger is filtered to the requesting user');
  });

  it('the panel shows the claimable amount, not the poured amount', () => {
    const src = read('app/earth-2/page.jsx');
    assert.ok(src.includes('{forgeClaimable}'), 'panel shows claimable');
    assert.ok(src.includes('`Claim ${forgeClaimable} gold`'), 'button claims the claimable amount');
    assert.ok(src.includes('forgeClaimable = Math.min(accrued, forgeHeadroom)'), 'claimable is min(accrued, headroom)');
  });
});

describe('Part 2 — the engagement headroom read', () => {
  // A minimal thenable stand-in for the Supabase query builder.
  function fakeDb(rows, capture) {
    const builder = {
      select() { capture.select = true; return builder; },
      eq(col, val) { (capture.eq = capture.eq || []).push([col, val]); return builder; },
      like(col, val) { (capture.like = capture.like || []).push([col, val]); return builder; },
      gte(col, val) { (capture.gte = capture.gte || []).push([col, val]); return builder; },
      then(resolve) { resolve({ data: rows, error: null }); },
    };
    return { from(table) { capture.from = table; return builder; } };
  }

  it('sums today’s positive engagement deltas and returns the room left under the cap', async () => {
    const capture = {};
    const db = fakeDb(
      [{ delta: 25 }, { delta: 35 }, { delta: -5 }],
      capture
    );
    const headroom = await engagementHeadroomToday('user-1', db, FORGE_DAILY_CAP_GOLD);
    assert.equal(headroom, 1000 - 60, '25 + 35 spent, the −5 debit does not count');
    assert.equal(capture.from, 'gold_ledger');
    assert.deepEqual(capture.eq, [['user_id', 'user-1']]);
    assert.deepEqual(capture.like, [['reason', 'engagement:%']]);
    assert.equal(capture.gte.length, 1);
    assert.equal(capture.gte[0][0], 'created_at');
    assert.ok(capture.gte[0][1].startsWith(new Date().toISOString().slice(0, 10)), 'day starts at today (UTC)');
  });

  it('never returns negative headroom', async () => {
    const db = fakeDb([{ delta: 1200 }], {});
    assert.equal(await engagementHeadroomToday('user-1', db, 1000), 0);
  });

  it('surfaces a ledger read failure instead of silently claiming the full amount', async () => {
    const failing = {
      from() {
        return {
          select() { return this; },
          eq() { return this; },
          like() { return this; },
          gte() { return this; },
          then(resolve) { resolve({ data: null, error: { message: 'boom' } }); },
        };
      },
    };
    await assert.rejects(() => engagementHeadroomToday('user-1', failing, 1000));
  });
});

describe('Part 2 — Dracula’s gifts', () => {
  it('the table weights sum to 100 and gold is the most common gift', () => {
    assert.equal(GIFT_WEIGHT_TOTAL, 100);
    const goldWeight = GIFT_TABLE.filter((g) => g.kind === 'gold').reduce((s, g) => s + g.weight, 0);
    assert.equal(goldWeight, 58);
    const weaponWeight = GIFT_TABLE.filter((g) => g.kind === 'weapon').reduce((s, g) => s + g.weight, 0);
    assert.equal(weaponWeight, 15);
  });

  it('a deterministic roll reaches the gold gifts', () => {
    // roll 0 → first entry (25 gold); roll just under 28/100 → still 25 gold;
    // roll 28/100 → 100 gold; roll 99/100 → the jackpot.
    assert.equal(rollGift(() => 0).id, 'gold-25');
    assert.equal(rollGift(() => 0.279).id, 'gold-25');
    assert.equal(rollGift(() => 0.28).id, 'gold-100');
    assert.equal(rollGift(() => 0.99).id, 'jackpot-favor');
    assert.equal(rollGift(() => 0.99).gold, 2500);
  });

  it('"Weapons gifted" counts gifts only — a commissioned weapon in the pack is not a gift', () => {
    // The video's 17: the pack held commissioned armoury weapons
    // (Revolver, Recurve Bow, Spear, Short Sword, Spiked Mace),
    // and the stat counted every weapon in the pack.
    let rec = addItem(emptyBackpackRecord(), weaponItemForName('Revolver', 'commission'));
    rec = addItem(rec, weaponItemForName('Recurve Bow', 'commission'));
    const state = bloodStateFromRecord(rec);
    assert.deepEqual(state.weapons, [], 'commissioned weapons are not gifts');
  });

  it('a gifted weapon does count, and offering one shelves it without counting the commissioned ones', () => {
    let rec = collectSacInRecord(emptyBackpackRecord());
    rec = addItem(rec, weaponItemForName('Revolver', 'commission'));
    const gift = { id: 'weapon-silverfang', kind: 'weapon', label: 'Silverfang Dagger', rarity: 'rare', gold: 0, aether: 0, weapon: 'Silverfang Dagger' };
    const res = offerSacInRecord(rec, gift, 1234);
    assert.equal(res.ok, true);
    const state = bloodStateFromRecord(res.record);
    assert.deepEqual(state.weapons, ['Silverfang Dagger']);
  });

  it('the offer route rolls server-side, saves the record, and credits gold with no cap group', () => {
    const src = read('app/api/earth2/offer-sac/route.js');
    assert.ok(src.includes('const gift = rollGift();'), 'the Count rolls on the server');
    assert.ok(src.includes("reason: 'earth2-dracula-gift'"), 'gold gift credits the real balance');
    assert.ok(!src.includes('capGroup'), 'a gift is a gameplay reward, not engagement gold — no cap group');
    assert.ok(src.includes("rpc('merge_account_preferences'"), 'the record is saved server-side');
    assert.ok(src.includes('offerSacInRecord(record, gift, Date.now())'), 'the same pure engine applies the gift');
    assert.ok(src.includes('setupRequired: true'), 'tables-not-ready answers setupRequired');
    assert.ok(src.includes("idemKey: `earth2-dracula-gift:${user.id}:${offerId}`"), 'a retried offer cannot pay twice');
  });

  it('the page offers through the server and falls back locally only when the tables are not ready', () => {
    const src = read('app/earth-2/page.jsx');
    assert.ok(src.includes("post('/api/earth2/offer-sac', { record: backpackRecord, offerId })"), 'offer goes to the server');
    assert.ok(src.includes('if (data?.setupRequired) {'), 'local roll is only the setupRequired fallback');
    assert.ok(src.includes('The Count did not answer'), 'other failures apply nothing locally');
  });
});

describe('Part 2 — rent (audit: correct, pinned) and the ledger display', () => {
  it('rent is 2 gold on entry, split 1 owner + 1 house, idempotent on the entry id', () => {
    const src = read('app/api/earth2/rent/route.js');
    assert.ok(src.includes('const RENT_FEE_GOLD = 2;'), '2 gold on entry');
    assert.ok(src.includes('const RENT_OWNER_SHARE_GOLD = 1;'), '1 gold to the owner');
    assert.ok(src.includes('const RENT_HOUSE_SHARE_GOLD = 1;'), '1 gold to the house');
    assert.ok(src.includes("const base = `earth2-rent:${user.id}:${parcel.id}:${entryId}`;"), 'idempotent on the entry');
    assert.ok(src.includes('Free Commons are open land'), 'Free Commons pay no rent');
    assert.ok(src.includes('refund'), 'a failed split refunds the visitor');
  });

  it('the world reports sanctuary entries to the page, which charges the rent', () => {
    const world = read('components/earth2/Earth2World.jsx');
    const page = read('app/earth-2/page.jsx');
    assert.ok(world.includes('sanctuaryEntryRef.current = (parcelId, entryId) =>'), 'world reports entries through its ref');
    assert.ok(page.includes('onSanctuaryEntry={handleSanctuaryEntry}'), 'page receives the entries');
    assert.ok(page.includes("post('/api/earth2/rent', { parcelId, entryId })"), 'page charges the rent route');
  });
});
