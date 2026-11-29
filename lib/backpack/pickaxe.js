/* THE PICKAXE (Merlin, Nov 28) — the reward for building your
 * first mine in Mars 2 build mode (any of the four areas; the
 * first mine in each area is free). Existing miners are granted
 * it retroactively on Mars 2 entry. It persists as a backpack
 * tool item (kind 'tool') — the pack's own persistence carries it
 * across reloads and across realms, to Moria, where five Dwarven
 * ring chests hide behind walls only a pickaxe can open.
 *
 * THE GUIDANCE (Merlin, Nov 28 ~16:55): when a user earns it, the
 * game instructs them where to take it — and the instruction
 * stays with them. Three carriers, one wording:
 *   1. the grant message, shown at the moment of the grant;
 *   2. the pickaxe's backpack description (visible when the row
 *      is selected in the pack);
 *   3. a task entry ("Take the pickaxe to Moria") that stays
 *      visible until the player mines their first Moria wall.
 * All three name the real entrance: the West-gate of Moria — the
 * stone door in the valley east of Rivendell (the moria-door
 * landmark at (220, 40) in the Rivendell pod).
 *
 * No quest, no drop, no shop price is invented here — the earning
 * rule is Merlin's: first mine built. The grant hook is
 * grantPickaxe (pure); the Mars 2 page calls it when a mine is
 * built and on entry for existing miners. */

import { addToolItem, countItem } from './backpack.js';

export const PICKAXE_ID = 'pickaxe';
export const PICKAXE_NAME = 'Pickaxe';

/** The real entrance, named in every carrier of the guidance. */
export const MORIA_ENTRANCE_TEXT = 'the West-gate of Moria — the stone door in the valley east of Rivendell';

/** The instruction, carried by the description and the task. */
export const PICKAXE_DESCRIPTION = 'Take it to Moria — five Dwarven ring chests hide behind walls only this can open. Enter through the West-gate of Moria, the stone door in the valley east of Rivendell.';

/** The message shown at the moment of the grant. */
export const PICKAXE_GRANT_MESSAGE = '⛏️ Pickaxe earned — your first mine is built! Take it to Moria: five Dwarven ring chests hide behind walls only a pickaxe can open. Enter through the West-gate of Moria, the stone door in the valley east of Rivendell.';

/** The task entry, in the guardian-kill-task pattern: one line,
 *  visible until the player mines their first Moria wall. */
export const PICKAXE_TASK_TITLE = 'Take the pickaxe to Moria';

/** The backpack item input for the pickaxe. */
export function pickaxeItemInput() {
  return {
    id: PICKAXE_ID,
    kind: 'tool',
    name: PICKAXE_NAME,
    qty: 1,
    meta: { source: 'mars-2-first-mine', description: PICKAXE_DESCRIPTION },
  };
}

/** Whether a backpack record already holds the pickaxe. */
export function hasPickaxe(record) {
  return countItem(record, PICKAXE_ID) > 0;
}

/**
 * Grant the pickaxe into a backpack record. Pure: record in, new
 * record out. Idempotent — a pack that already holds one is
 * returned unchanged, so the live grant and the retroactive grant
 * can both run without ever duplicating it.
 * Returns { record, granted }.
 */
export function grantPickaxe(record) {
  if (hasPickaxe(record)) return { record, granted: false };
  return { record: addToolItem(record, pickaxeItemInput()), granted: true };
}

/**
 * The pickaxe task for the task list: visible once the user holds
 * the pickaxe, done (and gone) once they have mined their first
 * Moria wall. minedWalls is the campaign's moriaWalls map
 * ({ [wallId]: { strikes, needed } }) — a wall counts as mined
 * when strikes >= needed. Returns null when there is no task to
 * show (no pickaxe yet, or the first wall is already mined).
 */
export function pickaxeTask(record, moriaWalls) {
  if (!hasPickaxe(record)) return null;
  const walls = moriaWalls && typeof moriaWalls === 'object' ? moriaWalls : {};
  const mined = Object.values(walls).some((w) => w && typeof w.strikes === 'number' && typeof w.needed === 'number' && w.strikes >= w.needed);
  if (mined) return null;
  return { id: 'pickaxe-to-moria', title: PICKAXE_TASK_TITLE, done: false };
}
