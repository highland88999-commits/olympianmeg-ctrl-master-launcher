"use client";

// Excalibur — CAMELOT (Merlin, Dec 19 2026): open-world Camelot,
// Knights of the Round Table. Walk the courtyard with the true
// joystick, swipe to look (eases back), meet Arthur's knights and
// Merlin, hold the PULL orb at the stone to draw Excalibur —
// knighted on the spot, sword into the backpack (300% damage,
// shoots lightning at distance through the universal ATTACK orb,
// here and in every realm). INFO fades after 7 s, FULL top-right,
// plain circle orbs with labels, no overlaps.

import { useCallback, useEffect, useRef, useState } from 'react';
import ControlsCore from '@/components/world/ControlsCore';
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { useCombatMode, combatHudProps } from '@/components/combat/useCombatMode';
import BackpackHud from '@/components/backpack/BackpackHud';
import { fx, unlockFx } from '@/lib/fx';
import { supabase } from '@/lib/supabase';
import { grantAchievement } from '@/lib/achievements/award';
import AchievementBanner from '@/components/achievements/AchievementBanner';
import { equippedWeaponEntry } from '@/lib/backpack/backpack';
import { updateBackpack, useBackpack } from '@/lib/backpack/store';
import {
  KNIGHT_STORAGE_KEY,
  KNIGHT_TITLE,
  grantExcalibur,
  hasExcalibur,
  isExcaliburEntry,
  knightRecord,
  parseKnightRecord,
} from '@/lib/excalibur/core';
import { playKnighting, startPullRumble } from '@/lib/excalibur/sound';
import { createMachine, STATES } from './stateMachine.js';
import { createCamelotScene } from './scene.js';

const ACCENT = '#c9a227';
const orb = {
  width: 56, height: 56, borderRadius: '50%', display: 'flex',
  flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
  background: 'rgba(24,18,4,0.78)', border: `1px solid ${ACCENT}`,
  color: '#ffe9a8', fontSize: 9, letterSpacing: 1, fontWeight: 700,
  cursor: 'pointer', textDecoration: 'none', zIndex: 12,
  WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation',
};

