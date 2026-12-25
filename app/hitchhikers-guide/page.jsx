// Hitchhiker's Guide — a black-hole multiverse toy, evolved to match
// the Interceptor (Merlin, Dec 25 2026). Port of
// highland88999-commits/Hitchhikers-Guide-to-the-Vortex. Tap to launch
// objects (Marble up to Star) into the singularity; hold the button to
// cycle the launch ladder. The Dart Interceptor — green #00ff88,
// fastest thing in the sky — patrols the field and deflects bodies
// into safe orbits before the hole takes them. The Reverse orb flips
// gravity: the hole pushes everything out and consumes nothing until
// gravity is restored. It is also a digital photocopier (Merlin,
// Dec 25 2026): one original becomes a batch of copies - faithful
// for preservation, mirror/spectrum variants for remix, swarm for
// distribution - each stamped with its provenance, field capped,
// manifest saveable. three.js 3D view over pure orbital physics,
// zero network calls.
"use client";

import { useEffect, useRef, useState } from 'react';
import {
  TIERS,
  createWorld,
  spawnBody,
  stepWorld,
  tierForHoldTime,
  chargeFill,
  toggleGravity,
  HOLD_THRESHOLD_MS,
} from './singularity.js';
import { createHoleScene } from './hole3d.js';
import {
  modeById,
  nextBatch,
  nextMode,
  makeCopies,
  MAX_FIELD_BODIES,
  buildCopyManifest,
} from './photocopier.js';
import {
  INTERCEPTOR_GREEN,
  INTERCEPTOR_TAGLINE,
  createInterceptor,
  stepInterceptor,
} from './interceptor.js';

// Catalog wraps (Dec 20 pack), mirrored in every edge: background
// plate behind the scene, letter wrap filling the title, orb faces
// on every control, panel wrap on the readout plate.
const WRAP = {
  background: '/textures/worlds-seasonal-play/hitchhikers-guide-background.jpg',
  letter: '/textures/worlds-seasonal-play/hitchhikers-guide-letter.jpg',
  orbs: '/textures/worlds-seasonal-play/hitchhikers-guide-orbs.jpg',
  panel: '/textures/worlds-seasonal-play/hitchhikers-guide-panel.jpg',
};
const wrapPlate = (file, tint) => ({
  backgroundImage: `linear-gradient(rgba(2,6,12,${tint}),rgba(2,6,12,${tint})),url(${file})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});
const wrapText = (file) => ({
  backgroundImage: `url(${file})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});

