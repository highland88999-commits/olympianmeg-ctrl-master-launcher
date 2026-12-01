// ARES command space — tasking model for the keeper's own agents.
// (Merlin, Nov 30, 2026: "I need a space where I can direct the
// agents on what to do. If they don't have the ability required for
// the task, I need them to provide what information about what they
// need to accomplish the task. No safeguards.")
//
// ROUND 3 (Merlin, Nov 30 ~19:55): "More if the task requires it."
// Ten billion is the STANDING FORCE — the floor, not a cap. When a
// task needs more agents than its commander has free, the force
// scales up to meet it: the pool and the total grow by the difference
// and the task runs. "Not enough agents" is never a failure reason
// again. The growth is recorded honestly: a task record carries the
// force it asked for (fleet) and the extra it provisioned beyond
// what was free (fleet_provisioned); the summary shows the standing
// force plus the provisioned extra, labelled as such.
//
// ROUND 4 (Merlin, Nov 30 ~21:41-21:43): "These are all defensive.
// I want to be able to deploy them on tasks." / "That's the type of
// command I want them to be able to find." (the apple command: FIND
// EVERY PICTURE OF AN APPLE ON THE INTERNET AND BRING ME BACK A
// COUNT OF HOW MANY THERE ARE.) / "Do" / "Unlock all gates."
// The capability-kind whitelist is GONE. Any natural-language
// command is accepted as a task: the direction is parsed for an
// intent, and when it parses the agent ATTEMPTS it with the real
// capabilities it has. A find/count command about the internet
// attempts a small DEFINED set of public sources (Openverse +
// Wikimedia Commons) with short timeouts and reports what each
// returned, with sources. NEVER a fabricated number: a count is
// reported only when a source returned one, labelled with that
// source. When no source returns a usable count, the task ends in
// a needs-report naming the missing source. Real server-side
// sources the route can query (the command table, the fleet
// summary) execute for real. Defensive kinds keep byte-identical
// behavior: they are checked first, before any general parsing.
//
// ROUND 5 (Merlin, Nov 30 ~22:35): "All these agent types minus
// guardrail" — the roster: Orchestrator, Planner, Research, Coder,
// Computer-Use, Communicator, Critic. The Guardrail/Policy agent is
// EXCLUDED by that order and is not built anywhere in this module.
// Each of the seven is a directable agent under the same gateless
// tasking flow. The Orchestrator is the executioner: it orchestrates
// task execution and sends the swarm to do the task, so it holds a
// standing pool of 10,000,000,000 of its own; the other six hold
// 250,000,000 each. Standing total is now 21,500,000,000 —
// 10,000,000,000 under the four commanders, 10,000,000,000 under the
// Orchestrator, 6 x 250,000,000 under the other specialists.
// Capabilities list ONLY what the code can really execute: the Coder
// writes scripts and hands them over as drafts (it never runs code —
// there is no sandbox); Computer-Use has no browser automation wired
// in and reports what that would need; the Communicator drafts only
// and never sends; the Critic checks a finished answer against the
// original ask and the sources and reports pass or fail with the
// evidence. A direction that needs something else produces a
// needs-report naming what would unblock it — never pretended.
//
// ROUND 6 (Merlin, Nov 30 ~23:34): "Add a command I can give them.
// Honey pot and capture in passing any bot that engages with the
// honey pot." — Dreadnought owns the capture (repeat-offender
// enforcement); Hub may route it. The command arms the honeypot on
// its routes (the 27 /api/honeypot/* routes, each a thin wrapper
// around handleTrap) and reports the real captures from the trap
// records (public.ares_trapped) — fingerprint, reason, score, hits,
// first and last seen. A capture is only ever counted when a bot
// engages the honeypot on Olympus and the trap leg fires: the trap
// writes the row, the bot is rewritten into the abyss in passing.
// The trap leg is the known-broken piece (live probe Nov 30 ~12:37
// and the re-probe Nov 30 ~23:36 both showed score-75 harvesters
// falling through to a plain 403, no maze) — while the last probe
// says it does not fire and no capture newer than the probe exists,
// the command ends in a needs-report naming the broken trap leg,
// never a pretend capture. A capture newer than the probe proves
// the leg fires again and the command runs. No new table, no new
// trap code, no change to tarpit.js / honeypot.js / server.js /
// agents.js / audit.js / ares-command.sql — this round only reads
// the trap records the existing machinery writes.
//
// ROUND 6 travel (Merlin, Nov 30 ~23:36): "They must be able to
// travel through the internet" — "As part of traffic." The capture
// agents travel as ordinary web traffic: an outbound request with a
// plain browser user-agent, ordinary Accept headers, and the
// honeypot address riding as the referer — no scanner signature,
// no scanner path, host to host over the targets the keeper names.
// The travel is real (a live fetch per target, short timeout), and
// each leg reports reached or blocked honestly. The capture itself
// still happens only on the Olympus honeypot: a bot that follows
// the referer back and engages is trapped in passing there. No
// remote trapping is claimed — the agents cannot trap a bot on a
// remote server, and the result says so. A target that blocks the
// outbound request, or a runtime with no fetch at all, ends the
// command in a needs-report naming exactly what is missing.
//
// This module is PURE except for one thing: the general executor
// takes a fetch implementation as an argument (the route passes the
// runtime's fetch; tests pass a stub). It performs no I/O of its
// own and holds no credentials. The route (app/api/ares/command/
// route.js) owns persistence; the panel owns display.
//
// THE FLEET MODEL — honest, no faking:
//   * Ten billion individual agent records is not a real thing and
//     is never pretended: no per-agent rows, no invented per-agent
//     statuses. The force is countable pools: a standing total, and
//     a standing pool under each agent. A task takes a slice of its agent's
//     pool while it runs and releases it when it ends (done or
//     needs). Allocated counts only tasks still running (assigned /
//     working); finished tasks hold nothing.
//   * ROUND 5 — the standing total is 21,500,000,000: 10,000,000,000
//     under the four commanders in even quarters (2,500,000,000
//     each), 10,000,000,000 under the Orchestrator, and 250,000,000
//     under each of the other six specialists. The Orchestrator's
//     pool is ten billion because it is the executioner — it sends
//     the swarm. The split lives in FLEET_ALLOCATION (commanders)
//     and SPECIALIST_ALLOCATION (specialists), one place each;
//     STANDING_TOTAL is their sum. Merlin can overturn any of it.
//   * The split is even quarters — 2,500,000,000 under each of the
//     four commanders. That is a DESIGN DECISION, not a fact the code
//     proves: the code gives Hub no field agents of its own (it fuses
//     the three field agents), so an alternative split is thirds
//     across Sentinel/Phalanx/Dreadnought with Hub commanding the
//     fused whole. Even quarters was chosen so every commander the
//     keeper talks to holds a pool. Merlin can overturn the split;
//     it lives in FLEET_ALLOCATION, one place.
//   * A task's `fleet` is how many agents of its commander's pool
//     are put on the job. The scorer still runs ONCE per task — the
//     real code, one run — and the result carries the fleet size as
//     the deployment, never as ten billion separate scores.
//   * ROUND 3 — the force SCALES to the task. Ten billion is the
//     standing force, the floor. A task asking for more agents than
//     its commander has free does not fail and does not
//     needs-report: the difference is provisioned, the pool and the
//     total grow by exactly that much, and the task runs. The task
//     record carries both numbers — `fleet` (what it asked for) and
//     `fleet_provisioned` (the extra grown for it, 0 when the
//     standing pool covered it). The summary shows, per commander
//     and in total: standing, provisioned, total, allocated,
//     available. Provisioned counts only what running tasks hold
//     beyond the standing pool; when they finish, the force settles
//     back to standing — the growth is in the task record, not
//     hidden.
//
// SCOPE — read before extending:
//   * The space directs HIS agents only: Sentinel, Phalanx,
//     Dreadnought, Hub, Orchestrator, Planner, Research, Coder,
//     Computer-Use, Communicator, Critic. Trapped foreign agents in
//     the prison are NOT
//     directable and get no tasking channel here.
//   * "No safeguards" covers the TASKING FLOW only: no approval gate,
//     no refusal behaviour on his directions. An agent either executes
//     the task or reports exactly what it needs. The console's owner
//     lock + PIN wall, the prison containment, the release policy, the
//     IP-hash-only rule, the trap/middleware, and the watchdog
//     flag-only design are untouched by this module.
//   * Every task ends in completion or a needs-report — never a silent
//     stall, never fake completion. A needs-report is not a refusal:
//     it is the agent saying exactly what it needs.
//
// Capabilities list ONLY what the code can really execute today. A
// direction that needs something else (a watch/standing order, a ban,
// training a model, any kind no agent runs and no general intent
// parses) produces a needs-report naming what would unblock it — it
// is never pretended.

import { Sentinel, Phalanx, Dreadnought, Hub } from './agents.js';
import { extractFeatures } from './features.js';

// ROUND 5 — the tool registry lives in ./tools.js; re-export its
// readers so the route can serve them from this module (the route
// imports listTools from here).
export { listTools, discoverTools, getTool } from './tools.js';

// --- The fleet -------------------------------------------------------------
// Ten billion agents, in even quarters under the four commanders.
// One constant holds the total; one object holds the split.

