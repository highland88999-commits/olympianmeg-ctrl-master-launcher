'use client';
// components/world/UserWorldControls.jsx — the universal control
// layer for worlds USERS build (Merlin, Dec 19 2026). One shared
// HUD so user-built worlds walk like every Olympus realm: plain
// circle orbs with labels beneath, FULL top-right, INFO plate that
// fades after 7 s (tap INFO restores), mute orb on the shared
// nexus_fx_enabled switch, shared WalkJoystick bottom-left clear
// of the master portal. Scenes keep their own content; controls
// come from here + lib/world/user-world-controls.js.
import { useCallback, useEffect, useRef, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import WalkJoystick from '@/components/world/WalkJoystick';
import { USER_WORLD_INFO_FADE_MS } from '@/lib/world/user-world-controls';

export default function UserWorldControls({
  accent = '#00ffcc',
  info = null,
  showJoystick = true,
  onJoystick = null,
  showMute = true,
  children = null,
}) {
  const [infoOpen, setInfoOpen] = useState(Boolean(info));
  const [muted, setMuted] = useState(false);
  const fadeRef = useRef(null);
  const armFade = useCallback(() => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), USER_WORLD_INFO_FADE_MS);
  }, []);
  useEffect(() => {
    if (info) armFade();
    try { setMuted(window.localStorage.getItem('nexus_fx_enabled') === '0'); } catch {}
    return () => { if (fadeRef.current) clearTimeout(fadeRef.current); };
  }, [info, armFade]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try { window.localStorage.setItem('nexus_fx_enabled', next ? '0' : '1'); } catch {}
    window.dispatchEvent(new CustomEvent('nexus:fx-enabled', { detail: { enabled: !next } }));
  };
  const toggleFullscreen = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  return (
    <>
      <OrbButton fn="fullscreen" accent={accent} ariaLabel="Fullscreen" onClick={toggleFullscreen}
        style={{ position: 'absolute', right: 10, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 30 }}>
        <OrbLabel>FULL</OrbLabel>
      </OrbButton>
      {info && (
        <OrbButton fn="info" accent={accent} active={infoOpen} ariaLabel="Toggle info"
          onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
          style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 30 }}>
          <OrbLabel>INFO</OrbLabel>
        </OrbButton>
      )}
      {showMute && (
        <OrbButton accent={accent} active={muted} ariaLabel={muted ? 'Unmute sound' : 'Mute sound'} onClick={toggleMute}
          style={{ position: 'absolute', right: info ? 142 : 76, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 30 }}>
          <OrbLabel>{muted ? 'MUTED' : 'SOUND'}</OrbLabel>
        </OrbButton>
      )}
      {info && infoOpen && (
        <section style={{ position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top,0px) + 84px)',
          width: 'min(320px, calc(100vw - 24px))', zIndex: 29, borderRadius: 16,
          border: `1px solid ${accent}`, padding: '14px 16px', background: 'rgba(6,10,14,0.94)',
          color: '#eef2f6', fontSize: 13.5, lineHeight: 1.55, pointerEvents: 'none' }}>
          {info}
        </section>
      )}
      {showJoystick && onJoystick && (
        <div style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 30 }}>
          <WalkJoystick size={118} onMove={onJoystick} />
        </div>
      )}
      {children}
    </>
  );
}
