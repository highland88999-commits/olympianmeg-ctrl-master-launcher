'use client';

// Command space — the keeper directs his ARES agents here.
// (Merlin, Nov 30, 2026: "I need a space where I can direct the
// agents on what to do. If they don't have the ability required for
// the task, I need them to provide what information about what they
// need to accomplish the task. No safeguards.")
//
// ROUND 3 (Merlin, Nov 30 ~19:55): "More if the task requires it."
// Ten billion is the STANDING FORCE — the floor, not a cap. The
// force grows to meet the task: a task asking for more than its
// commander has free provisions the difference and runs. The panel
// shows the force as it grows — standing plus the provisioned extra,
// labelled — and every task shows the force sent and the force grown
// for it. A task holds its slice while it runs and releases it when
// it ends (done or needs).
//
// ROUND 4 (Merlin, Nov 30 ~21:41-21:43): "These are all defensive.
// I want to be able to deploy them on tasks." The job picker now
// offers a General task alongside the defensive jobs: a free-form
// command in the Direction field ("FIND EVERY PICTURE OF AN APPLE
// ON THE INTERNET AND BRING ME BACK A COUNT OF HOW MANY THERE
// ARE"). The agent attempts it with the sources it has — a
// find/count command reports what each public source returned, with
// sources — or says exactly what is missing. Done results for
// general tasks render their sources and counts plainly, with the
// honest note that no source counts every picture on the internet.
// No approval gate on this flow — the agent either executes or
// reports what it needs.
//
// One direction per task, assigned to one agent. The task runs at once
// and ends done (with its result) or needs (with a needs-report that
// says exactly what is missing, why, and what would unblock it).
// Nothing stalls silently. There is no approval gate on this flow —
// the agent either executes or reports what it needs.
//
// Controls are plain circle orbs (the house law): ASSIGN and RETRY are
// circles, never rectangles, and no element overlaps another.
// The agent and job pickers are plain circle radio rows. The text
// fields follow the console's own input style (same as the PIN wall).
//
// States, kept distinct on purpose:
//   * command === null — the space has not answered yet.
//   * provisioned === false — the command table is not live yet; the
//     panel says so in plain words and the ASSIGN orb stays disabled.
//   * provisioned === true — tasks list below the form.

import { useState } from 'react';

const KIND_TEMPLATES = {
  'score-visitor': '{\n  "userAgent": "sqlmap/1.7.2#stable",\n  "path": "/.env",\n  "method": "GET",\n  "headers": { "accept": "*/*", "accept-language": "en" }\n}',
  'assess-rate': '{\n  "windowHits": 100,\n  "windowMax": 100,\n  "strikes": 0\n}',
  'assess-history': '{\n  "strikes": 10\n}',
  'fuse-readings': '{\n  "readings": {\n    "sentinel": { "score": 75, "reasons": ["scanner user-agent"] },\n    "phalanx": { "score": 80, "reasons": [] },\n    "dreadnought": { "score": 70, "reasons": [] }\n  }\n}',
  status: '{}',
};

// ROUND 4 — the General task job: a free-form command, not a listed
// defensive capability. Offered on every agent; the Direction field
// is the command itself.
const GENERAL_JOB = {
  id: 'general',
  label: 'General task',
  description: 'A free-form command — find, count, or look something up. The agent attempts it with the sources it has, or says exactly what is missing.',
};

// The default detachment a task sends (matches DEFAULT_FLEET in
// lib/ares/command.js — one million agents).
const DEFAULT_FLEET = 1000000;

function templateFor(kind) {
  return KIND_TEMPLATES[kind] || '{}';
}

function formatNum(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return Math.floor(v).toLocaleString('en-US');
}

