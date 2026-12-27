'use client';
/* FloorDirectory — the main elevator directory (Merlin
   Dec 25 2026): FLOOR DIRECTORY title at top, exactly ONE
   god planet centred in a vertical carousel (no neighbours
   peeking), god name below, the 9 sun-type graphics
   dissolve-fading behind tinted with the god accent.
   Swipe/drag/wheel/keys roll and wrap; a swipe is never a
   selection — only a still tap on the centred planet
   rides the elevator to that planet, arriving centre of
   its platform. Search rolls the carousel to the planet
   holding a program; every program also keeps a direct GO
   so nothing becomes unreachable. Ground, Eternal Flame
   99 and Miles' Planet 100 stay as special destinations.
   The planet is held in a real 3D space like /hub holds
   them (Merlin Dec 25 2026): a sphere wearing the exact
   /hub surface (god-planet-<god>.jpg) as map AND emissive
   map so it glows with itself, the hub glow shell and
   accent ring, rotating on its axis. The god-name letters
   are filled with that planet's own wrap. Carousel
   controls unchanged — Merlin: "perfect". Plain circle
   orbs only, nothing overlaps. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { PLANET_SURFACE_EMISSIVE_INTENSITY } from '@/lib/ships/glow';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  DIRECTORY_PLANETS, OMEGA_GLOW_SCALE,
  OMEGA_RING_RATIO, carouselIndexForGod, classifyGesture,
  rollCarousel, searchPrograms,
} from '@/lib/skyscraper/floor-directory';

// One god planet held in 3D, the /hub way (GodOrbitRings
// HubSatellite): sphere with the god surface as map and
// emissive map (the graphic glows with itself), additive
// glow shell at the hub 1.04 scale in the god accent,
// equatorial accent ring at the hub ratio — and it
// ROTATES on its axis so the wrap travels around the hull.
// Radius 1; camera frames hull + ring with clear margin.
function DirectoryPlanetMesh({ planet }) {
  const spinRef = useRef(null);
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    let live = true;
    let loaded = null;
    new THREE.TextureLoader().load(planet.planet, (tex) => {
      // Mirrored in every edge (wrap law); sRGB so the
      // surface reads as painted, not washed.
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      loaded = tex;
      if (live) setTexture(tex);
      else tex.dispose();
    });
    return () => { live = false; if (loaded) loaded.dispose(); };
  }, [planet.planet]);
  const shellUniforms = useMemo(
    () => ({ glowColor: { value: new THREE.Color(planet.accent) } }),
    [planet.accent]);
  useFrame((_, delta) => {
    const spin = spinRef.current;
    // Steady rotation, frame-rate independent; a full turn
    // takes about 26 seconds — alive, never a blur.
    if (spin) spin.rotation.y += Math.min(delta, 0.05) * 0.24;
  });
  return (
    <group rotation={[0.12, 0, -0.14]}>
      <group ref={spinRef}>
        <mesh>
          <sphereGeometry args={[1, 48, 32]} />
          <meshStandardMaterial
            key={texture ? planet.planet : 'loading'}
            map={texture || undefined}
            emissiveMap={texture || undefined}
            emissive="#ffffff"
            emissiveIntensity={texture ? PLANET_SURFACE_EMISSIVE_INTENSITY : 0}
            color={texture ? '#ffffff' : planet.accent}
            roughness={0.6} metalness={0.05} fog={false}
          />
        </mesh>
      </group>
      {/* Hub glow shell — the light inside, god accent. */}
      <mesh scale={[OMEGA_GLOW_SCALE, OMEGA_GLOW_SCALE, OMEGA_GLOW_SCALE]}>
        <sphereGeometry args={[1, 48, 48]} />
        <shaderMaterial
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          uniforms={shellUniforms}
          vertexShader={`
            varying vec3 vNormalWorld;
            void main() {
              vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform vec3 glowColor;
            varying vec3 vNormalWorld;
            void main() {
              vec3 cameraDir = normalize(cameraPosition - vNormalWorld);
              float intensity = pow(0.6 - dot(normalize(vNormalWorld), cameraDir), 2.0);
              vec3 atmosphere = glowColor * intensity;
              gl_FragColor = vec4(atmosphere, 1.0) * (intensity * 1.5);
            }
          `}
        />
      </mesh>
      {/* Equatorial accent ring at the hub ratio. */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[OMEGA_RING_RATIO, 0.035, 8, 96]} />
        <meshBasicMaterial color={planet.accent} fog={false} transparent opacity={0.92} />
      </mesh>
    </group>
  );
}

