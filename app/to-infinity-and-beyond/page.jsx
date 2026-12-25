"use client";

import { useEffect, useRef, useState } from "react";
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { PlayIcon, PauseIcon, BoltIcon } from "@/lib/hermes-icons";
import {
  makeStars,
  makeNebulae,
  stepStars,
  projectStar,
  createFlight,
  stepFlight,
  clampWarp,
  timeDilation,
  formatLightYears,
  evolutionForMovement,
  pickRecordingMime,
  recordingFilename,
  MAX_RECORD_SECONDS,
  MAX_WARP,
} from "./warp";

/**
 * Infinity Drive — an endless warp flight, built from the "Holoframe Nexus"
 * shell (which was only a video frame around a remote page).
 * Throttle the warp drive, steer with drag, and watch the light-years pile
 * up. The universe evolves through six forms as you move (steering and
 * overdrive evolve it faster), and REC records up to 30 seconds of the
 * flight to download. Everything is procedural; nothing leaves the browser.
 */
export default function InfinityDrivePage() {
  const canvasRef = useRef(null);
  const hudRef = useRef(null);
  const evoRef = useRef(null);
  const [ui, setUi] = useState({ playing: true, warp: 5, overdrive: false });
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const [recording, setRecording] = useState(0); // seconds left, 0 = idle
  const [clip, setClip] = useState(null); // { url, name, seconds }
  const [recError, setRecError] = useState("");
  const recRef = useRef(null);

  useEffect(() => {
    document.title = "Infinity Drive";
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const field = makeStars(20260927, 420);
    const nebulae = makeNebulae(99, 7);
    // Galaxy anchors the evolved forms grow into (fixed, seeded by eye).
    const galaxies = [
      { x: -0.62, y: -0.42, r: 0.16, hue: 265, spin: 0.05 },
      { x: 0.58, y: -0.5, r: 0.13, hue: 320, spin: -0.07 },
      { x: -0.7, y: 0.38, r: 0.12, hue: 190, spin: 0.09 },
      { x: 0.66, y: 0.44, r: 0.18, hue: 35, spin: -0.04 },
      { x: -0.18, y: -0.68, r: 0.1, hue: 150, spin: 0.11 },
      { x: 0.22, y: 0.7, r: 0.11, hue: 285, spin: -0.09 },
    ];
    const flight = createFlight();
    flight.warp = uiRef.current.warp;
    const prev = new Float32Array(420 * 2); // previous projected pos for streaks
    const steer = { x: 0, y: 0, active: false };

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

    function draw(now) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = now / 1000;
      ctx.fillStyle = "#020208";
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2 + steer.x * 60;
      const cy = h / 2 + steer.y * 60;
      const focal = Math.min(w, h) * 0.5;
      const wEff = flight.overdrive ? 9.99 : flight.warp;

      // Evolution: the universe grows as the ship moves. Intensity is
      // continuous, so every form is always becoming the next one.
      const evo = evolutionForMovement(flight.movement);
      const grow = evo.intensity; // 0 .. 5
      const hueShift = grow * 34;

      // procedural nebulae, drifting — they bloom bigger and shift hue
      // as the universe evolves
      for (const n of nebulae) {
        const nx = cx + n.x * w * 0.7 + (reduced ? 0 : Math.sin(t * n.drift * 4 + n.hue) * 30);
        const ny = cy + n.y * h * 0.7;
        const nr = n.r * Math.min(w, h) * (0.9 + n.depth * 0.4) * (1 + grow * 0.14);
        const g = ctx.createRadialGradient(nx, ny, 4, nx, ny, nr);
        g.addColorStop(0, `hsla(${(n.hue + hueShift) % 360},${70 + grow * 4}%,${38 + grow * 3}%,${0.34 + grow * 0.05})`);
        g.addColorStop(1, "hsla(0,0%,0%,0)");
        ctx.fillStyle = g;
        ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
      }

      // Spiral galaxies fade in from the third form onward, one by one.
      if (grow > 1) {
        const count = Math.min(galaxies.length, Math.ceil(grow - 1) + 1);
        for (let gi = 0; gi < count; gi++) {
          const gal = galaxies[gi];
          const fade = Math.max(0, Math.min(1, grow - 1 - gi * 0.55));
          if (fade <= 0) continue;
          const gx = cx + gal.x * w * 0.62;
          const gy = cy + gal.y * h * 0.62;
          const gr = gal.r * Math.min(w, h) * (0.55 + fade * 0.65);
          const rot = (reduced ? 0 : t * gal.spin) + gi;
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(rot);
          ctx.scale(1, 0.42);
          for (let arm = 0; arm < 2; arm++) {
            ctx.beginPath();
            for (let s = 0; s <= 42; s++) {
              const a = arm * Math.PI + (s / 42) * Math.PI * 2.6;
              const rr = (s / 42) * gr;
              const px = Math.cos(a) * rr;
              const py = Math.sin(a) * rr;
              if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = `hsla(${(gal.hue + hueShift) % 360},85%,72%,${0.5 * fade})`;
            ctx.lineWidth = Math.max(1, gr * 0.045);
            ctx.stroke();
          }
          const core = ctx.createRadialGradient(0, 0, 1, 0, 0, gr * 0.4);
          core.addColorStop(0, `hsla(${(gal.hue + hueShift) % 360},95%,88%,${0.9 * fade})`);
          core.addColorStop(1, "hsla(0,0%,0%,0)");
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(0, 0, gr * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // stars: streaks when fast, points when slow
      const streak = reduced ? 0 : Math.min(1, (wEff - 1) / 8);
      for (let i = 0; i < field.stars.length; i++) {
        const s = field.stars[i];
        const p = projectStar(s, cx, cy, focal, 0, 0);
        const px = prev[i * 2];
        const py = prev[i * 2 + 1];
        const bright = 0.35 + p.near * 0.65;
        // Star colours evolve too: white/cyan, then violet, gold, rose.
        const palette = grow < 1
          ? ["255,255,255", "150,220,255"]
          : grow < 2.5
            ? ["255,255,255", "150,220,255", "205,170,255"]
            : grow < 4
              ? ["255,255,255", "150,220,255", "205,170,255", "255,214,140"]
              : ["255,255,255", "150,220,255", "205,170,255", "255,214,140", "255,170,205"];
        const rgb = palette[Math.min(palette.length - 1, Math.floor(s.tint * palette.length))];
        const col = `rgba(${rgb},${bright.toFixed(3)})`;
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = Math.max(0.6, s.size * (0.5 + p.near));
        if (streak > 0.05 && px !== 0) {
          ctx.beginPath();
          ctx.moveTo(px + (p.x - px) * (1 - streak * 0.85), py + (p.y - py) * (1 - streak * 0.85));
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, s.size * (0.5 + p.near), 0, Math.PI * 2);
          ctx.fill();
        }
        prev[i * 2] = p.x;
        prev[i * 2 + 1] = p.y;
      }

      // overdrive flash ring (localized)
      if (flight.overdrive && !reduced) {
        const rr = (Math.min(w, h) * 0.2) + ((t * 300) % (Math.min(w, h) * 0.3));
        ctx.strokeStyle = `rgba(120,255,255,${Math.max(0, 0.5 - rr / Math.min(w, h))})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ring Worlds: tilted rings grow around the flight centre.
      if (grow > 2.4) {
        const ringFade = Math.min(1, grow - 2.4);
        const rings = 2 + Math.floor(grow - 2.4);
        for (let ri = 0; ri < rings; ri++) {
          const rr = Math.min(w, h) * (0.24 + ri * 0.11) * (0.7 + ringFade * 0.3);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(reduced ? -0.32 : -0.32 + Math.sin(t * 0.12 + ri) * 0.05);
          ctx.scale(1, 0.34);
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(${(210 + hueShift + ri * 40) % 360},90%,74%,${0.34 * ringFade})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Black Hole Heart: a dark heart with a burning accretion ring
      // opens at the centre the ship flies toward.
      if (grow > 3.4) {
        const holeFade = Math.min(1, grow - 3.4);
        const hr = Math.min(w, h) * 0.075 * (0.4 + holeFade * 0.6);
        const disc = ctx.createRadialGradient(cx, cy, hr * 0.4, cx, cy, hr * 2.6);
        disc.addColorStop(0, `hsla(28,100%,72%,${0.85 * holeFade})`);
        disc.addColorStop(0.45, `hsla(335,95%,62%,${0.4 * holeFade})`);
        disc.addColorStop(1, "hsla(0,0%,0%,0)");
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.36);
        ctx.fillStyle = disc;
        ctx.beginPath();
        ctx.arc(0, 0, hr * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.arc(cx, cy, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `hsla(45,100%,82%,${0.9 * holeFade})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, hr * 1.06, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Infinity Bloom: the final form opens petal arcs around everything.
      if (grow > 4.3) {
        const bloomFade = Math.min(1, grow - 4.3);
        const petals = 12;
        for (let pi = 0; pi < petals; pi++) {
          const a = (pi / petals) * Math.PI * 2 + (reduced ? 0 : t * 0.05);
          const pr = Math.min(w, h) * (0.3 + bloomFade * 0.16);
          ctx.save();
          ctx.translate(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr);
          ctx.rotate(a + Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(0, 0, pr * 0.34, pr * 0.13, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(${(pi * 30 + hueShift) % 360},95%,76%,${0.4 * bloomFade})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Burned into the canvas so recordings carry the form with them.
      ctx.fillStyle = "rgba(190,233,255,0.75)";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText(`INFINITY DRIVE · ${evo.stage.name}`, 14, h - 14);

      // HUD
      if (hudRef.current) {
        const txt =
          `WARP ${wEff.toFixed(2)} · ${formatLightYears(flight.lightYears)} traveled · time dilation ${timeDilation(wEff).toFixed(2)}×`;
        if (hudRef.current.textContent !== txt) hudRef.current.textContent = txt;
      }
      if (evoRef.current) {
        const etxt = evo.final
          ? `Form ${evo.index + 1} of 6 · ${evo.stage.name} · final form`
          : `Form ${evo.index + 1} of 6 · ${evo.stage.name} · evolving to ${evo.next.name} ${Math.round(evo.progress * 100)}%`;
        if (evoRef.current.textContent !== etxt) evoRef.current.textContent = etxt;
      }
    }

    let raf = 0;
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const U = uiRef.current;
      flight.warp = clampWarp(U.warp);
      flight.overdrive = U.overdrive;
      if (U.playing && !reduced) {
        const wEff = stepFlight(flight, dt, steer.x, steer.y);
        stepStars(field, dt, wEff, steer.x, steer.y);
      } else if (U.playing && reduced) {
        stepFlight(flight, dt, steer.x, steer.y); // distance + evolution still accrue; starfield stays still
      }
      // steer eases toward drag target
      draw(now);
      raf = requestAnimationFrame(frame);
    }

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
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      steer.x = Math.max(-1, Math.min(1, steer.x + ((e.clientX - lx) / w) * 2));
      steer.y = Math.max(-1, Math.min(1, steer.y + ((e.clientY - ly) / h) * 2));
      lx = e.clientX;
      ly = e.clientY;
    }
    function onUp() {
      dragging = false;
      steer.x = 0;
      steer.y = 0;
    }
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerdown", onDown);
    };
  }, []);

  function stopRecording() {
    if (recRef.current?.recorder?.state === "recording") recRef.current.recorder.stop();
  }

  function startRecording() {
    setRecError("");
    const canvas = canvasRef.current;
    if (!canvas?.captureStream || typeof MediaRecorder === "undefined") {
      setRecError("Recording is not supported in this browser.");
      return;
    }
    const mime = pickRecordingMime((m) => MediaRecorder.isTypeSupported(m));
    let recorder;
    try {
      recorder = new MediaRecorder(
        canvas.captureStream(30),
        mime ? { mimeType: mime, videoBitsPerSecond: 8000000 } : undefined
      );
    } catch {
      setRecError("Recording could not start in this browser.");
      return;
    }
    const chunks = [];
    const startedAt = performance.now();
    recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    recorder.onstop = () => {
      clearInterval(recRef.current?.timer);
      clearTimeout(recRef.current?.cap);
      const seconds = Math.max(1, Math.round((performance.now() - startedAt) / 1000));
      const type = recorder.mimeType || mime || "video/webm";
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      setClip((old) => {
        if (old?.url) URL.revokeObjectURL(old.url);
        return { url, name: recordingFilename(new Date(), type, seconds), seconds };
      });
      setRecording(0);
      recRef.current = null;
    };
    recRef.current = {
      recorder,
      cap: setTimeout(stopRecording, MAX_RECORD_SECONDS * 1000),
      timer: setInterval(() => {
        setRecording(Math.max(0, Math.ceil(MAX_RECORD_SECONDS - (performance.now() - startedAt) / 1000)));
      }, 250),
    };
    setRecording(MAX_RECORD_SECONDS);
    recorder.start(250);
  }

  useEffect(() => () => {
    clearInterval(recRef.current?.timer);
    clearTimeout(recRef.current?.cap);
    if (recRef.current?.recorder?.state === "recording") recRef.current.recorder.stop();
  }, []);

  return (
    <>
    <div style={styles.page}>
      <canvas ref={canvasRef} style={styles.canvas} />
      <div style={styles.top}>
        <h1 style={styles.title}>Warp Flight</h1>
        <div ref={hudRef} style={styles.hud}>WARP 5.00</div>
        <div ref={evoRef} style={styles.evo}>Form 1 of 6 · Starfield · evolving to Nebula Bloom 0%</div>
        <div style={styles.hint}>Drag to steer · moving evolves the universe · REC records your flight</div>
      </div>
      <div style={styles.dock}>
        <OrbButton accent="#ffffff" ariaLabel={ui.playing ? "Pause" : "Play"} onClick={() => setUi({ ...ui, playing: !ui.playing })} style={{ alignSelf: 'center' }}>
          {ui.playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}<OrbLabel>{ui.playing ? "PAUSE" : "PLAY"}</OrbLabel>
        </OrbButton>
        <label style={styles.row}>Warp
          <input
            type="range" min="1" max={MAX_WARP} step="0.1" value={ui.warp}
            onChange={(e) => setUi({ ...ui, warp: parseFloat(e.target.value) })}
            style={styles.range} aria-label="Warp factor"
          />
          <span style={styles.warpNum}>{ui.warp.toFixed(1)}</span>
        </label>
        <OrbButton
          accent="#ff5078"
          active={ui.overdrive}
          ariaLabel="Punch it — hold for overdrive"
          onPointerDown={() => setUi({ ...uiRef.current, overdrive: true })}
          onPointerUp={() => setUi({ ...uiRef.current, overdrive: false })}
          onPointerLeave={() => setUi({ ...uiRef.current, overdrive: false })}
          onPointerCancel={() => setUi({ ...uiRef.current, overdrive: false })}
          style={{ alignSelf: 'center' }}
        >
          <BoltIcon size={13} /><OrbLabel>PUNCH</OrbLabel>
        </OrbButton>
        <OrbButton
          accent={recording ? "#ff5a5a" : "#ffffff"}
          active={!!recording}
          ariaLabel={recording ? "Stop recording" : `Record up to ${MAX_RECORD_SECONDS} seconds`}
          onClick={() => (recording ? stopRecording() : startRecording())}
          style={{ alignSelf: 'center' }}
        >
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: "50%", background: recording ? "#7a0d0d" : "#ff5a5a", display: "inline-block" }} />
          <OrbLabel>{recording ? `STOP ${recording}s` : "REC"}</OrbLabel>
        </OrbButton>
        {clip && !recording && (
          <OrbButton
            href={clip.url}
            download={clip.name}
            accent="#8fd8ff"
            ariaLabel={`Download recording, ${clip.seconds} seconds, ${clip.name}`}
            style={{ alignSelf: 'center' }}
          >
            <span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1 }}>⬇</span>
            <OrbLabel>SAVE</OrbLabel>
          </OrbButton>
        )}
        {recError && <span role="alert" style={styles.recError}>{recError}</span>}
      </div>
    </div>
    {/* Safari bottom-bar clearance: blank space under the fixed warp viewport */}
    <div aria-hidden="true" style={{ height: 'calc(4.5rem + env(safe-area-inset-bottom))' }} />
    </>
  );
}

