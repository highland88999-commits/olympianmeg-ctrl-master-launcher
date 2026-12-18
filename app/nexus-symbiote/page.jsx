"use client";

import { useEffect, useRef, useState } from "react";
import { createEngine } from "./symbiote-engine";
import { paintFeed, SCENES, FEED_W, FEED_H } from "./demo-feed";
import { wrapBackground, orbFace } from "@/lib/nexus-symbiote/wraps";
import { videoMuted, soundNote, createDemoSynth } from "@/lib/nexus-symbiote/sound";

/**
 * Nexus Symbiote — a handheld "particle symbiote" that turns any moving
 * image into a living point cloud.
 *
 * Source audit: the original page phoned home to a hosted database (a central
 * telemetry table plus a silent per-minute ping), grabbed the visitor's IP
 * through a public IP-lookup service, and loaded three.js from a CDN.
 * All of that is gone here:
 *   - no telemetry, no IP lookup, no database keys
 *   - no CDN scripts — the particle shader is plain WebGL1 in symbiote-engine.js
 *   - the two bundled demo MP4s are NOT shipped; the "Demo feed" is painted
 *     procedurally (demo-feed.js) and looks like what those clips did
 *   - camera, microphone, file upload and canvas recording are local device
 *     APIs only — nothing ever leaves the browser
 */

const MATRIX_GLYPHS = "アカサタナハマヤラワ0123456789$#*+=<>/\\|";

const BG = "/images/nexus-symbiote/nexus-symbiote-bg.webp";