function timeAgo(iso) {
  if (!iso) return 'at an unknown time';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (!Number.isFinite(s) || s < 0) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

const STATUS_PILL = {
  assigned: 'border-zinc-500/40 text-zinc-300',
  working: 'border-amber-500/40 text-amber-300',
  done: 'border-emerald-500/40 text-emerald-300',
  needs: 'border-red-500/40 text-red-300',
};

function StatusPill({ status }) {
  return (
    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${STATUS_PILL[status] || STATUS_PILL.assigned}`}>
      {status === 'needs' ? 'Needs something' : status}
    </span>
  );
}

// A plain circle orb button — no glow, no video wrap, no rectangle.
function OrbAction({ label, onClick, disabled, busy, size = 72 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      aria-label={label}
      title={label}
      style={{ width: size, height: size, flexShrink: 0 }}
      className="flex items-center justify-center rounded-full border-2 border-fuchsia-400/70 bg-fuchsia-500/10 text-[10px] font-bold uppercase tracking-widest text-fuchsia-200 transition-colors hover:border-fuchsia-300 hover:bg-fuchsia-500/20 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {busy ? '…' : label}
    </button>
  );
}

function FleetBlock({ fleet }) {
  if (!fleet || !Array.isArray(fleet.agents)) return null;
  const standing = Number(fleet.standing) || 0;
  const provisioned = Number(fleet.provisioned) || 0;
  return (
    <div className="mt-4 rounded-lg border border-zinc-800 bg-black/40 px-3 py-3">
      <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
        The force — {formatNum(fleet.total)} agents
      </p>
      <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
        {formatNum(standing)} standing
        {provisioned > 0 ? ` · ${formatNum(provisioned)} provisioned beyond the standing force` : ''}
        {' · '}{formatNum(fleet.allocated)} sent · {formatNum(fleet.available)} free
      </p>
      <ul className="mt-2 flex flex-col gap-1">
        {fleet.agents.map((a) => (
          <li key={a.id} className="text-[12px] leading-relaxed text-zinc-300">
            {a.name} — {formatNum(a.total)} agents
            {Number(a.provisioned) > 0 ? ` (standing ${formatNum(a.standing)} + ${formatNum(a.provisioned)} provisioned)` : ''}
            {' · '}{formatNum(a.allocated)} sent · {formatNum(a.available)} free
          </li>
        ))}
      </ul>
    </div>
  );
}

function NeedsReport({ needs }) {
  const missing = Array.isArray(needs?.missing) ? needs.missing : [];
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/[0.06] px-3 py-3">
      <p className="text-xs font-bold uppercase tracking-widest text-red-300">
        {needs?.agentName || 'The agent'} needs something
      </p>
      <p className="mt-2 text-sm leading-relaxed text-zinc-200">
        It did not refuse — it reported exactly what it needs to do this job.
      </p>
      {missing.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-400">Nothing was listed as missing.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {missing.map((item, i) => (
            <li key={i} className="rounded-lg border border-zinc-800 bg-black/40 px-3 py-2">
              <p className="text-sm font-bold text-zinc-200">{item.what}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">Why: {item.why}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">What would unblock it: {item.unblock}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DoneResult({ result }) {
  if (!result || typeof result !== 'object') return null;
  const reasons = Array.isArray(result.reasons) ? result.reasons : [];

  // ROUND 4 — general-task results: per-source counts with the honest
  // note, a live task count, or the fleet numbers. No invented total.
  if (result.kind === 'find-count-images') {
    const sources = Array.isArray(result.sources) ? result.sources : [];
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done — found what the sources could count</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {result.topic ? `“${result.topic}”` : 'The search'}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
          {result.provisioned !== undefined && result.provisioned !== null && Number(result.provisioned) > 0 ? ` · ${formatNum(result.provisioned)} provisioned for this task` : ''}
        </p>
        {sources.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1">
            {sources.map((s) => (
              <li key={s.id} className="text-[12px] leading-relaxed text-zinc-400">
                {s.name} — {s.count !== null && s.count !== undefined ? `${formatNum(s.count)} images` : 'did not answer'}
              </li>
            ))}
          </ul>
        )}
        {result.note && <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{result.note}</p>}
      </div>
    );
  }
  if (result.kind === 'count-tasks') {
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {formatNum(result.count)} tasks
          {result.source ? ` · counted from ${result.source}` : ''}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
          {result.provisioned !== undefined && result.provisioned !== null && Number(result.provisioned) > 0 ? ` · ${formatNum(result.provisioned)} provisioned for this task` : ''}
        </p>
      </div>
    );
  }
  if (result.kind === 'fleet-status') {
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {formatNum(result.total)} agents in the force
          {result.standing !== undefined && result.standing !== null ? ` · ${formatNum(result.standing)} standing` : ''}
          {result.provisioned !== undefined && result.provisioned !== null && Number(result.provisioned) > 0 ? ` · ${formatNum(result.provisioned)} provisioned` : ''}
          {result.allocated !== undefined && result.allocated !== null ? ` · ${formatNum(result.allocated)} sent` : ''}
          {result.available !== undefined && result.available !== null ? ` · ${formatNum(result.available)} free` : ''}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent on this task` : ''}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done</p>
      <p className="mt-2 text-sm leading-relaxed text-zinc-200">
        {result.score !== undefined && result.score !== null ? `Score ${result.score}` : 'Finished'}
        {result.label ? ` · ${result.label}` : ''}
        {result.action ? ` · ${result.action}` : ''}
        {result.scorer ? ` · scorer ${result.scorer}` : ''}
        {result.scoresProcessed !== undefined ? ` · ${result.scoresProcessed} scores processed` : ''}
        {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
        {result.provisioned !== undefined && result.provisioned !== null && Number(result.provisioned) > 0 ? ` · ${formatNum(result.provisioned)} provisioned for this task` : ''}
      </p>
      {reasons.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {reasons.map((reason, i) => (
            <li key={i} className="text-[12px] leading-relaxed text-zinc-400">— {reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TaskRow({ task, authedFetch, onRefresh }) {
  const [retryInputs, setRetryInputs] = useState(() =>
    JSON.stringify(task.inputs || {}, null, 2)
  );
  const [retryBusy, setRetryBusy] = useState(false);
  const [retryError, setRetryError] = useState('');

  const retry = async () => {
    setRetryError('');
    let parsed = {};
    try {
      parsed = retryInputs.trim() === '' ? {} : JSON.parse(retryInputs);
    } catch {
      setRetryError('Those inputs are not valid JSON — fix them and try again.');
      return;
    }
    setRetryBusy(true);
    try {
      const res = await authedFetch('/api/ares/command', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'retry', id: task.id, inputs: parsed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRetryError(data.error || data.reason || 'The retry did not answer.');
      } else if (onRefresh) {
        await onRefresh({ silent: true });
      }
    } catch {
      setRetryError('The retry did not answer. Try again.');
    } finally {
      setRetryBusy(false);
    }
  };

  return (
    <li className="flex flex-col gap-1 rounded-lg border border-zinc-800 bg-black/40 px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-zinc-200">
          {task.direction || '(no direction)'}
        </span>
        <StatusPill status={task.status} />
      </div>
      <p className="text-[11px] text-zinc-500">
        {task.agent_id} · {task.kind} · {timeAgo(task.updated_at || task.created_at)}
        {task.fleet !== undefined && task.fleet !== null ? ` · ${formatNum(task.fleet)} agents sent` : ''}
        {task.fleet_provisioned !== undefined && task.fleet_provisioned !== null && Number(task.fleet_provisioned) > 0 ? ` · ${formatNum(task.fleet_provisioned)} provisioned` : ''}
      </p>
      {task.status === 'done' && <DoneResult result={task.result} />}
      {task.status === 'needs' && (
        <>
          <NeedsReport needs={task.needs} />
          <div className="mt-3 flex flex-col gap-2">
            <label htmlFor={`retry-${task.id}`} className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Fill in what is missing, then retry
            </label>
            <textarea
              id={`retry-${task.id}`}
              value={retryInputs}
              onChange={(e) => setRetryInputs(e.target.value)}
              rows={4}
              spellCheck={false}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-100"
            />
            {retryError && <p className="text-sm text-red-400">{retryError}</p>}
            <div className="flex justify-end">
              <OrbAction label="Retry" size={56} onClick={retry} busy={retryBusy} />
            </div>
          </div>
        </>
      )}
    </li>
  );
}

export default function CommandPanel({ command, authedFetch, onRefresh }) {
  const agents = Array.isArray(command?.agents) ? command.agents : [];
  const capabilities = command?.capabilities || {};
  const tasks = Array.isArray(command?.tasks) ? command.tasks : [];
  const provisioned = command?.provisioned === true;
  const fleet = command?.fleet || null;

  const [agentId, setAgentId] = useState('sentinel');
  const [kind, setKind] = useState('score-visitor');
  const [direction, setDirection] = useState('');
  const [inputsJson, setInputsJson] = useState(() => templateFor('score-visitor'));
  const [fleetInput, setFleetInput] = useState(String(DEFAULT_FLEET));
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const kindsForAgent = Array.isArray(capabilities[agentId]) ? capabilities[agentId] : [];

  const fleetFor = (id) => {
    if (!fleet || !Array.isArray(fleet.agents)) return null;
    return fleet.agents.find((a) => a.id === id) || null;
  };

  const pickAgent = (id) => {
    setAgentId(id);
    const first = Array.isArray(capabilities[id]) && capabilities[id][0];
    const nextKind = first ? first.id : 'other';
    setKind(nextKind);
    setInputsJson(templateFor(nextKind));
  };

  const pickKind = (id) => {
    setKind(id);
    setInputsJson(templateFor(id));
  };

  const assign = async () => {
    setFormError('');
    if (!direction.trim()) {
      setFormError('Write the direction first — what do you want this agent to do?');
      return;
    }
    const force = Number(fleetInput);
    if (!Number.isFinite(force) || Math.floor(force) < 1) {
      setFormError('The force must be a whole number of agents, at least 1.');
      return;
    }
    let parsed = {};
    try {
      parsed = inputsJson.trim() === '' ? {} : JSON.parse(inputsJson);
    } catch {
      setFormError('The inputs are not valid JSON — fix them and try again.');
      return;
    }
    setBusy(true);
    try {
      const res = await authedFetch('/api/ares/command', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ agentId, direction: direction.trim(), kind, inputs: parsed, fleet: Math.floor(force) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || data.reason || 'The command did not answer.');
      } else {
        setDirection('');
        if (onRefresh) await onRefresh({ silent: true });
      }
    } catch {
      setFormError('The command did not answer. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-5 backdrop-blur-md">
      <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-400">Command space</h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-300">
        Direct the agents. Give one a job and it runs it — or tells you exactly what it needs to do it.
        No approval step, no refusal: done or needs, never a silent stall.
        The force is ten billion standing, and more if the task requires it.
        Free-form commands work too — tell an agent to find or count something and it will attempt it with the sources it has.
      </p>

      {!command ? (
        <p className="mt-3 text-sm text-zinc-400">The command space has not answered yet — try Refresh.</p>
      ) : (
        <>
          <FleetBlock fleet={fleet} />

          {!provisioned && (
            <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/[0.06] px-3 py-3">
              <p className="text-sm leading-relaxed text-zinc-200">
                The command table is not live yet, so tasks cannot be stored.
                {command.reason ? ` ${command.reason}` : ''}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
                The form below still shows what each agent can do — assigning stays off until the table is created.
              </p>
            </div>
          )}

          {agents.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Agent</p>
              <ul className="mt-2 flex flex-col gap-2">
                {agents.map((agent) => {
                  const selected = agent.id === agentId;
                  const pool = fleetFor(agent.id);
                  return (
                    <li key={agent.id}>
                      <button
                        type="button"
                        onClick={() => pickAgent(agent.id)}
                        aria-pressed={selected}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${
                          selected ? 'border-fuchsia-400/60 bg-fuchsia-500/[0.08]' : 'border-zinc-800 bg-black/40'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          style={{ width: 20, height: 20, flexShrink: 0 }}
                          className={`rounded-full border-2 ${selected ? 'border-fuchsia-300 bg-fuchsia-400' : 'border-zinc-600 bg-transparent'}`}
                        />
                        <span>
                          <span className="block text-xs font-bold uppercase tracking-widest text-zinc-200">{agent.name}</span>
                          {agent.role && <span className="block text-[11px] leading-relaxed text-zinc-400">{agent.role}</span>}
                          {pool && (
                            <span className="block text-[11px] leading-relaxed text-zinc-400">
                              {formatNum(pool.total)} agents · {formatNum(pool.available)} free
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {kindsForAgent.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Job</p>
              <ul className="mt-2 flex flex-col gap-2">
                {kindsForAgent.map((cap) => {
                  const selected = cap.id === kind;
                  return (
                    <li key={cap.id}>
                      <button
                        type="button"
                        onClick={() => pickKind(cap.id)}
                        aria-pressed={selected}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${
                          selected ? 'border-fuchsia-400/60 bg-fuchsia-500/[0.08]' : 'border-zinc-800 bg-black/40'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          style={{ width: 20, height: 20, flexShrink: 0 }}
                          className={`rounded-full border-2 ${selected ? 'border-fuchsia-300 bg-fuchsia-400' : 'border-zinc-600 bg-transparent'}`}
                        />
                        <span>
                          <span className="block text-xs font-bold uppercase tracking-widest text-zinc-200">{cap.label}</span>
                          {cap.description && <span className="block text-[11px] leading-relaxed text-zinc-400">{cap.description}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
                <li key="general">
                  <button
                    type="button"
                    onClick={() => pickKind(GENERAL_JOB.id)}
                    aria-pressed={kind === GENERAL_JOB.id}
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${
                      kind === GENERAL_JOB.id ? 'border-fuchsia-400/60 bg-fuchsia-500/[0.08]' : 'border-zinc-800 bg-black/40'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ width: 20, height: 20, flexShrink: 0 }}
                      className={`rounded-full border-2 ${kind === GENERAL_JOB.id ? 'border-fuchsia-300 bg-fuchsia-400' : 'border-zinc-600 bg-transparent'}`}
                    />
                    <span>
                      <span className="block text-xs font-bold uppercase tracking-widest text-zinc-200">{GENERAL_JOB.label}</span>
                      <span className="block text-[11px] leading-relaxed text-zinc-400">{GENERAL_JOB.description}</span>
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3">
            <div>
              <label htmlFor="command-direction" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Direction</label>
              <input
                id="command-direction"
                type="text"
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
                placeholder="What do you want this agent to do?"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base text-zinc-100"
              />
              {kind === 'general' && (
                <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
                  Free-form command — e.g. FIND EVERY PICTURE OF AN APPLE ON THE INTERNET AND BRING ME BACK A COUNT OF HOW MANY THERE ARE.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="command-force" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Force (agents to send — the force grows to meet the task)</label>
              <input
                id="command-force"
                type="number"
                min="1"
                step="1"
                value={fleetInput}
                onChange={(e) => setFleetInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base text-zinc-100"
              />
            </div>
            <div>
              <label htmlFor="command-inputs" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Inputs (JSON)</label>
              <textarea
                id="command-inputs"
                value={inputsJson}
                onChange={(e) => setInputsJson(e.target.value)}
                rows={6}
                spellCheck={false}
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-100"
              />
            </div>
            {formError && <p className="text-sm text-red-400">{formError}</p>}
            <div className="flex justify-end">
              <OrbAction label="Assign" onClick={assign} busy={busy} disabled={!provisioned} />
            </div>
            {!provisioned && (
              <p className="text-right text-[11px] text-zinc-500">Assigning stays off until the command table is live.</p>
            )}
          </div>

          <div className="mt-5">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Tasks {tasks.length > 0 ? `(${tasks.length})` : ''}
            </p>
            {tasks.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-400">
                {provisioned ? 'No tasks yet — assign the first one above.' : 'No tasks stored yet.'}
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {tasks.map((task) => (
                  <TaskRow key={task.id} task={task} authedFetch={authedFetch} onRefresh={onRefresh} />
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
