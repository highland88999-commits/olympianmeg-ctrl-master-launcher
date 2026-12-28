// Ice Monster — OPEN-WORLD HUNTING (Merlin, Dec 26 2026).
// An endless snowy world to hunt in with the home (Skyscraper)
// controls: waves of mini ice monsters (Duat-style battle pacing)
// plus the big Frost Behemoth roaming the glacier — slam,
// frost breath, enrage. The old trust game is honoured in the
// kill: beaten, the Behemoth kneels before it shatters.
// Placement: Hestia (synced in the placements batch).
"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { BackButton } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { grantAchievement } from '@/lib/achievements/award';
import AchievementBanner from '@/components/achievements/AchievementBanner';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm';
import IceHuntWorld from '@/components/ice-hunt/IceHuntWorld';
import MedusaStatues from '@/components/combat/MedusaStatues';
import { toggleViewMode } from '@/lib/world/camera-law';
import { BACK_MODE_STORAGE_KEY, normalizeBackMode } from '@/lib/skyscraper/movement';

const ACCENT = '#7fe3ff';
const PANEL = '/textures/worlds-creatures-dark/ice-monster-panel.jpg';
const LETTER = '/textures/worlds-creatures-dark/ice-monster-letter.jpg';
const ORBS = '/textures/worlds-creatures-dark/ice-monster-orbs.jpg';
const SPAWN = { x: 0, z: 0, yaw: 0 };