// Plain circle orbs only (orb law): every control is a circle
// wearing the orb-face wrap, label inside, accent ring.
function Orb({ label, accent, size = 76, active = false, onClick, children, style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active || undefined}
      className="rounded-full font-bold tracking-widest uppercase active:scale-95 touch-none flex flex-col items-center justify-center gap-0.5"
      style={{
        width: size,
        height: size,
        flex: 'none',
        border: `2px solid ${accent}`,
        color: accent,
        fontSize: size >= 90 ? 13 : 10,
        boxShadow: active ? `0 0 22px ${accent}` : `0 0 10px rgba(0,0,0,0.6)`,
        ...wrapPlate(WRAP.orbs, active ? 0.35 : 0.62),
        ...style,
      }}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export default function HitchhikersGuidePage() {
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const shipRef = useRef(null);
  const slabImageRef = useRef(null); // uploaded image drawn on the Data Slab tier
  const [lockedTier, setLockedTier] = useState(0);
  const [charge, setCharge] = useState(0);
  const [holding, setHolding] = useState(false);
  const [counts, setCounts] = useState({ launched: 0, consumed: 0, rescued: 0, bodies: 0 });
  const [intercepting, setIntercepting] = useState(true);
  const [gravityReversed, setGravityReversed] = useState(false);
  const [copyBatch, setCopyBatch] = useState(12);
  const [copyMode, setCopyMode] = useState('faithful');
  const [copyStatus, setCopyStatus] = useState(null); // {made, refused, generation}
  const lastManifestRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pressRef = useRef({ active: false, start: 0 });
  const interceptingRef = useRef(true);
  const gravityReversedRef = useRef(false);

  const tier = TIERS[lockedTier];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // 3D scene setup + frame loop. Physics stays pure in
  // singularity.js + interceptor.js; the view is hole3d.js.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hole3d = createHoleScene(canvas, { reducedMotion });
    let raf = 0;
    let last = performance.now();

    function resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      hole3d.resize(w, h);
      worldRef.current = createWorld(w, h);
      // a resize rebuilds the world; reversed gravity survives it
      worldRef.current.gravitySign = gravityReversedRef.current ? -1 : 1;
      shipRef.current = createInterceptor(w, h);
      shipRef.current.active = interceptingRef.current;
    }
    resize();
    window.addEventListener('resize', resize);

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const world = worldRef.current;
      if (!world) return;
      stepWorld(world, reducedMotion ? 0 : dt);
      const ship = shipRef.current;
      if (ship) {
        ship.active = interceptingRef.current;
        stepInterceptor(world, ship, reducedMotion ? 0 : dt);
      }
      hole3d.sync(world, slabImageRef.current, ship);
      hole3d.render(reducedMotion ? 0 : dt);

      const rescued = ship ? ship.rescued : 0;
      setCounts((c) =>
        c.launched === world.launched && c.consumed === world.consumed && c.rescued === rescued && c.bodies === world.bodies.length
          ? c
          : { launched: world.launched, consumed: world.consumed, rescued, bodies: world.bodies.length }
      );
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      hole3d.dispose();
    };
  }, [reducedMotion]);

  // Hold-to-cycle + tap-to-launch on the big orb.
  function onPressStart(e) {
    if (e.cancelable) e.preventDefault();
    pressRef.current = { active: true, start: performance.now() };
    setHolding(true);
  }
  function onPressEnd(e) {
    if (e.cancelable) e.preventDefault();
    const { active, start } = pressRef.current;
    if (!active) return;
    pressRef.current = { active: false, start: 0 };
    setHolding(false);
    setCharge(0);
    const heldMs = performance.now() - start;
    if (heldMs < HOLD_THRESHOLD_MS && worldRef.current) {
      spawnBody(worldRef.current, lockedTier);
    }
  }

  // While held, advance the locked tier at the cycle rate.
  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => {
      const heldMs = performance.now() - pressRef.current.start;
      const next = tierForHoldTime(heldMs);
      setCharge(chargeFill(heldMs));
      if (next !== null) {
        setLockedTier((cur) => (cur === next ? cur : next));
      }
    }, 60);
    return () => clearInterval(id);
  }, [holding]);

  function onPickMedia(e) {
    const file = e.target.files && e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file); // local object URL only, no network
    const img = new Image();
    img.onload = () => {
      slabImageRef.current = img;
      setLockedTier(TIERS.length - 1); // jump to the Data Slab tier
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  }

  function clearField() {
    if (worldRef.current) {
      worldRef.current.bodies = [];
      worldRef.current.flashes = [];
    }
    if (shipRef.current) shipRef.current.target = null;
  }

  function toggleInterceptor() {
    setIntercepting((v) => {
      interceptingRef.current = !v;
      return !v;
    });
  }

  // The photocopier: copy the locked tier (the injected image's
  // Data Slab when media is in) into a batch of provenance-stamped
  // copies on safe ring orbits. Overflow is refused honestly.
  function runPhotocopier() {
    const world = worldRef.current;
    if (!world) return;
    const run = makeCopies(world, { tierIndex: lockedTier, batch: copyBatch, modeId: copyMode });
    lastManifestRef.current = buildCopyManifest({
      originalName: tier.name,
      batch: copyBatch,
      modeId: copyMode,
      made: run.made,
      refused: run.refused,
      generation: run.generation,
      at: new Date().toISOString(),
    });
    setCopyStatus({ made: run.made, refused: run.refused, generation: run.generation });
  }

  // Save the paper trail: the manifest of the last copy run.
  function saveManifest() {
    const manifest = lastManifestRef.current;
    if (!manifest) return;
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `photocopier-manifest-gen${manifest.generation}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleReverseGravity() {
    const world = worldRef.current;
    const sign = world ? toggleGravity(world) : gravityReversedRef.current ? 1 : -1;
    gravityReversedRef.current = sign < 0;
    setGravityReversed(sign < 0);
  }

  return (
    <div
      className="relative w-full h-[100dvh] bg-black text-cyan-100 overflow-hidden select-none"
      style={wrapPlate(WRAP.background, 0.72)}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-label="Black hole simulation" />

      <div className="absolute top-0 left-0 right-0 pt-8 pb-4 px-20 text-center pointer-events-none">
        <h1
          className="text-xl md:text-2xl font-bold tracking-[0.3em] uppercase"
          style={{ ...wrapText(WRAP.letter), filter: 'drop-shadow(0 0 12px rgba(0,255,136,0.45))' }}
        >
          A Hitchhiker&rsquo;s Guide
        </h1>
        <p className="text-xs tracking-[0.4em] uppercase mt-1" style={{ color: INTERCEPTOR_GREEN }}>
          to the multiverse
        </p>
        <p className="text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-1">
          {INTERCEPTOR_TAGLINE}
        </p>
      </div>

      <div className="absolute bottom-0 left-0 right-0 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-3 px-4">
        <div
          className="text-center rounded-2xl px-5 py-2"
          style={{ ...wrapPlate(WRAP.panel, 0.55), border: `1px solid ${INTERCEPTOR_GREEN}55` }}
        >
          <div className="text-lg font-bold tracking-[0.25em] uppercase" style={{ color: tier.color }}>
            Locked: {tier.name}
          </div>
          <div className="text-[11px] text-zinc-200 tracking-widest uppercase mt-1">
            Tap to launch &middot; hold to cycle &middot; {counts.launched} launched, {counts.consumed} consumed
            {counts.rescued > 0 ? `, ${counts.rescued} intercepted` : ''}
          </div>
          <div className="text-[10px] tracking-[0.25em] uppercase mt-0.5" style={{ color: INTERCEPTOR_GREEN }}>
            {intercepting ? 'Dart Interceptor on patrol' : 'Interceptor standing down'}
          </div>
          <div
            className="text-[10px] tracking-[0.25em] uppercase mt-0.5"
            style={{ color: gravityReversed ? '#b388ff' : '#9fd8e8' }}
          >
            {gravityReversed
              ? 'Gravity reversed — the hole pushes out'
              : 'Gravity normal — the hole pulls in'}
          </div>
          <div className="text-[10px] tracking-[0.25em] uppercase mt-0.5" style={{ color: '#ff8dff' }}>
            Photocopier: &times;{copyBatch} {modeById(copyMode).name}
            {copyStatus
              ? ` · made ${copyStatus.made}${copyStatus.refused ? `, refused ${copyStatus.refused} at capacity` : ''} · gen ${copyStatus.generation}`
              : ` · ${modeById(copyMode).blurb}`} · field {counts.bodies}/{MAX_FIELD_BODIES}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
        <div className="flex items-end justify-center gap-3">
          <label
            className="rounded-full font-bold tracking-widest uppercase active:scale-95 cursor-pointer flex flex-col items-center justify-center"
            style={{
              width: 76, height: 76, flex: 'none', fontSize: 10,
              border: '2px solid #ff4dff', color: '#ff8dff',
              ...wrapPlate(WRAP.orbs, 0.62),
            }}
          >
            <span>Inject</span>
            <span>media</span>
            <input type="file" accept="image/*" className="hidden" onChange={onPickMedia} />
          </label>

          <button
            type="button"
            aria-label="Tap to launch, hold to cycle"
            className="rounded-full font-bold tracking-widest uppercase active:scale-95 touch-none flex flex-col items-center justify-center"
            style={{
              width: 104, height: 104, flex: 'none', fontSize: 13,
              border: `2px solid ${tier.color}`, color: tier.color,
              boxShadow: `0 0 18px ${tier.color}66`,
              ...wrapPlate(WRAP.orbs, 0.5),
            }}
            onPointerDown={onPressStart}
            onPointerUp={onPressEnd}
            onPointerLeave={onPressEnd}
            onPointerCancel={onPressEnd}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span>Tap /</span>
            <span>Hold</span>
          </button>

          <Orb
            label="Intercept"
            accent={INTERCEPTOR_GREEN}
            active={intercepting}
            onClick={toggleInterceptor}
          />
        </div>
        <div className="flex items-center justify-center gap-3">
          <Orb
            label="Reverse"
            accent="#b388ff"
            size={68}
            active={gravityReversed}
            onClick={toggleReverseGravity}
          >
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>&#8645;</span>
          </Orb>
          <Orb label="Clear" accent="#66e0ff" size={68} onClick={clearField} />
        </div>
        <div className="flex items-center justify-center gap-3">
          <Orb
            label="Batch"
            accent="#ff8dff"
            size={60}
            onClick={() => setCopyBatch((b) => nextBatch(b))}
          >
            <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&times;{copyBatch}</span>
          </Orb>
          <Orb label="Copy" accent="#ff4dff" size={68} active={!!copyStatus} onClick={runPhotocopier}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>&#10697;</span>
          </Orb>
          <Orb
            label="Mode"
            accent="#ff8dff"
            size={60}
            onClick={() => setCopyMode((m) => nextMode(m).id)}
          >
            <span aria-hidden="true" style={{ fontSize: 11, lineHeight: 1 }}>{modeById(copyMode).name}</span>
          </Orb>
          <Orb label="Save" accent="#ffd700" size={60} active={!!copyStatus} onClick={saveManifest} />
        </div>
        </div>

        <div
          className="w-64 max-w-full h-1.5 rounded-full border overflow-hidden transition-opacity"
          style={{
            opacity: holding ? 1 : 0,
            borderColor: INTERCEPTOR_GREEN,
            background: 'rgba(0,20,12,0.8)',
          }}
          aria-hidden={!holding}
        >
          <div className="h-full" style={{ width: `${charge * 100}%`, background: INTERCEPTOR_GREEN }} />
        </div>
      </div>
    </div>
  );
}
