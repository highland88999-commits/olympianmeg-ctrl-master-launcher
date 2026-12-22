// app/order-67/page.jsx — ORDER 67: holographic peer-to-peer calls.
// Each caller gets their own throne room; the peer materializes on the dais
// as a Palpatine-style hologram. Signaling rides the OASIS room pattern
// (6-char codes, ~2s polling); media is peer-to-peer WebRTC.
//
// Honest states, always: connecting / still connecting / failed /
// permission / no device / busy / unsupported each say what they are.
// A dead link never pulses "Connecting…" forever — monitorPeerConnection
// plus a post-handshake watchdog call it, out loud.
//
// "Summon test hologram" loops your own camera through the hologram shader
// so the effect works with no peer at all.

'use client';

import { useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/ui';
import ControlsCore from '@/components/world/ControlsCore';
import { CrownIcon, DoorIcon, PortalIcon, PhoneOffIcon, MicIcon, ArrowUpIcon } from '@/lib/hermes-icons';
import { supabase } from '@/lib/supabase';
import { createThroneRoom } from './throne-room';
import {
  hostCall,
  joinCall,
  publishSignalPart,
  readSignalPart,
  fetchRoom,
  watchCall,
  endCall,
  normalizeCode,
  isValidRoomCode,
  isMissingMigrationError,
} from './signaling';
import {
  createPeerConnection,
  makeOffer,
  makeAnswer,
  acceptAnswer,
  monitorPeerConnection,
  closePeerConnection,
  stopStream,
} from './webrtc';
import {
  BACKDROP_REALMS,
  BACKDROP_NONE,
  BACKDROP_STORAGE_KEY,
  normalizeBackdropSelection,
  backdropImageUrl,
  isCompactPhase,
  mediaErrorKind,
  mediaErrorMessage,
  CALL_STILL_CONNECTING_MS,
  CALL_CONNECT_TIMEOUT_MS,
  LINK_FAILURE_MESSAGE,
  LINK_LOST_MESSAGE,
  STILL_CONNECTING_MESSAGE,
} from '@/lib/order-67';

const CSS = `
.o67-mono { font-family: ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, monospace; }
.o67-chip-scroll { scrollbar-width: none; -ms-overflow-style: none; }
.o67-chip-scroll::-webkit-scrollbar { display: none; }
@keyframes o67-pulse-code { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
.o67-waiting { animation: o67-pulse-code 2.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .o67-waiting { animation: none; } }
`;

const REALM_LABEL = {
  ares: 'ARES', apollo: 'APOLLO', hermes: 'HERMES', hephaestus: 'HEPHAESTUS',
  athena: 'ATHENA', artemis: 'ARTEMIS', hestia: 'HESTIA', dionysus: 'DIONYSUS',
  plutus: 'PLUTUS', aphrodite: 'APHRODITE',
};

// Circle orb + label under it — the control shape under a game screen.
// Plain circle, press-glow while pressed, 44px+ target, no overlaps.
function Orb({ label, onClick, active = false, danger = false, disabled = false, big = false, children }) {
  const size = big ? 88 : 56;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={label}
      className="flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center gap-1 rounded-full px-1 transition-shadow active:shadow-[0_0_22px_rgba(70,200,255,0.95)] disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className="flex items-center justify-center rounded-full border-2 text-white"
        style={{
          width: size, height: size,
          borderColor: danger ? 'rgba(248,113,113,0.8)' : active ? '#67e8f9' : 'rgba(103,232,249,0.5)',
          background: danger ? 'rgba(239,68,68,0.18)' : active ? 'rgba(34,211,238,0.35)' : 'rgba(8,20,32,0.72)',
        }}
      >
        {children}
      </span>
      <span className={`max-w-[76px] text-center text-[10px] font-bold uppercase leading-tight tracking-wide ${danger ? 'text-red-300' : 'text-cyan-100'}`}>
        {label}
      </span>
    </button>
  );
}

