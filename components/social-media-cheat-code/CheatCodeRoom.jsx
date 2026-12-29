'use client';

// components/social-media-cheat-code/CheatCodeRoom.jsx
// THE SOCIAL MEDIA CHEAT CODE ROOM (Merlin, 2026-10-26) — the
// town-and-city hashtag list, one piece at a time. Pick a
// platform (TikTok 5, Instagram 5, Facebook 30, YouTube 60 —
// each cap labeled with its source in
// lib/social-media-cheat-code/platforms.js), copy the piece,
// check it off. 3,098 tags total, re-divvied per platform.
//
// Dec 19 2026 wrap pass (Merlin): graphics wrap package wired
// (lib/social-media-cheat-code/wraps.js, opaque plates, art
// swaps in when it returns), ONE piece card at a time — the old
// cover-flow peeking cards and translucent blur panels ghosted
// text over each other on his phone — and every control is a
// plain circle orb with its label beneath: platform, Copy,
// Done, Prev, Next. Bottom clearance keeps the master portal
// and radio orbs off the content.
//
// The visitor does NOT walk around the room: they switch
// 1st-person / 3rd-person view, and pick a character who stands
// as the gatekeeper of the room. 3rd person shows the
// gatekeeper at the door; 1st person stands inside facing the
// piece. Either way exactly one piece card renders.
//
// Checks are PER ACCOUNT and PER PLATFORM, never shared: the
// signed-in account's record lives in /api/ui-state
// (`cheat_code_checks`, keyed platform + piece) with a
// localStorage instant cache; the DB wins on login. Guests keep
// a device-only record. An unchecked piece is honestly unchecked.
//
// WHERE YOU LEFT OFF (Merlin, Dec 28 2026): mode, country,
// platform, piece, view and gatekeeper persist per account in
// public.cheat_code_user_state via /api/cheat-code/state, so
// loading in from any computer returns to the page and
// settings left off. The SQL is written/staged, not run —
// until Merlin green-lights it the route answers 503 and the
// room keeps the place on the device and says so. An explicit
// ?country=/?mode= deep link still wins over the saved place.
//
// The per-visit prompt appears on EVERY visit and is dismissed
// by tapping it — never a blocking modal, and the dismissal is
// NEVER saved anywhere, so it returns on the next visit.
//
// Two modes (Merlin, Dec 27 2026): CANADA is how it was,
// untouched — the complete 3,098-tag list. INTERNATIONAL is
// the secondary mode for the rest of the world: pick a country
// (Canada skipped, already complete) and its town/city/region
// hashtags, built from the Master World mapping register,
// re-divvy at the same platform caps. Orb icons isolate the
// two modes; checks live in separate records per mode so a
// check in one can never mark a piece done in the other.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/ui';
import { TOTAL_TAGS, ALL_TAGS_TEXT } from '@/lib/social-media-cheat-code/chunks';
import {
  PLATFORMS,
  getPlatform,
  platformPieces,
  pieceRange,
  piecesForTags,
  pieceRangeForTags,
  pieceCountForTagCount,
} from '@/lib/social-media-cheat-code/platforms';
import {
  loadLocalChecks,
  saveLocalChecks,
  sanitizeCheatCodeChecks,
  loadLocalIntlChecks,
  saveLocalIntlChecks,
  sanitizeCheatCodeIntlChecks,
} from '@/lib/social-media-cheat-code/tracking';
import {
  loadLocalUserState,
  saveLocalUserState,
  sanitizeCheatCodeUserState,
} from '@/lib/social-media-cheat-code/user-state';
import {
  INTERNATIONAL_COUNTRIES,
  INTERNATIONAL_TOTAL_TAGS,
  getInternationalCountry,
} from '@/lib/social-media-cheat-code/international-index';
import {
  loadInternationalTags,
  searchInternationalCountries,
} from '@/lib/social-media-cheat-code/international';
import { wrapPlate, wrapOrb } from '@/lib/social-media-cheat-code/wraps';
import { CHARACTERS } from '@/lib/characters/roster';
import { EARTH_CHARACTER_EXTENSIONS } from '@/lib/earth/earth-characters';
import { EARTH_EXTENSION_CHARACTER_KEY } from '@/lib/earth/earth-extension-character';

