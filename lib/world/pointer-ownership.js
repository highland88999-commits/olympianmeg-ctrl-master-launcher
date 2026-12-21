// lib/world/pointer-ownership.js — multitouch pointer ownership
// (Merlin Dec 20 2026 night): "Multitouch: clicking other
// buttons while holding joystick possible all orbs, pointer
// ownership no joystick cancel" + "Camera swipe-look multitouch
// while joystick/buttons held."
//
// THE LAW: every control owns exactly the pointer that pressed
// it, by pointerId. A second (third, fourth) finger is a full
// citizen: it can tap orbs, hold FIRE, swipe-look the camera —
// while the joystick finger never lets go. Nothing cancels
// another control's pointer; cancel/lost-capture only ever
// releases the OWNING pointer. isPrimary is never a gate: the
// non-primary finger is the whole point.
//
// Pure state machine; DOM components wire their handlers to it.

export function createPointerOwner() {
  let ownerId = null;
  return {
    /** Claim if free. Returns true when this pointer now owns. */
    claim(pointerId) {
      if (ownerId !== null && ownerId !== pointerId) return false;
      ownerId = pointerId;
      return true;
    },
    owns(pointerId) { return ownerId !== null && ownerId === pointerId; },
    get owner() { return ownerId; },
    get busy() { return ownerId !== null; },
    /** Release only if this pointer is the owner. */
    release(pointerId) {
      if (ownerId === pointerId) { ownerId = null; return true; }
      return false;
    },
    reset() { ownerId = null; },
  };
}

/**
 * A set of independent owners keyed by control id — joystick,
 * look, fire, each orb — so any combination can be held at
 * once, each by its own finger, none cancelling another.
 */
export function createPointerOwnership() {
  const owners = new Map();
  return {
    claim(controlId, pointerId) {
      const cur = owners.get(controlId);
      if (cur != null && cur !== pointerId) return false;
      owners.set(controlId, pointerId);
      return true;
    },
    owns(controlId, pointerId) { return owners.get(controlId) === pointerId; },
    ownerOf(controlId) { return owners.has(controlId) ? owners.get(controlId) : null; },
    release(controlId, pointerId) {
      if (owners.get(controlId) === pointerId) { owners.delete(controlId); return true; }
      return false;
    },
    /** Which control (if any) this pointer owns. */
    controlFor(pointerId) {
      for (const [id, pid] of owners) if (pid === pointerId) return id;
      return null;
    },
    activeCount() { return owners.size; },
  };
}