const styles = {
  page: { position: "fixed", inset: 0, background: "#020208", color: "#fff", overflow: "hidden", fontFamily: "system-ui, -apple-system, sans-serif", userSelect: "none" },
  canvas: { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "crosshair" },
  top: { position: "absolute", top: "calc(env(safe-area-inset-top, 0px) + 54px)", left: 0, right: 0, zIndex: 5, padding: "18px 22px", pointerEvents: "none", background: "linear-gradient(to bottom, rgba(0,0,0,.55), transparent)" },
  title: { margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: 4, textTransform: "uppercase", color: "#bfe9ff" },
  hud: { marginTop: 6, fontSize: 14, fontWeight: 600, letterSpacing: 1, color: "#8fd8ff" },
  evo: { marginTop: 3, fontSize: 13, fontWeight: 600, letterSpacing: 0.5, color: "#d9b8ff" },
  recError: { fontSize: 12, color: "#ffb3c4", alignSelf: "center" },
  hint: { marginTop: 4, fontSize: 13, opacity: 0.7 },
  dock: { position: "absolute", left: 12, right: 12, bottom: "calc(5rem + env(safe-area-inset-bottom))", zIndex: 5, display: "flex", gap: 12, alignItems: "center", justifyContent: "center", background: "linear-gradient(rgba(6,10,20,.84), rgba(6,10,20,.84)), url(/images/to-infinity-and-beyond/bg.webp)", backgroundSize: "cover", backgroundPosition: "center", border: "1px solid rgba(212,175,55,.35)", borderRadius: 14, padding: "10px 14px", backdropFilter: "blur(8px)", flexWrap: "wrap", boxShadow: "0 0 24px rgba(212,175,55,.12)" },
  btn: { background: "rgba(255,255,255,.08)", color: "#fff", border: "1px solid rgba(255,255,255,.25)", borderRadius: 8, padding: "8px 12px", fontSize: 13, cursor: "pointer" },
  row: { display: "flex", alignItems: "center", gap: 8, fontSize: 13 },
  range: { width: 150, accentColor: "#d4af37" },
  warpNum: { minWidth: 30, fontWeight: 700, color: "#ffd700" },
};
