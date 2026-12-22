// app/truman/page.jsx — Truman GTA: realistic 3D suburban open world.
// The perfect town, now explorable on foot and by car.

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createTrumanGTAScene } from './gta-scene';
import { WantedStars, HealthBar, Minimap, Speedometer, MissionTracker,
  GtaOrb } from '@/lib/gta/hud';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { useRadio } from '@/components/radio/RadioProvider';
// UNIVERSAL TEMPLATE (Merlin, Dec 21 2026): Skyscraper/ControlsCore
// owns joystick, JUMP, INFO and the CHARACTER picker; this realm's
// own orbs (INTERACT, missions, EXIT) live inside REALM. Old
// TouchControls stick/buttons, INFO/EXIT orbs, info block and page
// CharacterPicker are deleted, never kept beside the core.
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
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
  const msgBottom = isTouch ? touchLift + 72 : 24;

  useEffect(() => {
    const touch = 'ontouchstart' in window;
    setIsTouch(touch);
    if (touch) {
      showMsg('Welcome to Truman. Everything is perfect. Left stick to walk, swipe to look — INTERACT inside the REALM orb enters cars.');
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

    // Joystick is ControlsCore's WalkJoystick now; onMove writes
    // the same scene.input.touch vector the old stick wrote.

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
    <main style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden' }}>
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

      {hud?.vehicle && (
        <div style={{ position: 'absolute', bottom: `calc(${isTouch ? touchLift + 76 : 24}px + env(safe-area-inset-bottom))`, right: 24, zIndex: 10, pointerEvents: 'none' }}>
          <Speedometer speedKmh={Math.abs(hud.vehicle.speed) * 3.6} />
        </div>
      )}

      <div style={{
        position: 'absolute', bottom: `calc(${msgBottom}px + env(safe-area-inset-bottom))`, left: '50%',
        transform: 'translateX(-50%)', zIndex: 12, pointerEvents: 'none',
        background: 'rgba(0,0,0,0.72)', color: '#fff', padding: '7px 14px',
        borderRadius: 999, fontSize: 12.5, lineHeight: 1.35, maxWidth: 'min(250px, 58vw)', textAlign: 'center',
        opacity: msgVisible ? 1 : 0, transition: 'opacity 600ms ease-out',
      }}>
        {msg}
      </div>

      {/* Universal controls core: joystick, JUMP (= old JUMP/handbrake
          button), INFO overlay, CHARACTER picker (onCharacterPick ->
          the scene walker, same pick the deleted page picker made).
          Realm orbs inside REALM: INTERACT (old touch action button),
          mission orbs, EXIT. */}
      <ControlsCore world="truman" accent="#ffd700" hideCharacterPicker={combat.combatOn}
        infoTitle="Ω TRUMAN"
        info={(
          <p style={{ margin: '8px 0 0' }}>
            {isTouch
              ? 'The perfect town. Left stick walks/drives, swipe looks. INTERACT (inside REALM) for cars, JUMP to jump. M orbs inside REALM start missions.'
              : 'The perfect town. WASD to walk or drive, drag to look — the camera eases back behind you. E / INTERACT enters cars. Start a mission with the M orbs inside REALM.'}
          </p>
        )}
        onMove={(x, y) => {
          const inp = sceneRef.current && sceneRef.current.input;
          if (!inp) return;
          inp.touch.joyX = x;
          inp.touch.joyY = y; // core y is forward-positive, same as touch.joyY
          inp.touch.active = x !== 0 || y !== 0;
        }}
        onJump={() => {
          const inp = sceneRef.current && sceneRef.current.input;
          if (inp && inp.touch) { inp.touch.jump = true; inp.touch.handbrake = true; }
        }}
        onCharacterPick={(id) => sceneRef.current?.setWalkerCharacter(id)}>
        <OrbButton accent="#ffd700" ariaLabel="Interact — enter / exit vehicle"
          onPointerDown={(e) => {
            e.preventDefault(); e.stopPropagation();
            const inp = sceneRef.current && sceneRef.current.input;
            if (inp && inp.touch) inp.touch.action = true;
          }}>
          <OrbLabel>INTERACT</OrbLabel>
        </OrbButton>
        {(missions || []).filter((m) => m.state !== 'active').map((m, i) => (
          <GtaOrb key={m.id}
            label={m.state === 'complete' ? '✓' : `M${i + 1}`}
            sub={`$${m.reward}`}
            ariaLabel={`${m.state === 'complete' ? 'Complete: ' : 'Start mission: '}${m.title} — $${m.reward}`}
            disabled={m.state === 'complete'}
            accent={m.state === 'complete' ? '#4ade80' : '#ffffff'}
            onClick={() => startMission(m.id)}
            style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }} />
        ))}
        <GtaOrb label="EXIT" ariaLabel="Exit Truman" onClick={() => router.push('/')} />
      </ControlsCore>

      {/* UNIVERSAL ATTACK orb + combat set — on foot, above the
          touch action row. */}
      {/* Floor 162: pre-touch controlsBottom is 20, which put ATTACK at 96 — exactly on the Concourse master orb (96-152). On touch the lift already clears it. */}
      {!(hud && hud.player && hud.player.inVehicle) && (
        <AttackOrbCombat {...combatHudProps(combat, { bottom: Math.max(controlsBottom + 76, 162), right: 20 })} showJump={false} />
      )}

    </main>
  );
}
