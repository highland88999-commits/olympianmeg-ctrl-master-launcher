// components/mars2/Mars2Compass.jsx
// MARS 2 COMPASS (Merlin, Nov 25, 2026).
//
// A horizontal carousel compass pinned to the TOP of the Mars 2
// screen — a header strip, not an under-screen control, so it is
// not bound by the orb law (it is a navigation instrument, and its
// markers are map pins, not buttons). It carries:
//   · the heading (N/NE/E… + degrees) and a centre caret;
//   · a HOME marker, GREEN, for the user's own outpost;
//   · a marker per friend with a placed outpost, BLUE — tapping
//     one opens a minimizable overlay naming whose outpost it is,
//     with its distance and bearing, and a GUIDE switch that pins
//     it as the active guidance target;
//   · a marker per MINING AREA (Merlin, Dec 16, 2026 — first-time
//     builders could not find the mines): ⛏ IRON rust, ◆ SILICA
//     violet, ⬡ TITAN silver, ❄ ICE blue, each with its distance
//     on the strip, ALWAYS shown — outside the window it clamps
//     to that edge with a ◀/▶ turn arrow. Tapping one opens the
//     same overlay + GUIDE. The ⓘ INFO orb on the strip explains
//     every marker in a legend overlay.
// The strip shows 120° of bearing either side of the heading and
// wraps like a carousel. Everything below it — roverbar, Thule
// pill, HP pill, build panel, fullscreen orb — sits
// MARS2_COMPASS_TOP_OFFSET_PX lower, so nothing overlaps.
// The page owns the pose, the markers and the overlay state; this
// component only renders them. The math lives in lib/mars2/compass.js.

'use client';
import { useMemo, useState } from 'react';
import { compassMarkers, compassTicks, compassPoint, mineCompassTargets, layoutCompassMarkers } from '@/lib/mars2/compass';

/** The compass strip's height. 56 since Dec 16, 2026: mine
 *  markers carry a distance label under the icon, and at 46 the
 *  label clipped against the strip's bottom edge (the same fix
 *  Blade Runner's compass took Dec 15). */
export const MARS2_COMPASS_H_PX = 72; // two label rows (Dec 16 overlap fix)
/** How far the top controls shift down to clear the strip. */
export const MARS2_COMPASS_TOP_OFFSET_PX = 80;

const ACCENT = '#e07840';
const HOME_GREEN = '#9dffb0';
const FRIEND_BLUE = '#7fd4ff';

function markerColor(m) {
  if (!m) return ACCENT;
  if (m.kind === 'mine') return m.color || '#ffd24d';
  return m.kind === 'home' ? HOME_GREEN : FRIEND_BLUE;
}
function markerGlyph(m) {
  if (m.kind === 'mine') return m.icon || '⛏';
  return '⬢';
}

