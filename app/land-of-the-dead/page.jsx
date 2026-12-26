"use client";

// app/land-of-the-dead/page.jsx — THE LAND OF THE DEAD (Merlin, Nov 16, 2026;
// reshaped Dec 5, 2026: ENDLESS FLAT, by his order from the phone video).
//
// The fields where the dead wander: an endless flat world, fully
// explorable, no barriers, no boundaries (the Nov 16 unify law).
// You arrive by the floor drop from the hub and walk the ashen
// ground under a pale moon, among dead trees, tilted gravestones,
// cold wisps, and the wandering souls — the ledger souls stand in
// the world itself now, not just in the list below the stage. The
// Pale Gate stands on the far side of the home region, where the
// dead pass onward.
//
// Controls are the universal controls core (components/world/
// ControlsCore.jsx), consumed as-is: fixed joystick bottom-left,
// JUMP + FIRE orbs in the draggable dock, 5 s hint pill, fullscreen
// orb at the very top right of the game screen. This world has no
// backpack orb and no merchant — the core shows only the slots a
// world actually has (the Mars 2 / Earth 4 rule: nothing invented),
// so there is no ORBS orb here. FIRE is the spirit hunt (Dec 12,
// 2026 — canon: kill spirits to acquire souls): aim by looking, the
// nearest spirit in front of you takes the hit, and a kill acquires
// its soul into this copy's count (lib/land-of-the-dead/spirits.js).
//
// EVERY HELLSCAPE GETS ITS OWN COPY: the realm you dropped from
// names the copy under it, tints the orbs with its own hue, and
// keeps its own acquired count + taken spirits on this device. The
// arrivals pool is shared — everything killed anywhere is sent
// here. Acquired souls bank into the server soul balance on each
// kill when signed in (POST /api/land-of-the-dead/bank; souls SQL
// ran Dec 15) — the server credits only the unbanked delta, so
// nothing here fake-credits a balance.
//
// The way back is the floor drop: worker C owns the return UI —
// lib/world/floor-drop.js mounts it at the anchor below. This page
// builds no return UI of its own.

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import ControlsCore from "@/components/world/ControlsCore";
import { useRealmInfoFade } from '@/components/useRealmInfoFade';
import { LandOfTheDeadReturnOrb, useLandOfTheDeadReturn } from "@/components/world/FloorDrop";
import { fetchServerSouls, readSoulArrivals, seedSouls, WanderingSoulField } from "@/lib/land-of-the-dead/souls";
import { copyForOrigin, readHuntState, writeHuntState, standingSouls, fireAtSpirits } from "@/lib/land-of-the-dead/spirits";
import { recordAscension } from "@/lib/soul-control/population";
import { supabase } from "@/lib/supabase";

// R3F scene loads client-side only (WebGL).
const LandOfTheDeadScene = dynamic(() => import("./world3d"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#bfe8d8", letterSpacing: 3, fontSize: 12 }}>
      THE DEAD ARE WAKING…
    </div>
  ),
});

const ACCENT = "#bfe8d8";

