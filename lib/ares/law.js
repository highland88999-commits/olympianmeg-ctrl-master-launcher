// ARES LAW (Merlin, Dec 29, 2026): "10 Billion defensive agents and
// offensive if ever needed, it's our alternative to a firewall and is
// imperative for security of our users and their information" —
// "I'm saying if that's the law, make it so."
//
// Codified here, one place:
//   * DEFENSIVE FLOOR: 10,000,000,000 defensive agents stand under the
//     four commanders (Sentinel, Phalanx, Dreadnought, Hub) in even
//     quarters. Floor, not cap — the force scales up to a task
//     (command.js provisionFor) and never settles below the floor.
//   * STANDING TOTAL: 21,500,000,000 with the specialists
//     (Orchestrator 10B executioner pool + 6 x 250M).
//   * POSTURE: defensive by default, always. ARES is Olympus's
//     alternative to a firewall: it watches, traps, blocks, and
//     evidences to protect users and their information.
//   * OFFENSIVE: only if ever needed, and only on Merlin's explicit
//     order. The command route is owner-locked (Merlin/admin only);
//     an offensive-classified direction additionally requires the
//     explicit offensiveConfirmed flag on that order. No agent, user,
//     or automation can flip the posture on its own.
// Honest model (unchanged): countable pools, not 10B individual
// records — no per-agent rows are pretended.

export const ARES_DEFENSIVE_FLOOR = 10000000000;
export const ARES_STANDING_TOTAL = 21500000000;
export const ARES_POSTURE_DEFAULT = 'defensive';
export const ARES_OFFENSIVE_GATE = 'merlin-explicit-order-only';
export const ARES_LAW_STATEMENT =
  '10 billion defensive agents standing floor, offensive only if ever needed on Merlin\u2019s explicit order. ' +
  'ARES is Olympus\u2019s alternative to a firewall, imperative for the security of our users and their information.';

// Distribution of the defensive floor + specialist pools. Must
// reconcile exactly with command.js FLEET_ALLOCATION /
// SPECIALIST_ALLOCATION (pinned by tests/ares-law.test.mjs).
export const ARES_DISTRIBUTION = Object.freeze([
  Object.freeze({ id: 'sentinel', name: 'Sentinel', class: 'commander', agents: 2500000000 }),
  Object.freeze({ id: 'phalanx', name: 'Phalanx', class: 'commander', agents: 2500000000 }),
  Object.freeze({ id: 'dreadnought', name: 'Dreadnought', class: 'commander', agents: 2500000000 }),
  Object.freeze({ id: 'hub', name: 'Hub', class: 'commander', agents: 2500000000 }),
  Object.freeze({ id: 'orchestrator', name: 'Orchestrator', class: 'specialist', agents: 10000000000 }),
  Object.freeze({ id: 'planner', name: 'Planner', class: 'specialist', agents: 250000000 }),
  Object.freeze({ id: 'research', name: 'Research', class: 'specialist', agents: 250000000 }),
  Object.freeze({ id: 'coder', name: 'Coder', class: 'specialist', agents: 250000000 }),
  Object.freeze({ id: 'computer-use', name: 'Computer-Use', class: 'specialist', agents: 250000000 }),
  Object.freeze({ id: 'communicator', name: 'Communicator', class: 'specialist', agents: 250000000 }),
  Object.freeze({ id: 'critic', name: 'Critic', class: 'specialist', agents: 250000000 }),
]);

export function aresLawSummary() {
  const defensiveFloor = ARES_DISTRIBUTION
    .filter((a) => a.class === 'commander')
    .reduce((s, a) => s + a.agents, 0);
  const standingTotal = ARES_DISTRIBUTION.reduce((s, a) => s + a.agents, 0);
  return {
    statement: ARES_LAW_STATEMENT,
    posture: ARES_POSTURE_DEFAULT,
    offensiveGate: ARES_OFFENSIVE_GATE,
    defensiveFloor,
    standingTotal,
    floorIsFloorNotCap: true,
    distribution: ARES_DISTRIBUTION,
    reconciles: defensiveFloor === ARES_DEFENSIVE_FLOOR && standingTotal === ARES_STANDING_TOTAL,
  };
}

// Offensive classification: directions that would act against a
// foreign system rather than defend Olympus. Defensive work (watch,
// trap, block, capture on our honeypot, evidence, find/count) never
// matches. Classification only gates; it never executes anything.
const OFFENSIVE_PATTERNS = [
  /\battack\b/i, /\bretaliat\w*/i, /\bstrike back\b/i, /\bhack (in)?to\b/i,
  /\bbreach\b/i, /\bexploit\b/i, /\bddos\b/i, /\bdenial.of.service\b/i,
  /\bflood (their|the|his|her)\b/i, /\btake (down|offline)\b/i,
  /\bwipe (their|the|his|her)\b/i, /\bdelete (their|his|her)\b/i,
  /\boffensive\b/i, /\bcounterattack\b/i, /\bpenetrat\w*/i,
];

export function classifyPosture(direction) {
  const text = String(direction || '');
  return OFFENSIVE_PATTERNS.some((re) => re.test(text)) ? 'offensive' : 'defensive';
}

// The gate. Defensive: always allowed through the owner-locked route.
// Offensive: Merlin/admin only (route already enforces owner) AND the
// explicit per-order confirmation flag. Anything else is refused with
// the reason named — never silently downgraded or executed.
export function offensiveGate({ direction, isOwner, offensiveConfirmed } = {}) {
  const posture = classifyPosture(direction);
  if (posture === 'defensive') return { posture, allowed: true, reason: null };
  if (!isOwner) {
    return { posture, allowed: false, reason: 'Offensive posture is Merlin/admin only. ARES stands defensive.' };
  }
  if (offensiveConfirmed !== true) {
    return {
      posture,
      allowed: false,
      reason: 'Offensive if ever needed — this order needs Merlin\u2019s explicit offensive confirmation (offensiveConfirmed) before ARES leaves defensive posture.',
    };
  }
  return { posture, allowed: true, reason: null };
}
