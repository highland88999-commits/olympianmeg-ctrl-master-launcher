// lib/world/joystick-lock.js — joystick ownership law (Merlin Dec 29:
// "notice how the joystick locks like that? That bug persists across
// realms"). One shared stick (WalkJoystick, via ControlsCore) serves
// every realm, so the lock lived everywhere.
//
// Root cause class: the stick trusted element-level pointerup with
// setPointerCapture. When capture fails or is lost without an up
// (iOS/in-app webview quirks, finger sliding off, system gesture),
// activeRef stayed latched: knob stuck at the edge, last direction
// kept driving, and every NEW finger was refused because its
// pointerId differed from the dead owner — locked until remount.
//
// Law: ownership is a pure state machine. Release happens on ANY of
// up / cancel / lost-capture / window up-or-cancel / blur /
// visibility-hidden / pagehide / unmount. A stale owner (no event
// for STALE_MS) can be reclaimed by a fresh finger landing on the
// stick, so a lost release can never lock it forever. A live owner
// is never stolen (multitouch: orbs/look keep their own fingers).

export const JOYSTICK_STALE_MS = 1500; // derived, Merlin to ratify

export function createJoystickLock(staleMs = JOYSTICK_STALE_MS) {
  let owner = null; // { id, lastAt }
  return {
    activeId: () => (owner ? owner.id : null),
    // Fresh finger on the stick. Claims when free, when it IS the
    // owner re-pressing, or when the owner is stale (lost release).
    claim(id, now = Date.now()) {
      if (owner && owner.id !== id && now - owner.lastAt < staleMs) return false;
      owner = { id, lastAt: now };
      return true;
    },
    move(id, now = Date.now()) {
      if (!owner || owner.id !== id) return false;
      owner.lastAt = now;
      return true;
    },
    // Any release signal for the owner frees the stick. Returns true
    // when this call actually freed it (caller centres knob + move).
    release(id) {
      if (!owner || owner.id !== id) return false;
      owner = null;
      return true;
    },
    // Blur / hidden / pagehide / unmount: no id to match, always free.
    forceReset() {
      const was = owner !== null;
      owner = null;
      return was;
    },
  };
}
