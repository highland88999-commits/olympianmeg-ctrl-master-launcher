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
// ROUND 5 (Merlin, Nov 30 ~22:35): "All these agent types minus
// guardrail" — seven directable specialists join the four
// commanders: Orchestrator, Planner, Research, Coder, Computer-Use,
// Communicator, Critic. The agent picker now lists all eleven; the
// job picker lists each agent's real capabilities, and Done results
// render each specialist's answer plainly: a route, a plan of steps,
// a script draft, a message draft, a formatted deliverable, or a
// verification verdict with evidence. The standing force is now
// twenty-one billion five hundred million — ten billion under the
// four commanders, ten billion under the Orchestrator (the
// executioner), two hundred fifty million under each of the six
// other specialists. The Memory section below the tasks shows the
// shared notes; a note is saved with the Save note orb and never
// counts as a task.
//
// ROUND 6 (Merlin, Nov 30 ~23:34): "Add a command I can give them.
// Honey pot and capture in passing any bot that engages with the
// honey pot." Dreadnought owns the capture; Hub may route it. The
// panel offers the Honeypot — capture job (with a targets input for
// the travel legs) and renders the honeypot result plainly: the
// armed routes, the real captures with fingerprints, the travel
// legs, and the trap leg. When the command ends needs — the trap
// leg is broken, or a host blocked the travel — the needs-report
// still shows the armed routes and the captures so far. Travel
// (Nov 30 ~23:36): the capture agents travel as ordinary traffic,
// host to host over the targets the keeper names; the capture
// itself still happens only on the Olympus honeypot.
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
  // ROUND 6 — the honeypot-capture job: targets are the hosts to
  // travel to as ordinary traffic. Empty means no travel — arm and
  // report the captures only.
  'honeypot-capture': '{\n  "targets": []\n}',
  status: '{}',
  // ROUND 5 — the specialists' templates.
  'route-command': '{}',
  'plan-goal': '{\n  "steps": [\n    { "label": "record the episode" },\n    { "label": "cut the audio", "dependsOn": ["step-1"] }\n  ]\n}',
  'find-count': '{}',
  'write-script': '{\n  "language": "node",\n  "steps": ["read the folder", "count the files"]\n}',
  'drive-screen': '{}',
  'draft-message': '{\n  "to": "Devan"\n}',
  'format-deliverable': '{\n  "text": "apples; oranges; pears",\n  "format": "list"\n}',
  'verify-output': '{\n  "output": "Openverse returned 123,456 pictures of apples."\n}',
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
      {needs?.kind === 'honeypot-capture' && (
        <div className="mt-3 rounded-lg border border-zinc-800 bg-black/40 px-3 py-2">
          <p className="text-[12px] leading-relaxed text-zinc-300">
            The honeypot is armed on {Array.isArray(needs.armed) ? needs.armed.length : 0} routes
            {Array.isArray(needs.captures) && needs.captures.length > 0 ? ` · ${needs.captures.length} bot${needs.captures.length === 1 ? '' : 's'} already captured` : ' · nothing captured yet'}
            {needs.trapLeg ? ` · trap leg ${needs.trapLeg}` : ''}
          </p>
          {Array.isArray(needs.captures) && needs.captures.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {needs.captures.map((c) => (
                <li key={c.fingerprint} className="text-[12px] leading-relaxed text-zinc-400">
                  {c.fingerprint} — {c.reason || 'captured'} · score {c.score}
                  {c.lastSeen ? ` · ${timeAgo(c.lastSeen)}` : ''}
                </li>
              ))}
            </ul>
          )}
          {Array.isArray(needs.travelled) && needs.travelled.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {needs.travelled.map((leg) => (
                <li key={leg.target} className="text-[12px] leading-relaxed text-zinc-400">
                  Travelled to {leg.target} as ordinary traffic — {leg.reached ? `answered ${leg.status}` : `blocked: ${leg.reason}`}
                </li>
              ))}
            </ul>
          )}
        </div>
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

  // ROUND 5 — the specialists' answers, rendered plainly.
  if (result.kind === 'route') {
    const steps = Array.isArray(result.steps) ? result.steps : [];
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done — routed</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {result.decision === 'workflow' ? 'A multi-step workflow' : 'A simple lookup'}
          {result.agent ? ` · runs on ${result.agent}` : ''}
          {steps.length > 0 ? ` · ${steps.length} step${steps.length === 1 ? '' : 's'}` : ''}
          {result.state && result.state.openTasks !== undefined ? ` · ${result.state.openTasks} task${result.state.openTasks === 1 ? '' : 's'} running` : ''}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
        </p>
        {steps.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1">
            {steps.map((step) => (
              <li key={step.id} className="text-[12px] leading-relaxed text-zinc-400">
                {step.label}
                {step.agent ? ` · ${step.agent}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (result.kind === 'plan') {
    const steps = Array.isArray(result.steps) ? result.steps : [];
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
          Done — a plan{result.revised ? ' (revised)' : ''}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {result.goal ? `“${result.goal}”` : 'The goal'}
          {result.failedStep ? ` · ${result.failedStep} failed, retried below` : ''}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
        </p>
        {steps.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1">
            {steps.map((step) => (
              <li key={step.id} className="text-[12px] leading-relaxed text-zinc-400">
                {step.label}
                {step.agent ? ` · ${step.agent}` : ''}
                {Array.isArray(step.dependsOn) && step.dependsOn.length > 0 ? ` · after ${step.dependsOn.join(', ')}` : ''}
                {step.status ? ` · ${step.status}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (result.kind === 'script') {
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done — a script draft</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {result.language ? `${result.language} · ` : ''}a draft, never run
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
        </p>
        {result.script && (
          <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-300">{result.script}</pre>
        )}
        {result.note && <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{result.note}</p>}
      </div>
    );
  }
  if (result.kind === 'draft') {
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done — a draft</p>
        {result.text && (
          <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-300">{result.text}</pre>
        )}
        {result.note && <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{result.note}</p>}
        {result.fleet !== undefined && result.fleet !== null && (
          <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{formatNum(result.fleet)} agents sent</p>
        )}
      </div>
    );
  }
  if (result.kind === 'formatted') {
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done</p>
        {result.text && (
          <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-300">{result.text}</pre>
        )}
        {result.fleet !== undefined && result.fleet !== null && (
          <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{formatNum(result.fleet)} agents sent</p>
        )}
      </div>
    );
  }
  if (result.kind === 'verification') {
    const checks = Array.isArray(result.checks) ? result.checks : [];
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
          Done — the Critic says {result.verdict === 'pass' ? 'pass' : 'fail'}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {result.passed !== undefined ? `${result.passed} passed` : ''}
          {result.failed !== undefined ? ` · ${result.failed} failed` : ''}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
        </p>
        {checks.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1">
            {checks.map((check, i) => (
              <li key={i} className="text-[12px] leading-relaxed text-zinc-400">
                {check.pass ? 'Pass' : 'Fail'} — {check.evidence}
              </li>
            ))}
          </ul>
        )}
        {result.testResults && (
          <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">
            Test results given: {result.testResults.passed} passed, {result.testResults.failed} failed
          </p>
        )}
      </div>
    );
  }

  // ROUND 6 — the honeypot-capture answer: the armed routes, the
  // real captures with fingerprints, the travel legs, and the trap
  // leg. A capture is only ever counted when a bot engages the
  // honeypot on Olympus and the trap leg fires.
  if (result.kind === 'honeypot-capture') {
    const captures = Array.isArray(result.captures) ? result.captures : [];
    const armed = Array.isArray(result.armed) ? result.armed : [];
    const travelled = Array.isArray(result.travelled) ? result.travelled : [];
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] px-3 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Done — the honeypot is armed</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {armed.length} honeypot routes armed
          {captures.length > 0 ? ` · ${captures.length} bot${captures.length === 1 ? '' : 's'} captured` : ' · no bots captured yet'}
          {result.trapLeg ? ` · trap leg ${result.trapLeg}` : ''}
          {result.fleet !== undefined && result.fleet !== null ? ` · ${formatNum(result.fleet)} agents sent` : ''}
        </p>
        {captures.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1">
            {captures.map((c) => (
              <li key={c.fingerprint} className="text-[12px] leading-relaxed text-zinc-400">
                {c.fingerprint} — {c.reason || 'captured'} · score {c.score} · {c.hits} hit{c.hits === 1 ? '' : 's'}
                {c.lastSeen ? ` · ${timeAgo(c.lastSeen)}` : ''}
              </li>
            ))}
          </ul>
        )}
        {travelled.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1">
            {travelled.map((leg) => (
              <li key={leg.target} className="text-[12px] leading-relaxed text-zinc-400">
                Travelled to {leg.target} as ordinary traffic — {leg.reached ? `answered ${leg.status}` : `blocked: ${leg.reason}`}
              </li>
            ))}
          </ul>
        )}
        {result.note && <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{result.note}</p>}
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

