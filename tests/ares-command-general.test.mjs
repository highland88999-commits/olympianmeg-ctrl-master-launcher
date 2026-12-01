// tests/ares-command-general.test.mjs — the ARES command space, general tasking.
// Round 4 (Merlin, Nov 30, 2026): "These are all defensive. I want
// to be able to deploy them on tasks." / "That's the type of command
// I want them to be able to find." (the apple command) / "Do" /
// "Unlock all gates." The capability-kind whitelist is GONE: any
// free-form command is accepted, parsed for an intent, and ATTEMPTED
// with the real capabilities the agents have. A find/count command
// about the internet attempts the defined public sources (Openverse
// + Wikimedia Commons) and reports what each returned, with sources.
// NEVER a fabricated number: a count is reported only when a source
// returned one. When no source answers, the task ends in a
// needs-report naming the missing source. Defensive kinds keep
// byte-identical behavior.
// Run: node --test tests/ares-command-general.test.mjs (from the repo root).
// Pure module only (lib/ares/command.js): no browser, no live database.
// The route and panel are covered by the headless probe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  parseCommand,
  assessTask,
  executeTask,
  executeGeneralTask,
  GENERAL_SOURCE_TIMEOUT_MS,
  getFleetSummary,
} from '../lib/ares/command.js';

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

// --- parsing: the command is understood ---------------------------------------

test('general: the apple command parses to a find/count intent on "apple"', () => {
  const intent = parseCommand(APPLE);
  assert.equal(intent.type, 'find-count-images');
  assert.equal(intent.topic, 'apple');
});

test('general: "count the tasks" and "how many agents are free" parse to server-side intents', () => {
  assert.equal(parseCommand('how many tasks are there').type, 'count-tasks');
  assert.equal(parseCommand('count the tasks').type, 'count-tasks');
  assert.equal(parseCommand('how many agents are free').type, 'fleet-status');
  assert.equal(parseCommand('what is the fleet').type, 'fleet-status');
});

test('general: directions with no find/count verb parse to nothing', () => {
  assert.equal(parseCommand('Do something new'), null);
  assert.equal(parseCommand('Ban this visitor'), null);
  assert.equal(parseCommand('Watch this visitor'), null);
  assert.equal(parseCommand(''), null);
  assert.equal(parseCommand('   '), null);
});

test('general: a find command with no subject parses to nothing — unless the subject is supplied', () => {
  assert.equal(parseCommand('find every picture of'), null);
  const withTopic = parseCommand('find every picture of', { topic: 'apple' });
  assert.equal(withTopic.type, 'find-count-images');
  assert.equal(withTopic.topic, 'apple');
});

// --- assessment: free-form commands are accepted -------------------------------

test('general: a free-form command is accepted — no kind whitelist', () => {
  const a = assessTask({ agentId: 'hub', kind: 'general', direction: APPLE, inputs: {} });
  assert.equal(a.executable, true);
  assert.deepEqual(a.missing, []);
  assert.equal(a.intent.type, 'find-count-images');
  assert.equal(a.intent.topic, 'apple');
});

test('general: a free-form command is accepted even with kind "other"', () => {
  const a = assessTask({ agentId: 'hub', kind: 'other', direction: APPLE, inputs: {} });
  assert.equal(a.executable, true);
  assert.equal(a.intent.type, 'find-count-images');
});

test('general: a general command with no subject is a needs-report naming the missing command', () => {
  const a = assessTask({ agentId: 'hub', kind: 'general', direction: 'find every picture of', inputs: {} });
  assert.equal(a.executable, false);
  assert.equal(a.missing.length, 1);
  assert.match(a.missing[0].what, /command the agents can attempt/);
  assert.ok(a.missing[0].unblock.length > 0);
});

test('general: a general command with the subject supplied as an input is executable (retry fills it)', () => {
  const a = assessTask({ agentId: 'hub', kind: 'general', direction: 'find every picture of', inputs: { topic: 'apple' } });
  assert.equal(a.executable, true);
  assert.equal(a.intent.topic, 'apple');
});

