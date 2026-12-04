// Transylvania travel — where "Bring sacs to Dracula" takes the player.
// The Count's seat is Castle Transylvania at the South Pole, parcel
// E2-2476 (Free Commons forever). The travel target is the court's
// greeting spot: 31 m from the castle centre toward the heart of the
// world, on the castle's flat terrace, facing the castle door.
// Pure module — no DOM, no React — so the target math is unit-testable.
import { draculaCourt } from './world.js';
import { CASTLE_PARCEL_ID, CASTLE_PARCEL_INDEX } from './parcels.js';

export { CASTLE_PARCEL_ID, CASTLE_PARCEL_INDEX };

/** True when a parcel id is the castle's plot. (The parcels module's
 *  isCastleParcel takes a parcel object; this one takes an id.) */
export function isCastleParcel(parcelId) {
  return parcelId === CASTLE_PARCEL_ID;
}

/** Where a "Bring sacs to Dracula" tap should land the walker. */
export function transylvaniaTravelTarget() {
  const court = draculaCourt();
  return {
    // parcel the world should report once the walker arrives
    parcelId: CASTLE_PARCEL_ID,
    parcelIndex: CASTLE_PARCEL_INDEX,
    // doorstep: the court's greeting spot, on the flat terrace
    x: court.spot.x,
    z: court.spot.z,
    // yaw that faces the castle from the doorstep
    yaw: court.facing,
  };
}
