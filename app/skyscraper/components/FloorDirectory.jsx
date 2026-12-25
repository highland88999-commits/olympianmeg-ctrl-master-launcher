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
   The planet wears the exact /hub surface
   (god-planet-<god>.jpg) with the hub accent ring ratio
   and glow; plain circle orbs only, nothing overlaps. */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  DIRECTORY_PLANETS, DIRECTORY_SPECIALS, OMEGA_RING_RATIO,
  carouselIndexForGod, classifyGesture, rollCarousel, searchPrograms,
} from '@/lib/skyscraper/floor-directory';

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
  const planetSize = 'min(33dvh, 68vw, 300px)';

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
        <div style={{ fontWeight: 900, letterSpacing: '.24em', fontSize: 'clamp(18px, 5vw, 26px)' }}>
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
                aria-label={r.god ? `Roll carousel to ${r.god} planet holding ${r.name}` : r.name}
                onClick={() => { if (r.carouselIndex != null) { rollTo(r.carouselIndex); setQuery(''); } }}
                style={{
                  flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 'none',
                  color: '#e0f7ff', cursor: r.carouselIndex != null ? 'pointer' : 'default', padding: 0,
                }}>
                <span style={{ display: 'block', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                <span style={{ display: 'block', fontSize: 12, color: '#cdeffb' }}>
                  {r.god ? `On the ${r.god} planet — tap to roll there` : 'Direct program — GO opens it'} · {r.route}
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
            {/* Exactly one planet visible, centred. The ring
                wears the hub ratio; the glow is the god accent. */}
            <div style={{ position: 'relative', width: planetSize, height: planetSize, flex: 'none' }}>
              <div aria-hidden="true" style={{
                position: 'absolute', left: '50%', top: '50%',
                width: `${OMEGA_RING_RATIO * 100}%`, height: '26%',
                transform: 'translate(-50%, -50%)', borderRadius: '50%',
                border: `3px solid ${planet.accent}`, opacity: 0.9,
                boxShadow: `0 0 18px ${planet.accent}`, pointerEvents: 'none',
              }} />
              <button type="button"
                aria-label={`${planet.god} planet — ride the elevator there`}
                onTouchStart={(e) => { e.stopPropagation(); gestureStart(e.touches[0].clientX, e.touches[0].clientY); }}
                onTouchEnd={(e) => { e.stopPropagation(); gestureEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true); }}
                onMouseDown={(e) => { e.stopPropagation(); gestureStart(e.clientX, e.clientY); }}
                onMouseUp={(e) => { e.stopPropagation(); gestureEnd(e.clientX, e.clientY, true); }}
                style={{
                  position: 'absolute', inset: 0, borderRadius: '50%', cursor: 'pointer',
                  border: `3px solid ${planet.accent}`, padding: 0,
                  backgroundImage: `url(${planet.planet})`, backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  boxShadow: `0 0 54px ${planet.accent}, inset 0 0 34px rgba(0,0,0,.45)`,
                }} />
            </div>
            <div style={{
              fontWeight: 900, letterSpacing: '.22em', textTransform: 'uppercase',
              fontSize: 'clamp(20px, 6vw, 30px)', textAlign: 'center',
              textShadow: `0 0 16px ${planet.accent}`,
            }}>
              {planet.god}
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
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search every program" aria-label="Search every program"
          onTouchStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 999,
            border: '2px solid rgba(255,255,255,.45)', background: 'rgba(3,10,20,.85)',
            color: '#fff', fontSize: 16, outline: 'none', boxSizing: 'border-box',
          }} />
        <div style={{ display: 'flex', gap: 18, justifyContent: 'center' }}>
          {DIRECTORY_SPECIALS.map((s) => (
            <OrbButton key={s.floor} fn={s.floor === 0 ? 'home' : 'orbit'}
              accent={s.floor === 99 ? '#ff8c3a' : s.floor === 100 ? '#7ee0a3' : '#ffaa00'}
              size={56} ariaLabel={`Ride elevator to ${s.label}`}
              onClick={() => onRideFloor(s.floor)}>
              <OrbLabel>{s.floor === 0 ? 'GROUND' : s.floor === 99 ? 'FLAME 99' : 'MILES 100'}</OrbLabel>
            </OrbButton>
          ))}
        </div>
      </div>
    </div>
  ), document.body);
}
