'use client';
// Statue of Liberty — LIBERTY HARBOR world (Merlin, Dec 20 2026).
// Clean world first: you spawn on Liberty Island and walk. New
// York stands across the harbor, our ferry crosses the water, the
// amusement park lives on its own shore. The + markers, the
// timeline exhibit and the .GLB download live ONLY inside INFO —
// hit INFO and the plus symbols appear on her; tap a plus or the
// part itself to expand its story. Minimap shows every point of
// interest and your heading. Circle orbs only, INFO 7 s fade,
// fullscreen top-right, Middle-earth horse summon.
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import WalkJoystick from '@/components/world/WalkJoystick';
import { useHorseMount, HorseOrbs } from '@/components/horse/HorseMount';
import { HOTSPOTS, TIMELINE } from './liberty';
import { buildStatueGlb } from './glb';
import { LAND, POIS, toMinimap, headingAngle } from '@/lib/liberty/world';

const LibertyWorldScene = dynamic(
  () => import('@/components/liberty/LibertyWorldScene'),
  { ssr: false },
);
const ACCENT = '#ffd700';
const MAP_W = 138;
const MAP_H = 150;

export default function StatueOfLibertyPage() {
  const inputRef = useRef({ x: 0, y: 0 });
  const stateRef = useRef({
    action: null,
    infoOpen: false,
    skyMode: 'auto',
    project: null,
    ui: { mode: 'walk', x: 0, z: 26, yaw: 0, ready: false },
  });
  const markerRefs = useRef({});
  const [infoOpen, setInfoOpen] = useState(false);
  const [active, setActive] = useState(null);
  const [tlIx, setTlIx] = useState(1);
  const [skyMode, setSkyMode] = useState('auto');
  const [ui, setUi] = useState(stateRef.current.ui);
  const [glbStatus, setGlbStatus] = useState('');
  const fadeRef = useRef(null);
  const horse = useHorseMount();

  const armFade = useCallback(() => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => {
      setInfoOpen(false);
      stateRef.current.infoOpen = false;
      setActive(null);
    }, 7000);
  }, []);

  const toggleInfo = () => {
    const next = !infoOpen;
    setInfoOpen(next);
    stateRef.current.infoOpen = next;
    if (next) armFade();
    else setActive(null);
  };

  useEffect(() => { document.title = 'Statue of Liberty — Olympus'; }, []);

  // Poll scene truth (minimap, contextual orbs, tap-a-part) and pin
  // the + markers — rendered only while INFO is open.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const st = stateRef.current;
      if (st.infoOpen && st.project) {
        for (const hsp of HOTSPOTS) {
          const el = markerRefs.current[hsp.id];
          if (!el) continue;
          const p = st.project(hsp.id);
          if (!p || !p.visible) {
            el.style.display = 'none';
          } else {
            el.style.display = 'flex';
            el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
          }
        }
      }
    };
    raf = requestAnimationFrame(frame);
    const id = setInterval(() => {
      const st = stateRef.current;
      if (st.ui.poiTap) {
        setActive(st.ui.poiTap);
        st.ui.poiTap = null;
        armFade();
      }
      setUi((prev) => (JSON.stringify(prev) === JSON.stringify(st.ui) ? prev : { ...st.ui }));
    }, 180);
    return () => { cancelAnimationFrame(raf); clearInterval(id); };
  }, [armFade]);

  const downloadGlb = () => {
    try {
      const bytes = buildStatueGlb();
      const blob = new Blob([bytes], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'statue-of-liberty.glb';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setGlbStatus('saved ✓');
    } catch (e) {
      setGlbStatus('export failed');
    }
    setTimeout(() => setGlbStatus(''), 2500);
    armFade();
  };

  const cycleSky = () => {
    const next = skyMode === 'auto' ? 'day' : skyMode === 'day' ? 'night' : 'auto';
    setSkyMode(next);
    stateRef.current.skyMode = next;
  };

  const spot = HOTSPOTS.find((h) => h.id === active) || null;
  const playerMap = toMinimap(ui.x || 0, ui.z || 0);
  const boatMap = toMinimap(ui.boatX ?? 70, ui.boatZ ?? 30);
  const headingDeg = (headingAngle(ui.yaw || 0) * 180) / Math.PI;

  return (
    <main style={{
      position: 'fixed', inset: 0, background: '#0a1018', overflow: 'hidden',
      fontFamily: 'system-ui, sans-serif', color: '#eef2f7',
    }}>
      <LibertyWorldScene inputRef={inputRef} horseRef={horse.horseRef} stateRef={stateRef} />

      {/* + markers: ONLY while INFO is open (Merlin's rule) */}
      {infoOpen && HOTSPOTS.map((hsp) => (
        <button
          key={hsp.id}
          ref={(el) => { markerRefs.current[hsp.id] = el; }}
          onClick={() => { setActive(hsp.id); armFade(); }}
          aria-label={`Fact: ${hsp.title}`}
          style={{
            position: 'absolute', top: 0, left: 0, width: 38, height: 38,
            borderRadius: '50%', display: 'none', alignItems: 'center',
            justifyContent: 'center', background: 'rgba(5,10,18,0.72)',
            border: `2px solid ${ACCENT}`, color: ACCENT, fontSize: 19,
            fontWeight: 800, cursor: 'pointer', zIndex: 4, padding: 0,
          }}
        >
          +
        </button>
      ))}

      <header style={{
        position: 'absolute', top: 'calc(env(safe-area-inset-top,0px) + 12px)', left: 14,
        maxWidth: 'calc(100vw - 170px)', pointerEvents: 'none', zIndex: 5,
        textShadow: '0 1px 8px rgba(0,0,0,0.85)',
      }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: ACCENT }}>OLYMPUS // EARTH 1</div>
        <h1 style={{ margin: '3px 0 2px', fontSize: 'clamp(1.25rem,5.4vw,2rem)', letterSpacing: 4, fontWeight: 800 }}>
          LIBERTY HARBOR
        </h1>
        <div style={{ fontSize: 12 }}>
          {ui.mode === 'boat'
            ? `Olympus Ferry${ui.dockLabel ? ` · near ${ui.dockLabel}` : ''}`
            : ui.atPark ? 'Amusement Park shore'
              : (ui.z || 0) < -200 ? 'New York' : 'Liberty Island'}
          {ui.clock ? ` · ${ui.clock}` : ''}
        </div>
      </header>

      {/* Minimap: land, points of interest, ferry, your heading */}
      <svg
        width={MAP_W} height={MAP_H} viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        aria-label="Harbor minimap"
        style={{
          position: 'absolute', left: 12,
          top: 'calc(env(safe-area-inset-top,0px) + 104px)', zIndex: 5,
          background: 'rgba(8,14,24,0.78)', borderRadius: 14,
          border: '1px solid rgba(255,215,0,0.45)',
        }}
      >
        <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="#14334d" rx="14" />
        {LAND.map((land) => {
          const c = toMinimap(land.x, land.z);
          const rx = (land.r / 760) * MAP_W;
          const ry = (land.r / 1020) * MAP_H;
          return (
            <ellipse
              key={land.id} cx={c.u * MAP_W} cy={c.v * MAP_H} rx={rx} ry={ry}
              fill={land.id === 'new-york' ? '#5c6068' : land.id === 'coney-island' ? '#9a7a54' : '#4a6b46'}
              stroke="rgba(255,255,255,0.35)" strokeWidth="0.7"
            />
          );
        })}
        {infoOpen && POIS.map((poi) => {
          const p = toMinimap(poi.x, poi.z);
          return (
            <g key={poi.id}>
              <circle cx={p.u * MAP_W} cy={p.v * MAP_H} r="3"
                fill={poi.kind === 'statue' ? '#ffd700' : poi.kind === 'park' ? '#ff9ac8' : poi.kind === 'city' ? '#ffffff' : '#4ac8d8'}
                stroke="#0a1018" strokeWidth="0.8" />
              <text x={p.u * MAP_W + 5} y={p.v * MAP_H + 3} fontSize="7.5"
                fill="#eef2f7" style={{ textShadow: '0 1px 2px #000' }}>
                {poi.kind === 'statue' ? 'Liberty' : poi.kind === 'city' ? 'New York'
                  : poi.kind === 'park' ? 'Park' : 'Dock'}
              </text>
            </g>
          );
        })}
        <circle cx={boatMap.u * MAP_W} cy={boatMap.v * MAP_H} r="3.4"
          fill="#d84a2a" stroke="#ffffff" strokeWidth="1" />
        <g transform={`translate(${playerMap.u * MAP_W} ${playerMap.v * MAP_H}) rotate(${headingDeg})`}>
          <polygon points="0,-7 4.6,5 0,2.4 -4.6,5" fill="#ffd700" stroke="#0a1018" strokeWidth="0.9" />
        </g>
      </svg>

      <OrbButton fn="fullscreen" accent={ACCENT} ariaLabel="Fullscreen"
        onClick={() => {
          const el = document.documentElement;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        }}
        style={{ position: 'absolute', right: 10, top: 'calc(env(safe-area-inset-top,0px) + 12px)', zIndex: 6 }}>
        <OrbLabel>FULL</OrbLabel>
      </OrbButton>
      <OrbButton fn="info" accent={ACCENT} active={infoOpen} ariaLabel="Toggle info"
        onClick={toggleInfo}
        style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top,0px) + 12px)', zIndex: 6 }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>

      {/* INFO exhibit: timeline + facts + GLB live in here only */}
      {infoOpen && (
        <section aria-label="Liberty information" style={{
          position: 'absolute', right: 12,
          top: 'calc(env(safe-area-inset-top,0px) + 84px)',
          width: 'min(320px, calc(100vw - 24px))',
          maxHeight: 'min(430px, calc(100dvh - 330px))', overflowY: 'auto', zIndex: 6,
          borderRadius: 16, border: `1px solid ${ACCENT}`, padding: '14px 16px',
          background: 'rgba(8,10,16,0.94)', fontSize: 13.5, lineHeight: 1.55,
        }}>
          <p style={{ margin: '0 0 10px' }}>
            You spawned on Liberty Island. Walk her shore, summon the horse,
            or take the Olympus Ferry from Liberty Dock — New York across
            the harbor, the amusement park on its own shore. Tap a{' '}
            <strong style={{ color: ACCENT }}>+</strong> on Liberty, or the
            part of her itself, for its story.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            {HOTSPOTS.map((hsp) => (
              <button key={hsp.id} type="button" aria-label={`Fact: ${hsp.title}`}
                onClick={() => { setActive(hsp.id); armFade(); }}
                style={{
                  width: 52, height: 52, borderRadius: '50%', cursor: 'pointer',
                  border: `2px solid ${ACCENT}`, fontWeight: 800, fontSize: 8.5,
                  background: active === hsp.id ? ACCENT : 'rgba(0,0,0,0.55)',
                  color: active === hsp.id ? '#160a04' : ACCENT, padding: 2,
                }}>
                {hsp.title.replace('The ', '').toUpperCase()}
              </button>
            ))}
          </div>
          {spot && (
            <p style={{ margin: '0 0 12px' }}>
              <strong style={{ color: ACCENT }}>{spot.title}. </strong>{spot.body}
            </p>
          )}
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            {TIMELINE.map((e, i) => (
              <button key={e.year} type="button" aria-label={`Timeline ${e.year}`}
                onClick={() => { setTlIx(i); armFade(); }}
                style={{
                  width: 52, height: 52, borderRadius: '50%', cursor: 'pointer',
                  border: `2px solid ${ACCENT}`, fontWeight: 800, fontSize: 11,
                  background: tlIx === i ? ACCENT : 'rgba(0,0,0,0.55)',
                  color: tlIx === i ? '#160a04' : ACCENT,
                }}>
                {e.year}
              </button>
            ))}
            <button type="button" aria-label="Download the monument as a .glb file"
              onClick={downloadGlb}
              style={{
                width: 52, height: 52, borderRadius: '50%', cursor: 'pointer',
                border: `2px solid ${ACCENT}`, fontWeight: 800, fontSize: 10,
                background: 'rgba(0,0,0,0.55)', color: ACCENT,
              }}>
              .GLB
            </button>
          </div>
          <p style={{ margin: 0 }}>
            <strong style={{ color: ACCENT }}>
              {TIMELINE[tlIx].year} — {TIMELINE[tlIx].title}.{' '}
            </strong>
            {TIMELINE[tlIx].body}
            {glbStatus ? <span style={{ color: ACCENT }}> {glbStatus}</span> : null}
          </p>
        </section>
      )}

      <div style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 6 }}>
        <WalkJoystick size={118} onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }} />
      </div>
      {ui.mode !== 'boat' && (
        <HorseOrbs horse={horse} accent={ACCENT}
          style={{ left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 238px)' }} />
      )}

      <div style={{
        position: 'absolute', right: 10,
        bottom: 'calc(env(safe-area-inset-bottom,0px) + 162px)',
        display: 'flex', flexDirection: 'column', gap: 10, zIndex: 6,
      }}>
        {ui.nearBoat && (
          <OrbButton accent={ACCENT} active size={72} ariaLabel="Board the Olympus Ferry"
            onClick={() => { stateRef.current.action = 'board'; }}>
            <OrbLabel>BOARD</OrbLabel>
          </OrbButton>
        )}
        {ui.mode === 'boat' && ui.canDisembark && (
          <OrbButton accent={ACCENT} active size={72} ariaLabel="Step ashore"
            onClick={() => { stateRef.current.action = 'disembark'; }}>
            <OrbLabel>ASHORE</OrbLabel>
          </OrbButton>
        )}
        {ui.atPark && (
          <OrbButton accent="#ff9ac8" size={72} href="/coney-island" ariaLabel="Enter the amusement park rides">
            <OrbLabel>RIDES</OrbLabel>
          </OrbButton>
        )}
        <OrbButton accent={ACCENT} ariaLabel={`Sky ${skyMode} — tap to change`}
          onClick={cycleSky}>
          <OrbLabel>{skyMode === 'auto' ? 'AUTO' : skyMode === 'day' ? 'DAY' : 'NIGHT'}</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} href="/" ariaLabel="Leave Liberty Harbor, return to hub">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>

      {ui.mode === 'boat' && !ui.canDisembark && (
        <div style={{
          position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 5,
          background: 'rgba(8,10,16,0.82)', border: `1px solid ${ACCENT}`,
          borderRadius: 999, padding: '7px 14px', fontSize: 12, pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}>
          Joystick steers the ferry — slow down at a dock to step ashore
        </div>
      )}
    </main>
  );
}
