// app/babel/page-gta.jsx — BABEL GTA: realistic tower district.
// Walk, drive, wanted system, missions. Vault door at the tower base
// routes to Miles' real vault page. New GTA experience, parallel to page.jsx.

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createGTAScene } from './gta-scene';
import { WantedStars, HealthBar, Minimap, Speedometer, MissionTracker,
  GtaOrb } from '@/lib/gta/hud';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
// UNIVERSAL TEMPLATE (Merlin, Dec 21 2026): Skyscraper/ControlsCore
// owns joystick, JUMP, INFO and the CHARACTER picker; this realm's
// own orbs (INTERACT, missions, TOWER, EXIT) live inside REALM.
// Old TouchControls stick/buttons, INFO/EXIT/TOWER orbs, info block
// and page CharacterPicker are deleted, never kept beside the core.
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useRadio } from '@/components/radio/RadioProvider';
// UNIVERSAL COMBAT (Merlin, Dec 15, 2026 19:43): ATTACK orb +
// Enyo COD buttons on foot, hooked to the equipped weapon;
// pedestrian + vehicle-ram damage live in the scene.
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';

export default function BabelGTAPage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const router = useRouter();
  const [hud, setHud] = useState(null);
  const [msg, setMsg] = useState('Welcome to BABEL. WASD to walk, E to enter cars. The vault door waits at the tower base.');
  const [missions, setMissions] = useState([]);
  const [isTouch, setIsTouch] = useState(false);
  const [vaultNear, setVaultNear] = useState(false);
  // Radio-aware bottom lift (Mega City pattern, Dec 12).
  const radio = useRadio();
  const touchLift = radio.minimized ? 88 : 136;
  const controlsBottom = isTouch ? touchLift : 20;
  const msgBottom = isTouch ? touchLift + 72 : 24;
  const missionsBottom = isTouch ? touchLift + 228 : 100;

  useEffect(() => {
    const touch = 'ontouchstart' in window;
    setIsTouch(touch);
    if (touch) {
      setMsg('Welcome to BABEL. Left stick to walk, swipe to look — INTERACT inside the REALM orb enters cars. The vault door waits at the tower base.');
    }
    document.title = 'BABEL — GTA';

    const scene = createGTAScene(canvasRef.current, {
      onEvent: (e) => {
        if (e.type === 'hud') {
          setHud(e);
          setVaultNear(!!e.vaultNear);
        } else if (e.type === 'enter_vehicle') {
          setMsg('You took the car. The cops noticed.');
        } else if (e.type === 'exit_vehicle') {
          setMsg('On foot.');
        } else if (e.type === 'pedestrian_hit') {
          setMsg(e.killed
            ? 'Pedestrian down. The cops noticed.'
            : e.ram ? `You hit a pedestrian (-${e.damage}).` : `Hit (-${e.damage}). The cops noticed.`);
        } else if (e.type === 'vault_enter') {
          router.push('/miles-vault');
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
        }
      },
    });
    sceneRef.current = scene;
    scene.start();
    setMissions(scene.getMissions());
    // Headless probe hook (test instrumentation only).
    try {
      window.__gtaWorld = {
        key: 'babel-gta', ready: true,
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
  }, [router]);

  const startMission = useCallback((id) => {
    sceneRef.current?.startMission(id);
  }, []);
  const combat = useCombatMode({
    realm: 'babel',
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
    key: 'babel-gta',
    route: '/babel/district',
    label: 'Babel District',
    base: () => { const s = sceneRef.current; return s ? s.getSpawn() : { x: 0, y: 0, z: 80, yaw: Math.PI, pitch: 0 }; },
    getPose: () => { const s = sceneRef.current; return s ? s.getPose() : { x: 0, y: 0, z: 80, yaw: Math.PI, pitch: 0 }; },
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
        <div style={{ color: '#d4a24e', fontWeight: 700, fontSize: 16 }}>${hud?.money || 0}</div>
      </div>

      {/* Minimap, right column below the INFO/REALM orbs */}
      <div style={{ position: 'absolute', top: 152, right: 16, zIndex: 10, pointerEvents: 'none' }}>
        {hud && (
          <Minimap
            player={hud.player}
            vehicles={hud.vehicles}
            cops={hud.cops}
            missionMarker={hud.missionMarker}
            worldSize={600}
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

      {/* Vault door prompt */}
      {vaultNear && !hud?.player?.inVehicle && (
        <div style={{
          position: 'absolute', bottom: `calc(${missionsBottom + 76}px + env(safe-area-inset-bottom))`, left: '50%',
          transform: 'translateX(-50%)', zIndex: 11, pointerEvents: 'none',
          background: 'rgba(20,16,8,0.85)', border: '1px solid rgba(212,162,78,0.5)',
          color: '#d4a24e', padding: '8px 14px', borderRadius: 8,
          fontSize: 14, fontWeight: 700, letterSpacing: 1, textAlign: 'center',
          boxShadow: '0 0 24px rgba(212,162,78,0.3)',
        }}>
          {isTouch ? '◆ Tap INTERACT in REALM to enter Miles\' vault' : '◆ Press E to enter Miles\' vault'}
        </div>
      )}

      {/* Message bar */}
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
          the scene walker, same pick the deleted page picker made;
          hideCharacterPicker keeps the old combat stand-down — the
          picker stood down in combat so the combat row owns its
          pixels). Realm orbs inside REALM: INTERACT (old touch
          action button: cars + vault), mission orbs, TOWER, EXIT. */}
      <ControlsCore world="babel-district" accent="#d4a24e"
        infoTitle="Ω BABEL"
        info={(
          <p style={{ margin: '8px 0 0' }}>
            {isTouch
              ? 'The tower district. Left stick walks/drives, swipe looks. INTERACT (inside REALM) for cars and the vault. M orbs inside REALM start missions.'
              : 'The tower district. WASD to walk or drive, drag to look — the camera eases back behind you. E enters cars and the vault door. Start a mission with the M orbs inside REALM.'}
          </p>
        )}
        hideCharacterPicker={combat.combatOn}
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
        <OrbButton accent="#d4a24e" ariaLabel="Interact — enter / exit vehicle or vault"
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
            accent={m.state === 'complete' ? '#4ade80' : '#d4a24e'}
            onClick={() => startMission(m.id)}
            style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }} />
        ))}
        <GtaOrb label="TOWER" sub="classic" ariaLabel="Classic tower view" accent="#d4a24e"
          onClick={() => router.push('/babel')} />
        <GtaOrb label="EXIT" ariaLabel="Exit Babel" accent="#d4a24e" onClick={() => router.push('/')} />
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
