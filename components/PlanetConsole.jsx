'use client';

// PlanetConsole — DOM shell for a hub seed planet, orb-only
// (Dec 16 2026 upgrade, Merlin's Venus/Saturn footage: rectangle
// CONTROLS pill and info cards overlapping the title are gone).
// Laws: every control is a plain circle orb (OrbButton), fullscreen
// top-right, ALL information behind the INFO orb (shown on entry,
// fades at 7 s, tap to show/hide), title top-left with the panel
// BELOW it — nothing overlaps at 390 px (lib/planets/seed-world.js
// seedHudLayout is the contract). Identity tile/backdrop wear the
// Aethelgard treatment when delivered; fallback colour until then.
// Realm state is owned by app/page.jsx; walk/fly touch controls are
// the Mars scene's own circles.
import { useEffect, useMemo, useRef, useState } from 'react';
import { TouchControls } from '@/components/mars/MarsScene';
import BackpackHud from '@/components/backpack/BackpackHud';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { HorseOrbs } from '@/components/horse/HorseMount';
import { lifeTypeLabel } from '@/lib/planets/planet-seeds';
import { getLandscape } from '@/lib/planets/landscape';
import { planetMorphology, bauplanSignature } from '@/lib/planets/creatures';
import { SEED_INFO_FADE_MS, seedIdentity } from '@/lib/planets/seed-world';
import { seedWrapFor } from '@/lib/planets/seed-wraps';

const ELEMENT_LABELS = [
  ['earth', 'EARTH'], ['air', 'AIR'], ['fire', 'FIRE'],
  ['water', 'WATER'], ['mercury', 'MERCURY'], ['aether', 'AETHER'],
];
const NICHE_ORDER = ['airborne', 'grazer', 'carnivore', 'waterBorne', 'mercuryBorne'];
const PRESETS = [['Dawn', 0.26], ['Day', 0.5], ['Dusk', 0.72], ['Night', 0.95]];

function timeLabel(t) {
  const h = Math.floor((((t % 1) + 1) % 1) * 24);
  if (h >= 5 && h < 8) return 'DAWN';
  if (h >= 8 && h < 17) return 'DAY';
  if (h >= 17 && h < 20) return 'DUSK';
  return 'NIGHT';
}
function timeString(t) {
  const mins = Math.floor((((t % 1) + 1) % 1) * 24 * 60);
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}

function RegionReadout({ profile, posRef, accent }) {
  const landscape = useMemo(() => getLandscape(profile), [profile]);
  const [label, setLabel] = useState(null);
  useEffect(() => {
    if (!posRef) return undefined;
    const read = () => {
      const p = posRef.current || { x: 10, z: 26 };
      const b = landscape.blendAt(p.x, p.z);
      setLabel({
        text: b.between
          ? `BETWEEN ${b.top.name.toUpperCase()} AND ${b.second.name.toUpperCase()}`
          : b.top.name.toUpperCase(),
        color: b.top.colorHex,
      });
    };
    read();
    const id = setInterval(read, 300);
    return () => clearInterval(id);
  }, [landscape, posRef]);
  if (!posRef || !label) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, letterSpacing: 1, margin: '8px 0' }}>
      <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: label.color, border: '1px solid rgba(255,255,255,0.35)', flexShrink: 0 }} />
      <span>REGION · <b style={{ color: accent }}>{label.text}</b></span>
    </div>
  );
}

