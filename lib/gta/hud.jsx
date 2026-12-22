// lib/gta/hud.jsx — HUD overlay: minimap, health, wanted stars, speedometer, missions.
// Plain English, cleanest UI, Safari bottom clearance.

'use client';

import { useRef, useEffect, useState } from 'react';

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

// ---------------------------------------------------------------------------
// GTA treatment shell piece (Merlin, Dec 12, 2026): plain circle orbs
// only under the game screen, no glowing orb visuals. The old
// TouchControls stick/buttons, 7-second info block/fade hook and
// mission-orb row are deleted (Dec 21 2026 universal template):
// ControlsCore owns joystick/JUMP/INFO/CHARACTER in Mega City,
// Truman and Babel district, and mission orbs are GtaOrb children
// inside its REALM panel.
// ---------------------------------------------------------------------------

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
