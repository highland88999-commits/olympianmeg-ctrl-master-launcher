// app/order-67/webrtc.js — thin RTCPeerConnection wrapper for Order 67.
// Non-trickle ICE: we wait for gathering to complete, then ship the whole
// SDP through the OASIS room row. Slower to connect by a second or two,
// but the signaling stays race-free on a 2s poll loop.

import { ICE_SERVERS } from '@/lib/order-67';

export function createPeerConnection(onRemoteStream) {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  pc.ontrack = (event) => {
    const stream = event.streams && event.streams[0];
    if (stream && onRemoteStream) onRemoteStream(stream);
  };
  return pc;
}

export function waitForIceGatheringComplete(pc, timeoutMs = 9000) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', onChange);
      resolve();
    };
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

/** Host side: create the offer (local description has full candidates). */
export async function makeOffer(pc) {
  const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
  await pc.setLocalDescription(offer);
  await waitForIceGatheringComplete(pc);
  return pc.localDescription ? pc.localDescription.sdp : null;
}

/** Guest side: accept the offer, produce the answer. */
export async function makeAnswer(pc, offerSdp) {
  if (!offerSdp) throw new Error('No offer to answer yet.');
  if (pc.signalingState && pc.signalingState !== 'stable') {
    throw new Error('This channel is already answering — hang up and try again.');
  }
  await pc.setRemoteDescription({ type: 'offer', sdp: offerSdp });
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await waitForIceGatheringComplete(pc);
  return pc.localDescription ? pc.localDescription.sdp : null;
}

/** Host side: accept the guest's answer. */
export async function acceptAnswer(pc, answerSdp) {
  if (!answerSdp) throw new Error('No answer arrived yet.');
  // Only a host waiting on its offer can accept an answer; anything else
  // is a stale/duplicate signal and must not corrupt the connection.
  if (pc.signalingState && pc.signalingState !== 'have-local-offer') {
    throw new Error('That answer arrived out of turn — hang up and try again.');
  }
  await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
}

/**
 * Watch the peer connection's link state and report honest transitions.
 * RTCPeerConnection only fires `ontrack` on success — without this, a dead
 * link (strict NAT, no TURN) leaves the UI stuck on "Connecting…" forever.
 *
 * - 'failed' -> onFailed() immediately (the link cannot recover on its own).
 * - 'disconnected' -> onDisconnected() after LINK_DISCONNECT_GRACE_MS
 *   without recovery (covers flaky cellular handoffs).
 * - 'connected' -> onConnected() (clears any pending disconnect timer).
 * Returns an unmonitor() that detaches the listener and clears timers.
 */
export const LINK_DISCONNECT_GRACE_MS = 12000;

export function monitorPeerConnection(pc, hooks = {}) {
  const { onFailed, onDisconnected, onConnected } = hooks;
  if (!pc || typeof pc.addEventListener !== 'function') return () => {};
  let graceTimer = null;
  const clearGrace = () => {
    if (graceTimer !== null) {
      clearTimeout(graceTimer);
      graceTimer = null;
    }
  };
  const onChange = () => {
    const state = pc.connectionState;
    if (state === 'failed') {
      clearGrace();
      if (onFailed) onFailed();
    } else if (state === 'disconnected') {
      clearGrace();
      graceTimer = setTimeout(() => {
        graceTimer = null;
        if (pc.connectionState === 'disconnected' && onDisconnected) onDisconnected();
      }, LINK_DISCONNECT_GRACE_MS);
    } else if (state === 'connected') {
      clearGrace();
      if (onConnected) onConnected();
    } else if (state !== 'disconnected') {
      // 'new' | 'connecting' | 'closed' — nothing to report; drop stale timers
      clearGrace();
    }
  };
  pc.addEventListener('connectionstatechange', onChange);
  // report the current state in case we attached after it already changed
  try {
    onChange();
  } catch {
    /* a throwing hook must not break the monitor */
  }
  return () => {
    clearGrace();
    try {
      pc.removeEventListener('connectionstatechange', onChange);
    } catch {
      /* already gone */
    }
  };
}

export function closePeerConnection(pc) {
  try {
    if (pc) pc.close();
  } catch {
    /* already closed */
  }
}

export function stopStream(stream) {
  try {
    if (stream) stream.getTracks().forEach((t) => t.stop());
  } catch {
    /* already stopped */
  }
}
