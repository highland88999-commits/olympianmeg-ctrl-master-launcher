// components/ships/ShipConsole.jsx
// SHIP CONSOLE — one shared component for every ship console
// (interiors/consoles round, Merlin Dec 8, 2026).
//
// Used by: Astraeus bridge, Ixion cockpit, Placeus cockpit,
// Placeus Med Bay console (different button set), pod consoles
// (housing only). The button sets come from
// lib/ships/interiors.js (CONSOLE_BUTTON_SETS) — one button per
// function the console handles, per the design brief.
//
// Screen: see-through glass mesh — clear glass until a button is
// pressed, then the screen becomes the interface. The VenusPort
// pattern exactly: useState + drei Html overlay (<Html center
// calculatePosition={makePanelCalculatePosition(...)} position={...}
// zIndexRange={[30, 0]}>) with real <button> elements and onClick
// handlers — no distance-based scaling, so the panel stays a constant
// screen size and fits inside the device frame (lib/ships/html-panel).
//
// Every button is a real function, not a label. Buttons with a
// real implementation are wired to the real libs (bookmarks +
// createSystem in lib/solar/systems.js, fleet in
// lib/ships/fleet.js, Mars-2 resources in lib/economy/materials.js
// + the backpack, pod claims in lib/ships/pods.js). Buttons whose
// backend awaits Merlin's decisions get an honest "coming soon" —
// never fake data, never invented suppliers, clinics or apps.
// The Create button surfaces createSystem's honest boundary error
// where the warp prompt is still design-only — never a fake warp.
//
// Consoles live in rooms, never floating in hallways or on bare
// walls (the scene places each console in its room from
// lib/ships/interiors.js).

'use client';

import { useState, useRef } from 'react';
import { Html } from '@react-three/drei';
import {
  loadBookmarks,
  saveBookmarks,
  removeBookmark,
  encodeCoordinates,
  createSystem,
  loadSystems,
  fastTravelArrival,
  systemSharePath,
  BASE_INTERIOR_OPTIONS,
} from '../../lib/solar/systems';
import { STAR_TYPES } from '../../lib/solar/stars';
import { loadFleet, ownsShip } from '../../lib/ships/fleet';
import { SHIP_CLASSES, shipById, shipCost } from '../../lib/ships/catalog';
import { MARS_MINE_MATERIAL_IDS, materialById } from '../../lib/economy/materials';
import { useBackpack } from '../../lib/backpack/store';
import { countItem, itemsOfKind } from '../../lib/backpack/backpack';
import { ROTARY_COCKPIT } from '../../lib/ships/rotary';
import { consoleButtons, CONSOLE_BUTTON_LABELS, shipInteriorDeckRooms } from '../../lib/ships/interiors';
import { loadPods, savePods, claimPod, releasePod, hasPod } from '../../lib/ships/pods';
import { MAX_ORBS_ABOARD, orbLabel } from '../../lib/ships/orbs';
import { panelFitStyle, makePanelCalculatePosition } from '../../lib/ships/html-panel';

const PANEL_STYLE = {
  ...panelFitStyle(320),
  background: 'rgba(10,10,16,0.92)',
  color: '#f5e9c8',
  border: '1px solid #c9a86a',
  borderRadius: 12,
  padding: 14,
  fontFamily: 'system-ui, sans-serif',
};

const BUTTON_STYLE = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  marginTop: 6,
  padding: '8px 12px',
  borderRadius: 999,
  border: '1px solid #c9a86a',
  background: 'transparent',
  color: '#f5e9c8',
  cursor: 'pointer',
  fontSize: 13,
};

const BACK_STYLE = {
  background: 'none',
  border: 'none',
  color: '#c9a86a',
  fontSize: 13,
  cursor: 'pointer',
  padding: 0,
};

/** Copy text to the clipboard; falls back to showing the text so
 *  the user can copy it by hand. */
function copyText(text, done) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => done('Copied to clipboard.'),
      () => done(`Copy this link: ${text}`),
    );
  } else {
    done(`Copy this link: ${text}`);
  }
}

/** The catalog ship id -> interior ship id ('ixion-small' lives in
 *  the 'ixion' interior; the long version shares it). */
function interiorIdFor(shipId) {
  if (shipId === 'ixion-small' || shipId === 'ixion-long') return 'ixion';
  return shipId;
}

