// ARES LAW + endless prison (Merlin, Dec 29, 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ARES_DEFENSIVE_FLOOR, ARES_STANDING_TOTAL, ARES_DISTRIBUTION,
  aresLawSummary, classifyPosture, offensiveGate,
} from '../lib/ares/law.js';
import {
  capacityFor, endlessHallSegments, classifyPrisonerKind, prisonerKindCounts,
} from '../lib/ares/prison-expansion.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n += 1; };

// Law constants + reconciliation
ok(ARES_DEFENSIVE_FLOOR === 10000000000, '10B defensive floor');
ok(ARES_STANDING_TOTAL === 21500000000, '21.5B standing total');
const s = aresLawSummary();
ok(s.reconciles && s.defensiveFloor === ARES_DEFENSIVE_FLOOR && s.standingTotal === ARES_STANDING_TOTAL, 'distribution reconciles');
ok(s.posture === 'defensive' && s.floorIsFloorNotCap, 'defensive default, floor not cap');
ok(ARES_DISTRIBUTION.filter((a) => a.class === 'commander').every((a) => a.agents === 2500000000), 'commanders even quarters');
// Reconcile against command.js allocations (source pin, no heavy import)
const cmd = readFileSync(new URL('../lib/ares/command.js', import.meta.url), 'utf8');
ok(cmd.includes('export const FLEET_TOTAL = 10000000000'), 'command FLEET_TOTAL matches floor');
ok(cmd.includes('orchestrator: 10000000000'), 'orchestrator pool matches');

// Posture gate
ok(classifyPosture('watch the honeypot and capture bots') === 'defensive', 'defensive direction');
ok(classifyPosture('attack their server') === 'offensive', 'offensive direction');
ok(offensiveGate({ direction: 'block scrapers', isOwner: false }).allowed, 'defensive allowed');
ok(!offensiveGate({ direction: 'retaliate against them', isOwner: false, offensiveConfirmed: true }).allowed, 'offensive non-owner refused');
ok(!offensiveGate({ direction: 'retaliate against them', isOwner: true }).allowed, 'offensive unconfirmed refused');
ok(offensiveGate({ direction: 'retaliate against them', isOwner: true, offensiveConfirmed: true }).allowed, 'offensive Merlin confirmed allowed');

// Endless prison: capacity grows with demand, never full
for (const occupied of [0, 71, 72, 500, 100000]) {
  ok(capacityFor(occupied) > occupied, `capacity exceeds ${occupied}`);
}
const segs = endlessHallSegments({ lengthM: 48 });
ok(segs.length === 8 && segs[0].centerX > 24, 'segments recede past far end');
ok(segs.every((g, i) => i === 0 || g.fade < segs[i - 1].fade), 'fade deepens, no wall');
ok(classifyPrisonerKind({ reason: 'credential harvester' }) === 'harvester', 'harvester kind');
ok(classifyPrisonerKind({ user_agent: 'python scraper' }) === 'scraper', 'scraper kind');
ok(classifyPrisonerKind({ reason: 'rogue probe' }) === 'rogue bot', 'rogue kind');
const counts = prisonerKindCounts([{ reason: 'harvest' }, { reason: 'crawl' }, {}]);
ok(counts.harvester === 1 && counts.scraper === 1 && counts['rogue bot'] === 1, 'kind counts reconcile');

// Wiring pins
const route = readFileSync(new URL('../app/api/ares/command/route.js', import.meta.url), 'utf8');
ok(route.includes('offensiveGate') && route.includes('aresLawSummary'), 'route gate + law');
const page = readFileSync(new URL('../app/ares/page.jsx', import.meta.url), 'utf8');
ok(page.includes('ARES Law') && page.includes('aresLawSummary'), 'dashboard law display');
const world = readFileSync(new URL('../app/ares/prison/world3d.jsx', import.meta.url), 'utf8');
ok(world.includes('endlessHallSegments(hall)'), 'endless visual wired');

console.log(`ares-law ${n} pass`);
