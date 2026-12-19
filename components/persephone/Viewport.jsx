'use client';

// THE VIEWPORT — Persephone's stage screen.
// Plain meaning: the streamer streams video INTO the Viewport,
// viewers watch THROUGH it after opening the event link.
//
// Real tech, honest limits:
// - WebRTC peer-to-peer. Signaling rides a Supabase Realtime broadcast
//   channel (no table, no SQL). Media never touches our servers.
// - The streamer sends one copy per viewer, so this is a small room:
//   MAX_VIEWERS cap, honest "full" state. Big audiences need an ingest
//   server — future build, never faked here.
// - LIVE shows only when a real peer connection carries real media.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_VIEWERS, VIEWPORT_PLAIN, canAcceptViewer, eventLink, makeRoomCode,
  normalizeEvent, viewerStateCopy, viewportChannel,
} from '@/lib/persephone/viewport';
import { persephoneWrapStyle } from '@/lib/persephone/wraps';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

function Orb({ label, sub, onClick, disabled, accent = '#ffd700', big = false }) {
  return (
    <span className="inline-flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`${big ? 'h-20 w-20 text-2xl' : 'h-16 w-16 text-xl'} rounded-full border-2 font-black transition active:scale-95 disabled:opacity-40`}
        style={{ borderColor: accent, color: accent, background: '#0e0b07', boxShadow: `0 0 18px ${accent}44` }}
      >
        {sub}
      </button>
      <span className="text-[11px] font-bold uppercase tracking-widest text-[#e8d9b0]">{label}</span>
    </span>
  );
}

async function openChannel(code, selfId, role, onMessage, onPresence) {
  const { supabase } = await import('@/lib/supabase');
  const channel = supabase.channel(viewportChannel(code), {
    config: { broadcast: { self: false }, presence: { key: selfId } },
  });
  channel.on('broadcast', { event: 'signal' }, ({ payload }) => {
    if (payload && payload.from !== selfId) onMessage(payload);
  });
  channel.on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState();
    const people = Object.values(state).flat();
    onPresence(people);
  });
  await new Promise((resolve) => {
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ role, id: selfId });
        resolve();
      }
    });
  });
  return {
    send: (payload) => channel.send({ type: 'broadcast', event: 'signal', payload: { ...payload, from: selfId } }),
    close: () => { try { supabase.removeChannel(channel); } catch { /* noop */ } },
  };
}

const inputCls =
  'w-full rounded-xl border border-[#3a2f1a] bg-[#0e0b07] px-4 py-3 text-base text-[#e8d9b0] placeholder-[#5a5348]';

