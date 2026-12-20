"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { timeOfDay01, getDayNightPlace, requestDayNightPlace } from "@/lib/day-night";
import { IcSunrise, IcSun, IcSunset, IcMoon, IcRoute, IcBolt, IcCloudRain } from "@/app/artemis-ui/icons";
import { JUPITER2_SEED, LIGHTNING_MONSTER_COUNT, DEMOBAT_COUNT } from "@/lib/jupiter2/profile";
import { LIGHTNING_MONSTER_MODELS, DEMOBAT_MODEL_ID, modelUrlFor } from "@/lib/jupiter2/models";
import { prefetchHawkins } from "@/lib/hawkins/loader";
import { preloadGlb } from "@/app/hollow-earth/model-loader";
import OrbButton, { OrbLabel } from "@/components/world/OrbButton";
import { texturePath } from "@/lib/textures/catalog";
import { jupiter2PanelSurface } from "@/lib/jupiter2/wraps";
import { useOrbDock } from "@/components/world/useOrbDock";
import { jupiter2DockExclusions, JUPITER2_ORB_SIZES } from "@/lib/jupiter2/hud-layout";
import { createSoundEngine } from "@/lib/sound/engine";
import { SEED_PROFILES } from "@/lib/sound/seed-profiles";
import { isFxEnabled } from "@/lib/fx";
import {
  JUPITER2_SOUND_PROFILES,
  JUPITER2_AMBIENT_ID,
  JUPITER2_SOUND_CREDIT,
} from "@/lib/jupiter2/sounds";

// R3F scene loads client-side only (WebGL).
const Jupiter2Scene = dynamic(() => import("@/components/jupiter2/Jupiter2Scene"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#e8a35c", letterSpacing: 3, fontSize: 12 }}>
      ENTERING THE STORM…
    </div>
  ),
});

const ACCENT = "#e8a35c";
const PRESET_ICONS = [IcSunrise, IcSun, IcSunset, IcMoon];

// Orb dock sizes (lib/world/orb-dock.js — the one shared mechanism,
// also used by Hollow Earth): px side per draggable orb. The whole
// J2 map, not just JUMP — the page's dock instance prunes the shared
// map too, so it must measure the scene's orbs at their true sizes
// (lib/jupiter2/hud-layout.js JUPITER2_ORB_SIZES, the one map).

// Same clock helpers the other surface pages use (t: 0..1 of a day).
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

