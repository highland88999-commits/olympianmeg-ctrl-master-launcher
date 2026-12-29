'use client';

// components/risk-mode/RiskMode.jsx — Olympus Risk Mode
// (Merlin, Dec 27 2026). Two modes: DIVIDED, how it was —
// pick a continent (divided into countries) or a country
// (divided into provinces/states/regions), the game adjusts
// to the map clicked; and INTERNATIONAL, the rest of the
// world — every mapped country divvied smartly into one
// world board by continent, with country selection for your
// home country and for each side's flag. Sides are countries
// (picked, or rerolled random) whose flags wrap their tiles. Supabase PvP + AI/agent seats/both, lobby timer,
// spectator link/code copy/share, official rules, approved
// card graphics, and the "Don't do this" end overlay before
// rematch/end. The Risk SQL ran and was verified Dec 27
// 2026: cloud PvP hosting/joining/spectating is live (sign
// in to host or join), and local vs AI/agent seats play the
// full game signed out.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CANADA, CANADA_PROVINCES, USA, USA_STATES } from '@/lib/master-world/world';
import {
  CARD_TYPES, createGame, tradeCards, placeTroops, attack, fortify,
  endTurn, aiTurn, findSet, isValidSet, mulberry32, shuffle, ownedBy,
  reinforcementsFor, tradeValue,
} from '@/lib/risk-mode/engine';
import {
  BOARD_CONTINENTS, continentTerritories, countryTerritories, scopeLabel,
  internationalTerritories, territoryForCountry,
} from '@/lib/risk-mode/board';
import {
  createLobby, joinLobby, pushGame, setLobbyStatus, subscribeLobby,
  joinLink, spectatorLink,
} from '@/lib/risk-mode/supabase';

const RiskBoard3D = dynamic(() => import('./RiskBoard3D'), { ssr: false });
const LAYERS = ['americas', 'europe', 'africa', 'asia', 'oceania'];
const GOLD = '#d4af37';

const canadaCountry = {
  iso2: 'CA', slug: 'canada', name: 'Canada', continent: 'North America',
  subregion: 'Northern America', lat: 58, lon: -97, flag: CANADA.flag,
  accent: '#e11d48', outlines: [],
  admin1: CANADA_PROVINCES.map((p) => ({
    name: p.name, slug: p.slug, lat: (p.bounds.latMin + p.bounds.latMax) / 2,
    lon: (p.bounds.lonMin + p.bounds.lonMax) / 2,
    outlines: [p.outline], flag: p.flag,
  })),
};
const usaCountry = {
  iso2: 'US', slug: 'united-states', name: 'United States',
  continent: 'North America', subregion: 'Northern America',
  lat: 39.5, lon: -98.35, flag: USA.flag, accent: '#1d4ed8', outlines: [],
  admin1: USA_STATES.map((s) => ({
    name: s.name, slug: s.slug, lat: s.lat, lon: s.lon,
    outlines: s.outlines, flag: s.flag,
  })),
};
// Canada/USA outlines for continent boards come from their
// divisions' union — one country tile, divided inside.
canadaCountry.outlines = CANADA_PROVINCES.map((p) => p.outline);
usaCountry.outlines = USA_STATES.flatMap((s) => s.outlines.slice(0, 1));

const orb = (label, active, onClick, size = 62, disabled = false, ariaLabel) => (
  <button type="button" key={ariaLabel || label} onClick={onClick} disabled={disabled}
    aria-pressed={active} aria-label={ariaLabel || label}
    style={{
      width: size, height: size, borderRadius: '50%', flex: '0 0 auto',
      border: `2px solid ${active ? GOLD : '#e2e8f0'}`,
      background: active ? '#3a2c07' : '#0b0b10',
      color: disabled ? '#64748b' : '#fff',
      fontSize: size < 62 ? 8.5 : 10, fontWeight: 800, letterSpacing: 0.4,
      cursor: disabled ? 'default' : 'pointer', padding: 4, lineHeight: 1.15,
      opacity: disabled ? 0.55 : 1,
    }}>{label}</button>
);