// Inline SVG glyph system (zero image weight) — APOLLO amber/gold treatment.
const Ic = ({ children, gold }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none"
    stroke={gold ? "#ffd97a" : "currentColor"} strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
    {children}
  </svg>
);
const IconUpload = () => (<Ic><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 20h16" /></Ic>);
const IconCam = () => (<Ic><rect x="3" y="7" width="13" height="11" rx="2" /><path d="M16 10l5-3v9l-5-3z" /></Ic>);
const IconFlip = () => (<Ic><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M20 4v4h-4M4 20v-4h4" /></Ic>);
const IconMic = () => (<Ic><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Ic>);
const IconVortex = () => (<Ic><path d="M12 3a9 9 0 1 0 9 9" /><path d="M12 7a5 5 0 1 0 5 5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /></Ic>);
const IconPulse = () => (<Ic><path d="M3 12h3l2-6 4 12 3-9 2 3h4" /></Ic>);
const IconRipple = () => (<Ic><circle cx="12" cy="12" r="2.5" /><circle cx="12" cy="12" r="6" opacity="0.6" /><circle cx="12" cy="12" r="9.5" opacity="0.3" /></Ic>);
const IconPlay = () => (<Ic><path d="M8 5v14l11-7z" fill="currentColor" stroke="none" /></Ic>);
const IconRec = () => (<Ic><circle cx="12" cy="12" r="6" fill="#ff5f5f" stroke="none" /></Ic>);
const IconDownload = () => (<Ic><path d="M12 4v12M7 11l5 5 5-5" /><path d="M4 20h16" /></Ic>);
const IconFull = () => (<Ic gold><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Ic>);
const IconSmall = () => (<Ic gold><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></Ic>);
const IconInfo = () => (<Ic gold><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><circle cx="12" cy="8" r="1.2" fill="#ffd97a" stroke="none" /></Ic>);
const IconSound = () => (<Ic gold><path d="M4 10v4h4l5 4V6l-5 4H4z" fill="currentColor" stroke="none" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></Ic>);
const IconMute = () => (<Ic><path d="M4 10v4h4l5 4V6l-5 4H4z" fill="currentColor" stroke="none" /><path d="M16 9l6 6M22 9l-6 6" /></Ic>);
const IconBack = () => (<Ic gold><path d="M15 5l-7 7 7 7" /></Ic>);
const IconSpin = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#e8b93c" strokeWidth="3"
    strokeLinecap="round" aria-hidden="true" style={{ animation: "nxspin 0.9s linear infinite" }}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);

// Plain circle orb, label beneath — never a rectangle, never text inside.
const Orb = ({ icon, label, active, gold, onClick, wrapId, ariaLabel }) => (
  <button type="button" className="nx-orb-wrap" onClick={onClick}
    aria-label={ariaLabel || label} aria-pressed={active ? true : undefined}>
    <span className={`nx-orb${active ? " active" : ""}${gold ? " gold" : ""}`}
      style={wrapId ? orbFace(wrapId) : undefined}>{icon}</span>
    <span className="nx-orb-label">{label}</span>
  </button>
);

export default function NexusSymbiotePage() {
  const [entered, setEntered] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [recState, setRecState] = useState("idle"); // idle | recording | ready
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [camLoading, setCamLoading] = useState(false); // styled loading state while the camera wakes
  const [facing, setFacing] = useState("user");
  const [fx, setFx] = useState({ vortex: false, pulse: false, ripple: false });
  const [sceneName, setSceneName] = useState(SCENES[0].name);
  // Source kind is STATE, not just a ref: the label must flip to YOUR CLIP
  // the moment an upload lands (a ref read in render never re-renders).
  const [sourceKind, setSourceKind] = useState("demo");
  const [maximized, setMaximized] = useState(false);
  // Sound ON by default: uploaded clips play with their own audio.
  // iOS may still block unmuted play until a tap — soundBlocked says so
  // plainly and the Sound orb tap is that gesture.
  const [soundOn, setSoundOn] = useState(true);
  const [soundBlocked, setSoundBlocked] = useState(false);

  const matrixRef = useRef(null);
  const rainRef = useRef(null);
  const mainRef = useRef(null);
  const videoRef = useRef(null);
  const fileRef = useRef(null);
  const engineRef = useRef(null);
  const sourceRef = useRef({ kind: "demo" }); // demo | upload | camera
  const queueRef = useRef([]);
  const qIdxRef = useRef(0);
  const reducedMotion = useRef(false);
  const recorderRef = useRef(null);
  const handheldRef = useRef(null);
  const nativeFsRef = useRef(false);
  const chunksRef = useRef([]);
  const soundOnRef = useRef(true);
  const synthRef = useRef(null);

  // ---------- matrix rain on the landing ----------
  useEffect(() => {
    const canvas = matrixRef.current;
    if (!canvas) return;
    reducedMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const cols = Math.floor(canvas.width / 18);
    const drops = Array.from({ length: cols }, () => Math.random() * -60);
    const glyphColors = ["#00ffcc", "#ff4dff", "#ffe14d", "#00f2ff", "#ffffff"];
    let raf = 0;
    const draw = () => {
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "15px monospace";
      for (let i = 0; i < cols; i++) {
        const ch =
          MATRIX_GLYPHS[(Math.random() * MATRIX_GLYPHS.length) | 0];
        ctx.fillStyle =
          glyphColors[(Math.random() * glyphColors.length) | 0];
        ctx.fillText(ch, i * 18, drops[i] * 18);
        if (drops[i] * 18 > canvas.height && Math.random() > 0.975)
          drops[i] = 0;
        drops[i]++;
      }
      if (!reducedMotion.current) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // ---------- rain overlay inside the handheld ----------
  useEffect(() => {
    if (!entered) return;
    const canvas = rainRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = 360;
    canvas.height = 760;
    const drops = Array.from({ length: 28 }, () => ({
      x: Math.random() * 360,
      y: Math.random() * 760,
    }));
    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, 360, 760);
      ctx.strokeStyle = "rgba(0,255,204,0.14)";
      ctx.lineWidth = 1;
      for (const d of drops) {
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y + 12);
        ctx.stroke();
        d.y += 11;
        if (d.y > 760) {
          d.y = -20;
          d.x = Math.random() * 360;
        }
      }
      if (!reducedMotion.current) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [entered]);

  // ---------- symbiote engine ----------
  useEffect(() => {
    if (!entered) return;
    const canvas = mainRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const engine = createEngine(canvas);
    engineRef.current = engine;
    if (!engine) return;

    const demoStart = performance.now();
    engine.setFeedSource((sCtx) => {
      const src = sourceRef.current;
      if (src.kind === "demo") {
        const elapsed = (performance.now() - demoStart) / 1000;
        paintFeed(sCtx, elapsed);
        const id = (() => {
          let acc = 0;
          const t = elapsed % 27;
          for (const s of SCENES) {
            acc += s.seconds;
            if (t < acc) return s.name;
          }
          return SCENES[0].name;
        })();
        setSceneName((prev) => (prev === id ? prev : id));
      } else if (video.readyState >= 2) {
        sCtx.drawImage(video, 0, 0, FEED_W, FEED_H);
      } else {
        sCtx.fillStyle = "#000";
        sCtx.fillRect(0, 0, FEED_W, FEED_H);
      }
    });
    engine.setEffects(fx);
    if (reducedMotion.current) {
      // one still frame only
      engine.setFeedSource((sCtx) => paintFeed(sCtx, 0));
      engine.start();
      const stopSoon = setTimeout(() => engine.stop(), 800);
      engineRef.current._stopSoon = stopSoon;
      return () => {
        clearTimeout(stopSoon);
        engine.stop();
      };
    }
    engine.start();
    return () => engine.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered]);

  useEffect(() => {
    engineRef.current?.setEffects(fx);
  }, [fx]);

  useEffect(() => {
    soundOnRef.current = soundOn;
    const video = videoRef.current;
    if (video) video.muted = videoMuted(sourceKind, soundOn);
    synthRef.current?.setOn(soundOn && sourceKind === "demo");
  }, [soundOn, sourceKind]);

  const setSource = (kind) => {
    sourceRef.current = { kind };
    setSourceKind(kind);
  };

  // ---------- maximize / minimize ----------
  // Maximize fills the viewport (native fullscreen where the browser
  // allows it, CSS fill everywhere else — iPhone Safari included).
  // Minimize drops the .max class and the handheld returns to its exact
  // loading shape: same width, same radius, same 3/4 screen.
  const toggleMaximize = async () => {
    if (maximized) {
      setMaximized(false);
      nativeFsRef.current = false;
      if (document.fullscreenElement) {
        try { await document.exitFullscreen(); } catch { /* already out */ }
      }
      return;
    }
    setMaximized(true);
    const el = handheldRef.current;
    if (el && el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        nativeFsRef.current = true;
      } catch { /* CSS fill still maximizes */ }
    }
  };

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && nativeFsRef.current) {
        nativeFsRef.current = false;
        setMaximized(false);
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Refit the point cloud to the new frame on maximize/minimize.
  useEffect(() => {
    if (!entered) return;
    const raf = requestAnimationFrame(() => engineRef.current?.resize?.());
    return () => cancelAnimationFrame(raf);
  }, [maximized, entered]);

  // ---------- feed sources ----------
  const playNextUpload = () => {
    const q = queueRef.current;
    const video = videoRef.current;
    if (!q.length || !video) return;
    video.src = q[qIdxRef.current];
    video.muted = videoMuted("upload", soundOnRef.current);
    video.volume = 1;
    video.play()
      .then(() => setSoundBlocked(false))
      .catch(() => {
        // iOS blocked unmuted play: keep the picture running muted and
        // say so — one tap on Sound brings the audio in.
        video.muted = true;
        setSoundBlocked(soundOnRef.current);
        video.play().catch(() => {});
      });
  };

  // The Sound orb tap IS the iOS gesture: unmute + play inside it.
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundOnRef.current = next;
    const video = videoRef.current;
    if (!synthRef.current) synthRef.current = createDemoSynth();
    synthRef.current?.resume();
    synthRef.current?.setOn(next && sourceRef.current.kind === "demo");
    if (video) {
      video.muted = videoMuted(sourceRef.current.kind, next);
      if (next && sourceRef.current.kind === "upload") {
        video.volume = 1;
        video.play()
          .then(() => setSoundBlocked(false))
          .catch(() => setSoundBlocked(true));
      }
    }
    if (!next) setSoundBlocked(false);
  };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    stopCamera();
    queueRef.current = files.map((f) => URL.createObjectURL(f));
    qIdxRef.current = 0;
    setSource("upload");
    setCamOn(false);
    playNextUpload();
  };

  const stopCamera = () => {
    const video = videoRef.current;
    if (video && video.srcObject) {
      video.srcObject.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
  };

  const startCamera = async () => {
    const video = videoRef.current;
    if (!video || !navigator.mediaDevices?.getUserMedia) return;
    stopCamera();
    setCamLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing },
        audio: micOn,
      });
      video.srcObject = stream;
      video.muted = true; // mic is record-only, never played back
      await video.play();
      setSource("camera");
      setCamOn(true);
    } catch {
      // camera unavailable — stay on the demo feed
    } finally {
      setCamLoading(false);
    }
  };

  const toggleCamera = () => {
    if (camOn) {
      stopCamera();
      setSource("demo");
      setCamOn(false);
    } else {
      startCamera();
    }
  };

  const flipCamera = () => {
    const next = facing === "user" ? "environment" : "user";
    setFacing(next);
    if (camOn) {
      setTimeout(startCamera, 0);
    }
  };

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    if (camOn) setTimeout(startCamera, 0); // re-request stream with/without audio
  };

  const useDemo = () => {
    stopCamera();
    setSource("demo");
    setCamOn(false);
    if (videoRef.current) {
      videoRef.current.removeAttribute("src");
      videoRef.current.load();
    }
  };

  // ---------- recording (local only) ----------
  const toggleRecord = () => {
    const btn = recorderRef.current;
    if (recState === "ready") {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "nexus-symbiote.webm";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      chunksRef.current = [];
      setRecState("idle");
      return;
    }
    if (recState === "recording") {
      btn?.stop();
      setRecState("ready");
      return;
    }
    const engine = engineRef.current;
    const video = videoRef.current;
    if (!engine || !("MediaRecorder" in window)) return;
    try {
      const stream = engine.captureStream(30);
      if (micOn && video.srcObject) {
        const audio = video.srcObject.getAudioTracks();
        if (audio.length) stream.addTrack(audio[0]);
      } else if (sourceRef.current.kind === "upload" && video.captureStream) {
        // the clip's own sound goes into the recording too
        try {
          video.captureStream().getAudioTracks().forEach((t) => stream.addTrack(t));
        } catch { /* picture-only recording, stated in About */ }
      } else if (sourceRef.current.kind === "demo" && synthRef.current) {
        synthRef.current.stream().getAudioTracks().forEach((t) => stream.addTrack(t));
      }
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recorderRef.current = rec;
      chunksRef.current = [];
      rec.start();
      setRecState("recording");
    } catch {
      // recording unsupported — stay idle
    }
  };

  const toggleFx = (key) => setFx((p) => ({ ...p, [key]: !p[key] }));

  return (
    <div className="nx-root">
      <style>{`
        .nx-root { background:#000; color:#fff; min-height:100dvh; font-family:'Courier New',monospace; display:flex; align-items:center; justify-content:center; overflow:hidden; position:relative; }
        .nx-root::before { content:""; position:fixed; inset:0; background:url(${BG}) center/cover; opacity:0.26; pointer-events:none; }
        @keyframes nxspin { to { transform: rotate(360deg); } }
        /* Landing is one opaque view; it unmounts on enter — no fade ghost. */
        .nx-landing { position:fixed; inset:0; z-index:50; background:#000; display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; }
        .nx-landing canvas { position:absolute; inset:0; width:100%; height:100%; }
        .nx-brand { position:relative; text-align:center; padding:0 1rem; }
        .nx-brand h1 { font-size:clamp(1.4rem,6vw,2.2rem); letter-spacing:8px; color:#00ffcc; text-shadow:0 0 18px rgba(0,255,204,.8); margin:0 0 .6rem; }
        .nx-brand p { font-size:.7rem; letter-spacing:5px; opacity:.7; margin:0 0 1.4rem; }
        .nx-brand .tap { font-size:.8rem; letter-spacing:3px; color:#fff; opacity:.85; animation:nx-blink 1.6s infinite; }
        @keyframes nx-blink { 0%,100%{opacity:.85} 50%{opacity:.3} }
        /* THE LOADING SHAPE — minimize returns to exactly this frame. */
        .nx-handheld { position:relative; width:min(360px,94vw); background-color:#080808; border-radius:40px; border:1px solid rgba(232,185,60,.35); padding:14px; display:flex; flex-direction:column; box-shadow:0 0 40px rgba(0,0,0,.9), 0 0 60px rgba(232,185,60,.07); overflow:hidden; z-index:1; }
        /* Maximized: the same handheld, stretched to the whole viewport. */
        .nx-handheld.max { position:fixed; inset:0; width:100dvw; height:100dvh; border-radius:0; padding:10px; z-index:55; }
        .nx-rain { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; opacity:.5; z-index:1; }
        .nx-screen { width:100%; aspect-ratio:3/4; flex:none; background:#000; border-radius:20px; position:relative; overflow:hidden; margin-bottom:12px; border:1px solid rgba(0,255,204,.25); z-index:2; }
        .nx-handheld.max .nx-screen { flex:1 1 auto; aspect-ratio:auto; min-height:0; border-radius:14px; margin-bottom:8px; }
        .nx-screen canvas { width:100%; height:100%; display:block; }
        .nx-scene { position:absolute; left:8px; bottom:8px; font-size:.6rem; letter-spacing:2px; color:#00ffcc; z-index:3; background:#02120d; padding:3px 9px; border-radius:999px; border:1px solid rgba(0,255,204,.35); }
        .nx-full-orb { position:absolute; top:8px; right:8px; z-index:5; }
        .nx-panel { position:relative; z-index:3; display:flex; flex-direction:column; gap:4px; border-radius:24px; padding:10px 6px 6px; border:1px solid rgba(232,185,60,.22); }
        .nx-row { display:flex; gap:2px; justify-content:space-around; }
        /* Plain circle orbs, label beneath. */
        .nx-orb-wrap { background:none; border:none; padding:2px 0; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:3px; font-family:inherit; -webkit-tap-highlight-color:transparent; }
        .nx-orb { width:52px; height:52px; border-radius:50%; border:1px solid rgba(0,255,204,.45); color:#00ffcc; background-color:#050505; display:flex; align-items:center; justify-content:center; box-shadow:inset 0 0 12px rgba(0,0,0,.75); }
        .nx-orb.gold { border-color:rgba(255,217,122,.65); color:#ffd97a; }
        .nx-orb.active { background-color:#00ffcc; color:#000; box-shadow:0 0 14px rgba(0,255,204,.75); }
        .nx-orb:active { transform:scale(.94); box-shadow:0 0 16px rgba(0,255,204,.9); }
        .nx-orb-label { font-size:9px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#c9f5e9; text-align:center; line-height:1.1; }
        .nx-full-orb .nx-orb { width:48px; height:48px; background-color:rgba(2,18,13,.92); }
        .nx-full-orb .nx-orb-label { background:#02120d; border-radius:999px; padding:1px 7px; border:1px solid rgba(255,217,122,.4); color:#ffd97a; }
        .nx-sound-note { text-align:center; font-size:.62rem; letter-spacing:1px; color:#c9f5e9; background:#02120d; border:1px solid rgba(0,255,204,.25); border-radius:999px; padding:4px 10px; margin:2px 6px 4px; }
        .nx-waking { position:absolute; inset:0; z-index:4; display:flex; flex-direction:column; gap:10px; align-items:center; justify-content:center; background:#040301; color:#e8b93c; font-size:.68rem; letter-spacing:3px; }
        /* About is a single opaque keyed view — no translucent ghost text. */
        .nx-about { position:absolute; inset:0; z-index:10; background-color:#080604; border-radius:inherit; padding:26px 22px; overflow:auto; font-size:.78rem; line-height:1.55; }
        .nx-about h2 { color:#00ffcc; font-size:1rem; letter-spacing:3px; margin:0 0 .8rem; }
        .nx-about p { margin:0 0 .7rem; color:#f2ead8; }
        .nx-about .close-row { display:flex; justify-content:center; margin-top:1rem; }
        @media (prefers-reduced-motion: reduce) { .nx-brand .tap { animation:none; } }
      `}</style>

      {!entered && (
      <div
        className="nx-landing"
        style={wrapBackground("landing-plate", 0.9)}
        onClick={() => { if (!synthRef.current) synthRef.current = createDemoSynth(); synthRef.current?.resume(); synthRef.current?.setOn(soundOnRef.current); setEntered(true); }}
        role="button"
        aria-label="Enter Nexus Symbiote"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && setEntered(true)}
      >
        <canvas ref={matrixRef} aria-hidden="true" />
        <div className="nx-brand">
          <h1>POINT-CLOUD ART</h1>
          <p>PARTICLE ORGANISM</p>
          <div className="tap">TAP TO WAKE IT</div>
        </div>
      </div>
      )}

      {entered && (
        <div ref={handheldRef} key="handheld"
          className={`nx-handheld${maximized ? " max" : ""}`}
          style={wrapBackground("handheld-shell", 0.96)}>
          <canvas ref={rainRef} className="nx-rain" aria-hidden="true" />
          <div className="nx-screen" style={wrapBackground("screen-frame", 0.97)}>
            <canvas ref={mainRef} aria-label="Symbiote particle cloud" />
            {camLoading && (
              <div className="nx-waking" role="status">
                <IconSpin />
                WAKING CAMERA…
              </div>
            )}
            <div className="nx-scene">
              {sourceKind === "demo" ? `DEMO · ${sceneName}` : sourceKind === "camera" ? "LIVE CAMERA" : "YOUR CLIP"}
            </div>
            <div className="nx-full-orb">
              <Orb icon={maximized ? <IconSmall /> : <IconFull />}
                label={maximized ? "Small" : "Full"} gold
                wrapId={maximized ? "small-orb" : "full-orb"}
                ariaLabel={maximized ? "Minimize back to the handheld frame" : "Maximize the video fullscreen"}
                onClick={toggleMaximize} />
            </div>
          </div>
          <div className="nx-panel" style={wrapBackground("panel-plate", 0.96)}>
            <div className="nx-row">
              <label htmlFor="nx-upload" className="nx-orb-wrap" aria-label="Upload your clip">
                <span className="nx-orb" style={orbFace("upload-orb")}><IconUpload /></span>
                <span className="nx-orb-label">Upload</span>
              </label>
              <Orb icon={<IconCam />} label="Cam" active={camOn} wrapId="cam-orb" onClick={toggleCamera} />
              <Orb icon={<IconFlip />} label="Flip" ariaLabel="Flip camera" onClick={flipCamera} />
              <Orb icon={<IconMic />} label="Mic" active={micOn} onClick={toggleMic} />
            </div>
            <div className="nx-row">
              <Orb icon={<IconVortex />} label="Vortex" active={fx.vortex} wrapId="fx-orb" onClick={() => toggleFx("vortex")} />
              <Orb icon={<IconPulse />} label="Pulse" active={fx.pulse} wrapId="fx-orb" onClick={() => toggleFx("pulse")} />
              <Orb icon={<IconRipple />} label="Ripple" active={fx.ripple} wrapId="fx-orb" onClick={() => toggleFx("ripple")} />
              <Orb icon={<IconPlay />} label="Demo" active={sourceKind === "demo"} ariaLabel="Demo feed" onClick={useDemo} />
            </div>
            <div className="nx-row">
              <Orb icon={recState === "ready" ? <IconDownload /> : <IconRec />}
                label={recState === "idle" ? "Record" : recState === "recording" ? "Stop" : "Save"}
                active={recState === "recording"} wrapId="record-orb" onClick={toggleRecord} />
              <Orb icon={soundOn ? <IconSound /> : <IconMute />}
                label={soundOn ? "Sound" : "Muted"} active={soundOn} gold
                wrapId={soundOn ? "sound-orb" : "mute-orb"}
                ariaLabel={soundOn ? "Sound on — tap to mute" : "Sound off — tap to unmute"}
                onClick={toggleSound} />
              <Orb icon={<IconInfo />} label="What is this?" gold ariaLabel="What is this?" onClick={() => setShowAbout(true)} />
            </div>
            <div className="nx-sound-note" role="status">{soundNote(sourceKind, soundOn, soundBlocked)}</div>
          </div>

          {showAbout && (
            <div className="nx-about" key="about" role="dialog" aria-label="About Nexus Symbiote" style={wrapBackground("about-plate", 0.97)}>
              <h2>POINT-CLOUD ART</h2>
              <p>
                The symbiote turns any moving image into a living cloud of
                coloured points. Bright pixels push their points forward;
                dark pixels fade away.
              </p>
              <p>
                <strong>Demo feed:</strong> the original page shipped two
                sample video files. This build paints the same ideas live
                instead — kinetic neon words, a plasma bloom, and waveform
                rings — so nothing large ever downloads.
              </p>
              <p>
                <strong>Upload</strong> plays one of your own video files
                through it. <strong>Cam</strong> uses your camera.
                <strong>Vortex / Pulse / Ripple</strong> bend the cloud.
                <strong>Record</strong> saves what you see as a video file,
                with your clip's sound in it. <strong>Sound</strong> is on
                by default — your clip plays with its own audio; the demo
                hums softly. Your phone may ask for one tap first (that is
                the Sound orb). Camera sound is never played back, so there
                is no feedback squeal; the mic still records.
                The <strong>Full</strong> orb top-right makes the video fill
                your screen; <strong>Small</strong> brings it back to this
                handheld frame, exactly as it loaded.
              </p>
              <p>
                Everything runs on your device. No accounts, no uploads to
                anyone, no tracking.
              </p>
              <div className="close-row">
                <Orb icon={<IconBack />} label="Back" gold ariaLabel="Back to the symbiote" onClick={() => setShowAbout(false)} />
              </div>
              {/* Safari bottom-bar clearance */}
              <div aria-hidden="true" className="player-clear shrink-0" />
            </div>
          )}
        </div>
      )}

      <input
        ref={fileRef}
        id="nx-upload"
        type="file"
        accept="video/*"
        multiple
        style={{ display: "none" }}
        onChange={handleFiles}
      />
      <video
        ref={videoRef}
        playsInline
        muted={videoMuted(sourceKind, soundOn)}
        style={{ display: "none" }}
        onEnded={() => {
          const q = queueRef.current;
          if (q.length > 1) {
            qIdxRef.current = (qIdxRef.current + 1) % q.length;
            playNextUpload();
          }
        }}
      />
    </div>
  );
}