export default function Jupiter2Page() {
  const inputRef = useRef({ keys: { fwd: false, back: false, left: false, right: false, up: false, down: false, boost: false } });
  // Panel graphics are DOM backgrounds (texturePath, not the 3D
  // load); a missing graphic falls back to the banner already there.
  const creaturePanelBg = texturePath(jupiter2PanelSurface('creature'));
  const jumpRef = useRef(false);
  const [combatOn, setCombatOn] = useState(false); // universal combat: JUMP stands down (combat set carries its own)
  // SOUNDS (Merlin, Dec 4, 2026 — site-wide sounds round): the
  // shared engine with Jupiter 2's profiles — storm bed, thunder,
  // monster roars, bat screeches, speeder loop, blaster, orb
  // pickup, jump, lever, UI taps. Unlock on the first gesture
  // (never autoplay); mute follows the launcher FX setting. The
  // stable facade goes into the scene as the `sound` prop, so the
  // scene's own events (thunder, strikes, footsteps, lever, fire)
  // play through the same engine. Log mirrors Enyo's.
  const soundRef = useRef(null);
  const [soundUnlocked, setSoundUnlocked] = useState(false);
  const soundLogRef = useRef([]);
  const getSound = () => {
    if (!soundRef.current) {
      soundRef.current = createSoundEngine({ profiles: [...SEED_PROFILES, ...JUPITER2_SOUND_PROFILES] });
      soundRef.current.setMuted(!isFxEnabled());
      if (typeof window !== "undefined") window.__jupiter2Sound = { log: soundLogRef.current, engine: soundRef.current };
    }
    return soundRef.current;
  };
  const sfx = (id, sourcePos = null, listenerPos = null) => {
    const res = getSound().playSound(id, null, sourcePos, listenerPos);
    soundLogRef.current = [...soundLogRef.current.slice(-49), { id, at: Date.now(), played: !!(res && res.played), reason: (res && res.reason) || null }];
    if (typeof window !== "undefined") window.__jupiter2Sound = { log: soundLogRef.current, engine: soundRef.current };
    return res;
  };
  const sfxUi = (id) => sfx(id);
  const soundFacadeRef = useRef(null);
  if (!soundFacadeRef.current) {
    soundFacadeRef.current = {
      event: (id, sourcePos, listenerPos) => sfx(id, sourcePos, listenerPos),
      ui: (id) => sfxUi(id),
      startLoop: (id) => getSound().startLoop(id),
      stopLoop: (id) => getSound().stopLoop(id),
    };
  }
  const [time, setTime] = useState(0.32);
  // Day/night (the shared law, same as Mars): the clock runs on REAL
  // time by default — timeOfDay01 for the walker's place (real
  // location when granted, Sydney when not), refreshed every 10 s.
  // The slider and presets still work: touching either one takes
  // the clock manual, and REAL TIME hands it back.
  const [liveTime, setLiveTime] = useState(true);
  const liveTimeRef = useRef(true);
  const setManualTime = (t) => {
    liveTimeRef.current = false;
    setLiveTime(false);
    setTime(t);
  };
  const resumeLiveTime = () => {
    liveTimeRef.current = true;
    setLiveTime(true);
  };

  useEffect(() => {
    requestDayNightPlace();
    if (!liveTime) return undefined;
    const applyRealTime = () => {
      try {
        const place = getDayNightPlace();
        setTime(timeOfDay01(Date.now(), place.lat, place.lon));
      } catch {}
    };
    applyRealTime();
    const id = setInterval(applyRealTime, 10000);
    return () => clearInterval(id);
  }, [liveTime]);
  const [mode, setMode] = useState("walk"); // walk | orbit — Jupiter 2 is street level first
  const [selected, setSelected] = useState(null);
  // Fullscreen (Merlin, Nov 16 ~00:02 — "full screen like we have
  // for earth 2"): Earth 2's mechanism is a fixed inset-0 overlay
  // that takes over the whole screen when you enter the world, with
  // an exit back to the menu. This page's stage is the same shape:
  // fullscreen BY DEFAULT (Merlin, Nov 24 dive round item 3) —
  // the stage mounts fixed inset-0 at z-80, and Escape or the
  // EXIT orb drops it back to the boxed stage. The R3F canvas
  // resizes itself to its parent, so no resize call is needed.
  const [fullscreen, setFullscreen] = useState(true);
  // Orb dock (Merlin, Nov 16 ~02:35 — the Hollow Earth mirror): JUMP
  // is free-floating and draggable; its spot persists per user under
  // `olympus:jupiter-2:orb-dock:v1` (lib/world/orb-dock.js). The
  // fullscreen orb stays fixed top-right — the law puts it there,
  // and a draggable maximize would drift off its corner.
  // The stage is measured (ResizeObserver) so the dock knows EVERY
  // control's slot as an exclusion (lib/jupiter2/hud-layout.js
  // jupiter2DockExclusions): a dragged orb can never park on another
  // control, and a stored spot already covering one is repaired back
  // to its home. Nov 16 the list held only the backpack's home —
  // Nov 24 Merlin found DISMOUNT overlapped by another button while
  // riding, and the cause was a stored dragged spot: the dock knew
  // no slot but the backpack's. The scene's dock instance gets the
  // same measurement.
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState(null);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const apply = () => setStageSize({ w: el.clientWidth, h: el.clientHeight });
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const exclusions = useMemo(
    () => (stageSize ? jupiter2DockExclusions(stageSize.w, stageSize.h) : null),
    [stageSize],
  );
  const dock = useOrbDock('jupiter-2', JUPITER2_ORB_SIZES, { stageSize, exclusions });

  // iOS Safari "Search" pill (Merlin, Nov 16 — J2 videos): the pill
  // strands when a focused search field (the hub menu's) unmounts
  // during navigation to this page, and it lands on top of the HP
  // orb. Jupiter 2 carries no search field of its own, so blur on
  // entry — the same blur the hub (app/page.jsx) and Erebus
  // (app/erebus/page.jsx) run when their search fields close.
  useEffect(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const down = (e) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [fullscreen]);

  useEffect(() => {
    document.title = "Jupiter 2 — Inside the Storm";
  }, []);

  // Sounds: unlock on the first gesture; the storm bed starts
  // then. Loops stop on unmount. The FX setting is re-read on a
  // storage event (toggled in the launcher, another tab).
  useEffect(() => {
    const unlock = () => {
      try {
        getSound().unlock();
        setSoundUnlocked(true);
      } catch { /* audio unavailable */ }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    const onStorage = (e) => {
      if (e.key === "nexus_fx_enabled" && soundRef.current) {
        try { soundRef.current.setMuted(!isFxEnabled()); } catch { /* ignore */ }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("storage", onStorage);
      try {
        const s = soundRef.current;
        if (s) { s.stopLoop(JUPITER2_AMBIENT_ID); s.stopLoop("jupiter2-speeder"); }
      } catch { /* already stopped */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!soundUnlocked) return undefined;
    getSound().startLoop(JUPITER2_AMBIENT_ID);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundUnlocked]);

  // Warm the creature downloads before the scene mounts, so the
  // first monsters and bats appear from cache, not cold fetch.
  useEffect(() => {
    prefetchHawkins(DEMOBAT_MODEL_ID);
    LIGHTNING_MONSTER_MODELS.forEach((m) => preloadGlb(modelUrlFor(m.key)));
  }, []);

  function select(sel) {
    sfxUi("jupiter2-ui-tap");
    setSelected(sel || null);
  }

  function toggleMode(m) {
    sfxUi("jupiter2-ui-tap");
    setMode((prev) => (prev === m ? "walk" : m));
  }

  const presets = [["Dawn", 0.26], ["Day", 0.5], ["Dusk", 0.72], ["Night", 0.95]];

  return (
    <main className="jupiter2">
      <div className="jupiter2-bg" aria-hidden="true" />
      <style>{`
        .jupiter2 { min-height: 100dvh; background: #120806; color: #f6e8da; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; display: flex; flex-direction: column; position: relative; }
        .jupiter2-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none;
          background: radial-gradient(120% 90% at 50% 0%, #3a2410 0%, #22100a 45%, #120806 100%); }
        .jupiter2 > *:not(.jupiter2-bg) { position: relative; z-index: 1; }
        .jupiter2 header { padding: 18px 20px 10px; background: linear-gradient(rgba(18,8,6,0.82), rgba(18,8,6,0.88)), url(/images/jupiter-2/jupiter2-intro-banner.webp) center 30%/cover; }
        /* Page-intro art (Merlin, Nov 16 — the J2 layout): one
           true-to-place illustrated graphic for this surface, the
           Swamp Run wrap — art under a dark scrim, the kicker +
           title + sub read on top. No repeats: the creature panel
           and the deck trade panel wear their own. */
        .jupiter2 .kicker { font-size: 11px; letter-spacing: 4px; color: ${ACCENT}; text-transform: uppercase; }
        .jupiter2 h1 { margin: 4px 0 2px; font-size: clamp(1.6rem, 5vw, 2.6rem); letter-spacing: 6px; font-weight: 800; }
        .jupiter2 .sub { color: #c99a78; font-size: 0.9rem; max-width: 60ch; }
        .jupiter2 .stage { position: relative; margin: 10px 16px 0; border: 1px solid #5a3220; border-radius: 14px; overflow: hidden; height: min(62dvh, 560px); min-height: 320px; background: #000; }
        .jupiter2 .stage canvas { touch-action: none; }
        .jupiter2 .panel { position: absolute; left: 12px; bottom: 12px; right: 12px; max-width: 430px; z-index: 5;
          background: linear-gradient(rgba(16,7,3,0.93), rgba(16,7,3,0.93)); border: 1px solid ${ACCENT}; border-radius: 10px; padding: 14px 16px; }
        .jupiter2 .panel h2 { margin: 0 0 6px; font-size: 1.05rem; letter-spacing: 2px; color: ${ACCENT}; }
        .jupiter2 .panel p { margin: 0 0 6px; font-size: 0.88rem; line-height: 1.5; color: #f0dcc8; }
        .jupiter2 .panel .meta { font-size: 0.78rem; letter-spacing: 1px; color: #c99a78; text-transform: uppercase; }
        .jupiter2 .controls { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 14px 20px 14px 84px; } /* left clears the fixed BASE orb at 390x660 */
        .jupiter2 .ctl { display: flex; align-items: center; gap: 10px; font-size: 0.8rem; letter-spacing: 1px; color: #c99a78; }
        .jupiter2 input[type="range"] { width: 150px; accent-color: ${ACCENT}; }
        .jupiter2 button { min-height: 44px; min-width: 44px; padding: 10px 16px; border-radius: 8px; border: 1px solid #5a3220; background: #1c0d06; color: #f6e8da; font-size: 0.8rem; letter-spacing: 1px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        .jupiter2 button.on { background: ${ACCENT}; border-color: ${ACCENT}; color: #160a04; font-weight: 700; }
        .jupiter2 .clock { font-variant-numeric: tabular-nums; color: #fff; font-weight: 700; }
        .jupiter2 .world { margin: 0 16px 20px; border: 1px solid #5a3220; border-radius: 14px; padding: 16px 18px; background: rgba(20,9,4,0.72); }
        .jupiter2 .world h3 { margin: 0 0 4px; font-size: 0.95rem; letter-spacing: 3px; color: ${ACCENT}; }
        .jupiter2 .world .biome { color: #e8b48a; font-size: 0.85rem; letter-spacing: 1px; margin-bottom: 10px; }
        .jupiter2 .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
        .jupiter2 .chip { border: 1px solid #5a3220; border-radius: 999px; padding: 5px 12px; font-size: 0.75rem; letter-spacing: 1px; color: #f0dcc8; background: #1c0d06; }
        .jupiter2 .chip b { color: ${ACCENT}; }
        .jupiter2 .vitals { font-size: 0.82rem; color: #c99a78; letter-spacing: 1px; line-height: 1.7; }
        .jupiter2 .species { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
        .jupiter2 .species .row { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: baseline; border-top: 1px solid #3a2013; padding-top: 8px; font-size: 0.85rem; }
        .jupiter2 .species .name { font-weight: 700; color: #ffe3cc; }
        .jupiter2 .species .niche { color: ${ACCENT}; font-size: 0.75rem; letter-spacing: 1px; text-transform: uppercase; }
        .jupiter2 .species .diet { color: #c99a78; font-size: 0.8rem; }
      `}</style>

      <header>
        <div className="kicker">ARES // OLYMPUS SURFACE PROGRAM</div>
        <h1>JUPITER 2</h1>
        <div className="sub">Inside the storm — you stand on the cloud deck at street level, wind and driving rain around you, lightning cracking overhead. Summon your speeder, watch the lightning monsters on the deck and the demobats above, and follow the green beacon to the oblivion lever.</div>
      </header>

      <div ref={stageRef} className="stage" style={fullscreen ? { position: "fixed", inset: 0, zIndex: 80, margin: 0, height: "100dvh", borderRadius: 0, border: "none" } : undefined}>
        <Jupiter2Scene
          timeOfDay={time}
          mode={mode}
          inputRef={inputRef}
          onSelect={select}
          selectedId={selected ? selected.id : null}
          jumpRef={jumpRef}
          stageSize={stageSize}
          exclusions={exclusions}
          sound={soundFacadeRef.current}
          onCombatChange={setCombatOn}
        />
        {/* FULLSCREEN orb — the maximize button sits at the very top
            right OF the game screen (Merlin, Nov 16 — standing law),
            never under it. In fullscreen the same corner carries the
            EXIT orb instead; the speeder column lives top-left, so
            nothing can sit on this corner. */}
        {!fullscreen && (
          <OrbButton fn="fullscreen" ariaLabel="Enter fullscreen" onClick={() => { setFullscreen(true); sfxUi("jupiter2-ui-tap"); }}
            style={{ position: 'absolute', right: 12, top: 12, zIndex: 9 }}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⛶</span>
            <OrbLabel>FULL</OrbLabel>
          </OrbButton>
        )}
        {fullscreen && (
          <OrbButton fn="fullscreen-exit" ariaLabel="Exit fullscreen" onClick={() => { setFullscreen(false); sfxUi("jupiter2-ui-tap"); }}
            style={{ position: 'absolute', right: 12, top: 12, zIndex: 9 }}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>✕</span>
            <OrbLabel>EXIT</OrbLabel>
          </OrbButton>
        )}
        {/* Jump (Merlin, Nov 15, 2026 — same gravity logic as the
            Moon): walk mode only, hidden while a creature panel is
            open (the panel owns the bottom of the stage). A press
            while riding is swallowed by the scene — and the scene's
            BOOST orb parks above this one, never on it, so the two
            can never double-label the same corner again. Mid-column
            now (Merlin, Nov 16 — the J2 layout): FIRE sits below it
            at bottom 12 and the BACKPACK orb above it at bottom 176,
            all right-aligned at 12 px, 12 px gaps. Bottom-right,
            the Moon's button, Jupiter colours. */}
        {mode === 'walk' && !selected && !combatOn && (
          <OrbButton fn="jump" ariaLabel="Jump" size={76}
            {...dock.bind('jump', {
              onPointerDown: () => { jumpRef.current = true; sfxUi("jupiter2-jump"); },
              // A drag is not a jump: standing the queued jump down
              // the moment the press becomes a drag.
              onDragStart: () => { jumpRef.current = false; },
            })}
            style={dock.styleFor('jump', { right: 12, bottom: 168 })}>
            <span style={{ fontSize: 15 }}>JUMP</span>
          </OrbButton>
        )}
        {selected && (
          <div className="panel" role="dialog" aria-label={selected.name} style={{ padding: 0 }}>
            {/* Creature art (Merlin, Nov 16 — the J2 layout): one
                true-to-place illustrated graphic for this surface,
                the Swamp Run wrap — art under a dark scrim, text
                below it, no layout change. No repeats: the deck
                trade panel and the page intro wear their own. */}
            <div aria-hidden="true" style={{
              height: 96, borderRadius: '10px 10px 0 0',
              backgroundImage: `linear-gradient(rgba(22,10,4,0.15), rgba(22,10,4,0.55)), url(${creaturePanelBg || '/images/jupiter-2/jupiter2-creature-banner.webp'})`,
              backgroundSize: 'cover', backgroundPosition: 'center 30%',
            }} />
            <div style={{ padding: '12px 16px 14px' }}>
            <h2>{selected.name}</h2>
            <div className="meta">{selected.niche} · {selected.stage} · {selected.activity}</div>
            <p>Diet: {selected.diet}</p>
            <p>{selected.habit}</p>
            <OrbButton fn="close" ariaLabel="Close creature panel" onClick={() => select(null)} size={48} style={{ position: 'absolute', top: 8, right: 8, zIndex: 6 }}>
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>✕</span>
              <OrbLabel>CLOSE</OrbLabel>
            </OrbButton>
            </div>
          </div>
        )}
      </div>

      {/* Under-screen controls — circle orbs only (Merlin, Nov 16 —
          standing law). The TIME slider stays a slider: a continuous
          range input has no orb form, and its thumb is already a
          circle. The FULLSCREEN orb lives on the stage's top-right
          corner, not down here. */}
      <div className="controls">
        <div className="ctl">
          <span>TIME</span>
          <input type="range" min="0" max="1000" value={Math.round(time * 1000)}
            onChange={(e) => setManualTime(Number(e.target.value) / 1000)} aria-label="Time of day" />
          <span className="clock">{timeString(time)} · {timeLabel(time)}{liveTime ? " · LIVE" : " · MANUAL"}</span>
        </div>
        {presets.map(([label, t], i) => {
          const Icon = PRESET_ICONS[i % PRESET_ICONS.length];
          return (
            <OrbButton fn={`time-${label.toLowerCase()}`} key={label} onClick={() => { setManualTime(t); sfxUi("jupiter2-ui-tap"); }} ariaLabel={`Set time to ${label}`}>
              <Icon /><OrbLabel>{label.toUpperCase()}</OrbLabel>
            </OrbButton>
          );
        })}
        <OrbButton fn="live-time" active={liveTime} onClick={() => { resumeLiveTime(); sfxUi("jupiter2-ui-tap"); }} aria-pressed={liveTime} ariaLabel="Follow real time">
          <IcSun /><OrbLabel>LIVE</OrbLabel>
        </OrbButton>
        <OrbButton fn="walk" active={mode === "walk"} onClick={() => toggleMode("walk")} aria-pressed={mode === "walk"} ariaLabel={mode === "walk" ? "Walking" : "Walk"}>
          <IcRoute /><OrbLabel>WALK</OrbLabel>
        </OrbButton>
        <OrbButton fn="orbit" active={mode === "orbit"} onClick={() => toggleMode("orbit")} aria-pressed={mode === "orbit"} ariaLabel={mode === "orbit" ? "Orbiting" : "Orbit"}>
          <IcCloudRain /><OrbLabel>ORBIT</OrbLabel>
        </OrbButton>
      </div>

      <section className="world" aria-label="World profile">
        <h3>JUPITER 2 — THE STORM DECK</h3>
        <div className="biome">Gas-giant storm surface · Seed {JUPITER2_SEED}</div>
        <div className="chips">
          <span className="chip">LIGHTNING MONSTERS <b>{LIGHTNING_MONSTER_COUNT}</b></span>
          <span className="chip">DEMOBATS <b>{DEMOBAT_COUNT}</b></span>
          <span className="chip">SPEEDER <b>SUMMONABLE</b></span>
          <span className="chip">OBLIVION LEVER <b>GREEN BEACON</b></span>
        </div>
        <div className="vitals">
          GRAVITY 2.53 G · SURFACE −108 °C · ATMOSPHERE 1.0 atm at the cloud deck<br />
          WALK 6 m/s · SPEEDER 28 m/s (BOOST ×1.5) · STORM VISIBILITY SHORT BY DESIGN — FOLLOW THE GREEN BEACON
        </div>
        <div className="species">
          <div className="row">
            <span className="name">Lightning Monster</span>
            <span className="niche">Surface</span>
            <span className="diet">Feeds on storm charge — drinks lightning, grazes the charged cloud deck.</span>
          </div>
          <div className="row">
            <span className="name">Demobat</span>
            <span className="niche">Air</span>
            <span className="diet">Feeds on storm moths and wind-borne charge in the upper storm.</span>
          </div>
          <div className="row">
            <span className="name">Oblivion Lever</span>
            <span className="niche">Green beacon</span>
            <span className="diet"><IcBolt /> Pulling it warns first — only an explicit confirm arms oblivion.</span>
          </div>
        </div>
        <div style={{ opacity: 0.55, fontSize: 11, marginTop: 12 }}>{JUPITER2_SOUND_CREDIT}</div>
      </section>
    </main>
  );
}
