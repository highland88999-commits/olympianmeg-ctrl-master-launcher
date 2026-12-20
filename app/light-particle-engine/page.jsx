"use client";

import { useEffect, useRef, useState } from "react";
import {
  mulberry32,
  spawnParticle,
  stepParticle,
  particleColor,
} from "./engine.js";
import {
  MAX_RECORD_SECONDS,
  RESOLUTIONS,
  supportedFormats,
  fitResolution,
  secondsLeft,
  shouldStop,
  clipFileName,
  estimateMegabytes,
} from "@/lib/light-particle/record.js";
import { wrapBackground } from "@/lib/light-particle/wraps.js";
import {
  PALETTES,
  paletteById,
  hueFromWheelPoint,
  wheelMarker,
  hslToHex,
  hexToHsl,
  addCustomColor,
  sanitizeCustomColors,
} from "@/lib/light-particle/colors.js";
import {
  BUILTIN_PRESETS,
  sanitizePreset,
  sanitizePresetList,
  upsertPreset,
  encodePresetCode,
  decodePresetCode,
  presetShareUrl,
  parsePresetFromSearch,
  shapePoint,
  applyCamera,
  thumbnailPoints,
} from "@/lib/light-particle/presets.js";
import MuseEngineChat from '@/components/muse/MuseEngineChat';

const BG = "/images/light-particle-engine/light-particle-engine-bg.webp";

// Inline SVG glyph system (zero image weight) — APOLLO amber/gold treatment.
const Ic = ({ children }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    style={{ flex: "none" }}>
    {children}
  </svg>
);
const IconPause = () => (<Ic><path d="M9 5v14M15 5v14" /></Ic>);
const IconPlay = () => (<Ic><path d="M8 5v14l11-7z" fill="currentColor" stroke="none" /></Ic>);
const IconStep = () => (<Ic><path d="M7 5v14l8-7z" fill="currentColor" stroke="none" /><path d="M17 5v14" /></Ic>);
const IconBurst = () => (<Ic><path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></Ic>);
const IconClear = () => (<Ic><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" /></Ic>);
const IconChevronDown = () => (<Ic><path d="M5 9l7 7 7-7" /></Ic>);
const IconSliders = () => (<Ic><path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="17" r="2" /></Ic>);
const IconRecord = () => (<Ic><circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" /></Ic>);
const IconStop = () => (<Ic><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none" /></Ic>);
const IconSave = () => (<Ic><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></Ic>);
const IconSpin = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#e8b93c" strokeWidth="3"
    strokeLinecap="round" aria-hidden="true" style={{ animation: "lpespin 0.9s linear infinite" }}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);

/**
 * Plain circle orb with its label beneath — the house control shape.
 * `wrapId` paints the orb face from the wrap registry (procedural
 * fallback today, returned art later, no layout change).
 */
function Orb({ label, onClick, wrapId, color = "#f3d98b", size = 56, children, ariaLabel, className }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flex: "none" }}>
      <button
        type="button"
        className={className ? `lpe-orb ${className}` : "lpe-orb"}
        aria-label={ariaLabel || label}
        onClick={onClick}
        style={{
          width: size, height: size, borderRadius: "50%", cursor: "pointer",
          border: "1px solid rgba(232,185,60,0.55)", color,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "inherit", padding: 0, touchAction: "manipulation",
          ...(wrapId ? wrapBackground(wrapId, 0.45) : { backgroundColor: "rgba(8,6,2,0.55)" }),
        }}
      >
        {children}
      </button>
      <span style={{ fontSize: 10, letterSpacing: 1.2, color: "#cbb877", textTransform: "uppercase", textAlign: "center", lineHeight: 1.2 }}>
        {label}
      </span>
    </div>
  );
}

/**
 * Light Particle Engine — interactive 2D particle laboratory.
 * Emitters, force fields, color modes, pause/step, and a 10-second
 * clip recorder that saves to the phone. Zero network.
 * Controls live in a horizontal panel along the bottom that scrolls
 * vertically and minimizes into a single orb.
 */