export default function IceMonsterPage() {
  const sceneGuard = useSceneContextGuard({ label: 'ICE MONSTER' });
  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z, y: 0, yaw: SPAWN.yaw, heading: SPAWN.yaw });
  const inputRef = useRef({ x: 0, y: 0, run: false, jumpQueued: false, lookDx: 0, lookDy: 0, backMode: 'turn-run' });
  const keysRef = useRef(new Set());
  const lookRef = useRef({ id: null, x: 0, y: 0 });
  const fireRef = useRef(null);
  const lockFrameRef = useRef(null);
  const restartRef = useRef(null);
  const [viewMode, setViewMode] = useState('third');
  const [backMode, setBackMode] = useState('turn-run');
  const [pickedId, setPickedId] = useState(null);
  const [reduced, setReduced] = useState(false);
  const [hud, setHud] = useState({ wave: 1, aliveMinis: 0, kills: 0, bossHp: 0, bossMax: 0, bossDist: null, message: '', carrier: false });
  const [deathNote, setDeathNote] = useState('');
  const [celebrateKey, setCelebrateKey] = useState(null);
  const firstBloodRef = useRef(false);

  const getToken = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      return data?.session?.access_token || null;
    } catch { return null; }
  };
  const award = useCallback((key) => {
    grantAchievement(key, getToken).then((r) => {
      if (r && r.awarded) setCelebrateKey((cur) => cur ?? key);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    try {
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      setBackMode(normalizeBackMode(window.localStorage.getItem(BACK_MODE_STORAGE_KEY)));
    } catch { /* defaults stand */ }
  }, []);
  useEffect(() => { inputRef.current.backMode = backMode; }, [backMode]);
  const chooseBackMode = useCallback((mode) => {
    const next = normalizeBackMode(mode);
    setBackMode(next);
    try { window.localStorage.setItem(BACK_MODE_STORAGE_KEY, next); } catch { /* optional */ }
  }, []);

  const registerFire = useCallback((fn) => { fireRef.current = fn; }, []);
  const registerLockFrame = useCallback((fn) => { lockFrameRef.current = fn; }, []);
  const combat = useCombatMode({
    realm: 'ice-monster',
    targetElement: 'ice',
    getLockFrame: () => (lockFrameRef.current ? lockFrameRef.current() : null),
    onFire: (profile) => {
      const result = fireRef.current ? fireRef.current(profile) : { hit: false };
      if (result && result.hit && !firstBloodRef.current) {
        firstBloodRef.current = true;
        award('ice-monster-first-blood');
      }
      return result;
    },
    onJump: () => { inputRef.current.jumpQueued = true; },
  });

  const onKill = useCallback(({ boss, bossKills }) => {
    if (boss) {
      award('ice-monster-monster-slayer');
      if (bossKills >= 1) award('ice-monster-flawless-hunt');
    }
  }, [award]);
  const onPlayerDeath = useCallback(() => {
    playerRef.current.x = SPAWN.x;
    playerRef.current.z = SPAWN.z;
    setDeathNote('The glacier took you. You wake at the hunting camp — the wave hunts on.');
    setTimeout(() => setDeathNote(''), 6000);
  }, []);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    inputRef.current.y = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    inputRef.current.x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.run = k.has('shift');
  }, []);
  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (key === ' ' || key === 'spacebar') {
        e.preventDefault();
        if (!e.repeat) inputRef.current.jumpQueued = true;
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        applyKeys();
      }
    };
    const up = (e) => {
      keysRef.current.delete(String(e.key || '').toLowerCase());
      applyKeys();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [applyKeys]);

  const onPointerDown = (e) => {
    if (lookRef.current.id !== null) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea')) return;
    lookRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    const look = lookRef.current;
    if (look.id === null || e.pointerId !== look.id) return;
    inputRef.current.lookDx += e.clientX - look.x;
    inputRef.current.lookDy += e.clientY - look.y;
    lookRef.current = { id: look.id, x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (lookRef.current.id === e.pointerId) lookRef.current = { id: null, x: 0, y: 0 };
  };

  const info = (
    <div style={{
      borderRadius: 16, border: `1px solid ${ACCENT}`, padding: '14px 16px',
      fontSize: 13.5, lineHeight: 1.55,
      backgroundImage: `linear-gradient(rgba(2,14,24,0.88), rgba(2,14,24,0.92)), url(${PANEL})`,
      backgroundSize: 'cover', backgroundPosition: 'center',
    }}>
      <div style={{
        fontSize: 20, fontWeight: 900, letterSpacing: 3,
        backgroundImage: `url(${LETTER})`, backgroundSize: 'cover',
        WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
      }}>
        ICE MONSTER — THE HUNT
      </div>
      <p style={{ margin: '8px 0' }}>
        An open snowy world with no walls. Waves of mini ice monsters
        hunt you; the Frost Behemoth roams beyond them — it slams,
        breathes frost, and enrages when wounded. Clear the wave and
        the boss for the next, bigger wave. Beaten, the Behemoth
        kneels before it shatters.
      </p>
      <p style={{ margin: '8px 0' }}>
        Home controls: joystick walks true to your view, swipe to look
        (the camera stays where you put it), ATTACK opens your weapon,
        LOCK targets a creature — locked melee lands full, locked
        shots land half. JUMP bottom-right, 1ST/3RD swaps view,
        CHARACTER picks who you hunt as. If Anti-Life decay is on you,
        everything within 35 m drains — prey included.
      </p>
      <p style={{ margin: '8px 0' }}>Stick down:</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <OrbButton accent={ACCENT} art={ORBS} size={64} active={backMode === 'turn-run'}
          ariaLabel="Walking backwards: turn and run" onClick={() => chooseBackMode('turn-run')}>
          <OrbLabel>TURN &amp; RUN</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} art={ORBS} size={64} active={backMode === 'backpedal'}
          ariaLabel="Walking backwards: backpedal facing forward" onClick={() => chooseBackMode('backpedal')}>
          <OrbLabel>BACKPEDAL</OrbLabel>
        </OrbButton>
      </div>
    </div>
  );

  const bossFrac = hud.bossMax > 0 ? Math.max(0, Math.min(1, hud.bossHp / hud.bossMax)) : 0;
  return (
    <main
      className="fixed inset-0 overflow-hidden bg-[#06121e] text-white select-none"
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="absolute inset-0">
        <Canvas
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 62, near: 0.1, far: 1400, position: [0, 2.65, 4.2] }}
          onCreated={sceneGuard.onCreated}
          style={{ width: '100%', height: '100%' }}
        >
          <IceHuntWorld
            kind="monster"
            playerRef={playerRef}
            inputRef={inputRef}
            viewMode={viewMode}
            registerFire={registerFire}
            registerLockFrame={registerLockFrame}
            onHud={setHud}
            onKill={onKill}
            onPlayerDeath={onPlayerDeath}
            reduced={reduced}
            restartRef={restartRef}
          />
          {/* Persistent statues (Merlin, Dec 28): shared realm layer */}
          <MedusaStatues statues={combat.statues.list} />
          <CharacterDroneSwarm anchorRef={playerRef} />
        </Canvas>
      </div>

      <BackButton label="Worlds" />

      {/* Hunt HUD: wave, pack, boss — bottom centre, clear of the
          joystick (bottom-left) and ATTACK column (bottom-right). */}
      <div
        className="pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 rounded-2xl border px-4 py-2 text-center"
        style={{
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
          width: 'min(430px, 54vw)',
          borderColor: 'rgba(127,227,255,0.45)',
          backgroundImage: `linear-gradient(rgba(2,14,24,0.82), rgba(2,14,24,0.82)), url(${PANEL})`,
          backgroundSize: 'cover',
        }}
        aria-live="polite"
      >
        <div className="text-[11px] font-black tracking-[0.22em] text-cyan-100">
          WAVE {hud.wave} · MINIS {hud.aliveMinis} · FELLED {hud.kills}
          {hud.bossDist != null ? ` · BEHEMOTH ${hud.bossDist} m` : ''}
        </div>
        {hud.bossMax > 0 && (
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-orange-400" style={{ width: `${bossFrac * 100}%` }} />
          </div>
        )}
        {(deathNote || hud.message) && (
          <div className="mt-1 text-[11px] font-semibold text-cyan-50/95">
            {deathNote || hud.message}
          </div>
        )}
        {hud.carrier && (
          <div className="mt-1 text-[10px] font-bold tracking-wider text-red-300">
            ANTI-LIFE: everything within 35 m is draining
          </div>
        )}
      </div>

      <ControlsCore
        world="ice-monster"
        accent={ACCENT}
        onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }}
        onJump={() => { inputRef.current.jumpQueued = true; }}
        viewMode={viewMode}
        onToggleView={() => setViewMode((v) => toggleViewMode(v))}
        onCharacterPick={setPickedId}
        infoTitle="ICE MONSTER"
        info={info}
        columnBottom={24}
      >
        <OrbButton accent={ACCENT} art={ORBS} size={72} ariaLabel="Restart the hunt at wave 1"
          onClick={() => { if (restartRef.current) restartRef.current(); }}>
          <OrbLabel>REHUNT</OrbLabel>
        </OrbButton>
      </ControlsCore>
      <span hidden data-picked-character={pickedId || ''} />
      <AttackOrbCombat {...combatHudProps(combat, { bottom: 162, right: 16 })} />
      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </main>
  );
}
