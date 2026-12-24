"use client";

import { useEffect, useRef, useState } from "react";
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { IcBolt, IcCloudRain, IcPause, IcPlay } from "@/app/artemis-ui/icons";
import {
  mulberry32, buildBolt, makeRain, stepRain, nextStrikeDelayAt,
  flashEnvelope, furyProfile, RECORD_MAX_MS,
} from "./engine.js";

/**
 * Storm Bolt — tap the sky to call lightning.
 * Every surface texture-wrapped (catalog lightning-bolt wraps, mirrored
 * in every edge): sky, clouds, city, ground, rain, bolts, panels, orbs.
 * Fury is a TRUE 0-100 scale: furyProfile() drives strike cadence, rain
 * density/speed/wind, fork depth, bolt life/width, flash, cloud cover.
 * REC records the canvas up to 30 seconds, then offers the file download.
 */
const WRAPS = {
  sky: "/textures/worlds-water-nature/lightning-bolt-background.jpg",
  hero: "/textures/worlds-water-nature/lightning-bolt-hero.jpg",
  panel: "/textures/worlds-water-nature/lightning-bolt-panel.jpg",
  orbs: "/textures/worlds-water-nature/lightning-bolt-orbs.jpg",
  letter: "/textures/worlds-water-nature/lightning-bolt-letter.jpg",
};

function mirroredPattern(ctx, img, tile) {
  const c = document.createElement("canvas");
  c.width = tile * 2; c.height = tile * 2;
  const g = c.getContext("2d");
  for (const [x, y, fx, fy] of [[0, 0, 1, 1], [tile, 0, -1, 1], [0, tile, 1, -1], [tile, tile, -1, -1]]) {
    g.save();
    g.translate(x + (fx < 0 ? tile : 0), y + (fy < 0 ? tile : 0));
    g.scale(fx, fy);
    g.drawImage(img, 0, 0, tile, tile);
    g.restore();
  }
  return ctx.createPattern(c, "repeat");
}

