"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createGame, stepGame, DIFFICULTY, depthZone } from "./engine";
import { createDiveScene } from "./dive3d";

/**
 * Abyssal Voyage — endless deep-sea dive, fullscreen.
 * Drag or hold the steer orbs to thread rock gates, gather pearls,
 * keep a clean streak for combo score and hull restore.
 */
export default function AbyssalVoyagePage() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const inputRef = useRef({ left: false, right: false, targetX: null, keyboardAxis: 0 });
  const [screen, setScreen] = useState("title");
  const [difficulty, setDifficulty] = useState("abyssal");
  const [hud, setHud] = useState({ depth: 0, hull: 100, score: 0, pearls: 0, zone: "TWILIGHT ZONE", cause: "", streak: 0, gates: 0, near: 0 });
  const [best, setBest] = useState({ depth: 0, score: 0 });
  const [reduced, setReduced] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    document.title = "Abyssal Voyage";
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    try {
      const raw = localStorage.getItem("abyssal-voyage-best");
      if (raw) setBest(JSON.parse(raw));
    } catch { /* private mode */ }
  }, []);

  const syncHud = useCallback((g) => {
    setHud({ depth: g.depth, hull: g.hull, score: g.score, pearls: g.pearls, zone: depthZone(g.depth), cause: g.causeOfDeath, streak: g.cleanStreak, gates: g.gatesCleared, near: g.nearMisses });
  }, []);

  const startGame = useCallback((diffKey) => {
    const g = createGame(diffKey || difficulty, (Math.random() * 1e9) | 0);
    g.phase = "playing";
    gameRef.current = g;
    inputRef.current.targetX = null;
    inputRef.current.keyboardAxis = 0;
    setShowInfo(false);
    setScreen("playing");
    syncHud(g);
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* already fullscreen / denied */ }
  }, [difficulty, syncHud]);

  const pauseGame = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    if (g.phase === "playing") { g.phase = "paused"; setScreen("paused"); }
    else if (g.phase === "paused") { g.phase = "playing"; setScreen("playing"); }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dive = createDiveScene(canvas, { reducedMotion: reduced });
    function resize() {
      dive.resize(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight));
    }
    resize();
    window.addEventListener("resize", resize);
    const onPointer = (e) => {
      const g = gameRef.current;
      if (!g || g.phase !== "playing") return;
      const wx = dive.pickWorldX(e.clientX, e.clientY);
      if (wx !== null && wx !== undefined) inputRef.current.targetX = wx;
    };
    const axis = () => (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a") inputRef.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d") inputRef.current.right = true;
      inputRef.current.keyboardAxis = axis();
      if (e.code === "Space") { e.preventDefault(); pauseGame(); }
    };
    const onKeyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a") inputRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d") inputRef.current.right = false;
      inputRef.current.keyboardAxis = axis();
    };
    const onVis = () => {
      const g = gameRef.current;
      if (document.hidden && g && g.phase === "playing") { g.phase = "paused"; setScreen("paused"); }
    };
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVis);
    let last = performance.now();
    let raf = 0;
    let hudTick = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      if (g && g.phase === "playing") {
        stepGame(g, inputRef.current, reduced ? 0 : dt);
        hudTick += dt;
        if (hudTick > 0.12) { hudTick = 0; syncHud(g); }
        if (g.phase === "over") {
          setScreen("over");
          syncHud(g);
          setBest((prev) => {
            const next = { depth: Math.max(prev.depth, Math.floor(g.depth)), score: Math.max(prev.score, Math.floor(g.score)) };
            try { localStorage.setItem("abyssal-voyage-best", JSON.stringify(next)); } catch { /* private mode */ }
            return next;
          });
        }
      }
      dive.render(g, reduced ? 0 : dt, now);
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      dive.dispose();
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", resize);
    };
  }, [reduced, pauseGame, syncHud]);

  const pickDifficulty = (k) => {
    setDifficulty(k);
    if (screen === "over" || screen === "paused") startGame(k);
  };
  const hold = (dir) => ({
    onPointerDown: (e) => { e.preventDefault(); inputRef.current[dir < 0 ? "left" : "right"] = true; inputRef.current.keyboardAxis = dir; },
    onPointerUp: () => { inputRef.current[dir < 0 ? "left" : "right"] = false; inputRef.current.keyboardAxis = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0); },
    onPointerLeave: () => { inputRef.current[dir < 0 ? "left" : "right"] = false; inputRef.current.keyboardAxis = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0); },
    onPointerCancel: () => { inputRef.current.left = inputRef.current.right = false; inputRef.current.keyboardAxis = 0; },
  });

  return (
    <div style={styles.page}>
      <canvas ref={canvasRef} style={styles.canvas} aria-label="Abyssal Voyage 3D dive" />
      <div style={styles.topStrip}>
        <div style={styles.pill}>
          <strong>DEPTH {Math.floor(hud.depth)}m</strong>
          <span>{hud.zone}</span>
          <span>SCORE {Math.floor(hud.score)}</span>
          <span style={styles.pearls}>◈ {hud.pearls}</span>
          {hud.streak > 0 && <span>STREAK ×{hud.streak}</span>}
        </div>
        <div style={styles.hullWrap} aria-label={`Hull ${Math.ceil(hud.hull)} percent`}>
          <div style={styles.hullBar}><div style={{ ...styles.hullFill, width: `${Math.max(0, Math.min(100, hud.hull))}%`, background: hud.hull > 50 ? "#00f2ff" : hud.hull > 25 ? "#ffb300" : "#ff3355" }} /></div>
          <span>HULL {Math.ceil(hud.hull)}%</span>
        </div>
      </div>

      {screen === "title" && (
        <div style={styles.overlay}>
          <h1 style={styles.title}>ABYSSAL VOYAGE</h1>
          <p style={styles.sub}>Descend the trench. Thread the rock gates.<br />Gather pearls, keep it clean, go deeper.</p>
          <div style={styles.row}>
            {Object.keys(DIFFICULTY).map((k) => (
              <button key={k} onClick={() => pickDifficulty(k)} style={{ ...styles.orb, ...(difficulty === k ? styles.orbActive : {}) }} aria-pressed={difficulty === k}>{DIFFICULTY[k].label}</button>
            ))}
          </div>
          <button onClick={() => startGame()} style={{ ...styles.orb, ...styles.orbBig }}>DIVE</button>
          {best.depth > 0 && <p style={styles.hint}>BEST {best.depth}m · {best.score}</p>}
          <p style={styles.hint}>Drag, arrow keys, or hold ◀ ▶ to steer</p>
        </div>
      )}
      {screen === "paused" && (
        <div style={styles.overlay}>
          <h2 style={styles.title2}>PAUSED</h2>
          <div style={styles.row}>
            <button onClick={pauseGame} style={{ ...styles.orb, ...styles.orbBig }}>RESUME</button>
            <button onClick={() => startGame()} style={styles.orb}>RESTART</button>
          </div>
        </div>
      )}
      {screen === "over" && (
        <div style={styles.overlay}>
          <h2 style={styles.title2}>{hud.cause || "LOST"}</h2>
          <p style={styles.stats}>DEPTH {Math.floor(hud.depth)}m · {hud.zone}<br />SCORE {Math.floor(hud.score)} · PEARLS {hud.pearls}<br />GATES {hud.gates} · NEAR MISSES {hud.near}<br />BEST {Math.max(best.depth, Math.floor(hud.depth))}m</p>
          <button onClick={() => startGame()} style={{ ...styles.orb, ...styles.orbBig }}>DIVE AGAIN</button>
          <div style={styles.row}>
            {Object.keys(DIFFICULTY).map((k) => (
              <button key={k} onClick={() => pickDifficulty(k)} style={{ ...styles.orb, ...(difficulty === k ? styles.orbActive : {}) }} aria-pressed={difficulty === k}>{DIFFICULTY[k].label}</button>
            ))}
          </div>
        </div>
      )}
      {showInfo && (
        <div style={styles.info} role="dialog" aria-label="How to play">
          <strong>HOW TO DIVE</strong>
          <span>Drag anywhere, use arrow keys, or hold the steer orbs. Thread the glowing slot in each rock gate — near misses pay bonus score. Pearls patch the hull. Three clean gates in a row restore the hull fully and grow your combo. The deeper you go, the faster the trench rushes past.</span>
          <button onClick={() => setShowInfo(false)} style={styles.orb}>CLOSE</button>
        </div>
      )}

      <div style={styles.bottomRow}>
        <button {...hold(-1)} style={styles.orb} aria-label="Steer left">◀</button>
        <button onClick={() => setShowInfo((v) => !v)} style={styles.orb}>INFO</button>
        {screen === "playing"
          ? <button onClick={pauseGame} style={styles.orb}>PAUSE</button>
          : <button onClick={() => startGame()} style={styles.orb}>{screen === "title" ? "DIVE" : "AGAIN"}</button>}
        <button onClick={() => startGame()} style={styles.orb}>RESTART</button>
        <button {...hold(1)} style={styles.orb} aria-label="Steer right">▶</button>
      </div>
    </div>
  );
}