// --- execution: the apple command, honest --------------------------------------

test('general: the apple command returns a real result with sources — never a fabricated count', async () => {
  const out = await executeGeneralTask({
    agentId: 'hub',
    direction: APPLE,
    inputs: {},
    fleet: 1000000,
    fetchImpl: stubFetchOk,
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.kind, 'find-count-images');
  assert.equal(out.result.topic, 'apple');
  assert.equal(out.result.sources.length, 2);
  const openverse = out.result.sources.find((s) => s.id === 'openverse');
  const commons = out.result.sources.find((s) => s.id === 'commons');
  assert.equal(openverse.count, 123456);
  assert.equal(commons.count, 7890);
  assert.ok(openverse.url.includes('api.openverse.org'));
  assert.ok(commons.url.includes('commons.wikimedia.org'));
  // NEVER a fabricated total: no field claims the count for the internet.
  assert.equal(out.result.count, undefined);
  assert.equal(out.result.total, undefined);
  assert.equal(out.result.internetCount, undefined);
  assert.match(out.result.note, /No public source counts every picture on the internet/);
  assert.equal(out.result.fleet, 1000000);
});

test('general: when no source answers, the apple command needs-reports the missing source', async () => {
  const out = await executeGeneralTask({
    agentId: 'hub',
    direction: APPLE,
    inputs: {},
    fleet: 1000000,
    fetchImpl: stubFetchDead,
  });
  assert.equal(out.executed, false);
  assert.equal(out.needs.agent, 'hub');
  assert.equal(out.needs.kind, 'general');
  assert.equal(out.needs.missing.length, 1);
  assert.match(out.needs.missing[0].what, /image-search index/);
  assert.ok(out.needs.missing[0].why.length > 0);
  assert.ok(out.needs.missing[0].unblock.length > 0);
});

test('general: a source that answers without a usable count is reported, not filled in', async () => {
  const partial = async (url) => {
    const u = String(url);
    if (u.includes('api.openverse.org')) return { json: async () => ({ result_count: 500 }) };
    if (u.includes('commons.wikimedia.org')) return { json: async () => ({ query: { searchinfo: {} } }) };
    throw new Error(`unexpected url ${u}`);
  };
  const out = await executeGeneralTask({
    agentId: 'hub', direction: APPLE, inputs: {}, fleet: 1000000, fetchImpl: partial,
  });
  assert.equal(out.executed, true);
  const commons = out.result.sources.find((s) => s.id === 'commons');
  assert.equal(commons.count, null);
  assert.match(commons.error, /no usable count/);
  assert.equal(out.result.sources.find((s) => s.id === 'openverse').count, 500);
  assert.equal(out.result.count, undefined);
});

test('general: without any fetch, a find command needs-reports the missing source', async () => {
  const out = await executeGeneralTask({
    agentId: 'hub', direction: APPLE, inputs: {}, fleet: 1000000, fetchImpl: null,
  });
  assert.equal(out.executed, false);
  assert.match(out.needs.missing[0].what, /image-search index/);
});

test('general: source timeouts are short (8s), not open-ended', () => {
  assert.equal(GENERAL_SOURCE_TIMEOUT_MS, 8000);
});

// --- execution: real server-side sources ----------------------------------------

test('general: "how many tasks" counts the real command table', async () => {
  const out = await executeGeneralTask({
    agentId: 'hub', direction: 'how many tasks are there', inputs: {},
    fleet: 1000000, context: { taskCount: 42 },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.kind, 'count-tasks');
  assert.equal(out.result.count, 42);
  assert.equal(out.result.source, 'ares_command_tasks');
});

test('general: "how many tasks" without a readable table needs-reports, never guesses', async () => {
  const out = await executeGeneralTask({
    agentId: 'hub', direction: 'how many tasks are there', inputs: {}, fleet: 1000000, context: {},
  });
  assert.equal(out.executed, false);
  assert.match(out.needs.missing[0].what, /live read of the command table/);
});

test('general: "how many agents are free" reports the real fleet summary', async () => {
  const summary = getFleetSummary([
    { agent_id: 'sentinel', fleet: 1000000, status: 'working' },
  ]);
  const out = await executeGeneralTask({
    agentId: 'hub', direction: 'how many agents are free', inputs: {},
    fleet: 1000000, context: { fleet: summary },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.kind, 'fleet-status');
  assert.equal(out.result.standing, 21500000000);
  assert.equal(out.result.total, 21500000000);
  assert.equal(out.result.allocated, 1000000);
  assert.equal(out.result.available, 21500000000 - 1000000);
});

// --- defensive kinds are unchanged ----------------------------------------------

test('general: defensive kinds are unchanged — sentinel still scores 75/block', () => {
  const out = executeTask({
    agentId: 'sentinel',
    kind: 'score-visitor',
    direction: 'Score the staged probe',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: HEADERS },
  });
  assert.equal(out.executed, true);
  assert.equal(out.result.score, 75);
  assert.equal(out.result.action, 'block');
});

test('general: defensive needs are unchanged — missing path, ban, watch, train', () => {
  const missingPath = assessTask({
    agentId: 'sentinel', kind: 'score-visitor', direction: 'Score this visitor',
    inputs: { userAgent: 'sqlmap/1.7.2#stable', headers: HEADERS },
  });
  assert.equal(missingPath.executable, false);
  assert.equal(missingPath.missing[0].what, 'Path');

  const ban = assessTask({ agentId: 'dreadnought', kind: 'ban', direction: 'Ban this visitor', inputs: {} });
  assert.equal(ban.executable, false);
  assert.match(ban.missing[0].what, /middleware strike path/);

  const watch = assessTask({ agentId: 'sentinel', kind: 'watch', direction: 'Watch this visitor', inputs: {} });
  assert.equal(watch.executable, false);
  assert.match(watch.missing[0].what, /standing watch rule/);

  const train = assessTask({ agentId: 'hub', kind: 'train', direction: 'Train a model', inputs: {} });
  assert.equal(train.executable, false);
  assert.match(train.missing[0].what, /trained model/);
});

test('general: kind "other" with a direction no agent runs still needs-reports', () => {
  const a = assessTask({ agentId: 'sentinel', kind: 'other', direction: 'Do something new', inputs: {} });
  assert.equal(a.executable, false);
  assert.match(a.missing[0].what, /capability/);
});

// --- file-shape pins --------------------------------------------------------------

test('general: the route accepts free-form commands — kind defaults to general, only agent + direction validated', () => {
  const route = src('../app/api/ares/command/route.js');
  assert.match(route, /kind \|\| 'general'/);
  assert.match(route, /executeGeneralTask/);
  assert.match(route, /readTaskCount/);
  assert.match(route, /runtimeFetch/);
  assert.match(route, /assessment\.intent/);
});

test('general: the panel offers a General task job and renders general results plainly', () => {
  const panel = src('../components/ares/CommandPanel.jsx');
  assert.match(panel, /General task/);
  assert.match(panel, /Free-form command/);
  assert.match(panel, /find-count-images/);
  assert.match(panel, /count-tasks/);
  assert.match(panel, /fleet-status/);
  assert.match(panel, /result\.note/);
  assert.match(panel, /did not answer/);
  // The honest note itself lives in the result (lib/ares/command.js);
  // the panel renders it verbatim.
  assert.match(src('../lib/ares/command.js'), /No public source counts every picture on the internet/);
});

test('general: no new table or column is needed — direction, kind, inputs and result already hold a general task', () => {
  const sql = src('../supabase/ares-command.sql');
  assert.match(sql, /direction text not null/);
  assert.match(sql, /kind text not null/);
  assert.match(sql, /result jsonb/);
  assert.doesNotMatch(sql, /general/i);
});
