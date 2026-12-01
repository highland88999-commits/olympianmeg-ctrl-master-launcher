// ARES command space — Round 6: honeypot-capture (Merlin, Nov 30 ~23:34).
// "Add a command I can give them. Honey pot and capture in passing any
// bot that engages with the honey pot." Dreadnought owns the capture;
// Hub may route it. Travel (Nov 30 ~23:36): the capture agents travel
// as ordinary traffic — plain browser headers, host to host — and the
// capture itself still happens only on the Olympus honeypot.
//
// Honesty pins: the armed routes match the repo's honeypot route files;
// captures come only from the trap records (never invented); while the
// last live probe says the trap leg does not fire, the command ends in
// a needs-report naming the broken leg — never a pretend capture; a
// capture newer than the probe proves the leg fires again; travel legs
// report reached or blocked honestly; no remote trapping is ever claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  parseCommand,
  assessTask,
  executeHoneypotCapture,
  executeGeneralTask,
  HONEYPOT_ROUTES,
  TRAP_LAST_PROBE,
  TRAFFIC_USER_AGENT,
  HONEYPOT_REFERER,
  AGENT_CAPABILITIES,
  getCommandAgent,
} from '../lib/ares/command.js';
import { scoreRequest } from '../lib/ares/heuristics.js';

const REPO = fileURLToPath(new URL('../', import.meta.url));

const OLD_CAPTURES = [
  { fingerprint: 'bcf2e9e7f83e', reason: 'Extra-malicious attack', score: 75, hits: 3, firstSeen: '2026-11-27T10:00:00Z', lastSeen: '2026-11-28T10:00:00Z' },
  { fingerprint: '1a63a8fa7923', reason: 'Extra-malicious attack', score: 75, hits: 1, firstSeen: '2026-11-28T10:00:00Z', lastSeen: '2026-11-28T12:00:00Z' },
];
// Last seen after the probe — a capture newer than the probe proves
// the trap leg fires again.
const NEW_CAPTURE = { fingerprint: 'deadbeef1234', reason: 'Extra-malicious attack', score: 75, hits: 1, firstSeen: '2026-12-01T06:00:00Z', lastSeen: '2026-12-01T06:00:00Z' };

const fakeCaptures = (rows) => async () => rows;
const baseArgs = (over = {}) => ({
  agentId: 'dreadnought',
  direction: 'Honeypot — capture any bot that engages',
  inputs: {},
  fleet: 1000000,
  provisioned: 0,
  fetchImpl: undefined,
  context: { readCaptures: fakeCaptures(OLD_CAPTURES) },
  ...over,
});

// --- The armed routes -------------------------------------------------------

test('honeypot: the armed routes are the 27 /api/honeypot/* routes, unique', () => {
  assert.equal(HONEYPOT_ROUTES.length, 27);
  const paths = HONEYPOT_ROUTES.map((r) => r.path);
  assert.equal(new Set(paths).size, 27);
  for (const p of paths) assert.ok(p.startsWith('/api/honeypot/'), `${p} is a honeypot route`);
});

test('honeypot: the armed-routes list matches the repo’s honeypot route files exactly', () => {
  const dir = `${REPO}app/api/honeypot`;
  const names = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  assert.equal(names.length, 27);
  const fromFiles = names.map((name) => {
    const src = readFileSync(`${dir}/${name}/route.js`, 'utf-8');
    const trap = src.match(/handleTrap\(request,\s*'([^']+)'/);
    assert.ok(trap, `${name}/route.js must call handleTrap with its path`);
    const bait = src.match(/fakeBaitFor\('([^']+)'/);
    return { path: trap[1], bait: bait ? bait[1] : null };
  });
  const listed = [...HONEYPOT_ROUTES].sort((a, b) => (a.path < b.path ? -1 : 1));
  const files = [...fromFiles].sort((a, b) => (a.path < b.path ? -1 : 1));
  assert.deepEqual(listed, files);
});

// --- The recorded probe -----------------------------------------------------

test('honeypot: the last live probe says the trap leg does not fire', () => {
  assert.equal(TRAP_LAST_PROBE.fired, false);
  assert.ok(!Number.isNaN(Date.parse(TRAP_LAST_PROBE.at)), 'the probe has a real date');
  assert.equal(TRAP_LAST_PROBE.probes.length, 2);
  for (const p of TRAP_LAST_PROBE.probes) {
    assert.equal(p.score, 75);
    assert.match(p.result, /403/);
  }
  assert.ok(TRAP_LAST_PROBE.probes.some((p) => p.userAgent.includes('sqlmap')));
  assert.ok(TRAP_LAST_PROBE.probes.some((p) => p.userAgent.includes('Nikto')));
});

