'use client';
// components/social/HoloCalls.jsx — Merlin Dec 21 2026: holo calls
// as a tab inside the Messages function. While a call is live, a
// mini hologram of the other user floats in the left column below
// the character orb, above NEXUS (Merlin's red circle): face
// orb-button size inside
// an orb, free-floating, with mic / speaker / Bluetooth controls.
// Peer-to-peer WebRTC over the Phone Home mesh table (sgc_messages)
// with holo_* types — real-number calling stays Phone Home/Twilio.
// Call voice is a function, not a world sound: the remote element
// carries data-keep-sound so the world-sound mute never touches it.
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { fetchFriends, sendFriendRequest } from '@/lib/friends';
import {
  COPY_FEEDBACK_MS, REFERRAL_NOTE, parsePastedCode, referralLink, referralRowState,
} from '@/lib/social/holo-share';
import {
  HOLO_TYPES, HOLO_ORB, HOLO_CONTROLS, holoReducer,
  bluetoothOutput, outputDevices, canRouteOutput, outputStatus, isBluetoothDevice,
} from '@/lib/social/holo-call';

const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

export default function HoloCalls({ panelVisible }) {
  const [state, dispatch] = useReducer(holoReducer, 'idle');
  const [me, setMe] = useState(null);
  const [friends, setFriends] = useState([]);
  const [peer, setPeer] = useState(null); // {id,name,avatar}
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [micMuted, setMicMuted] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [devices, setDevices] = useState([]);
  const [sinkId, setSinkId] = useState('');
  const [token, setToken] = useState('');
  const [copied, setCopied] = useState(''); // 'code' | 'referral' | ''
  const [referral, setReferral] = useState({ code: null, link: null, loading: false, error: '', busy: false });
  const copyTimerRef = useRef(null);
  const pcRef = useRef(null);
  const localRef = useRef(null);
  const remoteElRef = useRef(null);
  const pendingOfferRef = useRef(null);
  const peerRef = useRef(null);
  const stateRef = useRef('idle');
  stateRef.current = state;
  peerRef.current = peer;

  const send = useCallback(async (to, type, content) => {
    if (!me || !to) return;
    try {
      await supabase.from('sgc_messages').insert({
        sender_id: me.id, recipient_identifier: to,
        content: typeof content === 'string' ? content : JSON.stringify(content),
        message_type: type,
      });
    } catch { /* mesh offline: caller sees no connect, honest note below */ }
  }, [me]);

  const cleanup = useCallback(() => {
    try { localRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* done */ }
    localRef.current = null;
    try { pcRef.current?.close(); } catch { /* done */ }
    pcRef.current = null;
    pendingOfferRef.current = null;
    if (remoteElRef.current) remoteElRef.current.srcObject = null;
    setHasVideo(false);
    setMicMuted(false);
  }, []);

  const endCall = useCallback((tellPeer = true) => {
    if (tellPeer && peerRef.current?.id) send(peerRef.current.id, HOLO_TYPES.hangup, 'bye');
    cleanup();
    setPeer(null);
    dispatch({ type: 'end' });
  }, [cleanup, send]);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      setDevices(await navigator.mediaDevices.enumerateDevices());
    } catch { /* labels stay hidden until permission */ }
  }, []);

  const makePc = useCallback((peerId) => {
    const pc = new RTCPeerConnection(ICE);
    pcRef.current = pc;
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      if (remoteElRef.current && stream) {
        remoteElRef.current.srcObject = stream;
        remoteElRef.current.play?.().catch(() => {});
      }
      if (stream?.getVideoTracks().length) setHasVideo(true);
      dispatch({ type: 'connected' });
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) send(peerId, HOLO_TYPES.candidate, e.candidate);
    };
    pc.onconnectionstatechange = () => {
      if (['failed', 'disconnected', 'closed'].includes(pc.connectionState) && stateRef.current !== 'idle') {
        setNote('Call dropped — connection lost.');
        endCall(false);
      }
    };
    return pc;
  }, [endCall, send]);

  const getLocal = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      localRef.current = stream;
      return stream;
    } catch {
      // Camera refused/blocked: voice-only holo, said plainly.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localRef.current = stream;
      setNote('Camera off — voice-only holo call.');
      return stream;
    }
  }, []);

  const startCall = useCallback(async (target) => {
    if (!me) { setNote('Sign in first.'); return; }
    if (!target?.id) { setNote('Pick a friend or paste their Olympus code.'); return; }
    if (stateRef.current !== 'idle') return;
    setNote('');
    setPeer(target);
    dispatch({ type: 'call' });
    try {
      const stream = await getLocal();
      const pc = makePc(target.id);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await send(target.id, HOLO_TYPES.offer, offer);
      setNote('Calling — they need Olympus open to answer.');
      refreshDevices();
    } catch {
      setNote('Microphone blocked or call failed — check permission and try again.');
      cleanup(); setPeer(null); dispatch({ type: 'end' });
    }
  }, [cleanup, getLocal, makePc, me, refreshDevices, send]);

  const acceptCall = useCallback(async () => {
    const pending = pendingOfferRef.current;
    if (!pending || !me) return;
    dispatch({ type: 'accept' });
    try {
      const stream = await getLocal();
      const pc = makePc(pending.from);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(pending.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await send(pending.from, HOLO_TYPES.answer, answer);
      pendingOfferRef.current = null;
      refreshDevices();
    } catch {
      setNote('Could not answer — microphone/camera permission?');
      endCall(true);
    }
  }, [endCall, getLocal, makePc, me, refreshDevices, send]);

  // Session + friends for the tab.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!alive || !session) return;
        setMe(session.user);
        setToken(session.access_token || '');
        const f = await fetchFriends(session.access_token).catch(() => ({ friends: [] }));
        if (alive) setFriends(f.friends || []);
      } catch { /* signed out: tab says so */ }
    })();
    refreshDevices();
    const onChange = () => refreshDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', onChange);
    return () => {
      alive = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', onChange);
    };
  }, [refreshDevices]);

  // Signaling: incoming holo offers wait for a tap — never auto-answer.
  useEffect(() => {
    if (!me) return undefined;
    const channel = supabase
      .channel(`holo_calls_${me.id}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sgc_messages', filter: `recipient_identifier=eq.${me.id}` },
        async (payload) => {
          const msg = payload.new;
          try {
            if (msg.message_type === HOLO_TYPES.offer) {
              if (stateRef.current !== 'idle') {
                send(msg.sender_id, HOLO_TYPES.hangup, 'busy');
                return;
              }
              pendingOfferRef.current = { from: msg.sender_id, offer: JSON.parse(msg.content) };
              let name = 'Olympus user'; let avatar = null;
              try {
                const { data } = await supabase.from('user_profiles')
                  .select('username,display_name,avatar_url,type').eq('user_id', msg.sender_id);
                const p = (data || []).find((x) => x.type === 'personal') || (data || [])[0];
                if (p) { name = p.display_name || p.username || name; avatar = p.avatar_url || null; }
              } catch { /* label stays generic */ }
              setPeer({ id: msg.sender_id, name, avatar });
              setNote('');
              dispatch({ type: 'incoming' });
            } else if (msg.message_type === HOLO_TYPES.answer && pcRef.current) {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.content)));
              dispatch({ type: 'connected' });
            } else if (msg.message_type === HOLO_TYPES.candidate && pcRef.current) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(JSON.parse(msg.content)));
            } else if (msg.message_type === HOLO_TYPES.hangup) {
              if (stateRef.current !== 'idle') setNote('Call ended.');
              cleanup(); setPeer(null); dispatch({ type: 'end' });
            }
          } catch { /* malformed signal: ignore, never crash the layer */ }
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [cleanup, me, send]);

  // Referral link for the share row: existing affiliate system —
  // overview returns the user's own code/link if they have one.
  useEffect(() => {
    if (!panelVisible || !token || referral.code || referral.loading) return;
    let alive = true;
    setReferral((r) => ({ ...r, loading: true, error: '' }));
    fetch('/api/affiliates/overview', { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (!d?.ok) throw new Error(d?.error || 'Could not load your referral link.');
        setReferral({ code: d.code || null, link: d.link || referralLink(window.location.origin, d.code), loading: false, error: '', busy: false });
      })
      .catch((e) => { if (alive) setReferral((r) => ({ ...r, loading: false, error: e?.message || 'Could not load your referral link.' })); });
    return () => { alive = false; };
  }, [panelVisible, token, referral.code, referral.loading]);

  const copyText = useCallback(async (which, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch { /* select-all fallback stays */ }
      document.body.removeChild(ta);
    }
    setCopied(which);
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(''), COPY_FEEDBACK_MS);
  }, []);

  const createReferral = useCallback(async () => {
    if (!token) { setNote('Sign in first.'); return; }
    setReferral((r) => ({ ...r, busy: true, error: '' }));
    try {
      const res = await fetch('/api/affiliates/code', {
        method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Could not create your referral link.');
      const code = d.code || null;
      const link = d.link || referralLink(window.location.origin, code);
      setReferral({ code, link, loading: false, error: '', busy: false });
      if (link) copyText('referral', link);
    } catch (e) {
      setReferral((r) => ({ ...r, busy: false, error: e?.message || 'Could not create your referral link.' }));
    }
  }, [copyText, token]);

  const addByCode = useCallback(async () => {
    const parsed = parsePastedCode(code);
    if (!parsed.ok) { setNote(parsed.reason); return; }
    if (me && parsed.id === me.id) { setNote('That is your own code.'); return; }
    if (!token) { setNote('Sign in first.'); return; }
    try {
      await sendFriendRequest(token, parsed.id);
      setNote('Friend request sent ✓');
    } catch (e) { setNote(e?.message || 'Could not send that friend request.'); }
  }, [code, me, token]);

  const callByCode = useCallback(() => {
    const parsed = parsePastedCode(code);
    if (!parsed.ok) { setNote(parsed.reason); return; }
    if (me && parsed.id === me.id) { setNote('That is your own code.'); return; }
    startCall({ id: parsed.id, name: 'Olympus user' });
  }, [code, me, startCall]);

  // Leaving the page ends the call cleanly.
  useEffect(() => () => { cleanup(); }, [cleanup]);

  const toggleMic = () => {
    const next = !micMuted;
    localRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
    setMicMuted(next);
  };

  const bt = bluetoothOutput(devices);
  const routable = canRouteOutput(remoteElRef.current);
  const out = outputStatus({ devices, sinkId, routable });
  const cycleOutput = async () => {
    const outs = outputDevices(devices);
    if (!routable) {
      setNote(bt
        ? `${bt.label || 'Bluetooth'} is connected — this phone routes call audio itself (speaker/Bluetooth in the phone's own controls).`
        : 'This phone routes call audio itself — speaker/Bluetooth live in the phone\'s own controls.');
      return;
    }
    // Cycle: default speaker -> each output (Bluetooth included) -> default.
    const ids = ['', ...outs.map((d) => d.deviceId)];
    const next = ids[(ids.indexOf(sinkId) + 1) % ids.length];
    try {
      await remoteElRef.current.setSinkId(next);
      setSinkId(next);
      const d = outs.find((x) => x.deviceId === next);
      setNote(next ? `Call audio: ${d?.label || 'output'}${isBluetoothDevice(d) ? ' (Bluetooth)' : ''}` : 'Call audio: speaker.');
    } catch {
      setNote('Could not switch output on this device.');
    }
  };

  const live = state !== 'idle';
  const peerName = peer?.name || 'Olympus user';

  return (
    <>
      {/* Mini hologram: free-floating orb in the left column below
          the character orb, above NEXUS (Merlin's red circle),
          orb-button size, aligned with the column. */}
      {live && (
        <div className="fixed z-[94]" style={{ left: HOLO_ORB.left, top: `calc(env(safe-area-inset-top, 0px) + ${HOLO_ORB.top}px)`, width: HOLO_ORB.size }}
          role="status" aria-label={`Holo call with ${peerName}, ${state}`}>
          <div className={`relative rounded-full overflow-hidden border-2 ${state === 'incoming' ? 'border-emerald-300 animate-pulse' : 'border-cyan-300/80'} shadow-[0_0_24px_rgba(34,211,238,0.55)] bg-cyan-950/70`}
            style={{ width: HOLO_ORB.size, height: HOLO_ORB.size }}>
            <video ref={remoteElRef} autoPlay playsInline data-keep-sound="call"
              className={`absolute inset-0 w-full h-full object-cover ${hasVideo ? '' : 'opacity-0'}`}
              style={{ filter: 'saturate(0.6) hue-rotate(160deg) brightness(1.15)' }} />
            {!hasVideo && (peer?.avatar
              ? <img src={peer.avatar} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" style={{ filter: 'saturate(0.6) hue-rotate(160deg)' }} />
              : <span className="absolute inset-0 flex items-center justify-center text-xl font-black text-cyan-100">{peerName.slice(0, 1)}</span>)}
            {/* Hologram scanlines + tint, never over the controls. */}
            <span aria-hidden="true" className="absolute inset-0 pointer-events-none"
              style={{ background: 'repeating-linear-gradient(0deg, rgba(34,211,238,0.16) 0 1px, transparent 1px 3px)' }} />
          </div>
          <p className="mt-1 text-center text-[9px] font-bold text-cyan-100 leading-tight line-clamp-2">
            {state === 'incoming' ? `${peerName} calling` : state === 'calling' ? `Calling ${peerName}` : peerName}
          </p>
          {/* Voice controls in a row beside the hologram orb. */}
          <div className="absolute flex flex-row items-center" style={{ gap: HOLO_CONTROLS.gap, left: HOLO_ORB.size + 10, top: (HOLO_ORB.size - HOLO_CONTROLS.size) / 2 }}>
            {state === 'incoming' ? (
              <>
                <button type="button" onClick={acceptCall} aria-label={`Answer holo call from ${peerName}`}
                  className="rounded-full bg-emerald-400/90 text-emerald-950 text-[10px] font-black"
                  style={{ width: HOLO_CONTROLS.size, height: HOLO_CONTROLS.size }}>Answer</button>
                <button type="button" onClick={() => endCall(true)} aria-label="Decline holo call"
                  className="rounded-full border border-rose-400/70 bg-zinc-950/85 text-rose-200 text-[10px] font-bold"
                  style={{ width: HOLO_CONTROLS.size, height: HOLO_CONTROLS.size }}>Decline</button>
              </>
            ) : (
              <>
                <button type="button" onClick={toggleMic} aria-pressed={micMuted}
                  aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`rounded-full border text-[9px] font-bold ${micMuted ? 'border-rose-400/80 bg-rose-950/85 text-rose-200' : 'border-cyan-300/60 bg-zinc-950/85 text-cyan-100'}`}
                  style={{ width: HOLO_CONTROLS.size, height: HOLO_CONTROLS.size }}>
                  {micMuted ? 'Muted' : 'Mic'}
                </button>
                <button type="button" onClick={cycleOutput}
                  aria-label={`Call audio output: ${out.label}. Tap to switch speaker or Bluetooth`}
                  className="rounded-full border border-cyan-300/60 bg-zinc-950/85 text-cyan-100 text-[8px] font-bold px-0.5"
                  style={{ width: HOLO_CONTROLS.size, height: HOLO_CONTROLS.size }}>
                  {out.kind === 'bluetooth' ? 'BT' : 'Speaker'}
                </button>
                <button type="button" onClick={() => endCall(true)} aria-label="End holo call"
                  className="rounded-full border border-rose-400/70 bg-zinc-950/85 text-rose-200 text-[10px] font-bold"
                  style={{ width: HOLO_CONTROLS.size, height: HOLO_CONTROLS.size }}>End</button>
              </>
            )}
          </div>
          {(bt || out.kind === 'bluetooth') && (
            <p className="mt-1 text-center text-[8px] text-cyan-200/90 leading-tight">
              {out.kind === 'bluetooth' ? out.label : `${bt.label || 'Bluetooth'} connected`}
            </p>
          )}
        </div>
      )}

      {/* Holo tab inside Messages. */}
      {panelVisible && (
        <section aria-label="Holo calls"
          className="fixed right-3 z-[97] w-[min(24rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-cyan-300/30 bg-zinc-950/95 backdrop-blur-xl shadow-2xl px-4 py-3"
          style={{ top: 'calc(max(0.75rem, env(safe-area-inset-top)) + 4.75rem)', maxHeight: 'calc(78dvh - 4.75rem)' }}>
          <p className="text-sm font-bold text-white">Holo calls</p>
          <p className="text-xs text-neutral-300 mt-0.5">
            Face-to-face hologram orb, Olympus to Olympus. They need Olympus open to answer.
            Real phone numbers stay in Phone Home.
          </p>
          {!me && <p className="text-xs text-amber-200 mt-2">Sign in to make holo calls.</p>}
          {note && <p role="status" className="text-xs text-amber-200 mt-2">{note}</p>}
          {live && (
            <p className="text-xs text-emerald-300 mt-2">
              {state === 'incoming' ? `${peerName} is calling — answer on the hologram orb.` : `In holo call with ${peerName} — controls ride beside the hologram orb.`}
            </p>
          )}
          {me && (
            <>
              <p className="text-[11px] text-zinc-400 mt-3">Your holo code — share it to be reached:</p>
              <div className="flex items-center gap-2 mt-1">
                <p className="flex-1 min-w-0 text-[11px] text-zinc-200 break-all select-all">{me.id}</p>
                <button type="button" onClick={() => copyText('code', me.id)}
                  aria-label="Copy your holo code"
                  className={`w-14 h-14 shrink-0 rounded-full text-[10px] font-black ${copied === 'code' ? 'bg-emerald-400/90 text-emerald-950' : 'border border-cyan-300/60 text-cyan-100'}`}>
                  {copied === 'code' ? 'Copied ✓' : 'Copy code'}
                </button>
              </div>
              <p className="text-[11px] text-zinc-400 mt-3">Your referral link — invite people to Olympus:</p>
              {referralRowState({ signedIn: !!me, code: referral.code, loading: referral.loading, error: referral.error }) === 'ready' ? (
                <div className="flex items-center gap-2 mt-1">
                  <p className="flex-1 min-w-0 text-[11px] text-zinc-200 break-all select-all">{referral.link}</p>
                  <button type="button" onClick={() => copyText('referral', referral.link)}
                    aria-label="Copy your referral link"
                    className={`w-14 h-14 shrink-0 rounded-full text-[10px] font-black ${copied === 'referral' ? 'bg-emerald-400/90 text-emerald-950' : 'border border-cyan-300/60 text-cyan-100'}`}>
                    {copied === 'referral' ? 'Copied ✓' : 'Copy link'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <p className="flex-1 min-w-0 text-[11px] text-zinc-300">
                    {referral.loading ? 'Loading your referral link…'
                      : referral.error ? referral.error
                      : 'No referral link yet — create one and it copies straight away.'}
                  </p>
                  {!referral.loading && (
                    <button type="button" disabled={referral.busy} onClick={createReferral}
                      aria-label="Create and copy your referral link"
                      className="w-14 h-14 shrink-0 rounded-full bg-cyan-400/90 text-cyan-950 text-[10px] font-black disabled:opacity-40">
                      {referral.busy ? '…' : 'Get link'}
                    </button>
                  )}
                </div>
              )}
              <p className="text-[11px] text-zinc-500 mt-1">{REFERRAL_NOTE}</p>
              <p className="text-[11px] text-zinc-400 mt-3">Paste their code to call or add them:</p>
              <div className="flex items-center gap-2 mt-1">
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Their Olympus code"
                  aria-label="Their Olympus code"
                  className="flex-1 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500" />
                <button type="button" disabled={live} onClick={callByCode}
                  aria-label="Holo call the pasted code"
                  className="w-14 h-14 shrink-0 rounded-full bg-cyan-400/90 text-cyan-950 text-[10px] font-black disabled:opacity-40">
                  Holo call
                </button>
                <button type="button" onClick={addByCode}
                  aria-label="Add friend from the pasted code"
                  className="w-14 h-14 shrink-0 rounded-full border border-emerald-300/60 text-emerald-100 text-[10px] font-black">
                  + Add
                </button>
              </div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 mt-4">Friends</p>
              {friends.length === 0
                ? <p className="text-xs text-neutral-400 mt-1">No friends yet — add friends from a player card, or paste a code above.</p>
                : friends.map((f) => (
                  <div key={f.user_id} className="flex items-center gap-2 rounded-xl bg-zinc-900/60 px-3 py-2 mt-1">
                    {f.avatar_url
                      ? <img src={f.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
                      : <span className="w-9 h-9 rounded-full bg-cyan-900/60 flex items-center justify-center font-black text-cyan-100">{(f.display_name || f.username || '?').slice(0, 1)}</span>}
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-bold text-white truncate">{f.display_name || f.username || 'Friend'}</span>
                      <span className="block text-[11px] text-zinc-400">{f.online ? `Online${f.realm ? ` · ${f.realm}` : ''}` : 'Offline'}</span>
                    </span>
                    <button type="button" disabled={live}
                      onClick={() => startCall({ id: f.user_id, name: f.display_name || f.username || 'Friend', avatar: f.avatar_url || null })}
                      className="w-14 h-14 shrink-0 rounded-full border border-cyan-300/60 text-cyan-100 text-[10px] font-bold disabled:opacity-40">
                      Holo call
                    </button>
                  </div>
                ))}
            </>
          )}
        </section>
      )}
    </>
  );
}
