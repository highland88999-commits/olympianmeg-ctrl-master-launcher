// lib/gta/hud.jsx — HUD overlay: minimap, health, wanted stars, speedometer, missions.
// Plain English, cleanest UI, Safari bottom clearance.

'use client';

import { useRef, useEffect, useState, useCallback } from 'react';

export function WantedStars({ stars }) {
  return (
    <div style={{ display: 'flex', gap: 4 }} aria-label={`${stars} wanted stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} style={{
          fontSize: 18,
          color: i <= stars ? '#ffd700' : 'rgba(255,255,255,0.2)',
          textShadow: i <= stars ? '0 0 8px rgba(255,215,0,0.8)' : 'none',
        }}>★</span>
      ))}
    </div>
  );
}

export function HealthBar({ health }) {
  const pct = Math.max(0, Math.min(100, health));
  const color = pct > 50 ? '#4ade80' : pct > 25 ? '#facc15' : '#ef4444';
  return (
    <div style={{ width: 120, height: 8, background: 'rgba(0,0,0,0.5)', borderRadius: 4, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, transition: 'width 0.2s' }} />
    </div>
  );
}

// Minimap: top-down canvas showing player, vehicles, cops, mission marker
export function Minimap({ player, vehicles, cops, missionMarker, pois, worldSize = 400 }) {
  const canvasRef = useRef(null);
  const size = 140;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const scale = size / worldSize;

    // Circular map (Merlin Dec 20): clip everything to the disc.
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, 7);
    ctx.clip();
    ctx.fillStyle = 'rgba(10,14,20,0.85)';
    ctx.fillRect(0, 0, size, size);

    const toMap = (x, z) => ({
      x: size / 2 + (x - player.x) * scale,
      y: size / 2 + (z - player.z) * scale,
    });

    // Labelled points of interest — dots alone meant nothing.
    ctx.font = '700 8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const poi of pois || []) {
      const p = toMap(poi.x, poi.z);
      const cx = Math.max(14, Math.min(size - 14, p.x));
      const cy = Math.max(12, Math.min(size - 8, p.y));
      ctx.fillStyle = '#ffd700';
      ctx.beginPath(); ctx.arc(cx, cy - 4, 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(String(poi.name || '').split(' ')[0], cx, cy + 6);
    }
    // Mission marker
    if (missionMarker) {
      const m = toMap(missionMarker.x, missionMarker.z);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(Math.max(6, Math.min(size - 6, m.x)), Math.max(6, Math.min(size - 6, m.y)), 5, 0, 7);
      ctx.fill();
    }

    // Vehicles (skip the one player is in)
    ctx.fillStyle = '#60a5fa';
    for (const v of vehicles || []) {
      if (v.driver) continue;
      const p = toMap(v.x, v.z);
      if (p.x < 0 || p.x > size || p.y < 0 || p.y > size) continue;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }

    // Cops
    ctx.fillStyle = '#3b82f6';
    for (const c of cops || []) {
      const p = toMap(c.x, c.z);
      if (p.x < 0 || p.x > size || p.y < 0 || p.y > size) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, 7);
      ctx.fill();
    }

    // Player (center, rotated triangle)
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(Math.atan2(player.vx || 0, player.vz || 1));
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(4, 4); ctx.lineTo(-4, 4);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.restore();
    // Border ring + YOU label
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 1, 0, 7); ctx.stroke();
    ctx.font = '800 8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('YOU', size / 2, size / 2 + 16);
  });

  return (
    <canvas
      ref={canvasRef}
      width={size} height={size}
      style={{ borderRadius: '50%', display: 'block' }}
      aria-label="Minimap"
    />
  );
}

// ---------------------------------------------------------------------------
// Speedometer: clamped + smoothed (2026-11-16 — sweep item 9).
// ROOT CAUSE (verified in code, not assumed): all three GTA pages fed raw
// |hud.vehicle.speed| × 3.6 straight into the readout every animation
// frame (Mega City page.jsx:175, Truman page.jsx:113, Babel
// page-gta.jsx:138), and the old Speedometer rendered Math.round of
// whatever it was handed — no clamp, no smoothing. Same wild-needle
// problem Earth 1 had (lib/earth/kart.js): the number jumped with every
// physics tick — hard-crash speed scrubs (vehicle.js: v.speed *= 0.4),
// coast drag, and the commanded-vs-actual gap — and could read past
// any vehicle's top on a post-collision recompute.
// The fix lives here, in the one shared component, so all three pages
// get it with no call-site change. Numbers mirror Earth 1's needle
// (SPEEDO_SMOOTH_TAU_MS / SPEEDO_MAX_SLEW_KMH_PER_S / SPEEDO_SNAP_KMH).
// NOTE: hud.vehicle carries only { speed } — the scenes emit no type
// (gta-scene.js: `vehicle: player.inVehicle ? { speed } : null`), so a
// per-vehicle top is not available at the call sites without touching
// the scene files. The clamp therefore uses the fleet top — sports,
// 48 m/s = 172.8 km/h, the fastest of the four GTA types (sedan 115.2,
// taxi 122.4, truck 86.4). A caller that knows the vehicle type may
// pass its own topKmh.
// ---------------------------------------------------------------------------

/** Fleet top speed, km/h — sports maxSpeed 48 m/s × 3.6. */
export const GTA_SPEEDO_TOP_KMH = 48 * 3.6; // 172.8
/** Needle smoothing time constant, milliseconds. */
export const GTA_SPEEDO_SMOOTH_TAU_MS = 400;
/** Fastest the needle may travel, km/h per second — a full brake from
 *  the fleet top sweeps down in well under a second, never in one frame. */
export const GTA_SPEEDO_MAX_SLEW_KMH_PER_S = 500;
/** Within this of the target the needle snaps to it, km/h. */
export const GTA_SPEEDO_SNAP_KMH = 1;

/** One smoothing step toward a clamped target: exponential approach
 *  (tau GTA_SPEEDO_SMOOTH_TAU_MS) plus a slew cap
 *  (GTA_SPEEDO_MAX_SLEW_KMH_PER_S), so the needle sweeps instead of
 *  jumping. rawKmh is clamped to [0, topKmh] first — the needle never
 *  exceeds the top speed; a non-positive or non-finite topKmh falls
 *  back to the fleet top. A non-positive dtMs holds the previous
 *  reading; within GTA_SPEEDO_SNAP_KMH it snaps. Pure — pinned in
 *  tests/gta-speedometer.test.mjs. */
export function smoothSpeedoKmh(prevKmh, rawKmh, dtMs, topKmh = GTA_SPEEDO_TOP_KMH) {
  const top = Number.isFinite(topKmh) && topKmh > 0 ? topKmh : GTA_SPEEDO_TOP_KMH;
  const prev = Math.max(0, Math.min(top, Number.isFinite(prevKmh) ? prevKmh : 0));
  const raw = Math.max(0, Math.min(top, Number.isFinite(rawKmh) ? rawKmh : 0));
  if (!(dtMs > 0)) return prev;
  if (Math.abs(raw - prev) < GTA_SPEEDO_SNAP_KMH) return raw;
  const alpha = 1 - Math.exp(-dtMs / GTA_SPEEDO_SMOOTH_TAU_MS);
  let next = prev + (raw - prev) * alpha;
  const maxStep = GTA_SPEEDO_MAX_SLEW_KMH_PER_S * (dtMs / 1000);
  next = prev + Math.max(-maxStep, Math.min(maxStep, next - prev));
  return next;
}

export function Speedometer({ speedKmh, topKmh = GTA_SPEEDO_TOP_KMH }) {
  // Needle state: the displayed value sweeps toward the clamped target
  // on a requestAnimationFrame loop, so it moves smoothly even though
  // the parent re-renders (and re-feeds the raw speed) every frame.
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);
  const targetRef = useRef(0);
  const lastTsRef = useRef(null);
  const top = Number.isFinite(topKmh) && topKmh > 0 ? topKmh : GTA_SPEEDO_TOP_KMH;
  targetRef.current = Number.isFinite(speedKmh)
    ? Math.max(0, Math.min(top, speedKmh))
    : 0;

  useEffect(() => {
    let raf = 0;
    const tick = (ts) => {
      const last = lastTsRef.current;
      lastTsRef.current = ts;
      if (last != null) {
        // Cap dt so a tab switch / long pause never lets the needle
        // jump the whole dial in one step.
        const dtMs = Math.min(250, Math.max(0, ts - last));
        const next = smoothSpeedoKmh(displayRef.current, targetRef.current, dtMs, top);
        if (next !== displayRef.current) {
          displayRef.current = next;
          setDisplay(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [top]);

  return (
    <div style={{
      fontSize: 28, fontWeight: 800, color: '#fff',
      fontVariantNumeric: 'tabular-nums',
      textShadow: '0 2px 8px rgba(0,0,0,0.8)',
    }}>
      {Math.round(display)}
      <span style={{ fontSize: 13, fontWeight: 400, color: 'rgba(255,255,255,0.6)', marginLeft: 4 }}>km/h</span>
    </div>
  );
}

export function MissionTracker({ mission }) {
  if (!mission || mission.state !== 'active') return null;
  const obj = mission.objectives[mission.currentObjective];
  return (
    <div style={{
      background: 'rgba(0,0,0,0.72)', border: '1px solid rgba(250,204,21,0.65)',
      padding: '7px 14px', borderRadius: 999,
      maxWidth: 'min(260px, calc(100vw - 196px))',
    }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#facc15', letterSpacing: 1 }}>{mission.title}</div>
      {obj && <div style={{ fontSize: 13, color: '#fff', marginTop: 4 }}>{obj.label}</div>}
      {mission.timer > 0 && (
        <div style={{ fontSize: 12, color: '#fca5a5', marginTop: 4 }}>
          {Math.max(0, Math.ceil(mission.timer - mission.elapsed))}s left
        </div>
      )}
    </div>
  );
}

// Touch controls: left joystick + right buttons.
// bottomLift (px, default 20 = the original placement) raises both the
// joystick and the buttons above the launcher's bottom chrome — Mega
// City passes a radio-aware lift so the action button can never collide
// with the Nexus Radio dock chip / collapsed bar (demo fix, 2026-10-15).
// The safe-area inset is always added on top of the lift.
export function TouchControls({ input, onAction, onCamDrag, visible, bottomLift = 20 }) {
  // The stick binds ITSELF once rendered (Dec 20 phone verdict: the
  // pages looked the element up in their mount effect, before
  // isTouch flipped true and the stick existed — bindTouch never
  // ran, dead stick in Truman / Mega City / Babel district).
  const joyRef = useRef(null);
  const camDragRef = useRef(onCamDrag);
  camDragRef.current = onCamDrag;
  useEffect(() => {
    if (!visible || !input || !input.bindTouch || !joyRef.current) return undefined;
    const bound = input.bindTouch(joyRef.current, (dx, dy) => {
      if (camDragRef.current) camDragRef.current(dx, dy);
    });
    return () => bound.cleanup();
  }, [visible, input]);
  // Yield rule (house pattern): announce the bottom-right buttons so
  // the Concourse master orb lifts clear while they are up.
  useEffect(() => {
    const announce = (v) => {
      try { window.dispatchEvent(new CustomEvent('olympus:game-orbs', { detail: { visible: v, lift: 124 } })); } catch { /* bus is a courtesy */ }
    };
    announce(!!visible);
    const t1 = setTimeout(() => announce(!!visible), 600);
    const t2 = setTimeout(() => announce(!!visible), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); announce(false); };
  }, [visible]);
  if (!visible) return null;
  const lift = Number.isFinite(bottomLift) && bottomLift >= 0 ? bottomLift : 20;
  const btn = {
    width: 64, height: 64, borderRadius: '50%',
    background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.3)',
    color: '#fff', fontSize: 13, fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    touchAction: 'none', userSelect: 'none',
  };
  return (
    <>
      {/* Joystick */}
      <div
        id="gta-joystick"
        ref={joyRef}
        role="application"
        aria-label="Move stick"
        style={{
          position: 'absolute', left: 20,
          bottom: `calc(${lift}px + env(safe-area-inset-bottom))`,
          width: 120, height: 120, borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)',
          touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none',
        }}
      >
        <div
          data-gta-joy-knob="1"
          style={{
            position: 'absolute', left: '50%', top: '50%',
            width: 52, height: 52, marginLeft: -26, marginTop: -26,
            borderRadius: '50%', pointerEvents: 'none',
            background: 'rgba(255,255,255,0.18)',
            border: '1px solid rgba(255,255,255,0.45)',
          }}
        />
      </div>
      {/* Buttons */}
      <div style={{
        position: 'absolute', right: 20,
        bottom: `calc(${lift}px + env(safe-area-inset-bottom))`,
        display: 'flex', gap: 12,
      }}>
        <button
          style={btn}
          onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); if (input) { input.touch.jump = true; input.touch.handbrake = true; } }}
          aria-label="Jump / handbrake"
        ><span style={{ fontSize: 10, letterSpacing: 0.5 }}>JUMP</span></button>
        <button
          style={btn}
          onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); if (input) input.touch.action = true; if (onAction) onAction(); }}
          aria-label="Interact — enter / exit vehicle"
        ><span style={{ fontSize: 9, letterSpacing: 0.3 }}>INTERACT</span></button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// GTA treatment shell pieces (Merlin, Dec 12, 2026): plain circle orbs
// only under the game screen (fullscreen top-right, no glowing orb
// visuals), and the 7-second world info block — fades 7 s after load,
// tap the INFO orb to bring it back, tap the block to fade it again.
// Shared by Mega City / Truman / Babel district so the law cannot
// drift per page.
// ---------------------------------------------------------------------------

/** World info block lifetime before it fades, ms (the 7-second rule). */
export const GTA_INFO_FADE_MS = 7000;

export function useGtaInfoFade() {
  const [infoHidden, setInfoHidden] = useState(false);
  const timerRef = useRef(null);
  const arm = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setInfoHidden(true), GTA_INFO_FADE_MS);
  }, []);
  useEffect(() => {
    arm();
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [arm]);
  const restoreInfo = useCallback(() => { setInfoHidden(false); arm(); }, [arm]);
  const hideInfo = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setInfoHidden(true);
  }, []);
  return { infoHidden, restoreInfo, hideInfo };
}

/** One plain circle orb control. Label inside, full name in aria. */
export function GtaOrb({ label, sub, ariaLabel, onClick, disabled, accent = '#ffffff', style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel || label}
      title={ariaLabel || label}
      style={{
        width: 56, height: 56, minWidth: 56, minHeight: 56,
        borderRadius: '50%',
        background: 'rgba(0,0,0,0.62)',
        border: `1px solid ${accent}`,
        color: accent, cursor: disabled ? 'default' : 'pointer',
        display: 'inline-flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 0,
        fontSize: 11, fontWeight: 800, letterSpacing: 0.5,
        lineHeight: 1.15, padding: 4, textAlign: 'center',
        opacity: disabled ? 0.45 : 1, touchAction: 'none',
        ...style,
      }}
    >
      <span>{label}</span>
      {sub ? <span style={{ fontSize: 9, fontWeight: 600, opacity: 0.75 }}>{sub}</span> : null}
    </button>
  );
}

/** The 7-second world info block: title + how to play. Sits in the
 *  free band between the left HUD column and the right orb column,
 *  so it never overlaps another element. Tap it to fade it early. */
export function GtaInfoBlock({ title, hint, hidden, onTap, accent = '#ffd700' }) {
  return (
    <button
      type="button"
      data-gta-info="1"
      onClick={onTap}
      aria-label={`${title} info — tap to hide`}
      style={{
        position: 'absolute', top: 16, left: 'calc(50% + 16px)',
        transform: 'translateX(-50%)', zIndex: 15,
        width: 'min(420px, calc(100vw - 240px))',
        background: 'rgba(0,0,0,0.66)',
        border: '1px solid rgba(255,255,255,0.18)',
        borderRadius: 12, padding: '10px 14px', textAlign: 'center',
        color: '#fff', cursor: 'pointer',
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
        transition: 'opacity 600ms ease-out',
      }}
    >
      <span style={{ display: 'block', color: accent, fontWeight: 900, fontSize: 15, letterSpacing: 2 }}>
        {title}
      </span>
      <span style={{ display: 'block', fontSize: 12.5, marginTop: 4, lineHeight: 1.45 }}>
        {hint}
      </span>
    </button>
  );
}

/** Mission select as a row of plain circle orbs (full mission name
 *  and reward stay in the aria label + title). */
export function GtaMissionOrbs({ missions, onStart, bottom, left = 16, accent = '#ffffff' }) {
  const list = (missions || []).filter(m => m.state !== 'active');
  if (!list.length) return null;
  return (
    <div style={{
      position: 'absolute', left, zIndex: 10,
      bottom: `calc(${bottom}px + env(safe-area-inset-bottom))`,
      display: 'flex', gap: 10,
    }}>
      {list.map((m, i) => (
        <GtaOrb
          key={m.id}
          label={m.state === 'complete' ? '✓' : `M${i + 1}`}
          sub={`$${m.reward}`}
          ariaLabel={`${m.state === 'complete' ? 'Complete: ' : 'Start mission: '}${m.title} — $${m.reward}`}
          disabled={m.state === 'complete'}
          accent={m.state === 'complete' ? '#4ade80' : accent}
          onClick={() => onStart(m.id)}
          style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }}
        />
      ))}
    </div>
  );
}
