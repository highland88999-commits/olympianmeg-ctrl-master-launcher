// tests/holo-call.test.mjs — holographic calls, two-session headless test.
// Run: node tests/holo-call.test.mjs
//
// Two fake RTCPeerConnections exchange a real offer/answer through the
// real signaling payload logic (lib/order-67 setSignalPart/getSignalPart,
// the same full_state shape publishSignalPart writes) and the real
// webrtc.js helpers (makeOffer/makeAnswer/acceptAnswer/monitor). No
// browser, no network, no Supabase — the room row is an in-memory object
// with the same shape oasis_rooms carries.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  newSignalState, setSignalPart, getSignalPart,
  mediaErrorKind, mediaErrorMessage, isLiveCallPhase,
  CALL_STILL_CONNECTING_MS, CALL_CONNECT_TIMEOUT_MS,
  LINK_FAILURE_MESSAGE, STILL_CONNECTING_MESSAGE,
} from '../lib/order-67.js';

let passed = 0; let failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}
const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// --- fake peer connections that actually connect to each other ---
const registry = new Map();
let pcSeq = 0;
class FakePC {
  constructor() {
    this.id = `pc${++pcSeq}`;
    registry.set(this.id, this);
    this.signalingState = 'stable';
    this.connectionState = 'new';
    this.iceGatheringState = 'complete';
    this.localDescription = null;
    this.remoteDescription = null;
    this.ontrack = null;
    this.senders = [];
    this._listeners = {};
    this.closed = false;
  }
  addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
  removeEventListener(type, fn) { this._listeners[type] = (this._listeners[type] || []).filter((f) => f !== fn); }
  _fire(type) { (this._listeners[type] || []).forEach((fn) => fn()); }
  addTrack(track, stream) { this.senders.push({ track, stream }); }
  getSenders() { return this.senders; }
  async createOffer() { return { type: 'offer', sdp: `offer:${this.id}` }; }
  async createAnswer() { return { type: 'answer', sdp: `answer:${this.id}` }; }
  async setLocalDescription(desc) {
    this.localDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-local-offer' : 'stable';
    this._maybeConnect();
  }
  async setRemoteDescription(desc) {
    this.remoteDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-remote-offer' : 'stable';
    this._maybeConnect();
  }
  _peer() {
    const sdp = this.remoteDescription?.sdp || '';
    const peerId = sdp.split(':')[1];
    return peerId ? registry.get(peerId) : null;
  }
  _maybeConnect() {
    const peer = this._peer();
    if (!this.localDescription || !peer || !peer.localDescription || !peer.remoteDescription) return;
    queueMicrotask(() => {
      for (const pc of [this, peer]) {
        if (pc.closed || pc.connectionState === 'connected') continue;
        pc.connectionState = 'connected';
        pc._fire('connectionstatechange');
        const other = pc === this ? peer : this;
        const stream = { id: `stream-${other.id}`, getTracks: () => other.senders.map((s) => s.track) };
        if (pc.ontrack) pc.ontrack({ streams: [stream] });
      }
    });
  }
  close() { this.closed = true; this.connectionState = 'closed'; }
}
globalThis.RTCPeerConnection = FakePC;

// import the real webrtc.js (alias rewritten, same trick as order-67.test.js)
const libUrl = new URL('../lib/order-67.js', import.meta.url).href;
const tmpFile = join(tmpdir(), `holo-webrtc-${Date.now()}.mjs`);
writeFileSync(tmpFile, src('../app/order-67/webrtc.js').replace("from '@/lib/order-67'", `from '${libUrl}'`));
let rtc;
try { rtc = await import(tmpFile); } finally { try { unlinkSync(tmpFile); } catch { /* noop */ } }

