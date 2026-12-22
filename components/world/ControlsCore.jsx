'use client';

// components/world/ControlsCore.jsx — the UNIVERSAL CONTROLS CORE,
// React half (Merlin, Nov 16 ~03:49; universal-controls round
// Dec 21 2026). ONE shared implementation for every 3D space; old
// per-realm controls are deleted, never kept beside the core.
//
// What the core renders (only the slots the world actually has):
//   · joystick FIXED bottom-left (shared WalkJoystick).
//   · right column BACKPACK / JUMP / FIRE, draggable via orb dock.
//   · AIM orb (Enyo ADS) when the world passes onAimStart/onAimEnd:
//     hold to aim — shoulder cam pulls in, look steadies, movement
//     slows (lib/world/camera-law.js + lib/enyo/aim.js scales).
//   · 1ST/3RD view toggle orb when onToggleView is passed
//     (camera-law: persistent look, camera-relative movement,
//     semi-transparent 3rd-person body, multitouch pointers).
//   · INFO orb, very top-right: opens the information overlay
//     (scrollable overflow, close/back orb). Shown on entry,
//     fades after 7 s (7-second law); INFO restores it until the
//     close orb is tapped. `info` is the realm's own information;
//     without it the overlay carries the universal controls text.
//   · REALM orb below INFO: the realm's own controls (children)
//     live INSIDE its panel, never loose over the game screen.
//     The panel starts open when children exist so nothing a
//     player needs vanishes; the orb collapses/expands it.
//   · CHARACTER orb, left column (left 14, top 254 — the
//     Skyscraper template spot): the shared CharacterPicker
//     (variant "orb", surface = this world, the same roster
//     everywhere). Picks report via onCharacterPick and the
//     olympus:character-pick window event { world, characterId }
//     (characterId may be null = profile default / native figure;
//     the picker also reports the current pick on mount, so hosts
//     hear the effective pick without polling). Exempt hosts
//     (hub / Mars 2 / board / AR / vehicle-only / Enyo ADS / god
//     orbit) pass hideCharacterPicker.
//   · HP pill + ORBS counter orb, top-left (merchant worlds).
//   · hint pill, top-centre, fades after 7 s.
//   · The overlay is FIXED to the viewport (fullscreen default
//     state), so conversion never depends on a stage wrapper.
//   · NO fullscreen orb and NO minimize orb — fullscreen is the
//     default universal state (UniversalRealmShell requests it on
//     the first gesture; stages are full-viewport). The old
//     fullscreen/onToggleFullscreen props are accepted and ignored
//     so unconverted callers keep compiling while they are swept.

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import WalkJoystick from '@/components/world/WalkJoystick';
import CharacterPicker from '@/components/characters/CharacterPicker';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useOrbDock } from '@/components/world/useOrbDock';
import {
  resolveControlsCore,
  rightColumnHomeSlots,
  visibleSlots,
  JOYSTICK_HOME,
  JOYSTICK_SIZE,
  ORB_SIZE,
  CONTROLS_HINT_FADE_MS,
  CONTROLS_HINT_FADE_OUT_MS,
} from '@/lib/world/controls-core';
import { UNIVERSAL_INFO_FADE_MS } from '@/lib/world/universal-controls';
import { GRAPPLE_EVENTS, GRAPPLE_ORB, grappleOrbTap, grappleStateAfter } from '@/lib/world/grapple';

// Streaming drones follow the user in every 3D world (Merlin,
// Dec 22 2026) — mounted here so every core realm gets them.
// Dynamic + ssr:false: the overlay's own small canvas (and three)
// never loads on pages that don't render the core, and exempt
// hosts opt out with hideStreamingDrones (Mars 2; the hub flies
// its world-space DroneSwarm instead).
const StreamingDronesOverlay = dynamic(
  () => import('@/components/drones/StreamingDronesOverlay'),
  { ssr: false, loading: () => null },
);

