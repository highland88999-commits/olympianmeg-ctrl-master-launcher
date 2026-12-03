// components/earth2/Earth2Compass.jsx
// EARTH 2 COMPASS (Merlin, Dec 2, 2026).
//
// Mars 2's top compass strip, adapted to Earth 2 — the same strip,
// the same math (lib/mars2/compass.js — one shared implementation,
// no second copy), Earth 2's markers:
//   · HOME base — GOLDEN
//   · friends' bases — BLUE
//   · John Hammond (Royal Tyrrell Museum) — SILVER
//   · Transylvania (Castle Dracula) — RED
//   · the OCEAN (nearest coast — the rim is the sea) — TEAL
// A header strip, not an under-screen control, so it is not bound
// by the orb law (it is a navigation instrument, and its markers
// are map pins, not buttons). It carries the heading (N/NE/E… +
// degrees) and a centre caret; tapping a marker opens a
// minimizable overlay naming the place, with its distance and
// bearing, and a GUIDE switch that pins it as the active guidance
// target. The strip shows 120° of bearing either side of the
// heading and wraps like a carousel. Everything below it — the
// concourse panels, the steal button, the backpack home — sits
// E2_COMPASS_TOP_OFFSET_PX lower, so nothing overlaps.
// The page owns the pose, the markers and the overlay state; this
// component only renders them. The target list lives in
// lib/earth2/compass-targets.js.

'use client';
import { useMemo } from 'react';
import { compassMarkers, compassTicks, compassPoint } from '@/lib/mars2/compass';
import { earth2CompassTargets } from '@/lib/earth2/compass-targets';

/** The compass strip's height. */
export const E2_COMPASS_H_PX = 46;
/** How far the top controls shift down to clear the strip. */
export const E2_COMPASS_TOP_OFFSET_PX = 54;

const ACCENT = '#d8b25c';
const MARKER_COLORS = {
  home: '#ffd97a',
  friend: '#7fd4ff',
  hammond: '#d7dde8',
  transylvania: '#ff6b6b',
  ocean: '#5eead4',
};
const MARKER_KIND_LABEL = {
  home: '⬢ HOME',
  friend: '⬢ FRIEND',
  hammond: '⬢ HAMMOND',
  transylvania: '⬢ TRANSYLVANIA',
  ocean: '⬢ OCEAN',
};

