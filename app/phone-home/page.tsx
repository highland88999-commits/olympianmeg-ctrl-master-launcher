'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Device } from '@twilio/voice-sdk';
import { Phone, PhoneOff, MessageSquare, Radio, Video, Delete, Footprints, Users, X, Copy, Check } from 'lucide-react';
import {
  todayKey, clampSteps, totalSteps, findTodayEntry,
  mergeQueueEntry, readQueue, writeQueue,
  type StepRow, type QueuedStepEntry,
} from '@/lib/phone-home/steps';
import TravelAdvisoryBanner from './advisory-banner';
import ContactsTab from './contacts-tab';
import { HermesBackdrop, HermesLoader, useAmbience } from '@/components/hermes-ui/HermesUi';
import { phoneHomeWrapStyle, phoneHomeWrapAccent } from '@/lib/phone-home/wraps';
import { PhoneIcon, VideoIcon, SendIcon, StepsIcon, ChatIcon } from '@/lib/hermes-icons';

export default function GlassCommsApp() {
  const router = useRouter();

  const [currentPage, setCurrentPage] = useState<number>(2);
  const [session, setSession] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);
  // Set when the database connection is missing (no env vars). The mesh,
  // WebRTC signaling, and texting all run on the database — without it the
  // app shows an honest banner instead of a raw error screen.

  const [dialString, setDialString] = useState('');
  const [twilioDevice, setTwilioDevice] = useState<Device | null>(null);
  const [twilioCall, setTwilioCall] = useState<any>(null);

  const [roomCode, setRoomCode] = useState('');
  const [inCall, setInCall] = useState(false);
  const localStream = useRef<MediaStream | null>(null);
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const [videoRoomCode, setVideoRoomCode] = useState('');
  const [inVideoCall, setInVideoCall] = useState(false);
  const localVideoStream = useRef<MediaStream | null>(null);
  const videoPeerConnection = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const ICE_SERVERS = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  };

  const [messages, setMessages] = useState<{ id?: string; sender: string; text: string }[]>([]);
  const [meshStatus, setMeshStatus] = useState<string>('CONNECTING');
  // Merchant ambience: the existing background video, a still poster,
  // or off. Persisted; reduced-motion users start on the still.
  const [ambience, cycleAmbience] = useAmbience('phone-home-bg', 'video');
  const [textPeer, setTextPeer] = useState('');
  const [draft, setDraft] = useState('');

  // Steps counter: typed entry, or browser motion counting while
  // this page is open (no Health app access).
  const [stepInput, setStepInput] = useState('');
  const [todaySteps, setTodaySteps] = useState<number | null>(null);
  const [yourTotal, setYourTotal] = useState<number | null>(null);
  const [globalTotal, setGlobalTotal] = useState<number | null>(null);
  const [globalWalkers, setGlobalWalkers] = useState<number | null>(null);
  const [stepsQueued, setStepsQueued] = useState(0);
  const [stepsBusy, setStepsBusy] = useState(false);
  const [stepsNote, setStepsNote] = useState('');
  const [countingSteps, setCountingSteps] = useState(false);
  const motionHandlerRef = useRef<((e: DeviceMotionEvent) => void) | null>(null);
  const [dialerNote, setDialerNote] = useState('Checking real-number calling…');
  const [peerNote, setPeerNote] = useState('');
  const [textNote, setTextNote] = useState('');
  const [copied, setCopied] = useState(false);


  useEffect(() => {
    let messageChannel: any;
    let subscription: { unsubscribe: () => void } | undefined;

    const initialize = async () => {
      let session;
      try {
        ({ data: { session } } = await supabase.auth.getSession());
      } catch {
        // No database connection — honest banner instead of a crash.
        setCloudOffline(true);
        return;
      }

      if (!session) {
        return router.push('/');
      }

      setSession(session);
      setMounted(true);

      try {
        const res = await fetch('/api/token', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const data = await res.json();
        if (!data.token) throw new Error('no calling token');
        const device = new Device(data.token, { codecPreferences: ['opus', 'pcmu'] as any[] });
        await device.register();
        setTwilioDevice(device);
        setDialerNote('Real-number calling is ready.');
      } catch (error) {
        setDialerNote('Real-number calling is not set up yet — peer Audio, Video and Text still work.');
      }

      messageChannel = supabase
        .channel('sgc_mesh_network')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'sgc_messages', filter: `recipient_identifier=eq.${session.user.id}` },
          async (payload) => {
            const msg = payload.new;

            if (msg.message_type === 'sms') {
              setMessages((prev) => [...prev, { id: msg.id, sender: 'Peer', text: msg.content }]);
            } else if (msg.message_type === 'webrtc_offer') {
              const pc = new RTCPeerConnection(ICE_SERVERS);
              peerConnection.current = pc;
              pc.ontrack = (e) => { if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0]; };
              pc.onicecandidate = async (e) => {
                if (e.candidate) await supabase.from('sgc_messages').insert({
                  sender_id: session.user.id, recipient_identifier: msg.sender_id, content: JSON.stringify(e.candidate), message_type: 'webrtc_candidate'
                });
              };
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              localStream.current = stream;
              stream.getTracks().forEach((track) => pc.addTrack(track, stream));
              await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.content)));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await supabase.from('sgc_messages').insert({
                sender_id: session.user.id, recipient_identifier: msg.sender_id, content: JSON.stringify(answer), message_type: 'webrtc_answer'
              });
              setRoomCode(msg.sender_id);
              setInCall(true);
            } else if (msg.message_type === 'webrtc_answer' && peerConnection.current) {
              await peerConnection.current.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.content)));
            } else if (msg.message_type === 'webrtc_candidate' && peerConnection.current) {
              await peerConnection.current.addIceCandidate(new RTCIceCandidate(JSON.parse(msg.content)));
            } else if (msg.message_type === 'webrtc_video_offer') {
              const pc = new RTCPeerConnection(ICE_SERVERS);
              videoPeerConnection.current = pc;
              pc.ontrack = (e) => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]; };
              pc.onicecandidate = async (e) => {
                if (e.candidate) await supabase.from('sgc_messages').insert({
                  sender_id: session.user.id, recipient_identifier: msg.sender_id, content: JSON.stringify(e.candidate), message_type: 'webrtc_video_candidate'
                });
              };
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
              localVideoStream.current = stream;
              if (localVideoRef.current) localVideoRef.current.srcObject = stream;
              stream.getTracks().forEach((track) => pc.addTrack(track, stream));
              await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.content)));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await supabase.from('sgc_messages').insert({
                sender_id: session.user.id, recipient_identifier: msg.sender_id, content: JSON.stringify(answer), message_type: 'webrtc_video_answer'
              });
              setVideoRoomCode(msg.sender_id);
              setInVideoCall(true);
            } else if (msg.message_type === 'webrtc_video_answer' && videoPeerConnection.current) {
              await videoPeerConnection.current.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.content)));
            } else if (msg.message_type === 'webrtc_video_candidate' && videoPeerConnection.current) {
              await videoPeerConnection.current.addIceCandidate(new RTCIceCandidate(JSON.parse(msg.content)));
            }
          }
        )
        .subscribe((status: string) => {
          setMeshStatus(status);
        });
    };

    initialize();

    try {
      ({ data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session) router.push('/');
        else setSession(session);
      }));
    } catch {
      setCloudOffline(true);
    }

    return () => {
      if (subscription) subscription.unsubscribe();
      if (messageChannel) supabase.removeChannel(messageChannel);
      if (twilioDevice) twilioDevice.destroy();
    };
  }, [router]);

  const toggleCall = async () => {
    if (!inCall) {
      if (!roomCode) {
        setPeerNote('Paste the other person\'s Phone Home code first.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        localStream.current = stream;

        const pc = new RTCPeerConnection(ICE_SERVERS);
        peerConnection.current = pc;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (e) => { if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0]; };
        pc.onicecandidate = async (e) => {
          if (e.candidate && session) {
            await supabase.from('sgc_messages').insert({
              sender_id: session.user.id, recipient_identifier: roomCode, content: JSON.stringify(e.candidate), message_type: 'webrtc_candidate'
            });
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (session) {
          await supabase.from('sgc_messages').insert({
            sender_id: session.user.id, recipient_identifier: roomCode, content: JSON.stringify(offer), message_type: 'webrtc_offer'
          });
        }
        setInCall(true);
      } catch (e) {
        setPeerNote('Microphone blocked or call failed — check permission and try again.');
      }
    } else {
      localStream.current?.getTracks().forEach((track) => track.stop());
      peerConnection.current?.close();
      peerConnection.current = null;
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
      setInCall(false);
    }
  };

  const sendText = async () => {
    const text = draft.trim();
    if (!text || !textPeer.trim() || !session) return;
    setDraft('');
    setTextNote('');
    try {
      const { error } = await supabase.from('sgc_messages').insert({
        sender_id: session.user.id,
        recipient_identifier: textPeer.trim(),
        content: text,
        message_type: 'sms',
      });
      if (error) throw error;
      setMessages((prev) => [...prev, { sender: 'You', text }]);
    } catch {
      setTextNote('Text did not send — check the code and your connection.');
      setDraft(text);
    }
  };

  // --- Step counter -------------------------------------------------------
  // Supabase-first; when the database is unreachable, entries queue in
  // localStorage and sync on the next successful load. The global total
  // comes from the global_step_totals view — sums only, universal by design.

  const refreshSteps = async (userId: string) => {
    // 1. Drain any entries saved on this device while offline.
    let queue = readQueue(localStorage);
    if (queue.length > 0) {
      try {
        for (const q of queue) {
          await supabase.from('user_steps').upsert(
            { user_id: q.user_id, step_date: q.step_date, steps: q.steps, updated_at: new Date().toISOString() },
            { onConflict: 'user_id,step_date' }
          );
        }
        writeQueue(localStorage, []);
        queue = [];
      } catch {
        // Still offline — keep the queue; the honest "saved on this device"
        // state below covers it.
      }
    }
    setStepsQueued(queue.length);

    // 2. Load totals.
    try {
      const { data: rows, error } = await supabase
        .from('user_steps')
        .select('user_id,step_date,steps')
        .eq('user_id', userId);
      if (error) throw error;
      const list = (rows ?? []) as StepRow[];
      const today = findTodayEntry(list, todayKey());
      setTodaySteps(today ? today.steps : null);
      setYourTotal(totalSteps(list));

      const { data: g, error: gerr } = await supabase
        .from('global_step_totals')
        .select('total_steps,walkers')
        .single();
      if (gerr) throw gerr;
      setGlobalTotal(Number(g?.total_steps) || 0);
      setGlobalWalkers(Number(g?.walkers) || 0);
      setStepsNote(
        queue.length > 0
          ? `Saved on this device — ${queue.length} ${queue.length === 1 ? 'entry' : 'entries'} will sync when the connection returns.`
          : ''
      );
    } catch {
      setStepsNote(
        queue.length > 0
          ? `Saved on this device — ${queue.length} ${queue.length === 1 ? 'entry' : 'entries'} will sync when the connection returns.`
          : 'Step totals are offline right now — check your connection.'
      );
    }
  };

  // Browser step counting: DeviceMotion peaks while this page is
  // open, added straight into the steps input. iOS needs the motion
  // permission asked from the tap itself. No Health app access —
  // the count is only as good as the phone in your hand.
  const stopStepCounting = () => {
    if (motionHandlerRef.current) {
      window.removeEventListener('devicemotion', motionHandlerRef.current);
      motionHandlerRef.current = null;
    }
    setCountingSteps(false);
  };
  const toggleStepCounting = async () => {
    if (countingSteps) { stopStepCounting(); return; }
    try {
      const DME = window.DeviceMotionEvent as any;
      if (!DME) { setStepsNote('This browser has no motion sensor access — type your steps instead.'); return; }
      if (typeof DME.requestPermission === 'function') {
        const grant = await DME.requestPermission();
        if (grant !== 'granted') { setStepsNote('Motion permission was not granted — type your steps instead.'); return; }
      }
    } catch {
      setStepsNote('Motion permission was not granted — type your steps instead.');
      return;
    }
    let armed = true;
    let lastStepAt = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
      const now = Date.now();
      // A step is a peak: magnitude surges past ~11.5 m/s^2 (rest is
      // ~9.81), then must settle back under 10.5 before the next one
      // counts, at most one step per 300 ms.
      if (armed && mag > 11.5 && now - lastStepAt >= 300) {
        armed = false;
        lastStepAt = now;
        setStepInput((prev) => String((parseInt(prev, 10) || 0) + 1));
      } else if (mag < 10.5) {
        armed = true;
      }
    };
    motionHandlerRef.current = onMotion;
    window.addEventListener('devicemotion', onMotion);
    setCountingSteps(true);
    setStepsNote('Counting — walk with the phone in hand, then tap Stop and Log.');
  };
  useEffect(() => () => {
    if (motionHandlerRef.current) window.removeEventListener('devicemotion', motionHandlerRef.current);
  }, []);

  const logSteps = async () => {
    if (!session || stepsBusy) return;
    const steps = clampSteps(stepInput);
    if (steps === null) {
      setStepsNote('Enter a whole number of steps (0 or more).');
      return;
    }
    const entry: QueuedStepEntry = {
      user_id: session.user.id,
      step_date: todayKey(),
      steps,
      queuedAt: new Date().toISOString(),
    };
    setStepsBusy(true);
    try {
      const { error } = await supabase.from('user_steps').upsert(
        { user_id: entry.user_id, step_date: entry.step_date, steps: entry.steps, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,step_date' }
      );
      if (error) throw error;
      setStepInput('');
      setTodaySteps(steps);
      setStepsNote('');
      await refreshSteps(session.user.id);
    } catch {
      // Offline — queue honestly on this device, sync later.
      const queue = mergeQueueEntry(readQueue(localStorage), entry);
      writeQueue(localStorage, queue);
      setStepsQueued(queue.length);
      setStepInput('');
      setTodaySteps(steps);
      setStepsNote('Saved on this device — will sync when the connection returns.');
    }
    setStepsBusy(false);
  };

  useEffect(() => {
    if (session?.user?.id) {
      refreshSteps(session.user.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // --- Twilio PSTN call starter (shared by the dialer and contacts) -----------
  // Fills the dial string, jumps to the dialer page, and connects through
  // the existing device flow. If the device isn't registered yet, the number
  // stays in the dialer honestly — no fake call state.
  const startTwilioCall = async (to: string) => {
    const target = String(to ?? '').trim();
    if (!target) return;
    if (twilioCall) {
      // A call is already live — show it instead of dialing over it.
      setDialString(target);
      setCurrentPage(2);
      return;
    }
    setDialString(target);
    setCurrentPage(2);
    if (twilioDevice) {
      try {
        const call = await twilioDevice.connect({ params: { To: target } });
        setTwilioCall(call);
        setDialerNote('Calling…');
        call.on('disconnect', () => { setTwilioCall(null); setDialerNote('Call ended.'); });
      } catch {
        setDialerNote('Call failed — number kept in the dialer.');
      }
    } else {
      setDialerNote('Real-number calling is not set up yet — number kept here, nothing dialled.');
    }
  };

  const toggleVideoCall = async () => {
    if (!inVideoCall) {
      if (!videoRoomCode) {
        setPeerNote('Paste the other person\'s Phone Home code first.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        localVideoStream.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const pc = new RTCPeerConnection(ICE_SERVERS);
        videoPeerConnection.current = pc;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (e) => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]; };
        pc.onicecandidate = async (e) => {
          if (e.candidate && session) {
            await supabase.from('sgc_messages').insert({
              sender_id: session.user.id, recipient_identifier: videoRoomCode, content: JSON.stringify(e.candidate), message_type: 'webrtc_video_candidate'
            });
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (session) {
          await supabase.from('sgc_messages').insert({
            sender_id: session.user.id, recipient_identifier: videoRoomCode, content: JSON.stringify(offer), message_type: 'webrtc_video_offer'
          });
        }
        setInVideoCall(true);
      } catch (e) {
        setPeerNote('Camera/microphone blocked or call failed — check permission and try again.');
      }
    } else {
      localVideoStream.current?.getTracks().forEach((track) => track.stop());
      videoPeerConnection.current?.close();
      videoPeerConnection.current = null;
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      setInVideoCall(false);
    }
  };

  const BackgroundVideo = () => (
    <video
      autoPlay loop muted playsInline preload="metadata"
      poster="/images/phone-home/bg-still.webp"
      className="absolute top-0 left-0 w-full h-full object-cover z-0 pointer-events-none opacity-80"
    >
      <source src="/assets/phone-home/background.mp4" type="video/mp4" />
    </video>
  );

  if (cloudOffline) {
    return (
      <main className="min-h-dvh w-full flex flex-col items-center justify-center bg-black text-slate-300 px-6 text-center gap-4 select-none">
        <p className="text-sm tracking-[0.4em] uppercase text-slate-100">Phone Home</p>
        <p className="text-xs leading-relaxed max-w-sm text-slate-400">
          Cloud features are offline — this page needs the database connection.
          Audio, video, and text calling all run through the mesh, which can't
          connect until the database is set up.
        </p>
        <button onClick={() => router.push('/')} className="flex flex-col items-center gap-1"><span className="w-14 h-14 rounded-full border border-white/30 bg-[#0a1024] flex items-center justify-center"><X className="w-5 h-5" /></span><span className="text-[9px] uppercase tracking-widest">Exit</span></button>
      </main>
    );
  }

  if (!mounted || !session)
    return (
      <div className="w-screen h-dvh bg-black flex items-center justify-center">
        <HermesLoader label="Opening the mesh" />
      </div>
    );

  const PANELS = [
    { label: 'Audio', icon: Radio, wrap: 'audio-orb' },
    { label: 'Video', icon: Video, wrap: 'video-orb' },
    { label: 'Dial', icon: Phone, wrap: 'dial-orb' },
    { label: 'Text', icon: MessageSquare, wrap: 'text-orb' },
    { label: 'Steps', icon: Footprints, wrap: 'steps-plate' },
    { label: 'Contacts', icon: Users, wrap: 'contacts-orb' },
  ];
  const orb = (active: boolean, accent: string) =>
    `w-12 h-12 shrink-0 rounded-full border-2 flex items-center justify-center transition active:scale-95 ${active ? 'bg-[#16213f]' : 'bg-[#070d1f]'}`;
  const panelCls = 'w-full rounded-3xl border border-white/20 p-4 flex flex-col items-center gap-3 shadow-2xl';
  const inputCls = 'w-full bg-[#050914] border border-white/25 rounded-xl px-4 py-3 text-base text-center text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-200';
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(session.user.id); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setPeerNote('Copy blocked — long-press your code to copy it.'); }
  };
  const myCode = (
    <div className="w-full flex items-center gap-3 rounded-2xl border border-white/15 bg-[#050914] px-3 py-2">
      <div className="flex-1 min-w-0 text-left">
        <p className="text-[9px] uppercase tracking-widest text-slate-400">Your Phone Home code — share it to be reached</p>
        <p className="text-[11px] text-slate-200 truncate select-all">{session.user.id}</p>
      </div>
      <button onClick={copyCode} className="flex flex-col items-center gap-0.5 shrink-0" aria-label="Copy your code">
        <span className={orb(false, '#ffd97a')} style={{ borderColor: '#ffd97a' }}>{copied ? <Check className="w-5 h-5 text-emerald-300" /> : <Copy className="w-5 h-5 text-amber-200" />}</span>
        <span className="text-[8px] uppercase tracking-widest text-slate-300">{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );

  return (
    <main className="h-dvh w-full flex flex-col relative text-slate-200 select-none overflow-hidden bg-black">
      {ambience === 'video' ? (
        <video autoPlay loop muted playsInline preload="metadata" poster="/images/phone-home/bg-still.webp"
          className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none opacity-50">
          <source src="/assets/phone-home/background.mp4" type="video/mp4" />
        </video>
      ) : ambience === 'still' ? (
        <HermesBackdrop src="/images/phone-home/bg-still.webp" imgOpacity={0.45} zIndex={0} />
      ) : null}
      <div aria-hidden="true" className="absolute inset-0 z-[1] bg-black/55 pointer-events-none" />

      <div className="relative z-10 flex flex-col h-full w-full max-w-md mx-auto px-4 pt-3 pb-[132px]">
        {/* Header: Exit orb | title | Background orb — separate, never overlapping */}
        <header className="flex items-start justify-between gap-2 shrink-0">
          <button onClick={() => router.push('/')} className="flex flex-col items-center gap-1 w-16" aria-label="Exit Phone Home">
            <span className={orb(false, '#fb7185')} style={{ borderColor: '#fb7185' }}><X className="w-5 h-5 text-rose-200" /></span>
            <span className="text-[9px] uppercase tracking-widest">Exit</span>
          </button>
          <div className="flex-1 min-w-0 text-center pt-1">
            <h1 className="text-xl font-light tracking-[0.25em] uppercase text-slate-50">Phone Home</h1>
            <p className="text-[10px] uppercase tracking-widest mt-1">
              <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle ${meshStatus === 'SUBSCRIBED' ? 'bg-emerald-300' : 'bg-red-400'}`} />
              {meshStatus === 'SUBSCRIBED' ? 'Connected' : 'Connecting…'}
            </p>
          </div>
          <button onClick={() => (cycleAmbience as () => void)()} className="flex flex-col items-center gap-1 w-16" aria-label="Cycle background">
            <span className={orb(false, '#7dd3fc')} style={{ borderColor: '#7dd3fc' }}><Video className="w-5 h-5 text-sky-200" /></span>
            <span className="text-[9px] uppercase tracking-widest">{ambience === 'video' ? 'Video bg' : ambience === 'still' ? 'Still bg' : 'Bg off'}</span>
          </button>
        </header>

        {/* Advisory: own row, dismissible, in flow */}
        <TravelAdvisoryBanner />

        {/* ONE panel at a time, full width, scrolls inside itself */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3" key={currentPage}>
          {currentPage === 0 && (
            <section className={panelCls} style={phoneHomeWrapStyle('audio-plate')}>
              <Radio className="w-10 h-10 text-sky-200 stroke-1" />
              <div className="text-center">
                <h2 className="text-sm tracking-widest uppercase text-slate-50">Audio call</h2>
                <p className="text-[11px] text-slate-300 mt-1">Peer to peer — paste their code, tap Call. They must have Phone Home open.</p>
              </div>
              <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
              {myCode}
              <input type="text" placeholder="Their Phone Home code" value={roomCode} onChange={(e) => setRoomCode(e.target.value)} className={inputCls} />
              {peerNote && <p className="text-[11px] text-amber-200 text-center">{peerNote}</p>}
              <button onClick={toggleCall} className="flex flex-col items-center gap-1" aria-label={inCall ? 'End audio call' : 'Start audio call'}>
                <span className="w-16 h-16 rounded-full border-2 flex items-center justify-center bg-[#070d1f] active:scale-95 transition" style={{ borderColor: inCall ? '#f87171' : phoneHomeWrapAccent('audio-orb') }}>
                  {inCall ? <PhoneOff className="w-6 h-6 text-red-300" /> : <Phone className="w-6 h-6 text-sky-200" />}
                </span>
                <span className="text-[9px] uppercase tracking-widest">{inCall ? 'End call' : 'Call'}</span>
              </button>
              {inCall && <p className="text-[11px] text-emerald-300">In call — tap End call to hang up.</p>}
            </section>
          )}

          {currentPage === 1 && (
            <section className={panelCls} style={phoneHomeWrapStyle('video-plate')}>
              <div className="text-center">
                <h2 className="text-sm tracking-widest uppercase text-slate-50">Video call</h2>
                <p className="text-[11px] text-slate-300 mt-1">Peer to peer — paste their code, tap Call. They must have Phone Home open.</p>
              </div>
              <div className="relative w-full aspect-video bg-black rounded-2xl border border-white/20 overflow-hidden">
                {!inVideoCall && <Video className="w-8 h-8 text-slate-500 absolute inset-0 m-auto" />}
                <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
                <video ref={localVideoRef} autoPlay playsInline muted className="absolute bottom-2 right-2 w-20 aspect-video object-cover rounded-lg border border-white/30 bg-black" />
              </div>
              {myCode}
              <input type="text" placeholder="Their Phone Home code" value={videoRoomCode} onChange={(e) => setVideoRoomCode(e.target.value)} className={inputCls} />
              {peerNote && <p className="text-[11px] text-amber-200 text-center">{peerNote}</p>}
              <button onClick={toggleVideoCall} className="flex flex-col items-center gap-1" aria-label={inVideoCall ? 'End video call' : 'Start video call'}>
                <span className="w-16 h-16 rounded-full border-2 flex items-center justify-center bg-[#070d1f] active:scale-95 transition" style={{ borderColor: inVideoCall ? '#f87171' : phoneHomeWrapAccent('video-orb') }}>
                  {inVideoCall ? <PhoneOff className="w-6 h-6 text-red-300" /> : <Video className="w-6 h-6 text-violet-200" />}
                </span>
                <span className="text-[9px] uppercase tracking-widest">{inVideoCall ? 'End call' : 'Call'}</span>
              </button>
            </section>
          )}

          {currentPage === 2 && (
            <section className={panelCls} style={phoneHomeWrapStyle('dialer-plate')}>
              <div className="text-center w-full">
                <h2 className="text-sm tracking-widest uppercase text-slate-50">Dial a real number</h2>
                <p className="text-[11px] text-amber-200 mt-1">{dialerNote}</p>
                <p className="text-3xl font-extralight tracking-widest text-slate-50 mt-2 min-h-[40px] break-all">
                  {dialString || <span className="text-slate-500 text-xl">Enter number</span>}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px]">
                {[{ n: '1', l: '' }, { n: '2', l: 'ABC' }, { n: '3', l: 'DEF' }, { n: '4', l: 'GHI' }, { n: '5', l: 'JKL' }, { n: '6', l: 'MNO' }, { n: '7', l: 'PQRS' }, { n: '8', l: 'TUV' }, { n: '9', l: 'WXYZ' }, { n: '*', l: '' }, { n: '0', l: '+' }, { n: '#', l: '' }].map((btn) => (
                  <button key={btn.n} onClick={() => setDialString((prev) => (prev.length < 20 ? prev + btn.n : prev))}
                    className="w-[68px] h-[52px] mx-auto rounded-full border border-white/30 bg-[#070d1f] flex flex-col items-center justify-center active:scale-95 transition" aria-label={`Dial ${btn.n}`}>
                    <span className="text-lg font-light text-slate-50 leading-none">{btn.n}</span>
                    {btn.l && <span className="text-[7px] tracking-widest text-slate-400">{btn.l}</span>}
                  </button>
                ))}
              </div>
              <div className="flex items-start justify-center gap-8 w-full">
                <span className="w-16" aria-hidden="true" />
                <button onClick={async () => { if (twilioCall) { twilioCall.disconnect(); setTwilioCall(null); } else { await startTwilioCall(dialString); } }}
                  className="flex flex-col items-center gap-1" aria-label={twilioCall ? 'Hang up' : 'Call number'}>
                  <span className="w-16 h-16 rounded-full border-2 flex items-center justify-center bg-[#070d1f] active:scale-95 transition" style={{ borderColor: twilioCall ? '#f87171' : phoneHomeWrapAccent('dial-orb') }}>
                    {twilioCall ? <PhoneOff className="w-6 h-6 text-red-300" /> : <Phone className="w-6 h-6 text-amber-200" />}
                  </span>
                  <span className="text-[9px] uppercase tracking-widest">{twilioCall ? 'Hang up' : 'Call'}</span>
                </button>
                {dialString ? (
                  <button onClick={() => setDialString((prev) => prev.slice(0, -1))} className="flex flex-col items-center gap-1 w-16" aria-label="Delete last digit">
                    <span className={orb(false, '#94a3b8')} style={{ borderColor: '#94a3b8' }}><Delete className="w-5 h-5 text-slate-200" /></span>
                    <span className="text-[9px] uppercase tracking-widest">Delete</span>
                  </button>
                ) : <span className="w-16" aria-hidden="true" />}
              </div>
            </section>
          )}

          {currentPage === 3 && (
            <section className={`${panelCls} h-full`} style={phoneHomeWrapStyle('text-plate')}>
              <div className="text-center shrink-0">
                <h2 className="text-sm tracking-widest uppercase text-slate-50">Text</h2>
                <p className="text-[11px] text-slate-300 mt-1">Direct to another Phone Home code — not SMS.</p>
              </div>
              {myCode}
              <input type="text" placeholder="Their Phone Home code" value={textPeer} onChange={(e) => setTextPeer(e.target.value)} className={`${inputCls} shrink-0`} />
              <div className="flex-1 min-h-[80px] w-full overflow-y-auto flex flex-col gap-2">
                {messages.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center mt-6">No messages yet — texts from other Phone Home users appear here.</p>
                ) : messages.map((m, i) => (
                  <div key={m.id ?? `local-${i}`} className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2">
                    <span className="text-[9px] uppercase tracking-widest text-slate-400">{m.sender}</span>
                    <p className="text-sm text-slate-100 break-words mt-0.5">{m.text}</p>
                  </div>
                ))}
              </div>
              {textNote && <p className="text-[11px] text-amber-200 text-center shrink-0">{textNote}</p>}
              <div className="flex items-start gap-3 w-full shrink-0">
                <input type="text" placeholder="Write a message" value={draft} onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') sendText(); }}
                  className="flex-1 min-w-0 bg-[#050914] border border-white/25 rounded-xl px-4 py-3 text-base text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-200" />
                <button onClick={sendText} className="flex flex-col items-center gap-1 shrink-0" aria-label="Send text">
                  <span className={orb(false, phoneHomeWrapAccent('text-orb'))} style={{ borderColor: phoneHomeWrapAccent('text-orb') }}><MessageSquare className="w-5 h-5 text-emerald-200" /></span>
                  <span className="text-[9px] uppercase tracking-widest">Send</span>
                </button>
              </div>
            </section>
          )}

          {currentPage === 4 && (
            <section className={panelCls} style={phoneHomeWrapStyle('steps-plate')}>
              <Footprints className="w-10 h-10 text-amber-200 stroke-1" />
              <div className="text-center">
                <h2 className="text-sm tracking-widest uppercase text-slate-50">Steps</h2>
                <p className="text-[11px] text-slate-300 mt-1">Type steps, or tap Count and walk with phone in hand — browser counts motion, no Health app access.</p>
              </div>
              <div className="w-full grid grid-cols-3 gap-2 text-center">
                {[
                  { v: todaySteps, l: 'Today' },
                  { v: yourTotal, l: 'Your total' },
                  { v: globalTotal, l: 'Everyone' },
                ].map((s) => (
                  <div key={s.l} className="rounded-xl border border-white/15 bg-[#050914] px-2 py-3">
                    <p className="text-lg font-light text-slate-50 tabular-nums">{s.v === null ? '—' : s.v.toLocaleString()}</p>
                    <p className="text-[9px] uppercase tracking-widest text-slate-400 mt-1">{s.l}</p>
                  </div>
                ))}
              </div>
              {globalWalkers !== null && globalWalkers > 0 && (
                <p className="text-[11px] text-slate-400">{globalWalkers.toLocaleString()} {globalWalkers === 1 ? 'person' : 'people'} walking</p>
              )}
              <div className="flex items-start gap-3 w-full">
                <input type="number" min={0} step={1} inputMode="numeric" placeholder="Today's steps" value={stepInput}
                  onChange={(e) => setStepInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') logSteps(); }}
                  className="flex-1 min-w-0 bg-[#050914] border border-white/25 rounded-xl px-4 py-3 text-base text-center text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-200 tabular-nums" />
                <button onClick={logSteps} disabled={stepsBusy} className="flex flex-col items-center gap-1 shrink-0 disabled:opacity-50" aria-label="Log steps">
                  <span className={orb(false, '#fbbf24')} style={{ borderColor: '#fbbf24' }}><Footprints className="w-5 h-5 text-amber-200" /></span>
                  <span className="text-[9px] uppercase tracking-widest">{stepsBusy ? 'Saving' : 'Log'}</span>
                </button>
                <button onClick={toggleStepCounting} className="flex w-16 flex-col items-center gap-1 shrink-0" aria-label="Count my steps" aria-pressed={countingSteps}>
                  <span className={orb(countingSteps, '#34d399')} style={{ borderColor: '#34d399', boxShadow: countingSteps ? '0 0 14px #34d39966' : 'none' }}><Footprints className="w-5 h-5 text-emerald-200" /></span>
                  <span className="text-center text-[9px] uppercase leading-tight tracking-widest">{countingSteps ? 'Stop' : 'Count my steps'}</span>
                </button>
              </div>
              {stepsQueued > 0 && <p className="text-[11px] text-amber-200 text-center">{stepsQueued} {stepsQueued === 1 ? 'entry' : 'entries'} saved on this device — will sync when the connection returns.</p>}
              {stepsNote && <p className="text-[11px] text-slate-400 text-center">{stepsNote}</p>}
            </section>
          )}

          {currentPage === 5 && <ContactsTab userId={session.user.id} onCall={startTwilioCall} />}
        </div>

        {/* Bottom circle-orb nav, labels beneath, own row */}
        <nav className="shrink-0 grid grid-cols-6 gap-1 pt-2 border-t border-white/20" aria-label="Phone Home panels">
          {PANELS.map((p, i) => {
            const Icon = p.icon;
            const accent = phoneHomeWrapAccent(p.wrap);
            return (
              <button key={p.label} onClick={() => { setCurrentPage(i); setPeerNote(''); }}
                className="flex flex-col items-center gap-1 py-1" aria-label={`${p.label} panel`} aria-current={currentPage === i}>
                <span className={orb(currentPage === i, accent)} style={{ borderColor: accent, boxShadow: currentPage === i ? `0 0 14px ${accent}66` : 'none' }}>
                  <Icon className="w-5 h-5" style={{ color: accent }} />
                </span>
                <span className={`text-[8px] uppercase tracking-wider ${currentPage === i ? 'text-slate-50' : 'text-slate-400'}`}>{p.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </main>
  );
}
