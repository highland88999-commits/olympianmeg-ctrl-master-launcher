// tests/ares-command.test.mjs — the ARES command space tasking model.
// Run: node --test tests/ares-command.test.mjs (from the repo root).
// Pure module only (lib/ares/command.js): no browser, no live
// database. The route and panel are covered by the headless probe;
// the SQL file is pinned by shape below (STAGED — NOT RUN).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  COMMAND_AGENTS,
  AGENT_CAPABILITIES,
  getCommandAgent,
  getCapability,
  assessTask,
  executeTask,
  buildNeedsReport,
  createTaskRecord,
  markWorking,
  markDone,
  markNeeds,
} from '../lib/ares/command.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const HEADERS = { accept: '*/*', 'accept-language': 'en' };

// --- the agents ------------------------------------------------------------

test('command agents: exactly the four hive agents, with roles', () => {
  assert.deepEqual(COMMAND_AGENTS.map((a) => a.id), ['sentinel', 'phalanx', 'dreadnought', 'hub']);
  for (const agent of COMMAND_AGENTS) {
    assert.ok(agent.name && agent.role, `${agent.id} needs a name and a role`);
  }
});

test('capabilities: every agent answers a status read; each runs its real job', () => {
  for (const agent of COMMAND_AGENTS) {
    const kinds = AGENT_CAPABILITIES[agent.id].map((c) => c.id);
    assert.ok(kinds.includes('status'), `${agent.id} must answer a status read`);
  }
  assert.ok(getCapability('sentinel', 'score-visitor'));
  assert.ok(getCapability('phalanx', 'assess-rate'));
  assert.ok(getCapability('dreadnought', 'assess-history'));
  assert.ok(getCapability('hub', 'fuse-readings'));
  assert.equal(getCapability('sentinel', 'assess-rate'), null);
  assert.equal(getCommandAgent('prisoner'), null);
});

// --- assessment: executable -------------------------------------------------

test('assess: sentinel score-visitor is executable with user-agent + path', () => {
  const a = assessTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score this visitor',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
  });
  assert.equal(a.executable, true);
  assert.deepEqual(a.missing, []);
});

test('assess: missing path is named, with why and what unblocks it', () => {
  const a = assessTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score this visitor',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', headers: HEADERS },
  });
  assert.equal(a.executable, false);
  assert.equal(a.missing.length, 1);
  assert.equal(a.missing[0].what, 'Path');
  assert.ok(a.missing[0].why.length > 0);
  assert.ok(a.missing[0].unblock.length > 0);
});

test('assess: missing both required inputs lists both', () => {
  const a = assessTask({ agentId: 'sentinel', kind: 'score-visitor', direction: 'x', inputs: {} });
  assert.equal(a.executable, false);
  assert.deepEqual(a.missing.map((m) => m.what), ['User-agent', 'Path']);
});

test('assess: a job that belongs to another agent names the right agent', () => {
  const a = assessTask({
    agentId: 'sentinel',
    kind: 'assess-rate',
    direction: 'Is this flooding?',
    inputs: { windowHits: 100, windowMax: 100 },
  });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /Phalanx/);
  assert.match(a.missing[0].unblock, /Phalanx/);
});

test('assess: an unknown agent is a needs-report, not a crash', () => {
  const a = assessTask({ agentId: 'prisoner', kind: 'status', direction: 'x', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /prisoner/);
});

// --- assessment: needs-reports for jobs no agent runs -------------------------

test('assess: kind "other" says no agent does this today', () => {
  const a = assessTask({ agentId: 'sentinel', kind: 'other', direction: 'Do something new', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /capability/);
  assert.ok(a.missing[0].unblock.length > 0);
});

test('assess: a ban names the middleware strike path as the unblock', () => {
  const a = assessTask({ agentId: 'dreadnought', kind: 'ban', direction: 'Ban this visitor', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /middleware strike path/);
});

test('assess: a standing watch names a watch-rules table as the unblock', () => {
  const a = assessTask({ agentId: 'sentinel', kind: 'watch', direction: 'Watch this visitor', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /standing watch rule/);
});

test('assess: training a model names the model slot as the unblock', () => {
  const a = assessTask({ agentId: 'hub', kind: 'train', direction: 'Train a model', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /trained model/);
});

// --- execution: the real scorers ----------------------------------------------

test('execute: sentinel scores the staged-probe signature 75 / block', () => {
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score the staged probe',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 75);
  assert.equal(out.result.action, 'block');
  assert.ok(out.result.reasons.includes('user-agent matches a known scanner or script'));
  assert.ok(out.result.reasons.includes('path is a known scanner probe target'));
});

test('execute: sentinel with no browser headers scores higher (missing headers count)', () => {
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score the staged probe, bare',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: {} },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 90);
  assert.equal(out.result.action, 'block');
});

test('execute: sentinel lets an ordinary visitor through', () => {
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score an ordinary visitor',
    inputs: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', path: '/', headers: HEADERS },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 0);
  assert.equal(out.result.action, 'allow');
});

test('execute: phalanx at the flood ceiling scores 80 / block', () => {
  const out = executeTask({
    agentId: 'phalanx',
    kind: 'assess-rate',
    direction: 'Assess this rate',
    inputs: { windowHits: 100, windowMax: 100, strikes: 0 },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 80);
  assert.equal(out.result.action, 'block');
});

test('execute: dreadnought with ten strikes scores 70 / block', () => {
  const out = executeTask({
    agentId: 'dreadnought',
    kind: 'assess-history',
    direction: 'Assess this history',
    inputs: { strikes: 10 },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 70);
  assert.equal(out.result.action, 'block');
  assert.ok(out.result.reasons.some((r) => r.includes('repeat offender')));
});

test('execute: hub fuses three readings into one threat reading', () => {
  const out = executeTask({
    agentId: 'hub',
    kind: 'fuse-readings',
    direction: 'Fuse these readings',
    inputs: {
      readings: {
        sentinel: { score: 75, reasons: ['scanner user-agent'] },
        phalanx: { score: 80, reasons: ['flood ceiling'] },
        dreadnought: { score: 70, reasons: ['repeat offender'] },
      },
    },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 76);
  assert.equal(out.result.label, 'Severe');
  assert.equal(out.result.action, 'block');
  assert.equal(out.result.strongestAgent, 'phalanx');
});

test('execute: hub fuses a lone 37 into Watchful, and readings without reasons do not throw', () => {
  const out = executeTask({
    agentId: 'hub',
    kind: 'fuse-readings',
    direction: 'Fuse one reading',
    inputs: { readings: { sentinel: { score: 37 } } },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 37);
  assert.equal(out.result.label, 'Watchful');
  assert.ok(Array.isArray(out.result.reasons));
});

test('execute: a status read reports the live scorer', () => {
  const out = executeTask({ agentId: 'sentinel', kind: 'status', direction: 'Report status', inputs: {} });
  assert.equal(out.executed, true);
  assert.equal(out.result.scorer, 'heuristic-v0');
  assert.equal(typeof out.result.scoresProcessed, 'number');
});

test('execute: missing inputs return a needs-report, never a throw', () => {
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score this visitor',
    inputs: {},
  });
  assert.equal(out.executed, false);
  assert.equal(out.needs.agent, 'sentinel');
  assert.equal(out.needs.agentName, 'Sentinel');
  assert.equal(out.needs.direction, 'Score this visitor');
  assert.equal(out.needs.missing.length, 2);
});

// --- needs report + task records ------------------------------------------------

test('needs report: structured — agent, direction, kind, missing with what/why/unblock', () => {
  const report = buildNeedsReport({
    agentId: 'phalanx',
    kind: 'assess-rate',
    direction: 'Assess this rate',
    missing: [{ what: 'Window hits', why: 'the ratio needs hits', unblock: 'give the hit count' }],
  });
  assert.equal(report.agent, 'phalanx');
  assert.equal(report.agentName, 'Phalanx');
  assert.equal(report.direction, 'Assess this rate');
  assert.equal(report.kind, 'assess-rate');
  assert.deepEqual(report.missing[0], { what: 'Window hits', why: 'the ratio needs hits', unblock: 'give the hit count' });
  assert.ok(report.note.length > 0);
});

test('task records: assigned -> working -> done | needs, never a silent stall', () => {
  const task = createTaskRecord({
    id: 'task-test-1',
    agentId: 'sentinel',
    direction: 'Score this visitor',
    kind: 'score-visitor',
    inputs: { userAgent: 'x', path: '/' },
  });
  assert.equal(task.id, 'task-test-1');
  assert.equal(task.status, 'assigned');
  assert.equal(task.needs, null);
  assert.equal(task.result, null);

  const working = markWorking(task);
  assert.equal(working.status, 'working');

  const done = markDone(working, { score: 0, action: 'allow' });
  assert.equal(done.status, 'done');
  assert.deepEqual(done.result, { score: 0, action: 'allow' });
  assert.equal(done.needs, null);

  const needs = markNeeds(working, { agent: 'sentinel', missing: [] });
  assert.equal(needs.status, 'needs');
  assert.deepEqual(needs.needs, { agent: 'sentinel', missing: [] });
  assert.equal(needs.result, null);
});

// --- file-shape pins --------------------------------------------------------------

test('no Math.random in the command module (deterministic tasking)', () => {
  assert.doesNotMatch(src('../lib/ares/command.js'), /Math\.random/);
});

test('audit trail: command_task is a recorded audit action', () => {
  assert.match(src('../lib/ares/audit.js'), /'command_task'/);
  assert.match(src('../app/api/ares/command/route.js'), /command_task/);
});

test('staged SQL: the command tasks table exists with the no-direct-access policy', () => {
  const sql = src('../supabase/ares-command.sql');
  assert.match(sql, /ares_command_tasks/);
  assert.match(sql, /no direct access/);
  assert.match(sql, /STAGED — NOT RUN/);
});
