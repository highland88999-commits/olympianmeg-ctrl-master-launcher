'use client';
// components/solar/SolarSuite.jsx
// SOLAR SUITE — Round 1 orb/birth + Round 2 building on your
// planets (Merlin Dec 12, 2026; plan §2–§7B, §13 Rounds 1–2).
//
// One plain circle orb in the hub's right-hand column, appearing
// once the user flies past the hub boundary (radius 1500, free
// crossing, no wall). Inside: Create / Bookmarks / Stars tabs.
// Create is the first real birth path: starter system in one tap,
// or star → rings (1–5) → planets (9 archetypes, first 3 pre-built
// free; from-scratch unlimited, never counted) → base interior →
// birth where the user stands. Round 3: systems save to the
// server (device copy is a cache), share links resolve anywhere,
// warp search reads the server registry, bookmarks fast-travel
// at the speed law. Auto-bookmark on birth; the
// newborn system renders in the panel via createUserSystemScene.
// Warp prompt when creating inside another system's boundary —
// offered, never forced. Gate shown plainly when ship/helium is
// missing (built ship + 500 helium, lib/ships/helium.js).

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  SOLAR_ORB_OPTIONS, GO_TO_SHIP_EVENT, goToShipAction,
  createGateLine, shipCostLine,
} from '@/lib/hub/solar-orb-menu';
import { texturePath } from '@/lib/textures/catalog';
import { STAR_TYPES, starById } from '@/lib/solar/stars';
import { starTextureFor } from '@/lib/stars/textures';
import {
  BASE_INTERIOR_OPTIONS, createSystem, findFreeSpace,
  loadSystems, saveSystems, loadBookmarks, saveBookmarks,
  addBookmark, removeBookmark, bookmarkFor, systemSharePath,
  encodeCoordinates,
} from '@/lib/solar/systems';
import {
  PLANET_ARCHETYPES, archetypeById, DEFAULT_RING_COUNT, MAX_RINGS,
  FREE_PREBUILT_PLANETS, PREBUILT_PLANET_PRICE_USD,
  PLANET_SIZE_MIN, PLANET_SIZE_MAX, planetPickPricing, starterSystemSpec,
} from '@/lib/solar/planets';
import { canLeaveHub, heliumFromStar } from '@/lib/ships/helium';
import TexturePicker from './TexturePicker';
import PlanetBuilder from './PlanetBuilder';
import BaseInterior from './BaseInterior';
import {
  ensureSystemStructures, collectorState, creditStarHelium,
  creditLiveHelium, collectStarHelium, isSystemOwner, baseInteriorFor,
} from '@/lib/solar/bases';
import { materialItemFor } from '@/lib/economy/materials';
import { addItem } from '@/lib/backpack/backpack';
import { blueprintsForElement, blueprintById, sizeRangeFor } from '@/lib/solar/blueprints';
import { defaultWrapFor, graphicsAllowance } from '@/lib/solar/wraps';
import { loadFleet, ownsAnyShip } from '@/lib/ships/fleet';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { countItem, removeItem } from '@/lib/backpack/backpack';
import {
  syncSystems, pushSystem, fetchBoundaries, syncStatusLine,
} from '@/lib/solar/sync-client';
import { travelPlan } from '@/lib/solar/sync';
import { systemContext } from '@/lib/solar/alterations';
import { systemCustomGraphics } from '@/lib/solar/custom-graphics';
import {
  reportCustomGraphic, listMyCustomGraphics,
} from '@/lib/solar/custom-graphics-client';

const ORB_FACE = texturePath('solar-suite-orb');
const PANEL_HEADER = texturePath('solar-suite-panel-header');
const TAB_FACES = {
  create: texturePath('solar-suite-tab-create'),
  bookmarks: texturePath('solar-suite-tab-bookmarks'),
  stars: texturePath('solar-suite-tab-stars'),
};
const STARTER_CARD = texturePath('solar-suite-starter-card');

const INTERIOR_LABELS = {
  'mars-outpost': 'Mars Outpost',
  'earth-habitat': 'Earth Habitat',
  observatory: 'Observatory',
  'command-deck': 'Command Deck',
  greenhouse: 'Greenhouse',
  'hangar-bay': 'Hangar Bay',
};

const panelStyle = {
  position: 'fixed', inset: 0, zIndex: 90000,
  background: 'rgba(4,6,14,0.96)', color: '#e8f2ff',
  overflowY: 'auto', WebkitOverflowScrolling: 'touch',
  padding: 'max(1rem, env(safe-area-inset-top)) 1rem calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
};
const cardStyle = {
  border: '1px solid rgba(103,232,249,0.35)', borderRadius: 14,
  background: 'rgba(10,18,36,0.85)', padding: 12,
};
const chipStyle = (active) => ({
  border: `1px solid ${active ? '#67e8f9' : 'rgba(103,232,249,0.3)'}`,
  background: active ? 'rgba(8,145,178,0.35)' : 'rgba(10,18,36,0.7)',
  color: '#e8f2ff', borderRadius: 999, padding: '6px 12px',
  fontSize: 13, cursor: 'pointer',
});
const orbButtonStyle = (size = 56) => ({
  width: size, height: size, borderRadius: '50%', overflow: 'hidden',
  position: 'relative', flex: '0 0 auto', cursor: 'pointer',
  border: '2px solid rgba(103,232,249,0.55)', background: '#0a1224',
  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: 0,
});

function OrbFace({ src, glyph }) {
  return (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', pointerEvents: 'none' }}>
        <img src={src} alt="" aria-hidden="true" draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      </span>
      <span aria-hidden="true" style={{ position: 'relative', fontSize: 20, lineHeight: 1, textShadow: '0 1px 4px #000' }}>{glyph}</span>
    </>
  );
}