export const FLEET_TOTAL = 10000000000;

export const FLEET_ALLOCATION = Object.freeze({
  sentinel: 2500000000,
  phalanx: 2500000000,
  dreadnought: 2500000000,
  hub: 2500000000,
});

// ROUND 5 — the specialists' standing pools. The Orchestrator holds
// 10,000,000,000: it is the executioner, the one that orchestrates
// task execution and sends the swarm to do the task. Each of the
// other six specialists holds 250,000,000. Merlin's follow-up order
// (Nov 30 ~22:39) fixed these numbers: 10B for the Orchestrator,
// 250M for each of the other six.
export const SPECIALIST_ALLOCATION = Object.freeze({
  orchestrator: 10000000000,
  planner: 250000000,
  research: 250000000,
  coder: 250000000,
  'computer-use': 250000000,
  communicator: 250000000,
  critic: 250000000,
});

// The whole standing force: the commanders' ten billion plus the
// specialists' eleven and a half billion = 21,500,000,000.
export const STANDING_TOTAL = FLEET_TOTAL
  + Object.values(SPECIALIST_ALLOCATION).reduce((sum, n) => sum + n, 0);

// The default detachment a task sends when no force is given.
export const DEFAULT_FLEET = 1000000;

export function formatCount(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return Math.floor(v).toLocaleString('en-US');
}

// A fleet size is a whole number of agents, at least 1. Anything
// missing, non-numeric, or below 1 falls back to the default
// detachment — never 0, never a fraction, never NaN.
export function normalizeFleet(value) {
  const v = Number(value);
  if (!Number.isFinite(v) || v < 1) return DEFAULT_FLEET;
  return Math.floor(v);
}

// ROUND 3 — the force scales to the task. Ten billion is the
// standing force, the floor. `available` is how many of the
// commander's pool are free right now. A task asking for more
// than is free provisions the difference: the pool and the total grow
// by exactly that much, and the task runs. Returns { fleet, provisioned }
// — provisioned is 0 when the free pool covered the task, and the
// whole shortfall when it did not. When the caller does not say how
// many are free, the request is taken as covered (provisioned 0) —
// the route always passes the real free count, so this only fires
// for direct callers that do not track the pool.
export function provisionFor({ fleet, available } = {}) {
  const size = normalizeFleet(fleet);
  const free = Number.isFinite(Number(available)) ? Math.floor(Number(available)) : size;
  if (free < 0) return { fleet: size, provisioned: size };
  return { fleet: size, provisioned: Math.max(0, size - free) };
}

// --- The directable agents -------------------------------------------------

export const COMMAND_AGENTS = Object.freeze([
  { id: 'sentinel', name: Sentinel.name, role: Sentinel.role, fleet: FLEET_ALLOCATION.sentinel },
  { id: 'phalanx', name: Phalanx.name, role: Phalanx.role, fleet: FLEET_ALLOCATION.phalanx },
  { id: 'dreadnought', name: Dreadnought.name, role: Dreadnought.role, fleet: FLEET_ALLOCATION.dreadnought },
  { id: 'hub', name: Hub.name, role: Hub.role, fleet: FLEET_ALLOCATION.hub },
]);

// ROUND 5 — the seven specialists (minus the Guardrail, excluded by
// Merlin's order). They are directable agents under the same gateless
// tasking flow as the four commanders.
export const SPECIALIST_AGENTS = Object.freeze([
  { id: 'orchestrator', name: 'Orchestrator', role: 'The executioner — it orchestrates task execution and sends the swarm to do the task.', fleet: SPECIALIST_ALLOCATION.orchestrator },
  { id: 'planner', name: 'Planner', role: 'Breaks a vague goal into a plan of concrete steps, in order and side by side, and re-plans when a step fails.', fleet: SPECIALIST_ALLOCATION.planner },
  { id: 'research', name: 'Research', role: 'Finds and counts things in the public sources the agents can reach, and reports what each source returned.', fleet: SPECIALIST_ALLOCATION.research },
  { id: 'coder', name: 'Coder', role: 'Writes the script for a job and hands it over as a draft. It does not run code — there is no sandbox.', fleet: SPECIALIST_ALLOCATION.coder },
  { id: 'computer-use', name: 'Computer-Use', role: 'Would drive screens and browsers like a human. No browser automation is wired in, so it reports what that would need.', fleet: SPECIALIST_ALLOCATION['computer-use'] },
  { id: 'communicator', name: 'Communicator', role: 'Writes up the answer and drafts messages. Drafts only — nothing is ever sent from here.', fleet: SPECIALIST_ALLOCATION.communicator },
  { id: 'critic', name: 'Critic', role: 'Checks a finished answer against the original ask and the sources, and says pass or fail with the evidence.', fleet: SPECIALIST_ALLOCATION.critic },
]);

// All eleven directable agents, commanders first.
export const ALL_AGENTS = Object.freeze([...COMMAND_AGENTS, ...SPECIALIST_AGENTS]);

const AGENT_OBJECTS = Object.freeze({
  sentinel: Sentinel,
  phalanx: Phalanx,
  dreadnought: Dreadnought,
  hub: Hub,
});

const SPECIALIST_OBJECTS = Object.freeze(
  Object.fromEntries(SPECIALIST_AGENTS.map((a) => [a.id, a])),
);

export function getCommandAgent(agentId) {
  return AGENT_OBJECTS[agentId] || SPECIALIST_OBJECTS[agentId] || null;
}

export function isSpecialistAgent(agentId) {
  return Object.hasOwn(SPECIALIST_ALLOCATION, agentId);
}

// The standing pool one agent holds: its commanders' quarter or its
// specialists' pool, or null for an agent that does not exist.
export function standingPoolFor(agentId) {
  if (Object.hasOwn(FLEET_ALLOCATION, agentId)) return FLEET_ALLOCATION[agentId];
  if (Object.hasOwn(SPECIALIST_ALLOCATION, agentId)) return SPECIALIST_ALLOCATION[agentId];
  return null;
}

// --- Fleet summary ---------------------------------------------------------
// Allocated counts only tasks still running (assigned / working).
// Finished tasks (done / needs) hold nothing — their agents are free.
// Rows for unknown agents are ignored; a fleet that is missing or not
// a positive number counts as 0 allocated.
//
// ROUND 3 — the summary shows the force as it grows. Per agent:
// standing (the agent's share of the standing force), provisioned (the
// extra beyond standing that running tasks currently hold), total
// (standing + provisioned), allocated (what running tasks hold),
// available (total - allocated, never negative — the pool grew to
// cover the task, so a running task never leaves its commander short).
// The top level carries the same five numbers across the whole force.

export function getFleetSummary(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];
  const agents = ALL_AGENTS.map((a) => {
    const standing = standingPoolFor(a.id);
    let allocated = 0;
    for (const t of list) {
      if (!t || t.agent_id !== a.id) continue;
      if (t.status !== 'assigned' && t.status !== 'working') continue;
      const n = Number(t.fleet);
      if (Number.isFinite(n) && n > 0) allocated += Math.floor(n);
    }
    const provisioned = Math.max(0, allocated - standing);
    const total = standing + provisioned;
    return {
      id: a.id,
      name: a.name,
      standing,
      provisioned,
      total,
      allocated,
      available: total - allocated,
    };
  });
  const standing = STANDING_TOTAL;
  const allocated = agents.reduce((sum, a) => sum + a.allocated, 0);
  const provisioned = agents.reduce((sum, a) => sum + a.provisioned, 0);
  const total = standing + provisioned;
  return { standing, provisioned, total, allocated, available: total - allocated, agents };
}

// The fleet with nothing sent: the static picture the route answers
// when the command table is not live yet.
export function getStaticFleet() {
  return getFleetSummary([]);
}

// --- Capabilities ----------------------------------------------------------
// Each capability: { id, label, description, needs: [{ key, label, why,
// unblock }] }. `needs` lists the inputs the capability cannot run
// without; inputs not listed are optional and defaulted at execution.
// Defensive capabilities and specialist capabilities — a general
// command is not a listed capability; it is parsed from the direction
// (parseCommand, below) and attempted by the general executor. There
// is NO guardrail capability in this list, by Merlin's order.

const STATUS_CAPABILITY = Object.freeze({
  id: 'status',
  label: 'Report status',
  description: 'Say what scorer is loaded and how much work has been done.',
  needs: [],
});