export default function ControlsCore({
  world,
  accent,
  onMove,
  onJump,
  onFire,
  onOpenBackpack,
  onOpenMerchant,
  hp,
  orbs,
  hint,
  info = undefined,
  infoTitle = undefined,
  onAimStart = undefined,
  onAimEnd = undefined,
  viewMode = undefined,
  onToggleView = undefined,
  onGrapple = undefined,
  onCharacterPick = undefined,
  hideCharacterPicker = false,
  hideStreamingDrones = false,
  columnBottom,
  joystickBg = undefined,
  topOffsetPx = 0,
  children,
}) {
  const config = resolveControlsCore({
    world,
    accent,
    showJoystick: typeof onMove === 'function',
    showJump: typeof onJump === 'function',
    showFire: typeof onFire === 'function',
    showBackpack: typeof onOpenBackpack === 'function',
    showHpOrbs: typeof onOpenMerchant === 'function',
    showHint: typeof hint === 'string' && hint.length > 0,
    columnBottom,
    hint,
    hp,
    orbs,
  });
  const dock = useOrbDock(config.world);
  const slots = visibleSlots(config);
  const home = rightColumnHomeSlots(config.columnBottom);
  const hasRealmControls = Boolean(children);

  // Hint pill: on screen for 7 s, fading over the last 500 ms.
  const [hintShown, setHintShown] = useState(!!config.hint);
  const [hintFading, setHintFading] = useState(false);
  useEffect(() => {
    if (!config.hint) return undefined;
    setHintShown(true);
    setHintFading(false);
    const t1 = setTimeout(() => setHintFading(true), CONTROLS_HINT_FADE_MS - CONTROLS_HINT_FADE_OUT_MS);
    const t2 = setTimeout(() => setHintShown(false), CONTROLS_HINT_FADE_MS);
    return () => { clearTimeout(t1); clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.hint]);

  // REALM controls panel (children inside the orb).
  const [realmOpen, setRealmOpen] = useState(false); // closed: realm controls live inside the orb

  // INFO overlay: shown on entry, fades after 7 s; INFO orb
  // restores it pinned until the close/back orb is tapped.
  const [infoOpen, setInfoOpen] = useState(Boolean(info)); // realm info shows on entry + 7s fade; generic info waits for the orb
  const infoTimerRef = useRef(null);
  useEffect(() => {
    infoTimerRef.current = setTimeout(() => setInfoOpen(false), UNIVERSAL_INFO_FADE_MS);
    return () => { if (infoTimerRef.current) clearTimeout(infoTimerRef.current); };
  }, []);
  const openInfo = () => {
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    setRealmOpen(false); // panels never stack over each other
    setInfoOpen(true);
  };
  const closeInfo = () => {
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    setInfoOpen(false);
  };


  // UNIVERSAL GRAPPLE (Merlin Dec 21 2026): persistent orb in
  // every 3D space. Tap arms, tap the scene throws (200 m, dual
  // tethers — lib/world/grapple.js), tap again releases. Hosts
  // adopt via onGrapple or the olympus:grapple-* window events.
  const [grappleState, setGrappleState] = useState({ armed: false, flying: false, pulling: false, altFlying: false, cooling: false });
  const grappleRef = useRef(grappleState);
  grappleRef.current = grappleState;
  const emitGrapple = (type, extra = {}) => {
    try {
      window.dispatchEvent(new CustomEvent(type, { detail: { world: config.world, ...extra } }));
    } catch { /* bus is a courtesy */ }
    if (typeof onGrapple === 'function') onGrapple(type, extra);
  };
  const tapGrapple = () => {
    const action = grappleOrbTap(grappleRef.current);
    if (action === 'cooldown') return;
    setGrappleState((s) => grappleStateAfter(s, action));
    if (action === 'arm') emitGrapple(GRAPPLE_EVENTS.arm);
    else if (action === 'disarm') emitGrapple(GRAPPLE_EVENTS.disarm);
    else if (action === 'release') {
      emitGrapple(GRAPPLE_EVENTS.release);
      setTimeout(() => setGrappleState((s) => ({ ...s, cooling: false })), 3000);
    }
  };
  // Armed: the next scene tap throws at that point. Orb/button
  // taps never throw; joystick drags never throw (tap = short,
  // near-still pointer, armed limits from the Earth 2 law).
  useEffect(() => {
    if (!grappleState.armed) return undefined;
    let down = null;
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId }; };
    const onUp = (e) => {
      if (!down || e.pointerId !== down.id) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const held = Date.now() - down.t;
      down = null;
      if (moved > 60 || held > 1500) return;
      if (e.target && e.target.closest && e.target.closest('button')) return;
      setGrappleState((s) => ({ ...s, armed: false, flying: true }));
      emitGrapple(GRAPPLE_EVENTS.fire, { clientX: e.clientX, clientY: e.clientY });
      // Host reports catch/pull via olympus:grapple-state; without
      // a host the throw settles back to idle after the reel-in.
      setTimeout(() => setGrappleState((s) => (s.pulling ? s : { ...s, flying: false, altFlying: false })), 4000);
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grappleState.armed]);
  // Host state reports keep the orb honest (flying/pulling/cooling).
  useEffect(() => {
    const onState = (e) => {
      const d = (e && e.detail) || {};
      if (d.world && d.world !== config.world) return;
      setGrappleState((s) => ({ ...s, ...d.state }));
    };
    window.addEventListener('olympus:grapple-state', onState);
    return () => window.removeEventListener('olympus:grapple-state', onState);
  }, [config.world]);

  // CHARACTER pick (universal template, Dec 21 2026): one roster,
  // every character realm. The picker resolves surface override >
  // profile character itself; the core only forwards the effective
  // pick — prop for wired hosts, window event for the rest.
  const handleCharacterPick = (characterId) => {
    try {
      window.dispatchEvent(new CustomEvent('olympus:character-pick', {
        detail: { world: config.world, characterId },
      }));
    } catch { /* bus is a courtesy */ }
    if (typeof onCharacterPick === 'function') onCharacterPick(characterId);
  };

  const showHpOrbs = config.showHpOrbs && (config.hp !== null || config.orbs !== null);

  // Announce on the house bus so the radio dock parks clear of the
  // joystick / right column (overlap bundle, Dec 15 2026).
  useEffect(() => {
    const announce = (visible) => {
      try {
        window.dispatchEvent(new CustomEvent('olympus:game-orbs', {
          detail: { visible, lift: 0, source: `controls:${config.world}` },
        }));
      } catch { /* bus is a courtesy */ }
    };
    announce(true);
    const t1 = setTimeout(() => announce(true), 600);
    const t2 = setTimeout(() => announce(true), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); announce(false); };
  }, [config.world]);

  return (
    <div aria-label="World controls"
      style={{ position: 'fixed', inset: 0, zIndex: 30, pointerEvents: 'none' }}>
      {/* Streaming drones — screen-space formation around the
          character, under every orb (zIndex 1), pointer-events
          none. Default ON in 3D core realms. */}
      {!hideStreamingDrones && <StreamingDronesOverlay />}

      {/* Joystick — FIXED bottom-left, never docked, never moves. */}
      {config.showJoystick && (
        <div style={{ position: 'absolute', left: JOYSTICK_HOME.left, bottom: `calc(${JOYSTICK_HOME.bottom}px + env(safe-area-inset-bottom))`, zIndex: 6, pointerEvents: 'auto' }}>
          <WalkJoystick onMove={onMove} size={JOYSTICK_SIZE} backgroundImage={joystickBg} />
        </div>
      )}

      {/* Right column, top-to-bottom BACKPACK / JUMP / FIRE. */}
      {slots.includes('backpack') && (
        <div {...dock.bind('backpack')} style={{ ...dock.styleFor('backpack', home.backpack), pointerEvents: 'auto' }}>
          <OrbButton fn="backpack" accent={config.accent} size={ORB_SIZE} ariaLabel="Open backpack"
            onClick={() => { if (!dock.tapGuard()) onOpenBackpack(); }}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎒</span>
            <OrbLabel>PACK</OrbLabel>
          </OrbButton>
        </div>
      )}
      {slots.includes('jump') && (
        <div {...dock.bind('jump', { onPointerDown: () => onJump() })} style={{ ...dock.styleFor('jump', home.jump), pointerEvents: 'auto' }}>
          <OrbButton fn="jump" accent={config.accent} size={ORB_SIZE} ariaLabel="Jump">
            <OrbLabel>JUMP</OrbLabel>
          </OrbButton>
        </div>
      )}
      {slots.includes('fire') && (
        <div {...dock.bind('fire', { onPointerDown: () => onFire() })} style={{ ...dock.styleFor('fire', home.fire), pointerEvents: 'auto' }}>
          <OrbButton fn="fire" accent={config.accent} size={ORB_SIZE} ariaLabel="Fire weapon">
            <OrbLabel>FIRE</OrbLabel>
          </OrbButton>
        </div>
      )}

      {/* AIM orb (Enyo ADS): hold to aim. Own pointer — multitouch
          with joystick/FIRE/look, never cancels them. */}
      {typeof onAimStart === 'function' && (
        <OrbButton accent={config.accent} size={ORB_SIZE} ariaLabel="Hold to aim (ADS)"
          onPointerDown={() => onAimStart()}
          onPointerUp={() => { if (onAimEnd) onAimEnd(); }}
          onPointerLeave={() => { if (onAimEnd) onAimEnd(); }}
          onPointerCancel={() => { if (onAimEnd) onAimEnd(); }}
          style={{ position: 'absolute', right: 98, bottom: 96, zIndex: 9, pointerEvents: 'auto' }}>
          <OrbLabel>AIM</OrbLabel>
        </OrbButton>
      )}

      {/* CHARACTER orb — left column, the Skyscraper template spot
          (left 14, top 254). Clear of the top-left stats (bottom
          <= 62), the fixed joystick (top edge H-138: 522 at 660 px
          tall, 706 at 844), and the right-side INFO/REALM orbs.
          pointerEvents auto: the overlay itself is none. */}
      {!hideCharacterPicker && (
        <CharacterPicker
          surface={config.world}
          accent={config.accent}
          variant="orb"
          onPick={handleCharacterPick}
          style={{ left: 14, top: 254 + topOffsetPx, zIndex: 9, pointerEvents: 'auto' }}
        />
      )}

      {/* HP pill + ORBS counter orb, top-left. */}
      {showHpOrbs && (
        <div style={{ position: 'absolute', left: 14, top: 14, zIndex: 8, display: 'flex', gap: 8, alignItems: 'center', pointerEvents: 'auto' }}>
          {config.hp !== null && (
            <span role="status" aria-label={`Health ${config.hp}`}
              style={{ background: 'rgba(0,0,0,0.55)', border: `2px solid ${config.accent}`, borderRadius: 999, padding: '6px 12px', fontSize: 12, fontWeight: 800, letterSpacing: 1, color: config.accent, whiteSpace: 'nowrap' }}>
              ♥ {config.hp}
            </span>
          )}
          {config.orbs !== null && (
            <OrbButton accent={config.accent} size={48} ariaLabel={`Elemental orbs: ${config.orbs}. Open merchant for upgrades`}
              onClick={onOpenMerchant}>
              <span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1 }}>◆ {config.orbs}</span>
              <OrbLabel>ORBS</OrbLabel>
            </OrbButton>
          )}
        </div>
      )}

      {/* INFO orb — very top-right, where the deleted FULL orb sat.
          Fullscreen is the default state; information owns the corner. */}
      <OrbButton fn="info" accent={config.accent} active={infoOpen}
        ariaLabel="Realm information" aria-pressed={infoOpen}
        onClick={() => (infoOpen ? closeInfo() : openInfo())}
        style={{ position: 'absolute', right: 14, top: 14 + topOffsetPx, zIndex: 10, pointerEvents: 'auto' }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>

      {/* REALM orb — right column below PACK/ATTACK (118/186),
          clear of INFO, the stats panel and the INFO overlay.
          This realm's own controls live inside it. */}
      {hasRealmControls && (
        <OrbButton accent={config.accent} active={realmOpen}
          ariaLabel="Realm controls" aria-pressed={realmOpen}
          onClick={() => { setInfoOpen(false); setRealmOpen((v) => !v); }}
          style={{ position: 'absolute', right: 14, top: 254 + topOffsetPx, zIndex: 10, pointerEvents: 'auto' }}>
          <OrbLabel>REALM</OrbLabel>
        </OrbButton>
      )}
      {hasRealmControls && realmOpen && (
        <div aria-label="Realm controls panel"
          style={{
            position: 'absolute', right: 80, top: 254 + topOffsetPx, zIndex: 9,
            display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center',
            maxHeight: 'calc(100dvh - 220px)', overflowY: 'auto', overflowX: 'hidden',
            padding: 4, pointerEvents: 'auto',
          }}>
          {children}
        </div>
      )}

      {/* GRAPPLE orb — universal, persistent in every 3D space.
          Inner column above the view toggle, left of SWAP. */}
      <OrbButton accent={config.accent} size={GRAPPLE_ORB.size}
        active={grappleState.armed || grappleState.flying || grappleState.pulling}
        ariaLabel={grappleState.armed ? 'Grapple armed — tap the scene to throw, tap again to stand down' : 'Arm grapple (200 metre reach)'}
        aria-pressed={grappleState.armed}
        onClick={tapGrapple}
        style={{ position: 'absolute', right: GRAPPLE_ORB.right, bottom: GRAPPLE_ORB.bottom, zIndex: 9, pointerEvents: 'auto' }}>
        <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>🪝</span>
        <OrbLabel>{grappleState.armed ? 'ARMED' : 'GRAPPLE'}</OrbLabel>
      </OrbButton>

      {/* View toggle orb (camera law): third <-> first person. */}
      {typeof onToggleView === 'function' && (
        <OrbButton accent={config.accent} size={ORB_SIZE}
          ariaLabel={viewMode === 'first' ? 'Switch to third person view' : 'Switch to first person view'}
          aria-pressed={viewMode === 'first'}
          onClick={onToggleView}
          style={{ position: 'absolute', right: 98, bottom: 180, zIndex: 9, pointerEvents: 'auto' }}>
          <OrbLabel>{viewMode === 'first' ? '3RD' : '1ST'}</OrbLabel>
        </OrbButton>
      )}

      {/* INFO overlay — scrollable, close/back orb, 7 s fade law. */}
      {infoOpen && (
        <section aria-label="Realm information"
          style={{
            // Between the orb columns: clear of MESSAGE/DIRECTORY/
            // CHARACTER (left 14..70) and INFO/PACK (right column).
            position: 'absolute', left: 84, top: 118 + topOffsetPx, zIndex: 11,
            width: 'min(320px, calc(100% - 180px))',
            maxHeight: 'calc(100dvh - 240px)', overflowY: 'auto',
            background: 'rgba(2,12,20,0.92)', border: `1px solid ${config.accent}`,
            borderRadius: 14, padding: '12px 14px', fontSize: 13, lineHeight: 1.55,
            color: '#eef2f6', pointerEvents: 'auto',
          }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <strong style={{ color: config.accent, letterSpacing: 1 }}>
              {infoTitle || config.world.replace(/-/g, ' ').toUpperCase()}
            </strong>
            <OrbButton accent={config.accent} size={44} ariaLabel="Close information" onClick={closeInfo}>
              <OrbLabel>BACK</OrbLabel>
            </OrbButton>
          </div>
          {info || (
            <p style={{ margin: '8px 0 0' }}>
              Joystick moves true to your view; swipe to look — the camera stays
              where you put it. {config.hint ? `${config.hint}. ` : ''}
              Realm controls live inside the REALM orb; stats minimize to their orb.
            </p>
          )}
        </section>
      )}

      {/* Hint pill — fades after 7 seconds. */}
      {config.hint && hintShown && !infoOpen && (
        <div role="status"
          style={{
            // Below the top-centre stats panel, between the columns.
            position: 'absolute', left: '50%', top: 118 + topOffsetPx, transform: 'translateX(-50%)',
            zIndex: 8, maxWidth: 'calc(100% - 180px)', textAlign: 'center',
            background: 'rgba(0,0,0,0.65)', border: `1px solid ${config.accent}`,
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5,
            color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            opacity: hintFading ? 0 : 1, transition: 'opacity 500ms ease',
            pointerEvents: 'none',
          }}>
          {config.hint}
        </div>
      )}
    </div>
  );
}
