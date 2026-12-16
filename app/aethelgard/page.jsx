"use client";

// Aethelgard — pocket rainforest, seed-planet upgrade shell
// (Dec 16 2026): auto fullscreen stage, plain circle orbs only,
// ALL information behind the INFO orb (open on entry, fades at 7 s,
// tap to show/hide), title top-left and panel below it so nothing
// overlaps at 390 px. The muse wrap treatment stays: identity
// backdrop art + panel tile under a readability scrim.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { HOTSPOTS, SEASONS, ACCENT, timeLabel, timeString } from "@/lib/aethelgard/data";
import OrbButton, { OrbLabel } from "@/components/world/OrbButton";
import { SEED_INFO_FADE_MS } from "@/lib/planets/seed-world";
import { useHorseMount, HorseOrbs } from "@/components/horse/HorseMount";

const RainforestScene = dynamic(() => import("@/components/aethelgard/RainforestScene"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#7ddf9a", letterSpacing: 3, fontSize: 12 }}>
      GROWING THE RAINFOREST…
    </div>
  ),
});

const PRESETS = [["Dawn", 0.26], ["Day", 0.5], ["Dusk", 0.72], ["Night", 0.95]];

export default function AethelgardPage() {
  const inputRef = useRef({ keys: { fwd: false, back: false, left: false, right: false, up: false, down: false } });
  const [time, setTime] = useState(0.32);
  const [season, setSeason] = useState(1);
  const [mode, setMode] = useState("orbit");
  const horse = useHorseMount();
  const [hotspot, setHotspot] = useState(null);
  const [focusReq, setFocusReq] = useState(null);
  const [fullscreen, setFullscreen] = useState(true);
  const [infoOpen, setInfoOpen] = useState(true);
  const fadeRef = useRef(null);

  useEffect(() => { document.title = "Aethelgard — Pocket Rainforest"; }, []);

  const armFade = () => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), SEED_INFO_FADE_MS);
  };
  useEffect(() => { armFade(); return () => { if (fadeRef.current) clearTimeout(fadeRef.current); }; }, []);

  // Auto fullscreen: fixed stage by default + best-effort element
  // fullscreen (needs a gesture; the FULL orb retries by hand).
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
    const onKey = (e) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const toggleFull = () => {
    if (fullscreen) {
      setFullscreen(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      setFullscreen(true);
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    }
  };

  function select(h) {
    setHotspot(h || null);
    if (h) { setFocusReq({ id: h.id, nonce: Date.now() }); setInfoOpen(true); armFade(); }
  }
  function onMarker(id) {
    select(HOTSPOTS.find((x) => x.id === id) || null);
  }
  const toggleMode = (m) => setMode((prev) => (prev === m ? "orbit" : m));

  return (
    <main style={{
      minHeight: "100dvh", background: "#060a08", color: "#eef2e6",
      fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', position: "relative",
    }}>
      <div aria-hidden="true" style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.38,
        backgroundImage: "linear-gradient(to bottom, rgba(6,10,8,0.6), rgba(6,10,8,0.2) 45%, rgba(6,10,8,0.8)), url(/images/aethelgard/bg.webp)",
        backgroundSize: "cover", backgroundPosition: "center",
      }} />
      <style>{`.seed-stage canvas { touch-action: none; }`}</style>
      <div className="seed-stage" style={fullscreen
        ? { position: "fixed", inset: 0, zIndex: 80, height: "100dvh", background: "#000" }
        : { position: "relative", zIndex: 1, margin: "10px 16px 0", border: "1px solid #3a4432", borderRadius: 14, overflow: "hidden", height: "min(62dvh, 560px)", minHeight: 320, background: "#000" }}>
        <RainforestScene
          mode={mode}
          timeOfDay={time}
          seasonIdx={season}
          inputRef={inputRef}
          focusReq={focusReq}
          onHotspot={onMarker}
          activeId={hotspot ? hotspot.id : null}
          horseRef={horse.horseRef}
        />

        <header style={{
          position: "absolute", top: "calc(env(safe-area-inset-top, 0px) + 14px)", left: 16,
          maxWidth: "calc(100vw - 158px)", pointerEvents: "none", zIndex: 5,
          textShadow: "0 1px 8px rgba(0,0,0,0.85)",
        }}>
          <div style={{ fontSize: 11, letterSpacing: 4, color: ACCENT, textTransform: "uppercase" }}>
            Argus // Pocket Universe
          </div>
          <h1 style={{ margin: "4px 0 2px", fontSize: "clamp(1.5rem, 6vw, 2.4rem)", letterSpacing: 5, fontWeight: 800, lineHeight: 1.05 }}>
            AETHELGARD
          </h1>
          <div style={{ fontSize: 12, letterSpacing: 1, color: "#cfe0c2" }}>
            {timeString(time)} {timeLabel(time)} · {SEASONS[season].name}
          </div>
        </header>

        <OrbButton fn={fullscreen ? "fullscreen-exit" : "fullscreen"} accent={ACCENT}
          ariaLabel={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFull}
          style={{ position: "absolute", right: 10, top: "calc(env(safe-area-inset-top, 0px) + 14px)", zIndex: 6 }}>
          <OrbLabel>{fullscreen ? "EXIT" : "FULL"}</OrbLabel>
        </OrbButton>
        <OrbButton fn="info" accent={ACCENT} active={infoOpen}
          ariaLabel={infoOpen ? "Hide Aethelgard info" : "Show Aethelgard info"}
          onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
          style={{ position: "absolute", right: 76, top: "calc(env(safe-area-inset-top, 0px) + 14px)", zIndex: 6 }}>
          <OrbLabel>INFO</OrbLabel>
        </OrbButton>

        {infoOpen && (
          <section aria-label="Aethelgard information" style={{
            position: "absolute", left: 12, top: "calc(env(safe-area-inset-top, 0px) + 96px)",
            width: "min(340px, calc(100vw - 24px))", maxHeight: "min(430px, calc(100dvh - 260px))",
            overflowY: "auto", zIndex: 5, borderRadius: 16, border: `1px solid ${ACCENT}`,
            padding: "14px 16px",
            backgroundImage: "linear-gradient(rgba(8,10,6,0.92), rgba(8,10,6,0.92)), url(/images/aethelgard/tile.webp)",
            backgroundSize: "auto, 160px",
          }}>
            <p style={{ margin: "0 0 10px", fontSize: 14, lineHeight: 1.5 }}>
              A pocket rainforest universe. Drag to orbit, walk the forest floor, or fly the
              canopy — tap a marker for intel. The forest is endless and its trees are solid.
            </p>
            {hotspot && (
              <div role="dialog" aria-label={hotspot.title} style={{ borderBottom: `1px solid ${ACCENT}`, paddingBottom: 10, marginBottom: 10 }}>
                <h2 style={{ margin: "0 0 6px", fontSize: 16, letterSpacing: 2, color: ACCENT }}>{hotspot.title}</h2>
                <p style={{ margin: "0 0 10px", fontSize: 14, lineHeight: 1.5 }}>{hotspot.body}</p>
                <OrbButton fn="close" accent={ACCENT} size={48} ariaLabel="Close site panel" onClick={() => select(null)}>
                  <OrbLabel>CLOSE</OrbLabel>
                </OrbButton>
              </div>
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0" }} aria-label="Sites of interest">
              {HOTSPOTS.map((h) => (
                <OrbButton key={h.id} accent={ACCENT} size={52} active={hotspot && hotspot.id === h.id}
                  ariaLabel={`View ${h.title}`} onClick={() => select(h)}>
                  <OrbLabel>{h.title.split(" ").map((w) => w[0]).join("")}</OrbLabel>
                </OrbButton>
              ))}
            </div>
            <div style={{ fontSize: 12.5, color: "#a8b89a", margin: "6px 0" }}>
              {HOTSPOTS.map((h) => h.title).join(" · ")}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 8px" }} aria-label="Time of day">
              {PRESETS.map(([label, t]) => (
                <OrbButton key={label} fn={`time-${label.toLowerCase()}`} accent={ACCENT} size={52}
                  active={Math.abs(time - t) < 0.01} ariaLabel={`Set time to ${label}`} onClick={() => setTime(t)}>
                  <OrbLabel>{label.toUpperCase()}</OrbLabel>
                </OrbButton>
              ))}
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, letterSpacing: 1 }}>
              TIME
              <input type="range" min="0" max="1000" value={Math.round(time * 1000)}
                onChange={(e) => setTime(Number(e.target.value) / 1000)} aria-label="Time of day"
                style={{ flex: 1, accentColor: ACCENT }} />
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>{timeString(time)}</span>
            </label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 8px" }} aria-label="Season">
              {SEASONS.map((s, i) => (
                <OrbButton key={s.id} accent={ACCENT} size={52} active={season === i}
                  ariaLabel={`Set season to ${s.name}`} onClick={() => setSeason(i)}>
                  <OrbLabel>{s.name.split(" ")[0]}</OrbLabel>
                </OrbButton>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "#a8b89a" }} aria-live="polite">{SEASONS[season].desc}</p>
          </section>
        )}

        {mode === "walk" && (
          <HorseOrbs horse={horse} accent={ACCENT}
            style={{ left: 16, bottom: "calc(env(safe-area-inset-bottom, 0px) + 136px)" }} />
        )}
        <div style={{
          position: "absolute", right: 10, bottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)",
          display: "flex", gap: 10, zIndex: 6,
        }}>
          <OrbButton accent={ACCENT} active={mode === "walk"}
            ariaLabel={mode === "walk" ? "Stop walking, return to orbit" : "Walk the forest floor"}
            onClick={() => toggleMode("walk")}>
            <OrbLabel>{mode === "walk" ? "ORBIT" : "WALK"}</OrbLabel>
          </OrbButton>
          <OrbButton accent={ACCENT} active={mode === "fly"}
            ariaLabel={mode === "fly" ? "Stop flying, return to orbit" : "Fly the canopy"}
            onClick={() => toggleMode("fly")}>
            <OrbLabel>{mode === "fly" ? "ORBIT" : "FLY"}</OrbLabel>
          </OrbButton>
          <OrbButton accent={ACCENT} ariaLabel="Cycle season"
            onClick={() => setSeason((s) => (s + 1) % SEASONS.length)}>
            <OrbLabel>{SEASONS[season].name.split(" ")[0]}</OrbLabel>
          </OrbButton>
          <OrbButton accent={ACCENT} href="/" ariaLabel="Leave Aethelgard, return to the hub">
            <OrbLabel>LEAVE</OrbLabel>
          </OrbButton>
        </div>
      </div>
      <div aria-hidden="true" className="player-clear" />
    </main>
  );
}