// --- Parsing -----------------------------------------------------------------

test('honeypot: Merlin’s exact wording parses to honeypot-capture', () => {
  assert.deepEqual(
    parseCommand('HONEYPOT — CAPTURE ANY BOT THAT ENGAGES'),
    { type: 'honeypot-capture' },
  );
  assert.deepEqual(
    parseCommand('honeypot and capture any bot that engages with the honey pot'),
    { type: 'honeypot-capture' },
  );
  assert.deepEqual(
    parseCommand('arm the honeypot and capture bots'),
    { type: 'honeypot-capture' },
  );
  assert.deepEqual(
    parseCommand('trap any bot that engages with the honeypot'),
    { type: 'honeypot-capture' },
  );
});

test('honeypot: nearby directions do NOT parse to honeypot-capture', () => {
  assert.deepEqual(parseCommand('find pictures of a honeypot'), { type: 'find-count-images', topic: 'honeypot', subject: 'honeypot' });
  assert.deepEqual(
    parseCommand('FIND EVERY PICTURE OF AN APPLE ON THE INTERNET AND BRING ME BACK A COUNT OF HOW MANY THERE ARE'),
    { type: 'find-count-images', topic: 'apple', subject: 'APPLE' },
  );
  assert.equal(parseCommand('ban this visitor'), null);
  assert.equal(parseCommand('capture the flag'), null);
});

// --- Assessment ---------------------------------------------------------------

test('honeypot: Dreadnought and Hub can run it; Sentinel is sent to Dreadnought', () => {
  const d = assessTask({ agentId: 'dreadnought', kind: 'honeypot-capture', direction: 'Honeypot — capture any bot that engages', inputs: {} });
  assert.equal(d.executable, true);
  assert.deepEqual(d.intent, { type: 'honeypot-capture' });
  const h = assessTask({ agentId: 'hub', kind: 'honeypot-capture', direction: 'Honeypot — capture any bot that engages', inputs: {} });
  assert.equal(h.executable, true);
  assert.deepEqual(h.intent, { type: 'honeypot-capture' });
  const s = assessTask({ agentId: 'sentinel', kind: 'honeypot-capture', direction: 'Honeypot — capture any bot that engages', inputs: {} });
  assert.equal(s.executable, false);
  assert.match(s.missing[0].what, /Dreadnought/);
});

test('honeypot: a free-form honeypot command parses to the intent', () => {
  const a = assessTask({ agentId: 'dreadnought', kind: 'general', direction: 'honeypot and capture any bot that engages', inputs: {} });
  assert.equal(a.executable, true);
  assert.deepEqual(a.intent, { type: 'honeypot-capture' });
});

test('honeypot: there is no guardrail agent to assign it to', () => {
  assert.equal(getCommandAgent('guardrail'), null);
  const a = assessTask({ agentId: 'guardrail', kind: 'honeypot-capture', direction: 'Honeypot — capture any bot that engages', inputs: {} });
  assert.equal(a.executable, false);
});

// --- Capabilities ---------------------------------------------------------------

test('honeypot: Dreadnought and Hub list the capability; no guardrail capability exists', () => {
  const d = AGENT_CAPABILITIES.dreadnought.find((c) => c.id === 'honeypot-capture');
  assert.ok(d);
  assert.match(d.description, /only ever trapped on the Olympus honeypot/);
  const h = AGENT_CAPABILITIES.hub.find((c) => c.id === 'honeypot-capture');
  assert.ok(h);
  assert.match(h.description, /Dreadnought/);
  for (const [agentId, list] of Object.entries(AGENT_CAPABILITIES)) {
    for (const c of list) assert.ok(!/guardrail|policy/i.test(c.id), `${agentId}/${c.id} must not be a guardrail`);
  }
});

// --- The executor: captures and the trap leg ------------------------------------