export default function PlanetConsole({
  profile, seedEntry, time, setTime, mode, onToggleMode,
  selected, onSelect, inputRef, onExit, posRef, horse = null,
}) {
  const landscape = useMemo(() => getLandscape(profile), [profile]);
  const bauplan = useMemo(() => bauplanSignature(planetMorphology(profile)), [profile]);
  const identity = seedIdentity(profile.planetKey);
  const accent = identity.accent;
  const tile = seedWrapFor(profile.planetKey, 'tile');
  const planetName = profile.planetName || seedEntry.key;
  const c = profile.counts;

  // INFO: open on entry, fades at 7 s; tap INFO to show/hide.
  // Selecting a creature reopens it (its card lives inside INFO).
  const [infoOpen, setInfoOpen] = useState(true);
  const fadeRef = useRef(null);
  const armFade = () => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), SEED_INFO_FADE_MS);
  };
  useEffect(() => { armFade(); return () => { if (fadeRef.current) clearTimeout(fadeRef.current); }; }, []);
  useEffect(() => { if (selected) { setInfoOpen(true); armFade(); } }, [selected]);

  // Auto fullscreen on entry (best effort: the dive tap is the user
  // gesture; iOS Safari has no element fullscreen, the hub stage is
  // already full-viewport there). FULL orb toggles by hand.
  const [isFull, setIsFull] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
    const onChange = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    onChange();
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };


  const panelBg = tile.status === 'existing' && tile.path
    ? `linear-gradient(${identity.deep}, ${identity.deep}), url(${tile.path})`
    : `linear-gradient(160deg, ${identity.deep}, rgba(8,12,16,0.88))`;

  return (
    <div className="ui-element" style={{
      position: 'absolute', inset: 0, zIndex: 70, pointerEvents: 'none',
      color: '#eef2f5', fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    }}>
      {/* Title — top-left, clear of the top-right orbs. */}
      <header style={{
        position: 'absolute', top: 'calc(env(safe-area-inset-top, 0px) + 14px)', left: 16,
        maxWidth: 'calc(100vw - 158px)', textShadow: '0 1px 8px rgba(0,0,0,0.85)',
      }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: accent, textTransform: 'uppercase' }}>
          Olympus Surface Program
        </div>
        <h1 style={{ margin: '4px 0 2px', fontSize: 'clamp(1.5rem, 6vw, 2.4rem)', letterSpacing: 5, fontWeight: 800, lineHeight: 1.05 }}>
          {planetName.toUpperCase()}
        </h1>
        <div style={{ fontSize: 12, letterSpacing: 1, color: '#c3ced6' }}>
          {profile.worldName} · {timeString(time)} {timeLabel(time)}
        </div>
      </header>

      {/* Fullscreen very top-right; INFO beside it. */}
      <OrbButton fn={isFull ? 'fullscreen-exit' : 'fullscreen'} accent={accent}
        ariaLabel={isFull ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={toggleFull}
        style={{ position: 'absolute', right: 10, top: 'calc(env(safe-area-inset-top, 0px) + 14px)', pointerEvents: 'auto' }}>
        <OrbLabel>{isFull ? 'EXIT' : 'FULL'}</OrbLabel>
      </OrbButton>
      <OrbButton fn="info" accent={accent} active={infoOpen}
        ariaLabel={infoOpen ? 'Hide planet info' : 'Show planet info'}
        onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
        style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top, 0px) + 14px)', pointerEvents: 'auto' }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>

      {/* ALL information behind INFO, below the title block. */}
      {infoOpen && (
        <section aria-label="World profile" style={{
          position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top, 0px) + 96px)',
          width: 'min(340px, calc(100vw - 24px))', maxHeight: 'min(430px, calc(100dvh - 260px))',
          overflowY: 'auto', pointerEvents: 'auto', borderRadius: 16,
          border: `1px solid ${accent}`, padding: '14px 16px',
          backgroundImage: panelBg, backgroundSize: 'auto, 160px',
        }}>
          {selected && (
            <div role="dialog" aria-label={selected.name} style={{ borderBottom: `1px solid ${accent}`, paddingBottom: 10, marginBottom: 10 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: 16, letterSpacing: 2, color: accent }}>{selected.name}</h2>
              <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: '#aeb9c2' }}>{selected.niche}</div>
              <p style={{ margin: '6px 0', fontSize: 14, lineHeight: 1.5 }}>Element: {selected.element}<br />Diet: {selected.diet}</p>
              <OrbButton fn="close" accent={accent} size={48} ariaLabel="Close organism panel" onClick={() => onSelect(null)}>
                <OrbLabel>CLOSE</OrbLabel>
              </OrbButton>
            </div>
          )}
          <h3 style={{ margin: '0 0 4px', fontSize: 15, letterSpacing: 3, color: accent }}>{profile.worldName}</h3>
          <div style={{ fontSize: 13, letterSpacing: 1 }}>{profile.biomeClass} · Seed {profile.seed}</div>
          <p style={{ fontSize: 13, lineHeight: 1.5, color: '#c3ced6' }}>
            {seedEntry.lifeLabel}. Drag to orbit, walk the surface, or fly — tap a creature for its biology.
            {mode === 'walk' ? ' Stick / WASD move, drag to look.' : mode === 'fly' ? ' Stick / WASD move, ▲▼ rise and sink, drag to look.' : ''}
          </p>
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            🌱 <b style={{ color: accent }}>{lifeTypeLabel(seedEntry.lifeType)}</b> — {seedEntry.lifeLabel}<br />
            🧬 {bauplan}
          </div>
          <RegionReadout profile={profile} posRef={posRef} accent={accent} />
          <div aria-label="Surface regions">
            {landscape.biomes.map((b) => {
              const topArch = Object.entries(b.archetypeWeights).sort((x, y) => y[1] - x[1])[0];
              return (
                <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, margin: '3px 0' }}>
                  <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: b.colorHex, border: '1px solid rgba(255,255,255,0.3)', flexShrink: 0 }} />
                  <span>{b.name}</span>
                  <span style={{ color: '#aeb9c2', textTransform: 'uppercase', fontSize: 11, letterSpacing: 1 }}>
                    {b.floraForm} · {topArch ? topArch[0] : 'wild'}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '10px 0' }}>
            {ELEMENT_LABELS.map(([key, label]) => (
              <span key={key} style={{ border: `1px solid ${accent}`, borderRadius: 999, padding: '4px 10px', fontSize: 11.5, letterSpacing: 1 }}>
                {label} <b style={{ color: accent }}>{profile.elements[key]}%</b>
              </span>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: '#aeb9c2', letterSpacing: 1, lineHeight: 1.7 }}>
            GRAVITY {profile.gravity} · SURFACE {profile.surfaceTemp} · ATMOSPHERE {profile.atmosPressure}<br />
            FLORA {c.flora} · AIRBORNE {c.airborne} · GRAZERS {c.grazers} · CARNIVORES {c.carnivores} · HYDRO {c.waterBorne} · FERRO {c.mercuryBorne}
          </div>
          {/* Time controls live in the orb too: preset orbs + slider. */}
          <div style={{ display: 'flex', gap: 8, margin: '12px 0 8px', flexWrap: 'wrap' }}>
            {PRESETS.map(([label, t]) => (
              <OrbButton key={label} fn={`time-${label.toLowerCase()}`} accent={accent} size={52}
                active={Math.abs(time - t) < 0.01} ariaLabel={`Set time to ${label}`}
                onClick={() => setTime(t)}>
                <OrbLabel>{label.toUpperCase()}</OrbLabel>
              </OrbButton>
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, letterSpacing: 1 }}>
            TIME
            <input type="range" min="0" max="1000" value={Math.round(time * 1000)}
              onChange={(e) => setTime(Number(e.target.value) / 1000)} aria-label="Time of day"
              style={{ flex: 1, accentColor: accent }} />
            <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{timeString(time)}</span>
          </label>
          <div style={{ marginTop: 12 }}>
            {NICHE_ORDER.map((niche) => {
              const s = profile.speciesCatalog[niche];
              return (
                <div key={niche} style={{ borderTop: '1px solid rgba(255,255,255,0.14)', padding: '7px 0', fontSize: 13.5 }}>
                  <b>{s.name}</b>{' '}
                  <span style={{ color: accent, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase' }}>{s.niche}</span>
                  <div style={{ color: '#aeb9c2', fontSize: 12.5 }}>{s.diet}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom orb row, clear of the joystick (bottom-left). */}
      <div style={{
        position: 'absolute', right: 10, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
        display: 'flex', gap: 10, alignItems: 'flex-end', pointerEvents: 'auto',
      }}>
        <BackpackHud realm="planet" realmLabel="a planet realm" docked
          displayNote="This world keeps its own arms — the pack rides along." />
        <OrbButton accent={accent} active={mode === 'walk'} ariaLabel={mode === 'walk' ? 'Stop walking, return to orbit' : 'Walk the surface'}
          onClick={() => onToggleMode('walk')}>
          <OrbLabel>{mode === 'walk' ? 'ORBIT' : 'WALK'}</OrbLabel>
        </OrbButton>
        <OrbButton accent={accent} active={mode === 'fly'} ariaLabel={mode === 'fly' ? 'Stop flying, return to orbit' : 'Fly above the surface'}
          onClick={() => onToggleMode('fly')}>
          <OrbLabel>{mode === 'fly' ? 'ORBIT' : 'FLY'}</OrbLabel>
        </OrbButton>
        <OrbButton accent={accent} ariaLabel="RETURN TO ORBIT" onClick={onExit}>
          <OrbLabel>RETURN</OrbLabel>
        </OrbButton>
      </div>

      {mode === 'walk' && horse && (
        <HorseOrbs horse={horse} accent={accent}
          style={{ left: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 150px)' }} />
      )}
      {mode !== 'orbit' && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <div style={{ pointerEvents: 'auto' }}>
            <TouchControls inputRef={inputRef} fly={mode === 'fly'} />
          </div>
        </div>
      )}
    </div>
  );
}
