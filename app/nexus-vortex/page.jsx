'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RocketIcon, RotateIcon } from "@/lib/hermes-icons";
import { SATELLITES } from "@/lib/i18n/satellites";
import { prettifyKey } from "@/lib/tour/itinerary";
import { pickVortexWraps } from "@/lib/vortex/wraps";
import { wrapBackground } from "@/lib/nexus-vortex/wraps";
import { VORTEX_RIDE_MS } from './lib/tube.js';
import VortexTubeRide from './components/VortexTubeRide.jsx';
import { supabase } from "@/lib/supabase";
import { CHARACTERS } from "@/lib/characters/roster";
import {
  LANDING_PERSPECTIVE_KEY,
  LANDING_CHARACTER_KEY,
  LANDING_DEFAULT_PERSPECTIVE,
} from "@/lib/fintrac-explanation";

// Nexus Vortex — fast travel for Olympus (Merlin, 2026-10-29).
// Pick a destination (or let the vortex decide), drop into the spinning
// vortex tube, and step through on arrival. The tube spins around the
// rider; the rider does not spin — the camera auto-fixes forward so the
// destination renders in front of them at the ride's end. Every ride
// wears two different random ecosystem skins: one outside (watchers),
// one inside (the rider).

// Every registered program is a destination, except the vortex
// itself — flying to yourself is a circle.
const DESTINATIONS = SATELLITES.filter((s) => s.key !== 'nexus-vortex')
  .map((s) => ({ key: s.key, route: s.route, name: prettifyKey(s.key) }))
  .sort((a, b) => a.name.localeCompare(b.name));

const initials = (name) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export default function NexusVortexPage() {
  const router = useRouter();
  const [phase, setPhase] = useState('pick'); // pick | flying | arrived
  const [query, setQuery] = useState('');
  const [destination, setDestination] = useState(null);
  // The skin chain: each ride's pair bans the previous pair's files,
  // so no texture ever appears in back-to-back vortexes.
  const skinsRef = useRef(null);
  // The rider's landing prefs: 3rd person shows their character in front
  // of them in the tube; 1st person keeps the ride as-is.
  const [riderPrefs, setRiderPrefs] = useState({
    perspective: LANDING_DEFAULT_PERSPECTIVE,
    characterPreview: null,
  });

  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) return;
        const res = await fetch('/api/ui-state', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        const prefs = (body && body.preferences) || {};
        const perspective =
          prefs[LANDING_PERSPECTIVE_KEY] === '1st' || prefs[LANDING_PERSPECTIVE_KEY] === '3rd'
            ? prefs[LANDING_PERSPECTIVE_KEY]
            : LANDING_DEFAULT_PERSPECTIVE;
        const character = CHARACTERS.find((c) => c.id === prefs[LANDING_CHARACTER_KEY]) || null;
        setRiderPrefs({ perspective, characterPreview: character ? character.preview : null });
      } catch {
        /* defaults stand */
      }
    })();
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q
      ? DESTINATIONS.filter((d) =>
          d.name.toLowerCase().includes(q) || d.key.toLowerCase().includes(q))
      : DESTINATIONS;
    return pool; // every program — the list scrolls, nothing hides
  }, [query]);

  const beginFlight = useCallback((dest) => {
    if (!dest) return;
    // iOS Safari "Search" pill (Merlin, Nov 16): the pick-phase search
    // field unmounts when the flight starts, and Safari leaves its
    // floating "Search" pill on screen when a focused search field is
    // removed while focused — the same mechanism as the Erebus jump
    // sheet (app/erebus/page.jsx) and the Earth 1 menu (app/page.jsx).
    // Blur first so the pill never strands. Both flight paths
    // (a destination tap, Surprise me) funnel through here.
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setDestination(dest);
    setQuery('');
    skinsRef.current = pickVortexWraps(skinsRef.current);
    setPhase('flying');
  }, []);

  const surpriseMe = useCallback(() => {
    const pick = DESTINATIONS[Math.floor(Math.random() * DESTINATIONS.length)];
    beginFlight(pick);
  }, [beginFlight]);

  const stepThrough = useCallback(() => {
    if (destination) router.push(destination.route);
  }, [destination, router]);

  const pickAnother = useCallback(() => {
    setDestination(null);
    setPhase('pick');
  }, []);

  const rideDone = useCallback(() => setPhase('arrived'), []);

  return (
    <main style={styles.page}>
      {phase === 'pick' && (
        <div style={styles.intro}>
          <p style={styles.kicker}>Nexus Vortex</p>
          <h1 style={styles.h1}>Where to?</h1>
          <p style={styles.sub}>
            Fast travel for all of Olympus. Pick any program and the vortex
            flies you there — or let the vortex decide.
          </p>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search programs…"
            aria-label="Search destinations"
            style={styles.search}
          />
          <p style={styles.count} role="status">
            {query.trim()
              ? `${matches.length} of ${DESTINATIONS.length} programs match`
              : `All ${DESTINATIONS.length} programs — scroll the orbs, or search`}
          </p>
          <div style={{ ...styles.list, ...wrapBackground('orb-well', 0.96) }} role="listbox" aria-label="Destinations">
            {matches.map((d) => (
              <button key={d.key} type="button" role="option" aria-selected="false"
                onClick={() => beginFlight(d)} style={styles.orbWrap}
                aria-label={`Fly to ${d.name}`}>
                <span style={styles.orb} aria-hidden="true">{initials(d.name)}</span>
                <span style={styles.orbLabel}>{d.name}</span>
              </button>
            ))}
            {matches.length === 0 && (
              <p style={styles.noMatch}>No program matches that — try another word.</p>
            )}
          </div>
          <button type="button" style={{ ...styles.orbWrap, marginTop: 14 }} onClick={surpriseMe}
            aria-label="Surprise me — random destination">
            <span style={{ ...styles.orb, ...styles.orbGold }} aria-hidden="true">🎲</span>
            <span style={styles.orbLabel}>Surprise me</span>
          </button>
          <p style={styles.hint}>The tube spins around you — you stay steady, facing forward.</p>
        </div>
      )}

      {phase === 'flying' && skinsRef.current && (
        <VortexTubeRide
          outsideSkin={skinsRef.current.outside}
          insideSkin={skinsRef.current.inside}
          destinationName={destination ? destination.name : ''}
          durationMs={VORTEX_RIDE_MS}
          onDone={rideDone}
          characterPreview={riderPrefs.characterPreview}
          perspective={riderPrefs.perspective}
        />
      )}

      {phase === 'arrived' && destination && (
        <div style={styles.portal} role="dialog" aria-label="Arrival">
          <p style={styles.kicker}>You arrived</p>
          <h2 style={styles.portalH}>{destination.name}</h2>
          <p style={styles.portalP}>
            The vortex held steady all the way. Step through when you're ready.
          </p>
          <button type="button" style={styles.orbWrap} onClick={stepThrough} aria-label="Step through">
            <span style={{ ...styles.orb, ...styles.orbGold }} aria-hidden="true"><RocketIcon size={20} /></span>
            <span style={styles.orbLabel}>Step through</span>
          </button>
          <p style={styles.hint}>
            <button type="button" onClick={pickAnother} style={styles.orbWrap} aria-label="Fly somewhere else">
              <span style={styles.orb} aria-hidden="true"><RotateIcon size={18} /></span>
              <span style={styles.orbLabel}>Fly elsewhere</span>
            </button>
          </p>
        </div>
      )}
      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" style={{ height: 'calc(4.5rem + env(safe-area-inset-bottom))' }} />
    </main>
  );
}

