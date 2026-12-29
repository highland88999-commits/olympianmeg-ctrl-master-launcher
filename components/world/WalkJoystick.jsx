'use client';

// components/world/WalkJoystick.jsx — shared virtual joystick for walk mode.
// Pointer-events based (mouse + touch), follows the new-earth pattern.
// Props: onMove(x, y) with x (strafe) and y (fwd) each -1..1; size in px;
// backgroundImage (optional): a face for the base disc — Mars 2 wears its
// joystick graphic; worlds that pass none keep the plain disc.

import { useCallback, useEffect, useRef } from 'react';
import { createJoystickLock } from '@/lib/world/joystick-lock';

export default function WalkJoystick({ onMove, size = 120, backgroundImage }) {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const lockRef = useRef(null);
  if (!lockRef.current) lockRef.current = createJoystickLock();
  // Latest onMove, for the unmount cleanup below (the effect itself
  // runs once, so it must not close over a stale first-render prop).
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  // A lost capture must centre the knob exactly like a release:
  // without this, a capture lost mid-drag (no pointerup fires)
  // would leave the knob deflected and the last move latched.
  // Unmounting mid-drag centres it too, so a move value can never
  // outlive the stick.
  const centre = useCallback(() => {
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onMoveRef.current(0, 0);
  }, []);
  // Release must not depend on capture surviving (Dec 29 lock):
  // window-level up/cancel catch releases outside the element,
  // blur/hidden/pagehide free a stick whose finger vanished with
  // the app, unmount centres it. Any path frees exactly once.
  useEffect(() => {
    const lock = lockRef.current;
    const onWindowRelease = (e) => { if (lock.release(e.pointerId)) centre(); };
    const onForce = () => { if (lock.forceReset()) centre(); };
    const onVis = () => { if (document.visibilityState === 'hidden') onForce(); };
    window.addEventListener('pointerup', onWindowRelease, true);
    window.addEventListener('pointercancel', onWindowRelease, true);
    window.addEventListener('blur', onForce);
    window.addEventListener('pagehide', onForce);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pointerup', onWindowRelease, true);
      window.removeEventListener('pointercancel', onWindowRelease, true);
      window.removeEventListener('blur', onForce);
      window.removeEventListener('pagehide', onForce);
      document.removeEventListener('visibilitychange', onVis);
      lock.forceReset();
      centre();
    };
  }, [centre]);

  const setKnob = (dx, dy) => {
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const handle = useCallback((e) => {
    const base = baseRef.current;
    if (!base || lockRef.current.activeId() === null) return;
    const r = base.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width / 2 - 12;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    setKnob(dx, dy);
    onMove(dx / max, -dy / max);
  }, [onMove]);

  const R = size / 2;
  return (
    <div
      ref={baseRef}
      role="slider"
      aria-label="Move"
      aria-valuemin={-1}
      aria-valuemax={1}
      onPointerDown={(e) => {
        // First finger owns the stick; other fingers tap orbs /
        // swipe-look freely and never steal a LIVE owner. A stale
        // owner (lost release) is reclaimed so it can never lock.
        if (!lockRef.current.claim(e.pointerId)) return;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
        handle(e);
      }}
      onPointerMove={(e) => { if (lockRef.current.move(e.pointerId)) handle(e); }}
      onPointerUp={(e) => { if (lockRef.current.release(e.pointerId)) centre(); }}
      onPointerCancel={(e) => { if (lockRef.current.release(e.pointerId)) centre(); }}
      onLostPointerCapture={(e) => { if (lockRef.current.release(e.pointerId)) centre(); }}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        width: size, height: size, borderRadius: '50%',
        border: '1px solid rgba(255,255,255,0.25)',
        background: 'rgba(10,14,20,0.35)',
        backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined, backgroundSize: 'cover',
        position: 'relative', touchAction: 'none',
        WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none',
      }}
    >
      <div
        ref={knobRef}
        style={{
          width: size * 0.42, height: size * 0.42, borderRadius: '50%',
          background: 'rgba(255,255,255,0.35)',
          border: '1px solid rgba(255,255,255,0.5)',
          position: 'absolute', left: R - size * 0.21, top: R - size * 0.21, pointerEvents: 'none',
        }}
      />
    </div>
  );
}
