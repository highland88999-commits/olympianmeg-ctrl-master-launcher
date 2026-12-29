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
//   · NO fullscreen orb — fullscreen is the default universal
//     state (UniversalRealmShell requests it on the first
//     gesture; stages are full-viewport). The old
//     fullscreen/onToggleFullscreen props are accepted and ignored
//     so unconverted callers keep compiling while they are swept.
//   · ORIENTATION (Merlin Dec 27 2026): every slot rect comes from
//     controlsLayout (lib/world/controls-core.js) — portrait keeps
//     the proven spots, compact/landscape re-stacks smaller with
//     no overlap, and the same rects are the orb dock's
//     exclusions so dragged orbs never park on another control.
//   · INFO overlay MIN orb (Merlin Dec 27 2026): minimize once
//     and it never auto-loads again for that user (per-user
//     Supabase overlay_prefs, device until that SQL runs —
//     lib/world/overlay-prefs.js). INFO still opens it by hand.
//   · THANOS SNAP (Merlin Dec 27 2026): when the traveller is
//     Thanos the SNAP orb rides in every realm (universal host,
//     registry contract in lib/combat/thanos-snap.js). Hosts with
//     a bespoke snap (Skyscraper) pass hideThanosSnap.

import { useEffect, useMemo, useRef, useState } from 'react';
import WalkJoystick from '@/components/world/WalkJoystick';
import CharacterPicker from '@/components/characters/CharacterPicker';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useOrbDock } from '@/components/world/useOrbDock';
import {
  resolveControlsCore,
  visibleSlots,
  controlsLayout,
  controlsDockExclusions,
  CONTROLS_HINT_FADE_MS,
  CONTROLS_HINT_FADE_OUT_MS,
} from '@/lib/world/controls-core';
import { UniversalThanosSnap } from '@/components/combat/ThanosSnap';
import { isThanosCharacter } from '@/lib/combat/thanos-snap';
import { resolveSurfaceCharacterId } from '@/lib/characters/embodiment';
import {
  deviceMinimized, loadOverlayMinimized, saveOverlayMinimized,
} from '@/lib/world/overlay-prefs';
import { UNIVERSAL_INFO_FADE_MS } from '@/lib/world/universal-controls';
import { GRAPPLE_EVENTS, grappleOrbTap, grappleStateAfter } from '@/lib/world/grapple';

