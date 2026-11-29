/* THE RING CHESTS — one table for all nineteen (Merlin, Nov 28
 * ~16:40: each ring goes in its own place in its own chest — one
 * ring per chest, one chest per place, never shared).
 *
 * 12 outdoor (Merlin, Nov 28 ~16:44: the approved placements go
 * ahead now) + 5 Moria (imported from moria.js, single source of
 * truth — they sit in alcoves behind mineable walls) + 2 legacy
 * (the Gondor ring's chamber and the One Ring's lava cave).
 *
 * COORDS: as ordered in the placements proposal, except where the
 * ordered spot sits INSIDE the landmark's own solid collider and
 * the chest prompt (3.5 m) could never fire — those spots are
 * offset to the landmark's foot, as the proposal's own words
 * ("beside the door", "at the foot", "in the court") describe:
 *  Dawnlight (150,90) -> (155,93): inside the watch-rock r4.7
 *  Mending (-20,-70) -> (-20,-61): inside the pavilion GLB r6.5,
 *    offset north toward the terrace steps
 *  Forgefire (170,112) -> (174,112): inside the forge r2.6
 *  Stoneheart (30,-60) -> (35,-60): inside the dwarf-forge r3.8
 *  Command (-215,175) -> (-215,183): inside Orthanc r6.2
 *  Dread (30,-40) -> (30,-29): inside the Edoras hall r9
 *  Ambition (0,-78) -> (3,-78): inside the White Tree r1.3
 *  Wraith (-170,-140) -> (-170,-133): inside the Dark Tower r5.4
 * As ordered (clear of every collider): Foresight (40,-52),
 * Shadowstep (40,-50), Second Wind (30,-224), Tyrant (-1200,-1200,
 * the Great Hall floor).
 *
 * builtIn: 'outdoor' (built by the zone's chest loop),
 * 'moria' (built by the Moria section, behind a wall),
 * 'chamber' | 'cave' (the two legacy chests, built by the Gondor
 * and Mordor sections). wallId is set only for Moria spots: the
 * chest's prompt stays shut until that wall is mined open. */

import { MORIA_CHEST_SPOTS } from './moria.js';

export const CHEST_PLACEMENTS = [
  { ringId: 'elven-ring-1', pod: 'rivendell', x: 155, z: 93, place: 'Watch-rock, Rivendell', builtIn: 'outdoor' },
  { ringId: 'elven-ring-2', pod: 'rivendell', x: -20, z: -61, place: 'Foot of the elven-pavilion terrace steps, Rivendell', builtIn: 'outdoor' },
  { ringId: 'elven-ring-3', pod: 'rivendell', x: 40, z: -52, place: 'Elven-arch, Rivendell', builtIn: 'outdoor' },
  { ringId: 'dwarven-ring-1', pod: 'mordor', x: 174, z: 112, place: 'Volcano-forge, Mordor', builtIn: 'outdoor' },
  { ringId: 'dwarven-ring-2', pod: 'gondor', x: 35, z: -60, place: 'Dwarf-forge, Gondor', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-1', pod: 'rohan', x: -215, z: 183, place: 'Court of Orthanc, Rohan', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-2', pod: 'rohan', x: 30, z: -29, place: 'Edoras hall door, Rohan', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-3', pod: 'mirkwood', x: 40, z: -50, place: 'Spider hollow, Mirkwood', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-4', pod: 'gondor', x: 3, z: -78, place: 'White Tree court, Gondor', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-5', pod: 'gondor', x: -1200, z: -1200, place: 'Great Hall before the throne, Gondor', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-6', pod: 'mordor', x: -170, z: -133, place: 'Foot of the Dark Tower, Mordor', builtIn: 'outdoor' },
  { ringId: 'mortal-ring-7', pod: 'mordor', x: 30, z: -224, place: 'Black Gate approach, Mordor', builtIn: 'outdoor' },
  ...MORIA_CHEST_SPOTS,
  { ringId: 'gondor-ring', pod: 'gondor', x: -1100, z: -1200, place: 'Chest chamber beneath the White City, Gondor', builtIn: 'chamber' },
  { ringId: 'one-ring', pod: 'mordor', x: 1420, z: 140, place: 'Lava cave beneath Mount Doom, Mordor', builtIn: 'cave' },
];

/** The placement for one ring id, or null. */
export function chestSpotForRing(ringId) {
  return CHEST_PLACEMENTS.find((s) => s.ringId === ringId) || null;
}

/** The placements in one pod. */
export function chestSpotsForPod(podId) {
  return CHEST_PLACEMENTS.filter((s) => s.pod === podId);
}
