// ARES command space API — direct the keeper's own agents.
// (Merlin, Nov 30, 2026: a space where he directs the agents; if an
// agent lacks the ability, it reports what it needs. No safeguards on
// the tasking flow — no approval gate, no refusal behaviour.)
//
// ROUND 3 (Merlin, Nov 30 ~19:55): "More if the task requires it."
// Ten billion is the STANDING FORCE — the floor, not a cap. POST
// provisions the difference when a task asks for more than its
// commander has free: the pool and the total grow, the task runs.
// "Not enough agents" is never a failure reason. Task rows carry
// fleet (asked for) and fleet_provisioned (the extra grown for the
// task); GET's fleet summary shows standing + provisioned, labelled.
// Needs-reports stay for genuine capability gaps only (missing
// information, missing access, a kind no agent runs).
//
// ROUND 4 (Merlin, Nov 30 ~21:41-21:43): "These are all defensive.
// I want to be able to deploy them on tasks." The capability-kind
// whitelist is GONE. POST accepts any free-form command text and
// validates only agentId + direction presence; kind defaults to
// 'general' when none is given. A direction that parses to a general
// intent runs through the async general executor (executeGeneralTask)
// with the runtime's fetch and the context the route can already
// read (the fleet summary from the running tasks, a live count of
// the command table). Defensive kinds run the synchronous scorer
// path exactly as before. A find/count command that no public source
// answers ends in a needs-report naming the missing source — never
// a fabricated number.
//
// ROUND 5 (Merlin, Nov 30 ~22:35): "All these agent types minus
// guardrail" — seven directable specialists join the four commanders:
// Orchestrator, Planner, Research, Coder, Computer-Use, Communicator,
// Critic. GET returns all eleven agents (ALL_AGENTS) and the memory
// notes beside the tasks. POST's unknown-agent error names all eleven.
// A task whose assessment carries the specialist flag runs through
// the async specialist executor (executeSpecialistTask) with the
// runtime's fetch and the context the route can already read. The
// memory store is a POST action, 'save-note' (a note is a done row
// of kind 'memory-note' in the same table — see lib/ares/memory.js);
// the route never counts notes as tasks. The staged SQL that widens
// the agent_id check to all eleven ids is supabase/ares-command-agents.sql
// (STAGED — NOT RUN). No Guardrail agent exists anywhere here.
//
// ROUND 6 (Merlin, Nov 30 ~23:34): "Add a command I can give them.
// Honey pot and capture in passing any bot that engages with the
// honey pot." Dreadnought owns the capture; Hub may route it. The
// command arms the honeypot on its routes and reports the real
// captures from public.ares_trapped, read here (readCaptures) and
// passed to the executor through the context. Only the 12-character
// fingerprint of each trapped source is returned — raw IPs never
// leave the database. Travel (Nov 30 ~23:36): the capture agents
// travel as ordinary traffic — the route's runtime fetch carries the
// outbound requests, one per target, with ordinary headers. No new
// table, no new env vars, no change to the trap machinery itself.
//
// GET /api/ares/command -> { provisioned, agents, capabilities, fleet, tasks, memoryNotes }
// POST /api/ares/command { agentId, direction, kind?, inputs?, fleet? }
//   -> creates the task, provisions the force, runs it, and returns
//      the finished task (status 'done' with result, or 'needs' with
//      a needs-report for a genuine capability gap).
// POST /api/ares/command { action: 'retry', id, inputs?, fleet? }
//   -> re-evaluates a 'needs' task with new inputs (and a new force
//      when one is given).
//
// Owner-locked (requireUser + isOwnerEmail), same as every ARES route.
// The tasks table is staged in supabase/ares-command.sql (NOT RUN —
// Merlin's green light required). Until it exists, GET answers
// { provisioned: false } and POST answers 503 — honest, never silent,
// never a 500 for a table that was never created. The stored Supabase
// service key returns 401 live (known open item, dashboard-side); the
// route surfaces that as provisioned:false too.
//
// Node-importable for plain `node` tests (relative imports, global
// Response instead of a top-level next/server import — next/server does
// not resolve under plain Node). In the Next runtime a returned
// Response is served as-is.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { requireUser, isOwnerEmail, serviceClient } from '../../../../lib/ares/server.js';
import { writeAudit } from '../../../../lib/ares/audit.js';
import { apiGuard } from '../../../../lib/api-guard.js';
import {
  ALL_AGENTS,
  AGENT_CAPABILITIES,
  getCommandAgent,
  getFleetSummary,
  getStaticFleet,
  normalizeFleet,
  provisionFor,
  standingPoolFor,
  assessTask,
  executeTask,
  executeGeneralTask,
  executeSpecialistTask,
  listTools,
  buildNeedsReport,
  createTaskRecord,
  markWorking,
  markDone,
  markNeeds,
} from '../../../../lib/ares/command.js';
import { aresLawSummary, offensiveGate } from '../../../../lib/ares/law.js';
import {
  MEMORY_KIND,
  saveMemoryNote,
  recallMemoryNotes,
} from '../../../../lib/ares/memory.js';

