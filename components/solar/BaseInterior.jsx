'use client';
// components/solar/BaseInterior.jsx
// INSIDE A STAR BASE (Solar Suite Round 4; plan §11, §13).
// Entered through the base's neon walk-in portal (the Enter
// base orb in the system view is the same step for thumbs).
// The room wears the mapped real interior's own surfaces
// (lib/solar/bases.js BASE_INTERIOR_MAP — call 14 PROPOSED
// mapping, flagged in the header line). The helium collector
// console stands against the north wall; the owner banks its
// helium from here or from the system view. Visitors may look
// around — collecting and port parking stay the owner's
// (derived, flagged in lib/solar/bases.js). Plain circle orbs
// only; fullscreen top-right; 7-second info pill.

import { useEffect, useRef, useState } from 'react';
import { baseInteriorFor } from '@/lib/solar/bases';
import { starById } from '@/lib/solar/stars';

const orbButtonStyle = (size = 56) => ({
  width: size, height: size, borderRadius: '50%', overflow: 'hidden',
  position: 'relative', flex: '0 0 auto', cursor: 'pointer',
  border: '2px solid rgba(103,232,249,0.55)', background: '#0a1224',
  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: 0,
});

export default function BaseInterior({
  system, starIndex, owner, waiting, onCollect, onClose, onSwitchBase,
}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [infoHidden, setInfoHidden] = useState(false);
  const star = system.stars[starIndex] || system.stars[0];
  const interiorId = (star && star.base && star.base.interiorId)
    || (star && star.baseInterior) || 'mars-outpost';
  const interior = baseInteriorFor(interiorId);
  const starDef = starById(star && star.type);

  useEffect(() => {
    const t = setTimeout(() => setInfoHidden(true), 7000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    let scene = null;
    let cancelled = false;
    import('@/lib/solar/render').then(({ createBaseInteriorScene }) => {
      if (cancelled || !canvasRef.current) return;
      scene = createBaseInteriorScene(canvasRef.current, interiorId, {
        surfaceWraps: (star && star.base && star.base.surfaceWraps) || null,
      });
    }).catch(() => {});
    return () => { cancelled = true; if (scene) scene.dispose(); };
  }, [interiorId, star]);

  return (
    <div ref={wrapRef} role="dialog" aria-label={`${interior.label} base interior`}
      style={{ position: 'absolute', inset: 0, zIndex: 5, background: '#04060e' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />
      <button type="button" aria-label="Leave the base through the portal" title="Leave base"
        onClick={onClose}
        style={{ ...orbButtonStyle(52), position: 'absolute', left: 16, top: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <span aria-hidden="true" style={{ fontSize: 22 }}>✕</span>
      </button>
      <button type="button" aria-label="Fullscreen" title="Fullscreen"
        onClick={() => { try { wrapRef.current.requestFullscreen(); } catch {} }}
        style={{ ...orbButtonStyle(52), position: 'absolute', right: 16, top: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <span aria-hidden="true" style={{ fontSize: 20 }}>⛶</span>
      </button>
      {system.stars.length > 1 && (
        <div style={{
          position: 'absolute', right: 16,
          top: 'calc(env(safe-area-inset-top, 0px) + 84px)',
          display: 'flex', flexDirection: 'column', gap: 12,
        }}>
          {system.stars.map((s, i) => (
            <button key={i} type="button"
              aria-label={`Go to base ${i + 1}`}
              aria-pressed={i === starIndex}
              title={`Base ${i + 1}`}
              onClick={() => onSwitchBase(i)}
              style={{
                ...orbButtonStyle(52),
                borderColor: i === starIndex ? '#67e8f9' : 'rgba(103,232,249,0.3)',
              }}>
              <span aria-hidden="true" style={{ fontSize: 16, fontWeight: 800 }}>{i + 1}</span>
            </button>
          ))}
        </div>
      )}
      {owner && (
        <button type="button" aria-label={`Collect ${waiting} helium from the collector`}
          title="Collect helium" onClick={onCollect}
          style={{
            ...orbButtonStyle(64), position: 'absolute', right: 16,
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)',
            flexDirection: 'column', gap: 0,
          }}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎈</span>
          <span aria-hidden="true" style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2 }}>{waiting}</span>
        </button>
      )}
      <button type="button" onClick={() => setInfoHidden((h) => !h)}
        aria-label="Base information"
        style={{
          position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)',
          maxWidth: '92vw', textAlign: 'center', cursor: 'pointer',
          background: 'rgba(6,10,24,0.88)', color: '#e8f2ff',
          border: '1px solid rgba(103,232,249,0.4)', borderRadius: 999,
          padding: '8px 16px', fontSize: 13,
          opacity: infoHidden ? 0 : 1, transition: 'opacity 600ms',
        }}>
        {interior.label} base{starDef ? ` · ${starDef.name}` : ''} · {interior.source}
        {owner ? ` · ${waiting} helium waiting` : ' · visiting — the collector is the owner’s'}
      </button>
    </div>
  );
}