// Streaming drones follow the CHARACTER in world space (Merlin,
// Dec 23 2026: "They should follow the users character, not the
// user") — so they are NOT mounted here. Each host scene anchors
// the swarm to its character inside the world
// (components/drones/CharacterDroneSwarm.jsx for R3F hosts,
// lib/drones/character-drone-swarm-three.js for vanilla-three
// hosts; the hub flies its DroneSwarm). The old screen-space
// overlay is deleted. hideStreamingDrones stays accepted for
// callers that pass it (Mars 2) and is inert.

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
  hideThanosSnap = false,
  hideStreamingDrones = false,
  columnBottom,
  fireLabel = 'FIRE',
  joystickBg = undefined,
  topOffsetPx = 0,
  children,
}) {
  void hideStreamingDrones; // inert: drones live in host scenes now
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
  const slots = visibleSlots(config);
  const hasRealmControls = Boolean(children);

  // Orientation-adaptable layout: measure the viewport, re-measure
  // on resize/rotation. SSR/first paint uses the portrait phone
  // default; the mount effect corrects before a finger lands.
  const [viewport, setViewport] = useState({ width: 390, height: 844 });
  useEffect(() => {
    const measure = () => setViewport({
      width: window.innerWidth, height: window.innerHeight,
    });
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    const vv = window.visualViewport;
    if (vv) vv.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      if (vv) vv.removeEventListener('resize', measure);
    };
  }, []);
  const layout = useMemo(() => controlsLayout({
    width: viewport.width, height: viewport.height,
    topOffsetPx, columnBottom: config.columnBottom,
  }), [viewport.width, viewport.height, topOffsetPx, config.columnBottom]);
  const R = layout.rects;
  const home = layout.home;
  const dockOptions = useMemo(() => ({
    stageSize: { w: layout.width, h: layout.height },
    exclusions: controlsDockExclusions(layout),
  }), [layout]);
  const dock = useOrbDock(config.world, {
    backpack: layout.orbSize, fire: layout.orbSize, jump: layout.orbSize,
  }, dockOptions);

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
  // MIN orb (Merlin Dec 27 2026): once minimized it never
  // auto-loads again for that user. The device copy seeds the
  // first paint (no flash-open), the per-user cloud copy
  // reconciles on mount; a hand-open un-minimizes.
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoMinimized, setInfoMinimized] = useState(() => deviceMinimized());
  const [overlayNote, setOverlayNote] = useState(null);
  const infoTouchedRef = useRef(false);
  const infoTimerRef = useRef(null);
  useEffect(() => {
    let live = true;
    loadOverlayMinimized().then(({ minimized, note }) => {
      if (!live || infoTouchedRef.current) return;
      setInfoMinimized(minimized);
      if (note) setOverlayNote(note);
      if (info && !minimized) {
        setInfoOpen(true);
        infoTimerRef.current = setTimeout(
          () => setInfoOpen(false), UNIVERSAL_INFO_FADE_MS);
      }
    }).catch(() => {
      if (live && info && !deviceMinimized()) {
        setInfoOpen(true);
        infoTimerRef.current = setTimeout(
          () => setInfoOpen(false), UNIVERSAL_INFO_FADE_MS);
      }
    });
    return () => {
      live = false;
      if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openInfo = () => {
    infoTouchedRef.current = true;
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    setRealmOpen(false); // panels never stack over each other
    if (infoMinimized) {
      setInfoMinimized(false);
      saveOverlayMinimized(false)
        .then((r) => { if (r && r.note) setOverlayNote(r.note); })
        .catch(() => {});
    }
    setInfoOpen(true);
  };
  const closeInfo = () => {
    infoTouchedRef.current = true;
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    setInfoOpen(false);
  };
  const minimizeInfo = () => {
    infoTouchedRef.current = true;
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    setInfoOpen(false);
    setInfoMinimized(true);
    saveOverlayMinimized(true)
      .then((r) => { if (r && r.note) setOverlayNote(r.note); })
      .catch(() => {});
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
  const [pickId, setPickId] = useState(null);
  useEffect(() => {
    // SNAP persists across realms with Thanos (Merlin Dec 27 2026):
    // the travelling/profile pick is re-read on entry, on storage
    // change, and on refocus — entering any realm as Thanos shows
    // the orb with no re-pick. A pick made in ANY realm travels.
    const reread = () => {
      try { setPickId(resolveSurfaceCharacterId(config.world)); } catch { /* native figure */ }
    };
    reread();
    const onPick = (e) => {
      const d = (e && e.detail) || {};
      if ('characterId' in d) setPickId(d.characterId || null);
      else reread();
    };
    window.addEventListener('olympus:character-pick', onPick);
    window.addEventListener('storage', reread);
    window.addEventListener('focus', reread);
    document.addEventListener('visibilitychange', reread);
    return () => {
      window.removeEventListener('olympus:character-pick', onPick);
      window.removeEventListener('storage', reread);
      window.removeEventListener('focus', reread);
      document.removeEventListener('visibilitychange', reread);
    };
  }, [config.world]);
  const isThanos = !hideThanosSnap && isThanosCharacter(pickId);

  const handleCharacterPick = (characterId) => {
    setPickId(characterId || null);
    try {
      window.dispatchEvent(new CustomEvent('olympus:character-pick', {
        detail: { world: config.world, characterId },
      }));
    } catch { /* bus is a courtesy */ }
    if (typeof onCharacterPick === 'function') onCharacterPick(characterId);
  };

  const showHpOrbs = config.showHpOrbs && (config.hp !== null || config.orbs !== null);

  // Announce presence so UniversalRealmShell does not mount a
  // second SNAP orb in realms the core already covers.
  useEffect(() => {
    try {
      window.__olympusControlsCore = config.world;
      window.dispatchEvent(new CustomEvent('olympus:controls-core', {
        detail: { world: config.world },
      }));
    } catch { /* bus is a courtesy */ }
    return () => {
      try {
        if (window.__olympusControlsCore === config.world) {
          delete window.__olympusControlsCore;
        }
      } catch { /* ignore */ }
    };
  }, [config.world]);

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
      {/* Joystick — FIXED bottom-left, never docked, never moves. */}
      {config.showJoystick && (
        <div style={{ position: 'absolute', left: R.joystick.x, bottom: `calc(${layout.height - R.joystick.y - R.joystick.h}px + env(safe-area-inset-bottom))`, zIndex: 6, pointerEvents: 'auto' }}>
          <WalkJoystick onMove={onMove} size={layout.joystickSize} backgroundImage={joystickBg} />
        </div>
      )}

      {/* Right column, top-to-bottom BACKPACK / JUMP / FIRE. */}
      {slots.includes('backpack') && (
        <div {...dock.bind('backpack')} style={{ ...dock.styleFor('backpack', home.backpack), pointerEvents: 'auto' }}>
          <OrbButton fn="backpack" accent={config.accent} size={layout.orbSize} ariaLabel="Open backpack"
            onClick={() => { if (!dock.tapGuard()) onOpenBackpack(); }}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎒</span>
            <OrbLabel>PACK</OrbLabel>
          </OrbButton>
        </div>
      )}
      {slots.includes('jump') && (
        <div {...dock.bind('jump', { onPointerDown: () => onJump() })} style={{ ...dock.styleFor('jump', home.jump), pointerEvents: 'auto' }}>
          <OrbButton fn="jump" accent={config.accent} size={layout.orbSize} ariaLabel="Jump">
            <OrbLabel>JUMP</OrbLabel>
          </OrbButton>
        </div>
      )}
      {slots.includes('fire') && (
        <div {...dock.bind('fire', { onPointerDown: () => onFire() })} style={{ ...dock.styleFor('fire', home.fire), pointerEvents: 'auto' }}>
          <OrbButton fn="fire" accent={config.accent} size={layout.orbSize} ariaLabel={fireLabel === 'ATTACK' ? 'Attack' : 'Fire weapon'}>
            <OrbLabel>{fireLabel}</OrbLabel>
          </OrbButton>
        </div>
      )}

      {/* AIM orb (Enyo ADS): hold to aim. Own pointer — multitouch
          with joystick/FIRE/look, never cancels them. */}
      {typeof onAimStart === 'function' && (
        <OrbButton accent={config.accent} size={layout.orbSize} ariaLabel="Hold to aim (ADS)"
          onPointerDown={() => onAimStart()}
          onPointerUp={() => { if (onAimEnd) onAimEnd(); }}
          onPointerLeave={() => { if (onAimEnd) onAimEnd(); }}
          onPointerCancel={() => { if (onAimEnd) onAimEnd(); }}
          style={{ position: 'absolute', left: R.aim.x, top: R.aim.y, zIndex: 9, pointerEvents: 'auto' }}>
          <OrbLabel>AIM</OrbLabel>
        </OrbButton>
      )}

      {/* CHARACTER orb — left column, the Skyscraper template spot
          in portrait (left 14, top 254); compact/landscape it
          re-stacks under the HP pill, clear of the joystick.
          pointerEvents auto: the overlay itself is none. */}
      {!hideCharacterPicker && (
        <CharacterPicker
          surface={config.world}
          accent={config.accent}
          variant="orb"
          orbSize={layout.orbSize}
          onPick={handleCharacterPick}
          style={{ left: R.character.x, top: R.character.y, zIndex: 9, pointerEvents: 'auto' }}
          panelStyle={{
            left: R.infoPanel.x, top: R.infoPanel.y,
            width: R.infoPanel.w, maxHeight: R.infoPanel.h,
            transform: 'none',
          }}
        />
      )}

      {/* HP pill + ORBS counter orb, top-left. */}
      {showHpOrbs && (
        <div style={{ position: 'absolute', left: R.hpOrbs.x, top: R.hpOrbs.y, zIndex: 8, display: 'flex', gap: 8, alignItems: 'center', pointerEvents: 'auto' }}>
          {config.hp !== null && (
            <span role="status" aria-label={`Health ${config.hp}`}
              style={{ background: 'rgba(0,0,0,0.55)', border: `2px solid ${config.accent}`, borderRadius: 999, padding: '6px 12px', fontSize: 12, fontWeight: 800, letterSpacing: 1, color: config.accent, whiteSpace: 'nowrap' }}>
              ♥ {config.hp}
            </span>
          )}
          {config.orbs !== null && (
            <OrbButton accent={config.accent} size={Math.min(48, layout.orbSize)} ariaLabel={`Elemental orbs: ${config.orbs}. Open merchant for upgrades`}
              onClick={onOpenMerchant}>
              <span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1 }}>◆ {config.orbs}</span>
              <OrbLabel>ORBS</OrbLabel>
            </OrbButton>
          )}
        </div>
      )}

      {/* INFO orb — very top-right, where the deleted FULL orb sat.
          Fullscreen is the default state; information owns the corner. */}
      <OrbButton fn="info" accent={config.accent} size={layout.orbSize} active={infoOpen}
        ariaLabel={infoMinimized
          ? 'Realm information (overlay minimized — tap to bring it back)'
          : 'Realm information'} aria-pressed={infoOpen}
        onClick={() => (infoOpen ? closeInfo() : openInfo())}
        style={{ position: 'absolute', left: R.info.x, top: R.info.y, zIndex: 10, pointerEvents: 'auto' }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>

      {/* REALM orb — portrait: right column at the template spot;
          compact: directly under INFO. Clear of PACK/FIRE/JUMP in
          both. This realm's own controls live inside it. */}
      {hasRealmControls && (
        <OrbButton accent={config.accent} size={layout.orbSize} active={realmOpen}
          ariaLabel="Realm controls" aria-pressed={realmOpen}
          onClick={() => { setInfoOpen(false); setRealmOpen((v) => !v); }}
          style={{ position: 'absolute', left: R.realm.x, top: R.realm.y, zIndex: 10, pointerEvents: 'auto' }}>
          <OrbLabel>REALM</OrbLabel>
        </OrbButton>
      )}
      {hasRealmControls && realmOpen && (
        <div aria-label="Realm controls panel"
          style={{
            // Shrink-wrap the children inside the layout rect,
            // right-anchored so the panel grows LEFT from the
            // inner column: a two-orb row (OFF + GRID, 132)
            // fits whole, a single orb covers no extra scene.
            // maxWidth is the rect — never over a column, and
            // host rows wrap inside it instead of clipping
            // (Merlin Dec 29: both orbs cut in half at 72).
            position: 'absolute', top: R.realmPanel.y,
            right: layout.width - (R.realmPanel.x + R.realmPanel.w),
            width: 'max-content', maxWidth: R.realmPanel.w, zIndex: 9,
            display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center',
            maxHeight: R.realmPanel.h, overflowY: 'auto', overflowX: 'hidden',
            padding: 4, pointerEvents: 'auto', boxSizing: 'border-box',
          }}>
          {children}
        </div>
      )}

      {/* GRAPPLE orb — universal, persistent in every 3D space.
          Inner column above the view toggle, left of SWAP. */}
      <OrbButton accent={config.accent} size={layout.orbSize}
        active={grappleState.armed || grappleState.flying || grappleState.pulling}
        ariaLabel={grappleState.armed ? 'Grapple armed — tap the scene to throw, tap again to stand down' : 'Arm grapple (200 metre reach)'}
        aria-pressed={grappleState.armed}
        onClick={tapGrapple}
        style={{ position: 'absolute', left: R.grapple.x, top: R.grapple.y, zIndex: 9, pointerEvents: 'auto' }}>
        <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>🪝</span>
        <OrbLabel>{grappleState.armed ? 'ARMED' : 'GRAPPLE'}</OrbLabel>
      </OrbButton>

      {/* View toggle orb (camera law): third <-> first person. */}
      {typeof onToggleView === 'function' && (
        <OrbButton accent={config.accent} size={layout.orbSize}
          ariaLabel={viewMode === 'first' ? 'Switch to third person view' : 'Switch to first person view'}
          aria-pressed={viewMode === 'first'}
          onClick={onToggleView}
          style={{ position: 'absolute', left: R.view.x, top: R.view.y, zIndex: 9, pointerEvents: 'auto' }}>
          <OrbLabel>{viewMode === 'first' ? '3RD' : '1ST'}</OrbLabel>
        </OrbButton>
      )}

      {/* INFO overlay — scrollable, close/back orb, 7 s fade law. */}
      {infoOpen && (
        <section aria-label="Realm information"
          style={{
            // Between the orb columns in both orientations;
            // scrolls inside its layout rect, never over a control.
            position: 'absolute', left: R.infoPanel.x, top: R.infoPanel.y, zIndex: 11,
            width: R.infoPanel.w, boxSizing: 'border-box',
            maxHeight: R.infoPanel.h, overflowY: 'auto',
            background: 'rgba(2,12,20,0.92)', border: `1px solid ${config.accent}`,
            borderRadius: 14, padding: '12px 14px', fontSize: 13, lineHeight: 1.55,
            color: '#eef2f6', pointerEvents: 'auto',
          }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <strong style={{ color: config.accent, letterSpacing: 1 }}>
              {infoTitle || config.world.replace(/-/g, ' ').toUpperCase()}
            </strong>
            <span style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
              <OrbButton accent={config.accent} size={44}
                ariaLabel="Minimize information overlay — it will not load again until you open it with the INFO orb"
                onClick={minimizeInfo}>
                <OrbLabel>MIN</OrbLabel>
              </OrbButton>
              <OrbButton accent={config.accent} size={44} ariaLabel="Close information" onClick={closeInfo}>
                <OrbLabel>BACK</OrbLabel>
              </OrbButton>
            </span>
          </div>
          {info || (
            <p style={{ margin: '8px 0 0' }}>
              Joystick moves true to your view; swipe to look — the camera stays
              where you put it. {config.hint ? `${config.hint}. ` : ''}
              Realm controls live inside the REALM orb; stats minimize to their orb.
            </p>
          )}
          {overlayNote && (
            <p style={{ margin: '8px 0 0', fontSize: 11, opacity: 0.75 }}>{overlayNote}</p>
          )}
        </section>
      )}

      {/* Hint pill — fades after 7 seconds. */}
      {config.hint && hintShown && !infoOpen && R.hint.w > 0 && (
        <div role="status"
          style={{
            // Between the columns in both orientations.
            position: 'absolute', left: R.hint.x, top: R.hint.y,
            zIndex: 8, width: R.hint.w, boxSizing: 'border-box', textAlign: 'center',
            background: 'rgba(0,0,0,0.65)', border: `1px solid ${config.accent}`,
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5,
            color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            opacity: hintFading ? 0 : 1, transition: 'opacity 500ms ease',
            pointerEvents: 'none',
          }}>
          {config.hint}
        </div>
      )}

      {/* THANOS SNAP — every realm (Merlin Dec 27 2026). Hides
          while a panel is open so panels never stack over it. */}
      {isThanos && !infoOpen && !realmOpen && (
        <UniversalThanosSnap
          world={config.world}
          size={R.snap.w}
          style={{ left: R.snap.x, top: R.snap.y }}
          toastStyle={{ left: R.snapToast.x, top: R.snapToast.y, width: R.snapToast.w, boxSizing: 'border-box' }}
        />
      )}
    </div>
  );
}
