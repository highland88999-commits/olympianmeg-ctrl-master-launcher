// lib/social/holo-call.js — holo calls law (Merlin Dec 21 2026):
// a Holo tab inside the Messages function; while a call is live a
// mini hologram of the person you are talking to floats in the
// LEFT column below the character orb, above NEXUS (Merlin's red
// circle, Dec 21 evening) — their face the same size as an orb
// button, inside an orb, aligned with the column. Voice controls
// ride beside it:
// mic, speaker, and the Bluetooth device when one is connected.
// Signaling reuses the Phone Home mesh table (sgc_messages) with its
// own message types, so a holo call never collides with a Phone
// Home audio/video call. Real-number calling stays Twilio/Phone
// Home — holo is peer-to-peer Olympus-to-Olympus, honest label.
import { HUD_EDGE, HUD_ORB, HUD_PITCH, HUD_COLUMN_TOP, HUD_STATS, HUD_LEFT } from '../world/hud-layout.js';

export const HOLO_TYPES = Object.freeze({
  offer: 'holo_offer',
  answer: 'holo_answer',
  candidate: 'holo_candidate',
  hangup: 'holo_hangup',
});

// Mini hologram orb: orb-button size, next slot down the left
// column under CHARACTER (MESSAGE/DIRECTORY/CHARACTER/HOLO, evenly
// spaced), above NEXUS — Merlin's red circle.
export const HOLO_ORB = Object.freeze({
  left: HUD_EDGE,
  top: HUD_COLUMN_TOP + 3 * HUD_PITCH,
  size: HUD_ORB,
});
// Voice controls in a row beside the hologram orb (mic/speaker/end,
// or accept/decline while ringing) — 40px orbs, clear of the left
// column, NEXUS and the joystick at phone sizes.
export const HOLO_CONTROLS = Object.freeze({ size: 40, gap: 8, left: HUD_EDGE + HUD_ORB + 10 });

export function holoRects(w, h) {
  const orb = { x: HOLO_ORB.left, y: HOLO_ORB.top, w: HOLO_ORB.size, h: HOLO_ORB.size };
  const controls = [0, 1, 2].map((i) => ({
    x: HOLO_CONTROLS.left + i * (HOLO_CONTROLS.size + HOLO_CONTROLS.gap),
    y: orb.y + (HOLO_ORB.size - HOLO_CONTROLS.size) / 2,
    w: HOLO_CONTROLS.size, h: HOLO_CONTROLS.size,
  }));
  return {
    orb, controls,
    stats: { x: (w - HUD_STATS.width) / 2, y: HUD_STATS.top, w: HUD_STATS.width, h: HUD_STATS.height },
    message: { x: HUD_LEFT.message.left, y: HUD_LEFT.message.top, w: HUD_ORB, h: HUD_ORB },
    directory: { x: HUD_LEFT.directory.left, y: HUD_LEFT.directory.top, w: HUD_ORB, h: HUD_ORB },
    character: { x: HUD_LEFT.character.left, y: HUD_LEFT.character.top, w: HUD_ORB, h: HUD_ORB },
    nexus: { x: HUD_LEFT.nexus.left, y: h - HUD_LEFT.nexus.bottom - HUD_ORB, w: HUD_ORB, h: HUD_ORB },
    joystick: { x: 14, y: h - 14 - 124, w: 124, h: 124 },
    pack: { x: w - HUD_EDGE - HUD_ORB, y: HUD_COLUMN_TOP, w: HUD_ORB, h: HUD_ORB },
    jump: { x: w - HUD_EDGE - HUD_ORB, y: HUD_COLUMN_TOP + HUD_ORB + 12, w: HUD_ORB, h: HUD_ORB },
    fullscreen: { x: w - HUD_EDGE - HUD_ORB, y: 14, w: HUD_ORB, h: HUD_ORB },
  };
}

// Call state machine: idle -> calling -> active; idle -> incoming
// -> active; any -> idle on hangup/decline/failure. Nothing auto-
// answers: incoming waits for the user's tap (camera/mic consent).
export const HOLO_STATES = ['idle', 'calling', 'incoming', 'active'];
export function holoReducer(state, action) {
  switch (action?.type) {
    case 'call': return state === 'idle' ? 'calling' : state;
    case 'incoming': return state === 'idle' ? 'incoming' : state;
    case 'accept': return state === 'incoming' ? 'active' : state;
    case 'connected': return state === 'calling' ? 'active' : state;
    case 'end': return 'idle';
    default: return state;
  }
}

const BLUETOOTH_RE = /bluetooth|airpods|buds|headset|headphones|earbuds/i;
export function isBluetoothDevice(device) {
  return !!device && BLUETOOTH_RE.test(String(device.label || ''));
}
/** The connected Bluetooth output, if the browser can see one. */
export function bluetoothOutput(devices) {
  return (devices || []).find((d) => d.kind === 'audiooutput' && isBluetoothDevice(d)) || null;
}
export function outputDevices(devices) {
  return (devices || []).filter((d) => d.kind === 'audiooutput');
}
/** Honest routing note: setSinkId is Chromium-only today; iOS
 *  Safari routes to Bluetooth/speaker itself and will not let a
 *  page pick — say so instead of faking a switch. */
export function canRouteOutput(el) {
  return !!el && typeof el.setSinkId === 'function';
}
export function outputStatus({ devices, sinkId, routable }) {
  const bt = bluetoothOutput(devices);
  if (bt && sinkId && sinkId === bt.deviceId) return { kind: 'bluetooth', label: bt.label || 'Bluetooth' };
  if (bt && !routable) return { kind: 'bluetooth', label: `${bt.label || 'Bluetooth'} (phone routes it)` };
  if (sinkId) {
    const d = outputDevices(devices).find((x) => x.deviceId === sinkId);
    if (d) return { kind: isBluetoothDevice(d) ? 'bluetooth' : 'speaker', label: d.label || 'Speaker' };
  }
  return { kind: 'speaker', label: bt ? 'Speaker' : 'Speaker' };
}