export default function LightningBoltPage() {
  const canvasRef = useRef(null);
  const simRef = useRef(null);
  const recRef = useRef(null);
  const [storm, setStorm] = useState(false);
  const [rainOn, setRainOn] = useState(true);
  const [fury, setFury] = useState(70);
  const [strikes, setStrikes] = useState(0);
  const [paused, setPaused] = useState(false);
  const [recording, setRecording] = useState(0);
  const [clip, setClip] = useState(null);
  const [recError, setRecError] = useState("");
  const profile = furyProfile(fury / 100);

  const paramsRef = useRef({ storm, rainOn, fury, paused });
  useEffect(() => {
    paramsRef.current = { storm, rainOn, fury, paused };
    if (simRef.current?.rebuildRain) simRef.current.rebuildRain();
  }, [storm, rainOn, fury, paused]);

  useEffect(() => {
    document.title = "Storm Bolt";
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    const patterns = {};
    for (const [key, src] of Object.entries(WRAPS)) {
      const img = new Image();
      img.onload = () => { patterns[key] = mirroredPattern(ctx, img, key === "sky" ? 420 : 200); };
      img.src = src;
    }
    let rng = mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
    const sim = { bolts: [], clouds: [], rain: [], flashAt: -1e9, flashStrength: 0, nextAuto: performance.now() + 2500, running: true };
    simRef.current = sim;
    function rebuildRain() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const p = furyProfile(paramsRef.current.fury / 100);
      sim.rain = makeRain(Math.round(((w * h) / 5200) * p.rainDensity), w, h, rng);
    }
    sim.rebuildRain = rebuildRain;
    rebuildRain();
    for (let i = 0; i < 14; i++) {
      sim.clouds.push({ x: rng(), y: rng() * 0.35, s: 120 + rng() * 220, v: 0.004 + rng() * 0.012, a: 0.10 + rng() * 0.12 });
    }
    function strike(x, y) {
      const p = furyProfile(paramsRef.current.fury / 100);
      const segs = buildBolt(x, -20, x + (rng() - 0.5) * 160, y, rng, {
        displace: p.displace, branchChance: p.branchChance, maxForkGen: p.maxForkGen, minLen: 10,
      });
      sim.bolts.push({ segs, born: performance.now(), life: p.boltLife * (0.75 + rng() * 0.5), hue: 185 + rng() * 25 });
      while (sim.bolts.length > p.maxBolts) sim.bolts.shift();
      sim.flashAt = performance.now();
      sim.flashStrength = p.flashStrength;
      setStrikes((s) => s + 1);
    }
    sim.strikeAt = (x, y) => strike(x, y);
    function drawClouds(w, h, t, p) {
      const count = Math.max(1, Math.round(sim.clouds.length * p.cloudCover));
      for (let i = 0; i < count; i++) {
        const c = sim.clouds[i];
        const cx = ((c.x + t * c.v * p.cloudSpeed) % 1.3 - 0.15) * w;
        const cy = c.y * h;
        ctx.save();
        ctx.globalAlpha = Math.min(1, c.a * 3.2 * p.cloudAlpha);
        ctx.beginPath();
        ctx.ellipse(cx, cy, c.s, c.s * 0.38, 0, 0, Math.PI * 2);
        ctx.clip();
        if (patterns.hero) {
          ctx.translate(cx - c.s, cy - c.s * 0.38);
          ctx.fillStyle = patterns.hero;
          ctx.fillRect(0, 0, c.s * 2, c.s * 0.76);
        } else {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, c.s);
          g.addColorStop(0, "rgba(40,60,95,0.5)");
          g.addColorStop(1, "rgba(40,60,95,0)");
          ctx.fillStyle = g;
          ctx.fillRect(cx - c.s, cy - c.s, c.s * 2, c.s * 2);
        }
        ctx.restore();
      }
    }
    function drawBolt(b, now, p) {
      const age = now - b.born;
      const fade = Math.max(0, 1 - age / b.life);
      const alpha = fade * (0.55 + 0.45 * Math.abs(Math.sin(age * 0.09)));
      for (const pass of [0, 1]) {
        ctx.lineCap = "round";
        for (const s of b.segs) {
          if (pass === 0) {
            const wrapped = patterns.letter && s.gen === 0;
            ctx.strokeStyle = wrapped ? patterns.letter : `hsla(${b.hue},100%,60%,${0.28 * alpha})`;
            ctx.globalAlpha = wrapped ? 0.35 * alpha : 1;
            ctx.lineWidth = p.glowWidth * (s.gen > 0 ? 0.55 : 1);
          } else {
            ctx.strokeStyle = `hsla(${b.hue},100%,92%,${0.95 * alpha})`;
            ctx.globalAlpha = 1;
            ctx.lineWidth = s.gen > 0 ? p.coreWidth * 0.55 : p.coreWidth;
          }
          ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    let last = performance.now();
    function frame(now) {
      if (!sim.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const params = paramsRef.current;
      const p = furyProfile(params.fury / 100);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const t = now / 1000;
      if (!params.paused) {
        if (params.storm && now > sim.nextAuto && !reduced) {
          strike(rng() * w, h * (0.35 + rng() * 0.5));
          sim.nextAuto = now + nextStrikeDelayAt(rng, params.fury / 100);
        }
        if (params.rainOn && !reduced) stepRain(sim.rain, dt * p.rainSpeed, w, h, p.wind / Math.max(0.2, p.rainSpeed));
        sim.bolts = sim.bolts.filter((b) => now - b.born < b.life);
      }
      if (patterns.sky) { ctx.fillStyle = patterns.sky; ctx.fillRect(0, 0, w, h); }
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "rgba(4,6,15,0.72)");
      sky.addColorStop(0.6, "rgba(7,11,24,0.55)");
      sky.addColorStop(1, "rgba(10,15,30,0.78)");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      const fl = flashEnvelope(now - sim.flashAt);
      if (fl > 0.01) { ctx.fillStyle = `rgba(160,220,255,${sim.flashStrength * fl})`; ctx.fillRect(0, 0, w, h); }
      drawClouds(w, h, t, p);
      let bx = 0, i = 0;
      while (bx < w) {
        const bw = 30 + ((i * 53) % 47);
        const bh = 40 + ((i * 97) % 120);
        ctx.save();
        ctx.beginPath(); ctx.rect(bx, h - bh, bw, bh); ctx.clip();
        if (patterns.panel) {
          ctx.translate(bx, h - bh);
          ctx.fillStyle = patterns.panel;
          ctx.fillRect(0, 0, bw, bh);
          ctx.translate(-bx, -(h - bh));
        }
        ctx.fillStyle = "rgba(5,7,13,0.82)";
        ctx.fillRect(bx, h - bh, bw, bh);
        ctx.fillStyle = "rgba(255,214,140,0.75)";
        for (let wy = h - bh + 8; wy < h - 8; wy += 14) {
          for (let wx = bx + 5; wx < bx + bw - 5; wx += 11) {
            if (((wx * 31 + wy * 17) % 7) < 2) ctx.fillRect(wx, wy, 4, 6);
          }
        }
        ctx.restore();
        bx += bw + 6; i++;
      }
      if (patterns.orbs) {
        ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = patterns.orbs;
        ctx.fillRect(0, h - 14, w, 14); ctx.restore();
      }
      if (params.rainOn) {
        const slant = p.wind * 0.02;
        ctx.strokeStyle = `rgba(140,190,240,${0.16 + 0.3 * p.fury})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const d of sim.rain) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - slant, d.y + d.len * p.rainLength); }
        ctx.stroke();
      }
      for (const b of sim.bolts) drawBolt(b, now, p);
      for (const b of sim.bolts) {
        const fade = Math.max(0, 1 - (now - b.born) / b.life);
        if (fade <= 0) continue;
        let maxY = 0, ix = 0;
        for (const s of b.segs) if (s.gen === 0 && s.y2 > maxY) { maxY = s.y2; ix = s.x2; }
        const g = ctx.createRadialGradient(ix, maxY, 0, ix, maxY, p.impactRadius);
        g.addColorStop(0, `rgba(180,230,255,${p.impactAlpha * fade})`);
        g.addColorStop(1, "rgba(180,230,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(ix, maxY, p.impactRadius, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduced) requestAnimationFrame(frame);
    }
    function onTap(e) {
      const r = canvas.getBoundingClientRect();
      strike(e.clientX - r.left, e.clientY - r.top);
    }
    canvas.addEventListener("pointerdown", onTap);
    if (reduced) { strike(canvas.clientWidth / 2, canvas.clientHeight * 0.7); frame(performance.now()); }
    else requestAnimationFrame(frame);
    return () => {
      sim.running = false;
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onTap);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    const mime = ["video/webm;codecs=vp9", "video/webm", "video/mp4"]
      .find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } });
    let recorder;
    try {
      recorder = new MediaRecorder(canvas.captureStream(30), mime ? { mimeType: mime } : undefined);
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
      const ext = type.includes("mp4") ? "mp4" : "webm";
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      setClip((old) => { if (old?.url) URL.revokeObjectURL(old.url); return { url, name: `storm-bolt-${seconds}s.${ext}`, seconds }; });
      setRecording(0);
      recRef.current = null;
    };
    recRef.current = {
      recorder,
      cap: setTimeout(stopRecording, RECORD_MAX_MS),
      timer: setInterval(() => {
        setRecording(Math.max(0, Math.ceil((RECORD_MAX_MS - (performance.now() - startedAt)) / 1000)));
      }, 250),
    };
    setRecording(30);
    recorder.start(250);
  }
  useEffect(() => () => {
    clearInterval(recRef.current?.timer);
    clearTimeout(recRef.current?.cap);
    if (recRef.current?.recorder?.state === "recording") recRef.current.recorder.stop();
  }, []);

  const panelBg = {
    backgroundImage: `linear-gradient(rgba(4,8,18,0.84), rgba(4,8,18,0.84)), url(${WRAPS.panel})`,
    backgroundSize: "auto, 180px",
    border: "1px solid rgba(154,220,255,0.25)", borderRadius: 14, padding: 12,
  };
  const lbl = { fontSize: 11, letterSpacing: 1.5, color: "#5f7fa6", textTransform: "uppercase" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#04060f", color: "#cfeaff", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", overflow: "hidden" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none", cursor: "crosshair", zIndex: 1 }} />
      <div style={{ position: "absolute", top: 12, left: 12, right: 12, zIndex: 2, display: "flex", justifyContent: "space-between", gap: 10, pointerEvents: "none" }}>
        <div style={panelBg}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, letterSpacing: 2, color: "#9adcff" }}><IcBolt /> STORM BOLT</div>
          <div style={{ color: "#5f7fa6", fontSize: 11, marginTop: 2 }}>tap the sky to call lightning</div>
          <div style={{ color: "#5f7fa6", fontSize: 11, marginTop: 4 }}>
            strikes {strikes}{storm ? ` · storm live · ~${profile.strikesPerMinute}/min` : ""}
          </div>
        </div>
        <div style={{ ...panelBg, textAlign: "right" }}>
          <div style={lbl}>Fury {profile.percent}%</div>
          <div style={{ color: "#9adcff", fontSize: 13, marginTop: 2 }}>{profile.label}</div>
          <div style={{ color: "#5f7fa6", fontSize: 11, marginTop: 2 }}>
            rain ×{profile.rainDensity.toFixed(2)} · wind {Math.round(profile.wind)} px/s
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 12, right: 12, bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 2, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
        <OrbButton accent="#9adcff" ariaLabel={storm ? "Calm the storm" : "Summon storm"} onClick={() => setStorm(!storm)}>
          <IcBolt /><OrbLabel>{storm ? "CALM" : "STORM"}</OrbLabel>
        </OrbButton>
        <OrbButton accent="#9adcff" ariaLabel={`Rain ${rainOn ? "on" : "off"}`} onClick={() => setRainOn(!rainOn)}>
          <IcCloudRain /><OrbLabel>{rainOn ? "RAIN ON" : "RAIN OFF"}</OrbLabel>
        </OrbButton>
        <OrbButton accent="#9adcff" ariaLabel={paused ? "Resume" : "Pause"} onClick={() => setPaused(!paused)}>
          {paused ? <IcPlay /> : <IcPause />}<OrbLabel>{paused ? "RESUME" : "PAUSE"}</OrbLabel>
        </OrbButton>
        <OrbButton accent={recording ? "#ff5a5a" : "#9adcff"} ariaLabel={recording ? "Stop recording" : "Record up to 30 seconds"}
          onClick={() => (recording ? stopRecording() : startRecording())}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: "50%", background: recording ? "#ff5a5a" : "#cfeaff", display: "inline-block" }} />
          <OrbLabel>{recording ? `STOP ${recording}s` : "REC 30s"}</OrbLabel>
        </OrbButton>
        {clip && !recording && (
          <a href={clip.url} download={clip.name} aria-label={`Download recording ${clip.seconds} seconds`}
            style={{ ...panelBg, color: "#9adcff", fontSize: 12, textDecoration: "none", padding: "10px 14px" }}>
            ⬇ {clip.name}
          </a>
        )}
        <div style={{ ...panelBg, display: "flex", alignItems: "center", gap: 10, flex: "1 1 220px", maxWidth: 420 }}>
          <span style={lbl}>Fury</span>
          <input type="range" min={0} max={100} step={1} value={fury}
            style={{ flex: 1 }} aria-label={`Fury ${profile.percent} percent, ${profile.label}`}
            onChange={(e) => setFury(Number(e.target.value))} />
          <span style={{ color: "#9adcff", fontSize: 12, minWidth: 38, textAlign: "right" }}>{profile.percent}%</span>
        </div>
      </div>
      {recError && (
        <div role="status" style={{ position: "absolute", left: 12, bottom: "calc(96px + env(safe-area-inset-bottom))", zIndex: 2, ...panelBg, color: "#ffb4b4", fontSize: 12 }}>{recError}</div>
      )}
    </div>
  );
}