export default function Mars2Compass({
  headingDeg = 0,
  position = null,
  home = null,
  friends = [],
  miningAreas = [],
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
  const targets = useMemo(() => {
    const list = [];
    if (home) list.push({ id: 'home', kind: 'home', label: 'HOME — ARES OUTPOST', name: 'Home', x: home.x, z: home.z });
    for (const f of friends || []) {
      list.push({
        id: `friend-${f.user_id}`, kind: 'friend', label: `${f.display_name || f.username || 'Friend'}'s outpost`,
        name: f.display_name || f.username || 'Friend', userId: f.user_id, x: f.x, z: f.z,
      });
    }
    for (const t of mineCompassTargets(miningAreas)) list.push(t);
    return list;
  }, [home, friends, miningAreas]);

  const markers = useMemo(() => {
    if (!position) return [];
    return compassMarkers({ headingDeg, position, targets, halfWidthDeg: 60 });
  }, [headingDeg, position, targets]);

  const ticks = useMemo(() => compassTicks(headingDeg, 60, 15, 45), [headingDeg]);

  // Display layout: mines always shown (edge-clamped with a turn
  // arrow when behind/outside the window), labels queued apart so
  // nothing stacks. Home/friends still hide offscreen.
  const stripMarkers = useMemo(() => layoutCompassMarkers(markers), [markers]);
  const mineMarkers = useMemo(() => markers.filter((m) => m.kind === 'mine'), [markers]);
  const [infoOpen, setInfoOpen] = useState(false);

  const guided = guidanceId ? markers.find((m) => m.id === guidanceId) || null : null;
  // The overlay reads the LIVE marker (distance/bearing as you
  // walk), not the snapshot from the tap.
  const liveSelected = selectedMarker
    ? markers.find((m) => m.id === selectedMarker.id) || selectedMarker
    : null;
  const point = compassPoint(headingDeg);
  const headingText = `${point} · ${Math.round((((headingDeg % 360) + 360) % 360))}°`;

  return (
    <>
    <div
      role="group"
      aria-label="Mars 2 compass"
      style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: MARS2_COMPASS_H_PX, zIndex: 7,
        background: 'linear-gradient(rgba(16,7,3,0.94), rgba(16,7,3,0.88))',
        borderBottom: `1px solid ${ACCENT}`, overflow: 'hidden',
        color: '#f0dcc8', fontSize: 11, letterSpacing: 2,
      }}
    >
      {/* Heading readout, left. */}
      <div style={{
        position: 'absolute', left: 10, top: 5,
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
          position: 'absolute', left: `${t.xFrac * 100}%`, top: t.major ? 4 : 8,
          transform: 'translateX(-50%)', textAlign: 'center', pointerEvents: 'none',
        }}>
          <div style={{
            width: 1, height: t.major ? 12 : 7, margin: '0 auto',
            background: t.major ? '#f0dcc8' : 'rgba(240,220,200,0.45)',
          }} />
          {t.label && (
            <div style={{ fontSize: 10, color: '#f0dcc8', marginTop: 2, textShadow: '0 1px 4px #000' }}>{t.label}</div>
          )}
        </div>
      ))}
      {/* Markers — home/friend diamonds, mine icons with distance.
          Mines are always on the strip: outside the window they
          clamp to that edge and wear a ◀/▶ turn arrow. */}
      {stripMarkers.map((m) => {
        const isMine = m.kind === 'mine';
        const color = markerColor(m);
        const isGuided = guided && guided.id === m.id;
        const isSelected = selectedMarker && selectedMarker.id === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelectMarker && onSelectMarker(m)}
            aria-label={`${m.label}, ${m.distance} ${m.point}${m.edgeSide ? `, turn ${m.edgeSide}` : ''}`}
            aria-pressed={isSelected}
            title={`${m.label} — ${m.distance} ${m.point}`}
            style={{
              position: 'absolute', left: `${m.displayXFrac * 100}%`, top: m.labelRow ? 44 : 22,
              transform: 'translateX(-50%)', zIndex: 3,
              width: 22, height: 27, padding: 0, cursor: 'pointer',
              background: 'transparent', border: 'none',
            }}
          >
            {isMine ? (
              <span aria-hidden="true" style={{
                display: 'block', fontSize: 14, lineHeight: 1, color,
                textShadow: isGuided ? `0 0 10px ${color}, 0 1px 4px #000` : `0 0 6px ${color}, 0 1px 4px #000`,
                outline: isSelected ? '2px solid #fff' : 'none', outlineOffset: 1, borderRadius: 4,
              }}>
                {m.edgeArrow ? `${m.edgeArrow}${m.icon}` : m.icon}
              </span>
            ) : (
              <span aria-hidden="true" style={{
                display: 'block', width: 12, height: 12, margin: '2px auto 0',
                background: color, transform: 'rotate(45deg)',
                border: isSelected ? '2px solid #fff' : `1px solid ${color}`,
                boxShadow: isGuided ? `0 0 10px 2px ${color}` : `0 0 6px ${color}`,
              }} />
            )}
            <span aria-hidden="true" style={{
              display: 'block', fontSize: 9, color, marginTop: 2,
              textShadow: '0 1px 4px #000', whiteSpace: 'nowrap', fontWeight: isMine ? 700 : 400,
            }}>
              {m.kind === 'home' ? 'HOME' : isMine ? `${m.name} ${m.distance}` : m.name}
            </span>
          </button>
        );
      })}
      {/* Guidance line — the active target, with its distance. */}
      {guided && (
        <div style={{
          position: 'absolute', right: 46, top: '50%', transform: 'translateY(-50%)',
          color: markerColor(guided),
          fontWeight: 700, whiteSpace: 'nowrap', zIndex: 2, display: 'flex', gap: 8, alignItems: 'center',
        }}>
          <span>→ {guided.label.length > 14 ? `${guided.label.slice(0, 12)}…` : guided.label} · {guided.distance} {guided.point}</span>
          <button
            type="button" onClick={() => onClearGuide && onClearGuide()}
            aria-label="Stop guiding to this marker"
            style={{
              background: 'transparent', border: `1px solid ${ACCENT}`, color: '#f0dcc8',
              borderRadius: 999, width: 20, height: 20, fontSize: 11, lineHeight: 1,
              cursor: 'pointer', padding: 0,
            }}
          >✕</button>
        </div>
      )}
      {/* INFO orb — the legend: what every marker means. A plain
          circle, top-right of the strip, clear of the guidance
          line (which parks left of it). */}
      <button
        type="button"
        onClick={() => setInfoOpen((o) => !o)}
        aria-label="Compass information — what the markers mean"
        aria-pressed={infoOpen}
        title="What the compass markers mean"
        style={{
          position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', zIndex: 4,
          width: 30, height: 30, borderRadius: '50%', padding: 0, cursor: 'pointer',
          background: infoOpen ? ACCENT : 'rgba(16,7,3,0.9)',
          border: `1px solid ${ACCENT}`, color: infoOpen ? '#160a04' : '#f0dcc8',
          fontSize: 13, fontWeight: 700, lineHeight: 1,
        }}
      >i</button>
    </div>

      {/* Friend / home overlay — a SIBLING of the strip, not a child:
          the strip clips its overflow, so an overlay inside it would
          be cut off at 46 px. It is positioned against the stage
          instead. Minimizable, pinned header outside the body (the
          overlay-minimize law: the minimize button never scrolls
          away, and nothing force-reopens it). */}
      {liveSelected && !overlayMinimized && (
        <div
          role="dialog"
          aria-label={`${liveSelected.label} — marker details`}
          style={{
            position: 'absolute', top: MARS2_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 8, width: 'min(320px, 92%)',
            background: 'linear-gradient(rgba(16,7,3,0.97), rgba(16,7,3,0.97))',
            border: `1px solid ${markerColor(liveSelected)}`,
            borderRadius: 12, padding: '10px 12px', color: '#f0dcc8',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <b style={{ color: markerColor(liveSelected), letterSpacing: 2, fontSize: 12 }}>
              {markerGlyph(liveSelected)} {liveSelected.kind === 'home' ? 'HOME' : liveSelected.kind === 'mine' ? 'MINING AREA' : 'FRIEND'}
            </b>
            <span style={{ display: 'flex', gap: 6 }}>
              <button
                type="button" onClick={() => onMinimizeOverlay && onMinimizeOverlay()}
                aria-label="Minimize marker details"
                style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#f0dcc8', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0 }}
              >—</button>
              <button
                type="button" onClick={() => onCloseOverlay && onCloseOverlay()}
                aria-label="Close marker details"
                style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#f0dcc8', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0 }}
              >✕</button>
            </span>
          </div>
          <div style={{ marginTop: 6, lineHeight: 1.6, fontSize: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{liveSelected.label}</div>
            <div style={{ color: '#c99a78' }}>
              {liveSelected.distance} away · bearing {Math.round(liveSelected.bearing)}° {liveSelected.point}
            </div>
            <div style={{ color: '#c99a78' }}>
              {liveSelected.kind === 'mine'
                ? `Follow the ${liveSelected.icon} marker to the ${liveSelected.resource} ground, open BUILD inside the area, and stake your mine — your first mine in each area is free.`
                : 'Follow the compass marker to travel there.'}
            </div>
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => (guided ? onClearGuide && onClearGuide() : onGuide && onGuide(liveSelected))}
              aria-pressed={!!guided}
              style={{
                background: guided ? ACCENT : 'transparent', color: guided ? '#160a04' : '#f0dcc8',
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
      {liveSelected && overlayMinimized && (
        <button
          type="button"
          onClick={() => onExpandOverlay && onExpandOverlay()}
          aria-label={`Expand marker details for ${liveSelected.label}`}
          style={{
            position: 'absolute', top: MARS2_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 8,
            background: 'linear-gradient(rgba(16,7,3,0.97), rgba(16,7,3,0.97))',
            border: `1px solid ${markerColor(liveSelected)}`,
            color: '#f0dcc8', borderRadius: 999, padding: '6px 12px',
            fontSize: 11, letterSpacing: 1, cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          {markerGlyph(liveSelected)} {liveSelected.label} ▲
        </button>
      )}
      {/* INFO legend — sibling of the strip like the marker
          overlay, so the strip never clips it. */}
      {infoOpen && (
        <div
          role="dialog"
          aria-label="Compass information"
          style={{
            position: 'absolute', top: MARS2_COMPASS_TOP_OFFSET_PX + 8, left: '50%',
            transform: 'translateX(-50%)', zIndex: 9, width: 'min(340px, 92%)',
            background: 'linear-gradient(rgba(16,7,3,0.97), rgba(16,7,3,0.97))',
            border: `1px solid ${ACCENT}`, borderRadius: 12, padding: '10px 12px',
            color: '#f0dcc8', boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
            maxHeight: '70dvh', overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <b style={{ color: ACCENT, letterSpacing: 2, fontSize: 12 }}>COMPASS — FINDING THE MINES</b>
            <button
              type="button" onClick={() => setInfoOpen(false)}
              aria-label="Close compass information"
              style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#f0dcc8', borderRadius: 999, width: 24, height: 24, fontSize: 12, lineHeight: 1, cursor: 'pointer', padding: 0, flexShrink: 0 }}
            >✕</button>
          </div>
          <div style={{ marginTop: 6, lineHeight: 1.6, fontSize: 12, color: '#e8d5c0' }}>
            <div>The four mining areas always ride the compass, each with its distance. Turn until a marker sits under the centre ▼, then walk straight at it.</div>
            {mineMarkers.map((m) => (
              <div key={m.id} style={{ marginTop: 4 }}>
                <span style={{ color: m.color, fontWeight: 700 }}>{m.icon} {m.name}</span>
                {' — '}{m.label.split(' — ')[0]}, {m.resource.toLowerCase()}, {m.distance} {m.point} from here.
              </div>
            ))}
            <div style={{ marginTop: 6 }}>A marker pinned to the edge with ◀ or ▶ is outside your view — turn that way and it slides onto the strip. Tap any marker, then GUIDE ME THERE, to pin it while you travel.</div>
            <div style={{ marginTop: 6 }}>Inside a mining area, open BUILD and stake your mine — your first mine in each area is free. The green ◆ is home; blue diamonds are friends&apos; outposts.</div>
          </div>
        </div>
      )}
    </>
  );
}