// ROUND 5 — the shared memory notes, read from GET's memoryNotes.
// A note is never a task: it carries a key, the note, the agent that
// remembered it, and when.
function MemoryNotes({ notes }) {
  const list = Array.isArray(notes) ? notes : [];
  return (
    <div className="mt-5">
      <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
        Memory {list.length > 0 ? `(${list.length})` : ''}
      </p>
      {list.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-400">Nothing remembered yet — save a note below.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {list.map((note) => (
            <li key={note.id || note.key} className="rounded-lg border border-zinc-800 bg-black/40 px-3 py-3">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-200">{note.key}</p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-300">{note.note}</p>
              <p className="mt-1 text-[11px] text-zinc-500">
                {note.agent ? `${note.agent} · ` : ''}{note.createdAt ? timeAgo(note.createdAt) : ''}
                {Array.isArray(note.tags) && note.tags.length > 0 ? ` · ${note.tags.join(', ')}` : ''}
              </p>
            </li>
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
  const memoryNotes = Array.isArray(command?.memoryNotes) ? command.memoryNotes : [];
  const provisioned = command?.provisioned === true;
  const fleet = command?.fleet || null;

  const [agentId, setAgentId] = useState('sentinel');
  const [kind, setKind] = useState('score-visitor');
  const [direction, setDirection] = useState('');
  const [inputsJson, setInputsJson] = useState(() => templateFor('score-visitor'));
  const [fleetInput, setFleetInput] = useState(String(DEFAULT_FLEET));
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [noteKey, setNoteKey] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteError, setNoteError] = useState('');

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

  const saveNote = async () => {
    setNoteError('');
    if (!noteKey.trim() || !noteText.trim()) {
      setNoteError('A memory note needs a key and some text.');
      return;
    }
    setNoteBusy(true);
    try {
      const res = await authedFetch('/api/ares/command', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'save-note', agentId, key: noteKey.trim(), note: noteText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNoteError(data.error || data.reason || 'The note did not save.');
      } else {
        setNoteKey('');
        setNoteText('');
        if (onRefresh) await onRefresh({ silent: true });
      }
    } catch {
      setNoteError('The note did not save. Try again.');
    } finally {
      setNoteBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-5 backdrop-blur-md">
      <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-400">Command space</h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-300">
        Direct the agents. Give one a job and it runs it — or tells you exactly what it needs to do it.
        No approval step, no refusal: done or needs, never a silent stall.
        The force is twenty-one billion five hundred million standing — ten billion under the four commanders, ten billion under the Orchestrator, and two hundred fifty million under each of the six other specialists — and more if the task requires it.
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
              {kind === 'honeypot-capture' && (
                <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
                  Honeypot — capture any bot that engages. Add target hosts in Inputs to travel to them as ordinary traffic (e.g. {`"targets": ["example.com"]`}).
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

          <MemoryNotes notes={memoryNotes} />

          <div className="mt-4 flex flex-col gap-3">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Save a memory note</p>
            <div>
              <label htmlFor="command-note-key" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Key</label>
              <input
                id="command-note-key"
                type="text"
                value={noteKey}
                onChange={(e) => setNoteKey(e.target.value)}
                placeholder="e.g. apple-count"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base text-zinc-100"
              />
            </div>
            <div>
              <label htmlFor="command-note-text" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Note</label>
              <textarea
                id="command-note-text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                spellCheck={false}
                placeholder="What should the agents remember?"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-100"
              />
            </div>
            {noteError && <p className="text-sm text-red-400">{noteError}</p>}
            <div className="flex justify-end">
              <OrbAction label="Save note" size={56} onClick={saveNote} busy={noteBusy} disabled={!provisioned} />
            </div>
            {!provisioned && (
              <p className="text-right text-[11px] text-zinc-500">Notes save once the command table is live.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