export default function LightParticleEnginePage() {
  const canvasRef = useRef(null);
  const simRef = useRef(null);
  const [emitterType, setEmitterType] = useState("fountain");
  const [fieldKind, setFieldKind] = useState("well");
  const [colorMode, setColorMode] = useState("prism"); // palette id, or "custom"
  const [hue, setHue] = useState(190);
  const [saturation, setSaturation] = useState(95);
  const [lightness, setLightness] = useState(60);
  const [spread, setSpread] = useState(60);
  const [customColors, setCustomColors] = useState([]);
  const [rate, setRate] = useState(220);
  const [speed, setSpeed] = useState(260);
  const [life, setLife] = useState(2.2);
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState({ count: 0, fps: 0 });
  const [seed, setSeed] = useState(1337);
  const [booted, setBooted] = useState(false); // styled loading veil while the lab warms up
  const [panelOpen, setPanelOpen] = useState(true);
  // Presets: a named look = shape + count + colour + motion + camera,
  // exact. Built-ins are Merlin's footage products; his own saves live
  // on this device. Shape "emitter" is the classic lab; torus/ribbon/
  // sphere draw a formation of `count` particles through the camera.
  const [shape, setShape] = useState("emitter");
  const [count, setCount] = useState(1600);
  const [waveAmp, setWaveAmp] = useState(0.18);
  const [waveFreq, setWaveFreq] = useState(4);
  const [spin, setSpin] = useState(0.35);
  const [camYaw, setCamYaw] = useState(0);
  const [camPitch, setCamPitch] = useState(18);
  const [camZoom, setCamZoom] = useState(1);
  const [savedPresets, setSavedPresets] = useState([]);
  const [activePresetId, setActivePresetId] = useState("");
  const [presetName, setPresetName] = useState("");
  const [shareCode, setShareCode] = useState("");
  const [importCode, setImportCode] = useState("");
  const [presetNote, setPresetNote] = useState("");

  // Recording: formats are probed from the device itself on mount —
  // the picker only ever offers what this browser can really make.
  const [formats, setFormats] = useState(null); // null = not probed yet
  const [formatId, setFormatId] = useState("");
  const [resolutionId, setResolutionId] = useState("720");
  const [recordState, setRecordState] = useState("idle"); // idle | recording | ready
  const [countdown, setCountdown] = useState(MAX_RECORD_SECONDS);
  const [clip, setClip] = useState(null); // { url, name, sizeMB, formatLabel, width, height }
  const [recordNote, setRecordNote] = useState("");
  const recorderRef = useRef(null);
  const recordRafRef = useRef(0);
  const recordTimerRef = useRef(0);
  const clipUrlRef = useRef("");

  useEffect(() => {
    const t = setTimeout(() => setBooted(true), 700);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canRecord = typeof window !== "undefined"
      && typeof window.MediaRecorder !== "undefined"
      && typeof window.HTMLCanvasElement !== "undefined"
      && typeof window.HTMLCanvasElement.prototype.captureStream === "function";
    const found = canRecord
      ? supportedFormats((mime) => window.MediaRecorder.isTypeSupported(mime))
      : [];
    setFormats(found);
    if (found.length) setFormatId(found[0].id);
  }, []);

  // Stop any recording and free the clip URL when leaving the page.
  useEffect(() => () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try { recorderRef.current.stop(); } catch { /* already stopped */ }
    }
    cancelAnimationFrame(recordRafRef.current);
    clearInterval(recordTimerRef.current);
    if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current);
  }, []);

  // Effective colour: a palette brings its own hue/spread/sat/light;
  // "custom" uses the wheel + sliders exactly as set.
  const activePalette = paletteById(colorMode);
  const effHue = activePalette ? activePalette.hue : hue;
  const effSpread = activePalette ? activePalette.spread : spread;
  const effSaturation = activePalette ? activePalette.saturation : saturation;
  const effLightness = activePalette ? activePalette.lightness : lightness;
  const engineMode = activePalette ? activePalette.mode : "custom";

  const paramsRef = useRef({});
  useEffect(() => {
    paramsRef.current = {
      emitterType, fieldKind, rate, speed, life, paused, seed,
      colorMode: engineMode, hue: effHue, spread: effSpread,
      saturation: effSaturation, lightness: effLightness,
      shape, count, waveAmp, waveFreq, spin, camYaw, camPitch, camZoom,
    };
  }, [emitterType, fieldKind, rate, speed, life, paused, seed, engineMode, effHue, effSpread, effSaturation, effLightness, shape, count, waveAmp, waveFreq, spin, camYaw, camPitch, camZoom]);

  // Saved custom colours live on this device.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("lpe-custom-colors");
      if (raw) setCustomColors(sanitizeCustomColors(JSON.parse(raw)));
    } catch { /* storage unavailable: swatches just start empty */ }
  }, []);

  function pickCustom(next) {
    if (next.hue !== undefined) setHue(next.hue);
    if (next.saturation !== undefined) setSaturation(next.saturation);
    if (next.lightness !== undefined) setLightness(next.lightness);
    if (next.spread !== undefined) setSpread(next.spread);
    setColorMode("custom");
  }

  function saveCustomColor() {
    const next = addCustomColor(customColors, { hue: effHue, saturation: effSaturation, lightness: effLightness });
    setCustomColors(next);
    try { window.localStorage.setItem("lpe-custom-colors", JSON.stringify(next)); } catch { /* honest: swatch still shows this visit */ }
  }

  // The exact look on screen right now, as a preset.
  function currentPreset(name) {
    return sanitizePreset({
      name: name || presetName || "My preset",
      shape, count,
      color: { mode: colorMode, hue: effHue, saturation: effSaturation, lightness: effLightness, spread: effSpread },
      motion: { emitterType, fieldKind, rate, speed, life, seed, waveAmp, waveFreq, spin },
      camera: { yaw: camYaw, pitch: camPitch, zoom: camZoom },
    });
  }

  // Tap-load: every parameter lands exactly as saved — shape, count,
  // colour, motion and camera. A palette only stays selected when its
  // values match the preset exactly; otherwise custom carries the
  // exact numbers so nothing is silently overridden.
  function loadPreset(input) {
    const p = sanitizePreset(input);
    if (!p) { setPresetNote("That preset could not be read. Nothing changed."); return false; }
    setShape(p.shape);
    setCount(p.count);
    const pal = paletteById(p.color.mode);
    const palExact = pal && pal.hue === p.color.hue && pal.saturation === p.color.saturation
      && pal.lightness === p.color.lightness && pal.spread === p.color.spread;
    setHue(p.color.hue);
    setSaturation(p.color.saturation);
    setLightness(p.color.lightness);
    setSpread(p.color.spread);
    setColorMode(palExact ? pal.id : "custom");
    setEmitterType(p.motion.emitterType);
    setFieldKind(p.motion.fieldKind);
    setRate(p.motion.rate);
    setSpeed(p.motion.speed);
    setLife(p.motion.life);
    setSeed(p.motion.seed);
    setWaveAmp(p.motion.waveAmp);
    setWaveFreq(p.motion.waveFreq);
    setSpin(p.motion.spin);
    setCamYaw(p.camera.yaw);
    setCamPitch(p.camera.pitch);
    setCamZoom(p.camera.zoom);
    setActivePresetId(p.id);
    setPresetName(p.name);
    setShareCode(encodePresetCode(p));
    simRef.current?.reseed(p.motion.seed);
    setPresetNote(`Loaded "${p.name}" — ${p.shape}, ${p.count} particles, exact colour, motion and camera.`);
    return true;
  }

  function savePreset() {
    const p = currentPreset(presetName.trim() || `My preset ${savedPresets.length + 1}`);
    const next = upsertPreset(savedPresets, p);
    setSavedPresets(next);
    setActivePresetId(p.id);
    setPresetName(p.name);
    setShareCode(encodePresetCode(p));
    try { window.localStorage.setItem("lpe-presets", JSON.stringify(next)); } catch { /* honest below */ }
    setPresetNote(`Saved "${p.name}" to your gallery on this device. Tap it any time to load it exactly.`);
  }

  function deletePreset(id) {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    try { window.localStorage.setItem("lpe-presets", JSON.stringify(next)); } catch { /* gallery still updates this visit */ }
    setPresetNote("Removed from your gallery.");
  }

  async function copyText(text, okNote) {
    try {
      await navigator.clipboard.writeText(text);
      setPresetNote(okNote);
      return true;
    } catch {
      setPresetNote("Copy was blocked here — the code below is yours to select and copy by hand.");
      return false;
    }
  }

  async function copyShareLink() {
    const p = currentPreset(presetName.trim() || "My preset");
    const url = presetShareUrl(window.location.origin, p);
    setShareCode(encodePresetCode(p));
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `Light Particle Engine — ${p.name}`, url });
        setPresetNote("Share sheet opened. Whoever opens the link gets this exact look.");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    await copyText(url, "Share link copied. Whoever opens it gets this exact look.");
  }

  function importPreset() {
    const p = decodePresetCode(importCode);
    if (!p) { setPresetNote("That code or link did not read as a preset. Check it and try again — nothing changed."); return; }
    if (loadPreset(p)) setImportCode("");
  }

  // Saved presets + a shared ?preset= link load on arrival.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("lpe-presets");
      if (raw) setSavedPresets(sanitizePresetList(JSON.parse(raw)));
    } catch { /* storage unavailable: gallery is built-ins this visit */ }
    const shared = parsePresetFromSearch(window.location.search);
    if (shared) loadPreset(shared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = "Light Particle Engine";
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

    let rng = mulberry32(paramsRef.current.seed);
    const sim = {
      particles: [],
      field: { x: 0, y: 0, placed: false },
      t: 0,
      emitAcc: 0,
      frames: 0,
      lastFpsT: performance.now(),
      running: true,
      stepOnce: false,
    };
    simRef.current = sim;

    function emitterAt(w, h) {
      const p = paramsRef.current;
      return {
        type: p.emitterType,
        x: w / 2,
        y: p.emitterType === "fountain" ? h * 0.85 : h / 2,
        speed: p.speed,
        life: p.life,
        spread: 0.7,
        radius: Math.min(w, h) * 0.18,
        clockwise: true,
        hueSpread: p.spread ?? 60,
        size: 2.4,
      };
    }

    function activeFields(w, h) {
      const p = paramsRef.current;
      const f = sim.field.placed ? sim.field : { x: w / 2, y: h / 2 };
      if (p.fieldKind === "none") return [{ kind: "gravity", strength: 120 }];
      if (p.fieldKind === "turbulence") return [{ kind: "turbulence", strength: 0.55, scale: 1 }];
      if (p.fieldKind === "wind") return [{ kind: "wind", dx: 1, dy: 0.1, strength: 90 }];
      return [{ kind: p.fieldKind, x: f.x, y: f.y, strength: 9e6 }];
    }

    function burst(n) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      for (let i = 0; i < n; i++) {
        sim.particles.push(spawnParticle(emitterAt(w, h), rng, paramsRef.current.hue ?? 190));
      }
    }

    function advance(dt) {
      const p = paramsRef.current;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      sim.t += dt;
      // Formation shapes (torus/ribbon/sphere) are the look; the
      // emitter rests so it cannot bury the shape. Bursts still fly.
      sim.emitAcc += (p.shape && p.shape !== "emitter" ? 0 : p.rate) * dt;
      const emitter = emitterAt(w, h);
      while (sim.emitAcc >= 1 && sim.particles.length < 4000) {
        sim.emitAcc -= 1;
        sim.particles.push(spawnParticle(emitter, rng, p.hue ?? 190));
      }
      const fields = activeFields(w, h);
      const alive = [];
      for (const pt of sim.particles) {
        if (stepParticle(pt, fields, sim.t, dt)) alive.push(pt);
      }
      sim.particles = alive;
    }

    function draw() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const p = paramsRef.current;
      ctx.fillStyle = "#020409";
      ctx.fillRect(0, 0, w, h);

      // faint grid floor for depth
      ctx.strokeStyle = "rgba(60,80,120,0.12)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 64) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 64) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      if (sim.field.placed) {
        const f = sim.field;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 46);
        const c = p.fieldKind === "repulsor" ? "255,120,80" : "90,200,255";
        g.addColorStop(0, `rgba(${c},0.5)`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, 46, 0, Math.PI * 2); ctx.fill();
      }

      if (p.shape && p.shape !== "emitter") {
        const n = Math.max(50, Math.min(4000, Math.floor(p.count || 1600)));
        const scale = Math.min(w, h) * 0.37 * (p.camZoom || 1);
        const cx = w / 2;
        const cy = h * 0.44;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < n; i++) {
          const pt3 = applyCamera(
            shapePoint(p.shape, i, n, sim.t, { waveAmp: p.waveAmp, waveFreq: p.waveFreq, spin: p.spin }),
            { yaw: p.camYaw, pitch: p.camPitch },
          );
          const depth = Math.max(0.25, Math.min(1, 0.62 + pt3.z * 0.45));
          const hue = ((p.hue + (pt3.u - 0.5) * (p.spread ?? 60)) % 360 + 360) % 360;
          const x = cx + pt3.x * scale;
          const y = cy - pt3.y * scale;
          const r = 1.15 * depth + 0.35;
          ctx.fillStyle = `hsla(${hue},${p.saturation ?? 95}%,${p.lightness ?? 60}%,${0.16 * depth})`;
          ctx.beginPath(); ctx.arc(x, y, r * 3.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `hsla(${hue},100%,${Math.min(92, (p.lightness ?? 60) + 26)}%,${0.92 * depth})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      for (const pt of sim.particles) {
        const c = particleColor(pt, p.colorMode);
        const fade = Math.max(0, pt.life / pt.maxLife);
        if (p.colorMode === "custom") {
          // wheel/palette colour exactly as picked, fading with life
          c.sat = p.saturation ?? 95;
          c.light = Math.max(10, (p.lightness ?? 60) * (0.4 + 0.6 * fade));
        }
        const r = pt.size * (0.5 + fade * 0.8);
        // localized glow: small radial gradient per particle
        const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 3);
        g.addColorStop(0, `hsla(${c.hue},${c.sat}%,${c.light}%,${0.9 * fade})`);
        g.addColorStop(1, `hsla(${c.hue},${c.sat}%,${c.light}%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `hsla(${c.hue},100%,88%,${0.95 * fade})`;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    function frame(now) {
      if (!sim.running) return;
      const p = paramsRef.current;
      const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
      frame.last = now;
      if (!p.paused || sim.stepOnce) {
        sim.stepOnce = false;
        advance(dt);
      }
      draw();
      sim.frames += 1;
      if (now - sim.lastFpsT > 500) {
        const fps = Math.round((sim.frames * 1000) / (now - sim.lastFpsT));
        sim.frames = 0;
        sim.lastFpsT = now;
        const formation = p.shape && p.shape !== "emitter" ? Math.floor(p.count || 0) : 0;
        setStats({ count: sim.particles.length + formation, fps });
      }
      if (!reduced) requestAnimationFrame(frame);
    }

    if (reduced) {
      advance(0.016);
      draw();
      setStats({ count: sim.particles.length, fps: 0 });
    } else {
      requestAnimationFrame(frame);
    }

    let lastTapAt = 0;
    function onPointerDown(e) {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (e.shiftKey) {
        sim.field = { x, y, placed: true };
        return;
      }
      const now = performance.now();
      if (now - lastTapAt < 320) {
        // double-tap clears (touch has no dblclick)
        sim.particles = [];
        sim.emitAcc = 0;
        lastTapAt = 0;
        return;
      }
      lastTapAt = now;
      burst(120);
    }
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("dblclick", () => { sim.particles = []; sim.emitAcc = 0; });

    sim.reseed = (s) => { rng = mulberry32(s); sim.particles = []; sim.emitAcc = 0; sim.t = 0; };
    sim.burst = burst;
    sim.step = () => { sim.stepOnce = true; advance(1 / 60); draw(); };
    sim.clear = () => { sim.particles = []; sim.emitAcc = 0; };

    return () => {
      sim.running = false;
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chosenFormat = (formats || []).find((f) => f.id === formatId) || (formats || [])[0] || null;
  const chosenResolution = RESOLUTIONS.find((r) => r.id === resolutionId) || RESOLUTIONS[0];

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try { recorderRef.current.stop(); } catch { /* already stopped */ }
    }
  }

  function startRecording() {
    const canvas = canvasRef.current;
    if (!canvas || !chosenFormat || recordState === "recording") return;
    const { width, height } = fitResolution(canvas.width, canvas.height, resolutionId);
    // Offscreen canvas at the chosen resolution; the live canvas is
    // drawn into it every frame, so the clip is exactly that size.
    const recCanvas = document.createElement("canvas");
    recCanvas.width = width;
    recCanvas.height = height;
    const recCtx = recCanvas.getContext("2d");
    if (!recCtx || typeof recCanvas.captureStream !== "function") {
      setRecordNote("This browser cannot record video from a canvas. Nothing was recorded.");
      return;
    }
    const paint = () => {
      recCtx.fillStyle = "#020409";
      recCtx.fillRect(0, 0, width, height);
      recCtx.drawImage(canvas, 0, 0, width, height);
      recordRafRef.current = requestAnimationFrame(paint);
    };
    paint();

    let recorder;
    try {
      recorder = new window.MediaRecorder(recCanvas.captureStream(30), {
        mimeType: chosenFormat.mimeType,
        videoBitsPerSecond: Math.min(12_000_000, Math.max(800_000, width * height * 4)),
      });
    } catch {
      cancelAnimationFrame(recordRafRef.current);
      setRecordNote(`This browser refused ${chosenFormat.label} recording. Nothing was recorded.`);
      return;
    }
    const chunks = [];
    const startedAt = performance.now();
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      cancelAnimationFrame(recordRafRef.current);
      clearInterval(recordTimerRef.current);
      recorderRef.current = null;
      const blob = new Blob(chunks, { type: chosenFormat.mimeType });
      if (!blob.size) {
        setRecordState("idle");
        setRecordNote("The recording came back empty. Nothing was saved — try again.");
        return;
      }
      if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current);
      const url = URL.createObjectURL(blob);
      clipUrlRef.current = url;
      setClip({
        url,
        blob,
        name: clipFileName(chosenFormat.extension),
        sizeMB: Math.round((blob.size / 1_000_000) * 10) / 10,
        formatLabel: chosenFormat.label,
        width,
        height,
      });
      setRecordState("ready");
      setRecordNote("Clip ready. Tap Save to keep it on this phone.");
    };
    recorderRef.current = recorder;
    setClip(null);
    setCountdown(MAX_RECORD_SECONDS);
    setRecordState("recording");
    setRecordNote(`Recording ${width}×${height} ${chosenFormat.label} — stops itself at ${MAX_RECORD_SECONDS} seconds.`);
    recorder.start(250);
    recordTimerRef.current = setInterval(() => {
      const now = performance.now();
      setCountdown(secondsLeft(startedAt, now));
      if (shouldStop(startedAt, now)) stopRecording();
    }, 200);
  }

  async function saveClip() {
    if (!clip) return;
    const file = new window.File([clip.blob], clip.name, { type: clip.blob.type });
    // iPhone: the share sheet is the road into Photos ("Save Video").
    if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Olympus particles" });
        setRecordNote("Shared. On iPhone, choose Save Video to keep it in Photos.");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return; // user closed the sheet
        // fall through to the download link
      }
    }
    const a = document.createElement("a");
    a.href = clip.url;
    a.download = clip.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setRecordNote("Download started. On iPhone it lands in Files, not Photos.");
  }

  function onWheelPointer(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 8) return; // centre hole is not a hue
    pickCustom({ hue: hueFromWheelPoint(dx, dy), saturation: effSaturation, lightness: effLightness, spread: effSpread });
  }

  const sel = {
    width: "100%", boxSizing: "border-box",
    backgroundColor: "rgba(8,6,2,0.55)", color: "#f3d98b",
    border: "1px solid rgba(232,185,60,0.5)", borderRadius: 8,
    padding: "10px 12px", fontSize: 13, fontFamily: "inherit",
    textShadow: "0 1px 3px rgba(0,0,0,0.9)",
  };
  const lbl = { fontSize: 11, letterSpacing: 1.5, color: "#e0cd92", textTransform: "uppercase", marginBottom: 4, textShadow: "0 1px 3px rgba(0,0,0,0.95)" };
  const note = { fontSize: 11, color: "#d3e6f5", lineHeight: 1.5, textShadow: "0 1px 3px rgba(0,0,0,0.95)" };
  // Header keeps a clear gutter on the right for the master portal orb.
  const hudPanel = {
    position: "absolute", top: 12, left: 12, right: 116, maxWidth: 430, zIndex: 2,
    ...wrapBackground("header-plate", 0.5),
    border: "1px solid rgba(232,185,60,0.35)", borderRadius: 10, padding: 12, fontSize: 12,
    boxSizing: "border-box", textShadow: "0 1px 3px rgba(0,0,0,0.95)",
  };
  // Horizontal control panel along the bottom. The right gutter keeps
  // it clear of the cyan Muse orb (fixed right:20 bottom:20, 60px),
  // which used to sit on top of the Clear button.
  const bottomPanel = {
    position: "absolute", left: 12, right: 92,
    bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 2,
    // semi-transparent: the light show shines through the menu,
    // text stays readable on shadow + brighter labels
    ...wrapBackground("control-panel", 0.48),
    border: "1px solid rgba(232,185,60,0.4)", borderRadius: 14, padding: 14,
    maxHeight: "min(48dvh, 540px)", overflowY: "auto", overflowX: "hidden",
    boxSizing: "border-box", WebkitOverflowScrolling: "touch",
    userSelect: "none", WebkitUserSelect: "none",
  };
  const fieldGrid = {
    display: "grid", gap: 12,
    gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))",
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#020409", color: "#cfeaff", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", overflow: "hidden" }}>
      {/* Page background art: bed behind the particle canvas, visible while it boots. */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, backgroundImage: `url(${BG})`, backgroundSize: "cover", backgroundPosition: "center", opacity: 0.45 }} />
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none", cursor: "crosshair" }} />
      <style>{`
        @keyframes lpespin { to { transform: rotate(360deg); } }
        @keyframes lpepulse { 0%,100% { box-shadow: 0 0 0 0 rgba(255,92,122,0.55); } 50% { box-shadow: 0 0 0 10px rgba(255,92,122,0); } }
        .lpe-orb:active { box-shadow: 0 0 18px 4px rgba(232,185,60,0.65); }
        .lpe-recording { animation: lpepulse 1.2s ease-in-out infinite; border-color: rgba(255,92,122,0.9) !important; }
      `}</style>
      {!booted && (
        <div
          role="status" aria-label="Igniting emitters"
          style={{
            position: "absolute", inset: 0, zIndex: 5, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 14,
            backgroundImage: `linear-gradient(rgba(4,3,1,0.8), rgba(4,3,1,0.86)), url(${BG})`,
            backgroundSize: "cover", backgroundPosition: "center",
          }}
        >
          <IconSpin />
          <div style={{ color: "#e8b93c", fontSize: 12, letterSpacing: 4 }}>IGNITING EMITTERS…</div>
        </div>
      )}
      <div style={hudPanel}>
        <div style={{ fontSize: 13, letterSpacing: 2, color: "#f3d98b", marginBottom: 4 }}>LIGHT PARTICLE ENGINE</div>
        <div style={{ color: "#e8dcc0", fontSize: 11, lineHeight: 1.5 }}>Tap: burst · Shift+tap: move field · Double-tap: clear</div>
        <div style={{ color: "#e8dcc0", fontSize: 11, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
          particles {stats.count} · {stats.fps} fps
        </div>
      </div>

      {!panelOpen && (
        <div style={{ position: "absolute", left: 16, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 3 }}>
          <Orb label="Controls" ariaLabel="Open controls" wrapId="panel-orb" size={60} onClick={() => setPanelOpen(true)}>
            <IconSliders />
          </Orb>
        </div>
      )}

      {panelOpen && (
        <div style={bottomPanel} aria-label="Light Particle Engine controls">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 12, letterSpacing: 2, color: "#f3d98b" }}>CONTROLS</div>
              <div style={note}>Scroll this panel for recording.</div>
            </div>
            <Orb label="Hide" ariaLabel="Minimize controls" wrapId="panel-orb" size={48} onClick={() => setPanelOpen(false)}>
              <IconChevronDown />
            </Orb>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={lbl}>Preset gallery — tap to load exactly</div>
            <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 6, WebkitOverflowScrolling: "touch" }}>
              {[...BUILTIN_PRESETS, ...savedPresets].map((preset) => (
                <div key={preset.id} style={{ flex: "none", width: 104, textAlign: "center" }}>
                  <button type="button" aria-label={`Load preset ${preset.name}`}
                    aria-pressed={activePresetId === preset.id}
                    onClick={() => loadPreset(preset)}
                    style={{
                      width: 88, height: 88, borderRadius: "50%", cursor: "pointer", padding: 0,
                      overflow: "hidden", background: "#020409",
                      border: activePresetId === preset.id ? "2px solid #f3d98b" : "1px solid rgba(232,185,60,0.45)",
                      boxShadow: activePresetId === preset.id ? "0 0 14px 2px rgba(232,185,60,0.65)" : "none",
                      touchAction: "manipulation",
                    }}>
                    <svg viewBox="0 0 100 100" width="88" height="88" aria-hidden="true">
                      {thumbnailPoints(preset, 150).map((pt, i) => (
                        <circle key={i} cx={pt.cx} cy={pt.cy} r={pt.r}
                          fill={`hsl(${pt.hue},${preset.color.saturation}%,${Math.min(88, preset.color.lightness + 18)}%)`}
                          opacity={0.45 + Math.max(0, Math.min(0.55, (pt.depth + 1) * 0.3))} />
                      ))}
                    </svg>
                  </button>
                  <div style={{ fontSize: 10, letterSpacing: 0.6, color: "#f3d98b", marginTop: 4, lineHeight: 1.3, textShadow: "0 1px 3px rgba(0,0,0,0.95)" }}>{preset.name}</div>
                  <div style={{ fontSize: 9, color: "#cbb877", textTransform: "uppercase", letterSpacing: 0.8 }}>{preset.shape} · {preset.count}</div>
                  {!BUILTIN_PRESETS.some((b) => b.id === preset.id) && (
                    <button type="button" aria-label={`Delete preset ${preset.name}`}
                      onClick={() => deletePreset(preset.id)}
                      style={{ marginTop: 2, background: "none", border: "none", color: "#ffb3c0", fontSize: 10, cursor: "pointer", fontFamily: "inherit", padding: 2 }}>
                      delete
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginTop: 8 }}>
              <div style={{ flex: "1 1 150px" }}>
                <div style={lbl}>Preset name</div>
                <input type="text" value={presetName} style={sel} aria-label="Preset name"
                  placeholder="Name this look"
                  onChange={(e) => setPresetName(e.target.value)} />
              </div>
              <Orb label="Save preset" ariaLabel="Save current look as a named preset" wrapId="save-orb" size={52} onClick={savePreset}>
                <IconSave />
              </Orb>
              <Orb label="Copy share link" ariaLabel="Copy share link for this exact preset" wrapId="burst-orb" size={52} onClick={copyShareLink}>
                <IconBurst />
              </Orb>
              <Orb label="Copy code" ariaLabel="Copy preset code" wrapId="color-orb" size={52}
                onClick={() => { const code = encodePresetCode(currentPreset(presetName.trim() || "My preset")); setShareCode(code); copyText(code, "Preset code copied. Paste it into Import code on any device."); }}>
                <IconSliders />
              </Orb>
            </div>
            {shareCode && (
              <div style={{ marginTop: 8 }}>
                <div style={lbl}>Preset code — export / share</div>
                <input type="text" readOnly value={shareCode} style={sel} aria-label="Preset code"
                  onFocus={(e) => e.currentTarget.select()} />
              </div>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginTop: 8 }}>
              <div style={{ flex: "1 1 150px" }}>
                <div style={lbl}>Import code or link</div>
                <input type="text" value={importCode} style={sel} aria-label="Import preset code"
                  placeholder="Paste LPE1.… code or share link"
                  onChange={(e) => setImportCode(e.target.value)} />
              </div>
              <Orb label="Import code" ariaLabel="Import preset from code" wrapId="panel-orb" size={52} onClick={importPreset}>
                <IconPlay />
              </Orb>
            </div>
            {presetNote && <div style={{ ...note, marginTop: 8 }} role="status">{presetNote}</div>}
          </div>

          <div style={fieldGrid}>
            <div><div style={lbl}>Shape</div>
              <select style={sel} value={shape} aria-label="Shape"
                onChange={(e) => { setShape(e.target.value); setActivePresetId(""); }}>
                <option value="emitter">Emitter (classic)</option>
                <option value="torus">Wave torus</option>
                <option value="ribbon">Wave ribbon</option>
                <option value="sphere">Sphere</option>
              </select></div>
            <div><div style={lbl}>Emitter</div>
              <select style={sel} value={emitterType} onChange={(e) => setEmitterType(e.target.value)} aria-label="Emitter">
                <option value="point">Point</option><option value="fountain">Fountain</option>
                <option value="ring">Ring</option><option value="vortex">Vortex</option>
              </select></div>
            <div><div style={lbl}>Force field</div>
              <select style={sel} value={fieldKind} onChange={(e) => setFieldKind(e.target.value)} aria-label="Force field">
                <option value="well">Gravity well</option><option value="repulsor">Repulsor</option>
                <option value="turbulence">Turbulence</option><option value="wind">Wind</option>
                <option value="none">None (drift)</option>
              </select></div>
            {[
              ["Rate", rate, setRate, 0, 800, " p/s"],
              ["Speed", speed, setSpeed, 40, 600, ""],
              ["Life", life, setLife, 0.5, 6, " s"],
            ].map(([label, v, setV, min, max, unit]) => (
              <div key={label}>
                <div style={{ ...lbl, display: "flex", justifyContent: "space-between" }}>
                  <span>{label}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>{Number(v).toFixed(1)}{unit}</span>
                </div>
                <input type="range" min={min} max={max} step="any" value={v} style={{ width: "100%" }}
                  onChange={(e) => setV(Number(e.target.value))} aria-label={label} />
              </div>
            ))}
            {[
              ["Particles", count, setCount, 50, 4000, ""],
              ["Wave", waveAmp, setWaveAmp, 0, 0.6, ""],
              ["Wave speed", waveFreq, setWaveFreq, 0.5, 12, ""],
              ["Spin", spin, setSpin, -2, 2, ""],
              ["Camera yaw", camYaw, setCamYaw, -180, 180, "°"],
              ["Camera pitch", camPitch, setCamPitch, -85, 85, "°"],
              ["Camera zoom", camZoom, setCamZoom, 0.4, 2.5, "×"],
            ].map(([label, v, setV, min, max, unit]) => (
              <div key={label}>
                <div style={{ ...lbl, display: "flex", justifyContent: "space-between" }}>
                  <span>{label}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>{Number(v).toFixed(label === "Particles" || unit === "°" ? 0 : 2)}{unit}</span>
                </div>
                <input type="range" min={min} max={max} step="any" value={v} style={{ width: "100%" }}
                  onChange={(e) => { setV(Number(e.target.value)); setActivePresetId(""); }} aria-label={label} />
              </div>
            ))}
            <div><div style={lbl}>Seed</div>
              <input type="number" value={seed} style={sel} aria-label="Seed"
                onChange={(e) => { const s = Number(e.target.value) || 0; setSeed(s); simRef.current?.reseed(s); }} /></div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={lbl}>Colour — full spectrum</div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              {PALETTES.map((pal) => (
                <div key={pal.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                  <button type="button" aria-label={`Palette ${pal.label}`} aria-pressed={colorMode === pal.id}
                    onClick={() => setColorMode(pal.id)}
                    style={{
                      width: 42, height: 42, borderRadius: "50%", cursor: "pointer", padding: 0,
                      border: colorMode === pal.id ? "2px solid #f3d98b" : "1px solid rgba(255,255,255,0.35)",
                      boxShadow: colorMode === pal.id ? "0 0 12px 2px rgba(232,185,60,0.7)" : "none",
                      background: pal.saturation === 0
                        ? "radial-gradient(circle at 50% 40%, #ffffff, #555555)"
                        : `conic-gradient(from ${pal.hue - pal.spread / 2}deg, hsl(${pal.hue - pal.spread / 2},${pal.saturation}%,${pal.lightness}%), hsl(${pal.hue},${pal.saturation}%,${pal.lightness}%), hsl(${pal.hue + pal.spread / 2},${pal.saturation}%,${pal.lightness}%), hsl(${pal.hue - pal.spread / 2},${pal.saturation}%,${pal.lightness}%))`,
                    }} />
                  <span style={{ fontSize: 9, letterSpacing: 0.8, color: "#e0cd92", textTransform: "uppercase", textShadow: "0 1px 3px rgba(0,0,0,0.95)" }}>{pal.label}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
              <div
                role="slider" aria-label="Hue wheel" aria-valuemin={0} aria-valuemax={359} aria-valuenow={effHue}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onWheelPointer(e); }}
                onPointerMove={(e) => { if (e.buttons) onWheelPointer(e); }}
                style={{
                  position: "relative", width: 144, height: 144, borderRadius: "50%", flex: "none",
                  cursor: "pointer", touchAction: "none",
                  background: "conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)",
                  border: "1px solid rgba(255,255,255,0.4)",
                  boxShadow: "0 0 18px rgba(0,0,0,0.6)",
                }}
              >
                <div aria-hidden="true" style={{
                  position: "absolute", left: "26%", top: "26%", width: "48%", height: "48%",
                  borderRadius: "50%", border: "1px solid rgba(255,255,255,0.5)",
                  background: `hsl(${effHue},${effSaturation}%,${effLightness}%)`,
                }} />
                <div aria-hidden="true" style={{
                  position: "absolute", width: 18, height: 18, borderRadius: "50%",
                  left: `calc(${wheelMarker(effHue).x}% - 9px)`, top: `calc(${wheelMarker(effHue).y}% - 9px)`,
                  background: `hsl(${effHue},100%,55%)`, border: "2px solid #ffffff",
                  boxShadow: "0 1px 6px rgba(0,0,0,0.8)", pointerEvents: "none",
                }} />
              </div>
              <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                {[
                  ["Saturation", effSaturation, 0, 100, (v) => pickCustom({ saturation: v, hue: effHue, lightness: effLightness, spread: effSpread })],
                  ["Lightness", effLightness, 10, 90, (v) => pickCustom({ lightness: v, hue: effHue, saturation: effSaturation, spread: effSpread })],
                  ["Spread", effSpread, 0, 180, (v) => pickCustom({ spread: v, hue: effHue, saturation: effSaturation, lightness: effLightness })],
                ].map(([label, v, min, max, apply]) => (
                  <div key={label} style={{ marginBottom: 8 }}>
                    <div style={{ ...lbl, display: "flex", justifyContent: "space-between" }}>
                      <span>{label}</span>
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(v)}{label === "Spread" ? "°" : "%"}</span>
                    </div>
                    <input type="range" min={min} max={max} step="1" value={v} style={{ width: "100%" }}
                      onChange={(e) => apply(Number(e.target.value))} aria-label={label} />
                  </div>
                ))}
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div>
                    <div style={lbl}>Exact colour</div>
                    <input type="color" aria-label="Exact colour"
                      value={hslToHex(effHue, effSaturation, effLightness)}
                      onChange={(e) => {
                        const hsl = hexToHsl(e.target.value);
                        if (hsl) pickCustom({ ...hsl, spread: effSpread });
                      }}
                      style={{ width: 56, height: 40, border: "1px solid rgba(232,185,60,0.5)", borderRadius: 8, background: "rgba(8,6,2,0.55)", cursor: "pointer", padding: 2 }} />
                  </div>
                  <Orb label="Save colour" ariaLabel="Save this custom colour" wrapId="color-orb" size={48} onClick={saveCustomColor}>
                    <IconBurst />
                  </Orb>
                </div>
                {customColors.length > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <div style={lbl}>Your colours</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {customColors.map((c, i) => (
                        <button key={`${c.hue}-${c.saturation}-${c.lightness}-${i}`} type="button"
                          aria-label={`Custom colour hue ${c.hue}`}
                          onClick={() => pickCustom({ ...c, spread: effSpread })}
                          style={{
                            width: 34, height: 34, borderRadius: "50%", cursor: "pointer", padding: 0,
                            border: "1px solid rgba(255,255,255,0.45)",
                            background: `hsl(${c.hue},${c.saturation}%,${c.lightness}%)`,
                          }} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 14 }}>
            <Orb label={paused ? "Resume" : "Pause"} wrapId="pause-orb" onClick={() => setPaused(!paused)}>
              {paused ? <IconPlay /> : <IconPause />}
            </Orb>
            <Orb label="Step" wrapId="pause-orb" onClick={() => simRef.current?.step()}>
              <IconStep />
            </Orb>
            <Orb label="Burst" wrapId="burst-orb" onClick={() => simRef.current?.burst(300)}>
              <IconBurst />
            </Orb>
            <Orb label="Clear" wrapId="clear-orb" onClick={() => simRef.current?.clear()}>
              <IconClear />
            </Orb>
          </div>

          <div style={{ ...wrapBackground("record-panel", 0.5), border: "1px solid rgba(255,92,122,0.35)", borderRadius: 12, padding: 12, marginTop: 16 }}>
            <div style={{ fontSize: 12, letterSpacing: 2, color: "#ffd7de", marginBottom: 4 }}>
              RECORD A CLIP — UP TO {MAX_RECORD_SECONDS} SECONDS
            </div>
            {formats === null && <div style={note}>Checking what video formats this device can record…</div>}
            {formats !== null && formats.length === 0 && (
              <div style={note}>
                This browser cannot record video, so there is no record button to press.
                On iPhone, recording needs a recent iOS. Nothing here is faked.
              </div>
            )}
            {formats !== null && formats.length > 0 && (
              <>
                <div style={fieldGrid}>
                  <div><div style={lbl}>Format</div>
                    <select style={sel} value={chosenFormat.id} aria-label="Video format"
                      onChange={(e) => setFormatId(e.target.value)}>
                      {formats.map((f) => (
                        <option key={f.id} value={f.id}>{f.label}</option>
                      ))}
                    </select>
                    <div style={{ ...note, marginTop: 4 }}>{chosenFormat.note}</div>
                  </div>
                  <div><div style={lbl}>Resolution</div>
                    <select style={sel} value={resolutionId} aria-label="Resolution"
                      onChange={(e) => setResolutionId(e.target.value)}>
                      {RESOLUTIONS.map((r) => (
                        <option key={r.id} value={r.id}>{r.label}</option>
                      ))}
                    </select>
                    <div style={{ ...note, marginTop: 4 }}>
                      {chosenResolution.note} About {estimateMegabytes(
                        fitResolution(canvasRef.current?.width || 720, canvasRef.current?.height || 1280, resolutionId).width,
                        fitResolution(canvasRef.current?.width || 720, canvasRef.current?.height || 1280, resolutionId).height,
                        MAX_RECORD_SECONDS,
                      )} MB for {MAX_RECORD_SECONDS} seconds (estimate).
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start", marginTop: 12 }}>
                  {recordState !== "recording" ? (
                    <Orb label="Record" ariaLabel={`Record up to ${MAX_RECORD_SECONDS} seconds`}
                      wrapId="record-orb" color="#ffb3c0" onClick={startRecording}>
                      <IconRecord />
                    </Orb>
                  ) : (
                    <Orb label={`Stop · ${countdown}s`} ariaLabel="Stop recording"
                      wrapId="record-orb" color="#ffb3c0" className="lpe-recording" onClick={stopRecording}>
                      <IconStop />
                    </Orb>
                  )}
                  {recordState === "ready" && clip && (
                    <Orb label="Save" ariaLabel="Save clip to this phone" wrapId="save-orb" color="#a7f3d0" onClick={saveClip}>
                      <IconSave />
                    </Orb>
                  )}
                  <div style={{ ...note, flex: "1 1 160px", paddingTop: 6 }} role="status">
                    {recordNote || "Pick a format and size, tap Record, then Save keeps the clip on this phone."}
                    {recordState === "ready" && clip && (
                      <div style={{ marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
                        {clip.formatLabel} · {clip.width}×{clip.height} · {clip.sizeMB} MB
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <MuseEngineChat engine="light-particle-engine" title="Light Particle Engine"
        context={{ emitterType, fieldKind, colorMode, rate, speed, life, paused, seed, shape, count, activePresetId, particleCount: stats.count, fps: stats.fps, panelOpen, recordState }} accent="#22d3ee" />
    </div>
  );
}
