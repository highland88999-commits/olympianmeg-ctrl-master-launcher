// components/blade-runner/BladeRunnerCompass.jsx
// BLADE RUNNER COMPASS (Merlin, Dec 6, 2026 — compass addition to the
// camera+light round).
//
// Mars 2's top compass strip, adapted to Blade Runner — the same strip,
// the same math (lib/mars2/compass.js — one shared implementation, no
// second copy), Blade Runner's markers: the three cities, one colour
// each (colour is the map):
//   · Teal City (Los Angeles) — CYAN
//   · Gold City (Tyrell Reach) — GOLD
//   · Orange City (Las Vegas Dust) — ORANGE
// Building markers (Dec 7, 2026 — roofs round, the big 3: Tyrell HQ,
// the Bradbury, Wallace Tower) are ROUND pins with the building name,
// never the city diamonds — a different shape, so the two never read
// as each other. A building wears its city's colour.
// A header strip, not an under-screen control, so it is not bound by
// the orb law (it is a navigation instrument, and its markers are map
// pins, not buttons). It carries the heading (N/NE/E… + degrees) and a
// centre caret; tapping a marker opens a minimizable overlay naming
// the city, with its distance and bearing, and a GUIDE switch that
// pins it as the active guidance target. The strip shows 120° of
// bearing either side of the heading and wraps like a carousel.
// Everything below it — the Leave orb, the soul chip, the world
// title, the fullscreen orb — sits BR_COMPASS_TOP_OFFSET_PX lower,
// so nothing overlaps.
// The page owns the pose, the markers and the overlay state; this
// component only renders them. The target list lives in
// lib/blade-runner/compass-targets.js.

'use client';
import { useMemo } from 'react';
import { compassMarkers, compassTicks, compassPoint } from '@/lib/mars2/compass';
import { bladeRunnerCompassTargets, brCompassMarkerColor } from '@/lib/blade-runner/compass-targets';
import { clampCompassXFrac, deconflictCompassMarkers } from '@/lib/blade-runner/combat';

/** The compass strip's height. 56 since Dec 15, 2026: at 46 the
 *  marker labels clipped ~2 px against the strip's bottom edge. */
export const BR_COMPASS_H_PX = 56;
/** How far the top controls shift down to clear the strip. */
export const BR_COMPASS_TOP_OFFSET_PX = 64;

const ACCENT = '#00e5ff';
const MARKER_KIND_LABEL = {
  'teal-city': '⬢ TEAL CITY',
  'gold-city': '⬢ GOLD CITY',
  'orange-city': '⬢ ORANGE CITY',
};
const MARKER_ID_LABEL = {
  'building-tyrell-hq': '● TYRELL HQ',
  'building-bradbury': '● THE BRADBURY',
  'building-wallace-tower': '● WALLACE TOWER',
  'umbrella-teal-city': '☂ UMBRELLA CORP',
  'umbrella-gold-city': '☂ UMBRELLA CORP',
  'umbrella-orange-city': '☂ UMBRELLA CORP',
};
function markerKindLabel(marker) {
  return MARKER_ID_LABEL[marker.id] || MARKER_KIND_LABEL[marker.kind] || '⬢ CITY';
}
function markerGlyph(marker) {
  return marker.kind === 'umbrella' ? '☂' : marker.kind === 'building' ? '●' : '⬢';
}

