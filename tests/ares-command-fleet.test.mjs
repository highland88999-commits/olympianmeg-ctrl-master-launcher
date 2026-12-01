// tests/ares-command-fleet.test.mjs — the ARES command space fleet model.
// Round 3 (Merlin, Nov 30, 2026): "More if the task requires it."
// Ten billion is the STANDING FORCE — the floor, not a cap. When a
// task needs more agents than its commander has free, the force
// scales up to meet it: the difference is provisioned, the pool and
// the total grow, and the task runs. "Not enough agents" is never a
// failure reason again. Needs-reports stay for genuine capability
// gaps only (missing information, missing access, a kind no agent runs).
// Run: node --test tests/ares-command-fleet.test.mjs (from the repo root).
// Pure module only (lib/ares/command.js): no browser, no live database.
// The fleet is countable pools, never faked per-agent rows: a task
// takes a slice of its commander's pool while it runs and releases it
// when it ends. The route and panel are covered by the headless probe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  COMMAND_AGENTS,
  FLEET_TOTAL,
  FLEET_ALLOCATION,
  DEFAULT_FLEET,
  formatCount,
  normalizeFleet,
  provisionFor,
  getFleetSummary,
  getStaticFleet,
  assessTask,
  executeTask,
  createTaskRecord,
} from '../lib/ares/command.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const HEADERS = { accept: '*/*', 'accept-language': 'en' };

// --- the force -------------------------------------------------------------

test('fleet: ten billion agents, even quarters, split sums to the total', () => {
  assert.equal(FLEET_TOTAL, 10000000000);
  assert.equal(FLEET_TOTAL, 10000000000);
  assert.deepEqual(FLEET_ALLOCATION, {
    sentinel: 2500000000,
    phalanx: 2500000000,
    dreadnought: 2500000000,
    hub: 2500000000,
  });
  const split = Object.values(FLEET_ALLOCATION).reduce((s, n) => s + n, 0);
  assert.equal(split, FLEET_TOTAL);
});

test('fleet: every commander carries its pool total', () => {
  for (const agent of COMMAND_AGENTS) {
    assert.equal(agent.fleet, 2500000000, `${agent.id} should hold a quarter of the force`);
    assert.equal(agent.fleet, FLEET_ALLOCATION[agent.id]);
  }
});

test('fleet: counts print grouped, ten billion reads as 10,000,000,000', () => {
  assert.equal(formatCount(10000000000), '10,000,000,000');
  assert.equal(formatCount(2500000000), '2,500,000,000');
  assert.equal(formatCount(1000000), '1,000,000');
  assert.equal(formatCount(0), '0');
});

// --- normalizing a force -----------------------------------------------------

test('fleet: normalizeFleet defaults, floors, and never returns below 1', () => {
  assert.equal(DEFAULT_FLEET, 1000000);
  assert.equal(normalizeFleet(undefined), 1000000);
  assert.equal(normalizeFleet(null), 1000000);
  assert.equal(normalizeFleet('not a number'), 1000000);
  assert.equal(normalizeFleet(0), 1000000);
  assert.equal(normalizeFleet(-5), 1000000);
  assert.equal(normalizeFleet(2500000.9), 2500000);
  assert.equal(normalizeFleet('500'), 500);
  assert.equal(normalizeFleet(10000000000), 10000000000);
});

// --- provisioning: the force scales to the task ------------------------------

test('fleet: a task inside the free pool provisions nothing', () => {
  assert.deepEqual(provisionFor({ fleet: 1000000, available: 2500000000 }), { fleet: 1000000, provisioned: 0 });
  assert.deepEqual(provisionFor({ fleet: 2500000000, available: 2500000000 }), { fleet: 2500000000, provisioned: 0 });
});

test('fleet: a task over the free pool provisions exactly the difference', () => {
  assert.deepEqual(provisionFor({ fleet: 3000000000, available: 2500000000 }), { fleet: 3000000000, provisioned: 500000000 });
  assert.deepEqual(provisionFor({ fleet: 200000000, available: 100000000 }), { fleet: 200000000, provisioned: 100000000 });
  // Nothing free at all: the whole force is grown for the task.
  assert.deepEqual(provisionFor({ fleet: 3000000000, available: 0 }), { fleet: 3000000000, provisioned: 3000000000 });
});

test('fleet: without a free count the request is taken as covered', () => {
  assert.deepEqual(provisionFor({ fleet: 3000000000 }), { fleet: 3000000000, provisioned: 0 });
  assert.deepEqual(provisionFor({ fleet: 1000000, available: -5 }), { fleet: 1000000, provisioned: 1000000 });
});

// --- the summary --------------------------------------------------------------

test('fleet: an empty task list leaves the whole standing force free', () => {
  const s = getFleetSummary([]);
  assert.equal(s.standing, 21500000000);
  assert.equal(s.provisioned, 0);
  assert.equal(s.total, 21500000000);
  assert.equal(s.allocated, 0);
  assert.equal(s.available, 21500000000);
  // ROUND 5 — eleven agents: four commanders hold 2,500,000,000 each,
  // the Orchestrator holds 10,000,000,000, the other six specialists
  // hold 250,000,000 each.
  assert.equal(s.agents.length, 11);
  for (const a of s.agents) {
    const expected = a.id === 'orchestrator'
      ? 10000000000
      : ['planner', 'research', 'coder', 'computer-use', 'communicator', 'critic'].includes(a.id)
        ? 250000000
        : 2500000000;
    assert.equal(a.standing, expected, `${a.id} standing pool`);
    assert.equal(a.provisioned, 0);
    assert.equal(a.total, expected);
    assert.equal(a.allocated, 0);
    assert.equal(a.available, expected);
  }
  assert.deepEqual(getStaticFleet(), s);
});

test('fleet: running tasks allocate; done and needs tasks release', () => {
  const s = getFleetSummary([
    { agent_id: 'sentinel', fleet: 1000000, status: 'assigned' },
    { agent_id: 'sentinel', fleet: 2000000, status: 'working' },
    { agent_id: 'phalanx', fleet: 500000, status: 'assigned' },
    { agent_id: 'sentinel', fleet: 9000000, status: 'done' },
    { agent_id: 'dreadnought', fleet: 7000000, status: 'needs' },
  ]);
  const sentinel = s.agents.find((a) => a.id === 'sentinel');
  assert.equal(sentinel.allocated, 3000000);
  assert.equal(sentinel.available, 2500000000 - 3000000);
  assert.equal(sentinel.provisioned, 0);
  assert.equal(sentinel.total, 2500000000);
  assert.equal(s.agents.find((a) => a.id === 'phalanx').allocated, 500000);
  assert.equal(s.agents.find((a) => a.id === 'dreadnought').allocated, 0);
  assert.equal(s.allocated, 3500000);
  assert.equal(s.provisioned, 0);
  assert.equal(s.total, 21500000000);
  assert.equal(s.available, 21500000000 - 3500000);
});

test('fleet: rows for unknown agents and bad fleet values hold nothing', () => {
  const s = getFleetSummary([
    { agent_id: 'prisoner', fleet: 1000000, status: 'working' },
    { agent_id: 'sentinel', fleet: 'not a number', status: 'working' },
    { agent_id: 'sentinel', fleet: -10, status: 'working' },
    { agent_id: 'sentinel', status: 'working' },
  ]);
  assert.equal(s.allocated, 0);
  assert.equal(s.provisioned, 0);
  assert.equal(s.total, 21500000000);
  assert.equal(s.available, 21500000000);
});

test('fleet: a running task over the standing pool grows the pool and the total', () => {
  const s = getFleetSummary([
    { agent_id: 'sentinel', fleet: 3000000000, status: 'working' },
  ]);
  const sentinel = s.agents.find((a) => a.id === 'sentinel');
  assert.equal(sentinel.standing, 2500000000);
  assert.equal(sentinel.allocated, 3000000000);
  assert.equal(sentinel.provisioned, 500000000);
  assert.equal(sentinel.total, 3000000000);
  assert.equal(sentinel.available, 0);
  assert.equal(s.standing, 21500000000);
  assert.equal(s.provisioned, 500000000);
  assert.equal(s.total, 22000000000);
  assert.equal(s.allocated, 3000000000);
  assert.equal(s.available, 19000000000);
});

test('fleet: growth from two tasks adds up; finishing settles back to standing', () => {
  const running = getFleetSummary([
    { agent_id: 'sentinel', fleet: 3000000000, status: 'working' },
    { agent_id: 'sentinel', fleet: 3000000000, status: 'assigned' },
    { agent_id: 'phalanx', fleet: 4000000000, status: 'working' },
  ]);
  assert.equal(running.agents.find((a) => a.id === 'sentinel').provisioned, 3500000000);
  assert.equal(running.agents.find((a) => a.id === 'phalanx').provisioned, 1500000000);
  assert.equal(running.provisioned, 5000000000);
  assert.equal(running.total, 26500000000);
  assert.equal(running.available, 16500000000);
  // The same tasks finished hold nothing — the force is back to standing.
  const settled = getFleetSummary([
    { agent_id: 'sentinel', fleet: 3000000000, status: 'done' },
    { agent_id: 'sentinel', fleet: 3000000000, status: 'needs' },
    { agent_id: 'phalanx', fleet: 4000000000, status: 'done' },
  ]);
  assert.equal(settled.provisioned, 0);
  assert.equal(settled.total, 21500000000);
  assert.equal(settled.available, 21500000000);
});

// --- assessment: size is never a failure reason --------------------------------

test('fleet: a task inside the free pool is executable', () => {
  const a = assessTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score this visitor',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
  });
  assert.equal(a.executable, true);
  assert.deepEqual(a.missing, []);
});

test('fleet: a task asking for more than the free pool is still executable — the force scales', () => {
  // assessTask no longer takes a size: size is never a reason a task
  // cannot run. The 3,000,000,000 here is over Sentinel's whole
  // standing pool — it still assesses executable, and provisionFor
  // is what grows the force for it (covered above).
  const a = assessTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score this visitor',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
    fleet: 3000000000,
  });
  assert.equal(a.executable, true);
  assert.deepEqual(a.missing, []);
});

test('fleet: a genuine capability gap still needs-reports, with size never blamed', () => {
  const a = assessTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score this visitor',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', headers: HEADERS },
  });
  assert.equal(a.executable, false);
  assert.equal(a.missing.length, 1);
  assert.equal(a.missing[0].what, 'Path');
  assert.ok(!/agents|short|force/i.test(a.missing.map((m) => `${m.what} ${m.why} ${m.unblock}`).join(' ')));
});

// --- execution and records carry the force --------------------------------------

test('fleet: a done result carries the force sent', () => {
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score the staged probe',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
    fleet: 2500000,
    provisioned: 0,
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 75);
  assert.equal(out.result.fleet, 2500000);
  assert.equal(out.result.provisioned, 0);
});

test('fleet: an over-pool task runs done and carries the force it grew', () => {
  const sized = provisionFor({ fleet: 3000000000, available: 100000000 });
  assert.equal(sized.provisioned, 2900000000);
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score the staged probe',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
    fleet: sized.fleet,
    provisioned: sized.provisioned,
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 75);
  assert.equal(out.result.fleet, 3000000000);
  assert.equal(out.result.provisioned, 2900000000);
});

test('fleet: a task record carries its force and the force it provisioned', () => {
  const sized = createTaskRecord({
    id: 'task-fleet-1', agentId: 'hub', direction: 'Fuse these', kind: 'fuse-readings',
    inputs: { readings: { sentinel: { score: 10, reasons: [] } } }, fleet: 4000000000, fleet_provisioned: 1500000000,
  });
  assert.equal(sized.fleet, 4000000000);
  assert.equal(sized.fleet_provisioned, 1500000000);
  assert.equal(sized.status, 'assigned');
  const plain = createTaskRecord({
    id: 'task-fleet-2', agentId: 'hub', direction: 'Fuse these', kind: 'fuse-readings', inputs: {},
  });
  assert.equal(plain.fleet, 1000000);
  assert.equal(plain.fleet_provisioned, 0);
});

// --- file-shape pins --------------------------------------------------------------

test('fleet: the staged SQL carries the fleet columns and the agent/status index', () => {
  const sql = src('../supabase/ares-command.sql');
  assert.match(sql, /fleet bigint not null default 1000000/);
  assert.match(sql, /fleet_provisioned bigint not null default 0/);
  assert.match(sql, /ares_command_tasks_agent_status_idx/);
  assert.match(sql, /STAGED — NOT RUN/);
});

test('fleet: the route provisions the force and persists what it grew', () => {
  const route = src('../app/api/ares/command/route.js');
  assert.match(route, /fleet: getFleetSummary\(active\)/);
  assert.match(route, /fleet: getStaticFleet\(\)/);
  assert.match(route, /normalizeFleet\(body\?\.fleet\)/);
  assert.match(route, /provisionFor\(\{ fleet, available \}\)/);
  assert.match(route, /fleet_provisioned/);
  assert.match(route, /readActiveTasks/);
});

test('fleet: the panel shows the standing force, the provisioned extra, and the force grown per task', () => {
  const panel = src('../components/ares/CommandPanel.jsx');
  assert.match(panel, /The force —/);
  assert.match(panel, /10,000,000,000|formatNum\(fleet\.total\)/);
  assert.match(panel, /standing/);
  assert.match(panel, /provisioned/);
  assert.match(panel, /Force \(agents to send/);
  assert.match(panel, /agents sent/);
});
