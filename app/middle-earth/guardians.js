// MIDDLE-EARTH — THE TEN GUARDIANS OF MORDOR.
//
// Merlin, Nov 27: ten dragons guard Mordor; kill all ten, enter
// through the volcano tip. These are NOT the roaming dragons
// (dragons.js: the Dragon of the Wastes and the Fell Beast, which
// respawn after 40 s and wander). The guardians are fixed: one
// each, named, ringed around Mount Doom, and they do NOT respawn
// — a guardian slain stays slain, and the kill persists in the
// campaign record (campaign.js, localStorage — no new SQL).
//
// The Fell Beast does NOT count toward the ten (provisional —
// Merlin's call). The roaming Dragon of the Wastes does not
// either: only the ten named here open the volcano door.
//
// GUARDIAN STATS (provisional — balance is Merlin's call):
//   dragon-kind guardians: 500 HP (the roaming dragon is 400)
//   fell-beast-kind guardians: 400 HP (the roaming fell beast is 300)
// Attack shape, breath, loot, and the shared-agent brain are the
// roaming dragons' — guardians.js owns only the defs, the
// persistence helpers, and the gate count. The zone (zone.js)
// runs them through createDragon with a stats override.

export const GUARDIAN_COUNT = 10;

export const GUARDIAN_STATS = {
  dragon: { hp: 500 },
  'fell-beast': { hp: 400 },
};

/* Mount Doom's landmark, from data.js — the guardians ring
 * the mountain itself. (data.js:446: { type: 'mount-doom',
 * x: 200, z: 140 }.) */
const MOUNT_DOOM = { x: 200, z: 140 };

/* Ten names, ten posts: six dragon-kind, four fell-beast-kind,
 * ringed at 55–85 m around the mountain so the approach is a
 * hunt in every direction. Angles are spread so no two posts
 * share a line from the summit. */
export const GUARDIAN_DEFS = [
  { id: 'guardian-ashmaw', name: 'Ashmaw', kind: 'dragon', angleDeg: 0, radius: 72 },
  { id: 'guardian-cindervane', name: 'Cindervane', kind: 'dragon', angleDeg: 38, radius: 84 },
  { id: 'guardian-emberjaw', name: 'Emberjaw', kind: 'dragon', angleDeg: 76, radius: 60 },
  { id: 'guardian-sootwing', name: 'Sootwing', kind: 'fell-beast', angleDeg: 112, radius: 78 },
  { id: 'guardian-magmire', name: 'Magmire', kind: 'dragon', angleDeg: 148, radius: 66 },
  { id: 'guardian-duskscale', name: 'Duskscale', kind: 'fell-beast', angleDeg: 185, radius: 82 },
  { id: 'guardian-obsidian', name: 'Obsidian', kind: 'dragon', angleDeg: 222, radius: 58 },
  { id: 'guardian-smokefang', name: 'Smokefang', kind: 'fell-beast', angleDeg: 258, radius: 74 },
  { id: 'guardian-pyrelord', name: 'Pyrelord', kind: 'dragon', angleDeg: 295, radius: 85 },
  { id: 'guardian-ashen', name: 'Ashen', kind: 'fell-beast', angleDeg: 331, radius: 64 },
].map((d) => {
  const a = (d.angleDeg * Math.PI) / 180;
  return {
    ...d,
    x: MOUNT_DOOM.x + Math.cos(a) * d.radius,
    z: MOUNT_DOOM.z + Math.sin(a) * d.radius,
    hp: GUARDIAN_STATS[d.kind].hp,
  };
});

export const GUARDIAN_IDS = GUARDIAN_DEFS.map((d) => d.id);

/** The guardian def for an id, or null. */
export function guardianDef(id) {
  return GUARDIAN_DEFS.find((d) => d.id === id) || null;
}

/** The guardian def for a dragon record's guardianId, or null. */
export function guardianOfDragon(dragon) {
  const gid = dragon && dragon.guardianId;
  return (gid && guardianDef(gid)) || null;
}

/** Whether a guardian id's kill is recorded in a campaign record. */
export function guardianKilled(campaign, guardianId) {
  return !!(campaign && campaign.guardians && campaign.guardians[guardianId]);
}

/**
 * THE TEN KILL TASKS (Merlin, Nov 28 ~16:42: "Each one should
 * have its own kill task involved"): one task per guardian, named
 * after that dragon, tracked separately, done when that dragon
 * dies. No rewards — the task is the kill. The 10/10 volcano-door
 * gate still requires all ten tasks done.
 */
export function guardianTasks(campaign) {
  return GUARDIAN_DEFS.map((d) => ({
    id: d.id,
    name: d.name,
    title: `Slay ${d.name}`,
    done: guardianKilled(campaign, d.id),
  }));
}

/** How many of the ten are dead in a campaign record. */
export function guardianKillCount(campaign) {
  if (!campaign || !campaign.guardians) return 0;
  return GUARDIAN_IDS.filter((id) => campaign.guardians[id]).length;
}

/** The volcano door opens only when all ten are persistently dead. */
export function guardiansAllDead(campaign) {
  return guardianKillCount(campaign) >= GUARDIAN_COUNT;
}

/** A fresh guardians map: every guardian alive. */
export function createGuardianState() {
  return {};
}

/** Sanitise a stored guardians blob: only known ids, only true. */
export function sanitizeGuardianState(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const id of GUARDIAN_IDS) if (raw[id]) out[id] = true;
  return out;
}

/** Record a guardian kill. Returns a NEW guardians map. */
export function recordGuardianKillState(state, guardianId) {
  const base = sanitizeGuardianState(state);
  if (!guardianDef(guardianId)) return base;
  return { ...base, [guardianId]: true };
}
