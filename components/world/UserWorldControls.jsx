'use client';
// components/world/UserWorldControls.jsx — user-built worlds run
// the UNIVERSAL CONTROLS CORE (Merlin, Dec 21 2026): this is now
// a thin adapter, not a second control layer. The old FULL orb,
// bespoke INFO plate and loose joystick are deleted; ControlsCore
// owns joystick / INFO orb + scrollable overlay (7 s fade,
// close/back orb) / REALM orb (mute + realm children inside it).
// Fullscreen is the default state — no button, no minimize.
import { useEffect, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import ControlsCore from '@/components/world/ControlsCore';

export default function UserWorldControls({
  accent = '#00ffcc',
  info = null,
  showJoystick = true,
  onJoystick = null,
  showMute = true,
  children = null,
}) {
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    try { setMuted(window.localStorage.getItem('nexus_fx_enabled') === '0'); } catch {}
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try { window.localStorage.setItem('nexus_fx_enabled', next ? '0' : '1'); } catch {}
    window.dispatchEvent(new CustomEvent('nexus:fx-enabled', { detail: { enabled: !next } }));
  };

  return (
    <ControlsCore
      world="user-world"
      accent={accent}
      onMove={showJoystick && onJoystick ? onJoystick : undefined}
      info={info || undefined}
      infoTitle="THIS WORLD"
    >
      {showMute && (
        <OrbButton accent={accent} active={muted} ariaLabel={muted ? 'Unmute sound' : 'Mute sound'} onClick={toggleMute}>
          <OrbLabel>{muted ? 'MUTED' : 'SOUND'}</OrbLabel>
        </OrbButton>
      )}
      {children}
    </ControlsCore>
  );
}