// --- two-session call: host offers, guest answers, media lands both ways ---
{
  const room = { room_code: 'ABC234', status: 'waiting', full_state: newSignalState() };
  const publish = (part, sdp) => { room.full_state = setSignalPart(room.full_state, part, sdp); };

  let hostStream = null; let guestStream = null;
  const hostPc = rtc.createPeerConnection((s) => { hostStream = s; });
  const guestPc = rtc.createPeerConnection((s) => { guestStream = s; });
  hostPc.addTrack({ kind: 'video' }, {});
  guestPc.addTrack({ kind: 'video' }, {});

  let hostConnected = 0; let hostFailed = 0;
  rtc.monitorPeerConnection(hostPc, {
    onConnected: () => { hostConnected++; },
    onFailed: () => { hostFailed++; },
  });

  const offerSdp = await rtc.makeOffer(hostPc);
  t('host produces an offer SDP', typeof offerSdp === 'string' && offerSdp.startsWith('offer:'));
  publish('offer', offerSdp);
  t('guest reads the offer from the room state', getSignalPart(room.full_state, 'offer') === offerSdp);
  t('no answer in the room yet', getSignalPart(room.full_state, 'answer') === null);

  const answerSdp = await rtc.makeAnswer(guestPc, getSignalPart(room.full_state, 'offer'));
  t('guest produces an answer SDP', typeof answerSdp === 'string' && answerSdp.startsWith('answer:'));
  publish('answer', answerSdp);
  t('answer publish does not clobber the offer', getSignalPart(room.full_state, 'offer') === offerSdp);

  await rtc.acceptAnswer(hostPc, getSignalPart(room.full_state, 'answer'));
  await new Promise((r) => setTimeout(r, 10));
  t('both peers reach connected', hostPc.connectionState === 'connected' && guestPc.connectionState === 'connected');
  t('host receives the guest stream', !!hostStream);
  t('guest receives the host stream', !!guestStream);
  t('monitor reported connected, never failed', hostConnected >= 1 && hostFailed === 0);

  // stale/duplicate answer must be rejected, not corrupt the live call
  let rejected = false;
  try { await rtc.acceptAnswer(hostPc, answerSdp); } catch { rejected = true; }
  t('duplicate answer is rejected honestly', rejected);
  t('call survives the duplicate answer', hostPc.connectionState === 'connected');

  rtc.closePeerConnection(hostPc);
  t('close lands', hostPc.closed === true);
}

// --- failure honesty: a link that fails says so ---
{
  const pc = new FakePC();
  let failed = 0;
  const un = rtc.monitorPeerConnection(pc, { onFailed: () => { failed++; } });
  pc.connectionState = 'failed';
  pc._fire('connectionstatechange');
  t('failed link reports immediately', failed === 1);
  un();
  t('unmonitor detaches', (pc._listeners.connectionstatechange || []).length === 0);
}

// --- media error classification (permission / device / busy / unsupported) ---
t('permission denied classified', mediaErrorKind({ name: 'NotAllowedError' }) === 'permission');
t('no camera classified', mediaErrorKind({ name: 'NotFoundError' }) === 'no-device');
t('overconstrained classified as no-device', mediaErrorKind({ name: 'OverconstrainedError' }) === 'no-device');
t('camera busy classified', mediaErrorKind({ name: 'NotReadableError' }) === 'busy');
t('no mediaDevices classified unsupported', mediaErrorKind(null, false) === 'unsupported');
t('every kind has plain-words copy',
  ['permission', 'no-device', 'busy', 'unsupported', 'unknown'].every((k) => mediaErrorMessage(k).length > 20));
t('watchdog warns before it gives up', CALL_STILL_CONNECTING_MS < CALL_CONNECT_TIMEOUT_MS);
t('failure copy names the strict-network cause', /strict network/.test(LINK_FAILURE_MESSAGE));
t('still-connecting copy is honest', /Still connecting/.test(STILL_CONNECTING_MESSAGE));
t('live phases known', isLiveCallPhase('in-call') && isLiveCallPhase('hosting') && !isLiveCallPhase('idle'));

// --- source wiring: the page actually uses the health machinery ---
const page = src('../app/order-67/page.jsx');
t('page wires monitorPeerConnection (host+guest)', page.includes('watchLinkHealth(pc, (msg) => hangUp(msg))'));
t('page arms the watchdog after handshake', (page.match(/armLinkWatchdog\(pc\)/g) || []).length >= 2);
t('hangup clears link health', page.includes('clearLinkHealth();'));
t('self-view always mounted, centered, clears cluster',
  (page.match(/ref={localVideoRef}/g) || []).length === 1
  && page.includes('always mounted') && page.includes('left-1/2')
  && page.includes('translateX(-50%)') && page.includes('12.5rem'));
t('controls are circle orbs with press-glow', page.includes('function Orb(') && page.includes('rounded-full') && page.includes('active:shadow'));
t('camera flip uses replaceTrack, keeps old stream on failure',
  page.includes('replaceTrack') && page.includes('Could not switch camera'));
t('share uses native sheet, AbortError silent, olympusverse link',
  page.includes('navigator.share') && page.includes("e.name === 'AbortError'")
  && page.includes('https://olympusverse.com/order-67?code='));
t('deep link prefills + honest sign-in copy', page.includes("q.get('code')") && page.includes('sign in, then tap JOIN'));
t('compact header + realm drawer mid-call', page.includes('isCompactPhase(phase)') && page.includes('renderRealmChips') && page.includes('{!compact && ('));
t('no alert/confirm pop-ups', !page.includes('alert(') && !page.includes('confirm('));

const sig = src('../app/order-67/signaling.js');
t('signaling verifies the signal actually landed (RLS zero-row)', sig.includes('could not be delivered'));
t('join rejects codes from other games', sig.includes('different room'));
t('host retries room-code collisions', sig.includes('23505'));

console.log(`\nholo-call: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
