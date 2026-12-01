// ARES command space — Dynamic Tool Registry (ROUND 5).
//
// Every tool listed here is one the code can actually call. A tool is
// listed only when a real function runs it; anything the server cannot
// do is NOT listed — there is no entry for running code, driving a
// browser, or sending a message, because no code runs those. `run`
// names the exported function that runs the tool: executeTask /
// executeSpecialistTask / executeGeneralTask in lib/ares/command.js,
// saveMemoryNote / recallMemoryNotes in lib/ares/memory.js.
//
// `agent` is the owning agent, or null for a shared tool every agent
// may use (status reads, the server-side counts, the memory store).
// The router discovers tools at runtime through discoverTools(agentId);
// GET /api/ares/command answers the whole registry so the panel and
// any caller can see what is really available.
//
// There is deliberately NO Guardrail/Policy tool. Merlin's order
// (Nov 30, 2026): all seven agent types MINUS guardrail.

export const TOOL_REGISTRY = Object.freeze([
  Object.freeze({ id: 'score-visitor', agent: 'sentinel', label: 'Score a visitor', description: 'Score one request fingerprint the way Sentinel scores live traffic.', run: 'executeTask' }),
  Object.freeze({ id: 'assess-rate', agent: 'phalanx', label: 'Assess a request rate', description: 'Judge whether a request rate is flooding, from window counters.', run: 'executeTask' }),
  Object.freeze({ id: 'assess-history', agent: 'dreadnought', label: 'Assess an enforcement history', description: 'Judge a repeat offender from their strike record.', run: 'executeTask' }),
  Object.freeze({ id: 'fuse-readings', agent: 'hub', label: 'Fuse agent readings', description: 'Fuse Sentinel, Phalanx and Dreadnought readings into one threat reading.', run: 'executeTask' }),
  Object.freeze({ id: 'route-command', agent: 'orchestrator', label: 'Route a command', description: 'Read a command, decide whether it is a simple lookup or a multi-step workflow, and say which agent runs it.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'plan-goal', agent: 'planner', label: 'Plan a goal', description: 'Break a vague goal into a plan of concrete steps, in order and side by side; re-plan when a step fails.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'find-count', agent: 'research', label: 'Find and count', description: 'Find and count pictures of a thing in the public image indexes that answer, with sources.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'write-script', agent: 'coder', label: 'Write a script', description: 'Write the script for a job and hand it over as a draft. It never runs code — there is no sandbox.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'draft-message', agent: 'communicator', label: 'Draft a message', description: 'Draft a message or email from a direction. Drafts only — nothing is ever sent from here.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'format-deliverable', agent: 'communicator', label: 'Format a deliverable', description: 'Turn finished text into a plain, listed, or summarised deliverable.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'verify-output', agent: 'critic', label: 'Verify an output', description: 'Check a finished answer against the original ask and the sources, and say pass or fail with the evidence.', run: 'executeSpecialistTask' }),
  Object.freeze({ id: 'save-note', agent: null, label: 'Save a memory note', description: 'Keep a long-term note under a key, in the command table.', run: 'saveMemoryNote' }),
  Object.freeze({ id: 'recall-notes', agent: null, label: 'Recall memory notes', description: 'Read back the long-term notes that match a key or a word.', run: 'recallMemoryNotes' }),
  Object.freeze({ id: 'count-tasks', agent: null, label: 'Count the tasks', description: 'A live count of the command table.', run: 'executeGeneralTask' }),
  Object.freeze({ id: 'fleet-status', agent: null, label: 'Report the fleet', description: 'The standing force, what is sent, and what is free.', run: 'executeGeneralTask' }),
  Object.freeze({ id: 'status', agent: null, label: 'Report status', description: 'Every agent answers a status read.', run: 'executeTask' }),
]);

export function listTools() {
  return [...TOOL_REGISTRY];
}

// The tools one agent may use: its own, plus the shared ones (agent
// null) every agent may use. An unknown agent gets the shared tools
// only — never another agent's.
export function discoverTools(agentId) {
  return TOOL_REGISTRY.filter((t) => t.agent === null || t.agent === agentId);
}

export function getTool(id) {
  return TOOL_REGISTRY.find((t) => t.id === id) || null;
}