export default function FloorDirectory({
  initialGod = null, onRidePlanet, onRideFloor, onClose,
}) {
  const [index, setIndex] = useState(() => carouselIndexForGod(initialGod));
  const [query, setQuery] = useState('');
  const [sunLayers, setSunLayers] = useState(() => {
    const first = DIRECTORY_PLANETS[carouselIndexForGod(initialGod)];
    return [{ file: first.sun.file, key: 0, visible: true }];
  });
  const gestureRef = useRef(null);
  const wheelLockRef = useRef(0);
  const planet = DIRECTORY_PLANETS[index];

  const roll = (dir) => setIndex((i) => rollCarousel(i, dir));
  const rollTo = (i) => setIndex(i);

  // Sun dissolve: keep the outgoing sun under the incoming
  // one and crossfade — never a cut, never a slide.
  useEffect(() => {
    setSunLayers((layers) => {
      const top = layers[layers.length - 1];
      if (top && top.file === planet.sun.file) return layers;
      return [...layers.slice(-1), { file: planet.sun.file, key: Date.now(), visible: false }];
    });
    const raf = requestAnimationFrame(() => {
      setSunLayers((layers) => layers.map((l, i) => ({ ...l, visible: i === layers.length - 1 })));
    });
    const prune = setTimeout(() => {
      setSunLayers((layers) => layers.slice(-1));
    }, 1000);
    return () => { cancelAnimationFrame(raf); clearTimeout(prune); };
  }, [planet.sun.file]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); roll(1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); roll(-1); }
      else if (e.key === 'Enter' && !query) onRidePlanet(planet);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [planet, query, onRidePlanet, onClose]);

  const onWheel = (e) => {
    const now = Date.now();
    if (now - wheelLockRef.current < 280 || Math.abs(e.deltaY) < 8) return;
    wheelLockRef.current = now;
    roll(e.deltaY > 0 ? 1 : -1);
  };
  const gestureStart = (x, y) => { gestureRef.current = { x, y }; };
  const gestureEnd = (x, y, isPlanet) => {
    const start = gestureRef.current;
    gestureRef.current = null;
    if (!start) return;
    const g = classifyGesture(x - start.x, y - start.y);
    if (g.kind === 'roll') roll(g.dir);
    else if (isPlanet) onRidePlanet(planet);
  };

  const results = searchPrograms(query);
  const planetSize = 'min(24dvh, 58vw, 240px)';
  // Merlin Dec 26 2026: directory words wear the god planet
  // wrap, glow follows the god planet.
  const wrapWord = {
    backgroundImage: `url(${planet.planet})`, backgroundSize: 'cover', backgroundPosition: 'center',
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
    filter: `drop-shadow(0 0 8px ${planet.accent}) drop-shadow(0 1px 2px rgba(0,0,0,.9))`,
    transition: 'filter .9s ease',
  };

  // Portal to <body>: the skyscraper root is z-index 1, which
  // trapped this z-9000 dialog UNDER the global mail / STATS /
  // master orbs (z 58-60) — Merlin's Dec 25 screenshot overlaps.
  // At body level the directory is the top layer it claims to be.
  return createPortal((
    <div
      role="dialog" aria-label="Floor directory — god planets"
      onWheel={onWheel}
      onTouchStart={(e) => gestureStart(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchEnd={(e) => gestureEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY, false)}
      onMouseDown={(e) => gestureStart(e.clientX, e.clientY)}
      onMouseUp={(e) => gestureEnd(e.clientX, e.clientY, false)}
      style={{
        position: 'fixed', inset: 0, zIndex: 9000, overflow: 'hidden',
        background: '#030712', color: '#fff', touchAction: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
      }}
    >
      {/* 9 sun types dissolving behind, tinted god accent */}
      {sunLayers.map((layer) => (
        <div key={layer.key} aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          backgroundImage: `url(${layer.file})`, backgroundSize: 'cover',
          backgroundPosition: 'center', opacity: layer.visible ? 0.55 : 0,
          transition: 'opacity .9s ease',
        }} />
      ))}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: `radial-gradient(circle at 50% 42%, ${planet.accent}40, rgba(3,7,18,.9) 74%)`,
        transition: 'background .9s ease',
      }} />

      <div style={{ position: 'relative', paddingTop: 'calc(env(safe-area-inset-top, 0px) + 14px)', textAlign: 'center', paddingLeft: 76, paddingRight: 76, boxSizing: 'border-box', maxWidth: '100vw' }}>
        <div style={{ fontWeight: 900, letterSpacing: '.24em', fontSize: 'clamp(18px, 5vw, 26px)', ...wrapWord }}>
          FLOOR DIRECTORY
        </div>
        <div style={{ fontSize: 11, letterSpacing: '.08em', lineHeight: 1.45, textTransform: 'uppercase', color: '#d8f4ff', marginTop: 4 }}>
          The planets are the floors · swipe to roll · tap the planet to ride
        </div>
      </div>

      <div style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', right: 14 }}>
        <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Close floor directory" onClick={onClose}>
          <OrbLabel>CLOSE</OrbLabel>
        </OrbButton>
      </div>

      {query.trim() ? (
        <div style={{
          position: 'relative', flex: 1, width: 'min(94vw, 520px)', overflowY: 'auto',
          marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 12,
        }}>
          {results.length === 0 && (
            <div style={{ textAlign: 'center', color: '#cdeffb', fontSize: 14 }}>
              Nothing by that name in the directory.
            </div>
          )}
          {results.map((r) => (
            <div key={r.route} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
              borderRadius: 14, border: '2px solid rgba(255,255,255,.35)',
              background: 'rgba(3,12,24,.86)',
            }}>
              <button type="button" disabled={r.carouselIndex == null}
                aria-label={r.god ? `Roll carousel to ${r.godName || r.god} planet holding ${r.name}` : r.name}
                onClick={() => { if (r.carouselIndex != null) { rollTo(r.carouselIndex); setQuery(''); } }}
                style={{
                  flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 'none',
                  color: '#e0f7ff', cursor: r.carouselIndex != null ? 'pointer' : 'default', padding: 0,
                }}>
                <span style={{ display: 'block', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                <span style={{ display: 'block', fontSize: 12, color: '#cdeffb' }}>
                  {r.god ? `On the ${r.godName || r.god} planet — tap to roll there` : 'Direct program — GO opens it'} · {r.route}
                </span>
              </button>
              <OrbButton fn="portal" accent="#39ff14" size={48} ariaLabel={`Go to ${r.name}`}
                onClick={() => window.location.assign(r.route)}>
                <OrbLabel>GO</OrbLabel>
              </OrbButton>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div style={{
            position: 'relative', flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 0, width: '100%',
          }}>
            <OrbButton fn="orbit" accent={planet.accent} size={52} ariaLabel="Previous planet" onClick={() => roll(-1)}>
              <OrbLabel>PREV</OrbLabel>
            </OrbButton>
            {/* Exactly one planet visible, centred — held in
                a real 3D space like /hub: glowing sphere,
                glow shell, accent ring, rotating. The tap
                target and gesture law are unchanged. */}
            <div style={{ position: 'relative', width: planetSize, height: planetSize, flex: 'none' }}>
              <button type="button"
                aria-label={`${planet.name || planet.god} planet — ride the elevator there`}
                onTouchStart={(e) => { e.stopPropagation(); gestureStart(e.touches[0].clientX, e.touches[0].clientY); }}
                onTouchEnd={(e) => { e.stopPropagation(); gestureEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true); }}
                onMouseDown={(e) => { e.stopPropagation(); gestureStart(e.clientX, e.clientY); }}
                onMouseUp={(e) => { e.stopPropagation(); gestureEnd(e.clientX, e.clientY, true); }}
                style={{
                  position: 'absolute', inset: 0, borderRadius: '50%', cursor: 'pointer',
                  border: 'none', padding: 0, background: 'transparent',
                  filter: `drop-shadow(0 0 26px ${planet.accent})`,
                }}>
                <Canvas
                  dpr={[1, 2]}
                  gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
                  camera={{ position: [0, 0.35, 3.6], fov: 42, near: 0.1, far: 20 }}
                  style={{ pointerEvents: 'none' }}
                >
                  <ambientLight intensity={0.85} />
                  <directionalLight position={[3, 2, 4]} intensity={1.6} />
                  <pointLight position={[-3, -1, 2]} intensity={12} color={planet.accent} />
                  <DirectoryPlanetMesh planet={planet} />
                </Canvas>
              </button>
            </div>
            {/* The word wears the planet: letters filled with
                this planet's own wrap, accent glow behind. */}
            <div style={{
              fontWeight: 900, letterSpacing: '.22em', textTransform: 'uppercase',
              fontSize: 'clamp(22px, 7vw, 34px)', textAlign: 'center',
              backgroundImage: `url(${planet.planet})`,
              backgroundSize: 'cover', backgroundPosition: 'center',
              WebkitBackgroundClip: 'text', backgroundClip: 'text',
              color: 'transparent', WebkitTextFillColor: 'transparent',
              filter: `drop-shadow(0 0 10px ${planet.accent}) drop-shadow(0 2px 3px rgba(0,0,0,.8))`,
            }}>
              {planet.name || planet.god}
            </div>
            <div style={{ fontSize: 13, color: '#e8f8ff', textAlign: 'center', maxWidth: 420, padding: '0 12px' }}>
              {planet.domain} · {planet.portalCount} portal{planet.portalCount === 1 ? '' : 's'} on this planet
              · {planet.sun.title} sun — tap the planet to ride there
            </div>
            <OrbButton fn="orbit" accent={planet.accent} size={52} ariaLabel="Next planet" onClick={() => roll(1)}>
              <OrbLabel>NEXT</OrbLabel>
            </OrbButton>
          </div>
        </>
      )}

      <div style={{
        position: 'relative', width: 'min(94vw, 520px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
      }}>
        <style>{`.fd-search::placeholder{color:#fff;text-shadow:0 0 8px ${planet.accent},0 1px 2px rgba(0,0,0,.9);opacity:.95}`}</style>
        <input className="fd-search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search every program" aria-label="Search every program"
          onTouchStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 999,
            border: `2px solid ${planet.accent}`,
            backgroundImage: `linear-gradient(rgba(3,10,20,.78),rgba(3,10,20,.78)),url(${planet.planet})`,
            backgroundSize: 'cover', backgroundPosition: 'center',
            boxShadow: `0 0 16px ${planet.accent}, inset 0 0 12px rgba(0,0,0,.6)`,
            transition: 'border-color .9s ease, box-shadow .9s ease',
            color: '#fff', textShadow: `0 0 8px ${planet.accent}`,
            fontSize: 16, outline: 'none', boxSizing: 'border-box',
          }} />
        {/* Merlin Dec 26 2026: Ground stays; Flame 99 is now HUB
            (straight to /hub); the Concourse floating icon is gone
            and its whole function lives where Miles 100 sat; Music
            and Settings join the row, all centred. Sixth orb added
            the same day: MASTER, straight to Master World. Six
            plain circle orbs at 46px with 4px gaps = 300px, so the
            centred row fits a 320px phone inside the 94vw column
            with no overlap. Every orb wears a good graphic wrap
            face inside the plain circle (Merlin Dec 26 18:40):
            GROUND tron-home, HUB tron-back-to-hub, CONCOURSE
            portals art, MUSIC radio art, SETTINGS settings art,
            MASTER the actual Canada flag — all distinct, label
            readable over the face, no glow, no rectangle. */}
        <div style={{ display: 'flex', gap: 4, justifyContent: 'center', alignItems: 'flex-start', flexWrap: 'nowrap', maxWidth: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 46 }}>
            <OrbButton fn="home" accent="#ffaa00" size={46} ariaLabel="Ride elevator to Ground"
            onClick={() => onRideFloor(0)}>
          </OrbButton>
            <span style={{ ...wrapWord, fontSize: 7, fontWeight: 900, letterSpacing: 0, whiteSpace: 'nowrap', maxWidth: 46, overflow: 'hidden', textAlign: 'center' }}>GROUND</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 46 }}>
            <OrbButton fn="back-to-hub" accent="#ff8c3a" size={46} ariaLabel="Go to the Hub"
            onClick={() => window.location.assign('/hub')}>
            
          </OrbButton>
            <span style={{ ...wrapWord, fontSize: 7, fontWeight: 900, letterSpacing: 0, whiteSpace: 'nowrap', maxWidth: 46, overflow: 'hidden', textAlign: 'center' }}>HUB</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 46 }}>
            <OrbButton art="/concourse-icons/portals.webp" accent="#7ee0a3" size={46} ariaLabel="Open the Concourse"
            onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('olympus:concourse-menu', { detail: { action: 'menu' } })); }}>
            
          </OrbButton>
            <span style={{ ...wrapWord, fontSize: 7, fontWeight: 900, letterSpacing: 0, whiteSpace: 'nowrap', maxWidth: 46, overflow: 'hidden', textAlign: 'center' }}>CONCOURSE</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 46 }}>
            <OrbButton art="/concourse-icons/radio.webp" accent="#38bdf8" size={46} ariaLabel="In-game music"
            onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('olympus:concourse-menu', { detail: { action: 'radio' } })); }}>
            
          </OrbButton>
            <span style={{ ...wrapWord, fontSize: 7, fontWeight: 900, letterSpacing: 0, whiteSpace: 'nowrap', maxWidth: 46, overflow: 'hidden', textAlign: 'center' }}>MUSIC</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 46 }}>
            <OrbButton art="/concourse-icons/settings.webp" accent="#c4b5fd" size={46} ariaLabel="Settings"
            onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('olympus:concourse-menu', { detail: { action: 'settings' } })); }}>
            
          </OrbButton>
            <span style={{ ...wrapWord, fontSize: 7, fontWeight: 900, letterSpacing: 0, whiteSpace: 'nowrap', maxWidth: 46, overflow: 'hidden', textAlign: 'center' }}>SETTINGS</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 46 }}>
            <OrbButton art="/flags/canada.png" accent="#ff453a" size={46} ariaLabel="Go to Master World"
            onClick={() => window.location.assign('/rem/master-world')}>
            
          </OrbButton>
            <span style={{ ...wrapWord, fontSize: 7, fontWeight: 900, letterSpacing: 0, whiteSpace: 'nowrap', maxWidth: 46, overflow: 'hidden', textAlign: 'center' }}>MASTER</span>
          </div>
        </div>
      </div>
    </div>
  ), document.body);
}