export default function BladeRunnerCompass({
  headingDeg = 0,
  position = null,
  guidanceId = null,
  selectedMarker = null,
  overlayMinimized = false,
  onSelectMarker,
  onCloseOverlay,
  onMinimizeOverlay,
  onExpandOverlay,
  onGuide,
  onClearGuide,
}) {
  const targets = useMemo(() => bladeRunnerCompassTargets(), []);

  const markers = useMemo(() => {
    if (!position) return [];
    return compassMarkers({ headingDeg, position, targets, halfWidthDeg: 60 });
  }, [headingDeg, position, targets]);

  // Deconfliction (Dec 15, 2026): WALLACE stands at the Gold City
  // centre, so its pin and the GOLD diamond share a bearing from
  // everywhere and their labels sat on each other. Colliding
  // markers yield — building pin over city diamond, nearer over
  // farther (lib/blade-runner/combat.js).
  const stripMarkers = useMemo(() => deconflictCompassMarkers(markers), [markers]);

  const ticks = useMemo(() => compassTicks(headingDeg, 60, 15, 45), [headingDeg]);

  const guided = guidanceId ? markers.find((m) => m.id === guidanceId) || null : null;
  const point = compassPoint(headingDeg);
  const headingText = `${point} · ${Math.round((((headingDeg % 360) + 360) % 360))}°`;

  return (
    <>
    <div
      role="group"
      aria-label="Blade Runner compass"
      style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: BR_COMPASS_H_PX, zIndex: 40,
        background: 'linear-gradient(rgba(13,20,32,0.94), rgba(13,20,32,0.88))',
        borderBottom: `1px solid ${ACCENT}`, overflow: 'hidden',
        color: '#dfe8f0', fontSize: 11, letterSpacing: 2,
      }}
    >
      {/* Heading readout, left. */}
      <div style={{
        position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
        color: ACCENT, fontWeight: 700, whiteSpace: 'nowrap', zIndex: 4,
        textShadow: '0 1px 4px #000', background: 'rgba(13,20,32,0.92)',
        padding: '2px 6px', borderRadius: 999,
      }}>
        {headingText}
      </div>
      {/* Centre caret — dead ahead. */}
      <div aria-hidden="true" style={{
          position: 'absolute', left: '50%', top: 3, transform: 'translateX(-50%)',
        color: ACCENT, fontSize: 10, lineHeight: 1, zIndex: 2,
      }}>▼</div>
      {/* Bearing ticks. */}
      {ticks.map((t) => (
        <div key={t.bearing} aria-hidden="true" style={{
          position: 'absolute', left: `${t.xFrac * 100}%`, top: t.major ? 16 : 22,
          transform: 'translateX(-50%)', textAlign: 'center', pointerEvents: 'none',
        }}>
          <div style={{
            width: 1, height: t.major ? 12 : 7, margin: '0 auto',
            background: t.major ? '#dfe8f0' : 'rgba(223,232,240,0.45)',
          }} />
          {t.label && (
            <div style={{ fontSize: 10, color: '#dfe8f0', marginTop: 2, textShadow: '0 1px 4px #000' }}>{t.label}</div>
          )}
        </div>
      ))}
      {/* City markers — diamonds, cyan teal / gold / orange.
          Building markers — ROUND pins in their city's colour, with
          the building name. Different shape, never confused. */}
      {stripMarkers.map((m) => {
        const color = brCompassMarkerColor(m);
        const isBuilding = m.kind === 'building';
        const isUmbrella = m.kind === 'umbrella';
        const isGuided = guided && guided.id === m.id;
        const isSelected = selectedMarker && selectedMarker.id === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelectMarker && onSelectMarker(m)}
            aria-label={`${m.label}, ${m.distance} ${m.point}`}
            aria-pressed={isSelected}
            title={`${m.label} — ${m.distance} ${m.point}`}
            style={{
              // Edge clamp: the whole label stays on the strip.
              // labelXFrac: deconflicted position — labels never overlap.
              position: 'absolute', left: `${clampCompassXFrac(m.labelXFrac ?? m.xFrac, 0.15) * 100}%`, top: 26,
              transform: 'translateX(-50%)', zIndex: 3,
              width: 22, height: 22, padding: 0, cursor: 'pointer',
              background: 'transparent', border: 'none',
            }}
          >
            <span aria-hidden="true" style={{
              display: 'block', width: 12, height: 12, margin: '2px auto 0',
              background: color,
              transform: isBuilding || isUmbrella ? 'none' : 'rotate(45deg)',
              // Umbrella: red square pin (its mark's read), buildings
              // round, cities diamonds — three shapes, never confused.
              borderRadius: isBuilding ? '50%' : isUmbrella ? 2 : 0,
              border: isSelected ? '2px solid #fff' : `1px solid ${color}`,
              boxShadow: isGuided ? `0 0 10px 2px ${color}` : `0 0 6px ${color}`,
            }} />
            <span aria-hidden="true" style={{
              display: 'block', fontSize: 9, color, marginTop: 1,
              textShadow: '0 1px 4px #000', whiteSpace: 'nowrap',
            }}>
              {m.name}
            </span>
          </button>
        );
      })}
      {/* Guidance line — the active target, with its distance. */}
      {guided && (
        <div style={{
          position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
          color: brCompassMarkerColor(guided),
          fontWeight: 700, whiteSpace: 'nowrap', zIndex: 4, display: 'flex', gap: 8, alignItems: 'center', background: 'rgba(13,20,32,0.92)', padding: '2px 6px', borderRadius: 999,
        }}>
          <span>→ {guided.label.length > 14 ? `${guided.label.slice(0, 12)}…` : guided.label} · {guided.distance} {guided.point}</span>
          <button
            type="button" onClick={() => onClearGuide && onClearGuide()}
            aria-label="Stop guiding to this target"
            style={{
              background: 'transparent', border: `1px solid ${ACCENT}`, color: '#dfe8f0',
              borderRadius: 999, width: 20, height: 20, fontSize: 11, lineHeight: 1,
              cursor: 'pointer', padding: 0,
            }}
          >✕</button>
        </div>
      )}
    </div>

      {/* Marker overlay — a SIBLING of the strip, not a child:
          the strip clips its overflow, so an overlay inside it would
          be cut off at 46 px. It is positioned against the stage
          instead. Minimizable, pinned header outside the body (the
          overlay-minimize law: the minimize button never scrolls
          away, and nothing force-reopens it). */}
      {selectedMarker && !overlayMinimized && (
        <div
          role="dialog"
          aria-label={`${selectedMarker.label} — details`}
          style={{
            position: 'absolute', top: BR_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 41, width: 'min(320px, 92%)',
            background: 'linear-gradient(rgba(13,20,32,0.97), rgba(13,20,32,0.97))',
            border: `1px solid ${brCompassMarkerColor(selectedMarker)}`,
            borderRadius: 12, padding: '10px 12px', color: '#dfe8f0',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <b style={{ color: brCompassMarkerColor(selectedMarker), letterSpacing: 2, fontSize: 12 }}>
              {markerKindLabel(selectedMarker)}
            </b>
            <span style={{ display: 'flex', gap: 6 }}>
              <button
                type="button" onClick={() => onMinimizeOverlay && onMinimizeOverlay()}
                aria-label="Minimize details"
                style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#dfe8f0', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0 }}
              >—</button>
              <button
                type="button" onClick={() => onCloseOverlay && onCloseOverlay()}
                aria-label="Close details"
                style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#dfe8f0', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0 }}
              >✕</button>
            </span>
          </div>
          <div style={{ marginTop: 6, lineHeight: 1.6, fontSize: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{selectedMarker.label}</div>
            <div style={{ color: '#9fb4c4' }}>
              {selectedMarker.distance} away · bearing {Math.round(selectedMarker.bearing)}° {selectedMarker.point}
            </div>
            <div style={{ color: '#9fb4c4' }}>Follow the compass marker to travel there.</div>
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => (guided ? onClearGuide && onClearGuide() : onGuide && onGuide(selectedMarker))}
              aria-pressed={!!guided}
              style={{
                background: guided ? ACCENT : 'transparent', color: guided ? '#0d1420' : '#dfe8f0',
                border: `1px solid ${ACCENT}`, borderRadius: 999, padding: '8px 14px',
                fontSize: 11, letterSpacing: 2, fontWeight: 700, cursor: 'pointer',
              }}
            >
              {guided ? '✓ GUIDING — TAP TO STOP' : 'GUIDE ME THERE'}
            </button>
          </div>
        </div>
      )}
      {/* Minimized overlay chip — the name stays visible, one tap reopens. */}
      {selectedMarker && overlayMinimized && (
        <button
          type="button"
          onClick={() => onExpandOverlay && onExpandOverlay()}
          aria-label={`Expand details for ${selectedMarker.label}`}
          style={{
            position: 'absolute', top: BR_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 41,
            background: 'linear-gradient(rgba(13,20,32,0.97), rgba(13,20,32,0.97))',
            border: `1px solid ${brCompassMarkerColor(selectedMarker)}`,
            color: '#dfe8f0', borderRadius: 999, padding: '6px 12px',
            fontSize: 11, letterSpacing: 1, cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          {markerGlyph(selectedMarker)} {selectedMarker.label} ▲
        </button>
      )}
    </>
  );
}