/** Streamer side: 1 create event, 2 send link, 3 go live into the Viewport. */
export function StreamerStudio() {
  const [title, setTitle] = useState('');
  const [performer, setPerformer] = useState('');
  const [when, setWhen] = useState('');
  const [event, setEvent] = useState(null);
  const [link, setLink] = useState('');
  const [notice, setNotice] = useState('');
  const [source, setSource] = useState(null); // 'camera' | 'screen'
  const [live, setLive] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [watching, setWatching] = useState(0);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const channelRef = useRef(null);
  const peersRef = useRef(new Map());
  const liveRef = useRef(false);
  const selfIdRef = useRef(`streamer-${Math.random().toString(36).slice(2, 9)}`);

  const stopAll = useCallback((announce) => {
    if (announce && channelRef.current) channelRef.current.send({ type: 'ended' });
    peersRef.current.forEach((pc) => { try { pc.close(); } catch { /* noop */ } });
    peersRef.current.clear();
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (channelRef.current) channelRef.current.close();
    channelRef.current = null;
    liveRef.current = false;
    setLive(false);
    setWatching(0);
  }, []);

  useEffect(() => () => stopAll(false), [stopAll]);

  function createEvent() {
    const candidate = { title, performer, when, code: makeRoomCode() };
    const { ok, errors, event: ev } = normalizeEvent(candidate);
    if (!ok) { setNotice(errors.join(' ')); return; }
    setEvent(ev);
    setLink(eventLink(window.location.origin, ev) || '');
    setNotice('Event created. Send the link to your viewers, then go live when ready.');
    try { localStorage.setItem('persephone:event', JSON.stringify(ev)); } catch { /* private mode */ }
  }

  async function shareLink() {
    if (!link) return;
    const text = `${event.title} — ${event.performer} live in Persephone. Watch through the Viewport:`;
    try {
      if (navigator.share) { await navigator.share({ title: event.title, text, url: link }); return; }
      throw new Error('no share sheet');
    } catch {
      try {
        await navigator.clipboard.writeText(`${text} ${link}`);
        setNotice('Link copied — paste it to your viewers.');
      } catch {
        setNotice('Copy the link below and send it to your viewers.');
      }
    }
  }

  async function pickSource(kind) {
    setNotice('');
    try {
      const stream = kind === 'screen'
        ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        : await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      setSource(kind);
      if (videoRef.current) videoRef.current.srcObject = stream;
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (liveRef.current) stopAll(true);
        setSource(null);
      });
    } catch {
      setNotice(kind === 'screen'
        ? 'Screen share was blocked or cancelled. Camera still works.'
        : 'Camera was blocked. Allow camera + microphone, then tap again.');
    }
  }

  const handleSignal = useCallback(async (payload) => {
    const channel = channelRef.current;
    if (!channel) return;
    if (payload.type === 'join-request') {
      if (!liveRef.current) { channel.send({ type: 'waiting', to: payload.from }); return; }
      if (!canAcceptViewer(peersRef.current.size)) {
        channel.send({ type: 'full', to: payload.from });
        return;
      }
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peersRef.current.set(payload.from, pc);
      streamRef.current?.getTracks().forEach((track) => pc.addTrack(track, streamRef.current));
      pc.onicecandidate = (e) => {
        if (e.candidate) channel.send({ type: 'ice', to: payload.from, candidate: e.candidate.toJSON() });
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setWatching(peersRef.current.size);
        if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) {
          peersRef.current.delete(payload.from);
          setWatching(peersRef.current.size);
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      channel.send({ type: 'offer', to: payload.from, sdp: pc.localDescription.sdp });
    } else if (payload.type === 'answer') {
      const pc = peersRef.current.get(payload.from);
      if (pc && pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription({ type: 'answer', sdp: payload.sdp });
      }
    } else if (payload.type === 'ice') {
      const pc = peersRef.current.get(payload.from);
      if (pc && payload.candidate) {
        try { await pc.addIceCandidate(payload.candidate); } catch { /* stale candidate */ }
      }
    }
  }, []);

  async function goLive() {
    if (!event || !streamRef.current) return;
    setNotice('');
    channelRef.current = await openChannel(
      event.code, selfIdRef.current, 'streamer', handleSignal,
      (people) => setViewers(people.filter((p) => p.role === 'viewer').length),
    );
    liveRef.current = true;
    setLive(true);
    channelRef.current.send({ type: 'live' });
    setNotice('You are live in the Viewport. Viewers who open your link connect straight to you.');
  }

  return (
    <section aria-label="Stream into the Viewport" className="w-full rounded-2xl border border-[#3a2f1a] p-5" style={persephoneWrapStyle('event-card')}>
      <h2 className="text-2xl font-light tracking-[0.2em] text-[#ffd700]">STREAM INTO THE VIEWPORT</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#cbbd96]">{VIEWPORT_PLAIN}</p>
      <ol className="mt-3 space-y-1 text-sm text-[#e8d9b0]">
        <li><b>1.</b> Create your event.</li>
        <li><b>2.</b> Send viewers the event link.</li>
        <li><b>3.</b> Pick camera or screen, tap Go Live.</li>
      </ol>

      {!event && (
        <div className="mt-5 space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Show title — e.g. Friday Night Set" className={inputCls} aria-label="Show title" />
          <input value={performer} onChange={(e) => setPerformer(e.target.value)} placeholder="Performer name" className={inputCls} aria-label="Performer name" />
          <input value={when} onChange={(e) => setWhen(e.target.value)} placeholder="When — e.g. Tonight 9pm (optional)" className={inputCls} aria-label="When" />
          <div className="flex justify-center pt-1">
            <Orb label="Create event" sub="✦" onClick={createEvent} big />
          </div>
        </div>
      )}

      {event && (
        <div className="mt-5 space-y-4">
          <p className="text-base text-[#e8d9b0]">
            <b>{event.title}</b> — {event.performer}{event.when ? ` · ${event.when}` : ''}
          </p>
          <p className="break-all rounded-xl bg-black/70 px-3 py-2 text-xs text-[#a89a78]">{link}</p>
          <div className="flex flex-wrap justify-center gap-5">
            <Orb label="Send link" sub="➤" onClick={shareLink} accent="#4ade80" />
            <Orb label="Camera" sub="◎" onClick={() => pickSource('camera')} accent={source === 'camera' ? '#4ade80' : '#ffd700'} />
            <Orb label="Screen" sub="▭" onClick={() => pickSource('screen')} accent={source === 'screen' ? '#4ade80' : '#22d3ee'} />
            {!live
              ? <Orb label="Go live" sub="●" onClick={goLive} disabled={!source} accent="#ff5a5a" big />
              : <Orb label="End show" sub="■" onClick={() => stopAll(true)} accent="#ff5a5a" big />}
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-[#3a2f1a] bg-black" style={{ aspectRatio: '16 / 9' }}>
            <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
            {!source && (
              <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-[#a89a78]">
                Your preview appears here. Pick Camera or Screen.
              </p>
            )}
            {live && (
              <p className="absolute left-3 top-3 rounded-full bg-[#7a1010] px-3 py-1 text-xs font-black uppercase tracking-widest text-white">
                Live · {watching} watching · {viewers} in room
              </p>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[#8a7f66]">
            Small-room stream: up to {MAX_VIEWERS} viewers connect straight to your phone/computer.
            A big audience needs a broadcast server — that is a future build, and we will not pretend otherwise.
          </p>
        </div>
      )}
      {notice && <p className="mt-4 rounded-xl bg-black/70 px-4 py-3 text-sm text-[#e8d9b0]" role="status">{notice}</p>}
    </section>
  );
}

/** Viewer side: open event link, watch through the Viewport. */
export function ViewerViewport({ event }) {
  const [state, setState] = useState(event ? 'waiting' : 'broken');
  const videoRef = useRef(null);
  const pcRef = useRef(null);
  const channelRef = useRef(null);
  const selfIdRef = useRef(`viewer-${Math.random().toString(36).slice(2, 9)}`);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!event) return undefined;
    let cancelled = false;
    let retry = null;

    async function requestJoin() {
      if (cancelled || stateRef.current === 'watching') return;
      channelRef.current?.send({ type: 'join-request' });
    }

    async function handleSignal(payload) {
      if (payload.to && payload.to !== selfIdRef.current) return;
      if (payload.type === 'live') { setState('connecting'); requestJoin(); }
      else if (payload.type === 'waiting') setState('waiting');
      else if (payload.type === 'full') setState('full');
      else if (payload.type === 'ended') setState('ended');
      else if (payload.type === 'offer') {
        setState('connecting');
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;
        pc.ontrack = (e) => {
          if (videoRef.current && e.streams[0]) {
            videoRef.current.srcObject = e.streams[0];
            setState('watching');
          }
        };
        pc.onicecandidate = (e) => {
          if (e.candidate) channelRef.current?.send({ type: 'ice', candidate: e.candidate.toJSON() });
        };
        pc.onconnectionstatechange = () => {
          if (['failed', 'disconnected'].includes(pc.connectionState) && stateRef.current === 'watching') {
            setState('waiting');
          }
        };
        await pc.setRemoteDescription({ type: 'offer', sdp: payload.sdp });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        channelRef.current?.send({ type: 'answer', sdp: pc.localDescription.sdp });
      } else if (payload.type === 'ice' && pcRef.current && payload.candidate) {
        try { await pcRef.current.addIceCandidate(payload.candidate); } catch { /* stale */ }
      }
    }

    (async () => {
      channelRef.current = await openChannel(
        event.code, selfIdRef.current, 'viewer', handleSignal,
        (people) => {
          const streamerHere = people.some((p) => p.role === 'streamer');
          if (streamerHere && stateRef.current === 'waiting') { setState('connecting'); requestJoin(); }
        },
      );
      if (cancelled) return;
      requestJoin();
      retry = setInterval(requestJoin, 6000);
    })();

    return () => {
      cancelled = true;
      if (retry) clearInterval(retry);
      try { pcRef.current?.close(); } catch { /* noop */ }
      channelRef.current?.close();
    };
  }, [event]);

  return (
    <section aria-label="Watch through the Viewport" className="w-full">
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#3a2f1a] bg-black" style={{ aspectRatio: '16 / 9', ...persephoneWrapStyle(state === 'watching' ? 'viewport-frame' : 'viewport-waiting') }}>
        <video ref={videoRef} autoPlay playsInline controls={state === 'watching'} className="h-full w-full object-contain" />
        {state !== 'watching' && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-base text-[#e8d9b0]">
            {viewerStateCopy(state, event)}
          </p>
        )}
        {state === 'watching' && (
          <p className="absolute left-3 top-3 rounded-full bg-[#7a1010] px-3 py-1 text-xs font-black uppercase tracking-widest text-white">Live</p>
        )}
      </div>
      <p className="mt-3 text-sm text-[#a89a78]">{VIEWPORT_PLAIN}</p>
      {state === 'watching' && (
        <p className="mt-1 text-xs text-[#8a7f66]">No sound? Tap the video and turn it up — phones start muted sometimes.</p>
      )}
    </section>
  );
}