export default function ExcaliburPage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const machineRef = useRef(null);
  const moveRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const holdingRef = useRef(false);
  const pullRafRef = useRef(0);
  const rumbleRef = useRef(null);
  const knightedRef = useRef(false);

  const backpackRecord = useBackpack();
  const hasSword = hasExcalibur(backpackRecord);
  const swordEquipped = isExcaliburEntry(equippedWeaponEntry(backpackRecord));

  const [phase, setPhase] = useState(STATES.EXPLORING);
  const [knighted, setKnighted] = useState(false);
  const [nearStone, setNearStone] = useState(false);
  const [nearNpc, setNearNpc] = useState(null);
  const [pullPct, setPullPct] = useState(0);
  const [banner, setBanner] = useState(false);
  const [info, setInfo] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hp, setHp] = useState(100);
  const [celebrateKey, setCelebrateKey] = useState(null);

  const combat = useCombatMode({
    realm: 'excalibur',
    onFire: (profile) => (sceneRef.current ? sceneRef.current.fire(profile) : { hit: false }),
    onJump: () => { jumpRef.current = true; },
  });

  // Fire-and-forget achievement grant (existing wiring, kept):
  // signed-in only, banner only on a fresh server-confirmed award.
  const award = useCallback((key) => {
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token || null;
        const r = await grantAchievement(key, async () => token);
        if (r && r.awarded) setCelebrateKey((cur) => cur ?? key);
      } catch { /* guests earn nothing server-side */ }
    })();
  }, []);

  const persistKnighting = useCallback(() => {
    // Title: device copy now, account copy via the backpack entry
    // (meta.title) which the store syncs to the profile.
    try {
      localStorage.setItem(KNIGHT_STORAGE_KEY, JSON.stringify(knightRecord(Date.now())));
    } catch { /* private mode: the pack still carries it */ }
    updateBackpack((rec) => grantExcalibur(rec).record);
  }, []);

  useEffect(() => {
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    let deviceKnight = null;
    try {
      deviceKnight = parseKnightRecord(localStorage.getItem(KNIGHT_STORAGE_KEY));
    } catch { /* private mode */ }
    const startsKnighted = !!deviceKnight;
    knightedRef.current = startsKnighted;
    setKnighted(startsKnighted);
    const machine = createMachine({ knighted: startsKnighted });
    machineRef.current = machine;
    setPhase(machine.getState());
    const scene = createCamelotScene(canvasRef.current, {
      moveRef,
      jumpRef,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onNearStone: (near) => {
        setNearStone(near);
        machine.setNearStone(near);
        setPhase(machine.getState());
      },
      onNearNpc: (npc) => setNearNpc(npc),
      onCeremonyDone: () => {
        machine.ceremonyDone();
        setPhase(machine.getState());
        setBanner(true);
      },
      onPlayerHp: (value) => setHp(value),
    });
    sceneRef.current = scene;
    if (startsKnighted) scene.setKnighted(true);
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      cancelAnimationFrame(pullRafRef.current);
      if (rumbleRef.current) rumbleRef.current.stop();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // The pack is the authority: if the account sync lands after
  // mount holding Excalibur, the traveller is knighted — stone
  // stands empty, title shows, no pull needed.
  useEffect(() => {
    if (hasSword && !knightedRef.current) {
      knightedRef.current = true;
      setKnighted(true);
      if (machineRef.current) {
        machineRef.current.markKnighted();
        setPhase(machineRef.current.getState());
      }
      if (sceneRef.current) sceneRef.current.setKnighted(true);
      try {
        if (!parseKnightRecord(localStorage.getItem(KNIGHT_STORAGE_KEY))) {
          localStorage.setItem(KNIGHT_STORAGE_KEY, JSON.stringify(knightRecord(Date.now())));
        }
      } catch { /* private mode */ }
    }
  }, [hasSword]);

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.setSwordEquipped(swordEquipped);
  }, [swordEquipped]);

  useEffect(() => {
    if (!info) return undefined;
    const id = setTimeout(() => setInfo(false), 7000);
    return () => clearTimeout(id);
  }, [info]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  };

  // ── The pull ─────────────────────────────────────────────────
  const stopPullLoop = () => cancelAnimationFrame(pullRafRef.current);
  const startPullLoop = () => {
    stopPullLoop();
    let last = performance.now();
    const tick = (now) => {
      const machine = machineRef.current;
      const scene = sceneRef.current;
      if (!machine || !scene) return;
      const dt = (now - last) / 1000;
      last = now;
      const next = machine.update(dt, holdingRef.current);
      const w = machine.getWorthiness();
      scene.setPulling(next === STATES.PULLING, w);
      if (rumbleRef.current) rumbleRef.current.set(w);
      setPullPct(Math.round(w * 100));
      if (next === STATES.CEREMONY) {
        holdingRef.current = false;
        if (rumbleRef.current) { rumbleRef.current.stop(); rumbleRef.current = null; }
        knightedRef.current = true;
        setKnighted(true);
        setPhase(next);
        persistKnighting();
        scene.triggerCeremony();
        playKnighting();
        fx.gameWin();
        award('excalibur-worthy');
        award('excalibur-stone-shaker');
        try {
          const STREAK_KEY = 'olympus:achievements:streak:excalibur';
          const streak = (Number(localStorage.getItem(STREAK_KEY)) || 0) + 1;
          localStorage.setItem(STREAK_KEY, String(streak));
          if (streak >= 5) award('excalibur-high-king');
        } catch { /* private mode */ }
        return;
      }
      if (next !== STATES.PULLING) {
        if (rumbleRef.current) { rumbleRef.current.stop(); rumbleRef.current = null; }
        scene.setPulling(false, 0);
        setPullPct(0);
        setPhase(next);
        fx.menuClose();
        try { localStorage.setItem('olympus:achievements:streak:excalibur', '0'); } catch { /* private mode */ }
        return;
      }
      pullRafRef.current = requestAnimationFrame(tick);
    };
    pullRafRef.current = requestAnimationFrame(tick);
  };

  const pullDown = (e) => {
    e.preventDefault();
    const machine = machineRef.current;
    if (!machine || machine.getState() !== STATES.AT_STONE) return;
    machine.beginPull();
    holdingRef.current = true;
    setPhase(STATES.PULLING);
    setPullPct(0);
    rumbleRef.current = startPullRumble();
    fx.tap();
    startPullLoop();
  };
  const pullUp = () => { holdingRef.current = false; };

  const reclaim = () => {
    persistKnighting();
    fx.gameWin();
    setBanner(true);
  };

  const showPull = !knighted && nearStone
    && (phase === STATES.AT_STONE || phase === STATES.PULLING);
  const showReclaim = knighted && !hasSword && nearStone;
  const npcLine = nearNpc
    ? (nearNpc.id === 'merlin' && knighted ? nearNpc.knightedLine : nearNpc.line)
    : null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#87bfe8', overflow: 'hidden' }}>
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        aria-label="Camelot. Open world: the Round Table, the knights, and Excalibur in the stone."
      />

      <a href="/" style={{ ...orb, position: 'absolute', top: 12, left: 12 }} aria-label="Leave Camelot for the worlds hub">
        <span style={{ fontSize: 17 }}>🏰</span><span>ESCAPE</span>
      </a>

      {/* INFO + backpack, top-left stack below the back orb. */}
      <div style={{ position: 'absolute', top: 84, left: 12, display: 'flex', flexDirection: 'column', gap: 10, zIndex: 12 }}>
        <button type="button" style={orb} aria-label="Toggle information"
          aria-pressed={info} onClick={() => setInfo((v) => !v)}>
          <span style={{ fontSize: 17 }}>i</span><span>INFO</span>
        </button>
        <BackpackHud realm="excalibur" realmLabel="Camelot" combatApplies docked
          displayNote="Excalibur: 300% damage, shoots lightning at distance." />
      </div>

      {/* Title + HP, top-centre, clear of the fullscreen orb. */}
      <div style={{
        position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
        zIndex: 11, pointerEvents: 'none', textAlign: 'center',
        background: 'rgba(24,18,4,0.72)', border: `1px solid ${ACCENT}`,
        borderRadius: 999, padding: '6px 16px', color: '#ffe9a8',
        fontSize: 12, letterSpacing: 1.5, fontWeight: 700, whiteSpace: 'nowrap',
      }}>
        {knighted ? `⚔ ${KNIGHT_TITLE.toUpperCase()}` : 'CAMELOT'} · HP {hp}
      </div>

      {info && (
        <div role="note" style={{
          position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)',
          width: 'min(340px, 74vw)', zIndex: 11, pointerEvents: 'none',
          background: 'rgba(24,18,4,0.85)', border: `1px solid ${ACCENT}`,
          borderRadius: 14, padding: '10px 14px', color: '#f7ead0',
          fontSize: 13, lineHeight: 1.45, textAlign: 'center',
        }}>
          <b style={{ letterSpacing: 2 }}>CAMELOT</b><br />
          Joystick to walk · swipe to look. Arthur and the Knights of
          the Round Table hold court north; Merlin waits by the stone.
          {knighted
            ? ' Excalibur is yours: 300% damage, lightning at distance — ATTACK orb. Raiders patrol beyond the walls.'
            : ' Stand at the stone and hold PULL to draw Excalibur and be knighted.'}
        </div>
      )}

      {npcLine && !info && (
        <div role="note" style={{
          position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)',
          width: 'min(340px, 74vw)', zIndex: 11, pointerEvents: 'none',
          background: 'rgba(16,20,36,0.85)', border: '1px solid rgba(160,200,255,0.6)',
          borderRadius: 14, padding: '10px 14px', color: '#e6f0ff',
          fontSize: 13, lineHeight: 1.45, textAlign: 'center',
        }}>
          <b style={{ letterSpacing: 1.5 }}>{nearNpc.name}</b><br />“{npcLine}”
        </div>
      )}

      {banner && (
        <div style={{
          position: 'absolute', top: '22%', left: 0, right: 0, zIndex: 20,
          textAlign: 'center', pointerEvents: 'none', padding: '0 20px',
        }}>
          <div style={{
            fontSize: 'clamp(1.3rem, 5.5vw, 2.4rem)', letterSpacing: '0.22em',
            color: '#fff7dd', textShadow: '0 0 18px rgba(201,162,39,0.95), 0 2px 10px rgba(0,0,0,0.7)',
            fontWeight: 800,
          }}>
            ⚔ KNIGHTED ⚔
          </div>
          <div style={{ marginTop: 8, color: '#ffe9a8', fontSize: 14, letterSpacing: 1.5, textShadow: '0 1px 6px rgba(0,0,0,0.8)' }}>
            {KNIGHT_TITLE} — Excalibur is in your backpack, equipped.
            300% damage · lightning at distance.
          </div>
          <button type="button" onClick={() => setBanner(false)}
            style={{ ...orb, width: 72, height: 72, margin: '16px auto 0', pointerEvents: 'auto', fontSize: 10 }}>
            <span style={{ fontSize: 20 }}>⚔</span><span>RISE</span>
          </button>
        </div>
      )}

      {showPull && (
        <button
          type="button"
          aria-label="Hold to pull Excalibur from the stone"
          onPointerDown={pullDown}
          onPointerUp={pullUp}
          onPointerCancel={pullUp}
          onPointerLeave={pullUp}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'absolute', left: 18, bottom: 216, zIndex: 14,
            width: 84, height: 84, borderRadius: '50%',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            background: `conic-gradient(rgba(102,217,255,0.85) ${pullPct * 3.6}deg, rgba(24,18,4,0.85) 0deg)`,
            border: `2px solid ${ACCENT}`, color: '#ffffff',
            fontSize: 11, letterSpacing: 1.5, fontWeight: 800,
            cursor: 'pointer', touchAction: 'none',
            WebkitTapHighlightColor: 'transparent',
            textShadow: '0 1px 4px rgba(0,0,0,0.9)',
          }}
        >
          <span style={{ fontSize: 24 }}>⚔</span>
          <span>{phase === STATES.PULLING ? `${pullPct}%` : 'PULL'}</span>
          <span style={{ fontSize: 8 }}>{phase === STATES.PULLING ? 'HOLD ON' : 'HOLD'}</span>
        </button>
      )}

      {showReclaim && (
        <button
          type="button"
          aria-label="Reclaim Excalibur from the stone"
          onClick={reclaim}
          style={{
            position: 'absolute', left: 18, bottom: 216, zIndex: 14,
            width: 84, height: 84, borderRadius: '50%',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(24,18,4,0.85)', border: `2px solid ${ACCENT}`,
            color: '#ffe9a8', fontSize: 10, letterSpacing: 1.2, fontWeight: 800,
            cursor: 'pointer', touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <span style={{ fontSize: 24 }}>⚔</span><span>RECLAIM</span>
        </button>
      )}

      <AttackOrbCombat {...combatHudProps(combat, { bottom: 190, right: 16 })} />

      <ControlsCore
        world="excalibur"
        accent={ACCENT}
        onMove={(x, y) => { moveRef.current = { x, y }; }}
        onJump={() => { jumpRef.current = true; }}
        columnBottom={96}
        hint="Joystick to walk · swipe to look"
        fullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