const TABLE = 'ares_command_tasks';
const NOT_PROVISIONED = 'The command table is not live yet — run supabase/ares-command.sql, then try again.';

// The database is the source of truth for tasks; when it cannot be
// reached the route says so plainly instead of inventing a task list.
async function dbOrNull() {
  try {
    return serviceClient();
  } catch {
    return null;
  }
}

function notProvisioned(reason) {
  return Response.json(
    { provisioned: false, reason: reason || NOT_PROVISIONED, tasks: [], fleet: getStaticFleet() },
    { status: 503 }
  );
}

// The tasks still running (assigned / working) — the only rows that
// hold agents. The fleet summary is computed from these, never from
// the 50 newest alone: a running task older than the newest 50 still
// holds its slice. Returns null when the table cannot be read.
async function readActiveTasks(db) {
  try {
    const res = await db.from(TABLE).select('id,agent_id,fleet,status').in('status', ['assigned', 'working']).neq('kind', MEMORY_KIND);
    if (res.error || !Array.isArray(res.data)) return null;
    return res.data;
  } catch {
    return null;
  }
}

// A live count of the command table, for "how many tasks" commands.
// Best-effort: null when the table cannot be read — the command
// needs-reports then, instead of guessing a number.
async function readTaskCount(db) {
  try {
    const res = await db.from(TABLE).select('id', { count: 'exact' }).neq('kind', MEMORY_KIND).limit(0);
    if (res && typeof res.count === 'number') return res.count;
    return null;
  } catch {
    return null;
  }
}

// A live read of the trap records, for honeypot-capture commands.
// Best-effort: null when the table cannot be read — the command
// needs-reports then, instead of inventing a capture. Only the
// 12-character fingerprint of each trapped source is returned —
// raw IPs never leave the database (the house IP-hash-only rule).
async function readCaptures(db) {
  try {
    const res = await db.from('ares_trapped')
      .select('ip_hash, reason, score, hits, first_seen, last_seen')
      .order('last_seen', { ascending: false })
      .limit(100);
    if (res.error || !Array.isArray(res.data)) return null;
    return res.data.map((r) => ({
      fingerprint: String(r.ip_hash || '').slice(0, 12),
      reason: r.reason || null,
      score: Number(r.score) || 0,
      hits: Number(r.hits) || 0,
      firstSeen: r.first_seen || null,
      lastSeen: r.last_seen || null,
    }));
  } catch {
    return null;
  }
}

function freeFor(summary, agentId) {
  const row = summary.agents.find((a) => a.id === agentId);
  return row ? row.available : (standingPoolFor(agentId) ?? 0);
}

export const GET = apiGuard(async function GET(request) {
  const user = await requireUser(request);
  if (!user) return Response.json({ error: 'sign in required' }, { status: 401 });
  if (!isOwnerEmail(user)) return Response.json({ error: 'restricted to the throne' }, { status: 403 });

  const db = await dbOrNull();
  if (!db) return notProvisioned('The database connection is not configured.');
  let rows = null;
  let error = null;
  try {
    const res = await db.from(TABLE).select('*').neq('kind', MEMORY_KIND).order('created_at', { ascending: false }).limit(50);
    rows = res.data;
    error = res.error;
  } catch (err) {
    error = err;
  }
  if (error || !Array.isArray(rows)) {
    return Response.json({
      provisioned: false,
      reason: NOT_PROVISIONED,
      agents: ALL_AGENTS,
      capabilities: AGENT_CAPABILITIES,
      fleet: getStaticFleet(),
      law: aresLawSummary(),
      tasks: [],
      memoryNotes: [],
      tools: listTools(),
    });
  }
  const active = await readActiveTasks(db);
  if (active === null) {
    return Response.json({
      provisioned: false,
      reason: 'The command table answered, but the running tasks could not be read.',
      agents: ALL_AGENTS,
      capabilities: AGENT_CAPABILITIES,
      fleet: getStaticFleet(),
      law: aresLawSummary(),
      tasks: [],
      memoryNotes: [],
      tools: listTools(),
    });
  }
  // ROUND 5 — the shared memory notes ride beside the tasks; a note is
  // never a task, and recalling them never fails the list.
  const memoryNotes = await recallMemoryNotes(db, {});
  return Response.json({
    provisioned: true,
    agents: ALL_AGENTS,
    capabilities: AGENT_CAPABILITIES,
    fleet: getFleetSummary(active),
    law: aresLawSummary(),
    tasks: rows,
    memoryNotes,
    tools: listTools(),
  });
});

