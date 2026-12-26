"use client";

// The Journal thought lattice: the one unique surface from the
// deleted /omega-mind duplicate, folded into /journal (Merlin
// Dec 26 2026). Thinking here does not save a second journal —
// "Use in entry" hands the thought to the one Journal composer,
// and legacy device thoughts can be moved into the account
// journal or forgotten. Dreams are a local simulation, labelled.

import { useCallback, useEffect, useRef, useState } from "react";
import JournalOrb from "@/components/journal/JournalOrb";
import {
  buildNetwork, fireThought, stepPulses, pulsePosition,
  dreamResponse, summarizeThought, LAYERS,
} from "@/lib/journal/lattice";

const LATTICE_ART = {
  hero: "/textures/hub-olympus-omega/omega-mind-hero.jpg",
  background: "/textures/hub-olympus-omega/omega-mind-background.jpg",
  panel: "/textures/hub-olympus-omega/omega-mind-panel.jpg",
  orbs: "/textures/hub-olympus-omega/omega-mind-orbs.jpg",
  letter: "/textures/hub-olympus-omega/omega-mind-letter.jpg",
  bg: "/images/omega-mind/bg.webp",
};

function LatticeCanvas({ net, pulsesRef, reducedMotion }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    let raf = 0;
    let width = 320;
    let height = 220;

    const resize = () => {
      width = Math.max(260, Math.min(920, wrap.clientWidth || 320));
      height = Math.max(220, Math.min(420, width * 0.48));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(resize)
      : null;
    if (observer) observer.observe(wrap);
    window.addEventListener("resize", resize);

    let t = 0;
    let last = performance.now();
    const pad = 42;
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reducedMotion) t += dt;
      const xOf = (nx) => pad + nx * (width - pad * 2);
      const yOf = (ny) => pad * 0.6 + ny * (height - pad * 1.2);

      ctx.fillStyle = "rgba(5,0,17,0.88)";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(138,43,226,0.08)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= 10; gx++) {
        ctx.beginPath();
        ctx.moveTo((gx / 10) * width, 0);
        ctx.lineTo((gx / 10) * width, height);
        ctx.stroke();
      }
      for (let gy = 0; gy <= 6; gy++) {
        ctx.beginPath();
        ctx.moveTo(0, (gy / 6) * height);
        ctx.lineTo(width, (gy / 6) * height);
        ctx.stroke();
      }

      for (const edge of net.edges) {
        const a = net.byId[edge.from];
        const b = net.byId[edge.to];
        ctx.strokeStyle = `rgba(0,243,255,${0.05 + edge.weight * 0.10})`;
        ctx.beginPath();
        ctx.moveTo(xOf(a.x), yOf(a.y));
        ctx.lineTo(xOf(b.x), yOf(b.y));
        ctx.stroke();
      }

      pulsesRef.current = stepPulses(
        pulsesRef.current,
        reducedMotion ? 0 : dt * 1000,
      );
      const activeNodes = new Set();
      for (const pulse of pulsesRef.current) {
        if (pulse.delay > 0) continue;
        for (const id of pulse.path) activeNodes.add(id);
        const pos = pulsePosition(pulse, net.byId);
        const px = xOf(pos.x);
        const py = yOf(pos.y);
        const fade = Math.sin(pos.prog * Math.PI);
        const glow = ctx.createRadialGradient(px, py, 1, px, py, 26);
        glow.addColorStop(0, `hsla(${pos.hue},100%,70%,${0.9 * fade})`);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(px - 26, py - 26, 52, 52);
        ctx.fillStyle = `hsla(${pos.hue},100%,80%,${fade})`;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
        const seg = Math.min(
          pulse.path.length - 2,
          Math.floor(Math.min(1, pulse.t / pulse.duration) * (pulse.path.length - 1)),
        );
        const a = net.byId[pulse.path[seg]];
        const b = net.byId[pulse.path[seg + 1]];
        ctx.strokeStyle = `hsla(${pos.hue},100%,65%,${0.5 * fade})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xOf(a.x), yOf(a.y));
        ctx.lineTo(xOf(b.x), yOf(b.y));
        ctx.stroke();
        ctx.lineWidth = 1;
      }

      for (const node of net.nodes) {
        const active = activeNodes.has(node.id);
        const breathe = reducedMotion
          ? 0
          : Math.sin(t * 2 + node.x * 9 + node.y * 7) * 1.5;
        ctx.fillStyle = active
          ? "#aef7ff"
          : node.layer === 0
            ? "#00f2ff"
            : node.layer === net.layers.length - 1
              ? "#ff7ae0"
              : "#8a2be2";
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = active ? 16 : 7;
        ctx.beginPath();
        ctx.arc(xOf(node.x), yOf(node.y), 5 + breathe * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      if (observer) observer.disconnect();
    };
  }, [net, pulsesRef, reducedMotion]);

  return (
    <div
      ref={wrapRef}
      style={{
        width: "100%", overflow: "hidden", borderRadius: 14,
        border: "1px solid rgba(0,243,255,0.35)",
        background: `linear-gradient(rgba(5,0,17,0.72), rgba(5,0,17,0.88)), url('${LATTICE_ART.background}') center / cover no-repeat, #050011`,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: "block", maxWidth: "100%" }}
        aria-label="Interactive neural lattice visualization"
      />
    </div>
  );
}