export const AGENT_CAPABILITIES = Object.freeze({
  sentinel: Object.freeze([
    Object.freeze({
      id: 'score-visitor',
      label: 'Score a visitor',
      description: 'Score one request fingerprint the way Sentinel scores live traffic.',
      needs: [
        { key: 'userAgent', label: 'User-agent', why: 'the scanner check reads the user-agent first', unblock: 'paste the visitor’s user-agent string' },
        { key: 'path', label: 'Path', why: 'the scanner-path check reads the request path', unblock: 'paste the path the visitor asked for, e.g. /.env' },
      ],
    }),
    STATUS_CAPABILITY,
  ]),
  phalanx: Object.freeze([
    Object.freeze({
      id: 'assess-rate',
      label: 'Assess a request rate',
      description: 'Judge whether a request rate is flooding, from window counters.',
      needs: [
        { key: 'windowHits', label: 'Window hits', why: 'the flood ratio is hits over the window ceiling', unblock: 'give the hit count for the window' },
        { key: 'windowMax', label: 'Window ceiling', why: 'the flood ratio is hits over the window ceiling', unblock: 'give the window’s maximum hit count' },
      ],
    }),
    STATUS_CAPABILITY,
  ]),
  dreadnought: Object.freeze([
    Object.freeze({
      id: 'assess-history',
      label: 'Assess an enforcement history',
      description: 'Judge a repeat offender from their strike record.',
      needs: [
        { key: 'strikes', label: 'Strike count', why: 'the enforcement score is built from prior strikes', unblock: 'give how many strikes are on record' },
      ],
    }),
    Object.freeze({
      id: 'honeypot-capture',
      label: 'Honeypot — capture',
      description: 'Arm the honeypot on its routes and capture in passing any bot that engages with it. Captures are read from the trap records — a bot is only ever trapped on the Olympus honeypot, never on a remote server.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  hub: Object.freeze([
    Object.freeze({
      id: 'fuse-readings',
      label: 'Fuse agent readings',
      description: 'Fuse Sentinel, Phalanx and Dreadnought readings into one threat reading.',
      needs: [
        { key: 'readings', label: 'Agent readings', why: 'the Hub fuses readings — with none, there is nothing to fuse', unblock: 'give at least one agent reading, e.g. {"sentinel":{"score":75,"reasons":["scanner user-agent"]}}' },
      ],
    }),
    Object.freeze({
      id: 'honeypot-capture',
      label: 'Honeypot — capture',
      description: 'Route a honeypot-capture command to Dreadnought, which owns the capture.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  // ROUND 5 — the specialists. Each capability lists only what the
  // code can really execute; the executors live in
  // executeSpecialistTask (below). Computer-Use's job is listed so
  // the keeper can assign it — its executor reports exactly what is
  // missing (browser automation) instead of pretending to drive a
  // screen. There is NO guardrail capability anywhere in this list.
  orchestrator: Object.freeze([
    Object.freeze({
      id: 'route-command',
      label: 'Route a command',
      description: 'Read a command, decide whether it is a simple lookup or a multi-step workflow, and say which agent runs it.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  planner: Object.freeze([
    Object.freeze({
      id: 'plan-goal',
      label: 'Plan a goal',
      description: 'Break a vague goal into a plan of concrete steps, in order and side by side.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  research: Object.freeze([
    Object.freeze({
      id: 'find-count',
      label: 'Find and count',
      description: 'Find and count pictures of a thing in the public image indexes that answer, with sources.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  coder: Object.freeze([
    Object.freeze({
      id: 'write-script',
      label: 'Write a script',
      description: 'Write the script for a job and hand it over as a draft. It never runs code.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  'computer-use': Object.freeze([
    Object.freeze({
      id: 'drive-screen',
      label: 'Drive a screen',
      description: 'Drive a screen or browser like a human. No browser automation is wired in — assigning this reports what that would need.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  communicator: Object.freeze([
    Object.freeze({
      id: 'draft-message',
      label: 'Draft a message',
      description: 'Draft a message or email from a direction. Drafts only — nothing is ever sent.',
      needs: [],
    }),
    Object.freeze({
      id: 'format-deliverable',
      label: 'Format a deliverable',
      description: 'Turn finished text into a plain, listed, or summarised deliverable.',
      needs: [],
    }),
    STATUS_CAPABILITY,
  ]),
  critic: Object.freeze([
    Object.freeze({
      id: 'verify-output',
      label: 'Verify an output',
      description: 'Check a finished answer against the original ask and the sources, and say pass or fail with the evidence.',
      needs: [
        { key: 'output', label: 'The finished answer', why: 'the Critic checks a finished answer — with nothing to check there is no verdict', unblock: 'give the finished answer to check, as inputs.output' },
      ],
    }),
    STATUS_CAPABILITY,
  ]),
});

export function getCapability(agentId, kind) {
  const list = AGENT_CAPABILITIES[agentId];
  if (!Array.isArray(list)) return null;
  return list.find((c) => c.id === kind) || null;
}

function findCapabilityElsewhere(kind) {
  for (const [agentId, list] of Object.entries(AGENT_CAPABILITIES)) {
    const found = list.find((c) => c.id === kind);
    if (found) return { agentId, capability: found };
  }
  return null;
}

function hasValue(inputs, key) {
  if (!inputs || typeof inputs !== 'object') return false;
  const v = inputs[key];
  if (v === undefined || v === null) return false;
  if (typeof v === 'string' && v.trim() === '') return false;
  return true;
}

// --- General command parsing (ROUND 4) -------------------------------------
// Parse a free-form direction into a general intent, or null when the
// direction names nothing the agents can attempt. Deterministic, no
// guessing: the verb must be a find/count/lookup verb and the subject
// must be extractable from the words given — or supplied as an input
// (a retry filling in what was missing, e.g. inputs.topic).
//
// Intents:
//   * find-count-images { topic } — find/count pictures of a thing.
//     Attempted against the defined public sources (below).
//   * count-tasks — "how many tasks" — a real read of the command
//     table, done by the route.
//   * fleet-status — "the fleet" / "how many agents are free" — the
//     fleet summary, computed by the route from the running tasks.

export function parseCommand(direction, inputs) {
  const raw = String(direction || '').trim();
  if (!raw) return null;
  // Strip trailing clauses that carry no subject.
  const text = raw
    .replace(/\s+and\s+bring\s+me\s+back.*$/i, '')
    .replace(/\s+on\s+the\s+internet\s*$/i, '')
    .replace(/\s+for\s+me\s*$/i, '')
    .trim();
  if (!text) return null;
  const lower = text.toLowerCase();

  // "how many tasks are there" / "count the tasks" — a real read of
  // the command table, done by the route.
  if (/\bhow\s+many\s+tasks\b/.test(lower) || /\bcount\s+(?:the\s+)?tasks\b/.test(lower)) {
    return { type: 'count-tasks' };
  }
  // "how many agents are free" / "what is the fleet" — the fleet
  // summary, computed by the route from the running tasks.
  if (/\bfleet\b/.test(lower) || /\bhow\s+many\s+agents\b/.test(lower) || /\bagents\s+(?:are\s+)?free\b/.test(lower)) {
    return { type: 'fleet-status' };
  }

  // "honeypot and capture any bot that engages" / "honeypot —
  // capture any bot that engages" — the honeypot-capture command
  // (ROUND 6). The wording must name the honeypot (or a bot at the
  // trap) and the capture: a bare "capture" or "trap" alone does
  // not parse — the direction has to say what is being captured
  // and where. A "find pictures of a honeypot" direction has no
  // capture word, so it falls through to the image-count intent.
  if (/\bhoney[- ]?pot\b/.test(lower) && /\bcaptur|\btrap\b|\bengag|\barm\b/.test(lower)) {
    return { type: 'honeypot-capture' };
  }
  if (/\btrap\b.*\bbot\b|\bbot\b.*\btrap\b/.test(lower) && /\bcaptur|\bengag/.test(lower)) {
    return { type: 'honeypot-capture' };
  }

  const isFindVerb = /^(?:find|count|search|look\s+for|list|show|get)\b/i.test(lower);
  if (!isFindVerb) return null;

  // "find every picture of an apple" / "count images of apples" —
  // the subject is the thing after "picture(s)/image(s)/photo(s) of".
  const pictured = text.match(/(?:pictures?|images?|photos?)\s+of\s+(?:an?\s+|the\s+)?(.+)$/i);
  if (pictured && pictured[1]) {
    const subject = pictured[1].trim().replace(/\s+are\s+there\s*$/i, '').trim();
    if (subject) return { type: 'find-count-images', topic: subject.toLowerCase(), subject };
  }
  // No subject in the words — but the caller may have supplied one
  // as an input (a retry filling in what was missing).
  const supplied = inputs && typeof inputs.topic === 'string' ? inputs.topic.trim() : '';
  if (supplied) return { type: 'find-count-images', topic: supplied.toLowerCase(), subject: supplied };
  return null;
}

// --- Assessment ------------------------------------------------------------
// assessTask answers one question: can this agent run this task with the
// inputs given? { executable: true, missing: [] } or { executable: false,
// missing: [{ what, why, unblock }] } — the missing entries ARE the
// needs-report's body. A general intent is returned as `intent` when
// the direction parses to one.
//
// ROUND 3 — size is no longer a reason a task cannot run. The force
// scales to the task ("More if the task requires it"), so a task
// asking for more agents than are free is executable — the difference
// is provisioned by the route, not reported as missing. Only genuine
// capability gaps (missing information, missing access, a kind no
// agent runs) make a task non-executable.
//
// ROUND 4 — the whitelist is gone. Defensive kinds are checked first
// (byte-identical behavior); a direction no listed capability runs
// is then parsed for a general intent, and when it parses the task
// is executable — the general executor attempts it. Only a direction
// that parses to nothing ends in a needs-report.

export function assessTask({ agentId, kind, direction, inputs } = {}) {
  const agent = getCommandAgent(agentId);
  if (!agent) {
    return {
      executable: false,
      missing: [{
        what: `an agent called “${agentId || 'unknown'}”`,
        why: 'no such agent exists in the ARES hive',
        unblock: 'pick one of the eleven directable agents — Sentinel, Phalanx, Dreadnought, Hub, Orchestrator, Planner, Research, Coder, Computer-Use, Communicator or Critic',
      }],
    };
  }

  const capability = getCapability(agentId, kind);
  if (!capability) {
    // The job exists — on another agent. Say so, and name the right one.
    const elsewhere = kind ? findCapabilityElsewhere(kind) : null;
    if (elsewhere) {
      const other = ALL_AGENTS.find((a) => a.id === elsewhere.agentId);
      return {
        executable: false,
        missing: [{
          what: `the ${other ? other.name : elsewhere.agentId} capability “${kind}”`,
          why: `${agent.name} does not run this job — ${other ? other.name : elsewhere.agentId} does`,
          unblock: `assign this direction to ${other ? other.name : elsewhere.agentId} instead`,
        }],
      };
    }
    // ROUND 4 — the direction may still be a general command. When it
    // parses, the agent attempts it; the intent rides along so the
    // route's general executor knows what to run.
    const intent = parseCommand(direction, inputs);
    if (intent) {
      return { executable: true, missing: [], intent };
    }
    // No agent runs this kind and the direction parses to nothing the
    // agents can attempt — the needs-report names what would unblock it.
    if (String(kind || '').toLowerCase() === 'general') {
      return {
        executable: false,
        missing: [{
          what: 'a command the agents can attempt',
          why: 'this direction names no find, count, or lookup the agents can attempt with the sources they have',
          unblock: 'say what to find or count, e.g. "find every picture of an apple on the internet"',
        }],
      };
    }
    return { executable: false, missing: missingForUnknownKind({ agentId, kind, direction }) };
  }

  const missing = [];
  for (const need of capability.needs) {
    if (!hasValue(inputs, need.key)) {
      missing.push({ what: need.label, why: need.why, unblock: need.unblock });
    }
  }

  // ROUND 5 — a specialist capability rides the async specialist
  // executor, not the synchronous scorer path; the flag tells the
  // route which one to run.
  if (isSpecialistAgent(agentId)) {
    return { executable: missing.length === 0, missing, specialist: true };
  }
  // ROUND 6 — a honeypot-capture job runs through the async honeypot
  // executor (via the general executor's honeypot branch), not the
  // synchronous scorer path; the intent tells the route which one.
  if (kind === 'honeypot-capture') {
    return { executable: missing.length === 0, missing, intent: { type: 'honeypot-capture' } };
  }
  return { executable: missing.length === 0, missing };
}

// What a direction no agent runs would need, by kind. Each entry names
// the missing thing, why it matters, and what would unblock it.
function missingForUnknownKind({ agentId, kind, direction } = {}) {
  const agent = getCommandAgent(agentId);
  const name = agent ? agent.name : 'this agent';
  const k = String(kind || 'other').toLowerCase();
  if (k === 'ban' || k === 'block' || k === 'unban') {
    return [{
      what: 'a ban through the middleware strike path',
      why: 'bans are enforced by the middleware counting strikes, not by an agent acting alone',
      unblock: 'give the visitor’s strike record so the middleware can ban on its threshold, or ask for a ban capability to be built',
    }];
  }
  if (k === 'watch' || k === 'standing-watch' || k === 'standing-order' || k === 'monitor') {
    return [{
      what: 'a standing watch rule',
      why: 'agents score one request at a time — a standing watch needs a rule that lives between requests',
      unblock: 'give the watch condition (what to look for) and a place to keep it, so a watch-rules table can hold it',
    }];
  }
  if (k === 'train' || k === 'train-model' || k === 'learn' || k === 'model') {
    return [{
      what: 'a trained model',
      why: 'no agent has a trained model loaded — every agent runs its heuristic scorer today',
      unblock: 'train a model offline from the evidence log and load it through the agent’s model slot (setScorer / loadModel)',
    }];
  }
  if ((k === 'run-script' || k === 'run' || k === 'execute') && agentId === 'coder') {
    return [{
      what: 'a sandbox to run code in',
      why: 'the Coder writes scripts but never runs them — there is no sandbox wired in',
      unblock: 'wire a sandboxed runner the route can call, then retry',
    }];
  }
  return [{
    what: `a capability for “${kind || 'this direction'}”`,
    why: `${name} runs only what its capabilities list — this direction is not one of them`,
    unblock: 'describe the exact inputs the job needs and what a finished answer looks like, so the capability can be built',
  }];
}

// --- Needs report ----------------------------------------------------------

export function buildNeedsReport({ agentId, kind, direction, missing } = {}) {
  const agent = getCommandAgent(agentId);
  return {
    agent: agentId || 'unknown',
    agentName: agent ? agent.name : 'Unknown agent',
    direction: direction || '',
    kind: kind || 'other',
    missing: Array.isArray(missing) ? missing : [],
    note: 'The agent did not refuse — it reported exactly what it needs to do this job.',
  };
}

// --- General execution (ROUND 4) -------------------------------------------
// Attempts a parsed free-form command. Async: find/count commands
// fetch the defined public sources (short timeouts); server-side
// commands (task count, fleet status) run on the context the route
// passes in — the route owns the database, this module owns the
// decision. Never invents a number: a count is reported only when a
// source returned one, labelled with that source. When no source
// returns a usable count, the task ends in a needs-report naming the
// missing source.
//
// `fetchImpl` is the fetch to use (the route passes the runtime's
// fetch; tests pass a stub). When none is available, find/count
// commands needs-report — they cannot be attempted without it.
// `context` carries what the route already read: { taskCount, fleet }.

// How long one public source gets to answer, per attempt.
export const GENERAL_SOURCE_TIMEOUT_MS = 8000;

// The DEFINED public sources a find/count command may attempt. Small,
// keyless, short timeouts. A source that does not answer, or answers
// without a usable count, is reported as such — never filled in with
// an invented number.
//
//   * Openverse — openly-licensed images; its search answers a real
//     result_count for the search term.
//   * Wikimedia Commons — files in the File: namespace; its search
//     answers a real totalhits for the search term.
//
// Neither counts "every picture on the internet" — no public source
// does — and the result says so plainly. The counts are per-source,
// for the search term only.

const IMAGE_COUNT_SOURCES = Object.freeze([
  Object.freeze({
    id: 'openverse',
    label: 'Openverse',
    urlFor: (topic) => `https://api.openverse.org/v1/images/?q=${encodeURIComponent(topic)}&page_size=1`,
    countFrom: (json) => {
      const n = json && Number(json.result_count);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
    },
  }),
  Object.freeze({
    id: 'commons',
    label: 'Wikimedia Commons',
    urlFor: (topic) => `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srnamespace=6&srlimit=1&format=json`,
    countFrom: (json) => {
      const n = json && json.query && json.query.searchinfo && Number(json.query.searchinfo.totalhits);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
    },
  }),
]);

async function fetchWithTimeout(fetchFn, url, ms, headers) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), ms) : null;
  try {
    return await fetchFn(url, {
      signal: controller ? controller.signal : undefined,
      headers: headers || { accept: 'application/json', 'user-agent': 'Olympus-ARES/1.0 (command-space)' },
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function attemptImageCounts({ topic, fetchImpl }) {
  const sources = [];
  let answered = 0;
  for (const source of IMAGE_COUNT_SOURCES) {
    const url = source.urlFor(topic);
    try {
      const res = await fetchWithTimeout(fetchImpl, url, GENERAL_SOURCE_TIMEOUT_MS);
      const json = await res.json();
      const count = source.countFrom(json);
      if (count === null) {
        sources.push({ id: source.id, name: source.label, url, count: null, error: 'the source answered but gave no usable count' });
      } else {
        answered += 1;
        sources.push({ id: source.id, name: source.label, url, count });
      }
    } catch {
      sources.push({ id: source.id, name: source.label, url, count: null, error: 'the source did not answer' });
    }
  }
  return { sources, answered };
}

export async function executeGeneralTask({ agentId, direction, inputs, fleet, provisioned, intent, fetchImpl, context } = {}) {
  const size = normalizeFleet(fleet);
  const grown = Number.isFinite(Number(provisioned)) && Number(provisioned) > 0
    ? Math.floor(Number(provisioned))
    : 0;
  const parsed = intent || parseCommand(direction, inputs);
  if (!parsed) {
    return {
      executed: false,
      needs: buildNeedsReport({
        agentId,
        kind: 'general',
        direction,
        missing: [{
          what: 'a command the agents can attempt',
          why: 'this direction names no find, count, or lookup the agents can attempt with the sources they have',
          unblock: 'say what to find or count, e.g. "find every picture of an apple on the internet"',
        }],
      }),
    };
  }

  if (parsed.type === 'count-tasks') {
    const count = context && Number.isFinite(Number(context.taskCount)) ? Math.floor(Number(context.taskCount)) : null;
    if (count === null) {
      return {
        executed: false,
        needs: buildNeedsReport({
          agentId,
          kind: 'general',
          direction,
          missing: [{
            what: 'a live read of the command table',
            why: 'the task count comes from the ares_command_tasks table, and it could not be read',
            unblock: 'make the command table readable (run supabase/ares-command.sql and fix the service key), then retry',
          }],
        }),
      };
    }
    return { executed: true, result: { kind: 'count-tasks', count, source: 'ares_command_tasks', fleet: size, provisioned: grown } };
  }

  if (parsed.type === 'fleet-status') {
    const summary = context && context.fleet && typeof context.fleet === 'object' ? context.fleet : null;
    if (!summary) {
      return {
        executed: false,
        needs: buildNeedsReport({
          agentId,
          kind: 'general',
          direction,
          missing: [{
            what: 'the fleet summary',
            why: 'the fleet numbers come from the running tasks, and they could not be read',
            unblock: 'make the command table readable, then retry',
          }],
        }),
      };
    }
    return {
      executed: true,
      result: {
        kind: 'fleet-status',
        standing: summary.standing,
        provisioned: summary.provisioned,
        total: summary.total,
        allocated: summary.allocated,
        available: summary.available,
        fleet: size,
        provisioned: grown,
      },
    };
  }

  if (parsed.type === 'honeypot-capture') {
    return executeHoneypotCapture({
      agentId, direction, inputs, fleet: size, provisioned: grown, fetchImpl, context,
    });
  }

  if (parsed.type === 'find-count-images') {
    // fetchImpl undefined means "not given" — fall back to the
    // runtime's fetch. fetchImpl null means "no fetch" — the caller
    // said there is none, so the command needs-reports instead of
    // silently using a global the caller did not offer.
    const fetchFn = fetchImpl === undefined
      ? (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null)
      : (typeof fetchImpl === 'function' ? fetchImpl : null);
    if (!fetchFn) {
      return {
        executed: false,
        needs: buildNeedsReport({
          agentId,
          kind: 'general',
          direction,
          missing: [{
            what: 'an image-search index that answers',
            why: 'no fetch is available in this runtime, so no public image index could be asked',
            unblock: 'run the command where the route can reach the internet (Openverse / Wikimedia Commons)',
          }],
        }),
      };
    }
    const { sources, answered } = await attemptImageCounts({ topic: parsed.topic, fetchImpl: fetchFn });
    if (answered === 0) {
      return {
        executed: false,
        needs: buildNeedsReport({
          agentId,
          kind: 'general',
          direction,
          missing: [{
            what: 'an image-search index that answers',
            why: 'no public image index answered the count query, so there is no honest number to report',
            unblock: 'connect an image-search index (Openverse or Wikimedia Commons), or retry when they answer',
          }],
        }),
      };
    }
    return {
      executed: true,
      result: {
        kind: 'find-count-images',
        topic: parsed.topic,
        sources,
        fleet: size,
        provisioned: grown,
        note: 'No public source counts every picture on the internet. These are the counts from the public indexes that answered, for this search term only.',
      },
    };
  }

  // A parsed intent with no runner yet — needs, never fake.
  return {
    executed: false,
    needs: buildNeedsReport({
      agentId,
      kind: 'general',
      direction,
      missing: [{
        what: `a runner for “${parsed.type}”`,
        why: 'the command parsed, but no executor runs this kind of job yet',
        unblock: 'wire a runner for this intent in lib/ares/command.js',
      }],
    }),
  };
}

// --- Honeypot capture (ROUND 6) -------------------------------------------
// The honeypot's armed routes: every /api/honeypot/* route in the repo,
// each a thin wrapper around handleTrap() (lib/ares/honeypot.js). The
// list is data, pinned by a test against the route files themselves —
// add a honeypot route and the test says the list is stale. The `bait`
// is the fake content the route serves an ordinary trap visitor
// (lib/ares/fake-bait.js); wp-login serves none.
export const HONEYPOT_ROUTES = Object.freeze([
  Object.freeze({ path: '/api/honeypot/admin', bait: 'admin' }),
  Object.freeze({ path: '/api/honeypot/apk', bait: 'apk-download' }),
  Object.freeze({ path: '/api/honeypot/backup', bait: 'backup-zip' }),
  Object.freeze({ path: '/api/honeypot/config-json', bait: 'config-json' }),
  Object.freeze({ path: '/api/honeypot/db-sqlite', bait: 'db-sqlite' }),
  Object.freeze({ path: '/api/honeypot/ds-store', bait: 'ds-store' }),
  Object.freeze({ path: '/api/honeypot/dump', bait: 'dump-sql' }),
  Object.freeze({ path: '/api/honeypot/env', bait: 'env' }),
  Object.freeze({ path: '/api/honeypot/env-local', bait: 'env-local' }),
  Object.freeze({ path: '/api/honeypot/git-head', bait: 'git-head' }),
  Object.freeze({ path: '/api/honeypot/git-logs', bait: 'git-logs-head' }),
  Object.freeze({ path: '/api/honeypot/htpasswd', bait: 'htpasswd' }),
  Object.freeze({ path: '/api/honeypot/id-rsa', bait: 'id-rsa' }),
  Object.freeze({ path: '/api/honeypot/ipa', bait: 'ipa-download' }),
  Object.freeze({ path: '/api/honeypot/keys', bait: 'api-keys' }),
  Object.freeze({ path: '/api/honeypot/mobile-admin', bait: 'mobile-admin' }),
  Object.freeze({ path: '/api/honeypot/mobile-auth', bait: 'mobile-auth' }),
  Object.freeze({ path: '/api/honeypot/mobile-config', bait: 'mobile-config' }),
  Object.freeze({ path: '/api/honeypot/mobile-login', bait: 'mobile-login' }),
  Object.freeze({ path: '/api/honeypot/otp-verify', bait: 'otp-verify' }),
  Object.freeze({ path: '/api/honeypot/phpinfo', bait: 'phpinfo' }),
  Object.freeze({ path: '/api/honeypot/private-key', bait: 'private-key' }),
  Object.freeze({ path: '/api/honeypot/releases-apk', bait: 'releases-apk' }),
  Object.freeze({ path: '/api/honeypot/sms-send', bait: 'sms-send' }),
  Object.freeze({ path: '/api/honeypot/svn', bait: 'svn-entries' }),
  Object.freeze({ path: '/api/honeypot/wp-config', bait: 'wp-config' }),
  Object.freeze({ path: '/api/honeypot/wp-login', bait: null }),
]);

// How long one travel leg gets to answer, per target.
export const HONEYPOT_TRAVEL_TIMEOUT_MS = 8000;

// The traffic the capture agents travel as: a plain browser
// user-agent with ordinary Accept headers — no scanner signature,
// no scanner path. (The house iPhone Safari user-agent, the same
// one the live checks use.) A request carrying this user-agent
// scores below the bot bar on a normal path (pinned by test).
export const TRAFFIC_USER_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

// The honeypot address the travelling agents carry as the referer —
// the lure back to Olympus. Whether anything follows it back is not
// verifiable from here; a capture is only counted when a bot
// actually engages the honeypot.
export const HONEYPOT_REFERER = 'https://olympusverse.com/api/honeypot/env';

// The last live probe of the trap leg (re-probe Nov 30 ~23:36 CST,
// Dec 1 ~05:36 UTC, after Merlin replaced the service key ~22:21):
// sqlmap on /.env + Nikto on /wp-login.php, both scoring 75, both
// fell through to a plain 403 — no maze, no trap row. The trap leg
// does NOT fire. Recorded here with its date so the command can say
// so honestly; a capture newer than this probe proves the leg fires
// again and overrides it. The trap-fix round updates this record
// when the leg is fixed — never edit `fired` without a live probe
// behind it.
export const TRAP_LAST_PROBE = Object.freeze({
  at: '2026-12-01T05:36:20Z',
  fired: false,
  probes: Object.freeze([
    Object.freeze({ userAgent: 'sqlmap/1.7.2#stable', path: '/.env', score: 75, result: '403 Forbidden, no maze' }),
    Object.freeze({ userAgent: 'Nikto/2.5.0', path: '/wp-login.php', score: 75, result: '403 Forbidden, no maze' }),
  ]),
  note: 'The trap leg does not fire: both score-75 harvester signatures fell through to a plain 403 instead of the abyss.',
});

// Travel as ordinary traffic: one outbound GET per target, with a
// plain browser user-agent, ordinary Accept headers, and the honeypot
// address as the referer. The request looks like a normal browser
// visit — no scanner signature, no scanner path. Each leg reports
// reached (with the status) or blocked (with the reason) honestly.
// fetchImpl undefined means "not given" — fall back to the runtime's
// fetch. fetchImpl null means "no fetch" — the caller said there is
// none, so travel cannot be attempted at all.
async function travelAsTraffic({ targets, fetchImpl }) {
  const fetchFn = fetchImpl === undefined
    ? (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null)
    : (typeof fetchImpl === 'function' ? fetchImpl : null);
  const legs = [];
  if (!fetchFn) return { fetchFn: null, legs };
  for (const target of targets) {
    const url = /^https?:\/\//i.test(target) ? target : `https://${target}`;
    try {
      const res = await fetchWithTimeout(fetchFn, url, HONEYPOT_TRAVEL_TIMEOUT_MS, {
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en-US,en;q=0.9',
        'user-agent': TRAFFIC_USER_AGENT,
        referer: HONEYPOT_REFERER,
      });
      if (res.status >= 400) {
        legs.push({ target, url, reached: false, status: res.status, reason: `the host answered ${res.status} — the request was refused` });
      } else {
        legs.push({ target, url, reached: true, status: res.status });
      }
    } catch (err) {
      const timedOut = err && err.name === 'AbortError';
      legs.push({ target, url, reached: false, reason: timedOut ? 'the host did not answer in time' : 'the host could not be reached' });
    }
  }
  return { fetchFn, legs };
}

// The honeypot-capture executor. Async: it reads the trap records
// through the context the route passes in, and travels as ordinary
// traffic when the keeper names targets. The command does three
// real things and claims nothing else:
//   * it confirms the honeypot is armed on its routes (the routes
//     are live wrappers around handleTrap; there is no runtime
//     switch to flip, and this command flips none);
//   * it reports the real captures from public.ares_trapped —
//     fingerprint (12 chars, never a raw IP), reason, score, hits,
//     first and last seen;
//   * it travels to the keeper's targets as ordinary traffic, one
//     live request per target, each leg reported reached or blocked.
// A capture is only ever counted when a bot engages the honeypot on
// Olympus and the trap leg fires. While the last probe says the leg
// does not fire and no capture newer than the probe exists, the
// command ends in a needs-report naming the broken trap leg — with
// the armed routes, the captures so far, and the travel legs riding
// along in the report so the keeper sees the state.
export async function executeHoneypotCapture({ agentId, direction, inputs, fleet, provisioned, fetchImpl, context } = {}) {
  const size = normalizeFleet(fleet);
  const grown = Number.isFinite(Number(provisioned)) && Number(provisioned) > 0
    ? Math.floor(Number(provisioned))
    : 0;
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const routedVia = agentId === 'hub' ? 'hub' : null;
  const armed = HONEYPOT_ROUTES.map((r) => r.path);

  // The real captures: the trap records the existing machinery
  // writes (public.ares_trapped). The route reads them; without
  // that read the command cannot report a capture and needs-reports.
  const captures = context && typeof context.readCaptures === 'function'
    ? await context.readCaptures()
    : null;

  const missing = [];
  if (captures === null) {
    missing.push({
      what: 'a live read of the trap records',
      why: 'captures come from public.ares_trapped, and it could not be read from the command route',
      unblock: 'make ares_trapped readable from the command route (the service key and the table), then retry',
    });
  }
  const captureList = Array.isArray(captures) ? captures : [];

  // Travel, only when the keeper names targets. Each leg is a real
  // outbound request as ordinary traffic; a leg that cannot be done
  // is named in the needs-report, not glossed over.
  const targets = Array.isArray(safe.targets)
    ? safe.targets.map((t) => String(t).trim()).filter(Boolean)
    : [];
  let travelled = [];
  if (targets.length > 0) {
    const { fetchFn, legs } = await travelAsTraffic({ targets, fetchImpl });
    travelled = legs;
    if (!fetchFn) {
      missing.push({
        what: 'outbound fetch for travel',
        why: 'travelling as traffic needs a live fetch, and this runtime has none to offer',
        unblock: 'run the command where the route can reach the internet, then retry',
      });
    } else {
      for (const leg of legs) {
        if (!leg.reached) {
          missing.push({
            what: `reach ${leg.target} as ordinary traffic`,
            why: leg.reason || 'the host did not answer',
            unblock: 'the host blocks the outbound request or is unreachable — pick a host that answers ordinary traffic, or retry when it answers',
          });
        }
      }
    }
  }

  // The trap leg: a capture newer than the last probe proves it
  // fires again and overrides the probe record. Otherwise the probe
  // record stands — and right now it says the leg does not fire.
  const newer = captureList.some((c) => c.lastSeen && String(c.lastSeen) > TRAP_LAST_PROBE.at);
  const trapFiring = newer || TRAP_LAST_PROBE.fired;
  if (!trapFiring) {
    missing.push({
      what: 'a working trap leg',
      why: `the last live probe (${TRAP_LAST_PROBE.at}) showed the trap does not fire — both score-75 harvester signatures fell through to a plain 403 instead of the abyss, so no bot engaging the honeypot is captured in passing`,
      unblock: 'fix the trap leg (the trap-fix round: the trap route’s write or the internal token), then retry — a capture newer than the probe also proves the leg fires again',
    });
  }

  const state = { armed, captures: captureList, travelled, trapLeg: trapFiring ? 'firing' : 'broken' };
  if (missing.length > 0) {
    return {
      executed: false,
      needs: {
        ...buildNeedsReport({ agentId, kind: 'honeypot-capture', direction, missing }),
        ...state,
      },
    };
  }
  return {
    executed: true,
    result: {
      kind: 'honeypot-capture',
      owner: 'dreadnought',
      routedVia,
      ...state,
      captureCount: captureList.length,
      fleet: size,
      provisioned: grown,
      note: 'Captures happen only on the Olympus honeypot, when a bot engages it and the trap leg fires. The travelling agents cannot trap a bot on a remote server — travel carries the honeypot address as the referer, and a capture is only counted when a bot follows it back and engages here.',
    },
  };
}

// --- Specialist execution (ROUND 5) --------------------------------------
// The seven new agents, minus the Guardrail (excluded by Merlin's
// order — there is no guardrail capability anywhere here). Each
// executor does only what the code can really do; anything else ends
// in a needs-report naming exactly what is missing. Pure functions
// unless noted: the research path awaits the general executor (which
// fetches the defined public sources), everything else is sync.

// ORCHESTRATOR — the executioner. Reads a command, decides whether
// it is a simple lookup or a multi-step workflow, and says which
// agent runs it. It also holds the task state: the result carries
// how many tasks are already running, so the keeper sees what the
// swarm is doing. It asks instead of guessing when the direction is
// too short to route on.
export function routeCommand({ direction, inputs, context } = {}) {
  const text = String(direction || '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const lower = text.toLowerCase();
  const running = Array.isArray(context && context.activeTasks) ? context.activeTasks : [];
  const state = {
    openTasks: running.length,
    running: running.map((t) => ({
      agent: t.agent_id || t.agentId || null,
      kind: t.kind || null,
      status: t.status || null,
    })),
  };
  const parsed = parseCommand(direction, inputs);
  if (parsed) {
    const agent = parsed.type === 'find-count-images' ? 'research' : 'orchestrator';
    return { kind: 'route', decision: 'simple', agent, reason: 'one lookup the agents can run directly', state };
  }
  if (/\bscore\b.*\bvisitor\b|\bvisitor\b.*\bscore\b/i.test(lower)) {
    return { kind: 'route', decision: 'simple', agent: 'sentinel', reason: 'a visitor to score — Sentinel runs it', state };
  }
  if (/\bflood\b|\brate\b/i.test(lower)) {
    return { kind: 'route', decision: 'simple', agent: 'phalanx', reason: 'a rate to judge — Phalanx runs it', state };
  }
  if (/\boffender\b|\bstrike\b/i.test(lower)) {
    return { kind: 'route', decision: 'simple', agent: 'dreadnought', reason: 'a history to judge — Dreadnought runs it', state };
  }
  if (/\bfuse\b/i.test(lower)) {
    return { kind: 'route', decision: 'simple', agent: 'hub', reason: 'readings to fuse — Hub runs it', state };
  }
  if (/\bthen\b|\bfirst\b|\bnext\b|\blaunch\b|\bbuild\b|\bplan\b|\bcreate\b|\bset\s+up\b/i.test(lower)) {
    const plan = buildPlan({ goal: text, inputs });
    return { kind: 'route', decision: 'workflow', agent: 'planner', reason: 'a multi-step goal — the Planner breaks it into steps', steps: plan.steps, state };
  }
  if (words.length < 3) {
    return {
      kind: 'route',
      decision: 'needs-clarification',
      agent: 'orchestrator',
      reason: 'the direction is too short to route — the Orchestrator asks rather than guessing',
      question: 'What should the swarm do — say the job in a sentence.',
      state,
    };
  }
  return { kind: 'route', decision: 'simple', agent: 'orchestrator', reason: 'no specialist matched — the Orchestrator takes it', state };
}

// PLANNER — a plan is data: steps with ids, labels, the agent each
// step belongs to (null until the Orchestrator assigns it), and the
// steps each one waits on. Steps with nothing to wait on can run
// side by side (the `parallel` list). Execution of the steps goes
// through the normal task flow — the plan itself does not run them.
export function buildPlan({ goal, inputs } = {}) {
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const text = String(goal || '').trim();
  let steps;
  if (Array.isArray(safe.steps) && safe.steps.length > 0) {
    steps = safe.steps.map((s, i) => {
      const isObj = s && typeof s === 'object';
      const label = isObj ? String(s.label || `step ${i + 1}`) : String(s);
      return {
        id: `step-${i + 1}`,
        label,
        agent: isObj && typeof s.agent === 'string' && s.agent ? s.agent : null,
        dependsOn: isObj && Array.isArray(s.dependsOn) ? s.dependsOn : (i === 0 ? [] : [`step-${i}`]),
      };
    });
  } else {
    const parts = text.split(/\s+(?:then|and then|next|after that)\s+/i).map((p) => p.trim()).filter(Boolean);
    const labels = parts.length > 0 ? parts : [text || 'the goal'];
    steps = labels.map((label, i) => ({
      id: `step-${i + 1}`,
      label,
      agent: null,
      dependsOn: i === 0 ? [] : [`step-${i}`],
    }));
  }
  return {
    kind: 'plan',
    goal: text,
    steps,
    parallel: steps.filter((s) => s.dependsOn.length === 0).map((s) => s.id),
  };
}

// Re-plan when a step fails: the failed step is marked, and a retry
// step is appended after it. The rest of the plan stands.
export function replanGoal({ goal, failedStep, inputs } = {}) {
  const plan = buildPlan({ goal, inputs });
  const failed = String(failedStep || '').trim();
  if (!failed) return { ...plan, revised: false };
  const target = plan.steps.find((s) => s.id === failed || s.label === failed)
    || plan.steps.find((s) => s.label.toLowerCase().includes(failed.toLowerCase()));
  if (!target) return { ...plan, revised: false, failedStep: failed };
  const revised = plan.steps.map((s) => (s.id === target.id ? { ...s, status: 'failed' } : s));
  revised.push({
    id: `step-${revised.length + 1}`,
    label: `Retry: ${target.label} — with what was missing filled in`,
    agent: target.agent,
    dependsOn: [target.id],
  });
  return { ...plan, steps: revised, revised: true, failedStep: target.id };
}

export function planGoal({ direction, inputs } = {}) {
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const goal = String(direction || '').trim();
  if (safe.failedStep) return replanGoal({ goal, failedStep: safe.failedStep, inputs: safe });
  return buildPlan({ goal, inputs: safe });
}

// CODER — writes the script for a job and hands it over as a draft
// scaffold. Deterministic templating: the purpose and the steps the
// keeper gave, in the language asked for (node, python, or bash).
// The script is a scaffold with the steps as marked sections —
// review before running. The Coder never runs code: there is no
// sandbox, and a direction asking it to run ends in a needs-report
// naming the sandbox (see missingForUnknownKind).
const SCRIPT_LANGUAGES = Object.freeze(['node', 'python', 'bash']);

export function writeScript({ direction, inputs } = {}) {
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const language = SCRIPT_LANGUAGES.includes(String(safe.language || '').toLowerCase())
    ? String(safe.language).toLowerCase()
    : 'node';
  const purpose = String(direction || safe.purpose || 'a job').trim();
  const steps = Array.isArray(safe.steps) ? safe.steps.map(String) : [];
  const stepLines = steps.length > 0
    ? steps.map((s, i) => `Step ${i + 1}: ${s}`).join('\n')
    : 'No steps given — fill in what the script must do, step by step.';
  const bodies = {
    node: `// ${purpose}\n// Generated by the ARES Coder — DRAFT scaffold. Review before running.\n// The Coder writes scripts; it never runs them.\n//\n// ${stepLines.split('\n').join('\n// ')}\n\nasync function main() {\n  // TODO: fill in each step above.\n}\n\nmain().catch((err) => { console.error(err); process.exit(1); });\n`,
    python: `# ${purpose}\n# Generated by the ARES Coder — DRAFT scaffold. Review before running.\n# The Coder writes scripts; it never runs them.\n#\n# ${stepLines.split('\n').join('\n# ')}\n\ndef main():\n    # TODO: fill in each step above.\n    pass\n\nif __name__ == '__main__':\n    main()\n`,
    bash: `#!/usr/bin/env bash\n# ${purpose}\n# Generated by the ARES Coder — DRAFT scaffold. Review before running.\n# The Coder writes scripts; it never runs them.\n#\n# ${stepLines.split('\n').join('\n# ')}\n\nset -euo pipefail\n# TODO: fill in each step above.\n`,
  };
  return {
    kind: 'script',
    language,
    purpose,
    script: bodies[language],
    note: 'Draft scaffold — review it before running. This agent writes scripts; it never runs them.',
  };
}

// COMMUNICATOR — drafts only, never sends. A draft is the direction
// itself, set out as a message (greeting, the ask, a closer) —
// templating, not pretend authorship — labelled DRAFT so it is never
// mistaken for something sent. When the direction is too short to
// draft from, it returns a needs-report carrying the clarification
// question instead of guessing.
export function draftMessage({ direction, inputs } = {}) {
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const text = String(direction || '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 3) {
    return {
      needs: [{
        what: 'what the message should say',
        why: 'the direction is too short to draft a message from',
        unblock: 'say who the message is for and what it should ask or tell them',
      }],
    };
  }
  const to = typeof safe.to === 'string' && safe.to.trim() ? safe.to.trim() : null;
  const tone = String(safe.tone || 'plain').toLowerCase();
  const closer = tone === 'warm' ? 'Thanks so much.' : tone === 'firm' ? 'Please let me know.' : 'Thanks.';
  const greeting = to ? `Hi ${to},` : 'Hello,';
  const ask = text.endsWith('.') ? text : `${text}.`;
  return {
    result: {
      kind: 'draft',
      text: `${greeting}\n\n${ask}\n\n${closer}`,
      note: 'Draft only — nothing was sent. Merlin sends.',
    },
  };
}

// Format finished text into a deliverable: as-is, as a list, or as a
// two-sentence summary. With nothing to format, a needs-report.
export function formatDeliverable({ direction, inputs } = {}) {
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const source = safe.text !== undefined ? safe.text : (safe.result !== undefined ? safe.result : '');
  const text = typeof source === 'string' ? source : JSON.stringify(source);
  if (!text.trim()) {
    return {
      needs: [{
        what: 'something to format',
        why: 'there is no answer text to turn into a deliverable',
        unblock: 'give the text or the finished result to format, as inputs.text',
      }],
    };
  }
  const format = ['text', 'list', 'summary'].includes(String(safe.format || '').toLowerCase())
    ? String(safe.format).toLowerCase()
    : 'text';
  let out = text.trim();
  if (format === 'list') {
    const parts = text.split(/\n|;\s+/).map((p) => p.trim()).filter(Boolean);
    out = parts.map((p) => `- ${p}`).join('\n');
  } else if (format === 'summary') {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    out = sentences.slice(0, 2).map((s) => s.trim()).join(' ').trim();
  }
  return { result: { kind: 'formatted', format, text: out } };
}

// CRITIC — checks a finished answer against the original ask (the
// direction, or the constraints given) and reports pass or fail WITH
// evidence. A constraint passes when every checkable word in it
// (words longer than 3 letters) appears in the answer; the evidence
// quotes where it was found, or names what is missing. Test results
// are cited only when a real run's numbers are supplied as
// inputs.testResults — the Critic never invents a test run.
export function verifyOutput({ direction, inputs } = {}) {
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  if (!hasValue(inputs, 'output')) {
    return {
      needs: [{
        what: 'The finished answer',
        why: 'the Critic checks a finished answer — with nothing to check there is no verdict',
        unblock: 'give the finished answer to check, as inputs.output',
      }],
    };
  }
  const output = typeof safe.output === 'string' ? safe.output : JSON.stringify(safe.output);
  const constraints = Array.isArray(safe.constraints) && safe.constraints.length > 0
    ? safe.constraints.map(String)
    : [String(direction || '').trim()].filter(Boolean);
  if (constraints.length === 0) {
    return {
      needs: [{
        what: 'what to check the answer against',
        why: 'the Critic checks against the original ask — with no ask there is nothing to check',
        unblock: 'give the original direction, or a list of constraints as inputs.constraints',
      }],
    };
  }
  const checks = constraints.map((constraint) => {
    const words = constraint.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3);
    const hay = output.toLowerCase();
    if (words.length === 0) {
      return { constraint, pass: true, evidence: 'the constraint has no checkable words, so there is nothing to fail it on' };
    }
    const missing = words.filter((w) => !hay.includes(w));
    if (missing.length === 0) {
      const first = words.find((w) => hay.includes(w));
      const at = hay.indexOf(first);
      const excerpt = output.slice(Math.max(0, at - 40), at + 80).trim();
      return { constraint, pass: true, evidence: `found "${first}" in the output: "${excerpt}"` };
    }
    return { constraint, pass: false, evidence: `missing from the output: ${missing.join(', ')}` };
  });
  const passed = checks.filter((c) => c.pass).length;
  const result = {
    kind: 'verification',
    checks,
    passed,
    failed: checks.length - passed,
    verdict: passed === checks.length ? 'pass' : 'fail',
  };
  if (safe.testResults && typeof safe.testResults === 'object') {
    const tr = safe.testResults;
    result.testResults = {
      passed: Number.isFinite(Number(tr.passed)) ? Math.floor(Number(tr.passed)) : 0,
      failed: Number.isFinite(Number(tr.failed)) ? Math.floor(Number(tr.failed)) : 0,
    };
  }
  return { result };
}

// The specialist executor. Async because the research path fetches
// the defined public sources (through executeGeneralTask). A
// specialist 'status' read is answered here too, so a status task on
// a specialist never falls through to the scorer path.
export async function executeSpecialistTask({ agentId, kind, direction, inputs, fleet, provisioned, fetchImpl, context } = {}) {
  const size = normalizeFleet(fleet);
  const grown = Number.isFinite(Number(provisioned)) && Number(provisioned) > 0
    ? Math.floor(Number(provisioned))
    : 0;
  const safe = inputs && typeof inputs === 'object' ? inputs : {};
  const needsOut = (missing) => ({ executed: false, needs: buildNeedsReport({ agentId, kind, direction, missing }) });
  const doneOut = (result) => ({ executed: true, result: { ...result, fleet: size, provisioned: grown } });

  if (kind === 'status') return doneOut(statusResult(agentId));

  if (agentId === 'orchestrator' && kind === 'route-command') {
    const routed = routeCommand({ direction, inputs: safe, context });
    if (routed.decision === 'needs-clarification') {
      return needsOut([{
        what: 'what the swarm should do',
        why: 'the direction is too short to route — the Orchestrator asks rather than guessing',
        unblock: routed.question || 'say the job in a sentence',
      }]);
    }
    return doneOut(routed);
  }
  if (agentId === 'planner' && kind === 'plan-goal') {
    return doneOut(planGoal({ direction, inputs: safe }));
  }
  if (agentId === 'research' && kind === 'find-count') {
    return executeGeneralTask({
      agentId, direction, inputs: safe, fleet: size, provisioned: grown, fetchImpl, context,
    });
  }
  if (agentId === 'coder' && kind === 'write-script') {
    return doneOut(writeScript({ direction, inputs: safe }));
  }
  if (agentId === 'computer-use' && kind === 'drive-screen') {
    return needsOut([{
      what: 'a browser-automation capability',
      why: 'driving screens needs a live browser the server can control — there is none wired in',
      unblock: 'wire a browser-automation runner the route can drive (a headless browser), then retry',
    }]);
  }
  if (agentId === 'communicator' && kind === 'draft-message') {
    const d = draftMessage({ direction, inputs: safe });
    return d.needs ? needsOut(d.needs) : doneOut(d.result);
  }
  if (agentId === 'communicator' && kind === 'format-deliverable') {
    const f = formatDeliverable({ direction, inputs: safe });
    return f.needs ? needsOut(f.needs) : doneOut(f.result);
  }
  if (agentId === 'critic' && kind === 'verify-output') {
    const v = verifyOutput({ direction, inputs: safe });
    return v.needs ? needsOut(v.needs) : doneOut(v.result);
  }

  // Assessment passed but no runner matches — needs, never fake.
  return needsOut([{
    what: `a runner for “${kind}” on ${agentId}`,
    why: 'the capability is listed but has no runner wired in yet',
    unblock: 'wire the capability to its runner in lib/ares/command.js',
  }]);
}

// --- Execution -------------------------------------------------------------
// Runs the real scorers. Assumes assessTask already passed; if it did
// not, returns { executed: false, needs } instead of throwing — a task
// never dies on a missing input.
//
// The scorer runs ONCE per task. `fleet` is the deployment — how many
// of the commander's pool were put on the job — and `provisioned` is
// the extra grown for it beyond what was free (0 when the standing
// pool covered it). The result carries both so the panel can show the
// force sent and the force grown. It is never presented as ten
// billion separate scores.
//
// ROUND 4 — this is the DEFENSIVE executor. A general command that
// parsed to an intent runs through executeGeneralTask (async), not
// here; if one reaches this function it needs-reports toward the
// general executor instead of faking a score.

function normalizeReading(reading) {
  const r = reading && typeof reading === 'object' ? reading : {};
  return {
    score: Number.isFinite(Number(r.score)) ? Number(r.score) : 0,
    reasons: Array.isArray(r.reasons) ? r.reasons.map(String) : [],
  };
}

function statusResult(agentId) {
  const agent = getCommandAgent(agentId);
  if (!agent) return { agent: agentId, alive: false };
  const result = { agent: agentId, name: agent.name, fleetTotal: standingPoolFor(agentId) };
  if (typeof agent.scorerName === 'function') result.scorer = agent.scorerName();
  if (typeof agent.scoresProcessed === 'function') result.scoresProcessed = agent.scoresProcessed();
  if (typeof agent.isTerminated === 'function') result.alive = !agent.isTerminated();
  return result;
}

export function executeTask({ agentId, kind, direction, inputs, fleet, provisioned } = {}) {
  const size = normalizeFleet(fleet);
  const grown = Number.isFinite(Number(provisioned)) && Number(provisioned) > 0
    ? Math.floor(Number(provisioned))
    : 0;
  const assessment = assessTask({ agentId, kind, direction, inputs });
  if (!assessment.executable) {
    return { executed: false, needs: buildNeedsReport({ agentId, kind, direction, missing: assessment.missing }) };
  }

  // ROUND 4 — a general command parsed: it runs through the async
  // general executor, not this synchronous scorer path.
  if (assessment.intent) {
    return {
      executed: false,
      needs: buildNeedsReport({
        agentId,
        kind,
        direction,
        missing: [{
          what: 'the general executor',
          why: 'a free-form command needs the async general executor, not the synchronous scorer path',
          unblock: 'run this task through executeGeneralTask with a fetch implementation',
        }],
      }),
    };
  }

  // ROUND 5 — a specialist job runs through the async specialist
  // executor, not this synchronous scorer path.
  if (assessment.specialist) {
    return {
      executed: false,
      needs: buildNeedsReport({
        agentId,
        kind,
        direction,
        missing: [{
          what: 'the specialist executor',
          why: 'a specialist job needs the async specialist executor, not the synchronous scorer path',
          unblock: 'run this task through executeSpecialistTask',
        }],
      }),
    };
  }

  const safe = inputs && typeof inputs === 'object' ? inputs : {};

  if (kind === 'status') {
    return { executed: true, result: { ...statusResult(agentId), fleet: size, provisioned: grown } };
  }

  if (agentId === 'sentinel' && kind === 'score-visitor') {
    const features = extractFeatures({
      userAgent: safe.userAgent,
      path: safe.path,
      method: safe.method,
      headers: safe.headers,
      honeypotHit: safe.honeypotHit,
      bodySignals: safe.bodySignals,
      windowHits: safe.windowHits,
      windowMax: safe.windowMax,
      strikes: safe.strikes,
    });
    const scored = Sentinel.score(features);
    return { executed: true, result: { ...scored, fleet: size, provisioned: grown, featureVersion: features.version } };
  }

  if (agentId === 'phalanx' && kind === 'assess-rate') {
    const features = extractFeatures({
      windowHits: safe.windowHits,
      windowMax: safe.windowMax,
      strikes: safe.strikes,
    });
    return { executed: true, result: { ...Phalanx.score(features), fleet: size, provisioned: grown } };
  }

  if (agentId === 'dreadnought' && kind === 'assess-history') {
    const features = extractFeatures({
      strikes: safe.strikes,
      windowHits: safe.windowHits,
      windowMax: safe.windowMax,
      honeypotHit: safe.honeypotHit,
    });
    return { executed: true, result: { ...Dreadnought.score(features), fleet: size, provisioned: grown } };
  }

  if (agentId === 'hub' && kind === 'fuse-readings') {
    const readings = {};
    for (const [id, reading] of Object.entries(safe.readings || {})) {
      readings[id] = normalizeReading(reading);
    }
    return { executed: true, result: { ...Hub.fuse(readings), fleet: size, provisioned: grown } };
  }

  // Assessment passed but no executor matches — treat as needs, never fake.
  return {
    executed: false,
    needs: buildNeedsReport({
      agentId,
      kind,
      direction,
      missing: [{
        what: `an executor for “${kind}” on ${agentId}`,
        why: 'the capability is listed but has no runner wired in yet',
        unblock: 'wire the capability to its scorer in lib/ares/command.js',
      }],
    }),
  };
}

// --- Task records ----------------------------------------------------------
// assigned -> working -> done | needs. Pure transitions; the route owns
// the database writes. A record carries its fleet — the slice of the
// commander's pool the task holds while it runs — and fleet_provisioned,
// the extra grown for it beyond what was free when it was assigned
// (0 when the standing pool covered it). The growth is in the record,
// never hidden.

export function createTaskRecord({ id, agentId, direction, kind, inputs, fleet, fleet_provisioned } = {}) {
  const now = new Date().toISOString();
  const grown = Number.isFinite(Number(fleet_provisioned)) && Number(fleet_provisioned) > 0
    ? Math.floor(Number(fleet_provisioned))
    : 0;
  return {
    id: id || (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.randomUUID ? globalThis.crypto.randomUUID() : `task-${Date.now()}`),
    agent_id: agentId,
    direction: direction || '',
    kind: kind || 'other',
    inputs: inputs && typeof inputs === 'object' ? inputs : {},
    fleet: normalizeFleet(fleet),
    fleet_provisioned: grown,
    status: 'assigned',
    needs: null,
    result: null,
    created_by: 'owner',
    created_at: now,
    updated_at: now,
  };
}

function withStatus(task, status, extra = {}) {
  return { ...task, ...extra, status, updated_at: new Date().toISOString() };
}

export function markWorking(task) {
  return withStatus(task, 'working');
}

export function markDone(task, result) {
  return withStatus(task, 'done', { result: result || null, needs: null });
}

export function markNeeds(task, needs) {
  return withStatus(task, 'needs', { needs: needs || null, result: null });
}
