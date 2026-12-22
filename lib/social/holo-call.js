// lib/social/holo-call.js — holo calls law (Merlin Dec 21 2026):
// a Holo tab inside the Messages function; while a call is live a
// mini hologram of the person you are talking to floats upper-right,
// under the stats, left of the backpack — their face the same size
// as an orb button, inside an orb. Voice controls ride with it:
// mic, speaker, and the Bluetooth device when one is connected.
// Signaling reuses the Phone Home mesh table (sgc_messages) with its
// own message types, so a holo call never collides with a Phone
// Home audio/video call. Real-number calling stays Twilio/Phone
// Home — holo is peer-to-peer Olympus-to-Olympus, honest label.
import { HUD_EDGE, HUD_ORB, HUD_COLUMN_TOP, HUD_STATS } from '../world/hud-layout.js';

export const HOLO_TYPES = Object.freeze({
  offer: 'holo_offer',
  answer: 'holo_answer',
  candidate: 'holo_candidate',
  hangup: 'holo_hangup',
});

// Mini hologram orb: orb-button size, top row of the right side but
// one column LEFT of the backpack, under the top-centre stats block.
export const HOLO_ORB = Object.freeze({
  right: HUD_EDGE + HUD_ORB + 12,
  top: HUD_COLUMN_TOP,
  size: HUD_ORB,
});
// Voice controls stack under the hologram orb (mic/speaker/end, or
// accept/decline while ringing) — 40px orbs, clear of PACK/JUMP.
export const HOLO_CONTROLS = Object.freeze({ size: 40, gap: 8, top: HUD_COLUMN_TOP + HUD_ORB + 10 });

export function holoRects(w, h) {
  const orb = { x: w - HOLO_ORB.right - HOLO_ORB.size, y: HOLO_ORB.top, w: HOLO_ORB.size, h: HOLO_ORB.size };
  const controls = [0, 1, 2].map((i) => ({
    x: orb.x + (HOLO_ORB.size - HOLO_CONTROLS.size) / 2,
    y: HOLO_CONTROLS.top + i * (HOLO_CONTROLS.size + HOLO_CONTROLS.gap),
    w: HOLO_CONTROLS.size, h: HOLO_CONTROLS.size,
  }));
  return {
    orb, controls,
    stats: { x: (w - HUD_STATS.width) / 2, y: HUD_STATS.top, w: HUD_STATS.width, h: HUD_STATS.height },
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