test('honeypot: old captures only + the probe says broken -> needs naming the trap leg', async () => {
  const out = await executeHoneypotCapture(baseArgs());
  assert.equal(out.executed, false);
  const missing = out.needs.missing;
  assert.ok(missing.some((m) => /working trap leg/.test(m.what)), 'the trap leg is named as missing');
  assert.ok(missing.every((m) => m.what && m.why && m.unblock), 'every missing entry has what/why/unblock');
  // The state rides along in the needs-report: armed routes, captures
  // so far, and the trap leg — the keeper sees what is true.
  assert.equal(out.needs.armed.length, 27);
  assert.equal(out.needs.captures.length, 2);
  assert.equal(out.needs.captures[0].fingerprint, 'bcf2e9e7f83e');
  assert.equal(out.needs.trapLeg, 'broken');
  assert.equal(out.needs.kind, 'honeypot-capture');
});

test('honeypot: a capture newer than the probe proves the leg fires — done', async () => {
  const out = await executeHoneypotCapture(baseArgs({
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, true);
  const r = out.result;
  assert.equal(r.kind, 'honeypot-capture');
  assert.equal(r.owner, 'dreadnought');
  assert.equal(r.routedVia, null);
  assert.equal(r.trapLeg, 'firing');
  assert.equal(r.captureCount, 3);
  assert.equal(r.armed.length, 27);
  assert.equal(r.captures[2].fingerprint, 'deadbeef1234');
  assert.equal(r.fleet, 1000000);
  assert.equal(r.provisioned, 0);
});

test('honeypot: the trap records cannot be read -> needs naming ares_trapped', async () => {
  const out = await executeHoneypotCapture(baseArgs({ context: { readCaptures: async () => null } }));
  assert.equal(out.executed, false);
  assert.ok(out.needs.missing.some((m) => /live read of the trap records/.test(m.what) && /ares_trapped/.test(m.why)));
  const out2 = await executeHoneypotCapture(baseArgs({ context: {} }));
  assert.equal(out2.executed, false);
  assert.ok(out2.needs.missing.some((m) => /live read of the trap records/.test(m.what)));
  const out3 = await executeHoneypotCapture(baseArgs({ context: null }));
  assert.equal(out3.executed, false);
  assert.ok(out3.needs.missing.some((m) => /live read of the trap records/.test(m.what)));
});

test('honeypot: Hub routes it — owner stays Dreadnought', async () => {
  const out = await executeHoneypotCapture(baseArgs({
    agentId: 'hub',
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, true);
  assert.equal(out.result.owner, 'dreadnought');
  assert.equal(out.result.routedVia, 'hub');
});

test('honeypot: no remote trapping is ever claimed', async () => {
  const out = await executeHoneypotCapture(baseArgs({
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, true);
  assert.equal(out.result.remoteTrap, undefined);
  assert.equal(out.result.trappedRemotely, undefined);
  assert.match(out.result.note, /cannot trap a bot on a remote server/);
  assert.match(out.result.note, /only on the Olympus honeypot/);
});

// --- Travel as ordinary traffic --------------------------------------------------

test('honeypot: travel goes out as ordinary traffic — plain browser UA, honeypot referer', async () => {
  const seen = [];
  const stubFetch = async (url, opts = {}) => {
    seen.push({ url: String(url), headers: opts.headers || {} });
    return new Response('{}', { status: 200, headers: { 'Content-Type': 'text/html' } });
  };
  const out = await executeHoneypotCapture(baseArgs({
    inputs: { targets: ['example.com'] },
    fetchImpl: stubFetch,
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'https://example.com');
  assert.equal(seen[0].headers['user-agent'], TRAFFIC_USER_AGENT);
  assert.equal(seen[0].headers.referer, HONEYPOT_REFERER);
  assert.match(seen[0].headers.accept, /text\/html/);
  assert.doesNotMatch(seen[0].headers.accept, /application\/json/);
  assert.equal(out.result.travelled.length, 1);
  assert.equal(out.result.travelled[0].reached, true);
  assert.equal(out.result.travelled[0].status, 200);
});

test('honeypot: the traffic user-agent does not trip the bot signals', () => {
  assert.ok(!/sqlmap|nikto|nmap|masscan/i.test(TRAFFIC_USER_AGENT), 'no scanner token in the traffic UA');
  const headers = { accept: 'text/html', 'accept-language': 'en-US,en;q=0.9' };
  assert.ok(scoreRequest({ userAgent: TRAFFIC_USER_AGENT, path: '/', headers }).score < 40);
  assert.ok(scoreRequest({ userAgent: TRAFFIC_USER_AGENT, path: '/api/honeypot/env', headers }).score < 40);
  // Contrast: the pinned harvester signature scores 75.
  assert.equal(scoreRequest({ userAgent: 'sqlmap/1.7.2#stable', path: '/.env', headers: {} }).score, 75);
});

test('honeypot: a host that blocks the travel -> needs naming the host', async () => {
  const blocked = async () => new Response('forbidden', { status: 403 });
  const out = await executeHoneypotCapture(baseArgs({
    inputs: { targets: ['blocked.example'] },
    fetchImpl: blocked,
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, false);
  assert.ok(out.needs.missing.some((m) => /reach blocked\.example as ordinary traffic/.test(m.what)));
  assert.equal(out.needs.travelled[0].reached, false);
  assert.equal(out.needs.travelled[0].status, 403);
});

test('honeypot: a host that cannot be reached -> needs naming the host', async () => {
  const down = async () => { throw new Error('conn refused'); };
  const out = await executeHoneypotCapture(baseArgs({
    inputs: { targets: ['down.example'] },
    fetchImpl: down,
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, false);
  assert.ok(out.needs.missing.some((m) => /reach down\.example as ordinary traffic/.test(m.what)));
  assert.match(out.needs.missing[0].why, /could not be reached/);
});

test('honeypot: travel with no fetch at all -> needs naming outbound fetch', async () => {
  const out = await executeHoneypotCapture(baseArgs({
    inputs: { targets: ['example.com'] },
    fetchImpl: null,
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, false);
  assert.ok(out.needs.missing.some((m) => /outbound fetch for travel/.test(m.what)));
});

test('honeypot: no targets -> no travel is attempted', async () => {
  let calls = 0;
  const stubFetch = async () => {
    calls += 1;
    return new Response('{}', { status: 200 });
  };
  const out = await executeHoneypotCapture(baseArgs({
    inputs: { targets: [] },
    fetchImpl: stubFetch,
    context: { readCaptures: fakeCaptures([...OLD_CAPTURES, NEW_CAPTURE]) },
  }));
  assert.equal(out.executed, true);
  assert.equal(calls, 0);
  assert.deepEqual(out.result.travelled, []);
});

// --- Delegation through the general executor ---------------------------------------

test('honeypot: the general executor runs the honeypot intent', async () => {
  const out = await executeGeneralTask({
    agentId: 'dreadnought',
    direction: 'honeypot and capture any bot that engages',
    inputs: {},
    fleet: 1000000,
    provisioned: 0,
    intent: { type: 'honeypot-capture' },
    fetchImpl: undefined,
    context: { readCaptures: fakeCaptures(OLD_CAPTURES) },
  });
  assert.equal(out.executed, false);
  assert.ok(out.needs.missing.some((m) => /working trap leg/.test(m.what)));
});

// --- File-shape pins --------------------------------------------------------------

test('honeypot: the route reads ares_trapped and passes the read to the executor', () => {
  const src = readFileSync(`${REPO}app/api/ares/command/route.js`, 'utf-8');
  assert.ok(src.includes('readCaptures'), 'route.js defines readCaptures');
  assert.ok(src.includes("from('ares_trapped')"), 'readCaptures reads public.ares_trapped');
  assert.ok(src.includes("slice(0, 12)"), 'only the 12-char fingerprint leaves the database');
  assert.ok(src.includes('first_seen, last_seen'), 'captures carry first and last seen');
  const passes = src.split('readCaptures: () => readCaptures(db)').length - 1;
  assert.equal(passes, 2, 'readCaptures is passed in the context in both the retry and create paths');
});

test('honeypot: the panel offers the job, renders the result, and shows the state on needs', () => {
  const src = readFileSync(`${REPO}components/ares/CommandPanel.jsx`, 'utf-8');
  assert.ok(src.includes("'honeypot-capture':"), 'the panel has a honeypot-capture job template');
  assert.ok(src.includes('"targets": []'), 'the template carries the optional targets input');
  assert.ok(src.includes("kind === 'honeypot-capture'"), 'the panel renders the honeypot-capture result and hint');
  assert.ok(src.includes("result.kind === 'honeypot-capture'"), 'DoneResult has a honeypot-capture branch');
  assert.ok(src.includes("needs?.kind === 'honeypot-capture'"), 'NeedsReport shows the honeypot state');
  assert.ok(src.includes('The honeypot is armed on'), 'the armed-routes line renders');
  assert.ok(src.includes('Travelled to'), 'the travel legs render');
});