export default function RiskMode() {
  const [countries, setCountries] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [scopeKind, setScopeKind] = useState('continent');
  const [continent, setContinent] = useState('Europe');
  const [countrySlug, setCountrySlug] = useState('canada');
  const [countryQuery, setCountryQuery] = useState('');
  const [homePick, setHomePick] = useState('');
  const [homeCountry, setHomeCountry] = useState('canada');
  const [seatCount, setSeatCount] = useState(4);
  const [seatKinds, setSeatKinds] = useState(['human', 'ai', 'ai', 'agent', 'ai', 'ai']);
  const [sides, setSides] = useState([]); // random country per seat
  const [timerMinutes, setTimerMinutes] = useState(2);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [game, setGame] = useState(null);
  const [board, setBoard] = useState(null); // {territories, note}
  const [selected, setSelected] = useState(null);
  const [fortifyFrom, setFortifyFrom] = useState(null);
  const [diceCount, setDiceCount] = useState(3);
  const [placeCount, setPlaceCount] = useState(1);
  // Deploy dial (Risk mobile styling, Merlin Dec 29): tapping
  // your tile in reinforce opens a transient troop dial /
  // slider with cancel + confirm instead of placing blind.
  const [deploy, setDeploy] = useState(null); // {tid, count}
  const [pickedCards, setPickedCards] = useState([]);
  const [notice, setNotice] = useState('');
  const [cloud, setCloud] = useState(null); // {lobbyId, code, host, mySeat, spectate}
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState('');
  const [videoDone, setVideoDone] = useState(false);
  const [showRules, setShowRules] = useState(false);
  // Game screen: the board IS the screen (Merlin, Dec 29 2026
  // footage: panels ate the map, board was an unreadable strip).
  // Every panel starts collapsed to a plain circle orb at the
  // screen edge; expanded panels overlay briefly and minimize
  // back. Nothing docks in flow and squeezes the map.
  const [panels, setPanels] = useState(
    { info: false, play: false, log: false });
  const [viewReset, setViewReset] = useState(0);
  const rngRef = useRef(mulberry32(Date.now() % 2147483647));
  const gameRef = useRef(null);
  gameRef.current = game;

  // Transient panels only (Risk mobile): info/cards/log
  // auto-minimize; nothing parks over the board.
  useEffect(() => {
    if (!panels.info && !panels.play && !panels.log) return undefined;
    const t = setTimeout(() => setPanels(
      { info: false, play: false, log: false }), 8000);
    return () => clearTimeout(t);
  }, [panels]);
  useEffect(() => { setDeploy(null); }, [game?.phase, game?.turn]);

  useEffect(() => {
    let live = true;
    Promise.all(LAYERS.map((l) => fetch(`/master-world/${l}.json`)
      .then((r) => { if (!r.ok) throw new Error(l); return r.json(); })
      .then((d) => d.countries || [])))
      .then((layers) => {
        if (!live) return;
        setCountries([canadaCountry, usaCountry, ...layers.flat()]);
      })
      .catch(() => live && setLoadError(
        'The divided-map layers could not load — check your connection and reload.'));
    return () => { live = false; };
  }, []);

  const flagged = useMemo(() => countries.filter((c) => c.flag), [countries]);
  const rerollSides = useCallback(() => {
    if (!flagged.length) return;
    setSides(shuffle(flagged, Math.random).slice(0, 6)
      .map((c) => ({ flagCountry: c.name, flag: c.flag })));
  }, [flagged]);
  useEffect(() => { if (flagged.length && !sides.length) rerollSides(); },
    [flagged, sides.length, rerollSides]);

  const scope = useMemo(() => {
    if (scopeKind === 'international') return { kind: 'international' };
    if (scopeKind === 'continent') return { kind: 'continent', continent };
    const country = countries.find((c) => c.slug === countrySlug);
    return {
      kind: 'country', countrySlug, countryName: country?.name || countrySlug,
      divisionWord: countrySlug === 'canada' ? 'provinces and territories'
        : countrySlug === 'united-states' ? 'states' : 'regions',
    };
  }, [scopeKind, continent, countrySlug, countries]);

  const buildBoard = useCallback((forScope) => {
    if (forScope.kind === 'international') {
      const { territories, countryCount, allocation } = internationalTerritories(countries);
      const divvy = BOARD_CONTINENTS.filter((c) => allocation[c])
        .map((c) => `${c} ${allocation[c]}`).join(' · ');
      return {
        territories,
        note: `${countryCount} mapped countries divvied into ${territories.length} territories `
          + `(nearest countries merged, none dropped) — ${divvy}. `
          + 'Hold a whole continent for its official bonus.',
      };
    }
    if (forScope.kind === 'continent') {
      const territories = continentTerritories(countries, forScope.continent);
      return { territories, note: `${territories.length} countries, each one tile.` };
    }
    const country = countries.find((c) => c.slug === forScope.countrySlug);
    if (!country) return { territories: [], note: '' };
    const { territories, divisionCount, merged } = countryTerritories(country);
    return {
      territories,
      note: merged > 0
        ? `${divisionCount} divisions grouped into ${territories.length} territories (nearest divisions merged, none dropped).`
        : `${territories.length} divisions, each one tile.`,
    };
  }, [countries]);

  const preview = useMemo(() => (countries.length ? buildBoard(scope) : null),
    [countries, scope, buildBoard]);

  const seats = useMemo(() => Array.from({ length: seatCount }, (_, i) => ({
    id: `seat-${i}`,
    kind: seatKinds[i],
    name: seatKinds[i] === 'human' ? `Player ${i + 1}`
      : seatKinds[i] === 'agent' ? `Agent ${i + 1}` : `AI ${i + 1}`,
    flagCountry: sides[i]?.flagCountry || '',
    flag: sides[i]?.flag || null,
  })), [seatCount, seatKinds, sides]);

  const applyState = useCallback((next, kind = 'move') => {
    setGame(next);
    setPickedCards([]);
    if (next.phase === 'ended') setVideoDone(false);
    if (cloud?.lobbyId && !cloud.spectate) {
      pushGame(cloud.lobbyId, next, kind).then((r) => {
        if (r.error) setNotice(r.error);
      });
    }
  }, [cloud]);

  const homeCountryName = countries.find((c) => c.slug === homeCountry)?.name || '';
  const effectiveHomePick = scopeKind === 'international'
    ? territoryForCountry(preview?.territories || [], homeCountryName)
    : homePick;

  const startGame = useCallback((forScope = scope, forSeats = seats) => {
    const built = buildBoard(forScope);
    if (built.territories.length < 6) {
      setNotice('That divided map is too small for a Risk board — pick a bigger continent or country.');
      return null;
    }
    const state = createGame({
      scopeLabel: scopeLabel(forScope),
      territories: built.territories,
      players: forSeats,
      seed: Date.now() % 2147483647,
      homePicks: effectiveHomePick && forSeats[0].kind === 'human'
        ? { [forSeats[0].id]: effectiveHomePick } : {},
    });
    setBoard(built);
    setSelected(null); setFortifyFrom(null); setNotice('');
    applyState(state, 'start');
    return state;
  }, [scope, seats, buildBoard, effectiveHomePick, applyState]);

  // Deep links: the Master World RISK orb lands here with the
  // map clicked; lobby links carry code (+spectate).
  useEffect(() => {
    if (!countries.length) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('mode') === 'international') setScopeKind('international');
    const clickedContinent = q.get('continent');
    const clickedCountry = q.get('country');
    if (clickedContinent && BOARD_CONTINENTS.includes(clickedContinent)) {
      setScopeKind('continent'); setContinent(clickedContinent);
    }
    if (clickedCountry) {
      const found = countries.find((c) => c.slug === clickedCountry
        || c.iso2 === clickedCountry.toUpperCase());
      if (found) { setScopeKind('country'); setCountrySlug(found.slug); }
    }
    const code = q.get('code');
    if (code) {
      setJoinCode(code.toUpperCase());
      joinCloud(code, q.get('spectate') === '1');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countries.length > 0]);

  async function hostCloud() {
    const r = await createLobby({
      scope, seats, timerSeconds: timerMinutes * 60,
    });
    if (r.error) { setNotice(r.error); return; }
    setCloud({ lobbyId: r.lobby.id, code: r.code, host: true, mySeat: 0, spectate: false });
    setSecondsLeft(timerMinutes * 60);
    setNotice(`Lobby ${r.code} is open. Share the join link, or the spectator link for watchers. The timer starts the game.`);
  }
  async function joinCloud(code, spectate) {
    const r = await joinLobby(code, { spectate, name: 'Player' });
    if (r.error && !r.lobby) { setNotice(r.error); return; }
    if (r.error) setNotice(r.error);
    const mySeat = (r.seats || []).findIndex((s) => s.user_id === r.myId);
    setCloud({
      lobbyId: r.lobby.id, code: r.lobby.code,
      host: r.lobby.host_id === r.myId,
      mySeat: spectate ? -1 : mySeat, spectate,
    });
    if (r.lobby.scope?.kind) {
      setScopeKind(r.lobby.scope.kind);
      if (r.lobby.scope.continent) setContinent(r.lobby.scope.continent);
      if (r.lobby.scope.countrySlug) setCountrySlug(r.lobby.scope.countrySlug);
    }
    if (r.lobby.starts_at) {
      setSecondsLeft(Math.max(0,
        Math.round((new Date(r.lobby.starts_at) - Date.now()) / 1000)));
    }
    if (r.game?.state) {
      const built = buildBoard(r.lobby.scope);
      setBoard(built);
      setGame(r.game.state);
    }
    setNotice(spectate
      ? `Spectating lobby ${r.lobby.code} — every turn lands here live.`
      : `Joined lobby ${r.lobby.code}${mySeat >= 0 ? ` in seat ${mySeat + 1}` : ''}.`);
  }

  // Realtime turns/timer/seats for players and spectators.
  useEffect(() => {
    if (!cloud?.lobbyId) return undefined;
    return subscribeLobby(cloud.lobbyId, {
      onGame: (row) => {
        if (!row?.state) return;
        const current = gameRef.current;
        if (!current || row.state.version > current.version) {
          setGame(row.state);
          if (!board) setBoard(buildBoard(scope));
        }
      },
      onLobby: (row) => {
        if (row?.starts_at) {
          setSecondsLeft(Math.max(0,
            Math.round((new Date(row.starts_at) - Date.now()) / 1000)));
        }
      },
      onSeats: () => {},
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloud?.lobbyId]);

  // Lobby timer: counts down; the host starts at zero.
  useEffect(() => {
    if (secondsLeft == null || game) return undefined;
    if (secondsLeft <= 0) {
      if (cloud?.host || !cloud) {
        if (cloud?.lobbyId) setLobbyStatus(cloud.lobbyId, 'playing', null);
        startGame();
      }
      setSecondsLeft(null);
      return undefined;
    }
    const t = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, game, cloud, startGame]);

  const turnPlayer = game?.players.find((p) => p.id === game.turn);
  const myTurn = !!game && !cloud?.spectate && (
    !cloud
      ? turnPlayer?.kind === 'human'
      : (cloud.mySeat >= 0 && game.turn === `seat-${cloud.mySeat}`));
  const iDriveAi = !cloud || cloud.host;

  // AI / Supabase agent seats take their turns through the
  // same engine; the host records them to Supabase.
  useEffect(() => {
    if (!game || game.phase === 'ended' || !turnPlayer) return undefined;
    if (turnPlayer.kind === 'human' || !iDriveAi) return undefined;
    const t = setTimeout(() => {
      const next = aiTurn(gameRef.current, turnPlayer.id, rngRef.current);
      applyState(next, turnPlayer.kind);
    }, 1100);
    return () => clearTimeout(t);
  }, [game, turnPlayer, iDriveAi, applyState]);

  const targets = useMemo(() => {
    if (!game || !selected || !myTurn) return new Set();
    if (game.phase === 'attack' && game.owners[selected] === game.turn) {
      return new Set(game.adjacency[selected]
        .filter((id) => game.owners[id] !== game.turn));
    }
    if (fortifyFrom) {
      return new Set(game.adjacency[fortifyFrom]
        .filter((id) => game.owners[id] === game.turn));
    }
    return new Set();
  }, [game, selected, myTurn, fortifyFrom]);

  function act(result, kind) {
    if (result.error) { setNotice(result.error); return false; }
    setNotice('');
    applyState(result.state, kind);
    return true;
  }
  function onPick(tid) {
    if (!game || !tid) { setSelected(null); return; }
    // The game adjusts the map clicked: selection frames it.
    if (!myTurn || game.phase === 'ended') { setSelected(tid); return; }
    const pid = game.turn;
    if (game.phase === 'reinforce') {
      if (game.owners[tid] === pid) {
        const want = placeCount === 0 ? game.reinforcements : placeCount;
        setDeploy({ tid, count: Math.max(1,
          Math.min(game.reinforcements, want)) });
      } else setDeploy(null);
      setSelected(tid);
      return;
    }
    if (fortifyFrom) {
      if (tid !== fortifyFrom && game.owners[tid] === pid) {
        if (act(fortify(game, pid, fortifyFrom, tid,
          Math.max(1, game.troops[fortifyFrom] - 1)), 'fortify')) {
          setFortifyFrom(null);
        }
      } else setFortifyFrom(null);
      setSelected(tid);
      return;
    }
    if (game.phase === 'attack') {
      if (selected && game.owners[selected] === pid
        && game.owners[tid] !== pid
        && game.adjacency[selected].includes(tid)) {
        act(attack(game, pid, selected, tid, diceCount, rngRef.current), 'attack');
        setSelected(selected);
        return;
      }
      setSelected(tid);
    }
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(''), 2000);
    } catch { setNotice(text); }
  }
  async function shareText(text, title) {
    if (navigator.share) {
      try { await navigator.share({ title, text, url: text }); return; }
      catch { /* fall through to copy */ }
    }
    copyText(text, title);
  }

  const hand = game && turnPlayer ? (game.cards[turnPlayer.id] || []) : [];
  const setReady = pickedCards.length === 3 && isValidSet(
    hand.filter((c) => pickedCards.includes(c.id)));
  const winner = game?.winner
    ? game.players.find((p) => p.id === game.winner) : null;
  const allCountryOptions = countries
    .filter((c) => !countryQuery
      || c.name.toLowerCase().includes(countryQuery.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const countryOptions = countries
    .filter((c) => (c.admin1 || []).length >= 4)
    .filter((c) => !countryQuery
      || c.name.toLowerCase().includes(countryQuery.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  const panel = {
    background: 'rgba(8,8,12,0.92)', border: `1px solid ${GOLD}55`,
    borderRadius: 18, padding: 14,
  };
  const input = {
    background: '#0b0b10', color: '#fff', border: '1px solid #475569',
    borderRadius: 999, padding: '9px 14px', fontSize: 15, outline: 'none',
    boxSizing: 'border-box',
  };

  if (!game) {
    return (
      <main style={{
        minHeight: '100dvh', background: '#050507', color: '#f8fafc',
        fontFamily: 'system-ui, sans-serif',
        padding: '70px 14px 40px', // STATS hidden here; clear mail orb
        boxSizing: 'border-box',
      }}>
        <div style={{ maxWidth: 880, margin: '0 auto', display: 'grid', gap: 14 }}>
          <header style={{ textAlign: 'center' }}>
            <h1 style={{ margin: 0, letterSpacing: 5, fontSize: 30 }}>
              RISK <span style={{ color: GOLD }}>MODE</span>
            </h1>
            <p style={{ color: '#cbd5e1', margin: '6px 0 0', fontSize: 14 }}>
              Olympus Master World · divided or international · official rules · 3D soldiers,
              missile airstrikes, mushroom nukes, wrapped dice
            </p>
          </header>
          <img src="/risk-mode/sheet.webp" alt="Risk Mode approved graphics: Land Troops, Airstrike, Nuke, Wild Combo cards and wrapped dice"
            style={{ width: '100%', maxHeight: 340, objectFit: 'cover', objectPosition: 'center 62%', borderRadius: 18, border: `1px solid ${GOLD}66` }} />
          {loadError ? <p style={{ color: '#fca5a5' }}>{loadError}</p> : null}
          {notice ? <p style={{ color: '#fde68a', margin: 0 }}>{notice}</p> : null}

          <section style={panel}>
            <h2 style={{ marginTop: 0, fontSize: 16, letterSpacing: 2 }}>1 · PICK THE MODE</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              {orb('DIVIDED', scopeKind !== 'international', () => setScopeKind('continent'), 70)}
              {orb('INTERNATIONAL', scopeKind === 'international', () => setScopeKind('international'), 70)}
              <span style={{ fontSize: 13, color: '#cbd5e1', maxWidth: 420 }}>
                {scopeKind === 'international'
                  ? 'The rest of the world: every mapped country on one board, divvied by continent.'
                  : 'How it was: one continent or one country, divided.'}
              </span>
            </div>
            {scopeKind === 'international' ? (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
                <input aria-label="Search home country" placeholder="Search your country"
                  value={countryQuery} onChange={(e) => setCountryQuery(e.target.value)}
                  style={{ ...input, width: 190 }} />
                <label style={{ fontSize: 13.5, color: '#e2e8f0' }}>
                  Pick your home country:{' '}
                  <select aria-label="Home country" value={homeCountry}
                    onChange={(e) => setHomeCountry(e.target.value)} style={input}>
                    {allCountryOptions.slice(0, 120).map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name} · {c.continent}</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
                {orb('CONTINENT', scopeKind === 'continent', () => setScopeKind('continent'))}
                {orb('COUNTRY', scopeKind === 'country', () => setScopeKind('country'))}
                {scopeKind === 'continent' ? (
                  <select aria-label="Continent" value={continent}
                    onChange={(e) => setContinent(e.target.value)} style={input}>
                    {BOARD_CONTINENTS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <>
                    <input aria-label="Search country" placeholder="Search a country"
                      value={countryQuery} onChange={(e) => setCountryQuery(e.target.value)}
                      style={{ ...input, width: 170 }} />
                    <select aria-label="Country" value={countrySlug}
                      onChange={(e) => setCountrySlug(e.target.value)} style={input}>
                      {countryOptions.slice(0, 80).map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name} ({c.admin1.length} divisions)
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            )}
            <p style={{ color: '#cbd5e1', fontSize: 13.5 }}>
              {scopeLabel(scope)}. {preview?.note || 'Loading the map…'}
              {' '}Antarctica is not a territory — it is not a country and has no divisions.
            </p>
            {scopeKind === 'international' ? (
              <p style={{ fontSize: 13.5, color: '#e2e8f0', margin: 0 }}>
                {homeCountryName
                  ? <>Your home country <strong>{homeCountryName}</strong> sits in the{' '}
                    <strong>{(preview?.territories || []).find((t) => t.id === effectiveHomePick)?.name || '…'}</strong>{' '}
                    territory — that piece is dealt to you.</>
                  : 'Pick a home country and its territory is dealt to you.'}
              </p>
            ) : (
              <label style={{ fontSize: 13.5, color: '#e2e8f0' }}>
                Your home piece (country / province / state / region):{' '}
                <select aria-label="Home piece" value={homePick}
                  onChange={(e) => setHomePick(e.target.value)} style={input}>
                  <option value="">Random deal</option>
                  {(preview?.territories || []).map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
            )}
          </section>

          <section style={panel}>
            <h2 style={{ marginTop: 0, fontSize: 16, letterSpacing: 2 }}>2 · SIDES — PICK A COUNTRY, ITS FLAG WRAPS THE TILES</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              {[2, 3, 4, 5, 6].map((n) => (
                <span key={n} style={{ display: 'contents' }}>
                  {orb(`${n} SIDES`, seatCount === n, () => setSeatCount(n), 54)}
                </span>
              ))}
              {orb('PVP', seatKinds.slice(0, seatCount).every((k) => k === 'human'),
                () => setSeatKinds(Array(6).fill('human')), 54)}
              {orb('VS AI', seatKinds[0] === 'human' && seatKinds.slice(1, seatCount).every((k) => k !== 'human'),
                () => setSeatKinds(['human', 'ai', 'ai', 'ai', 'ai', 'ai']), 54)}
              {orb('BOTH', false,
                () => setSeatKinds(['human', 'human', 'ai', 'agent', 'ai', 'agent']), 54)}
              {orb('REROLL FLAGS', false, rerollSides, 54)}
            </div>
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {seats.map((s, i) => (
                <div key={s.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  {s.flag ? <img src={s.flag} alt="" style={{ width: 44, height: 29, objectFit: 'cover', borderRadius: 4 }} /> : null}
                  <strong style={{ minWidth: 90 }}>{s.name}</strong>
                  <select aria-label={`Country for ${s.name}`}
                    value={flagged.find((c) => c.name === s.flagCountry)?.slug || ''}
                    onChange={(e) => {
                      const picked = flagged.find((c) => c.slug === e.target.value);
                      if (!picked) return;
                      setSides((prev) => {
                        const next = [...prev];
                        while (next.length <= i) next.push({});
                        next[i] = { flagCountry: picked.name, flag: picked.flag };
                        return next;
                      });
                    }} style={input}>
                    <option value="">{s.flagCountry || 'drawing a country…'}</option>
                    {[...flagged].sort((a, b) => a.name.localeCompare(b.name))
                      .map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}</option>
                      ))}
                  </select>
                  {['human', 'ai', 'agent'].map((k) => (
                    <span key={k} style={{ display: 'contents' }}>
                      {orb(k === 'human' ? 'HUMAN' : k === 'ai' ? 'AI' : 'AGENT',
                        seatKinds[i] === k,
                        () => setSeatKinds(seatKinds.map((x, j) => (j === i ? k : x))), 46)}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            <p style={{ color: '#94a3b8', fontSize: 12.5, marginBottom: 0 }}>
              Agent seats are Supabase agent turns: the host drives them through the
              same official rules and every move is recorded.
            </p>
          </section>

          <section style={panel}>
            <h2 style={{ marginTop: 0, fontSize: 16, letterSpacing: 2 }}>3 · LOBBY</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <label style={{ fontSize: 13.5 }}>
                Lobby timer{' '}
                <select aria-label="Lobby timer minutes" value={timerMinutes}
                  onChange={(e) => setTimerMinutes(Number(e.target.value))} style={input}>
                  {[0, 1, 2, 5, 10].map((m) => (
                    <option key={m} value={m}>{m === 0 ? 'No timer' : `${m} min`}</option>
                  ))}
                </select>
              </label>
              {orb('START LOCAL', false, () => startGame(), 70)}
              {orb('HOST CLOUD', false, hostCloud, 70)}
              <input aria-label="Lobby code" placeholder="CODE" value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                style={{ ...input, width: 110, textTransform: 'uppercase' }} />
              {orb('JOIN', false, () => joinCloud(joinCode, false), 54, joinCode.length < 4)}
              {orb('SPECTATE', false, () => joinCloud(joinCode, true), 54, joinCode.length < 4)}
            </div>
            {secondsLeft != null ? (
              <p style={{ color: GOLD, fontWeight: 800, fontSize: 20, margin: '10px 0 0' }}>
                Lobby starts in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </p>
            ) : null}
            {cloud ? (
              <div style={{ display: 'grid', gap: 8, marginTop: 12, fontSize: 14 }}>
                <div>Lobby code <strong style={{ color: GOLD, letterSpacing: 2 }}>{cloud.code}</strong>
                  {cloud.spectate ? ' · spectating' : cloud.host ? ' · you host' : ` · seat ${(cloud.mySeat ?? 0) + 1}`}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {orb('COPY CODE', false, () => copyText(cloud.code, 'code'), 54)}
                  {orb('COPY JOIN LINK', false, () => copyText(joinLink(cloud.code), 'join link'), 54)}
                  {orb('SHARE JOIN', false, () => shareText(joinLink(cloud.code), 'Join my Risk Mode lobby'), 54)}
                  {orb('COPY SPECTATOR LINK', false, () => copyText(spectatorLink(cloud.code), 'spectator link'), 54)}
                  {orb('SHARE SPECTATOR', false, () => shareText(spectatorLink(cloud.code), 'Watch my Risk Mode game'), 54)}
                  {cloud.host ? orb('START NOW', false, () => {
                    setLobbyStatus(cloud.lobbyId, 'playing', null);
                    setSecondsLeft(null);
                    startGame();
                  }, 62) : null}
                </div>
                {copied ? <span style={{ color: '#86efac' }}>Copied {copied}.</span> : null}
              </div>
            ) : (
              <p style={{ color: '#94a3b8', fontSize: 12.5, marginBottom: 0 }}>
                Cloud PvP is live: HOST CLOUD opens a lobby, share the join link
                for players or the spectator link for watchers — every turn lands
                in real time. Sign in to host or join; local vs AI / agent seats
                play the full game signed out.
              </p>
            )}
          </section>

          <section style={panel}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {orb('RULES', showRules, () => setShowRules(!showRules), 54)}
              <strong>Official Risk rules</strong>
            </div>
            {showRules ? (
              <ul style={{ color: '#cbd5e1', fontSize: 13.5, lineHeight: 1.55, paddingLeft: 18 }}>
                <li>Starting armies by sides (2:40, 3:35, 4:30, 5:25, 6:20 on the classic 42, scaled to this divided board), dealt territories, borders reinforced.</li>
                <li>Each turn: trade cards, reinforce max(3, territories ÷ 3) plus whole-group bonuses, attack, one fortify move, draw a card if you conquered.</li>
                <li>Attack: up to 3 dice vs up to 2, highest pairs compared, ties go to the defender. Conquer and move in at least the dice you rolled.</li>
                <li>Cards: Land Troops, Airstrike, Nuke, Wild Combo. A set is three of a kind, one of each, or any set with a Wild. Sets pay 4, 6, 8, 10, 12, 15, then +5. A pictured territory you hold gets +2. Five cards forces a trade.</li>
                <li>Eliminate a side and take their cards. Hold the whole divided map to win.</li>
              </ul>
            ) : null}
            <div style={{ display: 'flex', gap: 8, marginTop: 10, overflowX: 'auto' }}>
              {Object.values(CARD_TYPES).map((c) => (
                <img key={c.id} src={c.art} alt={`${c.label} card`}
                  style={{ width: 92, borderRadius: 10, border: `1px solid ${GOLD}66`, flex: '0 0 auto' }} />
              ))}
              <img src="/risk-mode/dice-wrap.webp" alt="Wrapped dice: black wrap, gold Omega"
                style={{ width: 150, objectFit: 'cover', borderRadius: 10, border: `1px solid ${GOLD}66`, flex: '0 0 auto' }} />
            </div>
          </section>
        </div>
      </main>
    );
  }

  const selectedT = board?.territories.find((t) => t.id === selected);
  const togglePanel = (key) => setPanels((prev) => ({ ...prev, [key]: !prev[key] }));
  // Minimize orb for a docked panel: MIN while open, the
  // panel's name while minimized. Plain circle, in flow.
  const dockOrb = (key, label) => orb(
    panels[key] ? 'MIN' : label, panels[key], () => togglePanel(key), 46, false,
    `${panels[key] ? 'Minimize' : 'Expand'} ${label.toLowerCase()} panel`);
  const hint = game.phase === 'reinforce'
    ? `${game.reinforcements} armies${myTurn ? ' — tap your tile, dial, confirm' : ''}`
    : game.phase === 'attack'
      ? (myTurn ? 'Tap your tile, then a touching enemy' : 'Watching the attack…')
      : game.phase === 'fortify' ? 'Fortified — end the turn when ready'
        : winner ? `${winner.name} holds the whole map` : '';
  return (
    <main style={{
      height: '100dvh', position: 'relative',
      background: '#050507', color: '#f8fafc', fontFamily: 'system-ui, sans-serif',
      overflow: 'hidden', boxSizing: 'border-box',
    }}>
      {/* Board dominant: full screen, behind every orb. */}
      <div style={{ position: 'absolute', inset: 0 }}>
        {board ? (
          <RiskBoard3D territories={board.territories} state={game}
            selected={selected} targets={targets} onPick={onPick}
            viewReset={viewReset} />
        ) : null}
      </div>

      {/* Player orbs along the top (Merlin Dec 29): the team /
          territory identity (flag) fills each orb, tiles under
          it, and the orb whose turn it is glows. STATS hidden
          in this realm; row clears the mail orb. */}
      <header style={{
        position: 'absolute', left: 0, right: 0, zIndex: 5, top: 8,
        display: 'flex', gap: 8, alignItems: 'flex-start',
        padding: '0 10px 0 70px', pointerEvents: 'none',
        overflowX: 'auto',
      }}>
        {game.players.map((pl) => {
          const isTurn = game.turn === pl.id && game.phase !== 'ended';
          return (
            <button type="button" key={pl.id}
              aria-label={`${pl.name}, ${pl.flagCountry}, ${ownedBy(game, pl.id).length} tiles${isTurn ? ', their turn' : ''}${pl.alive ? '' : ', out'}`}
              aria-pressed={isTurn}
              onClick={() => {
                setNotice(`${pl.name} · ${pl.flagCountry} · ${ownedBy(game, pl.id).length} tiles${pl.alive ? '' : ' · out'}${isTurn ? ` · ${game.phase}` : ''}`);
                setPanels((prev) => ({ ...prev, info: true }));
              }}
              style={{
                pointerEvents: 'auto', flex: '0 0 auto', width: 54, height: 54,
                borderRadius: '50%', cursor: 'pointer', padding: 0,
                overflow: 'hidden', position: 'relative',
                border: `3px solid ${isTurn ? GOLD : '#e2e8f0'}`,
                boxShadow: isTurn
                  ? `0 0 18px 6px ${GOLD}, 0 0 4px 1px ${GOLD}` : 'none',
                opacity: pl.alive ? 1 : 0.35, background: '#0b0b10',
              }}>
              {pl.flag ? (
                <img src={pl.flag} alt="" style={{
                  position: 'absolute', inset: 0, width: '100%', height: '100%',
                  objectFit: 'cover',
                }} />
              ) : null}
              <span style={{
                position: 'absolute', left: 0, right: 0, bottom: 0,
                background: 'rgba(5,5,7,0.78)', color: '#fff',
                fontSize: 9.5, fontWeight: 800, lineHeight: 1.25,
                padding: '1px 2px',
              }}>
                {pl.name.replace('Player ', 'P').replace('Agent ', 'Ag')}
                {' · '}{ownedBy(game, pl.id).length}
              </span>
            </button>
          );
        })}
        <span style={{ pointerEvents: 'auto', display: 'contents' }}>
          {dockOrb('info', 'INFO')}
          {orb('FIT MAP', false, () => {
            setSelected(null); setViewReset((n) => n + 1);
          }, 46, false, 'Fit the whole board in view')}
        </span>
      </header>

      {panels.info ? (
        <section aria-label="Turn info" style={{
          ...panel, position: 'absolute', zIndex: 7, left: 10, right: 10,
          top: 8,
          padding: '10px 12px', fontSize: 13,
          maxHeight: '34dvh', overflowY: 'auto',
        }} onClick={() => togglePanel('info')}>
          <strong style={{ letterSpacing: 3 }}>
            RISK <span style={{ color: GOLD }}>MODE</span>
          </strong>
          <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
            {game.scopeLabel} · {board?.note}
            {cloud ? ` · lobby ${cloud.code}${cloud.spectate ? ' · spectating' : ''}` : ' · local'}
          </div>
          <div style={{ color: '#e2e8f0', marginTop: 6 }}>
            {game.phase === 'reinforce'
              ? `${game.reinforcements} armies to place${myTurn ? ' — tap your tile' : ''}. Next trade pays ${tradeValue(game.tradeCount)}.`
              : game.phase === 'attack'
                ? (myTurn ? 'Tap your tile, then a touching enemy tile. Or fortify / end.' : 'Watching the attack…')
                : game.phase === 'fortify' ? 'Fortified. End the turn when ready.'
                  : winner ? `${winner.name} (${winner.flagCountry}) holds the whole map.` : ''}
          </div>
          {selectedT ? (
            <div style={{ color: '#cbd5e1', marginTop: 4 }}>
              {selectedT.name} · {game.players.find((pl) => pl.id === game.owners[selectedT.id])?.name}
              {' '}· {game.troops[selectedT.id]} soldiers · {selectedT.group}
              {' '}· touches {game.adjacency[selectedT.id]
                .map((id) => board.territories.find((t) => t.id === id)?.name)
                .filter(Boolean).join(', ')}
            </div>
          ) : null}
          {notice ? <div style={{ color: '#fca5a5', marginTop: 4 }}>{notice}</div> : null}
          <div style={{ color: '#94a3b8', fontSize: 11.5, marginTop: 6 }}>
            Tap to hide · drag the board to roam, pinch to zoom
          </div>
        </section>
      ) : null}
      {!panels.info && notice ? (
        <div style={{
          position: 'absolute', zIndex: 5, left: 10, right: 10,
          top: 72,
          color: '#fca5a5', fontSize: 13, textAlign: 'center',
          background: 'rgba(8,8,12,0.82)', borderRadius: 999, padding: '6px 12px',
        }}>{notice}</div>
      ) : null}

      {/* Bottom panel last in the list (Merlin Dec 29): cards/log
          expand at the very bottom, under the controls row. */}
      <section style={{
        position: 'absolute', zIndex: 5, left: 0, right: 0, bottom: 0,
        background: 'rgba(5,5,7,0.88)', borderTop: `1px solid ${GOLD}55`,
        maxHeight: '42dvh', overflowY: 'auto',
        padding: '8px 10px calc(8px + env(safe-area-inset-bottom))',
        boxSizing: 'border-box',
      }}>
        {/* Phase bottom-centre (Risk mobile): whose phase it
            is sits centred over the controls, not the top. */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
          <span style={{
            fontSize: 13, fontWeight: 800, letterSpacing: 0.6,
            background: 'rgba(8,8,12,0.9)', border: `1px solid ${GOLD}`,
            borderRadius: 999, padding: '6px 16px', color: GOLD,
            whiteSpace: 'nowrap',
          }}>
            {game.phase === 'ended' ? 'Game over'
              : `${turnPlayer?.name} · ${game.phase === 'reinforce'
                ? `deploy ${game.reinforcements}` : game.phase}`}
          </span>
        </div>
        {deploy && myTurn && game.phase === 'reinforce' ? (
          <div role="group" aria-label="Deploy troops" style={{
            display: 'flex', gap: 10, alignItems: 'center',
            justifyContent: 'center', flexWrap: 'wrap', marginBottom: 8,
            background: 'rgba(8,8,12,0.92)', border: `1px solid ${GOLD}`,
            borderRadius: 999, padding: '8px 14px',
          }}>
            <strong style={{ fontSize: 13 }}>
              Deploy {deploy.count} to{' '}
              {board?.territories.find((t) => t.id === deploy.tid)?.name}
            </strong>
            {orb('−', false, () => setDeploy((d) => d && ({
              ...d, count: Math.max(1, d.count - 1) })), 44, deploy.count <= 1,
              'One fewer troop')}
            <input type="range" min={1} max={Math.max(1, game.reinforcements)}
              step={1} value={deploy.count}
              aria-label="Troops to deploy"
              onChange={(e) => setDeploy((d) => d && ({
                ...d, count: Number(e.target.value) }))}
              style={{ width: 'min(38vw, 180px)', accentColor: GOLD }} />
            {orb('+', false, () => setDeploy((d) => d && ({
              ...d, count: Math.min(game.reinforcements, d.count + 1) })), 44,
              deploy.count >= game.reinforcements, 'One more troop')}
            {orb('CANCEL', false, () => setDeploy(null), 52, false,
              'Cancel deploy')}
            {orb('CONFIRM', true, () => {
              if (act(placeTroops(game, game.turn, deploy.tid,
                deploy.count), 'place')) setDeploy(null);
            }, 58, false, 'Confirm deploy')}
          </div>
        ) : null}
        {/* One compact instruction line; tap opens INFO. */}
        <button type="button" onClick={() => togglePanel('info')}
          aria-label="Expand info panel"
          style={{
            display: 'block', width: '100%', textAlign: 'left',
            background: 'none', border: 'none', cursor: 'pointer',
            color: '#e2e8f0', fontSize: 13, padding: '0 2px 6px',
          }}>
          {hint}
          <span style={{ color: '#94a3b8' }}>
            {' '}· {hand.length ? `${hand.length} card${hand.length === 1 ? '' : 's'}` : 'no cards'}
            {' '}· next reinforcements {turnPlayer ? reinforcementsFor(game, turnPlayer.id) : 0}
          </span>
        </button>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: panels.play || panels.log ? 8 : 0 }}>
          {dockOrb('play', 'CARDS ▼')}
          {dockOrb('log', 'LOG ▼')}
          {game.phase === 'reinforce' && myTurn ? [1, 5, 0].map((n) => (
            <span key={n} style={{ display: 'contents' }}>
              {orb(n === 0 ? 'PLACE ALL' : `PLACE ${n}`, placeCount === n,
                () => setPlaceCount(n), 52)}
            </span>
          )) : null}
          {game.phase === 'attack' && myTurn ? (
            <>
              {[1, 2, 3].map((n) => (
                <span key={n} style={{ display: 'contents' }}>
                  {orb(`${n} DICE`, diceCount === n, () => setDiceCount(n), 52)}
                </span>
              ))}
              {orb('FORTIFY', !!fortifyFrom, () => {
                if (selected && game.owners[selected] === game.turn) {
                  setFortifyFrom(fortifyFrom ? null : selected);
                  setNotice(fortifyFrom ? '' : 'Now tap a touching tile of yours.');
                } else setNotice('Pick your tile first, then FORTIFY.');
              }, 52)}
            </>
          ) : null}
          {myTurn && game.phase !== 'ended'
            ? orb('END TURN', false, () => act(endTurn(game, game.turn), 'end'), 58)
            : null}
        </div>
        {panels.play ? (
        <>
        {cloud ? (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {orb('COPY JOIN LINK', false, () => copyText(joinLink(cloud.code), 'join link'), 54)}
            {orb('SHARE SPECTATOR', false,
              () => shareText(spectatorLink(cloud.code), 'Watch my Risk Mode game'), 54)}
            {copied ? <span style={{ fontSize: 12.5, color: '#86efac' }}>copied {copied}</span> : null}
          </div>
        ) : !hand.length ? (
          <div style={{ fontSize: 12.5, color: '#94a3b8' }}>No cards yet — conquer a tile to draw.</div>
        ) : null}

        {hand.length ? (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 12.5, color: '#cbd5e1', marginBottom: 6 }}>
              {turnPlayer?.name}&apos;s cards ({hand.length})
              {hand.length >= 5 ? ' — five cards: a trade is forced by the rules' : ''}
              {myTurn && game.phase === 'reinforce'
                ? ' — pick 3 for a set, then TRADE' : ''}
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', alignItems: 'flex-start' }}>
              {hand.map((card) => {
                const picked = pickedCards.includes(card.id);
                const pictured = card.territoryId
                  ? board?.territories.find((t) => t.id === card.territoryId) : null;
                return (
                  <button type="button" key={card.id}
                    aria-label={`${CARD_TYPES[card.type].label} card${pictured ? `, ${pictured.name}` : ''}`}
                    aria-pressed={picked}
                    onClick={() => myTurn && game.phase === 'reinforce' && setPickedCards(
                      picked ? pickedCards.filter((id) => id !== card.id)
                        : [...pickedCards.slice(-2), card.id])}
                    style={{
                      background: 'none', border: 'none', padding: 0,
                      cursor: 'pointer', flex: '0 0 auto', textAlign: 'center',
                      transform: picked ? 'translateY(-8px)' : 'none',
                    }}>
                    <img src={CARD_TYPES[card.type].art} alt=""
                      style={{
                        width: 76, borderRadius: 9, display: 'block',
                        border: `3px solid ${picked ? GOLD : '#334155'}`,
                      }} />
                    <span style={{ fontSize: 10.5, color: '#e2e8f0' }}>
                      {pictured ? pictured.name : 'Wild'}
                    </span>
                  </button>
                );
              })}
              {myTurn && game.phase === 'reinforce' ? (
                <>
                  {orb('TRADE SET', setReady, () => {
                    if (act(tradeCards(game, game.turn, pickedCards), 'trade')) {
                      setPickedCards([]);
                    }
                  }, 62, !setReady)}
                  {findSet(hand) ? orb('AUTO SET', false,
                    () => setPickedCards(findSet(hand).map((c) => c.id)), 54) : null}
                </>
              ) : null}
            </div>
          </div>
        ) : null}
        </>
        ) : null}

        {panels.log ? (
          <div style={{
            marginTop: 10, fontSize: 12.5, color: '#cbd5e1',
            display: 'grid', gap: 2, maxHeight: 92, overflowY: 'auto',
          }}>
            {[...game.log].reverse().slice(0, 8).map((line, i) => (
              <div key={`${i}-${line}`}>{line}</div>
            ))}
          </div>
        ) : null}
      </section>

      {game.phase === 'ended' && winner ? (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.88)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 14, padding: 18, boxSizing: 'border-box',
          textAlign: 'center',
        }}>
          <h2 style={{ margin: 0, letterSpacing: 3 }}>
            {winner.name} · {winner.flagCountry} TAKES THE MAP
          </h2>
          {winner.flag ? (
            <img src={winner.flag} alt={`${winner.flagCountry} flag`}
              style={{ width: 120, height: 78, objectFit: 'cover', borderRadius: 8, border: `2px solid ${GOLD}` }} />
          ) : null}
          <video src="/videos/risk-mode/dont-do-this.mp4" autoPlay playsInline controls
            onEnded={() => setVideoDone(true)}
            style={{
              width: 'min(560px, 92vw)', maxHeight: '52dvh', borderRadius: 16,
              border: `1px solid ${GOLD}88`, background: '#000',
            }} />
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {!videoDone ? orb('SKIP', false, () => setVideoDone(true), 54) : null}
            {orb('REMATCH', videoDone, () => {
              if (cloud?.spectate) { setNotice('Spectators watch the rematch land live.'); return; }
              startGame(scope, seats);
            }, 72, !videoDone)}
            {orb('END', false, () => {
              setGame(null); setBoard(null); setSelected(null);
              setSecondsLeft(null);
            }, 72, !videoDone)}
          </div>
          {!videoDone ? (
            <p style={{ color: '#cbd5e1', fontSize: 13, margin: 0 }}>
              Don&apos;t do this. Rematch or end when it finishes.
            </p>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