const orbBase = {
  width: 72, height: 72, borderRadius: "50%", flex: "0 0 auto",
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  background: "rgba(0,18,28,0.72)", color: "#bfe9ff",
  border: "1px solid rgba(0,242,255,0.65)", fontWeight: "bold",
  fontSize: 11, letterSpacing: 1, cursor: "pointer", fontFamily: "inherit",
  touchAction: "none", userSelect: "none", WebkitUserSelect: "none",
};
const styles = {
  page: { position: "fixed", inset: 0, background: "#00040a", overflow: "hidden", fontFamily: "ui-monospace, Menlo, monospace" },
  canvas: { position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", touchAction: "none", cursor: "crosshair" },
  topStrip: { position: "absolute", top: "max(10px, env(safe-area-inset-top))", left: 10, right: 10, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, pointerEvents: "none" },
  pill: { display: "flex", flexWrap: "wrap", gap: "4px 12px", maxWidth: "62vw", padding: "8px 12px", borderRadius: 999, background: "rgba(0,10,16,0.66)", border: "1px solid rgba(0,242,255,0.3)", color: "#bfe9ff", fontSize: 12 },
  pearls: { color: "#ffd782" },
  hullWrap: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, color: "#bfe9ff", fontSize: 11 },
  hullBar: { width: "min(150px, 30vw)", height: 10, background: "rgba(255,255,255,0.14)", borderRadius: 999, overflow: "hidden" },
  hullFill: { height: "100%", transition: "width 160ms ease" },
  overlay: { position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, textAlign: "center", padding: 20, background: "linear-gradient(rgba(0,6,14,0.42), rgba(0,6,14,0.62))" },
  title: { margin: 0, color: "#00f2ff", letterSpacing: 6, fontSize: "clamp(1.7rem, 8vw, 3rem)", textShadow: "0 0 24px rgba(0,242,255,0.6)" },
  title2: { margin: 0, color: "#00f2ff", letterSpacing: 6, fontSize: "1.7rem" },
  sub: { color: "#bfe9ff", lineHeight: 1.6, margin: 0 },
  stats: { color: "#bfe9ff", lineHeight: 1.8, margin: 0 },
  hint: { color: "rgba(191,233,255,0.72)", fontSize: "0.8rem", margin: 0 },
  row: { display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  orb: orbBase,
  orbActive: { background: "rgba(0,242,255,0.28)", color: "#ffffff" },
  orbBig: { width: 96, height: 96, background: "#00f2ff", color: "#001318", fontSize: 14 },
  info: { position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: "min(420px, calc(100vw - 32px))", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: 18, borderRadius: 18, background: "rgba(0,12,20,0.92)", border: "1px solid rgba(0,242,255,0.45)", color: "#bfe9ff", lineHeight: 1.55, textAlign: "center", zIndex: 5 },
  bottomRow: { position: "absolute", left: 8, right: 8, bottom: "max(10px, env(safe-area-inset-bottom))", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 },
};