const styles = {
  page: {
    position: 'fixed', inset: 0, background: '#000', color: '#E0E0E0',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', overflow: 'hidden',
  },
  intro: {
    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px 16px',
    background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.35) 30%, rgba(0,0,0,0.8) 100%), url(/images/nexus-vortex/bg.webp)',
    backgroundSize: 'auto, cover', backgroundPosition: 'center',
  },
  kicker: { letterSpacing: '6px', textTransform: 'uppercase', color: '#ffd700', fontSize: '12px', margin: '0 0 10px' },
  h1: { fontSize: 'clamp(2rem, 6vw, 3.4rem)', margin: '0 0 12px', letterSpacing: '4px', color: '#fff' },
  sub: { color: '#c8ccd4', fontSize: '0.98rem', margin: '0 0 18px', lineHeight: 1.55, maxWidth: '420px' },
  hint: { color: '#555', fontSize: '0.8rem', marginTop: '16px' },
  search: {
    width: 'min(92vw, 380px)', padding: '12px 18px', marginBottom: '12px',
    background: '#05060a', border: '1px solid rgba(255,215,0,0.35)',
    borderRadius: '999px', color: '#fff', fontSize: '1rem', outline: 'none',
  },
  count: { color: '#ffd700', fontSize: '0.82rem', letterSpacing: '1px', margin: '0 0 10px' },
  // Opaque scrolling well: orbs never ghost over the backdrop mid-scroll.
  list: {
    width: 'min(94vw, 420px)', maxHeight: '42vh', overflowY: 'auto',
    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))',
    gap: '10px 4px', padding: '14px 10px', borderRadius: '24px',
    background: '#05060a', border: '1px solid rgba(255,215,0,0.28)',
    WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain',
  },
  orbWrap: {
    background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
    fontFamily: 'inherit', WebkitTapHighlightColor: 'transparent',
  },
  orb: {
    width: '54px', height: '54px', borderRadius: '50%', flex: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'radial-gradient(circle at 50% 35%, #1c2440, #05060a 72%)',
    border: '1px solid rgba(255,215,0,0.55)', color: '#ffd700',
    fontSize: '0.95rem', fontWeight: 700, letterSpacing: '1px',
    boxShadow: 'inset 0 0 14px rgba(0,0,0,0.8)',
  },
  orbGold: { border: '2px solid #ffd700', boxShadow: '0 0 16px rgba(255,215,0,0.45)' },
  orbLabel: {
    fontSize: '0.68rem', lineHeight: 1.15, color: '#e8e4d8', textAlign: 'center',
    maxWidth: '84px', overflowWrap: 'anywhere',
  },
  noMatch: { color: '#9aa', fontSize: '0.9rem', textAlign: 'center', margin: '12px 0', gridColumn: '1 / -1' },
  portal: {
    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
    width: 'min(92vw, 480px)', background: '#040408',
    border: '2px solid #ffd700', borderRadius: '24px', padding: '36px 28px', textAlign: 'center',
    boxShadow: '0 0 40px rgba(212,175,55,.25)',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
  },
  portalH: { color: '#fff', fontSize: '1.5rem', margin: '0 0 12px', letterSpacing: '2px' },
  portalP: { color: '#c8ccd4', fontSize: '0.92rem', lineHeight: 1.7, margin: '0 0 24px' },
};