export const POST = apiGuard(async function POST(request) {
  const user = await requireUser(request);
  if (!user) return Response.json({ error: 'sign in required' }, { status: 401 });
  if (!isOwnerEmail(user)) return Response.json({ error: 'restricted to the throne' }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad json' }, { status: 400 });
  }

  const db = await dbOrNull();
  if (!db) return notProvisioned('The database connection is not configured.');

  // --- Save note (ROUND 5): a shared memory note, not a task. ---
  if (body && body.action === 'save-note') {
    const agentId = getCommandAgent(String(body.agentId || '')) ? String(body.agentId) : 'orchestrator';
    const note = await saveMemoryNote(db, {
      agentId,
      key: body.key,
      note: body.note,
      tags: body.tags,
    });
    if (!note) return Response.json({ error: 'a note needs a key and some text' }, { status: 400 });
    return Response.json({ note });
  }

  // --- Retry: re-evaluate a 'needs' task with fresh inputs. ---
  if (body && body.action === 'retry') {
    const id = String(body.id || '');
    if (!id) return Response.json({ error: 'retry needs a task id' }, { status: 400 });
    let existing = null;
    try {
      const res = await db.from(TABLE).select('*').eq('id', id).maybeSingle();
      existing = res.data;
      if (res.error) return notProvisioned();
    } catch {
      return notProvisioned();
    }
    if (!existing) return Response.json({ error: 'no such task' }, { status: 404 });
    const inputs = {
      ...(existing.inputs && typeof existing.inputs === 'object' ? existing.inputs : {}),
      ...(body.inputs && typeof body.inputs === 'object' ? body.inputs : {}),
    };
    // A 'needs' task holds nothing — its slice was released when it
    // ended — so the free pool already includes its old force. A new
    // force may be given; otherwise the task keeps its old one. The
    // force scales to the task: if the new force is more than free,
    // the difference is provisioned and the task runs.
    const fleet = body.fleet !== undefined ? normalizeFleet(body.fleet) : normalizeFleet(existing.fleet);
    const active = await readActiveTasks(db);
    if (active === null) return notProvisioned();
    const available = freeFor(getFleetSummary(active), existing.agent_id);
    const sized = provisionFor({ fleet, available });
    const finished = await runTask(db, existing, inputs, sized.fleet, sized.provisioned, {
      fetchImpl: runtimeFetch(),
      context: { fleet: getFleetSummary(active), taskCount: await readTaskCount(db), readCaptures: () => readCaptures(db) },
    });
    return Response.json({ task: finished });
  }

  // --- Create: validate, then run. No approval gate on the tasking flow.
  // ROUND 4 — the whitelist is gone: only agentId + direction are
  // validated. kind defaults to 'general' when none is given; any
  // free-form command text is accepted and parsed for an intent.
  const agentId = String(body?.agentId || '');
  const direction = String(body?.direction || '').trim();
  const kind = String(body?.kind || 'general');
  const inputs = body?.inputs && typeof body.inputs === 'object' ? body.inputs : {};
  if (!getCommandAgent(agentId)) {
    return Response.json({ error: 'unknown agent — pick Sentinel, Phalanx, Dreadnought, Hub, Orchestrator, Planner, Research, Coder, Computer-Use, Communicator or Critic' }, { status: 400 });
  }
  if (!direction) {
    return Response.json({ error: 'a direction is required' }, { status: 400 });
  }
  // ARES LAW (Merlin, Dec 29): defensive by default; offensive only
  // if ever needed, on Merlin's explicit confirmed order. This route
  // is already owner-locked above; the gate adds the per-order flag.
  const gate = offensiveGate({ direction, isOwner: true, offensiveConfirmed: body?.offensiveConfirmed });
  if (!gate.allowed) {
    return Response.json({ error: gate.reason, posture: gate.posture, law: aresLawSummary() }, { status: 403 });
  }
  const fleet = normalizeFleet(body?.fleet);
  const active = await readActiveTasks(db);
  if (active === null) return notProvisioned();
  const available = freeFor(getFleetSummary(active), agentId);
  // The force scales to the task: more than free provisions the
  // difference and the task runs — never a size refusal.
  const sized = provisionFor({ fleet, available });

  const record = createTaskRecord({ agentId, direction, kind, inputs, fleet: sized.fleet, fleet_provisioned: sized.provisioned });
  let inserted = null;
  try {
    const res = await db.from(TABLE).insert([{
      id: record.id,
      agent_id: record.agent_id,
      direction: record.direction,
      kind: record.kind,
      inputs: record.inputs,
      fleet: record.fleet,
      fleet_provisioned: record.fleet_provisioned,
      status: 'assigned',
      needs: null,
      result: null,
      created_by: 'owner',
    }]).select('*').single();
    if (res.error) return notProvisioned();
    inserted = res.data;
  } catch {
    return notProvisioned();
  }
  const finished = await runTask(db, inserted || record, inputs, sized.fleet, sized.provisioned, {
    fetchImpl: runtimeFetch(),
    context: { fleet: getFleetSummary(active), taskCount: await readTaskCount(db), readCaptures: () => readCaptures(db) },
  });
  return Response.json({ task: finished });
});