export default function LandOfTheDeadPage() {
  const moveRef = useRef({ x: 0, y: 0 });
  // The walker's pose, written by the rig each frame — FIRE aims
  // from where you stand and where you look.
  const poseRef = useRef({ x: 0, z: 0, yaw: 0 });
  const jumpRef = useRef(false);
  const hudRef = useRef({ height: 0, grounded: true });
  const [hud, setHud] = useState({ height: 0, grounded: true });
  const [region, setRegion] = useState("The Arrival Field");
  const [fullscreen, setFullscreen] = useState(true) // fullscreen default (Dec 21 2026), no FULL/minimize button;
  // FLOOR-DROP RETURN (WS-C, Nov 16): where the user dropped from,
  // so the floor portal knows where to send them back.
  const floorReturn = useLandOfTheDeadReturn();
  // THIS COPY of the Land of the Dead: named by the realm dropped
  // from, its own acquired count + taken spirits (spirits.js).
  const copy = copyForOrigin(floorReturn.origin);
  const [hunt, setHunt] = useState({ acquired: 0, taken: {}, wounded: {} });
  const [lastShot, setLastShot] = useState("");
  const [huntTick, setHuntTick] = useState(0);
  useEffect(() => {
    if (!floorReturn.ready) return;
    setHunt(readHuntState(copy.key));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floorReturn.ready, copy.key]);
  // Taken spirits re-form with time — a slow tick lets them back
  // into the field without a reload.
  useEffect(() => {
    const id = setInterval(() => setHuntTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);
  // The wandering souls: the seed field first (worker D's module),
  // then the server ledger lands after mount (see below) and takes
  // the lead — the same souls state feeds the 3D figures and the
  // DOM panel under the stage.
  const [souls, setSouls] = useState(() => seedSouls());
  // Realm info fade (Merlin, Nov 13): a click anywhere fades the
  // header + placebar overlay out (opacity only, never a hard cut);
  // the Info button brings it back. Same shared hook as the other
  // portal realms — the overlay here is the header + placebar, not
  // the legacy full-screen HUD, and the drag/stick/look handlers
  // live in ControlsCore + the scene rig, not this page.
  const [reduced, setReduced] = useState(false);
  const { infoHidden, fadeInfo, restoreInfo, infoStyle } = useRealmInfoFade({ reduced });
  useEffect(() => {
    try {
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch { /* desktop defaults stand */ }
  }, []);
  // SOULS (Dec 5, 2026 — the endless field): the server ledger is
  // the shared truth — read after mount (client-only fetch), so the
  // server render and the first client paint agree on the seed field.
  // Server souls first, then device-local arrivals not already in
  // the ledger, then the 12 seeds only when both are empty — the
  // world is never soulless on a first visit. The arrivals count
  // feeds the vitals line below.
  const [arrivals, setArrivals] = useState(0);
  useEffect(() => {
    let alive = true;
    fetchServerSouls().then(({ ok, souls: serverSouls }) => {
      if (!alive) return;
      const local = readSoulArrivals();
      if (ok && serverSouls.length > 0) {
        const seen = new Set(serverSouls.map((s) => s.id));
        setSouls([...serverSouls, ...local.filter((s) => !seen.has(s.id))]);
        setArrivals(serverSouls.length);
      } else if (local.length > 0) {
        setSouls(local);
        setArrivals(local.length);
      }
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    document.title = "Land of the Dead — The Fields Where the Dead Wander";
  }, []);

  // 7-second info block (Merlin, Dec 7-8): the world info fades 7 s
  // after load; the INFO button brings it back until tapped again.
  useEffect(() => {
    const id = setTimeout(() => fadeInfo(), 7000);
    return () => clearTimeout(id);
  }, [fadeInfo]);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const down = (e) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [fullscreen]);

  // Live altitude readout (200 ms — cheap DOM text, no canvas re-render).
  useEffect(() => {
    const id = setInterval(() => {
      const cur = hudRef.current;
      setHud((prev) =>
        Math.abs(prev.height - cur.height) > 0.02 || prev.grounded !== cur.grounded
          ? { height: cur.height, grounded: cur.grounded }
          : prev
      );
    }, 200);
    return () => clearInterval(id);
  }, []);

  const onMove = useCallback((x, y) => {
    moveRef.current = { x, y };
  }, []);

  const onRegion = useCallback((name) => {
    setRegion(name);
  }, []);

  // The spirits standing in this copy right now (taken ones are
  // gone until they re-form). huntTick re-runs this as time passes.
  const standing = standingSouls(souls, hunt);
  void huntTick;

  // FIRE: kill spirits, acquire souls. One press, one hit on the
  // nearest spirit you are looking at; a kill acquires its soul
  // into this copy's device-local count.
  // Bank acquired souls into the server soul balance (signed in
  // only). The server reads the ledger's already-banked total for
  // this copy and credits only the delta, so calling this on every
  // kill is safe. Signed out (401 / no session) the souls stay in
  // this copy's device-local count and the note says so plainly.
  const bankSouls = useCallback(async (acquired) => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token || null;
      if (!token) {
        setLastShot((prev) => `${prev} Sign in to bank acquired souls to your soul balance.`);
        return;
      }
      const res = await fetch("/api/land-of-the-dead/bank", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ copyKey: copy.key, acquired }),
      });
      if (res.status === 401) {
        setLastShot((prev) => `${prev} Sign in to bank acquired souls to your soul balance.`);
        return;
      }
      const out = await res.json().catch(() => null);
      if (res.ok && out && out.banked > 0) {
        setLastShot((prev) => `${prev} Banked to your soul balance.`);
      }
    } catch { /* banking is best-effort; the local count stands */ }
  }, [copy.key]);

  const onFire = useCallback(() => {
    const shot = fireAtSpirits({ player: poseRef.current, souls, state: hunt });
    if (!shot.target) {
      setLastShot("Only ash. Face a spirit and fire again.");
      return;
    }
    if (shot.killed) recordAscension(shot.target);
    writeHuntState(copy.key, shot.state);
    setHunt(shot.state);
    setLastShot(shot.killed
      ? `You took the soul of ${shot.target.name} — its form ascends to Heaven. ${shot.state.acquired} acquired beneath ${copy.label}.`
      : `${shot.target.name} shudders — ${shot.hitsLeft} more hit${shot.hitsLeft === 1 ? "" : "s"}.`);
    if (shot.killed) bankSouls(shot.state.acquired);
  }, [souls, hunt, copy.key, copy.label, bankSouls]);

  return (
    <main className="lotd" onPointerDown={fadeInfo}>
      <div className="lotd-bg" aria-hidden="true" />
      <style>{`
        .lotd { min-height: 100dvh; background: #0b0f0e; color: #e8f2e4; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; display: flex; flex-direction: column; position: relative; }
        .lotd-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none;
          background: radial-gradient(120% 90% at 50% 0%, #1c2622 0%, #121a17 45%, #0b0f0e 100%); }
        .lotd > *:not(.lotd-bg) { position: relative; z-index: 1; }
        .lotd header { padding: 18px 20px 10px; background: linear-gradient(rgba(11,15,14,0.82), rgba(11,15,14,0.88)), url(/images/land-of-the-dead/land-of-the-dead-banner.webp) center 30%/cover; }
        .lotd .kicker { font-size: 11px; letter-spacing: 4px; color: ${ACCENT}; text-transform: uppercase; }
        .lotd h1 { margin: 4px 0 2px; font-size: clamp(1.6rem, 5vw, 2.6rem); letter-spacing: 6px; font-weight: 800; }
        .lotd .sub { color: #a8c4b2; font-size: 0.9rem; max-width: 60ch; }
        .lotd .stage { position: relative; margin: 10px 16px 0; border: 1px solid #2e4038; border-radius: 14px; overflow: hidden; height: min(62dvh, 560px); min-height: 320px; background: #000; }
        .lotd .stage canvas { touch-action: none; }
        .lotd .placebar { position: absolute; left: 12px; top: 12px; z-index: 5;
          background: linear-gradient(rgba(11,15,14,0.93), rgba(11,15,14,0.93)); border: 1px solid ${ACCENT}; border-radius: 10px; padding: 10px 14px;
          font-size: 0.8rem; letter-spacing: 1px; color: #e8f2e4; pointer-events: none; }
        .lotd .placebar b { color: ${ACCENT}; }
        .lotd .placebar-sub { font-size: 0.72rem; color: #a8c4b2; letter-spacing: 1px; }
        .lotd .world { margin: 0 16px 20px; border: 1px solid #2e4038; border-radius: 14px; padding: 16px 18px; background: rgba(13,18,16,0.72); }
        .lotd .world h3 { margin: 0 0 4px; font-size: 0.95rem; letter-spacing: 3px; color: ${ACCENT}; }
        .lotd .world .biome { color: #a8c4b2; font-size: 0.85rem; letter-spacing: 1px; margin-bottom: 10px; }
        .lotd .world .vitals { font-size: 0.82rem; color: #a8c4b2; letter-spacing: 1px; line-height: 1.7; }
        .lotd .places { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
        .lotd .places .row { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: baseline; border-top: 1px solid #223129; padding-top: 8px; font-size: 0.85rem; }
        .lotd .places .name { font-weight: 700; color: #e8f2e4; }
        .lotd .places .line { color: #a8c4b2; font-size: 0.8rem; }
      `}</style>

      <header style={infoStyle} aria-hidden={infoHidden}>
        <div className="kicker">THE NETHER FIELDS · BENEATH {copy.label.toUpperCase()}</div>
        <h1>LAND OF THE DEAD</h1>
        <div className="sub">The fields where the dead wander — ashen ground under a pale moon, dead trees, tilted stones, cold wisps, and the souls themselves, drifting. Walk it all: the land runs on without end, and there is nowhere you cannot go. Face a spirit and FIRE to take its soul.</div>
      </header>

      <div className="stage" style={fullscreen ? { position: "fixed", inset: 0, zIndex: 80, margin: 0, height: "100dvh", borderRadius: 0, border: "none" } : undefined}>
        <LandOfTheDeadScene
          moveRef={moveRef}
          jumpRef={jumpRef}
          hudRef={hudRef}
          onRegion={onRegion}
          onReturn={floorReturn.returnToOrigin}
          onHellPortal={() => { window.location.assign('/hell'); }}
          souls={standing}
          poseRef={poseRef}
          copyKey={copy.key}
        />
        <div className="placebar" aria-live="polite" style={infoStyle} aria-hidden={infoHidden}>
          <b>You are in: {region}</b>
          <br />
          <span className="placebar-sub">HEIGHT {hud.height.toFixed(1)} m · {hud.grounded ? "GROUNDED" : "AIRBORNE"}</span>
          <br />
          <span className="placebar-sub">SOULS ACQUIRED HERE: {hunt.acquired}{lastShot ? ` · ${lastShot}` : ""}</span>
        </div>
        {/* Universal controls core (Merlin, Nov 16 ~03:49): the fixed
            joystick bottom-left, the docked JUMP + FIRE orbs, the 5 s
            hint pill, the fullscreen orb top-right. No backpack and
            no merchant here, so those core slots stay off — nothing
            invented. FIRE is the spirit hunt (Dec 12). */}
        <ControlsCore world="land-of-the-dead" accent={copy.hue}
          onMove={onMove}
          onJump={() => { jumpRef.current = true; }}
          onFire={onFire}
          columnBottom={96}
          hint="Drag to look · FIRE takes souls"
          topOffsetPx={104}
        />
        {/* FLOOR-DROP RETURN — owned by WS-C: lib/world/floor-drop.js mounts the return here */}
        <div id="lotd-return-anchor" style={{ position: "absolute", right: 86, bottom: 162, zIndex: 6 }}>
          <LandOfTheDeadReturnOrb
            ready={floorReturn.ready}
            originLabel={floorReturn.returnLabel}
            onReturn={floorReturn.returnToOrigin}
          />
        </div>
        {/* Realm info restore (shared fade): only renders while the
            overlay is faded — sits top-centre in the space the header
            leaves behind, below the stage edge. */}
        {infoHidden && (
          <button
            type="button"
            aria-label="Show realm information"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={restoreInfo}
            className="absolute left-1/2 top-28 z-30 -translate-x-1/2 rounded-full border border-white/30 bg-black/60"
            style={{ width: 56, height: 56, color: "#e8f2e4", fontSize: 11, letterSpacing: 1 }}
          >
            i<br />INFO
          </button>
        )}
      </div>

      <section className="world" aria-label="World profile">
        <h3>LAND OF THE DEAD — THE FIELDS</h3>
        <div className="biome">Ashen fields · endless · holds every soul · Eternal dusk under the pale moon</div>
        <div className="vitals">
          GRAVITY 9.81 m/s² · WALK 6 m/s · JUMP 3.0 m/s (APEX 0.46 m, HANG 0.61 s)<br />
          NO WALLS, NO EDGES — WALK AS FAR AS YOU LIKE · THE GROUND STREAMS ON WITHOUT END<br />
          THE DEAD KEEP ARRIVING — {arrivals} ARRIVED · THE FIELDS HOLD THEM ALL<br />
          THIS COPY LIES BENEATH {copy.label.toUpperCase()} · {hunt.acquired} SOUL{hunt.acquired === 1 ? "" : "S"} ACQUIRED HERE · ACQUIRED SOULS BANK TO YOUR SOUL BALANCE WHEN SIGNED IN
        </div>
        <div className="places">
          <div className="row">
            <span className="name">The Arrival Field</span>
            <span className="line">The floor drop sets you down here. The dead arrive the same way — and keep walking.</span>
          </div>
          <div className="row">
            <span className="name">The Bone Orchard</span>
            <span className="line">Dead trees in rows, like an orchard that never bore fruit.</span>
          </div>
          <div className="row">
            <span className="name">The Grey Mere</span>
            <span className="line">Still water, grey as slate. Nothing drinks from it.</span>
          </div>
          <div className="row">
            <span className="name">The Hell Portal</span>
            <span className="line">East of the Arrival Field, a burning arch labelled HELL — walk through it to return to Hell. Anti-Life victims wake in the copy of these fields under Hell.</span>
          </div>
          <div className="row">
            <span className="name">The Pale Gate</span>
            <span className="line">Two pale pillars on the far side. The dead pass through — and do not come back.</span>
          </div>
        </div>
      </section>
      {/* The wandering souls (worker D's module): a DOM/SVG panel,
          not an R3F component — it cannot mount inside the WebGL
          Canvas, so it rides on the page under the stage, fed by the
          same souls state the 3D figures render from (server ledger
          first, then device-local arrivals, then the seeds). The
          souls are walked among in the world; the field names them here. */}
      <section className="world" aria-label="The wandering dead">
        <WanderingSoulField souls={standing} />
      </section>
    </main>
  );
}