// Silver over obsidian — every word in the room uses this scale.
const SILVER = '#e8e8ee';
const SILVER_DIM = '#c9c9d0';
const SILVER_MUTED = '#a7a7b3';
const RED = '#dc2626';

const GATEKEEPER_LS_KEY = 'olympus.cheatCodeGatekeeper.v1';
const DEFAULT_GATEKEEPER = 'x-me-wizard'; // The Grey Pilgrim

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function getToken() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
}

function GatekeeperFigure({ char, size }) {
  const [imgOk, setImgOk] = useState(true);
  if (!char) return null;
  if (char.preview && imgOk) {
    return (
      <img
        src={char.preview}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading="lazy"
        onError={() => setImgOk(false)}
        style={{ width: size, height: size, objectFit: 'cover', borderRadius: '9999px' }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center rounded-full"
      style={{ width: size, height: size, fontSize: size * 0.5, background: '#1c1917', border: '1px solid rgba(255,255,255,0.18)', color: SILVER }}
    >
      {char.emoji || (char.name || '?').slice(0, 1)}
    </span>
  );
}

// Plain circle orb, label beneath — the only control shape here.
function Orb({ label, sub, size = 72, active, wrapId, onClick, ariaLabel, children }) {
  return (
    <span className="flex shrink-0 flex-col items-center gap-1" style={{ width: size + 16 }}>
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel || label}
        aria-pressed={active === undefined ? undefined : !!active}
        className="flex items-center justify-center rounded-full transition-transform active:scale-95"
        style={{
          width: size,
          height: size,
          ...(wrapId ? wrapOrb(wrapId) : { background: '#171412' }),
          border: active ? `2px solid ${RED}` : '1px solid rgba(255,255,255,0.22)',
          boxShadow: active ? '0 0 18px rgba(220,38,38,0.45)' : '0 6px 18px rgba(0,0,0,0.5)',
          color: SILVER,
        }}
      >
        {children}
      </button>
      <span className="text-center text-xs font-bold leading-tight" style={{ color: SILVER }}>{label}</span>
      {sub ? (
        <span className="text-center text-[10px] leading-tight" style={{ color: SILVER_MUTED }}>{sub}</span>
      ) : null}
    </span>
  );
}

export default function CheatCodeRoom() {
  const [mode, setMode] = useState('canada'); // 'canada' | 'international'
  const [countryIso, setCountryIso] = useState('US');
  const [countryTags, setCountryTags] = useState(null); // null = loading
  const [intlChecks, setIntlChecks] = useState({});
  const [countryQuery, setCountryQuery] = useState('');
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [platformId, setPlatformId] = useState('facebook');
  const [index, setIndex] = useState(0);
  const [checks, setChecks] = useState({});
  const [signedIn, setSignedIn] = useState(false);
  const [copied, setCopied] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState('third'); // 'third' | 'first'
  const [gatekeeperId, setGatekeeperId] = useState(DEFAULT_GATEKEEPER);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const press = useRef(null);
  const saveTimer = useRef(null);
  // Place-saving: nothing is written back until the saved place
  // has been read (stateReady), so defaults can never overwrite
  // the account record before it loads.
  const [stateReady, setStateReady] = useState(false);
  const [stateSyncOk, setStateSyncOk] = useState(null); // null | true | false
  const stateSaveTimer = useRef(null);
  const deepLinkRef = useRef(false);

  const isIntl = mode === 'international';
  const country = getInternationalCountry(countryIso);
  const platform = getPlatform(platformId);
  const pieces = useMemo(
    () => (isIntl ? piecesForTags(countryTags || [], platformId) : platformPieces(platformId)),
    [isIntl, countryTags, platformId],
  );
  const pieceCount = pieces.length;
  const safeIndex = Math.min(index, Math.max(pieceCount - 1, 0));
  const tags = pieces[safeIndex] || [];

  const characters = useMemo(() => {
    const platform43 = CHARACTERS
      .map((c) => ({ id: c.id, name: c.name, preview: c.preview, num: parseInt(String(c.id).slice(1, 4), 10) }))
      .filter((c) => Number.isInteger(c.num) && c.num >= 1 && c.num <= 43)
      .sort((a, b) => a.num - b.num);
    const ext = EARTH_CHARACTER_EXTENSIONS.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }));
    return [...platform43, ...ext];
  }, []);
  const gatekeeper = characters.find((c) => c.id === gatekeeperId) || characters[0] || null;

  const go = useCallback((next) => {
    setIndex(((next % pieceCount) + pieceCount) % pieceCount);
    setCopied('');
  }, [pieceCount]);
  const prev = useCallback(() => go(safeIndex - 1), [go, safeIndex]);
  const next = useCallback(() => go(safeIndex + 1), [go, safeIndex]);

  const switchPlatform = useCallback((id) => {
    setPlatformId(id);
    setIndex(0);
    setCopied('');
  }, []);

  const switchMode = useCallback((nextMode) => {
    setMode(nextMode);
    setIndex(0);
    setCopied('');
  }, []);

  const pickCountry = useCallback((iso2) => {
    setCountryIso(iso2);
    setCountryPickerOpen(false);
    setCountryQuery('');
    setIndex(0);
    setCopied('');
  }, []);

  // International tags load lazily per continent chunk; Canada
  // mode never loads them. Deep link: ?mode=international and
  // ?country=MX open straight into that country.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('country') || params.get('mode')) deepLinkRef.current = true;
      const c = params.get('country');
      if (c && getInternationalCountry(c.toUpperCase())) {
        setCountryIso(c.toUpperCase());
        setMode('international');
      } else if (params.get('mode') === 'international') {
        setMode('international');
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!isIntl) return undefined;
    let alive = true;
    setCountryTags(null);
    loadInternationalTags(countryIso).then((loadedTags) => {
      if (alive) setCountryTags(loadedTags);
    });
    return () => { alive = false; };
  }, [isIntl, countryIso]);

  const applyUserState = useCallback((raw) => {
    const state = sanitizeCheatCodeUserState(raw);
    if (!state || deepLinkRef.current) return;
    setMode(state.mode);
    setCountryIso(state.countryIso);
    setPlatformId(state.platformId);
    setIndex(state.pieceIndex);
    setView(state.view);
    if (state.gatekeeperId && characters.some((c) => c.id === state.gatekeeperId)) {
      setGatekeeperId(state.gatekeeperId);
    }
  }, [characters]);

  useEffect(() => {
    let alive = true;
    setChecks(loadLocalChecks());
    setIntlChecks(loadLocalIntlChecks());
    applyUserState(loadLocalUserState());
    try {
      const stored = localStorage.getItem(GATEKEEPER_LS_KEY);
      const earthExt = localStorage.getItem(EARTH_EXTENSION_CHARACTER_KEY);
      if (stored && characters.some((c) => c.id === stored)) setGatekeeperId(stored);
      else if (earthExt && characters.some((c) => c.id === earthExt)) setGatekeeperId(earthExt);
    } catch {}
    (async () => {
      const token = await getToken();
      if (!alive) return;
      setSignedIn(!!token);
      if (!token) {
        setLoaded(true);
        if (alive) setStateReady(true);
        return;
      }
      try {
        const res = await fetch('/api/ui-state', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json().catch(() => null);
        const db = body && body.preferences ? sanitizeCheatCodeChecks(body.preferences.cheat_code_checks) : null;
        if (alive && db) {
          setChecks(db);
          saveLocalChecks(db);
        }
        const dbIntl = body && body.preferences ? sanitizeCheatCodeIntlChecks(body.preferences.cheat_code_intl_checks) : null;
        if (alive && dbIntl) {
          setIntlChecks(dbIntl);
          saveLocalIntlChecks(dbIntl);
        }
      } catch {}
      // The account place wins over the device cache.
      try {
        const res = await fetch('/api/cheat-code/state', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json().catch(() => null);
        if (alive) {
          setStateSyncOk(res.ok);
          if (res.ok && body && body.state) {
            applyUserState(body.state);
            saveLocalUserState(body.state);
          }
        }
      } catch {
        if (alive) setStateSyncOk(false);
      }
      if (alive) {
        setLoaded(true);
        setStateReady(true);
      }
    })();
    return () => {
      alive = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [characters, applyUserState]);

  // Save the place whenever it changes: device instantly,
  // account debounced. While International tags are still
  // loading the piece count is unknown, so saving waits —
  // a clamped-to-zero index must never overwrite the record.
  useEffect(() => {
    if (!stateReady) return undefined;
    if (isIntl && countryTags === null) return undefined;
    const state = {
      mode, countryIso, platformId,
      pieceIndex: safeIndex, view, gatekeeperId,
    };
    saveLocalUserState(state);
    if (stateSaveTimer.current) clearTimeout(stateSaveTimer.current);
    stateSaveTimer.current = setTimeout(async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const res = await fetch('/api/cheat-code/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ state }),
        });
        setStateSyncOk(res.ok);
      } catch {
        setStateSyncOk(false);
      }
    }, 600);
    return () => {
      if (stateSaveTimer.current) clearTimeout(stateSaveTimer.current);
    };
  }, [stateReady, isIntl, countryTags, mode, countryIso, platformId, safeIndex, view, gatekeeperId]);

  const persist = useCallback((nextChecks) => {
    saveLocalChecks(nextChecks);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const token = await getToken();
      if (!token) return;
      try {
        await fetch('/api/ui-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ preferences: { cheat_code_checks: nextChecks } }),
        });
      } catch {}
    }, 600);
  }, []);

  const persistIntl = useCallback((nextChecks) => {
    saveLocalIntlChecks(nextChecks);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const token = await getToken();
      if (!token) return;
      try {
        await fetch('/api/ui-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ preferences: { cheat_code_intl_checks: nextChecks } }),
        });
      } catch {}
    }, 600);
  }, []);

  const toggleCheck = useCallback((piece) => {
    if (isIntl) {
      setIntlChecks((prevChecks) => {
        const countryChecks = { ...(prevChecks[countryIso] || {}) };
        const platformChecks = { ...(countryChecks[platformId] || {}) };
        if (platformChecks[piece]) delete platformChecks[piece];
        else platformChecks[piece] = true;
        countryChecks[platformId] = platformChecks;
        const nextChecks = { ...prevChecks, [countryIso]: countryChecks };
        persistIntl(nextChecks);
        return nextChecks;
      });
      return;
    }
    setChecks((prevChecks) => {
      const platformChecks = { ...(prevChecks[platformId] || {}) };
      if (platformChecks[piece]) delete platformChecks[piece];
      else platformChecks[piece] = true;
      const nextChecks = { ...prevChecks, [platformId]: platformChecks };
      persist(nextChecks);
      return nextChecks;
    });
  }, [isIntl, countryIso, persist, persistIntl, platformId]);

  const pickGatekeeper = useCallback((id) => {
    setGatekeeperId(id);
    try {
      localStorage.setItem(GATEKEEPER_LS_KEY, id);
    } catch {}
    setPickerOpen(false);
  }, []);

  const copyPiece = useCallback(async () => {
    const ok = await copyText(tags.join(' '));
    setCopied(ok ? `Piece ${safeIndex + 1} copied — paste it into your post.` : 'Copy did not go through — long-press the tags to copy by hand.');
  }, [tags, safeIndex]);

  const copyAll = useCallback(async () => {
    if (isIntl) {
      const list = countryTags || [];
      const ok = await copyText(list.join(' '));
      setCopied(ok ? `All ${list.length.toLocaleString()} ${country ? country.name : ''} tags copied.` : 'Copy did not go through — long-press the tags to copy by hand.');
      return;
    }
    const ok = await copyText(ALL_TAGS_TEXT);
    setCopied(ok ? `All ${TOTAL_TAGS.toLocaleString()} tags copied.` : 'Copy did not go through — long-press the tags to copy by hand.');
  }, [isIntl, countryTags, country]);

  // Swipe turns the piece; taps on controls never navigate.
  const onPointerDown = (e) => {
    if (e.target.closest('button, input, label, a, textarea, select')) return;
    press.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!press.current) return;
    const dx = e.clientX - press.current.x;
    const dy = e.clientY - press.current.y;
    press.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
    }
  };

  const platformChecks = isIntl
    ? ((intlChecks[countryIso] || {})[platformId] || {})
    : (checks[platformId] || {});
  const doneCount = Object.keys(platformChecks).length;
  const done = !!platformChecks[safeIndex];

  return (
    <main className="min-h-screen" style={{ background: '#0a0908', color: SILVER_DIM }}>
      {/* Deep red glowing veins over obsidian — decorative only. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
          <path d="M0 22 L18 18 L30 30 L52 24 L70 34 L100 28" fill="none" stroke="#7f1d1d" strokeWidth="0.35" opacity="0.7" />
          <path d="M30 30 L38 48 L30 66 L44 82 L38 100" fill="none" stroke="#991b1b" strokeWidth="0.3" opacity="0.55" />
          <path d="M100 62 L78 58 L64 70 L48 66 L0 78" fill="none" stroke="#7f1d1d" strokeWidth="0.3" opacity="0.5" />
        </svg>
      </div>

      <div className="relative mx-auto w-full max-w-3xl px-3 pb-40 pt-3 sm:px-4">
        {/* Hero plate */}
        <section className="rounded-3xl px-4 pb-4 pt-14" style={{ ...wrapPlate('hero-plate'), border: '1px solid rgba(255,255,255,0.14)' }}>
          <BackButton />
          <h1
            className="text-3xl font-black tracking-wide"
            style={{
              backgroundImage: `url(/textures/social-media-cheat-code/letter-wrap.jpg), linear-gradient(120deg, ${SILVER}, #f87171, ${SILVER})`,
              backgroundSize: 'cover',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Social Media Cheat Code
          </h1>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: SILVER_DIM }}>
            {isIntl
              ? `The rest of the world — ${INTERNATIONAL_COUNTRIES.length} countries, ${INTERNATIONAL_TOTAL_TAGS.toLocaleString()} town, city and region hashtags from the Master World mapping register. Pick a country and a platform, copy a piece, check it off.`
              : `Every town and city hashtag — ${TOTAL_TAGS.toLocaleString()} tags. Pick a platform, copy a piece, check it off.`}
          </p>
          {!promptDismissed && (
            <div
              className="mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
              style={{ ...wrapPlate('prompt-plate'), border: '1px solid rgba(255,255,255,0.16)' }}
            >
              <span className="text-sm" style={{ color: SILVER }}>
                Copy a piece and drop it into your next social post.
              </span>
              <Orb label="Close" size={44} onClick={() => setPromptDismissed(true)} ariaLabel="Dismiss this message">
                <span aria-hidden="true" className="text-lg font-black">✕</span>
              </Orb>
            </div>
          )}
        </section>

        {/* Mode orbs — Canada how it was, International the rest
            of the world. The orbs isolate the two modes. */}
        <section className="mt-3 rounded-3xl px-4 py-4" style={{ ...wrapPlate('platform-plate'), border: '1px solid rgba(255,255,255,0.14)' }}>
          <span className="text-[11px] font-black uppercase tracking-[0.25em]" style={{ color: SILVER_MUTED }}>Pick a mode</span>
          <div className="mt-3 flex flex-wrap items-start justify-center gap-3">
            <Orb
              label="Canada"
              sub={`${TOTAL_TAGS.toLocaleString()} tags · complete`}
              size={72}
              active={!isIntl}
              onClick={() => switchMode('canada')}
              ariaLabel={`Canada mode — the complete ${TOTAL_TAGS.toLocaleString()} tag list`}
            >
              <img src="/flags/canada.png" alt="" aria-hidden="true" draggable={false} className="h-full w-full rounded-full object-cover" />
            </Orb>
            <Orb
              label="International"
              sub={`${INTERNATIONAL_COUNTRIES.length} countries`}
              size={72}
              active={isIntl}
              onClick={() => switchMode('international')}
              ariaLabel={`International mode — pick from ${INTERNATIONAL_COUNTRIES.length} countries, Canada skipped because it is already complete`}
            >
              <img src="/textures/skyscraper/photo-globe-blue-wrap.jpg" alt="" aria-hidden="true" draggable={false} className="h-full w-full rounded-full object-cover" />
            </Orb>
          </div>
          {isIntl && (
            <div className="mt-3">
              <div className="flex flex-wrap items-start justify-center gap-3">
                <span className="flex flex-col items-center gap-1" style={{ width: 104 }}>
                  {country && country.flag ? (
                    <img src={country.flag} alt="" aria-hidden="true" draggable={false} className="rounded-full object-cover" style={{ width: 60, height: 60, border: '1px solid rgba(255,255,255,0.22)' }} />
                  ) : (
                    <span className="flex items-center justify-center rounded-full text-sm font-black" style={{ width: 60, height: 60, background: '#171412', border: '1px solid rgba(255,255,255,0.22)', color: SILVER }}>
                      {country ? country.iso2 : '—'}
                    </span>
                  )}
                  <span className="max-w-full truncate text-center text-xs font-bold" style={{ color: SILVER }}>{country ? country.name : 'Country'}</span>
                  <span className="text-center text-[10px]" style={{ color: SILVER_MUTED }}>
                    {country ? `${country.tagCount.toLocaleString()} tags · ${country.continent}` : ''}
                  </span>
                </span>
                <Orb
                  label={countryPickerOpen ? 'Close' : 'Choose'}
                  sub="country"
                  size={60}
                  active={countryPickerOpen}
                  onClick={() => setCountryPickerOpen((o) => !o)}
                  ariaLabel="Choose a country"
                >
                  <span aria-hidden="true" className="text-xl font-black">⇄</span>
                </Orb>
              </div>
              {countryPickerOpen && (
                <div className="mt-3 rounded-2xl p-2" style={{ background: '#100c0c', border: '1px solid rgba(255,255,255,0.14)' }}>
                  <input
                    type="search"
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                    placeholder="Search countries…"
                    aria-label="Search countries"
                    className="min-h-[48px] w-full rounded-full px-4 text-sm"
                    style={{ background: '#171412', border: '1px solid rgba(255,255,255,0.18)', color: SILVER }}
                  />
                  <div className="mt-2 grid max-h-[300px] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {searchInternationalCountries(INTERNATIONAL_COUNTRIES, countryQuery).slice(0, 80).map((c) => (
                      <button
                        key={c.iso2}
                        type="button"
                        onClick={() => pickCountry(c.iso2)}
                        aria-pressed={c.iso2 === countryIso}
                        className="flex min-h-[48px] items-center gap-2 rounded-full px-3 py-1.5 text-left"
                        style={{
                          background: c.iso2 === countryIso ? '#2a1212' : '#171412',
                          border: c.iso2 === countryIso ? `1px solid ${RED}` : '1px solid rgba(255,255,255,0.10)',
                        }}
                      >
                        {c.flag ? (
                          <img src={c.flag} alt="" aria-hidden="true" draggable={false} loading="lazy" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-black" style={{ background: '#241d1a', color: SILVER }}>{c.iso2}</span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold" style={{ color: SILVER }}>{c.name}</span>
                          <span className="block text-[10px]" style={{ color: SILVER_MUTED }}>{c.continent} · {c.tagCount.toLocaleString()} tags</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-center text-[10px]" style={{ color: SILVER_MUTED }}>
                    Canada is not listed — it is already complete in Canada mode. Showing up to 80 matches; search to narrow.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Platform orbs */}
        <section className="mt-3 rounded-3xl px-4 py-4" style={{ ...wrapPlate('platform-plate'), border: '1px solid rgba(255,255,255,0.14)' }}>
          <span className="text-[11px] font-black uppercase tracking-[0.25em]" style={{ color: SILVER_MUTED }}>Pick a platform</span>
          <div className="mt-3 flex flex-wrap items-start justify-center gap-2">
            {PLATFORMS.map((p) => {
              const count = isIntl
                ? pieceCountForTagCount(country ? country.tagCount : 0, p.id)
                : platformPieces(p.id).length;
              const doneP = isIntl
                ? Object.keys(((intlChecks[countryIso] || {})[p.id] || {})).length
                : Object.keys(checks[p.id] || {}).length;
              return (
                <Orb
                  key={p.id}
                  label={p.name}
                  sub={`${p.cap} per piece · ${doneP}/${count} done`}
                  size={72}
                  active={p.id === platformId}
                  onClick={() => switchPlatform(p.id)}
                  ariaLabel={`${p.name} — ${p.cap} tags per piece, ${count} pieces, ${doneP} done`}
                >
                  <img src={p.logo} alt="" aria-hidden="true" draggable={false} className="h-9 w-9" />
                </Orb>
              );
            })}
          </div>
          <p className="mt-2 text-center text-xs leading-relaxed" style={{ color: SILVER_DIM }}>
            {platform.capLine}. <span style={{ color: SILVER_MUTED }}>{platform.capSource}</span>
          </p>
        </section>

        {/* View + gatekeeper */}
        <section className="mt-3 rounded-3xl px-4 py-4" style={{ ...wrapPlate('gatekeeper-plate'), border: '1px solid rgba(255,255,255,0.14)' }}>
          <div className="flex flex-wrap items-start justify-center gap-3">
            <Orb label="3rd person" sub="gatekeeper at the door" size={60} active={view === 'third'} onClick={() => setView('third')}>
              <span aria-hidden="true" className="text-xl font-black">3rd</span>
            </Orb>
            <Orb label="1st person" sub="inside, facing the piece" size={60} active={view === 'first'} onClick={() => setView('first')}>
              <span aria-hidden="true" className="text-xl font-black">1st</span>
            </Orb>
            <span className="flex flex-col items-center gap-1" style={{ width: 92 }}>
              <GatekeeperFigure char={gatekeeper} size={60} />
              <span className="max-w-full truncate text-center text-xs font-bold" style={{ color: SILVER }}>
                {gatekeeper ? gatekeeper.name : 'Gatekeeper'}
              </span>
              <span className="text-center text-[10px]" style={{ color: SILVER_MUTED }}>Gatekeeper</span>
            </span>
            <Orb label={pickerOpen ? 'Close' : 'Choose'} sub="gatekeeper" size={60} active={pickerOpen} onClick={() => setPickerOpen((o) => !o)}>
              <span aria-hidden="true" className="text-xl font-black">⇄</span>
            </Orb>
          </div>
          {pickerOpen && (
            <div
              className="mt-3 grid max-h-[280px] grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl p-2 sm:grid-cols-3"
              style={{ background: '#100c0c', border: '1px solid rgba(255,255,255,0.14)' }}
            >
              {characters.map((c) => {
                const active = c.id === gatekeeperId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickGatekeeper(c.id)}
                    aria-pressed={active}
                    className="flex min-h-[48px] items-center gap-2 rounded-full px-2 py-1.5 text-left"
                    style={{
                      background: active ? '#2a1212' : '#171412',
                      border: active ? `1px solid ${RED}` : '1px solid rgba(255,255,255,0.10)',
                    }}
                  >
                    <GatekeeperFigure char={c} size={32} />
                    <span className="truncate text-xs font-bold" style={{ color: SILVER }}>{c.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Progress + copy all */}
        <section className="mt-3 rounded-3xl px-4 py-4" style={{ ...wrapPlate('progress-plate'), border: '1px solid rgba(255,255,255,0.14)' }}>
          <div className="flex flex-wrap items-start justify-center gap-3">
            <span className="flex flex-col items-center gap-1" style={{ width: 120 }}>
              <span
                className="flex items-center justify-center rounded-full text-lg font-black"
                style={{ width: 72, height: 72, background: '#171412', border: '1px solid rgba(255,255,255,0.22)', color: SILVER, fontVariantNumeric: 'tabular-nums' }}
              >
                {doneCount}/{pieceCount}
              </span>
              <span className="text-center text-xs font-bold" style={{ color: SILVER }}>{platform.name} pieces done</span>
            </span>
            <Orb
              label="Copy all"
              sub={isIntl ? `${(country ? country.tagCount : 0).toLocaleString()} ${country ? country.name : ''} tags` : `${TOTAL_TAGS.toLocaleString()} tags`}
              size={72}
              wrapId="copy-orb"
              onClick={copyAll}
              ariaLabel={isIntl ? `Copy all ${country ? country.name : ''} tags` : `Copy all ${TOTAL_TAGS.toLocaleString()} tags`}
            >
              <span aria-hidden="true" className="text-2xl font-black">⧉</span>
            </Orb>
          </div>
          {!signedIn && loaded && (
            <p className="mt-2 text-center text-xs" style={{ color: SILVER_MUTED }}>
              Sign in to keep your checks and your place on every device — otherwise they live on this device only.
            </p>
          )}
          {signedIn && loaded && stateSyncOk === false && (
            <p className="mt-2 text-center text-xs" style={{ color: SILVER_MUTED }}>
              Your checks sync to your account. Your place is saved on this device for now — account place-saving needs its database table switched on.
            </p>
          )}
          <p aria-live="polite" className="mt-1 min-h-[1.25rem] text-center text-xs font-bold" style={{ color: SILVER }}>{copied}</p>
        </section>

        {/* ONE piece card at a time — no peeking neighbours. */}
        <section
          aria-label={`Piece ${safeIndex + 1} of ${pieceCount} for ${platform.name}`}
          className="mt-3 touch-pan-y select-none rounded-3xl px-4 py-4"
          style={{ ...wrapPlate('piece-plate'), border: done ? `1px solid ${RED}` : '1px solid rgba(255,255,255,0.16)' }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') prev();
            if (e.key === 'ArrowRight') next();
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-[0.25em]" style={{ color: SILVER, fontVariantNumeric: 'tabular-nums' }}>
              Piece {safeIndex + 1} of {pieceCount}
            </span>
            <span className="text-[11px]" style={{ color: SILVER_MUTED, fontVariantNumeric: 'tabular-nums' }}>
              {isIntl && country ? `${country.name} · ` : ''}Tags {isIntl ? pieceRangeForTags(countryTags || [], platformId, safeIndex) : pieceRange(platformId, safeIndex)}
            </span>
            {done && (
              <span className="rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: '#450a0a', border: `1px solid ${RED}`, color: SILVER }}>
                ✓ DONE
              </span>
            )}
          </div>
          <div aria-hidden="true" className="mt-2 h-px" style={{ background: `linear-gradient(90deg, ${RED}, rgba(220,38,38,0.1))` }} />

          <div className="mt-4 flex items-start justify-center gap-4">
            <Orb label="Copy" sub={`piece ${safeIndex + 1}`} size={84} wrapId="copy-orb" onClick={copyPiece} ariaLabel={`Copy piece ${safeIndex + 1}`}>
              <span aria-hidden="true" className="text-3xl font-black">⧉</span>
            </Orb>
            <Orb
              label={done ? 'Done' : 'Mark done'}
              sub={done ? 'posted ✓' : 'tap when posted'}
              size={84}
              wrapId="done-orb"
              active={done}
              onClick={() => toggleCheck(safeIndex)}
              ariaLabel={done ? `Piece ${safeIndex + 1} done — tap to undo` : `Mark piece ${safeIndex + 1} as complete`}
            >
              <span aria-hidden="true" className="text-3xl font-black" style={{ color: done ? '#34d399' : SILVER }}>✓</span>
            </Orb>
          </div>

          <div
            className="mt-4 max-h-[300px] overflow-y-auto rounded-2xl px-4 py-3"
            style={{ ...wrapPlate('tags-plate'), border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <p className="text-[13px] leading-relaxed" style={{ color: SILVER_DIM, overflowWrap: 'anywhere' }}>
              {isIntl && countryTags === null
                ? `Loading ${country ? country.name : ''} tags…`
                : isIntl && tags.length === 0
                  ? 'No tags loaded for this country — check your connection and pick it again.'
                  : tags.join(' ')}
            </p>
          </div>
        </section>

        {/* Prev / Next orbs + position */}
        <div className="mt-4 flex items-start justify-center gap-4">
          <Orb label="Prev" size={64} wrapId="prev-orb" onClick={prev} ariaLabel="Previous piece">
            <span aria-hidden="true" className="text-3xl font-black">‹</span>
          </Orb>
          <span className="flex flex-col items-center gap-1 pt-4" style={{ width: 110 }}>
            <span className="text-sm font-bold" style={{ color: SILVER, fontVariantNumeric: 'tabular-nums' }}>
              Piece {safeIndex + 1} of {pieceCount}
            </span>
            <span className="text-[10px]" style={{ color: SILVER_MUTED }}>swipe the card too</span>
          </span>
          <Orb label="Next" size={64} wrapId="next-orb" onClick={next} ariaLabel="Next piece">
            <span aria-hidden="true" className="text-3xl font-black">›</span>
          </Orb>
        </div>
        {pieceCount <= 60 ? (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 px-2" role="tablist" aria-label="Pieces">
            {pieces.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === safeIndex}
                aria-label={`Go to piece ${i + 1}${platformChecks[i] ? ' (done)' : ''}`}
                onClick={() => go(i)}
                className="h-2.5 rounded-full"
                style={{
                  width: i === safeIndex ? 28 : 10,
                  background: i === safeIndex ? SILVER : platformChecks[i] ? 'rgba(220,38,38,0.85)' : '#3f3f46',
                }}
              />
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-3 h-1.5 w-full max-w-[300px] overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${((safeIndex + 1) / pieceCount) * 100}%`, background: 'rgba(220,38,38,0.85)' }}
            />
          </div>
        )}
      </div>
    </main>
  );
}