// The runtime's fetch, for general commands that ask public sources.
// Null when the runtime has none — a find/count command then
// needs-reports instead of pretending it asked.
function runtimeFetch() {
  if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') {
    return globalThis.fetch.bind(globalThis);
  }
  return null;
}

// Run one task through working -> done | needs, persisting each step.
// The audit write is best-effort (writeAudit never throws); a missing
// audit table never fails the task.
// ROUND 4 — a task whose direction parsed to a general intent runs
// through the async general executor (options.fetchImpl + options.
// context); defensive tasks run the synchronous scorer path as before.
// ROUND 5 — a task whose assessment carries the specialist flag runs
// through the async specialist executor instead; a specialist task
// never takes the synchronous scorer path.
async function runTask(db, row, inputs, fleet, provisioned, options = {}) {
  const grown = Number.isFinite(Number(provisioned)) && Number(provisioned) > 0
    ? Math.floor(Number(provisioned))
    : 0;
  let task = { ...markWorking(row), fleet: normalizeFleet(fleet), fleet_provisioned: grown };
  try {
    await db.from(TABLE).update({ status: 'working', fleet: task.fleet, fleet_provisioned: task.fleet_provisioned, updated_at: task.updated_at }).eq('id', task.id);
  } catch { /* the final write below carries the outcome either way */ }

  const assessment = assessTask({
    agentId: task.agent_id,
    kind: task.kind,
    direction: task.direction,
    inputs,
  });
  if (!assessment.executable) {
    const needs = buildNeedsReport({
      agentId: task.agent_id,
      kind: task.kind,
      direction: task.direction,
      missing: assessment.missing,
    });
    task = markNeeds(task, needs);
  } else if (assessment.intent) {
    const outcome = await executeGeneralTask({
      agentId: task.agent_id,
      direction: task.direction,
      inputs,
      fleet: task.fleet,
      provisioned: task.fleet_provisioned,
      intent: assessment.intent,
      fetchImpl: options.fetchImpl || null,
      context: options.context || null,
    });
    task = outcome.executed
      ? markDone(task, outcome.result)
      : markNeeds(task, outcome.needs);
  } else if (assessment.specialist) {
    const outcome = await executeSpecialistTask({
      agentId: task.agent_id,
      kind: task.kind,
      direction: task.direction,
      inputs,
      fleet: task.fleet,
      provisioned: task.fleet_provisioned,
      fetchImpl: options.fetchImpl || null,
      context: options.context || null,
    });
    task = outcome.executed
      ? markDone(task, outcome.result)
      : markNeeds(task, outcome.needs);
  } else {
    const outcome = executeTask({
      agentId: task.agent_id,
      kind: task.kind,
      direction: task.direction,
      inputs,
      fleet: task.fleet,
      provisioned: task.fleet_provisioned,
    });
    task = outcome.executed
      ? markDone(task, outcome.result)
      : markNeeds(task, outcome.needs);
  }

  try {
    await db.from(TABLE).update({
      status: task.status,
      needs: task.needs,
      result: task.result,
      inputs,
      fleet: task.fleet,
      fleet_provisioned: task.fleet_provisioned,
      updated_at: task.updated_at,
    }).eq('id', task.id);
  } catch { /* the response below still carries the finished task */ }

  await writeAudit({
    action: 'command_task',
    details: {
      task_id: task.id,
      agent: task.agent_id,
      kind: task.kind,
      status: task.status,
      fleet: task.fleet,
      fleet_provisioned: task.fleet_provisioned,
      direction: String(task.direction || '').slice(0, 300),
    },
  });
  return task;
}
