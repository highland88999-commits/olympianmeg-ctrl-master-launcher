"use client";

import { useEffect, useRef, useState } from "react";
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  rotationPlanes,
  rotateND,
  buildPointCloud,
  projectNDto3D,
  project3Dto2D,
  norm2,
  hexToRgb,
  pointColor,
  analyserEnergy,
  mulberry32,
  GRADIENTS,
  gradientById,
  gradientColor,
  MAX_RECORD_SECONDS,
  pickRecordingMime,
  recordingFilename,
} from "./hyper";

/**
 * Hyperion Gravitas — an 8th-dimensional point cloud projector, rebuilt.
 * True N-dimensional rotation (4–8 axes) projected down to your screen,
 * with a "sonic core" that can listen to a local audio file or your mic
 * and let the sound bend the shape. All math is local; nothing is uploaded.
 */
const SHAPES = [
  { id: "cube", label: "Hypercube" },
  { id: "cross", label: "Cross-polytope" },
  { id: "shell", label: "Star shell" },
];
const MODES = [
  { id: "gradient", label: "Gradient" },
  { id: "tint", label: "Core tint" },
  { id: "rainbow", label: "Spectrum" },
  { id: "pulse", label: "Pulse" },
];

const TILE = "/images/apollo-shared/apollo-panel-tile.webp";
const BG = "/images/hyperion-gravitas/hyperion-gravitas-bg.webp";