export default function Earth2Compass({
  headingDeg = 0,
  position = null,
  home = null,
  friends = [],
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
  const targets = useMemo(
    () => earth2CompassTargets({ home, friends, position }),
    [home, friends, position],
  );

  const markers = useMemo(() => {
    if (!position) return [];
    return compassMarkers({ headingDeg, position, targets, halfWidthDeg: 60 });
  }, [headingDeg, position, targets]);

  const ticks = useMemo(() => compassTicks(headingDeg, 60, 15, 45), [headingDeg]);

  const guided = guidanceId ? markers.find((m) => m.id === guidanceId) || null : null;
  const point = compassPoint(headingDeg);
  const headingText = `${point} · ${Math.round((((headingDeg % 360) + 360) % 360))}°`;

  return (
    <>
    <div
      role="group"
      aria-label="Earth 2 compass"
      style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: E2_COMPASS_H_PX, zIndex: 40,
        background: 'linear-gradient(rgba(10,20,16,0.94), rgba(10,20,16,0.88))',
        borderBottom: `1px solid ${ACCENT}`, overflow: 'hidden',
        color: '#e8e4d8', fontSize: 11, letterSpacing: 2,
      }}
    >
      {/* Heading readout, left. */}
      <div style={{
        position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
        color: ACCENT, fontWeight: 700, whiteSpace: 'nowrap', zIndex: 2,
        textShadow: '0 1px 4px #000',
      }}>
        {headingText}
      </div>
      {/* Centre caret — dead ahead. */}
      <div aria-hidden="true" style={{
        position: 'absolute', left: '50%', top: 2, transform: 'translateX(-50%)',
        color: ACCENT, fontSize: 10, lineHeight: 1, zIndex: 2,
      }}>▼</div>
      {/* Bearing ticks. */}
      {ticks.map((t) => (
        <div key={t.bearing} aria-hidden="true" style={{
          position: 'absolute', left: `${t.xFrac * 100}%`, top: t.major ? 14 : 20,
          transform: 'translateX(-50%)', textAlign: 'center', pointerEvents: 'none',
        }}>
          <div style={{
            width: 1, height: t.major ? 12 : 7, margin: '0 auto',
            background: t.major ? '#e8e4d8' : 'rgba(232,228,216,0.45)',
          }} />
          {t.label && (
            <div style={{ fontSize: 10, color: '#e8e4d8', marginTop: 2, textShadow: '0 1px 4px #000' }}>{t.label}</div>
          )}
        </div>
      ))}
      {/* Markers — map pins, gold home / blue friends / silver Hammond / red Transylvania / teal ocean. */}
      {markers.filter((m) => !m.offscreen).map((m) => {
        const color = MARKER_COLORS[m.kind] || ACCENT;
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
              position: 'absolute', left: `${m.xFrac * 100}%`, top: 22,
              transform: 'translateX(-50%)', zIndex: 3,
              width: 22, height: 22, padding: 0, cursor: 'pointer',
              background: 'transparent', border: 'none',
            }}
          >
            <span aria-hidden="true" style={{
              display: 'block', width: 12, height: 12, margin: '2px auto 0',
              background: color, transform: 'rotate(45deg)',
              border: isSelected ? '2px solid #fff' : `1px solid ${color}`,
              boxShadow: isGuided ? `0 0 10px 2px ${color}` : `0 0 6px ${color}`,
            }} />
            <span aria-hidden="true" style={{
              display: 'block', fontSize: 9, color, marginTop: 1,
              textShadow: '0 1px 4px #000', whiteSpace: 'nowrap',
            }}>
              {m.kind === 'home' ? 'HOME' : m.name}
            </span>
          </button>
        );
      })}
      {/* Guidance line — the active target, with its distance. */}
      {guided && (
        <div style={{
          position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
          color: MARKER_COLORS[guided.kind] || ACCENT,
          fontWeight: 700, whiteSpace: 'nowrap', zIndex: 2, display: 'flex', gap: 8, alignItems: 'center',
        }}>
          <span>→ {guided.label.length > 14 ? `${guided.label.slice(0, 12)}…` : guided.label} · {guided.distance} {guided.point}</span>
          <button
            type="button" onClick={() => onClearGuide && onClearGuide()}
            aria-label="Stop guiding to this place"
            style={{
              background: 'transparent', border: `1px solid ${ACCENT}`, color: '#e8e4d8',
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
            position: 'absolute', top: E2_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 41, width: 'min(320px, 92%)',
            background: 'linear-gradient(rgba(10,20,16,0.97), rgba(10,20,16,0.97))',
            border: `1px solid ${MARKER_COLORS[selectedMarker.kind] || ACCENT}`,
            borderRadius: 12, padding: '10px 12px', color: '#e8e4d8',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <b style={{ color: MARKER_COLORS[selectedMarker.kind] || ACCENT, letterSpacing: 2, fontSize: 12 }}>
              {MARKER_KIND_LABEL[selectedMarker.kind] || '⬢ PLACE'}
            </b>
            <span style={{ display: 'flex', gap: 6 }}>
              <button
                type="button" onClick={() => onMinimizeOverlay && onMinimizeOverlay()}
                aria-label="Minimize details"
                style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#e8e4d8', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0 }}
              >—</button>
              <button
                type="button" onClick={() => onCloseOverlay && onCloseOverlay()}
                aria-label="Close details"
                style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#e8e4d8', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0 }}
              >✕</button>
            </span>
          </div>
          <div style={{ marginTop: 6, lineHeight: 1.6, fontSize: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{selectedMarker.label}</div>
            <div style={{ color: '#b8b39a' }}>
              {selectedMarker.distance} away · bearing {Math.round(selectedMarker.bearing)}° {selectedMarker.point}
            </div>
            <div style={{ color: '#b8b39a' }}>Follow the compass marker to travel there.</div>
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => (guided ? onClearGuide && onClearGuide() : onGuide && onGuide(selectedMarker))}
              aria-pressed={!!guided}
              style={{
                background: guided ? ACCENT : 'transparent', color: guided ? '#0a1410' : '#e8e4d8',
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
            position: 'absolute', top: E2_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 41,
            background: 'linear-gradient(rgba(10,20,16,0.97), rgba(10,20,16,0.97))',
            border: `1px solid ${MARKER_COLORS[selectedMarker.kind] || ACCENT}`,
            color: '#e8e4d8', borderRadius: 999, padding: '6px 12px',
            fontSize: 11, letterSpacing: 1, cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          ⬢ {selectedMarker.label} ▲
        </button>
      )}
    </>
  );
}
