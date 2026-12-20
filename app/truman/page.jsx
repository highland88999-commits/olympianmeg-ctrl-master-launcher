// app/truman/page.jsx — Truman GTA: realistic 3D suburban open world.
// The perfect town, now explorable on foot and by car.

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createTrumanGTAScene } from './gta-scene';
import { WantedStars, HealthBar, Minimap, Speedometer, MissionTracker, TouchControls,
  GtaOrb, GtaInfoBlock, GtaMissionOrbs, useGtaInfoFade } from '@/lib/gta/hud';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { useRadio } from '@/components/radio/RadioProvider';
import CharacterPicker from '@/components/characters/CharacterPicker';
// UNIVERSAL COMBAT (Merlin, Dec 15, 2026 19:43): ATTACK orb +
// Enyo COD buttons on foot, hooked to the equipped weapon;
// pedestrian + vehicle-ram damage live in the scene.
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';

export default function TrumanPage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const router = useRouter();
  const [hud, setHud] = useState(null);
  const [msg, setMsg] = useState('Welcome to Truman. Everything is perfect. WASD to walk, INTERACT to enter cars.');
  const [msgVisible, setMsgVisible] = useState(true);
  const msgTimer = useRef(null);
  const showMsg = useCallback((text) => {
    setMsg(text); setMsgVisible(true);
    if (msgTimer.current) clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsgVisible(false), 7000);
  }, []);
  const [missions, setMissions] = useState([]);
  const [isTouch, setIsTouch] = useState(false);
  // Radio-aware bottom lift (the Mega City demo fix, applied here
  // Dec 12: Truman's touch controls/message sat under the radio bar).
  const radio = useRadio();
  const touchLift = radio.minimized ? 88 : 136;
  const controlsBottom = isTouch ? touchLift : 20;
  const missionsBottom = isTouch ? touchLift + 228 : 100;
  const mainRef = useRef(null);
  const info = useGtaInfoFade();
  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (mainRef.current) void mainRef.current.requestFullscreen();
    } catch { /* fullscreen is a courtesy */ }
  }, []);

  useEffect(() => {
    const touch = 'ontouchstart' in window;
    setIsTouch(touch);
    if (touch) {
      showMsg('Welcome to Truman. Everything is perfect. Left stick to walk, swipe to look — tap INTERACT to enter cars.');
    }
    document.title = 'Truman — GTA';

    const scene = createTrumanGTAScene(canvasRef.current, {
      onEvent: (e) => {
        if (e.type === 'hud') {
          setHud(e);
        } else if (e.type === 'enter_vehicle') {
          showMsg('You took the car. That wasn\'t in the script.');
        } else if (e.type === 'exit_vehicle') {
          showMsg('On foot.');
        } else if (e.type === 'pedestrian_hit') {
          showMsg(e.killed
            ? 'A resident is down. The cameras noticed.'
            : e.ram ? `You hit a resident (-${e.damage}).` : `Hit (-${e.damage}). The cameras noticed.`);
        } else if (e.type === 'busted') {
          showMsg(`Caught! Back to the start. Money: $${e.money}`);
        } else if (e.type === 'mission_start') {
          showMsg(`${e.mission.title}: ${e.mission.briefing}`);
        } else if (e.type === 'mission_complete') {
          showMsg(`Done! +$${e.reward}. Total: $${e.money}`);
        } else if (e.type === 'mission_failed') {
          showMsg(`Failed: ${e.reason}`);
        } else if (e.type === 'objective_complete') {
          showMsg(`Done: ${e.objective.label}`);
        }
      },
    });
    sceneRef.current = scene;
    scene.start();
    setMissions(scene.getMissions());
    // Headless probe hook (test instrumentation only).
    try {
      window.__gtaWorld = {
        key: 'truman', ready: true,
        getPose: () => scene.getPose(), getSpawn: () => scene.getSpawn(),
        setPose: (p) => scene.setPose(p), getCamYaw: () => scene.getCamYaw(),
      };
    } catch { /* probe hook is best-effort */ }

    let dragging = false, dragId = null, lx = 0, ly = 0;
    const onDown = (e) => {
      if (dragging) return;
      dragging = true; dragId = e.pointerId; lx = e.clientX; ly = e.clientY;
    };
    const onMove = (e) => {
      if (!dragging || e.pointerId !== dragId) return;
      scene.setCamYaw(scene.getCamYaw() - (e.clientX - lx) * 0.005);
      scene.setCamPitch(scene.getCamPitch() + (e.clientY - ly) * 0.003);
      lx = e.clientX; ly = e.clientY;
    };
    const onUp = (e) => { if (e.pointerId === dragId) { dragging = false; dragId = null; } };
    canvasRef.current.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // Joystick binds itself inside TouchControls once rendered
    // (the old getElementById here ran before isTouch flipped
    // true and the stick existed — dead stick, Dec 20 verdict).

    return () => {
      scene.destroy();
      canvasRef.current?.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const startMission = useCallback((id) => {
    sceneRef.current?.startMission(id);
  }, []);
  const combat = useCombatMode({
    realm: 'truman',
    canFire: () => !(hud && hud.player && hud.player.inVehicle),
    onJump: () => {
      const inp = sceneRef.current && sceneRef.current.input;
      if (inp && inp.touch) inp.touch.jump = true;
    },
    onFire: (profile, aiming) => (
      sceneRef.current && sceneRef.current.combatFire
        ? sceneRef.current.combatFire(profile, aiming)
        : { hit: false }
    ),
  });
  // Entering a vehicle leaves combat clean.
  useEffect(() => {
    if (combat.combatOn && hud && hud.player && hud.player.inVehicle) combat.setMode(false);
  }, [combat, hud]);
  // Persistence + BASE (Dec 12 treatment): come back where you left;
  // the shared BASE orb returns to spawn. Account copy rides
  // preferences.world_state — no new SQL.
  useWorldPersistence({
    key: 'truman',
    route: '/truman',
    label: 'Truman',
    base: () => { const s = sceneRef.current; return s ? s.getSpawn() : { x: 10, y: 0, z: 10, yaw: 0, pitch: 0 }; },
    getPose: () => { const s = sceneRef.current; return s ? s.getPose() : { x: 10, y: 0, z: 10, yaw: 0, pitch: 0 }; },
    setPose: (pose) => { const s = sceneRef.current; if (s) s.setPose(pose); },
  });

  return (
    <main ref={mainRef} style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />

      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none' }}>
        <WantedStars stars={hud?.wanted || 0} />
        <HealthBar health={hud?.player?.health || 100} />
        <div style={{ color: '#4ade80', fontWeight: 700, fontSize: 13, background: 'rgba(0,0,0,0.55)', borderRadius: 999, padding: '3px 10px' }}>Town money ${hud?.money || 0}{(hud?.money || 0) === 0 ? ' — earn it on missions' : ''}</div>
      </div>

      <div style={{ position: 'absolute', top: 152, right: 16, zIndex: 10, pointerEvents: 'none' }}>
        {hud && <Minimap player={hud.player} vehicles={hud.vehicles} cops={hud.cops} missionMarker={hud.missionMarker} pois={hud.pois} worldSize={500} />}
      </div>

      <div style={{ position: 'absolute', top: 158, left: 16, zIndex: 10, pointerEvents: 'none' }}>
        <MissionTracker mission={hud?.mission} />
      </div>

      {/* Character picker — walk as your character (Wave 1).
          Stands down in combat so the combat row owns its pixels. */}
      {!combat.combatOn && (
      <CharacterPicker
        surface="truman"
        variant="orb"
        style={{ top: 300, right: 20 }}
        onPick={(id) => sceneRef.current?.setWalkerCharacter(id)}
      />
      )}

      {hud?.vehicle && (
        <div style={{ position: 'absolute', bottom: `calc(${isTouch ? touchLift + 76 : 24}px + env(safe-area-inset-bottom))`, right: 24, zIndex: 10, pointerEvents: 'none' }}>
          <Speedometer speedKmh={Math.abs(hud.vehicle.speed) * 3.6} />
        </div>
      )}

      <div style={{
        position: 'absolute', top: 150, left: '50%',
        transform: 'translateX(-50%)', zIndex: 12, pointerEvents: 'none',
        background: 'rgba(0,0,0,0.72)', color: '#fff', padding: '7px 14px',
        borderRadius: 999, fontSize: 12.5, lineHeight: 1.35, maxWidth: 'min(250px, 58vw)', textAlign: 'center',
        opacity: msgVisible ? 1 : 0, transition: 'opacity 600ms ease-out',
      }}>
        {msg}
      </div>

      {/* Missions: plain circle orbs */}
      <GtaMissionOrbs missions={missions} onStart={startMission} bottom={missionsBottom} left={88} />

      {/* Treatment orbs: fullscreen top-right, INFO below it,
          EXIT under the left HUD column — plain circles, no glow,
          nothing overlaps (Dec 12). */}
      <GtaOrb label="FULL" ariaLabel="Fullscreen" onClick={toggleFullscreen}
        style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }} />
      <GtaOrb label="INFO" ariaLabel="Show world info" onClick={() => { info.restoreInfo(); setMsgVisible(true); }}
        style={{ position: 'absolute', top: 84, right: 16, zIndex: 30 }} />
      <GtaOrb label="EXIT" ariaLabel="Exit Truman" onClick={() => router.push('/')}
        style={{ position: 'absolute', top: 90, left: 16, zIndex: 30 }} />
      <GtaInfoBlock
        title="Ω TRUMAN"
        hint={isTouch
          ? 'The perfect town. Left stick walks/drives, swipe looks. INTERACT for cars, JUMP to jump. M orbs start missions.'
          : 'The perfect town. WASD to walk or drive, drag to look — the camera eases back behind you. E / INTERACT enters cars. Start a mission with the M orbs.'}
        hidden={info.infoHidden}
        onTap={info.hideInfo}
      />

      <TouchControls input={sceneRef.current?.input} visible={isTouch} bottomLift={controlsBottom}
        onCamDrag={(dx, dy) => {
          const sc = sceneRef.current; if (!sc) return;
          sc.setCamYaw(sc.getCamYaw() - dx * 0.008);
          if (dy) sc.setCamPitch(sc.getCamPitch() + dy * 0.004);
        }} />
      {/* UNIVERSAL ATTACK orb + combat set — on foot, above the
          touch action row. */}
      {/* Floor 162: pre-touch controlsBottom is 20, which put ATTACK at 96 — exactly on the Concourse master orb (96-152). On touch the lift already clears it. */}
      {!(hud && hud.player && hud.player.inVehicle) && (
        <AttackOrbCombat {...combatHudProps(combat, { bottom: Math.max(controlsBottom + 76, 162), right: 20 })} />
      )}

    </main>
  );
}