export default function Order67Page() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const unwatchRef = useRef(null);
  const unmonitorRef = useRef(null);
  const watchdogRef = useRef([]);
  const answeredRef = useRef(false);
  const offeredRef = useRef(false);
  const roomCodeRef = useRef('');
  const mountedRef = useRef(true);
  const callGenRef = useRef(0); // bumped on teardown; stale async work checks it
  const phaseRef = useRef('idle');
  const mutedRef = useRef(false);
  const camOffRef = useRef(false);
  const facingRef = useRef('user');

  const [phase, setPhaseState] = useState('idle'); // idle | hosting | joining | in-call | solo
  const [status, setStatus] = useState('Your throne room awaits.');
  const [busy, setBusy] = useState(false);
  const [roomCode, setRoomCodeState] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [facing, setFacing] = useState('user');
  const [backdrop, setBackdropState] = useState(BACKDROP_NONE);
  const [cloudError, setCloudError] = useState(null); // null | 'no-session' | 'no-db' | 'no-migration' | media kind
  const [copied, setCopied] = useState(null); // null | 'code' | 'link'
  const [headerOpen, setHeaderOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const setPhase = (p) => { phaseRef.current = p; setPhaseState(p); };
  const setRoomCode = (c) => { roomCodeRef.current = c; setRoomCodeState(c); };
  const compact = isCompactPhase(phase);

  // ---------- throne room lifecycle ----------
  useEffect(() => {
    mountedRef.current = true;
    const reduced = typeof window !== 'undefined'
      && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(!!reduced);
    const scene = createThroneRoom(canvasRef.current, { reducedMotion: !!reduced });
    sceneRef.current = scene;
    try {
      const saved = normalizeBackdropSelection(window.localStorage.getItem(BACKDROP_STORAGE_KEY));
      setBackdropState(saved);
      scene.setBackdrop(saved);
    } catch { /* private mode — void it is */ }
    return () => {
      mountedRef.current = false;
      callGenRef.current += 1;
      if (unwatchRef.current) unwatchRef.current();
      if (unmonitorRef.current) unmonitorRef.current();
      watchdogRef.current.forEach(clearTimeout);
      closePeerConnection(pcRef.current);
      stopStream(localStreamRef.current);
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setFraming?.(compact ? 'call' : 'idle');
    if (!compact) setHeaderOpen(false);
  }, [compact]);

  const chooseBackdrop = (realm) => {
    const clean = normalizeBackdropSelection(realm);
    setBackdropState(clean);
    try { window.localStorage.setItem(BACKDROP_STORAGE_KEY, clean); } catch { /* ignore */ }
    sceneRef.current?.setBackdrop(clean);
  };

  // ---------- link health: failed/disconnected/watchdog, said out loud ----------
  const clearLinkHealth = () => {
    if (unmonitorRef.current) { unmonitorRef.current(); unmonitorRef.current = null; }
    watchdogRef.current.forEach(clearTimeout);
    watchdogRef.current = [];
  };

  const watchLinkHealth = (pc, onFail) => {
    clearLinkHealth();
    unmonitorRef.current = monitorPeerConnection(pc, {
      onFailed: () => onFail(LINK_FAILURE_MESSAGE),
      onDisconnected: () => onFail(LINK_LOST_MESSAGE),
      onConnected: () => {
        watchdogRef.current.forEach(clearTimeout);
        watchdogRef.current = [];
      },
    });
  };

  // After the SDP handshake both sides arm this: media that never lands
  // (strict NAT, no TURN) becomes an honest failure, not eternal pulsing.
  const armLinkWatchdog = (pc) => {
    watchdogRef.current.forEach(clearTimeout);
    const gen = callGenRef.current;
    watchdogRef.current = [
      setTimeout(() => {
        if (callGenRef.current !== gen || !mountedRef.current) return;
        if (phaseRef.current !== 'in-call' && pc.connectionState !== 'connected') {
          setStatus(STILL_CONNECTING_MESSAGE);
        }
      }, CALL_STILL_CONNECTING_MS),
      setTimeout(() => {
        if (callGenRef.current !== gen || !mountedRef.current) return;
        if (phaseRef.current !== 'in-call' && pc.connectionState !== 'connected') {
          hangUp(LINK_FAILURE_MESSAGE);
        }
      }, CALL_CONNECT_TIMEOUT_MS),
    ];
  };

  // ---------- teardown (hang up, error, peer ended — one path) ----------
  const hangUp = (msg) => {
    callGenRef.current += 1;
    clearLinkHealth();
    if (unwatchRef.current) { unwatchRef.current(); unwatchRef.current = null; }
    if (roomCodeRef.current) endCall(roomCodeRef.current);
    closePeerConnection(pcRef.current);
    pcRef.current = null;
    stopStream(localStreamRef.current);
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    sceneRef.current?.clearStream();
    sceneRef.current?.hideHologram();
    sceneRef.current?.setProjecting(false);
    answeredRef.current = false;
    offeredRef.current = false;
    mutedRef.current = false; setMuted(false);
    camOffRef.current = false; setCamOff(false);
    setSpeakerOn(true);
    setRoomCode('');
    setJoinCode('');
    setPhase('idle');
    setStatus(msg || 'The channel closes.');
  };

  const handleCallError = (e) => {
    if (isMissingMigrationError(e)) {
      hangUp('The database needs one update first.');
      setCloudError('no-migration');
    } else {
      hangUp(e?.message ? String(e.message) : 'Something interrupted the summons.');
    }
  };

  // ---------- helpers ----------
  const getUserId = async () => {
    let session;
    try {
      ({ data: { session } } = await supabase.auth.getSession());
    } catch {
      setCloudError('no-db');
      return null;
    }
    if (!session?.user?.id) { setCloudError('no-session'); return null; }
    return session.user.id;
  };

  const applyLocalTrackStates = (stream) => {
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => { t.enabled = !mutedRef.current; });
    stream.getVideoTracks().forEach((t) => { t.enabled = !camOffRef.current; });
  };

  const attachLocal = (stream) => {
    localStreamRef.current = stream;
    applyLocalTrackStates(stream);
    const el = localVideoRef.current; // always mounted — never a null ref
    if (el) { el.srcObject = stream; el.play().catch(() => {}); }
  };

  const getLocalStream = async () => {
    const hasMedia = typeof navigator !== 'undefined'
      && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    if (!hasMedia) { setCloudError('unsupported'); return null; }
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: facingRef.current, width: { ideal: 640 }, height: { ideal: 480 } },
      });
    } catch (e) {
      const kind = mediaErrorKind(e, hasMedia);
      if (kind === 'no-device') {
        // Maybe a mic exists but no camera: voice-only beats no call,
        // said plainly so nobody expects a hologram of a voice.
        try {
          const voice = await navigator.mediaDevices.getUserMedia({ audio: true });
          setStatus('No camera found — voice only. Your peer will hear you, not see you.');
          return voice;
        } catch (e2) {
          setCloudError(mediaErrorKind(e2, hasMedia));
          return null;
        }
      }
      setCloudError(kind);
      return null;
    }
  };

  const onRemoteStream = (stream) => {
    if (!mountedRef.current) return;
    watchdogRef.current.forEach(clearTimeout);
    watchdogRef.current = [];
    const el = remoteVideoRef.current;
    if (el) { el.srcObject = stream; el.play().catch(() => {}); }
    sceneRef.current?.setStream(el);
    sceneRef.current?.setProjecting(true);
    sceneRef.current?.showHologram();
    setPhase('in-call');
    setStatus('Your peer materializes.');
  };

  // ---------- host flow: EXECUTE ORDER 67 ----------
  const executeOrder67 = async () => {
    if (busy || phase !== 'idle') return;
    setBusy(true);
    setCloudError(null);
    const gen = callGenRef.current;
    try {
      const userId = await getUserId();
      if (!userId) return;
      setStatus('Waking your camera…');
      const stream = await getLocalStream();
      if (!stream || callGenRef.current !== gen) { if (stream) stopStream(stream); return; }
      attachLocal(stream);
      setStatus('Opening your channel…');
      const room = await hostCall(userId);
      if (callGenRef.current !== gen) { endCall(room.room_code); return; }
      setRoomCode(room.room_code);

      const pc = createPeerConnection(onRemoteStream);
      pcRef.current = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      watchLinkHealth(pc, (msg) => hangUp(msg));

      setPhase('hosting');
      setStatus('Broadcasting your summons…');
      const sdp = await makeOffer(pc);
      if (callGenRef.current !== gen) return; // hung up mid-offer: stay hung up
      if (!sdp) throw new Error('Could not prepare the call — try again.');
      await publishSignalPart(room.room_code, 'offer', sdp);
      if (callGenRef.current !== gen || !mountedRef.current) return;
      setStatus('Channel open — share the code.');

      unwatchRef.current = watchCall(room.room_code, (r) => {
        if (!mountedRef.current || callGenRef.current !== gen) return;
        if (r.status === 'finished') { hangUp('Your peer ended the call.'); return; }
        if (!answeredRef.current) {
          const answer = readSignalPart(r, 'answer');
          if (answer) {
            answeredRef.current = true;
            setStatus('Your peer answers…');
            acceptAnswer(pc, answer)
              .then(() => armLinkWatchdog(pc))
              .catch(() => hangUp('The answer would not land — try again.'));
          }
        }
      });
    } catch (e) {
      if (callGenRef.current === gen) handleCallError(e);
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  // ---------- guest flow: join by code ----------
  const answerSummons = async (room, pc, code, gen) => {
    const offer = readSignalPart(room, 'offer');
    if (!offer || offeredRef.current) return;
    offeredRef.current = true;
    try {
      setStatus('Answering the summons…');
      const sdp = await makeAnswer(pc, offer);
      if (callGenRef.current !== gen) return;
      if (!sdp) throw new Error('Could not prepare the answer — try again.');
      await publishSignalPart(code, 'answer', sdp);
      if (callGenRef.current !== gen || !mountedRef.current) return;
      setStatus('Connecting…');
      armLinkWatchdog(pc);
    } catch (e) {
      if (callGenRef.current === gen) handleCallError(e);
    }
  };

  const joinByCode = async () => {
    if (busy || phase !== 'idle') return;
    const clean = normalizeCode(joinCode);
    if (!isValidRoomCode(clean)) {
      setStatus('That code does not look right — six characters, no spaces.');
      return;
    }
    setBusy(true);
    setCloudError(null);
    const gen = callGenRef.current;
    try {
      const userId = await getUserId();
      if (!userId) return;
      setStatus('Waking your camera…');
      const stream = await getLocalStream();
      if (!stream || callGenRef.current !== gen) { if (stream) stopStream(stream); return; }
      attachLocal(stream);
      setPhase('joining');
      setStatus('Entering the channel…');
      const room = await joinCall(clean, userId);
      if (callGenRef.current !== gen) return;
      setRoomCode(clean);

      const pc = createPeerConnection(onRemoteStream);
      pcRef.current = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      watchLinkHealth(pc, (msg) => hangUp(msg));

      unwatchRef.current = watchCall(clean, (r) => {
        if (!mountedRef.current || callGenRef.current !== gen) return;
        if (r.status === 'finished') { hangUp('The channel closed.'); return; }
        answerSummons(r, pc, clean, gen);
      });
      const current = room || await fetchRoom(clean);
      if (current && mountedRef.current && callGenRef.current === gen) {
        if (readSignalPart(current, 'offer')) setStatus('The summons is here — answering…');
        else setStatus('Waiting for your peer to open the channel…');
        await answerSummons(current, pc, clean, gen);
      }
    } catch (e) {
      if (callGenRef.current === gen) handleCallError(e);
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  // ---------- solo demo: your own camera as the hologram ----------
  const summonTestHologram = async () => {
    if (busy || phase !== 'idle') return;
    setBusy(true);
    setCloudError(null);
    try {
      setStatus('Waking your camera…');
      const stream = await getLocalStream();
      if (!stream) return;
      attachLocal(stream);
      sceneRef.current?.setStream(localVideoRef.current, { mirror: facingRef.current === 'user' });
      sceneRef.current?.setProjecting(true);
      sceneRef.current?.showHologram();
      setPhase('solo');
      setStatus(stream.getVideoTracks().length
        ? 'Behold — you, as a hologram.'
        : 'Voice only — no camera, so no hologram to behold.');
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const endSolo = () => hangUp('The test hologram fades.');

  // ---------- in-call controls ----------
  const toggleMute = () => {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    applyLocalTrackStates(localStreamRef.current);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream || !stream.getVideoTracks().length) {
      setStatus('No camera on this call — voice only.');
      return;
    }
    const next = !camOff;
    camOffRef.current = next;
    setCamOff(next);
    applyLocalTrackStates(stream);
  };

  const toggleSpeaker = () => {
    const next = !speakerOn;
    setSpeakerOn(next);
    if (remoteVideoRef.current) remoteVideoRef.current.muted = !next;
    setStatus(next ? 'Speaker on.' : 'Speaker off — you will not hear your peer.');
  };

  const switchCamera = async () => {
    const stream = localStreamRef.current;
    if (!stream || !stream.getVideoTracks().length) {
      setStatus('No camera to flip on this call.');
      return;
    }
    const nextFacing = facingRef.current === 'user' ? 'environment' : 'user';
    let fresh = null;
    try {
      fresh = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 640 }, height: { ideal: 480 } },
      });
    } catch {
      setStatus('Could not switch camera — the current one stays live.');
      return;
    }
    // Keep the old stream until the new one is live, then swap the track
    // in place: replaceTrack needs no renegotiation mid-call.
    const newTrack = fresh.getVideoTracks()[0];
    const oldTrack = stream.getVideoTracks()[0];
    try {
      const sender = pcRef.current?.getSenders?.().find((s) => s.track && s.track.kind === 'video');
      if (sender && newTrack) await sender.replaceTrack(newTrack);
    } catch {
      stopStream(fresh);
      setStatus('Could not switch camera — the current one stays live.');
      return;
    }
    const audio = stream.getAudioTracks();
    if (oldTrack) { stream.removeTrack(oldTrack); oldTrack.stop(); }
    if (newTrack) stream.addTrack(newTrack);
    facingRef.current = nextFacing;
    setFacing(nextFacing);
    applyLocalTrackStates(stream);
    attachLocal(stream);
    if (phaseRef.current === 'solo') {
      sceneRef.current?.setStream(localVideoRef.current, { mirror: nextFacing === 'user' });
    }
    void audio;
    setStatus(nextFacing === 'user' ? 'Front camera.' : 'Back camera.');
  };

  // ---------- share: native sheet, clipboard fallback ----------
  const shareUrlFor = (code) => `https://olympusverse.com/order-67?code=${encodeURIComponent(code || '')}`;

  const copyText = async (text, kind) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch { /* clipboard unavailable */ }
    }
    setCopied(kind);
    setTimeout(() => setCopied((c) => (c === kind ? null : c)), 1800);
  };

  const shareGuestInvite = async (code) => {
    const url = shareUrlFor(code);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Order 67 — holographic call', text: `Join my holographic call: ${code}`, url });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // dismissed: silent, by design
      }
    }
    await copyText(url, 'link');
  };

  // ---------- deep link: ?code=ABC123 auto-fills the join field ----------
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const c = normalizeCode(q.get('code') || '');
      if (isValidRoomCode(c)) {
        setJoinCode(c);
        setStatus('Code ready — sign in, then tap JOIN.');
      }
    } catch { /* ignore */ }
  }, []);

  const renderRealmChips = () => (
    <div className="o67-chip-scroll flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Realm backdrop">
      {[{ key: BACKDROP_NONE, label: 'VOID' }].concat(
        BACKDROP_REALMS.map((r) => ({ key: r, label: REALM_LABEL[r] }))
      ).map((opt) => {
        const active = backdrop === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${opt.label} backdrop`}
            onClick={() => chooseBackdrop(opt.key)}
            className="flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center gap-1 rounded-full px-1 transition-shadow active:shadow-[0_0_18px_rgba(70,200,255,0.95)]"
          >
            <span
              aria-hidden="true"
              className="block h-11 w-11 overflow-hidden rounded-full border-2 bg-black"
              style={{ borderColor: active ? '#67e8f9' : 'rgba(255,255,255,0.25)' }}
            >
              {opt.key !== BACKDROP_NONE && (
                <img
                  src={backdropImageUrl(opt.key) || `/images/menu/banners/banner-${opt.key}.webp`}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              )}
            </span>
            <span className={`text-[9px] font-bold tracking-wide ${active ? 'text-cyan-200' : 'text-zinc-400'}`}>
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );

  const inCall = phase === 'in-call';
  const live = compact;

  return (
    <main className="o67-mono relative h-dvh w-full overflow-hidden bg-black text-cyan-100 select-none">
      <style>{CSS}</style>

      {/* the throne room */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label="Your throne room" />

      {/* hidden remote video: feeds the hologram texture (audio still plays) */}
      <video ref={remoteVideoRef} playsInline autoPlay className="pointer-events-none absolute h-px w-px opacity-0" aria-hidden="true" />

      {/* self-view: always mounted (no null-ref bug), centered above the
          control cluster, hidden until a channel is live */}
      <video
        ref={localVideoRef}
        playsInline autoPlay muted
        aria-label="Your camera preview"
        className="absolute left-1/2 z-20 aspect-[4/3] w-28 rounded-xl border border-cyan-300/40 bg-black object-cover"
        style={{
          bottom: 'calc(12.5rem + env(safe-area-inset-bottom))',
          transform: `translateX(-50%)${facing === 'user' ? ' scaleX(-1)' : ''}`,
          opacity: live && !camOff ? 1 : 0,
          pointerEvents: 'none',
        }}
      />

      {/* header: full when idle, slim bar mid-call */}
      {!compact ? (
        <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <BackButton label="EXIT" href="/" />
          <div className="min-w-0 text-right">
            <h1 className="truncate text-base font-black tracking-[0.18em] text-white sm:text-lg sm:tracking-[0.3em]" style={{ textShadow: '0 0 14px rgba(70,200,255,0.6)' }}>
              HOLOGRAPHIC CALLS
            </h1>
            <p className="mt-0.5 text-[10px] tracking-[0.25em] text-cyan-300/70">HOLOGRAPHIC P2P CALLS</p>
          </div>
        </header>
      ) : (
        <header className="absolute inset-x-0 top-0 z-20 px-4 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-3">
            <BackButton label="EXIT" href="/" />
            <p className="min-w-0 flex-1 truncate text-center text-[11px] tracking-[0.18em] text-cyan-200" role="status">
              {status}
            </p>
            <button
              type="button"
              aria-label={headerOpen ? 'Collapse header' : 'Expand header'}
              aria-expanded={headerOpen}
              onClick={() => setHeaderOpen((o) => !o)}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-shadow active:shadow-[0_0_18px_rgba(70,200,255,0.95)]"
            >
              <span aria-hidden="true" className="block h-11 w-11 rounded-full border-2 border-cyan-300/50 bg-black/60 text-center text-sm leading-[42px] text-cyan-200">
                {headerOpen ? '−' : '+'}
              </span>
            </button>
          </div>
          {headerOpen && (
            <div className="mt-2 rounded-2xl border border-cyan-300/20 bg-black/80 p-3 backdrop-blur-md">
              <p className="mb-2 text-center text-[9px] tracking-[0.35em] text-cyan-300/60">PROJECTED REALM BACKDROP</p>
              {renderRealmChips()}
            </div>
          )}
        </header>
      )}

      {/* status line (idle only; mid-call it lives in the slim bar) */}
      {!compact && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center px-6">
          <p className="text-center text-xs tracking-[0.2em] text-cyan-200/90" role="status">{status}</p>
        </div>
      )}

      {/* idle: the summons */}
      {phase === 'idle' && !cloudError && (
        <div className="absolute inset-x-0 bottom-44 z-20 flex flex-col items-center gap-3 px-6">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full ${reducedMotion ? 'bg-gradient-to-br from-cyan-500/70 to-transparent opacity-20' : ''}`}
            style={reducedMotion ? undefined : { background: 'radial-gradient(circle, rgba(212,175,55,0.10) 0%, rgba(20,184,166,0.05) 45%, transparent 70%)' }}
          />
          {!reducedMotion && (
            <video
              aria-hidden="true" muted loop autoPlay playsInline
              src="/videos/menu-background.mp4"
              className="o67-vortex-video pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full object-cover opacity-25"
            />
          )}
          <Orb label={busy ? 'Summoning…' : 'Execute Order 67'} big disabled={busy} onClick={executeOrder67}>
            <CrownIcon size={30} className="text-amber-300" />
          </Orb>
          <div className="flex w-full max-w-xs items-end justify-center gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
              onKeyDown={(e) => { if (e.key === 'Enter') joinByCode(); }}
              placeholder="ENTER CODE"
              aria-label="Room code"
              maxLength={6}
              autoComplete="off" autoCapitalize="characters" spellCheck={false}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-black/50 px-4 text-center text-base tracking-[0.4em] text-white placeholder:text-zinc-600 focus:border-cyan-300/60 focus:outline-none backdrop-blur-md"
            />
            <Orb label="Join" disabled={busy} onClick={joinByCode}>
              <DoorIcon size={20} className="text-cyan-200" />
            </Orb>
          </div>
          <Orb label="SUMMON TEST HOLOGRAM" disabled={busy} onClick={summonTestHologram}>
            <PortalIcon size={20} className="text-cyan-300" />
          </Orb>
        </div>
      )}

      {/* cloud / media errors: honest, actionable */}
      {phase === 'idle' && cloudError && (
        <div className="absolute inset-x-0 bottom-44 z-20 flex flex-col items-center gap-3 px-8 text-center">
          {cloudError === 'no-session' && (
            <>
              <p className="max-w-xs text-xs leading-relaxed text-zinc-300">
                Calls need you signed in — the signal server has to know who is calling whom.
                Sign in, then tap JOIN or Execute Order 67.
              </p>
              <BackButton label="GO SIGN IN" href="/" />
            </>
          )}
          {cloudError === 'no-db' && (
            <p className="max-w-xs text-xs leading-relaxed text-zinc-300">
              The database is unreachable right now — calls, hosting, and joining all run through it.
              The throne room itself still works.
            </p>
          )}
          {cloudError === 'no-migration' && (
            <p className="max-w-xs text-xs leading-relaxed text-zinc-300">
              One database update stands between you and holograms: run{' '}
              <span className="text-cyan-300">supabase/order-67.sql</span> on the Supabase dashboard,
              then summon again.
            </p>
          )}
          {['permission', 'no-device', 'busy', 'unsupported', 'unknown'].includes(cloudError) && (
            <>
              <p className="max-w-xs text-xs leading-relaxed text-zinc-300">
                {mediaErrorMessage(cloudError)} The throne room and backdrops still work.
              </p>
              <Orb label="Back to the throne" onClick={() => { setCloudError(null); setStatus('Your throne room awaits.'); }}>
                <CrownIcon size={20} className="text-amber-300" />
              </Orb>
            </>
          )}
          {(cloudError === 'no-db' || cloudError === 'no-migration') && (
            <Orb label="Try again" onClick={() => { setCloudError(null); setStatus('Your throne room awaits.'); }}>
              <ArrowUpIcon size={20} className="text-cyan-200" />
            </Orb>
          )}
        </div>
      )}

      {/* hosting: share the code */}
      {phase === 'hosting' && (
        <div className="absolute inset-x-0 bottom-24 z-20 flex flex-col items-center gap-2 px-6">
          <p className="text-[10px] tracking-[0.3em] text-cyan-300/70">YOUR CHANNEL CODE</p>
          <p className="o67-waiting text-5xl font-black tracking-[0.35em] text-white" style={{ textShadow: '0 0 24px rgba(70,200,255,0.7)' }}>
            {roomCode}
          </p>
          <div className="flex items-start justify-center gap-2">
            <Orb label={copied === 'code' ? 'Copied ✓' : 'Copy code'} onClick={() => copyText(roomCode, 'code')}>
              <span aria-hidden="true" className="text-sm font-black">⧉</span>
            </Orb>
            <Orb label={copied === 'link' ? 'Copied ✓' : 'SHARE INVITE'} onClick={() => shareGuestInvite(roomCode)}>
              <PortalIcon size={20} className="text-cyan-200" />
            </Orb>
            <Orb label="Close channel" danger onClick={() => hangUp('The channel closes.')}>
              <PhoneOffIcon size={20} className="text-red-300" />
            </Orb>
          </div>
          <p className="max-w-[260px] text-center text-[11px] leading-relaxed text-zinc-400">
            Anyone with the code or link can join — no friend list needed.
          </p>
        </div>
      )}

      {/* joining: brief transit state */}
      {phase === 'joining' && (
        <div className="absolute inset-x-0 bottom-24 z-20 flex flex-col items-center gap-2 px-6">
          <p className="o67-waiting text-2xl font-black tracking-[0.3em] text-white">{roomCode}</p>
          <Orb label="Step back" onClick={() => hangUp('You step back.')}>
            <ArrowUpIcon size={20} className="text-zinc-300" />
          </Orb>
        </div>
      )}

      {/* in call / solo: the orb cluster */}
      {(inCall || phase === 'solo') && (
        <div className="absolute inset-x-0 bottom-24 z-20 flex items-start justify-center gap-1 px-2">
          <Orb label={muted ? 'UNMUTE' : 'MUTE'} active={muted} onClick={toggleMute}>
            <MicIcon size={20} className={muted ? 'text-amber-300' : 'text-cyan-200'} />
          </Orb>
          <Orb label={camOff ? 'CAM ON' : 'CAM OFF'} active={camOff} onClick={toggleCamera}>
            <span aria-hidden="true" className="text-base">{camOff ? '🚫' : '🎥'}</span>
          </Orb>
          <Orb
            label={phase === 'solo' ? 'End demo' : 'HANG UP'}
            danger
            onClick={() => (phase === 'solo' ? endSolo() : hangUp())}
          >
            <PhoneOffIcon size={20} className="text-red-300" />
          </Orb>
        </div>
      )}

      {/* Universal controls core (Dec 21 2026): SPEAKER / FLIP live
          inside the REALM orb panel while a call (or solo demo) is
          live. No joystick — the throne room has no walk stick.
          topOffsetPx clears the slim mid-call header. */}
      {(inCall || phase === 'solo') && (
        <ControlsCore world="order-67" accent="#67e8f9" topOffsetPx={64}>
          <Orb label="SPEAKER" active={speakerOn} onClick={toggleSpeaker}>
            <span aria-hidden="true" className="text-base">{speakerOn ? '🔊' : '🔇'}</span>
          </Orb>
          <Orb label="FLIP" onClick={switchCamera}>
            <span aria-hidden="true" className="text-base">🔄</span>
          </Orb>
        </ControlsCore>
      )}

      {/* bottom panel: realm backdrop picker (idle only; mid-call it
          lives in the expandable header drawer) */}
      {!compact && (
        <div className="absolute inset-x-0 bottom-0 z-20 border-t border-cyan-300/15 bg-black/70 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
          <p className="mb-2 text-center text-[9px] tracking-[0.35em] text-cyan-300/60">
            PROJECTED REALM BACKDROP
          </p>
          {renderRealmChips()}
          <p className="mt-2 text-center text-[9px] leading-relaxed text-zinc-500">
            Peer-to-peer: video and audio travel directly between the two phones.
            The signal server only sees room codes — never your media.
          </p>
        </div>
      )}

      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" className="player-clear shrink-0" />
    </main>
  );
}
