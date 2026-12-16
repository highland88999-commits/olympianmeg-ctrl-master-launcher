"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { generateMarsProfile } from "@/lib/mars/engine";
import { timeOfDay01, getDayNightPlace, requestDayNightPlace } from "@/lib/day-night";
import AttackOrbCombat from "@/components/combat/AttackOrbCombat";
import { useCombatMode, combatHudProps } from "@/components/combat/useCombatMode";
import { setFxEnabled, isFxEnabled } from "@/lib/fx";
import { useHorseMount, HorseOrbs } from "@/components/horse/HorseMount";

// MARS house-standard round (Merlin, Dec 16 2026): walk + fullscreen
// by default, no page scroll, no rectangle buttons, no info wall —
// everything written lives behind the INFO orb (7 s fade, tap to
// return). Orbs: INFO/mute top-left, fullscreen top-right, mode
// orbs bottom-centre, universal ATTACK orb + backpack (in scene).
const MarsScene = dynamic(() => import("@/components/mars/MarsScene"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffa658", letterSpacing: 3, fontSize: 12 }}>
      SYNTHESIZING MARS…
    </div>
  ),
});

const ACCENT = "#e07840";
const ELEMENT_LABELS = [
  ["earth", "EARTH"], ["air", "AIR"], ["fire", "FIRE"],
  ["water", "WATER"], ["mercury", "MERCURY"], ["aether", "AETHER"],
];
const NICHE_ORDER = ["airborne", "grazer", "carnivore", "waterBorne", "mercuryBorne"];

function timeLabel(t) {
  const h = Math.floor((((t % 1) + 1) % 1) * 24);
  if (h >= 5 && h < 8) return "DAWN";
  if (h >= 8 && h < 17) return "DAY";
  if (h >= 17 && h < 20) return "DUSK";
  return "NIGHT";
}
function timeString(t) {
  const mins = Math.floor((((t % 1) + 1) % 1) * 24 * 60);
  return String(Math.floor(mins / 60)).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0");
}

const orb = (on) => ({
  width: 56, height: 56, borderRadius: "50%", display: "flex", flexDirection: "column",
  alignItems: "center", justifyContent: "center", gap: 1,
  background: on ? ACCENT : "rgba(24,10,4,0.72)",
  border: `1px solid ${ACCENT}`, color: on ? "#160a04" : "#ffd9b8",
  fontSize: 9, letterSpacing: 1, fontWeight: 700, cursor: "pointer",
  WebkitTapHighlightColor: "transparent", touchAction: "manipulation", zIndex: 12,
});

