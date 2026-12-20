"use client";

// /lit-roads — Light Particle Road System, Merlin's design clarified
// 20 Dec 2026: the lights ARE the lines; winter light shines through
// snow; built-in sensors light up ahead of the vehicle; a clear thick
// coating over existing roads seals the concrete, no more potholes;
// barriers carry light lines too. Design visualisation — the physical
// system is concept/spec, not built, and the INFO panel says so.

import { useEffect, useRef, useState } from "react";
import {
  WAKE_AHEAD_M,
  lineBrightness,
  barrierBrightness,
  hazardPulse,
  snowGlow,
  coatingSheen,
} from "@/lib/lit-roads/model.js";
import { wrapBackground } from "@/lib/lit-roads/wraps.js";

const SEG_M = 6; // metres per road segment
const SEGMENTS = 42;

export default function LitRoadsPage() {
  const canvasRef = useRef(null);
  const stateRef = useRef({ pos: 0, speed: 14, steer: 0, snow: true, hazard: true });
  const [snow, setSnow] = useState(true);
  const [hazard, setHazard] = useState(true);
  const [speedKmh, setSpeedKmh] = useState(50);
  const [info, setInfo] = useState(true);

  useEffect(() => { stateRef.current.snow = snow; }, [snow]);
  useEffect(() => { stateRef.current.hazard = hazard; }, [hazard]);

  // INFO fades after 7 seconds; tap INFO brings it back (7-second rule).
  useEffect(() => {
    if (!info) return undefined;
    const t = setTimeout(() => setInfo(false), 7000);
    return () => clearTimeout(t);
  }, [info]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      st.pos += st.speed * dt;
      const W = canvas.width;
      const H = canvas.height;
      const horizon = H * 0.42;
      const tSec = now / 1000;

      // Night sky + snowfield / prairie shoulders.
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, "#05070f");
      sky.addColorStop(1, "#101a2e");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, horizon);
      ctx.fillStyle = st.snow ? "#aebfd4" : "#1c2418";
      ctx.fillRect(0, horizon, W, H - horizon);

      // Project a road point: x in lane units (-1..1 road edge), z metres ahead.
      const project = (x, z) => {
        const scale = 1 / (1 + Math.max(0, z) * 0.055);
        const curve = Math.sin((st.pos + z) * 0.008) * 0.35;
        const cx = W / 2 + (curve - st.steer * 0.4) * W * 0.22 * (1 - scale);
        return {
          x: cx + x * W * 0.46 * scale,
          y: horizon + (H - horizon) * scale * scale,
          scale,
        };
      };

      // Road surface, far to near, with sealed-coating sheen.
      for (let i = SEGMENTS - 1; i >= 0; i -= 1) {
        const z0 = i * SEG_M - (st.pos % SEG_M);
        const z1 = z0 + SEG_M;
        const a = project(-1, z0);
        const b = project(1, z0);
        const c = project(1, z1);
        const d = project(-1, z1);
        const sheen = coatingSheen(a.scale);
        ctx.fillStyle = st.snow
          ? `rgb(${58 + sheen * 90},${66 + sheen * 90},${82 + sheen * 100})`
          : `rgb(${26 + sheen * 70},${29 + sheen * 70},${38 + sheen * 80})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
        ctx.closePath(); ctx.fill();
      }

      // Snow layer over the road — lines glow UP THROUGH it.
      if (st.snow) {
        ctx.fillStyle = "rgba(220,232,248,0.34)";
        ctx.beginPath();
        const a = project(-1, 0); const b = project(1, 0);
        const c = project(1, SEGMENTS * SEG_M); const d = project(-1, SEGMENTS * SEG_M);
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
        ctx.closePath(); ctx.fill();
      }

      const hazardZ = 46 + Math.sin(tSec * 0.25) * 6;
      const pulse = hazardPulse(tSec);

      const drawLine = (x, colour, widthM, dashed) => {
        for (let i = SEGMENTS - 1; i >= 0; i -= 1) {
          const z0 = i * SEG_M - (st.pos % SEG_M);
          if (dashed && Math.floor((st.pos + z0) / SEG_M) % 2 === 0) continue;
          const z1 = z0 + SEG_M;
          const bright = lineBrightness(z0);
          const glow = snowGlow(bright, st.snow ? 0.75 : 0);
          const isHazard = st.hazard && Math.abs(z0 - hazardZ) < SEG_M * 1.5;
          const p0 = project(x, z0);
          const p1 = project(x, z1);
          ctx.lineCap = "round";
          // Halo first (snow spreads it), then the line core itself.
          ctx.strokeStyle = isHazard
            ? `rgba(255,60,60,${0.35 * pulse * glow.halo})`
            : `rgba(255,205,110,${0.30 * glow.halo})`;
          ctx.lineWidth = Math.max(1, widthM * W * 0.012 * p0.scale * (st.snow ? 3.2 : 2.0));
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          ctx.strokeStyle = isHazard
            ? `rgba(255,${70 + pulse * 60},70,${Math.min(1, glow.core + 0.25 * pulse)})`
            : colour.replace("A", String(Math.min(1, glow.core)));
          ctx.lineWidth = Math.max(1, widthM * W * 0.012 * p0.scale);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
      };

      // THE LIGHTS ARE THE LINES: edge lines solid, centre line dashed.
      drawLine(-0.92, "rgba(255,220,150,A)", 1.5, false);
      drawLine(0.92, "rgba(255,220,150,A)", 1.5, false);
      drawLine(0, "rgba(255,240,200,A)", 1.3, true);

      // BARRIERS TOO: guardrail posts + a light line along each rail,
      // waking with the same sensor wake.
      for (const side of [-1.18, 1.18]) {
        for (let i = SEGMENTS - 1; i >= 0; i -= 1) {
          const z0 = i * SEG_M - (st.pos % SEG_M);
          const z1 = z0 + SEG_M;
          const bright = barrierBrightness(z0);
          const glow = snowGlow(bright, st.snow ? 0.6 : 0);
          const isHazard = st.hazard && Math.abs(z0 - hazardZ) < SEG_M * 1.5;
          const p0 = project(side, z0);
          const p1 = project(side, z1);
          const railH = H * 0.055 * p0.scale;
          // Post
          ctx.strokeStyle = `rgba(140,155,180,${0.25 + 0.55 * bright})`;
          ctx.lineWidth = Math.max(1, W * 0.006 * p0.scale);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p0.x, p0.y - railH); ctx.stroke();
          // Rail light line
          ctx.strokeStyle = isHazard
            ? `rgba(255,70,70,${Math.min(1, glow.core + 0.3 * pulse)})`
            : `rgba(255,214,140,${Math.min(1, glow.core)})`;
          ctx.lineWidth = Math.max(1, W * 0.008 * p0.scale);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y - railH);
          ctx.lineTo(p1.x, p1.y - H * 0.055 * p1.scale);
          ctx.stroke();
        }
      }

      // Falling snow.
      if (st.snow) {
        ctx.fillStyle = "rgba(240,246,255,0.8)";
        for (let i = 0; i < 90; i += 1) {
          const fx = ((i * 137.5 + tSec * 24 * (1 + (i % 5) * 0.2)) % W);
          const fy = ((i * 89.3 + tSec * 60 * (1 + (i % 3) * 0.3)) % H);
          ctx.fillRect(fx, fy, 2, 2);
        }
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const setSpeed = (kmh) => {
    const clamped = Math.max(0, Math.min(110, kmh));
    setSpeedKmh(clamped);
    stateRef.current.speed = clamped / 3.6;
  };
  const steer = (dir) => {
    stateRef.current.steer = Math.max(-1, Math.min(1, stateRef.current.steer + dir * 0.25));
  };
  const goFull = () => {
    const el = canvasRef.current?.parentElement;
    if (el && el.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  const orb = (label, glyph, onClick, active) => (
    <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        style={{
          width: 54, height: 54, borderRadius: "50%",
          border: active ? "2px solid #ffd97a" : "2px solid rgba(255,217,122,0.45)",
          background: "rgba(10,13,24,0.92)", color: "#ffe9b8",
          fontSize: 19, cursor: "pointer",
          boxShadow: active ? "0 0 14px rgba(255,205,110,0.55)" : "none",
        }}
      >
        {glyph}
      </button>
      <span style={{ fontSize: 10, letterSpacing: 1, color: "#ffe9b8", textShadow: "0 1px 3px #000" }}>
        {label}
      </span>
    </div>
  );

  return (
    <main style={{ position: "fixed", inset: 0, background: "#05070f", overflow: "hidden", fontFamily: "system-ui, sans-serif" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />

      <header
        style={{
          position: "absolute", top: 12, left: 12, right: 92,
          padding: "10px 14px", borderRadius: 14, color: "#ffe9b8",
          ...wrapBackground("header-plate", 0.9),
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 2 }}>LIT ROADS</div>
        <div style={{ fontSize: 12, opacity: 0.9 }}>
          The lights are the lines. Sensors wake them {Math.round(WAKE_AHEAD_M * 3.281)} ft ahead.
        </div>
      </header>

      <div style={{ position: "absolute", top: 12, right: 12 }}>
        {orb("FULL", "⛶", goFull, false)}
      </div>

      {info && (
        <section
          style={{
            position: "absolute", left: 12, right: 12, bottom: 118,
            padding: "12px 14px", borderRadius: 14, color: "#f4ecd8",
            fontSize: 13, lineHeight: 1.45, ...wrapBackground("info-panel", 0.92),
          }}
        >
          Merlin&apos;s design: the lane and edge <strong>lines themselves are the lights</strong>.
          In winter the light <strong>shines through the snow</strong>. Built-in sensors
          light the road <strong>ahead of your vehicle</strong>, with a gentle trail behind.
          A <strong>clear thick coating</strong> over roads already built seals the concrete —
          no water in, no freeze-thaw, <strong>no more potholes</strong>. <strong>Barriers
          carry light lines too.</strong> A hazard ahead pulses red in the lines.
          This is a design visualisation — the physical system is concept/spec, not built yet.
        </section>
      )}

      <nav
        style={{
          position: "absolute", left: 0, right: 0, bottom: 14,
          display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap",
          padding: "0 84px 0 12px",
        }}
      >
        {orb("LEFT", "←", () => steer(-1), false)}
        {orb("RIGHT", "→", () => steer(1), false)}
        {orb("SLOWER", "−", () => setSpeed(speedKmh - 10), false)}
        {orb(`${speedKmh}`, "◉", () => setSpeed(50), false)}
        {orb("FASTER", "+", () => setSpeed(speedKmh + 10), false)}
        {orb("SNOW", "❄", () => setSnow(!snow), snow)}
        {orb("HAZARD", "⚠", () => setHazard(!hazard), hazard)}
        {orb("INFO", "i", () => setInfo(!info), info)}
      </nav>
    </main>
  );
}
