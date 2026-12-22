// app/mega-city/page.jsx — Mega City GTA: realistic 3D open world.
// Walk, drive, ride the Line One subway, wanted system, missions.

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createGTAScene } from './gta-scene';
import { WantedStars, HealthBar, Minimap, Speedometer, MissionTracker,
  GtaOrb } from '@/lib/gta/hud';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
// UNIVERSAL TEMPLATE (Merlin, Dec 21 2026): Skyscraper/ControlsCore
// owns joystick, JUMP, INFO and the CHARACTER picker; this realm's
// own orbs (INTERACT, missions, EXIT, horse) live inside REALM.
// Old TouchControls stick/buttons, INFO/EXIT orbs, info block and
// page CharacterPicker are deleted, never kept beside the core.
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useRadio } from '@/components/radio/RadioProvider';
// UNIVERSAL COMBAT (Merlin, Dec 15, 2026 19:43): ATTACK orb +
// Enyo COD buttons on foot, hooked to the equipped weapon;
// pedestrian + vehicle-ram damage live in the scene.
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';
import { useHorseMount, HorseOrbs } from '@/components/horse/HorseMount';

export default function MegaCityPage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const router = useRouter();
  const [hud, setHud] = useState(null);
  const horse = useHorseMount();
  const [msg, setMsg] = useState('Welcome to Mega City.');
  const [missions, setMissions] = useState([]);
  const [isTouch, setIsTouch] = useState(false);
  const isTouchRef = useRef(false);
  const [subwayRide, setSubwayRide] = useState(null); // riding overlay data
  // Mobile truth (demo fix, 2026-10-15): the launcher's Nexus Radio bar
  // owns the bottom edge of every screen (collapsed bar ≈ 90px, the
  // minimized dock chip ≈ 56px at bottom-right). On touch devices the
  // city's bottom-anchored HUD lifts clear of it — most importantly the
  // touch action button, which used to sit exactly under the radio
  // chip — while the message bar and mission cards stack above the
  // controls instead of covering each other. Desktop is unchanged.
  const radio = useRadio();
  const touchLift = radio.minimized ? 88 : 136; // px above the bottom edge
  const controlsBottom = isTouch ? touchLift : 20;
  const msgBottom = isTouch ? touchLift + 72 : 24;
  const missionsBottom = isTouch ? touchLift + 228 : 100;

  useEffect(() => {
    const touch = 'ontouchstart' in window;
    setIsTouch(touch);
    isTouchRef.current = touch;
    // Help copy leads with the scheme the player actually holds
    // (demo fix, 2026-10-15): touch first on touch devices, keyboard
    // on desktop — never WASD as the primary instruction on a phone.
    setMsg(touch
      ? 'Welcome to Mega City. Left stick to walk, drag to look around — INTERACT inside the REALM orb enters cars.'
      : 'Welcome to Mega City. WASD to walk, E to enter cars.');
    document.title = 'Mega City — GTA';

    const scene = createGTAScene(canvasRef.current, {
      horseRef: horse.horseRef,
      onEvent: (e) => {
        if (e.type === 'hud') {
          setHud(e);
          if (!e.subway) setSubwayRide(null);
        } else if (e.type === 'enter_vehicle') {
          setMsg('You took the car. The cops noticed.');
        } else if (e.type === 'exit_vehicle') {
          setMsg('On foot.');
        } else if (e.type === 'pedestrian_hit') {
          setMsg(e.killed
            ? 'Pedestrian down. The cops noticed.'
            : e.ram ? `You hit a pedestrian (-${e.damage}).` : `Hit (-${e.damage}). The cops noticed.`);
        } else if (e.type === 'busted') {
          setMsg(`Busted! You lost $50. Money: $${e.money}`);
        } else if (e.type === 'mission_start') {
          setMsg(`${e.mission.title}: ${e.mission.briefing}`);
        } else if (e.type === 'mission_complete') {
          setMsg(`Mission complete! +$${e.reward}. Total: $${e.money}`);
        } else if (e.type === 'mission_failed') {
          setMsg(`Mission failed: ${e.reason}`);
        } else if (e.type === 'objective_complete') {
          setMsg(`Objective done: ${e.objective.label}`);
        } else if (e.type === 'subway_prompt') {
          if (e.text) {
            // Touch truth: the on-screen action button is labelled E —
            // prompts name the tap, not a key press, on touch devices.
            setMsg(isTouchRef.current ? e.text.replaceAll('Press E', 'Tap INTERACT in REALM') : e.text);
          }
        } else if (e.type === 'subway_enter') {
          setMsg(`Welcome to ${e.station} station. The train is coming.`);
        } else if (e.type === 'subway_board') {
          setMsg(`Aboard Line One at ${e.station}.`);
        } else if (e.type === 'subway_ride') {
          setSubwayRide(e);
        } else if (e.type === 'subway_platform') {
          setSubwayRide(null);
          setMsg(`You stepped off at ${e.station}. Green stairs go back to the street.`);
        } else if (e.type === 'subway_surface') {
          setSubwayRide(null);
          setMsg(`Back on the street near ${e.station}.`);
        }
      },
    });
    sceneRef.current = scene;
    scene.start();
    setMissions(scene.getMissions());
    // Headless probe hook (test instrumentation only).
    try {
      window.__gtaWorld = {
        key: 'mega-city', ready: true,
        getPose: () => scene.getPose(), getSpawn: () => scene.getSpawn(),
        setPose: (p) => scene.setPose(p), getCamYaw: () => scene.getCamYaw(),
      };
    } catch { /* probe hook is best-effort */ }

    // Mouse camera
    let dragging = false, dragId = null, lx = 0, ly = 0;
    const onDown = (e) => {
      if (dragging) return;
      dragging = true; dragId = e.pointerId; lx = e.clientX; ly = e.clientY;
    };
    const onMove = (e) => {
      if (!dragging || e.pointerId !== dragId) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      scene.setCamYaw(scene.getCamYaw() - dx * 0.005);
      scene.setCamPitch(scene.getCamPitch() + dy * 0.003);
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
    realm: 'mega-city',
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
    key: 'mega-city',
    route: '/mega-city',
    label: 'Mega City',
    base: () => { const s = sceneRef.current; return s ? s.getSpawn() : { x: 0, y: 0, z: 50, yaw: 0, pitch: 0 }; },
    getPose: () => { const s = sceneRef.current; return s ? s.getPose() : { x: 0, y: 0, z: 50, yaw: 0, pitch: 0 }; },
    setPose: (pose) => { const s = sceneRef.current; if (s) s.setPose(pose); },
  });

  return (
    <main style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />

      {/* HUD top-left: wanted + health + money */}
      <div style={{
        position: 'absolute', top: 16, left: 16, zIndex: 10,
        display: 'flex', flexDirection: 'column', gap: 8,
        pointerEvents: 'none',
      }}>
        <WantedStars stars={hud?.wanted || 0} />
        <HealthBar health={hud?.player?.health || 100} />
        <div style={{ color: '#4ade80', fontWeight: 700, fontSize: 16 }}>${hud?.money || 0}</div>
      </div>

      {/* Minimap, right column below the FULL/INFO orbs */}
      <div style={{ position: 'absolute', top: 152, right: 16, zIndex: 10, pointerEvents: 'none' }}>
        {hud && (
          <Minimap
            player={hud.player}
            vehicles={hud.vehicles}
            cops={hud.cops}
            missionMarker={hud.missionMarker}
          />
        )}
      </div>

      {/* Mission tracker */}
      <div style={{ position: 'absolute', top: 158, left: 16, zIndex: 10, pointerEvents: 'none' }}>
        <MissionTracker mission={hud?.mission} />
      </div>

      {/* Speedometer (driving) */}
      {hud?.vehicle && (
        <div style={{ position: 'absolute', bottom: `calc(${isTouch ? touchLift + 76 : 24}px + env(safe-area-inset-bottom))`, right: 24, zIndex: 10, pointerEvents: 'none' }}>
          <Speedometer speedKmh={Math.abs(hud.vehicle.speed) * 3.6} />
        </div>
      )}

      {/* Message bar — on touch it stacks above the lifted touch
          controls so it can never sit under the radio bar or be
          covered by the mission cards (demo fix, 2026-10-15). */}
      <div style={{
        position: 'absolute', bottom: `calc(${msgBottom}px + env(safe-area-inset-bottom))`, left: '50%',
        transform: 'translateX(-50%)', zIndex: 10, pointerEvents: 'none',
        background: 'rgba(0,0,0,0.7)', color: '#fff', padding: '8px 14px',
        borderRadius: 8, fontSize: 12.5, lineHeight: 1.35, maxWidth: 'min(200px, 52vw)', textAlign: 'center',
      }}>
        {msg}
      </div>

      {/* Universal controls core: joystick, JUMP (= old JUMP/handbrake
          button), INFO overlay, CHARACTER picker (onCharacterPick ->
          the scene walker, same pick the deleted page picker made).
          Realm orbs inside REALM: INTERACT (old touch action button:
          cars + subway), mission orbs, EXIT, horse. */}
      <ControlsCore world="mega-city" accent="#ffd700" hideCharacterPicker={combat.combatOn}
        infoTitle="Ω MEGA CITY"
        info={(
          <p style={{ margin: '8px 0 0' }}>
            {isTouch
              ? 'Left stick walks/drives, swipe looks. INTERACT (inside REALM) for cars and subway. M orbs inside REALM start missions.'
              : 'WASD to walk or drive, drag to look — the camera eases back behind you. E enters cars and the subway. Start a mission with the M orbs inside REALM.'}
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
        <OrbButton accent="#ffd700" ariaLabel="Interact — enter / exit vehicle or subway"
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
        <GtaOrb label="EXIT" ariaLabel="Exit Mega City" onClick={() => router.push('/')} />
        {!(hud && hud.player && hud.player.inVehicle) && !(hud && hud.subway) && (
          <HorseOrbs horse={horse} accent="#f5b81e" />
        )}
      </ControlsCore>

      {/* UNIVERSAL ATTACK orb + combat set — on foot, above the
          touch action row. */}
      {/* Floor 162: pre-touch controlsBottom is 20, which put ATTACK at 96 — exactly on the Concourse master orb (96-152). On touch the lift already clears it. */}
      {!(hud && hud.player && hud.player.inVehicle) && (
        <AttackOrbCombat {...combatHudProps(combat, { bottom: Math.max(controlsBottom + 76, 162), right: 20 })} showJump={false} />
      )}

      {/* Subway riding overlay */}
      {subwayRide && (
        <div style={{
          position: 'absolute', bottom: `calc(${missionsBottom + 76}px + env(safe-area-inset-bottom))`, left: '50%', transform: 'translateX(-50%)',
          zIndex: 20, pointerEvents: 'none',
          background: 'rgba(8,10,16,0.88)', border: '1px solid rgba(255,204,51,0.4)',
          borderRadius: 12, padding: '14px 22px', textAlign: 'center', minWidth: 260,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <span style={{ color: '#ffd700', fontSize: 20, fontWeight: 900 }}>Ω</span>
            <span style={{ color: '#ffcc33', fontWeight: 800, fontSize: 15, letterSpacing: 2 }}>
              🚇 LINE ONE
            </span>
          </div>
          <div style={{ color: '#fff', fontSize: 17, fontWeight: 700, marginTop: 8 }}>
            {subwayRide.mode === 'dwell' && subwayRide.atStation
              ? subwayRide.atStation
              : `Next stop: ${subwayRide.nextStop || '—'}`}
          </div>
          <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginTop: 4 }}>
            {subwayRide.mode === 'dwell'
              ? (isTouch ? 'Doors open — tap INTERACT in REALM to step off' : 'Doors open — press E to step off')
              : 'Riding underground — sit tight'}
          </div>
        </div>
      )}

    </main>
  );
}