// HUB SOLAR ORB MENU row (Merlin, Dec 15, 2026): one plain
// circle orb with its label to the left, fanning into the
// column one slot left of the hub orb (right 86) so nothing
// overlaps the right-hand orb column or the master orb.
function SolarMenuRow({ glyph, label, sub, bottom, onClick, testId }) {
  return (
    <div
      className="ui-element pointer-events-auto"
      style={{
        position: 'fixed', zIndex: 71,
        right: 'calc(env(safe-area-inset-right, 0px) + 86px)',
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottom}px)`,
        display: 'flex', alignItems: 'center', gap: 10,
        animation: 'solar-orb-in 180ms ease-out',
      }}
    >
      <div style={{ width: 170, textAlign: 'right', color: '#fff', textShadow: '0 1px 6px #000, 0 0 14px rgba(0,0,0,0.8)' }}>
        <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.15 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, opacity: 0.92, lineHeight: 1.2 }}>{sub}</div>}
      </div>
      <button
        type="button" onClick={onClick} data-testid={testId}
        aria-label={sub ? `${label} — ${sub}` : label} title={label}
        style={{ ...orbButtonStyle(56), borderColor: 'rgba(103,232,249,0.8)', background: 'rgba(10,18,36,0.92)' }}
      >
        <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>{glyph}</span>
      </button>
    </div>
  );
}

export function SystemView({ system: rawSystem, onClose, onSystemChange, owner = false }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const sceneRef = useRef(null);
  const openedAtRef = useRef(Date.now());
  const [infoHidden, setInfoHidden] = useState(false);
  const [building, setBuilding] = useState(false);
  const [directing, setDirecting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [graphicStatuses, setGraphicStatuses] = useState({});
  const [sceneEpoch, setSceneEpoch] = useState(0);
  const [baseIndex, setBaseIndex] = useState(null);
  const [notice, setNotice] = useState('');
  const [tick, setTick] = useState(0);
  // Round 4: port + bases guaranteed on view (legacy systems
  // gain them here too); the owner's away-accrual is credited
  // into the working copy at open and persisted on collect /
  // close, never per frame.
  const [system, setSystem] = useState(() => {
    const ensured = ensureSystemStructures(rawSystem);
    return owner ? creditStarHelium(ensured) : ensured;
  });
  useEffect(() => {
    const t = setTimeout(() => setInfoHidden(true), 7000);
    return () => clearTimeout(t);
  }, []);
  // A different system opened in the same view resets the
  // working copy; same-system persists flow through
  // handleSystemChange below so builder edits re-render live.
  useEffect(() => {
    if (rawSystem && rawSystem.id !== system.id) {
      const ensured = ensureSystemStructures(rawSystem);
      setSystem(owner ? creditStarHelium(ensured) : ensured);
      openedAtRef.current = Date.now();
      setBaseIndex(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawSystem && rawSystem.id]);
  function handleSystemChange(next) {
    setSystem(next);
    onSystemChange(next);
  }
  useEffect(() => {
    if (!owner) return undefined;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [owner]);
  useEffect(() => {
    let scene = null;
    let cancelled = false;
    import('@/lib/solar/render').then(({ createUserSystemScene }) => {
      if (cancelled || !canvasRef.current) return;
      scene = createUserSystemScene(canvasRef.current, system, {});
      scene.setFreeLook(true);
      sceneRef.current = scene;
    }).catch(() => {});
    return () => { cancelled = true; sceneRef.current = null; if (scene) scene.dispose(); };
  }, [system, sceneEpoch]);
  const star = starById(system.stars[0] && system.stars[0].type);
  // Helium waiting right now: away-accrual credited at open,
  // plus live full-rate accrual while the owner is here.
  const liveMinutes = owner ? (Date.now() - openedAtRef.current) / 60000 : 0;
  const waitingByStar = system.stars.map((s, i) => {
    const held = collectorState(system, i);
    const live = Math.min(held.cap, held.accrued + held.rate * liveMinutes);
    return Math.floor(live);
  });
  const waiting = waitingByStar.reduce((a, b) => a + b, 0);
  void tick;

  function persistLive() {
    const elapsed = Date.now() - openedAtRef.current;
    const credited = creditLiveHelium(system, elapsed);
    openedAtRef.current = Date.now();
    return credited;
  }
  function handleCollect(starIndex) {
    if (!owner) return;
    const { system: next, collected } = collectStarHelium(persistLive(), starIndex);
    setSystem(next);
    if (collected > 0) {
      updateBackpack((rec) => addItem(rec, materialItemFor('helium', collected, 'star-base-collector')));
      setNotice(`Banked ${collected} helium into your backpack.`);
    } else {
      setNotice('The collector is still gathering — no whole helium yet.');
    }
    onSystemChange(next);
  }
  function handleClose() {
    if (owner) onSystemChange(persistLive());
    onClose();
  }
  function handlePark() {
    if (sceneRef.current) sceneRef.current.flyTo('port');
    setNotice('Parked at your Venus port — the platform is yours. Visitors park at the edge.');
  }
  function handleEnterBase(index) {
    if (sceneRef.current) sceneRef.current.flyTo(`base-${index + 1}`);
    setBaseIndex(index);
  }
  // Round 7: planets wearing the owner's own graphic. A visitor
  // can report one (takedown first — it hides at once); the owner
  // sees each graphic's status here.
  const wornGraphics = systemCustomGraphics(system);
  async function handleReportGraphic(graphicId) {
    const result = await reportCustomGraphic(graphicId);
    setNotice(result.message || 'That report could not be sent.');
    if (result.status === 'ok') {
      setGraphicStatuses((prev) => ({ ...prev, [graphicId]: result.graphicStatus }));
      // Rebuild the scene so the hidden graphic stops showing
      // in this view too — the wrap underneath takes over.
      setSceneEpoch((n) => n + 1);
    }
  }
  async function openReporting() {
    setReporting((r) => !r);
    if (owner) {
      const result = await listMyCustomGraphics();
      if (result.status === 'ok') {
        const byId = {};
        for (const g of result.graphics) byId[g.id] = g.status;
        setGraphicStatuses(byId);
      }
    }
  }
  return (
    <div ref={wrapRef} style={{ position: 'fixed', inset: 0, zIndex: 91000, background: '#04060e' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        onPointerDown={(e) => { canvasRef.current._tapAt = [e.clientX, e.clientY, Date.now()]; }}
        onPointerUp={(e) => {
          const t = canvasRef.current && canvasRef.current._tapAt;
          if (!t || Date.now() - t[2] > 350) return;
          if (Math.hypot(e.clientX - t[0], e.clientY - t[1]) > 12) return; // drag = orbit
          const scene = sceneRef.current;
          const hit = scene && scene.pickPlanet ? scene.pickPlanet(e.clientX, e.clientY) : null;
          if (!hit) return;
          scene.flyTo(hit.id, 900);
          setNotice(`Landing on ${hit.name || hit.kind}…`);
          setTimeout(() => {
            window.location.href = `/planet-surface?kind=${encodeURIComponent(hit.kind)}&name=${encodeURIComponent(hit.name || '')}`;
          }, 950);
        }} />
      <button type="button" aria-label="Close system view" title="Close" onClick={handleClose}
        style={{ ...orbButtonStyle(52), position: 'absolute', left: 16, top: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <span aria-hidden="true" style={{ fontSize: 22 }}>✕</span>
      </button>
      <button type="button" aria-label="Fullscreen" title="Fullscreen"
        onClick={() => { try { wrapRef.current.requestFullscreen(); } catch {} }}
        style={{ ...orbButtonStyle(52), position: 'absolute', right: 16, top: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <span aria-hidden="true" style={{ fontSize: 20 }}>⛶</span>
      </button>
      {wornGraphics.length > 0 && (
        <button type="button"
          aria-label={owner ? 'Your own graphics on these planets' : 'Report a planet graphic'}
          title={owner ? 'Your graphics' : 'Report a graphic'}
          aria-pressed={reporting} onClick={openReporting}
          style={{ ...orbButtonStyle(56), position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)' }}>
          <span aria-hidden="true" style={{ fontSize: 20 }}>⚑</span>
        </button>
      )}
      <button type="button" aria-label="Build on your planets" title="Build"
        aria-pressed={building} onClick={() => setBuilding((b) => !b)}
        style={{ ...orbButtonStyle(56), position: 'absolute', right: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)' }}>
        <span aria-hidden="true" style={{ fontSize: 20 }}>⚒</span>
      </button>
      <button type="button" aria-label="Enter the star base through its portal" title="Enter base"
        onClick={() => handleEnterBase(0)}
        style={{ ...orbButtonStyle(56), position: 'absolute', right: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 152px)' }}>
        <span aria-hidden="true" style={{ fontSize: 20 }}>⬢</span>
      </button>
      {owner && (
        <button type="button" aria-label="Park at your Venus port" title="Park at port"
          onClick={handlePark}
          style={{ ...orbButtonStyle(56), position: 'absolute', right: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 220px)' }}>
          <span aria-hidden="true" style={{ fontSize: 20 }}>⚓</span>
        </button>
      )}
      {owner && (
        <button type="button" aria-label={`Collect ${waiting} helium from your star bases`}
          title="Collect helium" onClick={() => handleCollect('all')}
          style={{
            ...orbButtonStyle(64), position: 'absolute', right: 12,
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 288px)',
            flexDirection: 'column', gap: 0,
          }}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎈</span>
          <span aria-hidden="true" style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2 }}>{waiting}</span>
        </button>
      )}
      {owner && (
        <button type="button" aria-label="Direct alterations with your Muse" title="Direct with Muse"
          aria-pressed={directing} onClick={() => setDirecting((d) => !d)}
          style={{ ...orbButtonStyle(56), position: 'absolute', right: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 368px)' }}>
          <span aria-hidden="true" style={{ fontSize: 20 }}>✦</span>
        </button>
      )}
      {notice && (
        <div role="status" style={{
          position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 68px)',
          maxWidth: '92vw', textAlign: 'center',
          background: 'rgba(6,10,24,0.9)', color: '#e8f2ff',
          border: '1px solid rgba(103,232,249,0.4)', borderRadius: 999,
          padding: '8px 16px', fontSize: 13,
        }}>
          {notice}
        </div>
      )}
      {baseIndex !== null && (
        <BaseInterior
          system={system}
          starIndex={baseIndex}
          owner={owner}
          waiting={waitingByStar[baseIndex] || 0}
          onCollect={() => handleCollect(baseIndex)}
          onClose={() => setBaseIndex(null)}
          onSwitchBase={(i) => handleEnterBase(i)}
        />
      )}
      {reporting && wornGraphics.length > 0 && (
        <div role="dialog" aria-label="Planet graphics" style={{
          position: 'absolute', inset: 0, overflowY: 'auto',
          background: 'rgba(4,6,14,0.96)', color: '#e8f2ff',
          padding: 'calc(env(safe-area-inset-top, 0px) + 76px) 1rem calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
          WebkitOverflowScrolling: 'touch',
        }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>
                {owner ? 'Your own graphics' : 'Report a planet graphic'}
              </div>
              <button type="button" aria-label="Close graphics" title="Close"
                onClick={() => setReporting(false)} style={orbButtonStyle(48)}>
                <span aria-hidden="true" style={{ fontSize: 20 }}>✕</span>
              </button>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.5 }}>
              {owner
                ? 'These planets wear your own pictures. If a visitor reports one, it hides at once while the house reviews it, and its status shows here.'
                : 'These planets wear the owner’s own pictures. Reporting one hides it at once while the house reviews it.'}
            </div>
            {wornGraphics.map(({ planetId, graphicId }) => {
              const planet = system.planets.find((p) => p.id === planetId);
              const arch = planet ? archetypeById(planet.archetypeId || planet.kind) : null;
              const status = graphicStatuses[graphicId];
              return (
                <div key={graphicId} style={{
                  ...cardStyle, display: 'flex', gap: 10,
                  alignItems: 'center', flexWrap: 'wrap',
                }}>
                  <span style={{ flex: 1, minWidth: 160, fontSize: 14 }}>
                    {arch ? arch.name : 'Planet'} planet — owner’s own graphic
                    {status === 'hidden' ? ' · hidden while the house reviews a report' : ''}
                    {status === 'removed' ? ' · removed by the house' : ''}
                    {owner && status === 'ready' ? ' · showing' : ''}
                  </span>
                  {!owner && status !== 'hidden' && status !== 'removed' && (
                    <button type="button" style={chipStyle(false)}
                      onClick={() => handleReportGraphic(graphicId)}>
                      Report this graphic
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {building && (
        <div role="dialog" aria-label="Build on your planets" style={{
          position: 'absolute', inset: 0, overflowY: 'auto',
          background: 'rgba(4,6,14,0.96)', color: '#e8f2ff',
          padding: 'calc(env(safe-area-inset-top, 0px) + 76px) 1rem calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
          WebkitOverflowScrolling: 'touch',
        }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>Build on your planets</div>
              <button type="button" aria-label="Close builder" title="Close"
                onClick={() => setBuilding(false)} style={orbButtonStyle(48)}>
                <span aria-hidden="true" style={{ fontSize: 20 }}>✕</span>
              </button>
            </div>
            <PlanetBuilder system={system} onSystemChange={handleSystemChange} />
          </div>
        </div>
      )}
      {directing && owner && (() => {
        const ctx = systemContext(system);
        const direction = 'Direct an alteration to my solar system '
          + `${system.id} at ${encodeCoordinates(system.coordinates)}: `;
        return (
          <div role="dialog" aria-label="Direct alterations with your Muse" style={{
            position: 'absolute', inset: 0, overflowY: 'auto',
            background: 'rgba(4,6,14,0.96)', color: '#e8f2ff',
            padding: 'calc(env(safe-area-inset-top, 0px) + 76px) 1rem calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
            WebkitOverflowScrolling: 'touch',
          }}>
            <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>Direct with your Muse</div>
                <button type="button" aria-label="Close directing" title="Close"
                  onClick={() => setDirecting(false)} style={orbButtonStyle(48)}>
                  <span aria-hidden="true" style={{ fontSize: 20 }}>✕</span>
                </button>
              </div>
              <div style={cardStyle}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>This system</div>
                <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                  {ctx.stars.map((st) => `${starById(st.type) ? starById(st.type).name : st.type} star, ${st.baseInteriorLabel} base`).join(' · ')}
                  {' · '}{ctx.ringCount} ring{ctx.ringCount === 1 ? '' : 's'}
                  {' · '}{ctx.planets.map((pl) => `${pl.name} (ring ${pl.ring}, radius ${pl.radius})`).join(', ')}
                  {' · at '}{encodeCoordinates(system.coordinates)}
                </div>
                <div style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>
                  Graphics: {ctx.graphicsAllowance.used} distinct used, {ctx.graphicsAllowance.freeAllowance} free
                  {ctx.graphicsAllowance.extra > 0 ? `, ${ctx.graphicsAllowance.extra} beyond (${ctx.graphicsAllowance.priceDueCents} cents recorded)` : ''}.
                  {' '}Pre-built planets: {ctx.pricing.prebuilt} ({ctx.pricing.free} free
                  {ctx.pricing.paid > 0 ? `, ${ctx.pricing.paid} at $5 recorded` : ''}).
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>What your Muse can change</div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.6 }}>
                  {ctx.canChange.map((c) => <li key={c.op}>{c.blurb}</li>)}
                </ul>
                <div style={{ fontSize: 13, opacity: 0.85, marginTop: 8 }}>
                  Anything that costs helium or money, or deletes something, is stated
                  back to you first and only applies when you confirm it. Your Muse
                  can only ever alter your own systems.
                </div>
              </div>
              <button type="button" style={{ ...chipStyle(false), alignSelf: 'flex-start', padding: '10px 16px' }}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(direction);
                    setNotice('Direction copied — paste it to your Muse and finish the sentence.');
                  } catch {
                    setNotice(direction);
                  }
                  setDirecting(false);
                }}>
                Copy a direction for your Muse
              </button>
              <div style={{ fontSize: 13, opacity: 0.8 }}>
                Not connected yet? Profile → Connect Muse. Already connected before
                solar directing existed? Tap Connect Muse once more to refresh your scope.
              </div>
            </div>
          </div>
        );
      })()}
      <button type="button" onClick={() => setInfoHidden((h) => !h)}
        aria-label="System information"
        style={{
          position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)',
          maxWidth: '92vw', textAlign: 'center', cursor: 'pointer',
          background: 'rgba(6,10,24,0.88)', color: '#e8f2ff',
          border: '1px solid rgba(103,232,249,0.4)', borderRadius: 999,
          padding: '8px 16px', fontSize: 13,
          opacity: infoHidden ? 0 : 1, transition: 'opacity 600ms',
        }}>
        {star ? star.name : 'Star'} · {system.ringCount || 1} ring{(system.ringCount || 1) === 1 ? '' : 's'} · {system.planets.length} planet{system.planets.length === 1 ? '' : 's'} · {encodeCoordinates(system.coordinates)}
        {owner
          ? ` · your port + ${system.stars.length} base${system.stars.length === 1 ? '' : 's'} · ${waiting} helium waiting`
          : ' · visiting — you park at the edge, the port is the owner’s'}
      </button>
    </div>
  );
}

function TravelSequence({ travel, onArrive, onCancel }) {
  const { plan } = travel;
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const tick = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / plan.transitionMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(tick);
        onArrive();
      }
    }, 100);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.transitionMs]);
  return (
    <div role="dialog" aria-label="Fast travel" style={{
      position: 'fixed', inset: 0, zIndex: 92000, background: '#04060e',
      color: '#e8f2ff', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24,
      textAlign: 'center',
    }}>
      <div aria-hidden="true" style={{ fontSize: 44 }}>✦</div>
      <div style={{ fontSize: 18, fontWeight: 800 }}>
        Travelling to {plan.coordinateLabel}
      </div>
      <div style={{ fontSize: 14, opacity: 0.92, maxWidth: 520 }}>
        Your long-range ship runs at {plan.outsideSpeed} units a second outside
        every boundary, {plan.insideSpeed} inside one — about {plan.journeySeconds}s
        of flight for {plan.distance} units. You park at the system&apos;s edge,
        {plan.parkDistance} units out, and fly in from there.
      </div>
      <div aria-hidden="true" style={{
        width: 'min(420px, 80vw)', height: 8, borderRadius: 999,
        background: 'rgba(103,232,249,0.2)', overflow: 'hidden',
      }}>
        <div style={{
          width: `${progress}%`, height: '100%', background: '#67e8f9',
          transition: 'width 100ms linear',
        }} />
      </div>
      <button type="button" aria-label="Cancel travel" title="Cancel" onClick={onCancel}
        style={orbButtonStyle(52)}>
        <span aria-hidden="true" style={{ fontSize: 22 }}>✕</span>
      </button>
    </div>
  );
}

export default function SolarSuite({ positionRef, pastBoundary, user }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // HUB SOLAR ORB MENU (Merlin, Dec 15, 2026): the orb is the
  // direct link on the hub now — always shown in the hub, not
  // only past the boundary. Tap opens the options; fleet and
  // gate data read on tap only (bill discipline: no network,
  // no new assets, menu is DOM over the existing orb face).
  const [menuOpen, setMenuOpen] = useState(false);
  const [shipEntries, setShipEntries] = useState(null);
  const [menuNotice, setMenuNotice] = useState('');
  void pastBoundary;
  const [tab, setTab] = useState('create');
  const [notice, setNotice] = useState('');
  const [warpOffer, setWarpOffer] = useState(null);
  const [viewSystem, setViewSystem] = useState(null);
  const [systemsStore, setSystemsStore] = useState(() => ({ v: 1, systems: [] }));
  const [syncLine, setSyncLine] = useState('');
  const [boundaries, setBoundaries] = useState([]);
  const [travel, setTravel] = useState(null);
  const [bookmarksStore, setBookmarksStore] = useState(() => ({ v: 1, bookmarks: [] }));
  const [hasShip, setHasShip] = useState(false);

  // Create-flow picks.
  const [starType, setStarType] = useState('yellow');
  const [ringCount, setRingCount] = useState(DEFAULT_RING_COUNT);
  const [picks, setPicks] = useState([]); // {archetypeId, source, radius, terrain?, atmosphere?}
  const [baseInterior, setBaseInterior] = useState('mars-outpost');
  const [scratchTerrain, setScratchTerrain] = useState('terran');
  const [scratchAtmoColor, setScratchAtmoColor] = useState('#7ab5d8');
  const [scratchAtmoThick, setScratchAtmoThick] = useState('medium');
  const [scratchSize, setScratchSize] = useState(10);
  const [dressPick, setDressPick] = useState(0);

  const backpackRecord = useBackpack();
  const helium = countItem(backpackRecord, 'helium');
  const gate = canLeaveHub({ hasShip, helium });
  const star = starById(starType);
  const pricing = useMemo(() => planetPickPricing(picks), [picks]);

  useEffect(() => {
    if (!menuOpen) return;
    try { setHasShip(ownsAnyShip(loadFleet())); } catch { setHasShip(false); }
  }, [menuOpen]);

  useEffect(() => {
    if (!open) return;
    try { setHasShip(ownsAnyShip(loadFleet())); } catch { setHasShip(false); }
    setSystemsStore(loadSystems());
    setBookmarksStore(loadBookmarks());
    // Round 3: migrate device systems up, pull the account copy
    // down, merge lossless; warp search reads the server registry.
    let cancelled = false;
    syncSystems().then((result) => {
      if (cancelled) return;
      setSystemsStore({ v: 1, systems: result.systems });
      setSyncLine(syncStatusLine(result));
    }).catch(() => {});
    fetchBoundaries().then((result) => {
      if (!cancelled) setBoundaries(result.boundaries);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [open]);

  // Every system the warp search knows: this device's plus the
  // server registry's (systems born on other devices included).
  const knownSystems = () => {
    const byId = new Map();
    for (const b of boundaries) byId.set(b.id, b);
    for (const s of systemsStore.systems) byId.set(s.id, s);
    return { v: 1, systems: [...byId.values()] };
  };


  const position = () => {
    const p = positionRef && positionRef.current;
    return p ? { x: p.x, y: p.y, z: p.z } : { x: 0, y: 0, z: 0 };
  };

  function birth(spec, atPosition) {
    const result = createSystem({
      position: atPosition,
      starType: spec.starType,
      baseInterior: spec.baseInterior,
      ringCount: spec.ringCount,
      planets: spec.planets,
      systems: knownSystems(),
      ownerId: user || null,
    });
    if (result.error === 'inside-system') {
      const free = findFreeSpace(atPosition, knownSystems());
      setWarpOffer({ spec, free });
      setNotice('You are inside another system\'s boundary. Warp to the nearest free space to build yours?');
      return;
    }
    if (result.error === 'inside-boundary') {
      const free = findFreeSpace(atPosition, knownSystems());
      setWarpOffer({ spec, free });
      setNotice('You are inside the hub boundary. Warp to the nearest free space to build your system?');
      return;
    }
    if (result.error) {
      setNotice(`Could not birth the system (${result.error}).`);
      return;
    }
    if (helium < result.heliumCost) {
      setNotice(`Not enough helium: this star costs ${result.heliumCost}, you have ${helium}. Mine more at Jupiter 1.`);
      return;
    }
    updateBackpack((rec) => removeItem(rec, 'helium', result.heliumCost));
    const nextSystems = { v: 1, systems: [...systemsStore.systems.filter((s) => s.id !== result.system.id), result.system] };
    saveSystems(nextSystems);
    setSystemsStore(nextSystems);
    const nextBookmarks = addBookmark(bookmarksStore, bookmarkFor(result.system));
    saveBookmarks(nextBookmarks);
    setBookmarksStore(nextBookmarks);
    setWarpOffer(null);
    setNotice(`Born: a ${starById(result.system.stars[0].type).name} system at ${encodeCoordinates(result.system.coordinates)} — bookmarked.`);
    pushSystem(result.system).then((r) => setSyncLine(syncStatusLine(r))).catch(() => {});
    setViewSystem(result.system);
  }

  const claimStarter = () => birth(starterSystemSpec(), position());
  const birthPicked = () => {
    if (picks.length === 0) {
      setNotice('Pick at least one planet — pre-built or from scratch.');
      return;
    }
    birth({ starType, ringCount, baseInterior, planets: picks }, position());
  };

  const togglePrebuilt = (arch) => {
    setPicks((prev) => {
      const idx = prev.findIndex((p) => p.source !== 'scratch' && p.archetypeId === arch.id);
      if (idx >= 0) return prev.filter((_, i) => i !== idx);
      return [...prev, { archetypeId: arch.id, source: 'prebuilt', radius: arch.radius }];
    });
  };
  const setPickSize = (index, radius) => {
    setPicks((prev) => prev.map((p, i) => (i === index ? { ...p, radius } : p)));
  };
  const setPickField = (index, field, value) => {
    setPicks((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  };
  const addScratch = () => {
    setPicks((prev) => [...prev, {
      archetypeId: scratchTerrain, source: 'scratch', radius: scratchSize,
      terrain: scratchTerrain,
      atmosphere: { color: scratchAtmoColor, thickness: scratchAtmoThick },
    }]);
  };

  const copyShare = (system) => {
    const path = systemSharePath(system);
    const url = `${window.location.origin}${path}`;
    try { navigator.clipboard.writeText(url); setNotice(`Share link copied: ${url}`); }
    catch { setNotice(`Share link: ${url}`); }
  };

  const closeMenu = () => { setMenuOpen(false); setShipEntries(null); setMenuNotice(''); };
  const boardShip = (shipId) => {
    closeMenu();
    try {
      window.dispatchEvent(new CustomEvent(GO_TO_SHIP_EVENT, { detail: { shipId } }));
    } catch { /* hub scene not mounted — nothing to board */ }
  };
  const onMenuOption = (id) => {
    if (id === 'create') { closeMenu(); setOpen(true); return; }
    const opt = SOLAR_ORB_OPTIONS.find((o) => o.id === id);
    if (opt && opt.route) { closeMenu(); router.push(opt.route); return; }
    if (id === 'ship') {
      let fleet = { v: 1, ships: [] };
      try { fleet = loadFleet(); } catch { /* empty fleet stands */ }
      const action = goToShipAction({ signedIn: !!user, fleet });
      if (action.kind === 'board') { boardShip(action.shipId); return; }
      if (action.kind === 'submenu') { setMenuNotice(''); setShipEntries(action.entries); return; }
      if (action.kind === 'sign-in') {
        setShipEntries(null);
        setMenuNotice('Sign in to go to your ship — your fleet sails with your account.');
        return;
      }
      setShipEntries(null);
      setMenuNotice(`No ship yet. Build one at the Venus Port platform in the hub — ${shipCostLine()}, mined on Mars 2.`);
    }
  };

  return (
    <>
      <style>{`@keyframes solar-orb-in { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } } @media (prefers-reduced-motion: reduce) { .ui-element { animation: none !important; } }`}</style>
      <button
        type="button"
        onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
        aria-expanded={menuOpen}
        data-testid="hub-solar-orb"
        className="absolute z-[70] ui-element pointer-events-auto rounded-full shadow-lg flex items-center justify-center overflow-hidden bg-transparent"
        style={{
          right: 'calc(env(safe-area-inset-right, 0px) + 18px)',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 284px)',
          width: 56, height: 56,
        }}
        aria-label="Solar orb: create a solar system, Mars 2 mining, Jupiter 1 helium, go to ship"
        title="Solar orb"
      >
        <OrbFace src={ORB_FACE} glyph="✦" />
      </button>


      {menuOpen && !open && (
        <>
          <button
            type="button" aria-label="Close solar orb menu" data-testid="hub-solar-menu-backdrop"
            onClick={closeMenu}
            style={{ position: 'fixed', inset: 0, zIndex: 69, background: 'transparent', border: 0, padding: 0, cursor: 'default' }}
          />
          {menuNotice && (
            <div
              role="status" data-testid="hub-solar-menu-notice" className="ui-element"
              style={{
                ...cardStyle, position: 'fixed', zIndex: 71, width: 236,
                right: 'calc(env(safe-area-inset-right, 0px) + 86px)',
                bottom: 'calc(env(safe-area-inset-bottom, 0px) + 420px)',
                fontSize: 13, lineHeight: 1.35,
              }}
            >
              {menuNotice}
            </div>
          )}
          {shipEntries ? (
            <>
              {shipEntries.map((entry, i) => (
                <SolarMenuRow
                  key={entry.shipId} glyph="⚓" label={entry.label} sub={entry.sub}
                  bottom={352 - i * 68} testId={`hub-solar-ship-${entry.shipId}`}
                  onClick={() => boardShip(entry.shipId)}
                />
              ))}
              <SolarMenuRow
                glyph="←" label="Back" sub="All options"
                bottom={352 - shipEntries.length * 68} testId="hub-solar-ship-back"
                onClick={() => setShipEntries(null)}
              />
            </>
          ) : (
            SOLAR_ORB_OPTIONS.map((opt, i) => (
              <SolarMenuRow
                key={opt.id} glyph={opt.glyph} label={opt.label}
                sub={opt.id === 'create' ? createGateLine({ signedIn: !!user, gate }) : opt.sub}
                bottom={352 - i * 68} testId={`hub-solar-option-${opt.id}`}
                onClick={() => onMenuOption(opt.id)}
              />
            ))
          )}
        </>
      )}

      {open && (
        <div className="ui-element" style={panelStyle} role="dialog" aria-modal="true" aria-label="Solar system suite">
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', minHeight: 84, ...cardStyle }}>
              <img src={PANEL_HEADER} alt="" aria-hidden="true" draggable={false}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.55 }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1 }}>SOLAR SUITE</div>
                  <div style={{ fontSize: 13, opacity: 0.9 }}>Create a system · Bookmarks · Stars</div>
                </div>
                <button type="button" aria-label="Close solar suite" title="Close" onClick={() => setOpen(false)} style={orbButtonStyle(52)}>
                  <span aria-hidden="true" style={{ fontSize: 22 }}>✕</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
              {[['create', '✦', 'Create'], ['bookmarks', '⚑', 'Bookmarks'], ['stars', '☀', 'Stars']].map(([id, glyph, label]) => (
                <div key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <button type="button" onClick={() => setTab(id)} aria-label={label} aria-pressed={tab === id}
                    style={{ ...orbButtonStyle(60), borderColor: tab === id ? '#67e8f9' : 'rgba(103,232,249,0.3)' }}>
                    <OrbFace src={TAB_FACES[id]} glyph={glyph} />
                  </button>
                  <span style={{ fontSize: 12, fontWeight: tab === id ? 800 : 500 }}>{label}</span>
                </div>
              ))}
            </div>

            {notice && (
              <div role="status" style={{ ...cardStyle, fontSize: 14 }}>{notice}</div>
            )}

            {warpOffer && (
              <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Warp to the nearest free space?</div>
                <div style={{ fontSize: 13, opacity: 0.9 }}>
                  Free space at {encodeCoordinates(warpOffer.free)}. Your system is born there instead.
                  The warp is offered, never forced.
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" style={chipStyle(true)}
                    onClick={() => { const w = warpOffer; setWarpOffer(null); birth(w.spec, w.free); }}>
                    Yes, warp and birth there
                  </button>
                  <button type="button" style={chipStyle(false)}
                    onClick={() => { setWarpOffer(null); setNotice('Staying put — no system created.'); }}>
                    No, stay here
                  </button>
                </div>
              </div>
            )}

            {tab === 'create' && (
              <>
                {!gate.ok && (
                  <div style={{ ...cardStyle, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontWeight: 800 }}>Before you can create</div>
                    {gate.missingShip && <div>· Build a ship at the Venus Port platform in the hub (Mars-2 materials).</div>}
                    {gate.missingHelium > 0 && (
                      <div>· Mine {gate.missingHelium} more helium (you have {gate.helium} of {gate.needed}) — Jupiter 1 mining is the fast path; your solar base gathers 1 a minute.</div>
                    )}
                    <div style={{ opacity: 0.85 }}>The gate is a built ship and enough helium for the most expensive star. Bookmarks and Stars stay open below.</div>
                  </div>
                )}

                {gate.ok && (
                  <>
                    <div style={{ ...cardStyle, position: 'relative', overflow: 'hidden' }}>
                      <img src={STARTER_CARD} alt="" aria-hidden="true" draggable={false}
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.4 }}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: 16, fontWeight: 800 }}>Starter system — one tap</div>
                        <div style={{ fontSize: 13, opacity: 0.95 }}>
                          A yellow star, 3 rings, Terran + Ocean + Desert, born where you stand.
                          Costs {starById('yellow').heliumCost} helium. The three planets are your free picks.
                        </div>
                        <div>
                          <button type="button" style={chipStyle(true)} onClick={claimStarter}>Claim starter system</button>
                        </div>
                      </div>
                    </div>

                    <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontWeight: 800 }}>1 · Pick your star</div>
                      {/* Star type cards (Merlin Dec 19): titled wrap
                          preview per type, selected ring + check clear.
                          Created star wears this exact texture. */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 10 }}>
                        {STAR_TYPES.map((s) => {
                          const tex = starTextureFor(s.id);
                          const picked = starType === s.id;
                          return (
                            <button key={s.id} type="button" aria-pressed={picked} onClick={() => setStarType(s.id)}
                              style={{ ...cardStyle, textAlign: 'center', cursor: 'pointer', color: '#e8f2ff', padding: 10,
                                borderColor: picked ? '#ffd76a' : 'rgba(103,232,249,0.3)',
                                borderWidth: picked ? 2 : 1,
                                boxShadow: picked ? '0 0 0 2px rgba(255,215,106,0.45)' : 'none' }}>
                              <span aria-hidden="true" style={{
                                display: 'block', width: 64, height: 64, margin: '0 auto', borderRadius: '50%',
                                backgroundColor: s.color,
                                backgroundImage: tex ? `url(${tex.file})` : undefined,
                                backgroundSize: 'cover', backgroundPosition: 'center',
                                boxShadow: 'inset -14px -8px 20px rgba(0,0,0,0.55)',
                              }} />
                              <span style={{ display: 'block', fontWeight: 800, fontSize: 13, marginTop: 8 }}>
                                {tex ? tex.title : s.name}{picked ? ' ✓' : ''}
                              </span>
                              <span style={{ display: 'block', fontSize: 12, opacity: 0.9 }}>{s.heliumCost} helium</span>
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>
                        You have {helium} helium. This star costs {star.heliumCost} and generates {heliumFromStar(star.id)} helium a minute once born.
                      </div>
                    </div>

                    <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontWeight: 800 }}>2 · How many rings?</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {Array.from({ length: MAX_RINGS }, (_, i) => i + 1).map((n) => (
                          <button key={n} type="button" style={chipStyle(ringCount === n)} onClick={() => setRingCount(n)}>
                            {n} ring{n === 1 ? '' : 's'}
                          </button>
                        ))}
                      </div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>Planets sit one per ring, inside out. Extras share the outer rings.</div>
                    </div>

                    <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontWeight: 800 }}>3 · Pick your planets</div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>
                        First {FREE_PREBUILT_PLANETS} pre-built planets free. Each additional pre-built planet is
                        ${PREBUILT_PLANET_PRICE_USD} — recorded now, charged when payments turn on.
                        From-scratch planets are unlimited and never count toward the {FREE_PREBUILT_PLANETS}.
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
                        {PLANET_ARCHETYPES.map((arch) => {
                          const picked = picks.some((p) => p.source !== 'scratch' && p.archetypeId === arch.id);
                          return (
                            <button key={arch.id} type="button" onClick={() => togglePrebuilt(arch)} aria-pressed={picked}
                              style={{ ...cardStyle, textAlign: 'left', cursor: 'pointer', color: '#e8f2ff', borderColor: picked ? '#67e8f9' : 'rgba(103,232,249,0.3)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span aria-hidden="true" style={{
                                  width: 26, height: 26, borderRadius: '50%', flex: '0 0 auto',
                                  backgroundColor: arch.color,
                                  backgroundImage: defaultWrapFor(arch.id) ? `url(${texturePath(defaultWrapFor(arch.id).wrapId)})` : undefined,
                                  backgroundSize: 'cover',
                                  boxShadow: 'inset -6px -4px 10px rgba(0,0,0,0.5)',
                                }} />
                                <strong>{arch.name}</strong>
                                {picked && <span aria-hidden="true">✓</span>}
                              </div>
                              <div style={{ fontSize: 12, opacity: 0.9, marginTop: 6 }}>{arch.blurb}</div>
                            </button>
                          );
                        })}
                      </div>

                      <div style={{ borderTop: '1px solid rgba(103,232,249,0.25)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontWeight: 700 }}>Build one from scratch</div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          <label style={{ fontSize: 13 }}>Terrain
                            <select value={scratchTerrain} onChange={(e) => setScratchTerrain(e.target.value)}
                              style={{ marginLeft: 6, background: '#0a1224', color: '#e8f2ff', borderRadius: 8, padding: '6px 8px' }}>
                              {PLANET_ARCHETYPES.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                          </label>
                          <label style={{ fontSize: 13 }}>Sky
                            <input type="color" value={scratchAtmoColor} onChange={(e) => setScratchAtmoColor(e.target.value)}
                              style={{ marginLeft: 6, width: 44, height: 30, background: 'transparent', border: 'none' }} />
                          </label>
                          <label style={{ fontSize: 13 }}>Air
                            <select value={scratchAtmoThick} onChange={(e) => setScratchAtmoThick(e.target.value)}
                              style={{ marginLeft: 6, background: '#0a1224', color: '#e8f2ff', borderRadius: 8, padding: '6px 8px' }}>
                              <option value="thin">Thin</option>
                              <option value="medium">Medium</option>
                              <option value="thick">Thick</option>
                            </select>
                          </label>
                        </div>
                        <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
                          Size {scratchSize}
                          <input type="range" min={PLANET_SIZE_MIN} max={PLANET_SIZE_MAX} step={1} value={scratchSize}
                            onChange={(e) => setScratchSize(Number(e.target.value))} style={{ flex: 1 }} />
                        </label>
                        <div>
                          <button type="button" style={chipStyle(false)} onClick={addScratch}>Add from-scratch planet</button>
                        </div>
                      </div>

                      {picks.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ fontWeight: 700 }}>
                            Your planets: {pricing.prebuilt} pre-built ({pricing.free} free{pricing.paid > 0 ? `, ${pricing.paid} at $${PREBUILT_PLANET_PRICE_USD} = $${pricing.priceDueUsd} recorded` : ''})
                            {pricing.scratch > 0 ? ` · ${pricing.scratch} from scratch` : ''}
                          </div>
                          {picks.map((p, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                              <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: '50%', background: archetypeById(p.archetypeId).color, flex: '0 0 auto' }} />
                              <span style={{ minWidth: 130 }}>{archetypeById(p.archetypeId).name}{p.source === 'scratch' ? ' (from scratch)' : ''}</span>
                              <label style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                                Size {p.radius}
                                <input type="range" min={PLANET_SIZE_MIN} max={PLANET_SIZE_MAX} step={1} value={p.radius}
                                  onChange={(e) => setPickSize(i, Number(e.target.value))} style={{ flex: 1 }} />
                              </label>
                              <button type="button" style={chipStyle(dressPick === i)}
                                aria-pressed={dressPick === i}
                                onClick={() => setDressPick(i)}>Dress + blueprint</button>
                              <button type="button" aria-label={`Remove planet ${i + 1}`} style={chipStyle(false)}
                                onClick={() => setPicks((prev) => prev.filter((_, j) => j !== i))}>✕</button>
                            </div>
                          ))}
                          {picks[dressPick] && (
                            <div style={{ borderTop: '1px solid rgba(103,232,249,0.25)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
                              <div style={{ fontWeight: 700 }}>
                                {archetypeById(picks[dressPick].archetypeId).name} planet — surface wrap + starting blueprint
                              </div>
                              <TexturePicker
                                element={picks[dressPick].archetypeId}
                                component="planet-surface"
                                componentLabel={`${archetypeById(picks[dressPick].archetypeId).name} planet surface`}
                                currentWrapId={picks[dressPick].wrapId || (defaultWrapFor(picks[dressPick].archetypeId) || {}).wrapId}
                                onSelect={(wrapId) => {
                                  setPickField(dressPick, 'wrapId', wrapId);
                                  setPickField(dressPick, 'customGraphicId', null);
                                  setNotice('Surface wrap picked — it is born wearing it.');
                                }}
                                customGraphic={{
                                  enabled: picks[dressPick].source === 'scratch',
                                  reason: 'Your own graphic dresses a planet you built from scratch. This one is pre-built, so it wears catalog wraps.',
                                  currentGraphicId: picks[dressPick].customGraphicId || null,
                                  onApply: (graphic) => {
                                    setPickField(dressPick, 'customGraphicId', graphic.id);
                                    setNotice('Your own graphic picked — the planet is born wearing it.');
                                  },
                                  onRemove: () => {
                                    setPickField(dressPick, 'customGraphicId', null);
                                    setNotice('Your graphic is off — the wrap underneath shows.');
                                  },
                                }}
                              />
                              <div style={{ fontWeight: 700 }}>Starting blueprint (optional)</div>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button type="button" style={chipStyle(!picks[dressPick].blueprintId)}
                                  onClick={() => setPickField(dressPick, 'blueprintId', null)}>
                                  None
                                </button>
                                {blueprintsForElement(picks[dressPick].archetypeId)
                                  .filter((bp) => bp.kind === 'building' || bp.kind === 'landscape')
                                  .map((bp) => (
                                    <button key={bp.id} type="button"
                                      style={chipStyle(picks[dressPick].blueprintId === bp.id)}
                                      aria-pressed={picks[dressPick].blueprintId === bp.id}
                                      onClick={() => setPickField(dressPick, 'blueprintId', bp.id)}>
                                      {bp.name}
                                    </button>
                                  ))}
                              </div>
                              {picks[dressPick].blueprintId && blueprintById(picks[dressPick].blueprintId) && (
                                <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
                                  Blueprint size {Number(picks[dressPick].blueprintScale || 1).toFixed(2)}×
                                  <input type="range"
                                    min={sizeRangeFor(blueprintById(picks[dressPick].blueprintId)).min}
                                    max={sizeRangeFor(blueprintById(picks[dressPick].blueprintId)).max}
                                    step={0.05}
                                    value={picks[dressPick].blueprintScale || 1}
                                    aria-label="Starting blueprint size"
                                    onChange={(e) => setPickField(dressPick, 'blueprintScale', Number(e.target.value))}
                                    style={{ flex: 1 }} />
                                </label>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontWeight: 800 }}>4 · Star base interior</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {BASE_INTERIOR_OPTIONS.map((id) => (
                          <button key={id} type="button" style={chipStyle(baseInterior === id)} onClick={() => setBaseInterior(id)}>
                            {INTERIOR_LABELS[id] || id}
                          </button>
                        ))}
                      </div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>
                        Your star gets a base beside it, entered through a neon portal —
                        inside is {baseInteriorFor(baseInterior).source.toLowerCase()}.
                        Your system also spawns its own Venus port where you park;
                        visitors park at the edge. The base collector gathers your
                        star&apos;s helium.
                      </div>
                    </div>

                    <button type="button" onClick={birthPicked}
                      style={{ ...chipStyle(true), fontSize: 16, fontWeight: 800, padding: '14px 20px' }}>
                      Birth this system here · {star.heliumCost} helium
                    </button>
                  </>
                )}
              </>
            )}

            {tab === 'bookmarks' && (
              <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontWeight: 800 }}>Your systems</div>
                {systemsStore.systems.length === 0 && (
                  <div style={{ fontSize: 14, opacity: 0.9 }}>No systems yet. Fly past the hub boundary and create your first one.</div>
                )}
                {systemsStore.systems.map((system) => {
                  const bookmarked = bookmarksStore.bookmarks.some((b) => b.systemId === system.id);
                  const s = starById(system.stars[0] && system.stars[0].type);
                  return (
                    <div key={system.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 14 }}>
                      <span aria-hidden="true" style={{ color: s ? s.color : '#fff' }}>●</span>
                      <span style={{ flex: 1, minWidth: 180 }}>
                        {s ? s.name : 'Star'} system · {encodeCoordinates(system.coordinates)} · {system.planets.length} planets
                      </span>
                      <button type="button" style={chipStyle(false)} onClick={() => setViewSystem(system)}>View</button>
                      <button type="button" style={chipStyle(false)} onClick={() => {
                        const plan = travelPlan(system);
                        if (plan) setTravel({ system, plan });
                      }}>Fast travel</button>
                      <button type="button" style={chipStyle(false)} onClick={() => copyShare(system)}>Copy share link</button>
                      {bookmarked ? (
                        <button type="button" style={chipStyle(false)} onClick={() => {
                          const next = removeBookmark(bookmarksStore, system.id);
                          saveBookmarks(next); setBookmarksStore(next);
                        }}>Remove bookmark</button>
                      ) : (
                        <button type="button" style={chipStyle(false)} onClick={() => {
                          const next = addBookmark(bookmarksStore, bookmarkFor(system));
                          saveBookmarks(next); setBookmarksStore(next);
                        }}>Bookmark</button>
                      )}
                    </div>
                  );
                })}
                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  {syncLine || 'Systems save to your account; share links work anywhere. Bookmarks stay on this device.'}
                </div>
                <div>
                  <a href="/solar-suite" style={{ ...chipStyle(true), display: 'inline-block', textDecoration: 'none' }}>
                    Open your systems page — view + build
                  </a>
                </div>
              </div>
            )}

            {tab === 'stars' && (
              <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontWeight: 800 }}>Star types</div>
                {STAR_TYPES.map((s) => (
                  <div key={s.id} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
                    <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: '50%', flex: '0 0 auto', backgroundColor: s.color, backgroundImage: starTextureFor(s.id) ? `url(${starTextureFor(s.id).file})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center', boxShadow: 'inset -8px -5px 12px rgba(0,0,0,0.55)' }} />
                    <span style={{ flex: 1 }}>{s.name} · {s.temp}</span>
                    <span>{s.heliumCost} helium to birth</span>
                    <span style={{ opacity: 0.85 }}>makes {heliumFromStar(s.id)}/min</span>
                  </div>
                ))}
                <div style={{ fontSize: 13, opacity: 0.9 }}>
                  You have {helium} helium. Each star you birth generates its own helium for mining,
                  and each gets its own base.
                </div>
                {systemsStore.systems.length > 0 && (
                  <>
                    <div style={{ fontWeight: 700 }}>Your stars</div>
                    {systemsStore.systems.map((system) => (
                      <div key={system.id} style={{ fontSize: 14 }}>
                        {system.stars.map((st) => (starById(st.type) || {}).name || st.type).join(' + ')}
                        {' '}at {encodeCoordinates(system.coordinates)}
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {travel && (
        <TravelSequence
          travel={travel}
          onArrive={() => { const s = travel.system; setTravel(null); setViewSystem(s); }}
          onCancel={() => setTravel(null)}
        />
      )}

      {viewSystem && (
        <SystemView
          system={viewSystem}
          owner={isSystemOwner(viewSystem, {
            callsign: user || null,
            deviceSystemIds: systemsStore.systems.map((s) => s.id),
          })}
          onClose={() => setViewSystem(null)}
          onSystemChange={(next) => {
            const stamped = { ...next, updatedAtMs: Date.now() };
            const store = { v: 1, systems: systemsStore.systems.map((s) => (s.id === stamped.id ? stamped : s)) };
            saveSystems(store);
            setSystemsStore(store);
            setViewSystem(stamped);
            pushSystem(stamped).then((r) => setSyncLine(syncStatusLine(r))).catch(() => {});
          }}
        />
      )}
    </>
  );
}
