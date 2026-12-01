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
// This module is PURE: no I/O, no database, no network. It decides
// what an agent can do, runs the real scorers when it can, and builds
// the structured needs-report when it cannot. The route (app/api/ares/
// command/route.js) owns persistence; the panel owns display.
//
// THE FLEET MODEL — honest, no faking:
//   * Ten billion individual agent records is not a real thing and
//     is never pretended: no per-agent rows, no invented per-agent
//     statuses. The force is countable pools: a standing total, and
//     a standing pool under each commander. A task takes a slice of its commander's
//     pool while it runs and releases it when it ends (done or
//     needs). Allocated counts only tasks still running (assigned /
//     working); finished tasks hold nothing.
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
//     Dreadnought, Hub. Trapped foreign agents in the prison are NOT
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
// training a model, any kind no agent runs) produces a needs-report
// naming what would unblock it — it is never pretended.

import { Sentinel, Phalanx, Dreadnought, Hub } from './agents.js';
import { extractFeatures } from './features.js';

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

const AGENT_OBJECTS = Object.freeze({
  sentinel: Sentinel,
  phalanx: Phalanx,
  dreadnought: Dreadnought,
  hub: Hub,
});

export function getCommandAgent(agentId) {
  return AGENT_OBJECTS[agentId] || null;
}

// --- Fleet summary ---------------------------------------------------------
// Allocated counts only tasks still running (assigned / working).
// Finished tasks (done / needs) hold nothing — their agents are free.
// Rows for unknown agents are ignored; a fleet that is missing or not
// a positive number counts as 0 allocated.
//
// ROUND 3 — the summary shows the force as it grows. Per commander:
// standing (the quarter of the ten-billion floor), provisioned (the
// extra beyond standing that running tasks currently hold), total
// (standing + provisioned), allocated (what running tasks hold),
// available (total - allocated, never negative — the pool grew to
// cover the task, so a running task never leaves its commander short).
// The top level carries the same five numbers across the whole force.

export function getFleetSummary(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];
  const agents = COMMAND_AGENTS.map((a) => {
    const standing = FLEET_ALLOCATION[a.id];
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
  const standing = FLEET_TOTAL;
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

// --- Assessment ------------------------------------------------------------
// assessTask answers one question: can this agent run this task with the
// inputs given? { executable: true, missing: [] } or { executable: false,
// missing: [{ what, why, unblock }] } — the missing entries ARE the
// needs-report's body.
//
// ROUND 3 — size is no longer a reason a task cannot run. The force
// scales to the task ("More if the task requires it"), so a task
// asking for more agents than are free is executable — the difference
// is provisioned by the route, not reported as missing. Only genuine
// capability gaps (missing information, missing access, a kind no
// agent runs) make a task non-executable.

export function assessTask({ agentId, kind, direction, inputs } = {}) {
  const agent = getCommandAgent(agentId);
  if (!agent) {
    return {
      executable: false,
      missing: [{
        what: `an agent called “${agentId || 'unknown'}”`,
        why: 'no such agent exists in the ARES hive',
        unblock: 'pick one of Sentinel, Phalanx, Dreadnought or Hub',
      }],
    };
  }

  const capability = getCapability(agentId, kind);
  if (!capability) {
    // The job exists — on another agent. Say so, and name the right one.
    const elsewhere = kind ? findCapabilityElsewhere(kind) : null;
    if (elsewhere) {
      const other = COMMAND_AGENTS.find((a) => a.id === elsewhere.agentId);
      return {
        executable: false,
        missing: [{
          what: `the ${other ? other.name : elsewhere.agentId} capability “${kind}”`,
          why: `${agent.name} does not run this job — ${other ? other.name : elsewhere.agentId} does`,
          unblock: `assign this direction to ${other ? other.name : elsewhere.agentId} instead`,
        }],
      };
    }
    // No agent runs this kind today — the needs-report names what a new
    // capability would need. Never a silent stall, never a refusal.
    return { executable: false, missing: missingForUnknownKind({ agentId, kind, direction }) };
  }

  const missing = [];
  for (const need of capability.needs) {
    if (!hasValue(inputs, need.key)) {
      missing.push({ what: need.label, why: need.why, unblock: need.unblock });
    }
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
  const result = { agent: agentId, name: agent.name, fleetTotal: FLEET_ALLOCATION[agentId] };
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