// Inline SVG glyph system (zero image weight) — APOLLO amber/gold treatment.
const Ic = ({ children }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    style={{ flex: "none" }}>
    {children}
  </svg>
);
const IconPause = () => (<Ic><path d="M9 5v14M15 5v14" /></Ic>);
const IconPlay = () => (<Ic><path d="M8 5v14l11-7z" fill="currentColor" stroke="none" /></Ic>);
const IconFolder = () => (<Ic><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M12 11v5M9.5 13.5 12 11l2.5 2.5" /></Ic>);
const IconMic = () => (<Ic><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Ic>);
const IconStop = () => (<Ic><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none" /></Ic>);
const IconRec = () => (<Ic><circle cx="12" cy="12" r="6" fill="currentColor" stroke="none" /></Ic>);
const IconDownload = () => (<Ic><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></Ic>);
const IconSpin = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#e8b93c" strokeWidth="3"
    strokeLinecap="round" aria-hidden="true" style={{ animation: "hypspin 0.9s linear infinite", flex: "none" }}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);

export default function HyperionPage() {
  const canvasRef = useRef(null);
  const statusRef = useRef(null);
  const fileRef = useRef(null);
  const [ui, setUi] = useState({
    dims: 8,
    shape: "cube",
    count: 1200,
    speed: 0.5,
    squash: 0.8,
    mode: "gradient",
    gradient: "aurora",
    tint: "#00f2ff",
    playing: true,
    sonic: "off", // off | file | mic
  });
  const [sonicBusy, setSonicBusy] = useState(false); // styled loading state while the sonic core wakes
  const [rec, setRec] = useState({ on: false, secs: 0, note: "" });
  const [clips, setClips] = useState([]); // finished recordings: {id,url,name,secs,size}
  const recRef = useRef(null);
  const uiRef = useRef(ui);
  uiRef.current = ui;

  // Clear the "tuning" beat once the sonic core reports in (or after a timeout).
  useEffect(() => {
    if (ui.sonic !== "off") setSonicBusy(false);
  }, [ui.sonic]);
  useEffect(() => {
    if (!sonicBusy) return;
    const t = setTimeout(() => setSonicBusy(false), 4000);
    return () => clearTimeout(t);
  }, [sonicBusy]);

  useEffect(() => {
    document.title = "Hyperion Gravitas";
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const st = {
      cloud: null,
      planes: [],
      angles: [],
      planeSpeeds: [],
      yaw: 0.7,
      pitch: 0.45,
      energy: 0,
    };
    const sonic = { ctx: null, analyser: null, freq: null, stream: null, source: null, dest: null };

    function rebuild() {
      const U = uiRef.current;
      st.cloud = buildPointCloud(U.dims, U.shape, U.count, 20260927);
      st.planes = rotationPlanes(U.dims);
      const rand = mulberry32(99);
      st.angles = st.planes.map(() => rand() * Math.PI * 2);
      st.planeSpeeds = st.planes.map(() => 0.25 + rand() * 0.75);
    }
    rebuild();

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function sampleSonic() {
      if (!sonic.analyser) return 0;
      sonic.analyser.getByteFrequencyData(sonic.freq);
      return analyserEnergy(sonic.freq);
    }

    function draw() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const U = uiRef.current;
      const cx = w / 2;
      const cy = h / 2;
      // Gradient bed: deep preset colour at the rim rising to a lit core,
      // breathing with the sonic energy. This is what recordings capture.
      const grad = gradientById(U.gradient);
      const bed = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.72);
      for (const [pos, hex] of grad.stops) {
        const [r, g, b] = hexToRgb(hex);
        const dim = pos < 0.4 ? 0.55 : 0.16 + st.energy * 0.12;
        bed.addColorStop(pos, `rgba(${Math.round(r * dim)},${Math.round(g * dim)},${Math.round(b * dim)},1)`);
      }
      ctx.fillStyle = bed;
      ctx.fillRect(0, 0, w, h);

      const scale = Math.min(w, h) * 0.32;
      const tintRgb = hexToRgb(U.tint);
      const total = st.cloud.points.length;

      // edges first (under the points), stroked with a screen-wide
      // gradient in the chosen preset so the wireframe itself shades
      // dark-to-bright across the frame.
      if (st.cloud.edges.length > 0) {
        const wire = ctx.createLinearGradient(0, h, w, 0);
        for (const [pos, hex] of grad.stops) {
          const [r, g, b] = hexToRgb(hex);
          wire.addColorStop(pos, `rgba(${r},${g},${b},0.28)`);
        }
        ctx.strokeStyle = wire;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const cache = new Array(total);
        for (let i = 0; i < total; i++) {
          const p3 = projectNDto3D(st.cloud.points[i], U.squash);
          const q = project3Dto2D(p3, st.yaw, st.pitch);
          cache[i] = [cx + q.x * scale, cy - q.y * scale];
        }
        for (const [a, b] of st.cloud.edges) {
          ctx.moveTo(cache[a][0], cache[a][1]);
          ctx.lineTo(cache[b][0], cache[b][1]);
        }
        ctx.stroke();
        // points
        for (let i = 0; i < total; i++) {
          const r = Math.sqrt(norm2(st.cloud.points[i])) / 2;
          ctx.fillStyle = U.mode === "gradient"
            ? gradientColor(grad.stops, 0.25 + r * 0.75, st.energy)
            : pointColor(U.mode, tintRgb, i, total, r, st.energy);
          ctx.fillRect(cache[i][0] - 1.25, cache[i][1] - 1.25, 2.5, 2.5);
        }
      } else {
        for (let i = 0; i < total; i++) {
          const p3 = projectNDto3D(st.cloud.points[i], U.squash);
          const q = project3Dto2D(p3, st.yaw, st.pitch);
          const r = Math.sqrt(norm2(st.cloud.points[i])) / 2;
          ctx.fillStyle = U.mode === "gradient"
            ? gradientColor(grad.stops, 0.2 + (i / Math.max(1, total)) * 0.45 + r * 0.35, st.energy)
            : pointColor(U.mode, tintRgb, i, total, r, st.energy);
          const s = 1.4 + q.z * 0.8;
          ctx.fillRect(cx + q.x * scale - s / 2, cy - q.y * scale - s / 2, s, s);
        }
      }

      // status line
      if (statusRef.current) {
        const sonicPct = U.sonic !== "off" ? " " + (st.energy * 100).toFixed(0) + "%" : "";
        const txt = `HYPERION // ${U.dims}D ${U.shape.toUpperCase()} // SONIC CORE: ${U.sonic.toUpperCase()}${sonicPct}`;
        if (statusRef.current.textContent !== txt) statusRef.current.textContent = txt;
      }
    }

    let raf = 0;
    let last = performance.now();
    let lastSig = "";
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const U = uiRef.current;
      const sig = `${U.dims}|${U.shape}|${U.count}`;
      if (sig !== lastSig) {
        rebuild();
        lastSig = sig;
      }
      if (U.playing && !reduced) {
        rotateStep(dt, U.speed);
      }
      const target = sampleSonic();
      st.energy += (target - st.energy) * 0.18;
      draw();
      raf = requestAnimationFrame(frame);
    }

    // rotate incrementally: apply small delta angles each frame
    const deltaAngles = [];
    function rotateStep(dt, speed) {
      for (let i = 0; i < st.planes.length; i++) {
        deltaAngles[i] = dt * speed * 1.4 * st.planeSpeeds[i];
      }
      rotateND(st.cloud.points, st.planes, deltaAngles);
    }

    // drag to orbit the camera
    let dragging = false;
    let lx = 0;
    let ly = 0;
    function onDown(e) {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
    }
    function onMove(e) {
      if (!dragging) return;
      st.yaw += (e.clientX - lx) * 0.006;
      st.pitch = Math.max(-1.4, Math.min(1.4, st.pitch + (e.clientY - ly) * 0.005));
      lx = e.clientX;
      ly = e.clientY;
    }
    function onUp() {
      dragging = false;
    }
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    // sonic core: local audio file or mic, analysed in-browser, never sent anywhere
    async function stopSonic() {
      if (sonic.source) {
        try { sonic.source.stop(); } catch (_) {}
        try { sonic.source.disconnect(); } catch (_) {}
      }
      if (sonic.stream) {
        for (const tr of sonic.stream.getTracks()) tr.stop();
      }
      if (sonic.ctx) {
        try { await sonic.ctx.close(); } catch (_) {}
      }
      sonic.ctx = null;
      sonic.dest = null;
      sonic.analyser = null;
      sonic.freq = null;
      sonic.stream = null;
      sonic.source = null;
      st.energy = 0;
    }
    async function startSonicFile(file) {
      await stopSonic();
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !file) return;
      const ac = new AC();
      const buf = await file.arrayBuffer();
      const audioBuf = await ac.decodeAudioData(buf);
      const src = ac.createBufferSource();
      src.buffer = audioBuf;
      src.loop = true;
      const an = ac.createAnalyser();
      an.fftSize = 256;
      src.connect(an);
      const dest = ac.createMediaStreamDestination();
      src.connect(dest);
      sonic.dest = dest;
      src.start();
      sonic.ctx = ac;
      sonic.analyser = an;
      sonic.freq = new Uint8Array(an.frequencyBinCount);
      sonic.source = src;
    }
    async function startSonicMic() {
      await stopSonic();
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !navigator.mediaDevices) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ac = new AC();
      const src = ac.createMediaStreamSource(stream);
      const an = ac.createAnalyser();
      an.fftSize = 256;
      src.connect(an);
      const dest = ac.createMediaStreamDestination();
      src.connect(dest);
      sonic.dest = dest;
      sonic.ctx = ac;
      sonic.analyser = an;
      sonic.freq = new Uint8Array(an.frequencyBinCount);
      sonic.stream = stream;
      sonic.source = src;
    }

    window.hyperion = {
      sonicFile: (file) => {
        startSonicFile(file).then(() => setUi({ ...uiRef.current, sonic: "file" }));
      },
      sonicMic: () => {
        startSonicMic()
          .then(() => setUi({ ...uiRef.current, sonic: "mic" }))
          .catch(() => setUi({ ...uiRef.current, sonic: "off" }));
      },
      sonicOff: () => {
        stopSonic().then(() => setUi({ ...uiRef.current, sonic: "off" }));
      },
      audioStream: () => (sonic.dest ? sonic.dest.stream : null),
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerdown", onDown);
      stopSonic();
      delete window.hyperion;
    };
  }, []);

  // ---- Recording: canvas (+ sonic audio when live), up to 30 seconds,
  // then the file downloads and stays listed for re-download. ----
  function downloadClip(clip) {
    const a = document.createElement("a");
    a.href = clip.url;
    a.download = clip.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function stopRecording() {
    const r = recRef.current;
    if (r && r.recorder && r.recorder.state !== "inactive") r.recorder.stop();
  }

  function startRecording() {
    const canvas = canvasRef.current;
    if (!canvas || recRef.current) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setRec({ on: false, secs: 0, note: "Recording is not supported in this browser." });
      return;
    }
    const mime = pickRecordingMime((m) => MediaRecorder.isTypeSupported(m));
    const tracks = [...canvas.captureStream(30).getVideoTracks()];
    const audio = window.hyperion && window.hyperion.audioStream ? window.hyperion.audioStream() : null;
    if (audio) tracks.push(...audio.getAudioTracks());
    let recorder;
    try {
      recorder = new MediaRecorder(new MediaStream(tracks), mime ? { mimeType: mime, videoBitsPerSecond: 8000000 } : undefined);
    } catch (_) {
      setRec({ on: false, secs: 0, note: "Recording could not start in this browser." });
      return;
    }
    const chunks = [];
    const started = Date.now();
    const tick = setInterval(() => {
      const secs = Math.min(MAX_RECORD_SECONDS, Math.floor((Date.now() - started) / 1000));
      setRec({ on: true, secs, note: "" });
      if (secs >= MAX_RECORD_SECONDS) stopRecording();
    }, 200);
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      clearInterval(tick);
      recRef.current = null;
      const secs = Math.max(1, Math.round((Date.now() - started) / 1000));
      const type = recorder.mimeType || mime || "video/webm";
      const blob = new Blob(chunks, { type });
      const clip = {
        id: `${started}`,
        url: URL.createObjectURL(blob),
        name: recordingFilename(new Date(started), type),
        secs,
        size: blob.size,
      };
      setClips((prev) => [clip, ...prev]);
      setRec({ on: false, secs: 0, note: `Saved ${clip.name} (${secs}s) — downloading now.` });
      downloadClip(clip);
    };
    recRef.current = { recorder };
    recorder.start(250);
    setRec({ on: true, secs: 0, note: "" });
  }

  function removeClip(id) {
    setClips((prev) => {
      const gone = prev.find((c) => c.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return prev.filter((c) => c.id !== id);
    });
  }

  useEffect(() => () => {
    if (recRef.current && recRef.current.recorder.state !== "inactive") recRef.current.recorder.stop();
  }, []);

  function set(key, value) {
    setUi({ ...ui, [key]: value });
  }

  return (
    <div style={styles.page}>
      {/* Page background art: bed behind the point-cloud canvas, visible while it boots. */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, backgroundImage: `url(${BG})`, backgroundSize: "cover", backgroundPosition: "center", opacity: 0.5 }} />
      <canvas ref={canvasRef} style={styles.canvas} />
      <div style={styles.top}>
        <h1 style={styles.title}>Projection Lab</h1>
        <div ref={statusRef} style={styles.status}>HYPERION</div>
        <div style={styles.hint}>Drag to orbit the camera · The shape truly rotates in {ui.dims} dimensions</div>
      </div>

      {/* Bottom stack: dock above sonic, never overlapping (was: two absolute
          panels with fixed bottom offsets that collided on narrow screens). */}
      <div style={styles.bottomStack}>
      <div style={styles.dock}>
        <label style={styles.row}>Dimensions
          <select value={ui.dims} onChange={(e) => set("dims", parseInt(e.target.value, 10))} style={styles.select}>
            {[4, 5, 6, 7, 8].map((d) => <option key={d} value={d}>{d}D</option>)}
          </select>
        </label>
        <label style={styles.row}>Shape
          <select value={ui.shape} onChange={(e) => set("shape", e.target.value)} style={styles.select}>
            {SHAPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        {ui.shape === "shell" && (
          <label style={styles.row}>Points
            <input type="range" min="200" max="3000" step="100" value={ui.count}
              onChange={(e) => set("count", parseInt(e.target.value, 10))} style={styles.range} />
          </label>
        )}
        <label style={styles.row}>Spin
          <input type="range" min="0" max="1.5" step="0.01" value={ui.speed}
            onChange={(e) => set("speed", parseFloat(e.target.value))} style={styles.range} />
        </label>
        <label style={styles.row}>Depth squash
          <input type="range" min="0" max="1.5" step="0.01" value={ui.squash}
            onChange={(e) => set("squash", parseFloat(e.target.value))} style={styles.range} />
        </label>
        <label style={styles.row}>Color
          <select value={ui.mode} onChange={(e) => set("mode", e.target.value)} style={styles.select}>
            {MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        {ui.mode === "gradient" && (
          <label style={styles.row}>Gradient
            <select value={ui.gradient} onChange={(e) => set("gradient", e.target.value)} style={styles.select}>
              {GRADIENTS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
            </select>
            <span aria-hidden="true" style={{ width: 54, height: 12, borderRadius: 6, border: "1px solid rgba(255,255,255,.3)", background: `linear-gradient(90deg, ${gradientById(ui.gradient).stops.map(([p, hex]) => `${hex} ${Math.round(p * 100)}%`).join(", ")})` }} />
          </label>
        )}
        {ui.mode === "tint" && (
          <input type="color" value={ui.tint} onChange={(e) => set("tint", e.target.value)}
            style={styles.color} aria-label="Core tint" />
        )}
        <OrbButton accent="#f3d98b" ariaLabel={ui.playing ? "Pause" : "Play"} onClick={() => set("playing", !ui.playing)} style={{ alignSelf: 'center' }}>
          {ui.playing ? <IconPause /> : <IconPlay />}<OrbLabel>{ui.playing ? "PAUSE" : "PLAY"}</OrbLabel>
        </OrbButton>
      </div>

      <div style={styles.sonic}>
        <span style={styles.sonicLabel}>Sonic core</span>
        <button style={styles.btn} onClick={() => { setSonicBusy(true); fileRef.current && fileRef.current.click(); }}><IconFolder />Load audio file</button>
        <input ref={fileRef} type="file" accept="audio/*" style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files && e.target.files[0];
            if (f && window.hyperion) window.hyperion.sonicFile(f);
            e.target.value = "";
          }} />
        <button style={styles.btn} onClick={() => { setSonicBusy(true); window.hyperion && window.hyperion.sonicMic(); }}><IconMic />Use mic</button>
        {ui.sonic !== "off" && (
          <button style={styles.btn} onClick={() => window.hyperion && window.hyperion.sonicOff()}><IconStop />Stop</button>
        )}
        {sonicBusy && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11, letterSpacing: 2, color: "#e8b93c" }} role="status">
            <IconSpin />TUNING SONIC CORE…
          </span>
        )}
        <OrbButton accent={rec.on ? "#ff5a5a" : "#f3d98b"} ariaLabel={rec.on ? "Stop recording" : `Record up to ${MAX_RECORD_SECONDS} seconds`}
          onClick={() => (rec.on ? stopRecording() : startRecording())} style={{ alignSelf: "center" }}>
          {rec.on ? <IconStop /> : <IconRec />}<OrbLabel>{rec.on ? `${rec.secs}/${MAX_RECORD_SECONDS}s` : "REC"}</OrbLabel>
        </OrbButton>
        <span style={styles.sonicNote}>
          {rec.on
            ? `Recording… stops itself at ${MAX_RECORD_SECONDS}s, then the file downloads.`
            : rec.note || `REC captures the visuals${ui.sonic !== "off" ? " + sonic audio" : ""} for up to ${MAX_RECORD_SECONDS} seconds; the file downloads when it stops. Nothing is sent anywhere.`}
        </span>
        {clips.map((clip) => (
          <span key={clip.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: "#f3d98b" }}>
            {clip.name} · {clip.secs}s · {(clip.size / 1048576).toFixed(1)} MB
            <button style={styles.btn} onClick={() => downloadClip(clip)}><IconDownload />Download</button>
            <button style={styles.btn} aria-label={`Remove ${clip.name}`} onClick={() => removeClip(clip.id)}>✕</button>
          </span>
        ))}
      </div>
      </div>
      <style>{`@keyframes hypspin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const styles = {
  page: { position: "fixed", inset: 0, background: "#030309", color: "#fff", overflow: "hidden", fontFamily: "system-ui, -apple-system, sans-serif", userSelect: "none" },
  canvas: { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" },
  top: { position: "absolute", top: "calc(env(safe-area-inset-top, 0px) + 54px)", left: 0, right: 0, zIndex: 5, padding: "16px 20px", pointerEvents: "none", background: "linear-gradient(to bottom, rgba(0,0,0,.6), transparent)" },
  title: { margin: 0, fontSize: 21, fontWeight: 800, letterSpacing: 3, textTransform: "uppercase", color: "#f3d98b" },
  status: { marginTop: 6, fontSize: 13, fontWeight: 600, letterSpacing: 1, color: "#c9a86a", fontFamily: "ui-monospace, monospace" },
  hint: { marginTop: 4, fontSize: 12, opacity: 0.65 },
  bottomStack: { position: "absolute", left: 12, right: 12, bottom: "calc(12px + env(safe-area-inset-bottom, 0px))", zIndex: 5, display: "flex", flexDirection: "column", gap: 10 },
  dock: { display: "flex", gap: 10, alignItems: "center", justifyContent: "center", flexWrap: "wrap", backgroundColor: "rgba(8,6,2,.78)", backgroundImage: `url(${TILE})`, backgroundSize: "256px", border: "1px solid rgba(232,185,60,.3)", borderRadius: 14, padding: "10px 14px", backdropFilter: "blur(8px)", boxShadow: "0 0 28px rgba(232,185,60,.07)" },
  sonic: { display: "flex", gap: 10, alignItems: "center", justifyContent: "center", flexWrap: "wrap", backgroundColor: "rgba(8,6,2,.6)", backgroundImage: `url(${TILE})`, backgroundSize: "256px", border: "1px solid rgba(232,185,60,.18)", borderRadius: 12, padding: "8px 14px" },
  sonicLabel: { fontSize: 12, fontWeight: 700, letterSpacing: 2, color: "#e8b93c", textTransform: "uppercase" },
  sonicNote: { fontSize: 11, opacity: 0.55 },
  row: { display: "flex", alignItems: "center", gap: 8, fontSize: 13 },
  range: { width: 90, accentColor: "#00f2ff" },
  select: { background: "#0a0f1e", color: "#fff", border: "1px solid rgba(255,255,255,.25)", borderRadius: 6, padding: "6px 8px", fontSize: 13 },
  color: { width: 40, height: 30, border: "1px solid rgba(255,255,255,.3)", borderRadius: 6, background: "none", padding: 2, cursor: "pointer" },
  btn: { background: "rgba(255,255,255,.06)", color: "#f3d98b", border: "1px solid rgba(232,185,60,.35)", borderRadius: 8, padding: "8px 12px", fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 7 },
};