export default function ThoughtLattice({
  legacyThoughts = [],
  canImport = false,
  busy = false,
  onUseThought,
  onImportLegacy,
  onForgetLegacy,
}) {
  const [net] = useState(() => buildNetwork());
  const pulsesRef = useRef([]);
  const [input, setInput] = useState("");
  const [dream, setDream] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    setReducedMotion(Boolean(query && query.matches));
  }, []);

  const think = useCallback((event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    pulsesRef.current = [...pulsesRef.current, ...fireThought(net, text)];
    setDream({ ...dreamResponse(text), thought: text });
  }, [input, net]);

  return (
    <section
      aria-label="Thought lattice"
      data-testid="journal-thought-lattice"
      className="flex flex-col gap-4 rounded-2xl border p-5"
      style={{
        borderColor: "rgba(0,243,255,0.4)",
        background: `linear-gradient(rgba(5,0,17,0.86), rgba(5,0,17,0.94)), url('${LATTICE_ART.hero}') center / cover no-repeat, #050011`,
        color: "#e8f6ff",
      }}
    >
      <div className="min-w-0">
        <h2
          className="text-2xl font-bold tracking-wide"
          style={{
            backgroundImage: `url('${LATTICE_ART.letter}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          Thought lattice
        </h2>
        <p className="text-sm" style={{ color: "rgba(232,246,255,0.72)" }}>
          Share a thought with the lattice, then file it in this same
          journal. One journal, one store — thinking here saves nothing
          until you add the entry.
        </p>
      </div>

      <LatticeCanvas net={net} pulsesRef={pulsesRef} reducedMotion={reducedMotion} />
      <p className="text-xs" style={{ color: "rgba(232,246,255,0.55)" }}>
        {LAYERS.join(" → ")} nodes · {net.edges.length} synapses · pulses are decorative
      </p>

      <form onSubmit={think} className="flex flex-wrap items-start gap-3">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Share a thought with the lattice…"
          aria-label="Share a thought"
          maxLength={280}
          data-testid="journal-lattice-input"
          className="min-w-[220px] flex-1 rounded-lg border px-3 py-3 text-sm"
          style={{
            background: `linear-gradient(rgba(0,0,0,0.82), rgba(0,0,0,0.82)), url('${LATTICE_ART.bg}') center / cover no-repeat, #000`,
            borderColor: "rgba(0,243,255,0.4)",
            color: "#e8f6ff",
          }}
        />
        <JournalOrb
          label="Think"
          glyph="∿"
          type="submit"
          disabled={!input.trim()}
          testId="journal-lattice-think"
          accent="#7df9ff"
          wrapImage={LATTICE_ART.orbs}
        />
        <JournalOrb
          label="Use in entry"
          glyph="✎"
          disabled={!input.trim()}
          onClick={() => onUseThought && onUseThought(input.trim())}
          testId="journal-lattice-use"
          accent="#7df9ff"
          wrapImage={LATTICE_ART.orbs}
        />
      </form>

      {dream && (
        <div
          className="rounded-xl border p-4"
          style={{
            borderColor: "rgba(255,122,224,0.45)",
            background: `linear-gradient(rgba(20,4,24,0.82), rgba(20,4,24,0.9)), url('${LATTICE_ART.panel}') center / cover no-repeat, #140418`,
          }}
        >
          <div className="text-[11px] font-semibold tracking-widest" style={{ color: "#ff7ae0" }}>
            {dream.label}
          </div>
          <p className="pt-2 text-sm leading-relaxed" style={{ color: "#f2e8ff" }}>
            {dream.text}
          </p>
        </div>
      )}

      {legacyThoughts.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold" style={{ color: "#7df9ff" }}>
            Thoughts from the old duplicate ({legacyThoughts.length} on this device)
          </h3>
          <p className="text-sm" style={{ color: "rgba(232,246,255,0.72)" }}>
            {canImport
              ? "Move each one into your account journal, use it in a new entry, or forget it. Moving keeps the original device date in the entry."
              : "Sign in to move these into your account journal. Until then they stay on this device — nothing has been deleted."}
          </p>
          <ul className="flex list-none flex-col gap-3 p-0">
            {legacyThoughts.map((thought) => {
              const summary = summarizeThought(thought.text);
              return (
                <li
                  key={thought.id}
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: "rgba(0,243,255,0.28)",
                    background: `linear-gradient(rgba(0,0,0,0.78), rgba(0,0,0,0.86)), url('${LATTICE_ART.panel}') center / cover no-repeat, #000`,
                  }}
                >
                  <p className="text-sm leading-relaxed">{thought.text}</p>
                  <p className="pt-2 text-xs" style={{ color: "rgba(232,246,255,0.55)" }}>
                    {new Date(thought.at).toLocaleString()} · {summary.words} words
                  </p>
                  <div className="flex flex-wrap gap-3 pt-3">
                    <JournalOrb
                      label="Move in"
                      glyph="⇥"
                      disabled={!canImport || busy}
                      onClick={() => onImportLegacy && onImportLegacy(thought)}
                      testId={`journal-legacy-import-${thought.id}`}
                      accent="#7df9ff"
                      wrapImage={LATTICE_ART.orbs}
                    />
                    <JournalOrb
                      label="Use"
                      glyph="✎"
                      disabled={busy}
                      onClick={() => onUseThought && onUseThought(thought.text)}
                      accent="#7df9ff"
                      wrapImage={LATTICE_ART.orbs}
                    />
                    <JournalOrb
                      label="Forget"
                      glyph="×"
                      disabled={busy}
                      onClick={() => onForgetLegacy && onForgetLegacy(thought.id)}
                      accent="#ff8aa0"
                      wrapImage={LATTICE_ART.orbs}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
