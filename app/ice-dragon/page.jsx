// Ice Dragon — OPEN-WORLD DRAGON HUNTING (Merlin, Dec 26 2026),
// with the Dec 25 PvP hunt PRESERVED beside it: pick a friend and
// set the dragon on them anywhere in Olympus (friends picker,
// hunter navigation, HunterOverlay on their screen). The open
// world adds the hunt itself: the Glacial Dragon circles, strafes
// with frost breath, swoops and lands to fight, escorted by ice
// drakes — home (Skyscraper) controls throughout.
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
import { fetchFriends } from '@/lib/friends';
import { realmLabel } from '@/lib/hunters/navigation';

const ACCENT = '#7fe3ff';
const PANEL = '/textures/worlds-creatures-dark/ice-dragon-panel.jpg';
const LETTER = '/textures/worlds-creatures-dark/ice-dragon-letter.jpg';
const ORBS = '/textures/worlds-creatures-dark/ice-dragon-orbs.jpg';
const SPAWN = { x: 0, z: 0, yaw: 0 };

export default function IceDragonPage() {
  const sceneGuard = useSceneContextGuard({ label: 'ICE DRAGON' });
  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z, y: 0, yaw: SPAWN.yaw, heading: SPAWN.yaw });
  const inputRef = useRef({ x: 0, y: 0, run: false, jumpQueued: false, lookDx: 0, lookDy: 0, backMode: 'turn-run' });
  const keysRef = useRef(new Set());
  const lookRef = useRef({ id: null, x: 0, y: 0 });
  const fireRef = useRef(null);
  const lockFrameRef = useRef(null);
  const restartRef = useRef(null);
  const altitudeRef = useRef(800);
  const [viewMode, setViewMode] = useState('third');
  const [backMode, setBackMode] = useState('turn-run');
  const [pickedId, setPickedId] = useState(null);
  const [reduced, setReduced] = useState(false);
  const [altitude, setAltitude] = useState(800);
  const [hud, setHud] = useState({ wave: 1, aliveMinis: 0, kills: 0, bossHp: 0, bossMax: 0, bossDist: null, message: '', carrier: false });
  const [deathNote, setDeathNote] = useState('');
  const [celebrateKey, setCelebrateKey] = useState(null);
  const wokeRef = useRef(false);
  // PvP hunt (Dec 25, preserved): friends picker + outgoing status.
  const [pvpOpen, setPvpOpen] = useState(false);
  const [friends, setFriends] = useState(null);
  const [pvpNote, setPvpNote] = useState('');
  const [outgoing, setOutgoing] = useState(null);
  const [sendingId, setSendingId] = useState(null);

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

  const loadPvp = async () => {
    const token = await getToken();
    if (!token) {
      setFriends([]);
      setPvpNote('Sign in first — the dragon hunts for signed-in riders, and only their friends.');
      return;
    }
    try {
      const [f, h] = await Promise.all([
        fetchFriends(token).catch(() => ({ friends: [] })),
        fetch('/api/ice-dragon/hunt', {
          cache: 'no-store', headers: { Authorization: `Bearer ${token}` },
        }).then((r) => (r.ok ? r.json() : { hunts: [] })).catch(() => ({ hunts: [] })),
      ]);
      setFriends(f.friends || []);
      setOutgoing((h.hunts || []).find((x) => x.role === 'sender' && x.active) || null);
      setPvpNote((f.friends || []).length
        ? 'Pick a friend. The dragon finds them wherever they are in Olympus and flies to them.'
        : 'No friends yet — add friends first, then set the dragon on them.');
    } catch {
      setFriends([]);
      setPvpNote('Could not load your friends. Try again in a moment.');
    }
  };

  const sendDragon = async (friend) => {
    const token = await getToken();
    if (!token) { setPvpNote('Sign in first.'); return; }
    setSendingId(friend.user_id);
    try {
      const res = await fetch('/api/ice-dragon/hunt', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ friend_id: friend.user_id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'The dragon could not take flight.');
      setOutgoing(data.hunt || null);
      setPvpNote(data.target_online
        ? `The dragon is flying to ${friend.display_name} in ${realmLabel(data.target_realm || '/')} — it will land on their screen.`
        : `${friend.display_name} is offline. The dragon waits and tracks them when they return to Olympus.`);
    } catch (e) {
      setPvpNote(e.message || 'The dragon could not take flight.');
    } finally {
      setSendingId(null);
    }
  };

  const recallDragon = async () => {
    if (!outgoing) return;
    const token = await getToken();
    if (!token) return;
    try {
      await fetch('/api/ice-dragon/hunt', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ hunt_id: outgoing.id, outcome: 'recalled', realm: '/ice-dragon' }),
      });
      setOutgoing(null);
      setPvpNote('Dragon recalled. It returns to the glacier.');
    } catch {
      setPvpNote('Recall did not land — the hunt will end on its own.');
    }
  };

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
    realm: 'ice-dragon',
    targetElement: 'ice',
    getLockFrame: () => (lockFrameRef.current ? lockFrameRef.current() : null),
    onFire: (profile) => {
      const result = fireRef.current ? fireRef.current(profile) : { hit: false };
      if (result && result.hit && !wokeRef.current) {
        wokeRef.current = true;
        award('ice-dragon-first-wake');
      }
      return result;
    },
    onJump: () => { inputRef.current.jumpQueued = true; },
  });

  const onKill = useCallback(({ boss, bossKills }) => {
    if (boss) {
      award('ice-dragon-sky-rider');
      if (bossKills >= 5) award('ice-dragon-glacier-king');
    }
  }, [award]);
  const onPlayerDeath = useCallback(() => {
    playerRef.current.x = SPAWN.x;
    playerRef.current.z = SPAWN.z;
    setDeathNote('Frost took you. You wake at the hunting camp — the dragon still circles.');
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

  const handleAltitude = (e) => {
    const v = parseInt(e.target.value, 10);
    setAltitude(v);
    altitudeRef.current = v;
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
        ICE DRAGON — THE HUNT
      </div>
      <p style={{ margin: '8px 0' }}>
        An open snowy world with no walls. The Glacial Dragon circles
        high, strafes you with frost breath, swoops low and lands to
        fight — that is when melee can reach it. Ice drakes escort
        it in waves. Bring it down and a stronger one takes the sky.
        The flight-height slider (REALM orb) sets how high it cruises.
      </p>
      <p style={{ margin: '8px 0' }}>
        PvP still lives here: the PvP orb (REALM panel) sets the
        dragon on a friend anywhere in Olympus. Home controls:
        joystick walks true to your view, swipe to look, ATTACK opens
        your weapon, LOCK targets — locked melee full, locked shots
        half. If Anti-Life decay is on you, everything within 35 m
        drains — prey included.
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
            kind="dragon"
            playerRef={playerRef}
            inputRef={inputRef}
            viewMode={viewMode}
            registerFire={registerFire}
            registerLockFrame={registerLockFrame}
            onHud={setHud}
            onKill={onKill}
            onPlayerDeath={onPlayerDeath}
            reduced={reduced}
            altitudeRef={altitudeRef}
            restartRef={restartRef}
          />
          {/* Persistent statues (Merlin, Dec 28): shared realm layer */}
          <MedusaStatues statues={combat.statues.list} />
          <CharacterDroneSwarm anchorRef={playerRef} />
        </Canvas>
      </div>

      {/* Back to the Fortress — the dragon was reached through a
          Fortress mountain-face portal (Merlin, Dec 2). */}
      <div className="fixed left-3.5 top-[76px] z-30">
        <BackButton label="BACK TO THE FORTRESS" href="/fortress-of-solitude" />
      </div>

      {/* Hunt HUD bottom centre, clear of joystick + ATTACK. */}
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
          WAVE {hud.wave} · DRAKES {hud.aliveMinis} · FELLED {hud.kills}
          {hud.bossDist != null ? ` · DRAGON ${hud.bossDist} m` : ''}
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

      {/* PvP panel (Dec 25 system, preserved) — opens above the HUD. */}
      {pvpOpen && (
        <div
          className="absolute left-1/2 z-30 max-h-[52vh] w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-2xl border border-cyan-300/40 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
          style={{
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 132px)',
            backgroundImage: `linear-gradient(rgba(2,12,22,0.88), rgba(2,12,22,0.88)), url(${PANEL})`,
            backgroundSize: 'cover', touchAction: 'pan-y',
          }}
        >
          <div
            className="text-sm font-black tracking-[0.2em]"
            style={{
              backgroundImage: `url(${LETTER})`, backgroundSize: 'cover',
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            }}
          >
            SET THE DRAGON ON A FRIEND
          </div>
          <p className="mt-1 text-xs leading-relaxed text-cyan-50/90">{pvpNote || 'Loading your friends…'}</p>
          {outgoing && (
            <div className="mt-3 rounded-xl border border-cyan-300/30 bg-black/40 px-3 py-2">
              <div className="text-xs font-bold text-cyan-100">
                Hunting {outgoing.target_name}
                {outgoing.target_realm ? ` · last seen in ${realmLabel(outgoing.target_realm)}` : ''}
              </div>
              <button
                type="button"
                onClick={recallDragon}
                className="mt-2 min-h-[44px] rounded-full border border-cyan-300/50 px-4 text-xs font-black tracking-widest text-cyan-100"
                style={{ touchAction: 'manipulation' }}
              >
                RECALL DRAGON
              </button>
            </div>
          )}
          <div className="mt-3 space-y-2">
            {(friends || []).map((friend) => (
              <div
                key={friend.user_id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 px-3 py-2"
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${friend.online ? 'bg-emerald-300' : 'bg-zinc-500'}`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-white">{friend.display_name}</span>
                  <span className="block truncate text-[11px] text-cyan-100/80">
                    {friend.online
                      ? `Online${friend.realm ? ` in ${realmLabel(friend.realm)}` : ''}`
                      : 'Offline — dragon tracks them on return'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={sendingId === friend.user_id || !!outgoing}
                  onClick={() => sendDragon(friend)}
                  className="min-h-[44px] shrink-0 rounded-full border border-cyan-200/60 px-3 text-[11px] font-black tracking-wider text-white disabled:opacity-40"
                  style={{
                    backgroundImage: `linear-gradient(rgba(4,40,60,0.35), rgba(4,40,60,0.35)), url(${ORBS})`,
                    backgroundSize: 'cover', touchAction: 'manipulation',
                  }}
                >
                  {sendingId === friend.user_id ? 'FLYING…' : 'HUNT'}
                </button>
              </div>
            ))}
            {friends !== null && friends.length === 0 && (
              <p className="text-xs text-cyan-50/80">
                Add friends from Messages or a profile, then come back and set the dragon on them.
              </p>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-cyan-100/70">
            They can fight it off or dodge its frost breath. If it catches them, it carries
            them to the Land of the Dead. Changing worlds does not shake it.
          </p>
        </div>
      )}

      <ControlsCore
        world="ice-dragon"
        accent={ACCENT}
        onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }}
        onJump={() => { inputRef.current.jumpQueued = true; }}
        viewMode={viewMode}
        onToggleView={() => setViewMode((v) => toggleViewMode(v))}
        onCharacterPick={setPickedId}
        infoTitle="ICE DRAGON"
        info={info}
        columnBottom={24}
      >
        <OrbButton accent={ACCENT} art={ORBS} size={72} active={pvpOpen}
          ariaLabel="PvP — set the dragon on a friend"
          onClick={() => { setPvpOpen((v) => !v); if (!pvpOpen) loadPvp(); }}>
          <OrbLabel>PvP</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} art={ORBS} size={72} ariaLabel="Restart the hunt at wave 1"
          onClick={() => { if (restartRef.current) restartRef.current(); }}>
          <OrbLabel>REHUNT</OrbLabel>
        </OrbButton>
        <div
          className="rounded-2xl border border-cyan-400/30 px-3 py-2"
          style={{ backgroundImage: `linear-gradient(rgba(2,12,22,0.8), rgba(2,12,22,0.8)), url(${PANEL})`, backgroundSize: 'cover' }}
        >
          <label htmlFor="alt-slider" className="block text-[10px] tracking-[0.22em] uppercase text-cyan-200">
            Dragon flight height
          </label>
          <input
            id="alt-slider"
            type="range"
            min={50}
            max={4000}
            value={altitude}
            onChange={handleAltitude}
            className="w-[160px] accent-cyan-300 cursor-pointer min-h-[44px]"
            aria-label="Dragon flight height"
          />
        </div>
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
