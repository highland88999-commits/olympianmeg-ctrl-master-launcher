// tests/ares-command-agents.test.mjs — the ARES command space, the seven
// specialist agents (ROUND 5).
// Merlin (Nov 30, 2026 ~22:35): "All these agent types minus
// guardrail" — Orchestrator, Planner, Research, Coder, Computer-Use,
// Communicator, Critic. The Guardrail/Policy agent is EXCLUDED by
// that order and is not built anywhere. Merlin's follow-up (~22:39):
// the Orchestrator's standing pool is 10,000,000,000 (it is the
// executioner — it orchestrates task execution and sends the swarm);
// the other six specialists hold 250,000,000 each. Standing total is
// 21,500,000,000: 10B under the four commanders, 10B under the
// Orchestrator, 6 x 250M under the other specialists. provisionFor
// scaling is unchanged.
// Capabilities list ONLY what the code can really execute: the Coder
// writes scripts and hands them over as drafts (never runs code —
// there is no sandbox); Computer-Use has no browser automation wired
// in; the Communicator drafts only and never sends; the Critic checks
// a finished answer and reports pass or fail with the evidence.
// Run: node --test tests/ares-command-agents.test.mjs (from the repo root).
// Pure module only (lib/ares/command.js + tools.js + memory.js): no
// browser, no live database. The route and panel are covered by the
// headless probe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as command from '../lib/ares/command.js';
import {
  COMMAND_AGENTS,
  ALL_AGENTS,
  SPECIALIST_AGENTS,
  SPECIALIST_ALLOCATION,
  FLEET_TOTAL,
  STANDING_TOTAL,
  AGENT_CAPABILITIES,
  getCommandAgent,
  isSpecialistAgent,
  standingPoolFor,
  getFleetSummary,
  assessTask,
  executeTask,
  executeSpecialistTask,
  routeCommand,
  buildPlan,
  planGoal,
  writeScript,
  draftMessage,
  formatDeliverable,
  verifyOutput,
} from '../lib/ares/command.js';
import { TOOL_REGISTRY, listTools, discoverTools, getTool } from '../lib/ares/tools.js';
import {
  MEMORY_KIND,
  noteRecord,
  noteFromRow,
  matchNotes,
  taskContext,
  saveMemoryNote,
  recallMemoryNotes,
} from '../lib/ares/memory.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const HEADERS = { accept: '*/*', 'accept-language': 'en' };
const APPLE = 'FIND EVERY PICTURE OF AN APPLE ON THE INTERNET AND BRING ME BACK A COUNT OF HOW MANY THERE ARE';

// A stub fetch that answers both defined sources with real-shaped counts.
const stubFetchOk = async (url) => {
  const u = String(url);
  if (u.includes('api.openverse.org')) {
    return { json: async () => ({ result_count: 123456 }) };
  }
  if (u.includes('commons.wikimedia.org')) {
    return { json: async () => ({ query: { searchinfo: { totalhits: 7890 } } }) };
  }
  throw new Error(`unexpected url ${u}`);
};

// A stub fetch where no source answers at all.
const stubFetchDead = async () => { throw new Error('network down'); };

// A tiny fake Supabase client with the same call shape the memory
// store uses (insert/select/eq/order/limit/single, thenable query).
function fakeDb() {
  const rows = [];
  const api = {
    rows,
    from() {
      const q = {
        _filter: null, _order: null, _limit: null, _inserted: null,
        insert(list) {
          const made = list.map((r) => ({ ...r, created_at: r.created_at || new Date().toISOString() }));
          rows.push(...made);
          q._inserted = made;
          return q;
        },
        select() { return q; },
        eq(k, v) { q._filter = (r) => r[k] === v; return q; },
        order(k, { ascending }) { q._order = { k, ascending }; return q; },
        limit(n) { q._limit = n; return q; },
        async single() {
          const d = q._inserted && q._inserted[0];
          return { data: d || null, error: d ? null : { message: 'none' } };
        },
        then(resolve) {
          let out = [...rows];
          if (q._filter) out = out.filter(q._filter);
          if (q._order) {
            out.sort((a, b) => {
              if (a[q._order.k] < b[q._order.k]) return q._order.ascending ? -1 : 1;
              if (a[q._order.k] > b[q._order.k]) return q._order.ascending ? 1 : -1;
              return 0;
            });
          }
          if (q._limit !== null && q._limit !== undefined) out = out.slice(0, q._limit);
          resolve({ data: out, error: null });
        },
      };
      return q;
    },
  };
  return api;
}

// --- the fleet: eleven agents, 21,500,000,000 standing ----------------------

test('agents: the standing total is 21,500,000,000 — commanders 10B, Orchestrator 10B, six specialists 250M each', () => {
  assert.equal(FLEET_TOTAL, 10000000000);
  assert.equal(STANDING_TOTAL, 21500000000);
  assert.deepEqual(SPECIALIST_ALLOCATION, {
    orchestrator: 10000000000,
    planner: 250000000,
    research: 250000000,
    coder: 250000000,
    'computer-use': 250000000,
    communicator: 250000000,
    critic: 250000000,
  });
  const commanderSum = Object.values({ sentinel: 2500000000, phalanx: 2500000000, dreadnought: 2500000000, hub: 2500000000 })
    .reduce((s, n) => s + n, 0);
  const specialistSum = Object.values(SPECIALIST_ALLOCATION).reduce((s, n) => s + n, 0);
  assert.equal(commanderSum + specialistSum, STANDING_TOTAL);
});

test('agents: eleven directable agents, commanders first, no Guardrail anywhere', () => {
  assert.deepEqual(ALL_AGENTS.map((a) => a.id), [
    'sentinel', 'phalanx', 'dreadnought', 'hub',
    'orchestrator', 'planner', 'research', 'coder', 'computer-use', 'communicator', 'critic',
  ]);
  assert.equal(ALL_AGENTS.length, 11);
  assert.equal(COMMAND_AGENTS.length, 4);
  assert.equal(SPECIALIST_AGENTS.length, 7);
  for (const a of ALL_AGENTS) {
    assert.ok(!/guardrail/i.test(a.id + a.name + a.role), `${a.id} must not be a guardrail`);
  }
  assert.equal(getCommandAgent('guardrail'), null);
  assert.equal(getCommandAgent('prisoner'), null);
  for (const id of ALL_AGENTS.map((a) => a.id)) {
    assert.ok(getCommandAgent(id), `${id} must resolve`);
  }
  assert.equal(isSpecialistAgent('orchestrator'), true);
  assert.equal(isSpecialistAgent('critic'), true);
  assert.equal(isSpecialistAgent('sentinel'), false);
  assert.equal(isSpecialistAgent('guardrail'), false);
});

test('agents: standingPoolFor answers every agent and null for an unknown one', () => {
  assert.equal(standingPoolFor('orchestrator'), 10000000000);
  assert.equal(standingPoolFor('planner'), 250000000);
  assert.equal(standingPoolFor('research'), 250000000);
  assert.equal(standingPoolFor('coder'), 250000000);
  assert.equal(standingPoolFor('computer-use'), 250000000);
  assert.equal(standingPoolFor('communicator'), 250000000);
  assert.equal(standingPoolFor('critic'), 250000000);
  assert.equal(standingPoolFor('sentinel'), 2500000000);
  assert.equal(standingPoolFor('hub'), 2500000000);
  assert.equal(standingPoolFor('nope'), null);
});

test('agents: an empty task list leaves the whole 21,500,000,000 standing force free', () => {
  const s = getFleetSummary([]);
  assert.equal(s.standing, 21500000000);
  assert.equal(s.provisioned, 0);
  assert.equal(s.total, 21500000000);
  assert.equal(s.allocated, 0);
  assert.equal(s.available, 21500000000);
  assert.equal(s.agents.length, 11);
  assert.equal(s.agents.find((a) => a.id === 'orchestrator').standing, 10000000000);
  for (const id of ['planner', 'research', 'coder', 'computer-use', 'communicator', 'critic']) {
    const a = s.agents.find((x) => x.id === id);
    assert.equal(a.standing, 250000000, `${id} should hold 250,000,000`);
    assert.equal(a.total, 250000000);
    assert.equal(a.available, 250000000);
  }
  for (const id of ['sentinel', 'phalanx', 'dreadnought', 'hub']) {
    assert.equal(s.agents.find((x) => x.id === id).standing, 2500000000, `${id} still holds its quarter`);
  }
});

test('agents: a running specialist task allocates from its own pool and provisions over it', () => {
  const s = getFleetSummary([
    { agent_id: 'planner', fleet: 300000000, status: 'working' },
    { agent_id: 'orchestrator', fleet: 1000000, status: 'assigned' },
  ]);
  const planner = s.agents.find((a) => a.id === 'planner');
  assert.equal(planner.standing, 250000000);
  assert.equal(planner.allocated, 300000000);
  assert.equal(planner.provisioned, 50000000);
  assert.equal(planner.total, 300000000);
  assert.equal(planner.available, 0);
  assert.equal(s.agents.find((a) => a.id === 'orchestrator').allocated, 1000000);
  assert.equal(s.provisioned, 50000000);
  assert.equal(s.total, 21550000000);
  assert.equal(s.allocated, 301000000);
  assert.equal(s.available, 21550000000 - 301000000);
});

// --- capabilities and the tool registry ---------------------------------------

test('agents: every specialist has its capabilities, and there is no guardrail capability', () => {
  const expected = {
    orchestrator: ['route-command', 'status'],
    planner: ['plan-goal', 'status'],
    research: ['find-count', 'status'],
    coder: ['write-script', 'status'],
    'computer-use': ['drive-screen', 'status'],
    communicator: ['draft-message', 'format-deliverable', 'status'],
    critic: ['verify-output', 'status'],
  };
  for (const [agent, kinds] of Object.entries(expected)) {
    assert.deepEqual(AGENT_CAPABILITIES[agent].map((c) => c.id), kinds, `${agent} capabilities`);
  }
  for (const [agent, list] of Object.entries(AGENT_CAPABILITIES)) {
    for (const c of list) {
      assert.ok(!/guardrail|policy/i.test(c.id), `${agent}/${c.id} must not be a guardrail`);
    }
  }
  assert.equal(getTool('guardrail'), null);
  assert.equal(getTool('policy'), null);
});

test('agents: the tool registry lists only tools the code can really call', () => {
  // Every listed tool's `run` names a real exported function.
  for (const tool of TOOL_REGISTRY) {
    const fn = command[tool.run] || (awaitImportMemory(tool.run));
    assert.equal(typeof fn, 'function', `tool ${tool.id} must run through a real function (${tool.run})`);
  }
  // Nothing the server cannot do is listed: no code execution, no
  // browser driving, no sending, no guardrail.
  const ids = listTools().map((t) => t.id);
  for (const forbidden of ['execute-script', 'run-script', 'run-code', 'drive-browser', 'drive-screen-tool', 'send-email', 'send-message', 'guardrail', 'policy']) {
    assert.ok(!ids.includes(forbidden), `the registry must not list ${forbidden}`);
  }
  assert.ok(ids.includes('route-command'));
  assert.ok(ids.includes('write-script'));
  assert.ok(ids.includes('verify-output'));
  assert.ok(ids.includes('save-note'));
  assert.ok(ids.includes('recall-notes'));
});

test('agents: discoverTools gives an agent its own tools plus the shared ones', () => {
  const research = discoverTools('research').map((t) => t.id);
  assert.ok(research.includes('find-count'));
  assert.ok(research.includes('status'));
  assert.ok(research.includes('save-note'));
  assert.ok(research.includes('count-tasks'));
  assert.ok(!research.includes('route-command'));
  assert.ok(!research.includes('plan-goal'));
  const planner = discoverTools('planner').map((t) => t.id);
  assert.ok(planner.includes('plan-goal'));
  assert.ok(!planner.includes('find-count'));
  const unknown = discoverTools('no-such-agent').map((t) => t.id);
  assert.ok(unknown.includes('status'));
  assert.ok(!unknown.includes('route-command'));
});

function awaitImportMemory(name) {
  // The memory tools run in lib/ares/memory.js; this helper keeps the
  // registry check synchronous without a top-level await.
  const memoryFns = { saveMemoryNote, recallMemoryNotes };
  return memoryFns[name] || null;
}

// --- the Orchestrator ---------------------------------------------------------

test('agents: the Orchestrator routes the apple command to Research as a simple lookup', () => {
  const routed = routeCommand({ direction: APPLE, inputs: {} });
  assert.equal(routed.kind, 'route');
  assert.equal(routed.decision, 'simple');
  assert.equal(routed.agent, 'research');
  assert.equal(routed.state.openTasks, 0);
});

test('agents: the Orchestrator routes a multi-step goal to the Planner as a workflow', () => {
  const routed = routeCommand({ direction: 'Launch a podcast', inputs: {} });
  assert.equal(routed.decision, 'workflow');
  assert.equal(routed.agent, 'planner');
  assert.ok(Array.isArray(routed.steps) && routed.steps.length > 0);
  const chained = routeCommand({ direction: 'find apples then count them then tell me', inputs: {} });
  assert.equal(chained.decision, 'workflow');
  assert.equal(chained.steps.length, 3);
});

test('agents: the Orchestrator routes a visitor score to Sentinel and a rate to Phalanx', () => {
  assert.equal(routeCommand({ direction: 'Score this visitor', inputs: {} }).agent, 'sentinel');
  assert.equal(routeCommand({ direction: 'Is this rate a flood', inputs: {} }).agent, 'phalanx');
});

test('agents: the Orchestrator asks instead of guessing when the direction is too short', async () => {
  const out = await executeSpecialistTask({
    agentId: 'orchestrator', kind: 'route-command', direction: 'do it', inputs: {}, fleet: 1000000,
  });
  assert.equal(out.executed, false);
  assert.match(out.needs.missing[0].unblock, /say the job in a sentence/);
});

test('agents: the Orchestrator result carries the running tasks as its state', async () => {
  const out = await executeSpecialistTask({
    agentId: 'orchestrator', kind: 'route-command', direction: APPLE, inputs: {}, fleet: 1000000,
    context: { activeTasks: [{ agent_id: 'sentinel', kind: 'score-visitor', status: 'working' }] },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.state.openTasks, 1);
  assert.equal(out.result.state.running[0].agent, 'sentinel');
});

// --- the Planner ---------------------------------------------------------------

test('agents: the Planner splits a chained goal into sequential steps', () => {
  const plan = buildPlan({ goal: 'find apples then count them then tell me' });
  assert.equal(plan.kind, 'plan');
  assert.equal(plan.steps.length, 3);
  assert.deepEqual(plan.steps[0], { id: 'step-1', label: 'find apples', agent: null, dependsOn: [] });
  assert.deepEqual(plan.steps[1].dependsOn, ['step-1']);
  assert.deepEqual(plan.steps[2].dependsOn, ['step-2']);
  assert.deepEqual(plan.parallel, ['step-1']);
});

test('agents: the Planner honours steps given as inputs, with their agents', () => {
  const plan = planGoal({
    direction: 'Launch a podcast',
    inputs: { steps: [{ label: 'record the episode', agent: 'communicator' }, { label: 'cut the audio', agent: 'coder', dependsOn: ['step-1'] }] },
  });
  assert.equal(plan.steps.length, 2);
  assert.equal(plan.steps[0].agent, 'communicator');
  assert.equal(plan.steps[1].agent, 'coder');
  assert.deepEqual(plan.steps[1].dependsOn, ['step-1']);
});

test('agents: the Planner re-plans when a step fails — the step is marked and a retry is appended', () => {
  const out = planGoal({
    direction: 'find apples then count them then tell me',
    inputs: { failedStep: 'step-2' },
  });
  assert.equal(out.revised, true);
  assert.equal(out.failedStep, 'step-2');
  assert.equal(out.steps.find((s) => s.id === 'step-2').status, 'failed');
  const retry = out.steps[out.steps.length - 1];
  assert.match(retry.label, /Retry: count them/);
  assert.deepEqual(retry.dependsOn, ['step-2']);
});

// --- Research ------------------------------------------------------------------

test('agents: Research finds and counts apples through the defined sources, never a total', async () => {
  const out = await executeSpecialistTask({
    agentId: 'research', kind: 'find-count', direction: APPLE, inputs: {}, fleet: 1000000,
    fetchImpl: stubFetchOk,
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.kind, 'find-count-images');
  assert.equal(out.result.sources.find((s) => s.id === 'openverse').count, 123456);
  assert.equal(out.result.sources.find((s) => s.id === 'commons').count, 7890);
  assert.equal(out.result.count, undefined);
  assert.equal(out.result.total, undefined);
});

test('agents: Research with dead sources needs-reports the missing index', async () => {
  const out = await executeSpecialistTask({
    agentId: 'research', kind: 'find-count', direction: APPLE, inputs: {}, fleet: 1000000,
    fetchImpl: stubFetchDead,
  });
  assert.equal(out.executed, false);
  assert.match(out.needs.missing[0].what, /image-search index/);
});

// --- the Coder ------------------------------------------------------------------

test('agents: the Coder writes a node script draft carrying the purpose and the steps', () => {
  const out = writeScript({
    direction: 'Count the apples in the folder',
    inputs: { language: 'node', steps: ['read the folder', 'count the files'] },
  });
  assert.equal(out.kind, 'script');
  assert.equal(out.language, 'node');
  assert.match(out.script, /Count the apples in the folder/);
  assert.match(out.script, /Step 1: read the folder/);
  assert.match(out.script, /Step 2: count the files/);
  assert.match(out.script, /TODO/);
  assert.match(out.note, /never runs them/);
});

test('agents: the Coder writes a python script in python, and defaults to node for an unknown language', () => {
  const py = writeScript({ direction: 'Sort the list', inputs: { language: 'python' } });
  assert.equal(py.language, 'python');
  assert.match(py.script, /^# Sort the list/);
  assert.match(py.script, /def main/);
  const fallback = writeScript({ direction: 'Do the thing', inputs: { language: 'ruby' } });
  assert.equal(fallback.language, 'node');
  assert.match(fallback.script, /async function main/);
});

test('agents: the Coder asked to RUN code needs-reports the missing sandbox', () => {
  const a = assessTask({ agentId: 'coder', kind: 'run-script', direction: 'Run the script', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /sandbox/);
  assert.match(a.missing[0].unblock, /sandboxed runner/);
});

// --- Computer-Use ---------------------------------------------------------------

test('agents: Computer-Use reports the missing browser automation, never pretends to drive a screen', async () => {
  const out = await executeSpecialistTask({
    agentId: 'computer-use', kind: 'drive-screen', direction: 'Click the login button', inputs: {}, fleet: 1000000,
  });
  assert.equal(out.executed, false);
  assert.match(out.needs.missing[0].what, /browser-automation capability/);
  assert.match(out.needs.missing[0].unblock, /headless browser/);
});

// --- the Communicator -------------------------------------------------------------

test('agents: the Communicator drafts a message, labelled draft-only, nothing sent', () => {
  const d = draftMessage({ direction: 'Ask Devan for the parcel photos', inputs: { to: 'Devan' } });
  assert.ok(!d.needs);
  assert.equal(d.result.kind, 'draft');
  assert.match(d.result.text, /Hi Devan,/);
  assert.match(d.result.text, /Ask Devan for the parcel photos/);
  assert.match(d.result.note, /Draft only — nothing was sent/);
});

test('agents: the Communicator asks instead of drafting from a direction too short to use', () => {
  const d = draftMessage({ direction: 'hi', inputs: {} });
  assert.ok(d.needs);
  assert.match(d.needs[0].unblock, /who the message is for/);
});

test('agents: the Communicator formats text as a list, and needs-reports with nothing to format', () => {
  const listed = formatDeliverable({ direction: 'List these', inputs: { text: 'apples; oranges; pears', format: 'list' } });
  assert.equal(listed.result.kind, 'formatted');
  assert.equal(listed.result.format, 'list');
  assert.equal(listed.result.text, '- apples\n- oranges\n- pears');
  const empty = formatDeliverable({ direction: 'Format this', inputs: {} });
  assert.ok(empty.needs);
  assert.match(empty.needs[0].what, /something to format/);
  const summary = formatDeliverable({ direction: 'Summarise this', inputs: { text: 'First sentence. Second sentence. Third sentence.', format: 'summary' } });
  assert.equal(summary.result.text, 'First sentence. Second sentence.');
});

// --- the Critic --------------------------------------------------------------------

test('agents: the Critic passes an answer that carries the original ask, with evidence', () => {
  const v = verifyOutput({
    direction: 'Pictures of apples',
    inputs: { output: 'Openverse returned 123,456 pictures of apples for the search.' },
  });
  assert.ok(!v.needs);
  assert.equal(v.result.kind, 'verification');
  assert.equal(v.result.verdict, 'pass');
  assert.equal(v.result.passed, 1);
  assert.equal(v.result.failed, 0);
  assert.match(v.result.checks[0].evidence, /found "pictures"/);
});

test('agents: the Critic fails an answer missing the ask, and names what is missing', () => {
  const v = verifyOutput({
    direction: 'Find pictures of apples',
    inputs: { output: 'The weather is fine today.' },
  });
  assert.equal(v.result.verdict, 'fail');
  assert.equal(v.result.passed, 0);
  assert.equal(v.result.failed, 1);
  assert.match(v.result.checks[0].evidence, /missing from the output: find, pictures, apples/);
});

test('agents: the Critic with no finished answer needs-reports instead of inventing a verdict', () => {
  const v = verifyOutput({ direction: 'Check this', inputs: {} });
  assert.ok(v.needs);
  assert.match(v.needs[0].what, /The finished answer/);
});

test('agents: the Critic cites supplied test numbers only when they are given', () => {
  const withNumbers = verifyOutput({
    direction: 'All tests pass',
    inputs: { output: 'All tests pass.', testResults: { passed: 68, failed: 0 } },
  });
  assert.deepEqual(withNumbers.result.testResults, { passed: 68, failed: 0 });
  const without = verifyOutput({
    direction: 'All tests pass',
    inputs: { output: 'All tests pass.' },
  });
  assert.equal(without.result.testResults, undefined);
});

// --- assessment and execution routing -----------------------------------------------

test('agents: a specialist kind assesses executable with the specialist flag, and runs through the specialist executor', async () => {
  const a = assessTask({ agentId: 'planner', kind: 'plan-goal', direction: 'Launch a podcast', inputs: {} });
  assert.equal(a.executable, true);
  assert.equal(a.specialist, true);
  const out = await executeSpecialistTask({
    agentId: 'planner', kind: 'plan-goal', direction: 'Launch a podcast', inputs: {}, fleet: 1000000,
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.kind, 'plan');
  const sync = executeTask({ agentId: 'planner', kind: 'plan-goal', direction: 'Launch a podcast', inputs: {} });
  assert.equal(sync.executed, false);
  assert.match(sync.needs.missing[0].what, /specialist executor/);
});

test('agents: a specialist status read answers with its own pool', async () => {
  const out = await executeSpecialistTask({
    agentId: 'orchestrator', kind: 'status', direction: 'Report status', inputs: {}, fleet: 1000000,
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.name, 'Orchestrator');
  assert.equal(out.result.fleetTotal, 10000000000);
  const critic = await executeSpecialistTask({
    agentId: 'critic', kind: 'status', direction: 'Report status', inputs: {}, fleet: 1000000,
  });
  assert.equal(critic.result.fleetTotal, 250000000);
});

test('agents: a job on the wrong agent names the right one — including a specialist job', () => {
  const a = assessTask({ agentId: 'sentinel', kind: 'plan-goal', direction: 'Plan this', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].unblock, /assign this direction to Planner instead/);
  const b = assessTask({ agentId: 'planner', kind: 'score-visitor', direction: 'Score this', inputs: {} });
  assert.equal(b.executable, false);
  assert.match(b.missing[0].unblock, /assign this direction to Sentinel instead/);
});

// --- the memory store ------------------------------------------------------------------

test('agents: a memory note record is a done row of kind memory-note, never a task', () => {
  const row = noteRecord({ agentId: 'orchestrator', key: 'apple-count', note: 'Openverse said 123,456.', tags: ['apples'] });
  assert.equal(row.kind, MEMORY_KIND);
  assert.equal(row.kind, 'memory-note');
  assert.equal(row.status, 'done');
  assert.equal(row.direction, 'apple-count');
  assert.equal(row.inputs.note, 'Openverse said 123,456.');
  assert.deepEqual(row.inputs.tags, ['apples']);
  const back = noteFromRow(row);
  assert.equal(back.key, 'apple-count');
  assert.equal(back.note, 'Openverse said 123,456.');
  assert.equal(noteFromRow({ kind: 'general', direction: 'x', inputs: {} }), null);
  assert.equal(noteFromRow(null), null);
});

test('agents: matchNotes filters by a word and puts the newest first', () => {
  const notes = [
    { key: 'apple-count', note: 'Openverse said 123,456.', tags: [], createdAt: '2026-11-30T10:00:00.000Z' },
    { key: 'miles-vault', note: 'The vault ring is set.', tags: ['miles'], createdAt: '2026-11-30T12:00:00.000Z' },
    { key: 'apple-pie', note: 'Bake at 190.', tags: ['apples'], createdAt: '2026-11-30T11:00:00.000Z' },
  ];
  const apples = matchNotes(notes, 'apple');
  assert.deepEqual(apples.map((n) => n.key), ['apple-pie', 'apple-count']);
  assert.deepEqual(matchNotes(notes, 'miles').map((n) => n.key), ['miles-vault']);
  assert.equal(matchNotes(notes, '').length, 3);
});

test('agents: taskContext carries the task and the running tasks as plain summaries', () => {
  const ctx = taskContext({
    task: { id: 't1', agent_id: 'orchestrator', kind: 'route-command', direction: 'Go', status: 'working' },
    prior: [{ id: 't0', agent_id: 'sentinel', kind: 'score-visitor', status: 'working' }],
  });
  assert.equal(ctx.task.agent, 'orchestrator');
  assert.equal(ctx.prior.length, 1);
  assert.equal(ctx.prior[0].agent, 'sentinel');
});

test('agents: memory notes save and recall through a fake table', async () => {
  const db = fakeDb();
  const saved = await saveMemoryNote(db, { agentId: 'orchestrator', key: 'apple-count', note: 'Openverse said 123,456.', tags: ['apples'] });
  assert.ok(saved);
  assert.equal(saved.key, 'apple-count');
  await saveMemoryNote(db, { agentId: 'planner', key: 'podcast-plan', note: 'Record first, cut second.', tags: [] });
  const apples = await recallMemoryNotes(db, { query: 'apple' });
  assert.equal(apples.length, 1);
  assert.equal(apples[0].note, 'Openverse said 123,456.');
  const all = await recallMemoryNotes(db, {});
  assert.equal(all.length, 2);
  assert.equal(await saveMemoryNote(db, { agentId: 'orchestrator', key: '', note: 'x' }), null);
  assert.equal(await saveMemoryNote(db, { agentId: 'orchestrator', key: 'k', note: '' }), null);
  assert.deepEqual(await recallMemoryNotes(null, {}), []);
});

// --- file-shape pins ---------------------------------------------------------------------

test('agents: the staged agents SQL widens the agent check to all eleven, and nothing else', () => {
  const sql = src('../supabase/ares-command-agents.sql');
  for (const id of ['sentinel', 'phalanx', 'dreadnought', 'hub', 'orchestrator', 'planner', 'research', 'coder', 'computer-use', 'communicator', 'critic']) {
    assert.ok(sql.includes(`'${id}'`), `the SQL must allow agent ${id}`);
  }
  assert.match(sql, /STAGED — NOT RUN/);
  assert.match(sql, /drop constraint/i);
  assert.ok(!/drop table/i.test(sql));
  assert.ok(!/delete from/i.test(sql));
});

test('agents: the route serves the registry, the memory notes, and the specialist executor', () => {
  const route = src('../app/api/ares/command/route.js');
  assert.match(route, /executeSpecialistTask/);
  assert.match(route, /listTools/);
  assert.match(route, /recallMemoryNotes/);
  assert.match(route, /saveMemoryNote/);
  assert.match(route, /MEMORY_KIND/);
  assert.match(route, /standingPoolFor/);
  assert.match(route, /\.neq\('kind', MEMORY_KIND\)/);
  assert.match(route, /ALL_AGENTS/);
  assert.match(route, /assessment\.specialist/);
});

test('agents: the panel shows the new standing force, the specialists, and the memory notes', () => {
  const panel = src('../components/ares/CommandPanel.jsx');
  assert.match(panel, /twenty-one billion five hundred million/);
  assert.match(panel, /Memory/);
  assert.match(panel, /kind === 'plan'/);
  assert.match(panel, /kind === 'script'/);
  assert.match(panel, /kind === 'draft'/);
  assert.match(panel, /kind === 'verification'/);
  assert.match(panel, /kind === 'route'/);
  assert.match(panel, /SAVE NOTE|Save note/i);
});