export default function MarsPage() {
  const inputRef = useRef({ keys: { fwd: false, back: false, left: false, right: false, up: false, down: false } });
  const fireRef = useRef(null);
  const [time, setTime] = useState(0.32);
  const [liveTime, setLiveTime] = useState(true);
  const [mode, setMode] = useState("walk"); // walk default (Dec 16)
  const horse = useHorseMount();
  const [seed, setSeed] = useState("MARS-PRIME");
  const [seedInput, setSeedInput] = useState("MARS-PRIME");
  const [selected, setSelected] = useState(null);
  const [focusReq, setFocusReq] = useState(null);
  const [info, setInfo] = useState(true);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hitHud, setHitHud] = useState(null);

  const combat = useCombatMode({
    realm: "mars",
    onFire: (profile) => (fireRef.current ? fireRef.current(profile) : { hit: false }),
    onJump: () => { inputRef.current.keys.up = true; setTimeout(() => { inputRef.current.keys.up = false; }, 180); },
  });

  const profile = useMemo(() => generateMarsProfile(seed), [seed]);

  useEffect(() => {
    document.title = "Mars — Seeded Exobiology Surface";
    try { setMuted(!isFxEnabled()); } catch {}
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    const goFull = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    };
    window.addEventListener("pointerdown", goFull, { once: true });
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      window.removeEventListener("pointerdown", goFull);
    };
  }, []);

  useEffect(() => {
    if (!info) return undefined;
    const id = setTimeout(() => setInfo(false), 7000);
    return () => clearTimeout(id);
  }, [info]);

  useEffect(() => {
    requestDayNightPlace();
    if (!liveTime) return undefined;
    const apply = () => {
      try {
        const place = getDayNightPlace();
        setTime(timeOfDay01(Date.now(), place.lat, place.lon));
      } catch {}
    };
    apply();
    const id = setInterval(apply, 10000);
    return () => clearInterval(id);
  }, [liveTime]);

  const setManualTime = (t) => { setLiveTime(false); setTime(t); };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try { setFxEnabled(!next); } catch {}
  };
  function select(sel) {
    setSelected(sel || null);
    if (sel && mode === "orbit") setFocusReq({ pos: sel.pos, nonce: Date.now() });
  }
  const presets = [["Dawn", 0.26], ["Day", 0.5], ["Dusk", 0.72], ["Night", 0.95]];
  const c = profile.counts;

  return (
    <main style={{
      position: "fixed", inset: 0, overflow: "hidden", background: "#120806",
      color: "#f6e8da", fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      touchAction: "none", overscrollBehavior: "none",
    }}>
      <div style={{ position: "absolute", inset: 0 }}>
        <MarsScene
          profile={profile}
          worldKey={seed}
          timeOfDay={time}
          mode={mode}
          inputRef={inputRef}
          focusReq={focusReq}
          onSelect={select}
          selectedId={selected ? selected.id : null}
          fireRef={fireRef}
          onCreatureHit={setHitHud}
          horseRef={horse.horseRef}
        />
      </div>

      {/* Top-left orb stack: INFO, mute. Backpack rides below in scene. */}
      <div style={{ position: "absolute", top: 12, left: 12, display: "flex", flexDirection: "column", gap: 10, zIndex: 12 }}>
        <button type="button" style={orb(info)} aria-label="Toggle information" aria-pressed={info}
          onClick={() => setInfo((v) => !v)}>
          <span style={{ fontSize: 17 }}>i</span><span>INFO</span>
        </button>
        <button type="button" style={orb(muted)} aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted}
          onClick={toggleMute}>
          <span style={{ fontSize: 15 }}>{muted ? "🔇" : "🔊"}</span><span>{muted ? "MUTED" : "SOUND"}</span>
        </button>
      </div>

      {/* Fullscreen orb, very top-right. */}
      <button type="button" style={{ ...orb(isFullscreen), position: "absolute", top: 12, right: 12 }}
        aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"} aria-pressed={isFullscreen}
        onClick={toggleFullscreen}>
        <span style={{ fontSize: 15 }}>{isFullscreen ? "⤢" : "⛶"}</span>
        <span>{isFullscreen ? "EXIT" : "FULL"}</span>
      </button>

      {/* Mode orbs bottom-centre, clear of stick (left) and ATTACK (right). */}
      <div style={{
        position: "absolute", bottom: 16, left: "50%", transform: "translateX(-50%)",
        display: "flex", gap: 10, zIndex: 12,
      }}>
        {[["walk", "🚶", "WALK"], ["fly", "🪽", "FLY"], ["orbit", "🪐", "ORBIT"]].map(([m, glyph, label]) => (
          <button key={m} type="button" style={orb(mode === m)} aria-pressed={mode === m}
            aria-label={`${label} mode`} onClick={() => setMode(m)}>
            <span style={{ fontSize: 15 }}>{glyph}</span><span>{label}</span>
          </button>
        ))}
      </div>

      <AttackOrbCombat {...combatHudProps(combat, { bottom: 190, right: 16 })} />
      {mode === "walk" && (
        <HorseOrbs horse={horse} accent={ACCENT}
          style={{ left: 16, bottom: "calc(env(safe-area-inset-bottom,0px) + 150px)" }} />
      )}

      {hitHud && (
        <div style={{
          position: "absolute", top: 76, left: "50%", transform: "translateX(-50%)",
          width: 170, zIndex: 11, pointerEvents: "none", textAlign: "center",
          color: "#ffe3cc", fontSize: 11, letterSpacing: 1, textShadow: "0 1px 4px #000",
        }}>
          <div>{hitHud.name}{hitHud.maxHp ? ` ${hitHud.hp}/${hitHud.maxHp}` : ""}</div>
          {hitHud.maxHp > 0 && (
            <div style={{ height: 5, background: "rgba(0,0,0,0.6)", borderRadius: 3, marginTop: 3 }}>
              <div style={{ height: "100%", width: `${(hitHud.hp / hitHud.maxHp) * 100}%`, background: "#ff7a3c", borderRadius: 3 }} />
            </div>
          )}
        </div>
      )}

      {selected && !info && (
        <div role="dialog" aria-label={selected.name} style={{
          position: "absolute", bottom: 86, left: "50%", transform: "translateX(-50%)",
          width: "min(320px, 86vw)", zIndex: 11, background: "rgba(16,7,3,0.92)",
          border: `1px solid ${ACCENT}`, borderRadius: 14, padding: "10px 14px",
          fontSize: 13, lineHeight: 1.45,
        }}>
          <b style={{ color: ACCENT, letterSpacing: 1 }}>{selected.name}</b>
          <div>{selected.niche} · {selected.element}</div>
          <div style={{ color: "#c99a78" }}>{selected.diet}</div>
          <button type="button" style={{ ...orb(false), width: 44, height: 44, marginTop: 6 }}
            aria-label="Close organism panel" onClick={() => select(null)}>
            <span style={{ fontSize: 14 }}>✕</span>
          </button>
        </div>
      )}

      {info && (
        <div role="note" style={{
          position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)",
          width: "min(340px, 70vw)", maxHeight: "72dvh", overflowY: "auto", zIndex: 11,
          background: "rgba(16,7,3,0.9)", border: `1px solid ${ACCENT}`,
          borderRadius: 14, padding: "12px 16px", fontSize: 13, lineHeight: 1.5,
        }}>
          <b style={{ letterSpacing: 3, color: ACCENT }}>MARS</b>
          <div>{profile.worldName} — {profile.biomeClass}. Stick/WASD move, drag to look,
            ATTACK orb fires your backpack weapon. Mars life drops Fire Essence —
            walk over it to collect and stack.</div>
          <div style={{ marginTop: 8 }}>
            TIME {timeString(time)} · {timeLabel(time)}{liveTime ? " · LIVE" : " · MANUAL"}
            <input type="range" min="0" max="1000" value={Math.round(time * 1000)}
              onChange={(e) => setManualTime(Number(e.target.value) / 1000)}
              aria-label="Time of day" style={{ width: "100%", accentColor: ACCENT }} />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {presets.map(([label, t]) => (
                <button key={label} type="button" style={{ ...orb(false), width: 48, height: 48 }}
                  aria-label={`Set time to ${label}`} onClick={() => setManualTime(t)}>
                  <span>{label.toUpperCase()}</span>
                </button>
              ))}
              <button type="button" style={{ ...orb(liveTime), width: 48, height: 48 }}
                aria-label="Follow real time" aria-pressed={liveTime} onClick={() => setLiveTime(true)}>
                <span>REAL</span>
              </button>
            </div>
          </div>
          <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
            <input type="text" value={seedInput} aria-label="World seed"
              onChange={(e) => setSeedInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && seedInput.trim()) { setSeed(seedInput.trim().toUpperCase()); setSelected(null); } }}
              style={{
                flex: 1, minWidth: 0, minHeight: 44, padding: "8px 12px", borderRadius: 999,
                border: "1px solid #5a3220", background: "#1c0d06", color: "#f6e8da",
                letterSpacing: 2, textTransform: "uppercase",
              }} />
            <button type="button" style={{ ...orb(false), width: 48, height: 48 }} aria-label="Apply seed"
              onClick={() => { if (seedInput.trim()) { setSeed(seedInput.trim().toUpperCase()); setSelected(null); } }}>
              <span>SEED</span>
            </button>
            <button type="button" style={{ ...orb(false), width: 48, height: 48 }} aria-label="Random seed"
              onClick={() => { const s = "MARS-" + Math.floor(1000 + Math.random() * 9000); setSeedInput(s); setSeed(s); setSelected(null); }}>
              <span>🎲</span>
            </button>
          </div>
          <div style={{ marginTop: 8, color: "#c99a78" }}>
            {ELEMENT_LABELS.map(([key, label]) => `${label} ${profile.elements[key]}%`).join(" · ")}
            <br />GRAVITY {profile.gravity} · {profile.surfaceTemp} · {profile.atmosPressure}
            <br />FLORA {c.flora} · AIRBORNE {c.airborne} · GRAZERS {c.grazers} ·
            CARNIVORES {c.carnivores} · HYDRO {c.waterBorne} · FERRO {c.mercuryBorne}
          </div>
          {NICHE_ORDER.map((niche) => {
            const s = profile.speciesCatalog[niche];
            return (
              <div key={niche} style={{ borderTop: "1px solid #3a2013", paddingTop: 6, marginTop: 6 }}>
                <b>{s.name}</b> <span style={{ color: ACCENT, fontSize: 11, letterSpacing: 1 }}>{s.niche}</span>
                <div style={{ color: "#c99a78" }}>{s.diet}</div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