export default function ShipConsole({
  variant = 'bridge',
  shipId = 'astraeus',
  shipName = 'Astraeus',
  texture = null,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onExit = null,
  // Memory orbs aboard this ship (from the interior scene, which
  // owns the aboard-orbs state): the placed orbs + the handlers
  // that move an orb between the backpack and the ship's cabinet.
  // Absent when the console is rendered without the scene — the
  // 'orbs' view says so instead of pretending to place.
  orbAboard = [],
  onPlaceOrb = null,
  onTakeOrb = null,
}) {
  const [panelOpen, setPanelOpen] = useState(false);
  const panelRef = useRef(null);
  const [view, setView] = useState('menu');
  const [notice, setNotice] = useState('');
  const [bookmarks, setBookmarks] = useState(() => loadBookmarks());
  const [fleet, setFleet] = useState(() => loadFleet());
  const [systems, setSystems] = useState(() => loadSystems());
  const [pods, setPods] = useState(() => loadPods());
  const [askText, setAskText] = useState('');
  const [askAnswer, setAskAnswer] = useState('');
  // The star picked for Create (default 'yellow', like our sun) —
  // the 'stars' view picks it, the 'create' view births it.
  const [pickedStar, setPickedStar] = useState('yellow');
  const backpackRecord = useBackpack();

  const buttons = consoleButtons(variant) || [];
  const interiorId = interiorIdFor(shipId);
  const ship = shipById(shipId);
  const owned = ownsShip(fleet, shipId);
  const wallet = {};
  for (const id of MARS_MINE_MATERIAL_IDS) wallet[id] = countItem(backpackRecord, id);
  wallet.helium = countItem(backpackRecord, 'helium');

  function openView(next) {
    setView(next);
    setNotice('');
  }

  function closePanel() {
    setPanelOpen(false);
    setView('menu');
    setNotice('');
  }

  function handleHome() {
    // Home is the way out: close the console, and when the scene
    // provides it, step out of the interior to the dock.
    closePanel();
    if (onExit) onExit();
  }

  function handleCreate() {
    // The console sits inside the hub boundary, so this call
    // returns createSystem's honest boundary error by design — the
    // warp prompt is still design-only, never a fake warp. The
    // star is the one picked in the 'stars' view (default yellow).
    const star = STAR_TYPES.find((s) => s.id === pickedStar) || STAR_TYPES.find((s) => s.id === 'yellow');
    const result = createSystem({
      position: { x: 0, y: 0, z: 0 },
      starType: star.id,
      baseInterior: 'mars-outpost',
      ownerId: null,
    });
    if (result.error === 'inside-boundary') {
      setNotice(`You are inside the hub boundary — fly your long-range ship out past the line to birth a ${star.name} (${star.heliumCost} helium). Creating from the dock is not a warp; the warp prompt is still design-only.`);
    } else if (result.error) {
      setNotice(`Cannot create here: ${result.error}.`);
    } else {
      setNotice(`System created — a ${star.name} is born, and it is bookmarked in your systems.`);
      setSystems(loadSystems());
    }
  }

  function handlePickStar(starId) {
    const star = STAR_TYPES.find((s) => s.id === starId);
    if (!star) return;
    setPickedStar(star.id);
    setNotice(`Picked ${star.name} — ${star.heliumCost} helium to birth. Create uses this star.`);
  }

  function handlePlaceOrb(uid) {
    if (!onPlaceOrb) {
      setNotice('This console is not wired to the ship cabinet — walk to the bridge or cockpit console aboard the ship.');
      return;
    }
    const result = onPlaceOrb(uid);
    if (result && result.error === 'cabinet-full') {
      setNotice(`The cabinet is full (${MAX_ORBS_ABOARD} orbs) — take one back to the pack first.`);
    } else if (result && result.error === 'already-aboard') {
      setNotice('That orb is already aboard this ship.');
    } else if (result && result.error) {
      setNotice(`Cannot place the orb: ${result.error}.`);
    } else {
      setNotice('Orb placed aboard — it sits in the ship cabinet now.');
    }
  }

  function handleTakeOrb(orbId) {
    if (!onTakeOrb) {
      setNotice('This console is not wired to the ship cabinet — walk to the bridge or cockpit console aboard the ship.');
      return;
    }
    const result = onTakeOrb(orbId);
    if (result && result.error === 'not-aboard') {
      setNotice('That orb is not aboard this ship.');
    } else if (result && result.error) {
      setNotice(`Cannot take the orb back: ${result.error}.`);
    } else {
      setNotice('Orb back in your pack.');
    }
  }

  function handleRemoveBookmark(systemId) {
    const next = removeBookmark(bookmarks, systemId);
    saveBookmarks(next);
    setBookmarks(next);
    setNotice('Bookmark removed.');
  }

  function handleClaimPod() {
    const result = claimPod(pods, interiorId);
    if (result.error === 'already-claimed') {
      setNotice('You already have a pod aboard this ship.');
      return;
    }
    if (result.error) {
      setNotice(`Cannot claim a pod: ${result.error}.`);
      return;
    }
    savePods(result.store);
    setPods(result.store);
    setNotice('Pod claimed aboard this ship — it is yours while you are aboard.');
  }

  function handleReleasePod() {
    const result = releasePod(pods, interiorId);
    savePods(result.store);
    setPods(result.store);
    setNotice('Pod released.');
  }

  function handleAsk() {
    // General information only — never a diagnosis, nothing stored
    // or sent anywhere. The answer is fixed honest guidance, not
    // medical content about what the user typed.
    if (!askText.trim()) {
      setNotice('Describe what is wrong first, or leave it blank and find a doctor instead.');
      return;
    }
    setAskAnswer(
      'General information only — this console never diagnoses, and nothing you typed is stored or sent anywhere. '
      + 'For anything urgent, call your local emergency number now. For anything else, see a real doctor or clinic near you and describe it to them in person.',
    );
    setAskText('');
  }

  const deckRooms = (deck) => shipInteriorDeckRooms(interiorId, deck);

  function renderView() {
    if (view === 'bookmarks') {
      const list = bookmarks.bookmarks || [];
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Your bookmarked solar systems — universal, in the hub.</p>
          {list.length === 0 && <p style={{ fontSize: 12 }}>No bookmarked systems yet — birth a system past the boundary and bookmark it here.</p>}
          {list.map((b) => (
            <div key={b.systemId} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0' }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{b.label}</div>
              <div style={{ fontSize: 12, opacity: 0.8 }}>{encodeCoordinates(b.coordinates)}</div>
              <button type="button" onClick={() => copyText(systemSharePath({ id: b.systemId, coordinates: b.coordinates }) || '', setNotice)} style={BUTTON_STYLE}>Copy share link</button>
              <button type="button" onClick={() => handleRemoveBookmark(b.systemId)} style={BUTTON_STYLE}>Remove bookmark</button>
            </div>
          ))}
        </div>
      );
    }
    if (view === 'stars') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Pick a star — this chooses what you birth. Creating happens past the hub boundary, and each star costs its helium. Create uses the star you pick here.</p>
          {STAR_TYPES.map((s) => (
            <div key={s.id} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
              <strong>{s.name}</strong> — {s.heliumCost} helium · {s.temp}
              {pickedStar === s.id ? (
                <span style={{ marginLeft: 8, color: '#ffd76a', fontWeight: 700 }}>Picked ✓</span>
              ) : (
                <button type="button" onClick={() => handlePickStar(s.id)} style={{ ...BUTTON_STYLE, marginTop: 4 }}>Pick this star</button>
              )}
            </div>
          ))}
        </div>
      );
    }
    if (view === 'create') {
      const star = STAR_TYPES.find((s) => s.id === pickedStar) || STAR_TYPES.find((s) => s.id === 'yellow');
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>
            Birth a solar system where you stand — past the hub boundary. The star is born right where you are, its coordinates are your position, and the first 3 planets seed themselves. Base interiors to choose from: {BASE_INTERIOR_OPTIONS.join(', ')}.
          </p>
          <p style={{ fontSize: 13 }}>Picked star: <strong>{star.name}</strong> — {star.heliumCost} helium to birth. <button type="button" onClick={() => openView('stars')} style={BACK_STYLE}>Change star</button></p>
          <button type="button" onClick={handleCreate} style={BUTTON_STYLE}>Try to create here (a {star.name})</button>
        </div>
      );
    }
    if (view === 'status') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Ship status — your fleet, device-local.</p>
          {ship && (
            <div style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
              <strong>{ship.className} — {ship.displayName}</strong>
              <div style={{ fontSize: 12, opacity: 0.85 }}>{owned ? 'Owned' : 'Not owned yet'} · {ship.range} · launches from {ship.launchPoint === 'venus-port' ? 'the Venus Port' : 'the tower'}</div>
              <div style={{ fontSize: 12, opacity: 0.85 }}>Cost: {shipCost(ship.id).map((c) => `${c.qty} ${(materialById(c.id) || {}).name || c.id}`).join(' · ')}</div>
            </div>
          )}
          {(fleet.ships || []).length === 0 && <p style={{ fontSize: 12 }}>You own no ships yet — build one at the Venus Port.</p>}
          {(fleet.ships || []).map((s) => {
            const entry = shipById(s.shipId);
            return (
              <div key={s.shipId} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
                {entry ? `${entry.className} — ${entry.displayName}` : s.shipId} · built {s.builtAt || 'venus-port'}
              </div>
            );
          })}
        </div>
      );
    }
    if (view === 'navigation') {
      const list = bookmarks.bookmarks || [];
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Navigation — fast travel parks your whole long-range ship at the system&apos;s edge.</p>
          {list.length === 0 && <p style={{ fontSize: 12 }}>No bookmarked systems yet — nothing to navigate to.</p>}
          {list.map((b) => {
            const system = (systems.systems || []).find((s) => s.id === b.systemId) || null;
            const arrival = fastTravelArrival(b, system);
            return (
              <div key={b.systemId} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
                <strong>{b.label}</strong>
                {arrival && <div style={{ fontSize: 12, opacity: 0.85 }}>Parks at the edge, {arrival.parkDistance} m out — ({Math.round(arrival.parkPosition.x)}, {Math.round(arrival.parkPosition.y)}, {Math.round(arrival.parkPosition.z)})</div>}
              </div>
            );
          })}
        </div>
      );
    }
    if (view === 'messages') {
      const list = bookmarks.bookmarks || [];
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Messages — share a system by link; the coordinates ride in the link, and opening it works like fast travel.</p>
          {list.length === 0 && <p style={{ fontSize: 12 }}>No bookmarked systems yet — nothing to share.</p>}
          {list.map((b) => (
            <div key={b.systemId} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
              <strong>{b.label}</strong>
              <div style={{ fontSize: 12, opacity: 0.85 }}>{systemSharePath({ id: b.systemId, coordinates: b.coordinates })}</div>
              <button type="button" onClick={() => copyText(systemSharePath({ id: b.systemId, coordinates: b.coordinates }) || '', setNotice)} style={BUTTON_STYLE}>Copy share link</button>
            </div>
          ))}
        </div>
      );
    }
    if (view === 'resources') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Resources — your Mars-2 materials and helium, from your backpack.</p>
          {[...MARS_MINE_MATERIAL_IDS, 'helium'].map((id) => (
            <div key={id} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '6px 0', fontSize: 13 }}>
              {(materialById(id) || {}).name || id} — {wallet[id] || 0}
            </div>
          ))}
          <p style={{ fontSize: 12, opacity: 0.8, marginTop: 8 }}>Every ship costs the same: {SHIP_CLASSES.length > 0 ? shipCost(SHIP_CLASSES[0].id).map((c) => `${c.qty} ${(materialById(c.id) || {}).name || c.id}`).join(' · ') : '—'}.</p>
        </div>
      );
    }
    if (view === 'crew') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Crew — this cockpit.</p>
          <p style={{ fontSize: 13 }}>{ROTARY_COCKPIT.pilotSeats} pilot seat · {ROTARY_COCKPIT.consoles} consoles · {ROTARY_COCKPIT.note}</p>
          <p style={{ fontSize: 12, opacity: 0.8 }}>Crew assignments are Merlin&apos;s call — no crew list exists yet, so there is nothing to assign here.</p>
        </div>
      );
    }
    if (view === 'farm' || view === 'food' || view === 'medbay') {
      const deck = view === 'farm' ? 'top' : view === 'food' ? 'middle' : 'bottom';
      const rooms = deckRooms(deck);
      const title = view === 'farm' ? 'Farm & Botany — top deck' : view === 'food' ? 'Food Court — middle deck' : 'Med Bay — bottom deck';
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>{title}.</p>
          {rooms.map((r) => (
            <div key={r.id} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '6px 0', fontSize: 13 }}>
              <strong>{r.label}</strong>
              {r.props.length > 0 && <div style={{ fontSize: 12, opacity: 0.85 }}>{r.props.map((p) => p.label).join(' · ')}</div>}
            </div>
          ))}
          {view === 'food' && (
            <button type="button" onClick={() => openView('order')} style={BUTTON_STYLE}>Order food &amp; groceries</button>
          )}
          {view === 'medbay' && <p style={{ fontSize: 12, opacity: 0.8 }}>The Med Bay console is on the wall by the entrance — walk down and use it there.</p>}
        </div>
      );
    }
    if (view === 'order') {
      return (
        <div>
          <button type="button" onClick={() => openView('food')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Order groceries &amp; takeout — coming soon.</p>
          <p style={{ fontSize: 13 }}>Orders go through the real apps to your real door — payment and delivery run through the app&apos;s own checkout, never through this console. Merlin picks which grocery and takeout apps list first — until he does, there is nothing honest to list here, and no app is invented. Delivery addresses attach to your Olympus account, never visible to anyone else, kept only if you choose.</p>
        </div>
      );
    }
    if (view === 'orbs') {
      const packOrbs = itemsOfKind(backpackRecord, 'memory-orb');
      const aboard = Array.isArray(orbAboard) ? orbAboard : [];
      const wired = typeof onPlaceOrb === 'function' && typeof onTakeOrb === 'function';
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Memory Orbs — your own cabinet aboard this ship ({aboard.length}/{MAX_ORBS_ABOARD} slots). Place an orb from your pack aboard, or take one back. This is the ship&apos;s cabinet, not the Vault — the Vault (maker, terminal, copy rules) lives in Ana Stelline&apos;s lab and needs Merlin&apos;s word.</p>
          {!wired && <p style={{ fontSize: 13 }}>This console is not wired to the ship cabinet — walk to the bridge or cockpit console aboard the ship to place orbs.</p>}
          {wired && packOrbs.length === 0 && aboard.length === 0 && (
            <p style={{ fontSize: 13 }}>No memory orbs yet — make one in Blade Runner and carry it here in your pack.</p>
          )}
          {wired && packOrbs.map((e) => {
            const label = orbLabel({ id: e.id, title: (e.meta && e.meta.title) || e.name, creator: e.meta && e.meta.creator, createdAtMs: e.meta && e.meta.createdAtMs, memoryType: e.meta && e.meta.memoryType });
            return (
              <div key={e.uid} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
                <strong>{label.title}</strong>
                {label.byline && <div style={{ fontSize: 12, opacity: 0.85 }}>{label.byline}</div>}
                <button type="button" onClick={() => handlePlaceOrb(e.uid)} style={BUTTON_STYLE}>Place aboard this ship</button>
              </div>
            );
          })}
          {wired && aboard.map((orb) => {
            const label = orbLabel(orb);
            return (
              <div key={orb.id} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0', fontSize: 13 }}>
                <strong>{label.title}</strong> <span style={{ fontSize: 12, opacity: 0.85 }}>— aboard this ship</span>
                {label.byline && <div style={{ fontSize: 12, opacity: 0.85 }}>{label.byline}</div>}
                <button type="button" onClick={() => handleTakeOrb(orb.id)} style={BUTTON_STYLE}>Take back to my pack</button>
              </div>
            );
          })}
        </div>
      );
    }
    if (view === 'shop') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Shop medical supplies — coming soon.</p>
          <p style={{ fontSize: 13 }}>The shop will sell real-world medical supplies from existing businesses, mailed to your door. Merlin picks the supplier list first — until he does, there is nothing honest to list here, and no supplier is invented.</p>
        </div>
      );
    }
    if (view === 'doctor') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Find a doctor — no clinic directory yet.</p>
          <p style={{ fontSize: 13 }}>In an emergency, call your local emergency number now. For anything else, see a real doctor or clinic near you — this console never diagnoses, and no clinic is invented here.</p>
        </div>
      );
    }
    if (view === 'ask') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Ask about an injury or condition — general information only, never a diagnosis. Nothing you type is stored or sent anywhere; your health information stays yours.</p>
          <textarea
            value={askText}
            onChange={(e) => setAskText(e.target.value)}
            rows={3}
            placeholder="Describe it in your own words…"
            style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.06)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 8, padding: 8, fontSize: 13 }}
          />
          <button type="button" onClick={handleAsk} style={BUTTON_STYLE}>Ask</button>
          {askAnswer && <p style={{ fontSize: 13, marginTop: 8 }}>{askAnswer}</p>}
        </div>
      );
    }
    if (view === 'therapy') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Therapy — $5/hour. Coming soon.</p>
          <p style={{ fontSize: 13 }}>
            Sessions run on your own Muse account or Olympus&apos;s Gemini account — Merlin picks which account is offered first, and how the $5/hour is charged. Your choice every time: keep the notes on your account, or forget everything when you close. Until he picks, this doorway stays honest and empty.
          </p>
        </div>
      );
    }
    if (view === 'emergency') {
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Emergency.</p>
          <p style={{ fontSize: 13 }}>In an emergency, call your local emergency number now — before anything else in this ship.</p>
          <button type="button" onClick={handleHome} style={BUTTON_STYLE}>Leave the ship now</button>
        </div>
      );
    }
    if (view === 'pod') {
      const claimed = hasPod(pods, interiorId);
      return (
        <div>
          <button type="button" onClick={() => openView('menu')} style={BACK_STYLE}>← Back</button>
          <p style={{ fontSize: 12, opacity: 0.85 }}>Housing — your sleeping pod aboard this ship.</p>
          {claimed ? (
            <div>
              <p style={{ fontSize: 13 }}>You have a pod aboard this ship — it is yours while you are aboard.</p>
              <button type="button" onClick={handleReleasePod} style={BUTTON_STYLE}>Release my pod</button>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 13 }}>No pod claimed aboard this ship yet.</p>
              <button type="button" onClick={handleClaimPod} style={BUTTON_STYLE}>Claim this pod</button>
            </div>
          )}
        </div>
      );
    }
    // menu
    return (
      <div>
        {buttons.map((id) => {
          if (id === 'home') {
            return (
              <button key={id} type="button" onClick={handleHome} style={BUTTON_STYLE}>
                {CONSOLE_BUTTON_LABELS[id] || id}
              </button>
            );
          }
          return (
            <button key={id} type="button" onClick={() => openView(id)} style={BUTTON_STYLE}>
              {CONSOLE_BUTTON_LABELS[id] || id}
            </button>
          );
        })}
      </div>
    );
  }

  const title = variant === 'medbay' ? 'Med Bay console' : variant === 'pod' ? 'Pod console' : `${shipName} console`;

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => { e.stopPropagation(); setPanelOpen(true); setView('menu'); setNotice(''); }}
    >
      {/* Console body — wears its wrap where one exists, else plain dark. */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[3, 1.2, 0.6]} />
        {texture ? (
          <meshStandardMaterial map={texture} color="#ffffff" roughness={0.6} metalness={0.4} />
        ) : (
          <meshStandardMaterial color="#1c2733" roughness={0.6} metalness={0.4} />
        )}
      </mesh>
      {/* See-through glass screen — clear until a button is pressed. */}
      <mesh position={[0, 1.9, 0.32]} rotation={[-0.12, 0, 0]}>
        <planeGeometry args={[2.6, 1.6]} />
        <meshStandardMaterial color="#9fd8ff" transparent opacity={panelOpen ? 0.08 : 0.18} roughness={0.1} metalness={0.1} />
      </mesh>
      {panelOpen && (
        <Html center calculatePosition={makePanelCalculatePosition(panelRef, 320, 400)} position={[0, 2.4, 0]} zIndexRange={[30, 0]}>
          <div ref={panelRef} style={PANEL_STYLE}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{title}</strong>
              <button type="button" onClick={closePanel} style={{ background: 'none', border: 'none', color: '#f5e9c8', fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>
            {renderView()}
            {notice && <p style={{ fontSize: 12, margin: '8px 0 0', color: '#ffd76a' }}>{notice}</p>}
          </div>
        </Html>
      )}
    </group>
  );
}
