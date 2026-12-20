// app/education/page.jsx — Omega Education, branded under Omega.
//
// One place to find learning: pick a level (daycare to university), a
// field of study, and how far from home to look, and the page shows real
// schools, colleges, universities, daycare providers and trades
// authorities — each with a link to its own official site. It never
// invents an institution, and it never takes the application: Visit
// always opens the institution's own site in a new tab.
//
// Interactive suite (lib/education/interactive.js), same as Business
// Services: a guided finder (step questions -> matched schools with
// reasons), a saved shortlist, side-by-side compare of up to 3,
// per-school application checklists, and deadline reminders.
// Saved on this device and synced to your account when signed in
// (account-sync bundle, Dec 20). The directory states NO application
// deadlines, fees or admission rules, so none are invented: a
// reminder is a date the user found on the institution's official
// site and set themselves, exportable as a calendar (.ics) file.
//
// Data comes from the contracted API routes:
//   GET  /api/education/sources        -> the source registry (array)
//   GET  /api/education/search?...     -> { results[], sources[] }; takes
//     q, level, field, radiusKm (number, or 'province' / 'country' /
//     'any'), lat, lon, state, sources, limit. Province/country lift the
//     distance cap server-side; the page region-filters those scopes
//     itself on real results when the centre's region/country is known.
// A typed place is geocoded on the device via lib/education/geo.js
// (built-in city table first, Nominatim fallback) — the search API
// takes lat/lon, not a place string.
//
// The search covers the baked-in directory (615 entries: 476 Alberta
// K-12 schools from Alberta open data, plus 139 universities, colleges,
// daycare providers and trades authorities). K-12 schools teach the full
// curriculum, so they show for any field you pick — the page says so
// next to the field picker. College Scorecard joins the search once its
// free key is set on the server; until then US coverage is the bundled
// universities. Staged sources are shown with their exact gap.
//
// Below the search, the original Education space is kept: Miles'
// embark referral at the top of that section, and the Olympus learning
// links (lessons, Alexandria, Playbook, IQ Test, Meet the Gods, News).
//
// Laws: plain English, normal flow layout (no-overlap at 390px),
// tabular digits, expandable cards instead of a wall of text, plain
// circle orbs with labels beneath for every action. Single opaque
// view per section, keyed on change, no transitions — text can never
// ghost-double during a step, tab or results change.

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LEVELS, levelImageSrc, BACKGROUND_IMAGE_SRC } from '@/lib/education/levels.js';
import { FIELDS, fieldForKeywords, fieldById } from '@/lib/education/fields.js';
import {
  COMPARE_MAX,
  FINDER_QUESTIONS,
  addReminder,
  applicationChecklist,
  buildReminderICS,
  checklistProgress,
  compareEntries,
  daysUntil,
  isValidISODate,
  makeReminder,
  matchEntries,
  pruneEntries,
  pruneReminders,
  removeReminder,
  sortedReminders,
  toggleChecklistItem,
  toggleCompareEntry,
  toggleEntry,
} from '@/lib/education/interactive.js';
import { wrapBackground } from '@/lib/education/wraps.js';
import { loadAccountSync, saveAccountSync, mergeSuiteBundle } from '@/lib/account-sync.js';

// --- constants ------------------------------------------------------------

// Redwater, AB — Merlin's town, the default search centre.
// 53.94889° N, 113.10667° W (Wikipedia, Town of Redwater).
const DEFAULT_CENTRE = { lat: 53.9489, lon: -113.1067, label: 'Redwater, AB', region: 'Alberta', country: 'Canada' };

const RADIUS_OPTIONS = [
  { id: '5', km: 5, label: '5 km' },
  { id: '10', km: 10, label: '10 km' },
  { id: '25', km: 25, label: '25 km' },
  { id: '50', km: 50, label: '50 km' },
  { id: '100', km: 100, label: '100 km' },
  { id: 'province', km: null, scope: 'province', label: 'Province / state-wide' },
  { id: 'country', km: null, scope: 'country', label: 'Country-wide' },
  { id: 'anywhere', km: null, scope: 'anywhere', label: 'Abroad / anywhere' },
];

const SHORTLIST_KEY = 'olympus:education:shortlist';
const COMPARE_KEY = 'olympus:education:compare';
const CHECKLIST_KEY = 'olympus:education:checklists';
const REMINDERS_KEY = 'olympus:education:reminders';
const LEGACY_SAVED_KEY = 'olympus:education:saved';

// Miles' affiliate referral code — set to his real code once confirmed.
const MILES_REFERRAL_CODE = 'MILES';

const OLYMPUS_OPTIONS = [
  {
    route: '/olympian-education',
    title: 'Lessons',
    name: 'Olympian Education',
    desc: 'Twelve lessons across three schools: Wisdom of Athens, The Open Scrolls, and The Forge. Finish them all to earn the Olympian Scholar achievement.',
    tag: '12 lessons',
  },
  {
    route: '/alexandria',
    title: 'Archive',
    name: 'Alexandria',
    desc: 'The great archive — a library of knowledge for every curious mind.',
    tag: 'Library',
  },
  {
    route: '/playbook',
    title: 'E-Book Reader',
    name: 'Playbook',
    desc: 'Read the books that build worlds, right inside Olympus.',
    tag: 'Reading',
  },
  {
    route: '/iq-test',
    title: '3D Puzzle',
    name: 'IQ Test',
    desc: 'Test your mind in three dimensions.',
    tag: 'Challenge',
  },
  {
    route: '/meet-the-gods',
    title: 'God Guide',
    name: 'Meet the Gods',
    desc: 'Learn who rules Olympus and what each god stands for.',
    tag: 'Guide',
  },
  {
    route: '/trifold',
    title: 'News',
    name: 'News',
    desc: 'The weekly newspaper — read the multiverse every Tuesday.',
    tag: 'Weekly',
  },
];

// --- small pure helpers ---------------------------------------------------

function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function saveJSON(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  pushSyncBundle();
}
// Account sync (Dec 20): the suite's localStorage keys ride one
// account bundle. Saved on this device and synced to your account when signed in.
// Pushes start only after a successful load-merge, so a local subset
// can never overwrite the account bundle sight-unseen.
const SYNC_BUNDLE_KEYS = [SHORTLIST_KEY, COMPARE_KEY, CHECKLIST_KEY, REMINDERS_KEY, LEGACY_SAVED_KEY];
let accountSyncReady = false;
function bundleSnapshot() {
  const bundle = {};
  for (const key of SYNC_BUNDLE_KEYS) {
    bundle[key] = loadJSON(key, key === CHECKLIST_KEY ? {} : []);
  }
  return bundle;
}
function pushSyncBundle() {
  if (accountSyncReady) saveAccountSync('education', bundleSnapshot());
}
async function loadSyncBundle(applyMerged) {
  accountSyncReady = false;
  const server = await loadAccountSync('education');
  if (server === null) return; // signed out / setup pending: device only
  const merged = mergeSuiteBundle(bundleSnapshot(), server);
  for (const key of SYNC_BUNDLE_KEYS) {
    try {
      window.localStorage.setItem(key, JSON.stringify(merged[key] ?? (key === CHECKLIST_KEY ? {} : [])));
    } catch { /* ignore */ }
  }
  applyMerged(merged);
  accountSyncReady = true;
  saveAccountSync('education', merged);
}


function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function haversineKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatDistance(km) {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}

function locationLabel(entry) {
  if (!entry.location) return 'Location not listed';
  if (entry.online) return `${[entry.location.city, entry.location.region, entry.location.country].filter(Boolean).join(', ')} · online too`;
  const parts = [entry.location.city, entry.location.region, entry.location.country].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Location not listed';
}

function levelLabel(id) {
  const found = LEVELS.find((l) => l.id === id);
  return found ? found.label : id;
}

// --- circle orb action ------------------------------------------------------
// Plain circle orb, glyph inside, label beneath — every action on the
// page. No rectangles.

function Orb({ label, glyph, onClick, href, active, disabled, 'data-testid': testId, ariaLabel }) {
  const orbStyle = active ? styles.orbActive : styles.orb;
  const inner = href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={testId}
      aria-label={ariaLabel || label}
      style={orbStyle}
    >
      {glyph}
    </a>
  ) : (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      aria-label={ariaLabel || label}
      aria-pressed={active != null ? Boolean(active) : undefined}
      style={{ ...orbStyle, opacity: disabled ? 0.45 : 1 }}
    >
      {glyph}
    </button>
  );
  return (
    <span style={styles.orbWrap}>
      {inner}
      <span style={styles.orbLabel}>{label}</span>
    </span>
  );
}

// --- page -----------------------------------------------------------------

export default function EducationPage() {
  const [sources, setSources] = useState(null);
  const [sourcesError, setSourcesError] = useState('');

  const [centre, setCentre] = useState({ ...DEFAULT_CENTRE, from: 'default' });
  const [placeInput, setPlaceInput] = useState('');
  const [placeNote, setPlaceNote] = useState('');
  const [radiusId, setRadiusId] = useState('100');
  // Default radius is 100 km, not the Job Board's 25 km: the nearest
  // college or university to Redwater is about 60 km away, so 25 km
  // would return nothing for most program searches.
  const [geoError, setGeoError] = useState('');
  const geoAskedRef = useRef(false);

  const [keyword, setKeyword] = useState('');
  const [level, setLevel] = useState('');
  const [field, setField] = useState('');

  const [results, setResults] = useState([]);
  const [resultSources, setResultSources] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [shortlist, setShortlist] = useState([]);
  const [compare, setCompare] = useState([]);
  const [checklists, setChecklists] = useState({});
  const [reminders, setReminders] = useState([]);
  const [compareFull, setCompareFull] = useState(false);
  const [today, setToday] = useState('');
  const [copied, setCopied] = useState(false);
  const geoRef = useRef(null); // geocodePlace from lib/education/geo.js, when present

  // Swap in the real geocoder when the module exists in the tree. The
  // dynamic import path is built from parts so the build does not
  // hard-fail while lib/education/ is still landing — a miss just leaves
  // typed places searching unplaced.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const g = await import('@/lib/education/' + 'geo.js');
        if (alive && typeof g.geocodePlace === 'function') geoRef.current = g.geocodePlace;
      } catch {
        /* geocoder not in the tree yet — typed places search unplaced */
      }
    })();
    return () => { alive = false; };
  }, []);

  // Sources registry, once.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/education/sources');
        if (!res.ok) throw new Error(`sources returned ${res.status}`);
        const data = await res.json();
        if (alive) setSources(Array.isArray(data) ? data : data.sources || []);
      } catch (e) {
        if (alive) setSourcesError('The source list is not available yet — the Education sources are still being connected.');
      }
    })();
    return () => { alive = false; };
  }, []);

  // Shortlist / compare / checklists / reminders: device copy first,
  // then the account bundle merges in (union) when signed in.
  useEffect(() => {
    setShortlist(pruneEntries(loadJSON(SHORTLIST_KEY, [])));
    setCompare(pruneEntries(loadJSON(COMPARE_KEY, [])).slice(0, COMPARE_MAX));
    setChecklists(loadJSON(CHECKLIST_KEY, {}));
    setReminders(pruneReminders(loadJSON(REMINDERS_KEY, [])));
    setToday(todayISO());
    loadSyncBundle((merged) => {
      setShortlist(pruneEntries(merged[SHORTLIST_KEY]));
      setCompare(pruneEntries(merged[COMPARE_KEY]).slice(0, COMPARE_MAX));
      setChecklists(merged[CHECKLIST_KEY] && typeof merged[CHECKLIST_KEY] === 'object' ? merged[CHECKLIST_KEY] : {});
      setReminders(pruneReminders(merged[REMINDERS_KEY]));
    });
  }, []);

  // Legacy saved ids (pre-suite builds stored ids only): when a search
  // returns one of them, snapshot it into the shortlist so it is not lost.
  useEffect(() => {
    if (!results.length) return;
    const legacy = loadJSON(LEGACY_SAVED_KEY, []);
    if (!Array.isArray(legacy) || !legacy.length) return;
    setShortlist((prev) => {
      const have = new Set(prev.map((e) => e.id));
      const add = results.filter((e) => legacy.includes(e.id) && !have.has(e.id));
      if (!add.length) return prev;
      const next = pruneEntries([...prev, ...add]);
      saveJSON(SHORTLIST_KEY, next);
      saveJSON(LEGACY_SAVED_KEY, legacy.filter((id) => !add.some((e) => e.id === id)));
      return next;
    });
  }, [results]);

  const liveSourceCount = useMemo(
    () => (sources || []).filter((s) => s.status === 'live').length,
    [sources],
  );

  // A typed keyword that names a field offers that field, when none is
  // picked yet — a hint, never an auto-pick.
  const suggestedField = useMemo(() => {
    if (field) return null;
    const id = fieldForKeywords(keyword);
    return id ? fieldById(id) : null;
  }, [keyword, field]);

  // --- search -------------------------------------------------------------

  const runSearch = useCallback(async (overrides = {}) => {
    const q = overrides.keyword !== undefined ? overrides.keyword : keyword;
    const lvl = overrides.level !== undefined ? overrides.level : level;
    const fld = overrides.field !== undefined ? overrides.field : field;
    const rad = overrides.radiusId !== undefined ? overrides.radiusId : radiusId;
    const ctr = overrides.centre !== undefined ? overrides.centre : centre;

    const radius = RADIUS_OPTIONS.find((r) => r.id === rad) || RADIUS_OPTIONS.find((r) => r.id === '100');
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (lvl) params.set('level', lvl);
    if (fld) params.set('field', fld);
    // The search API takes radiusKm as a number, or the words 'province',
    // 'country' and 'any' (province/country lift the distance cap but
    // still need lat/lon to annotate distances).
    if (radius.km) params.set('radiusKm', String(radius.km));
    else if (radius.scope === 'province') params.set('radiusKm', 'province');
    else if (radius.scope === 'country') params.set('radiusKm', 'country');
    else params.set('radiusKm', 'any');
    if (ctr && ctr.lat != null) {
      params.set('lat', String(ctr.lat));
      params.set('lon', String(ctr.lon));
    }

    setSearching(true);
    setSearchError('');
    try {
      const res2 = await fetch(`/api/education/search?${params.toString()}`);
      if (!res2.ok) throw new Error(`search returned ${res2.status}`);
      const data = await res2.json();
      let list = Array.isArray(data.results) ? data.results : [];
      // Province / country scopes: the API lifts the distance cap but
      // does not region-filter, so the page does that part itself, on
      // real results, when the centre's region/country is known.
      if (radius.scope === 'province' && ctr && ctr.region) {
        const want = String(ctr.region).toLowerCase();
        list = list.filter((e) => !e.location || !e.location.region || String(e.location.region).toLowerCase() === want || e.online);
      }
      if (radius.scope === 'country' && ctr && ctr.country) {
        const want = String(ctr.country).toLowerCase();
        list = list.filter((e) => !e.location || !e.location.country || String(e.location.country).toLowerCase() === want || e.online);
      }
      setResults(list);
      setResultSources(Array.isArray(data.sources) ? data.sources : []);
      setHasSearched(true);
      return list;
    } catch (e) {
      setSearchError('Education search is not live yet — the sources are still being connected. Your filters stay on this page; try again once it is wired up.');
      setResults([]);
      return [];
    } finally {
      setSearching(false);
    }
  }, [keyword, level, field, radiusId, centre]);

  // A radius change re-filters the current search, once one has run.
  const changeRadius = useCallback((nextId) => {
    setRadiusId(nextId);
    if (hasSearched) runSearch({ radiusId: nextId });
  }, [hasSearched, runSearch]);

  const searchLevel = useCallback((levelId) => {
    setLevel(levelId);
    runSearch({ level: levelId });
    document.getElementById('education-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [runSearch]);

  // --- location ---------------------------------------------------------------

  const useMyLocation = useCallback(() => {
    if (geoAskedRef.current) return; // never ask twice
    geoAskedRef.current = true;
    if (!('geolocation' in navigator)) {
      setGeoError('This device has no location to share — type a city or postal code instead.');
      return;
    }
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCentre({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location', from: 'device' });
        if (hasSearched) runSearch({ centre: { lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location', from: 'device' } });
      },
      () => {
        // Denied or unavailable: fall back gracefully, never block.
        setGeoError('Location is off or was not shared — no problem, the search stays on Redwater, AB until you type a place.');
      },
      { timeout: 8000, maximumAge: 600000 },
    );
  }, [hasSearched, runSearch]);

  const applyPlace = useCallback(async () => {
    const place = placeInput.trim();
    if (!place) return;
    setPlaceNote('');
    setGeoError('');
    // Geocode the typed place on the device (city table first, then
    // Nominatim via lib/education/geo.js when it is in the tree). A hit
    // gives real coordinates, so radius filtering works from that place.
    let nextCentre = { lat: null, lon: null, label: place, region: null, country: null, from: 'manual' };
    try {
      if (geoRef.current) {
        const hit = await geoRef.current(place);
        if (hit && hit.lat != null) {
          const parts = String(hit.label || '').split(',').map((s) => s.trim()).filter(Boolean);
          nextCentre = {
            lat: hit.lat,
            lon: hit.lon,
            label: parts.length > 2 ? parts.slice(0, parts.length - 2).join(', ') : (parts[0] || place),
            region: parts.length > 2 ? parts[parts.length - 2] : null,
            country: parts.length > 1 ? parts[parts.length - 1] : null,
            from: 'manual',
          };
        } else {
          setPlaceNote(`Could not place “${place}” — searching from everywhere for now. Try a city name or a postal code.`);
        }
      } else {
        setPlaceNote(`No geocoder on this build yet — searching from everywhere for now.`);
      }
    } catch {
      setPlaceNote(`Could not place “${place}” — searching from everywhere for now.`);
    }
    setCentre(nextCentre);
    if (hasSearched) runSearch({ centre: nextCentre });
  }, [placeInput, hasSearched, runSearch]);

  const resetCentre = useCallback(() => {
    setCentre({ ...DEFAULT_CENTRE, from: 'default' });
    setPlaceInput('');
    if (hasSearched) runSearch({ centre: { ...DEFAULT_CENTRE, from: 'default' } });
  }, [hasSearched, runSearch]);

  // --- shortlist / compare / checklist / reminders ---------------------------

  const toggleSave = useCallback((entry) => {
    setShortlist((prev) => {
      const next = toggleEntry(prev, entry);
      saveJSON(SHORTLIST_KEY, next);
      return next;
    });
  }, []);

  const toggleComparePick = useCallback((entry) => {
    setCompare((prev) => {
      const { list, full } = toggleCompareEntry(prev, entry);
      setCompareFull(full);
      saveJSON(COMPARE_KEY, list);
      return list;
    });
  }, []);

  const toggleCheck = useCallback((entryId, itemId) => {
    setChecklists((prev) => {
      const next = toggleChecklistItem(prev, entryId, itemId);
      saveJSON(CHECKLIST_KEY, next);
      return next;
    });
  }, []);

  const saveReminder = useCallback((entry, date, label) => {
    const reminder = makeReminder(entry, date, label);
    if (!reminder) return false;
    setReminders((prev) => {
      const next = addReminder(prev, reminder);
      saveJSON(REMINDERS_KEY, next);
      return next;
    });
    return true;
  }, []);

  const deleteReminder = useCallback((id) => {
    setReminders((prev) => {
      const next = removeReminder(prev, id);
      saveJSON(REMINDERS_KEY, next);
      return next;
    });
  }, []);

  const cardProps = {
    shortlist, compare, checklists,
    onToggleSave: toggleSave, onToggleCompare: toggleComparePick,
    onToggleCheck: toggleCheck, onSaveReminder: saveReminder,
    centre, radiusId,
  };

  // --- Miles referral ---------------------------------------------------------------

  const embark = (e) => {
    e.preventDefault();
    const url = `${window.location.origin}/?ref=${encodeURIComponent(MILES_REFERRAL_CODE)}`;
    navigator.clipboard?.writeText(url).then(
      () => { setCopied(true); setTimeout(() => setCopied(false), 2000); },
      () => {},
    );
    window.location.href = url;
  };

  // --- derived ------------------------------------------------------------------

  const centreLabel = radiusId === 'anywhere' ? 'Anywhere' : `Near ${centre.label}`;

  // --- render -----------------------------------------------------------------

  return (
    <main style={styles.page}>
      <img src={BACKGROUND_IMAGE_SRC} alt="" aria-hidden="true" data-testid="education-background" style={styles.bgImg} />
      <div style={styles.wrap}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.mark} aria-hidden="true">Ω</div>
          <div>
            <h1 style={styles.title}>Education</h1>
            <p style={styles.byline}>by Omega</p>
          </div>
          <p style={styles.sourceCount}>
            {sources === null && !sourcesError
              ? 'Searching live sources…'
              : sourcesError
                ? 'Source list still connecting'
                : `Searching ${liveSourceCount} live source${liveSourceCount === 1 ? '' : 's'}`}
          </p>
        </header>

        <GuidedFinder
          {...cardProps}
          searching={searching}
          onFind={async (answers) => {
            const lvl = answers.level === 'all' ? '' : answers.level;
            const fld = answers.field === 'all' ? '' : answers.field;
            const rad = answers.distance || 'anywhere';
            setLevel(lvl);
            setField(fld);
            setRadiusId(rad);
            return runSearch({ level: lvl, field: fld, radiusId: rad, keyword: '' });
          }}
        />

        {/* Location + radius */}
        <section style={styles.card} aria-label="Where to search">
          <h2 style={styles.h2}>Where to search</h2>
          <p style={styles.centreLabel} data-testid="centre-label">{centreLabel}</p>
          <div style={styles.orbRow}>
            <Orb label="Use my location" glyph="◎" data-testid="use-my-location" onClick={useMyLocation} />
            {centre.from !== 'default' ? (
              <Orb label="Back to Redwater, AB" glyph="⌂" onClick={resetCentre} />
            ) : null}
          </div>
          {geoError ? <p role="status" style={styles.note}>{geoError}</p> : null}
          <label style={styles.fieldLabel}>
            Or a city or postal code
            <span style={styles.row}>
              <input
                data-testid="place-input"
                type="text"
                value={placeInput}
                onChange={(e) => setPlaceInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyPlace(); } }}
                placeholder="e.g. Edmonton, AB or T0A 2W0"
                style={{ ...styles.input, flex: 1 }}
              />
              <Orb label="Go" glyph="→" data-testid="apply-place" onClick={applyPlace} />
            </span>
          </label>
          {placeNote ? <p role="status" style={styles.note}>{placeNote}</p> : null}
          <fieldset style={styles.fieldset}>
            <legend style={styles.legend}>How far from there?</legend>
            <div style={styles.chipRow}>
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`radius-${opt.id}`}
                  onClick={() => changeRadius(opt.id)}
                  aria-pressed={radiusId === opt.id}
                  style={radiusId === opt.id ? styles.chipActive : styles.chip}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>
        </section>

        {/* Search */}
        <section style={styles.card} aria-label="Search education">
          <h2 style={styles.h2}>Search education</h2>
          <label style={styles.fieldLabel}>
            Keywords
            <input
              data-testid="search-keywords"
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } }}
              placeholder="e.g. nursing, welding, daycare"
              style={styles.input}
            />
          </label>
          {suggestedField ? (
            <p style={styles.note}>
              Looks like {suggestedField.label} —{' '}
              <button type="button" onClick={() => setField(suggestedField.id)} style={styles.linkButton}>
                narrow to {suggestedField.label}
              </button>
            </p>
          ) : null}
          <div style={styles.grid2}>
            <label style={styles.fieldLabel}>
              Level
              <select data-testid="search-level" value={level} onChange={(e) => setLevel(e.target.value)} style={styles.input}>
                <option value="">Any level</option>
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
            </label>
            <label style={styles.fieldLabel}>
              Field of study
              <select data-testid="search-field" value={field} onChange={(e) => setField(e.target.value)} style={styles.input}>
                <option value="">Any field</option>
                {FIELDS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </label>
          </div>
          <p style={styles.note}>
            K-12 schools teach the full curriculum, so they show for any field you pick.
            Save anything that fits to your shortlist, compare up to {COMPARE_MAX} side
            by side, and tick off each school’s checklist as you read its official
            site. Saved on this device and synced to your account when signed in.
          </p>
          {level ? (
            <p style={styles.note}>
              Level: <strong>{levelLabel(level)}</strong>
              {' '}<button type="button" onClick={() => { setLevel(''); if (hasSearched) runSearch({ level: '' }); }} style={styles.linkButton}>clear</button>
            </p>
          ) : null}
          {field ? (
            <p style={styles.note}>
              Field: <strong>{(FIELDS.find((f) => f.id === field) || {}).label || field}</strong>
              {' '}<button type="button" onClick={() => { setField(''); if (hasSearched) runSearch({ field: '' }); }} style={styles.linkButton}>clear</button>
            </p>
          ) : null}
          <div style={styles.orbRow}>
            <Orb
              label={searching ? 'Searching…' : 'Search'}
              glyph="⌕"
              data-testid="search-button"
              onClick={() => runSearch()}
              disabled={searching}
              active
            />
          </div>
          {searchError ? <p role="alert" style={styles.error}>{searchError}</p> : null}
        </section>

        {/* Results — single opaque view, keyed so a new search replaces
            the old text outright instead of painting over it. */}
        <section
          key={`results-${hasSearched}-${results.length}-${searching}`}
          style={styles.card}
          aria-label="Results"
          id="education-results"
        >
          <h2 style={styles.h2}>
            {hasSearched ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Results'}
          </h2>
          {resultSources.length ? (
            <p style={styles.note}>
              {resultSources.map((s) => `${s.id}: ${s.count != null ? `${s.count} found` : s.error || s.status}`).join(' · ')}
            </p>
          ) : null}

          {!hasSearched && !searching ? (
            <p style={styles.note}>Answer the finder above, search, or pick a level below, to see real schools and programs from the live sources.</p>
          ) : null}
          {hasSearched && results.length === 0 && !searching && !searchError ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-results') }} data-testid="empty-results">
              <p style={styles.note}>Nothing matched — try widening the distance, clearing the level or field, or a different keyword.</p>
            </div>
          ) : null}
          <div data-testid="results-list">
            {results.map((entry) => (
              <ResultCard key={entry.id} entry={entry} {...cardProps} />
            ))}
          </div>
        </section>

        {/* Shortlist */}
        <section style={{ ...styles.card, ...wrapBackground('shortlist-panel') }} aria-label="Your shortlist">
          <h2 style={styles.h2} data-testid="shortlist-count">
            Your shortlist ({shortlist.length})
          </h2>
          {shortlist.length === 0 ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-shortlist') }} data-testid="empty-shortlist">
              <p style={styles.note}>
                Nothing saved yet. Tap the Save orb on any school and it will
                wait for you here. Saved on this device and synced to your account when signed in.
              </p>
            </div>
          ) : (
            <div data-testid="shortlist-list">
              {shortlist.map((entry) => (
                <ResultCard key={entry.id} entry={entry} {...cardProps} />
              ))}
            </div>
          )}
          {compareFull ? (
            <p style={styles.resNote} data-testid="compare-full">
              Compare holds {COMPARE_MAX} at a time — remove one to add another.
            </p>
          ) : null}
        </section>

        <ComparePanel compare={compare} onToggleCompare={toggleComparePick} />

        <RemindersPanel reminders={reminders} today={today} onDelete={deleteReminder} />

        {/* Browse by level */}
        <section style={styles.card} aria-label="Browse by level">
          <h2 style={styles.h2}>Browse by level</h2>
          <p style={styles.note}>Tap a level to search it — from daycare to university.</p>
          <div style={styles.levelGrid}>
            {LEVELS.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                data-testid={`level-${lvl.id}`}
                onClick={() => searchLevel(lvl.id)}
                aria-pressed={level === lvl.id}
                style={level === lvl.id ? styles.levelActive : styles.level}
              >
                {levelImageSrc(lvl.id) ? (
                  <img src={levelImageSrc(lvl.id)} alt="" data-testid={`level-image-${lvl.id}`} style={styles.levelImg} />
                ) : null}
                <span style={styles.levelLabel}>{lvl.label}</span>
                <span style={styles.levelSub}>{lvl.subs.join(' · ')}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Sources */}
        <section style={styles.card} aria-label="Sources">
          <h2 style={styles.h2}>Sources</h2>
          <p style={styles.note}>
            Every directory the Education search draws on. A source marked staged is not
            live yet — the page shows it honestly instead of pretending.
          </p>
          {sourcesError ? <p role="status" style={styles.error}>{sourcesError}</p> : null}
          {sources === null && !sourcesError ? <p style={styles.note}>Loading sources…</p> : null}
          {(sources || []).map((src) => (
            <div key={src.id} style={styles.sourceRow} data-testid={`source-${src.id}`}>
              <span
                aria-label={src.status === 'live' ? 'live' : 'staged'}
                style={src.status === 'live' ? styles.dotLive : styles.dotStaged}
              />
              <div style={styles.sourceBody}>
                <strong>{src.name}</strong>
                <span style={styles.sourceKind}>{src.kind ? ` — ${src.kind}` : ''}</span>
                {src.status === 'staged' && src.gap ? (
                  <p style={styles.sourceGap}>Not live yet: {src.gap}</p>
                ) : null}
                {src.status === 'live' && src.notes ? (
                  <p style={styles.sourceNote}>{src.notes}</p>
                ) : null}
              </div>
              {src.url ? (
                <Orb label="Visit" glyph="↗" href={src.url} ariaLabel={`Visit ${src.name}`} />
              ) : null}
            </div>
          ))}
        </section>

        {/* Learn inside Olympus — the original Education space, kept */}
        <section style={styles.card} aria-label="Learn inside Olympus">
          <h2 style={styles.h2}>Learn inside Olympus</h2>
          <p style={styles.note}>Every way to learn in Olympus, gathered in one space.</p>

          {/* Miles' embark referral — pinned at the top of this section */}
          <div data-testid="miles-referral" style={styles.referral}>
            <p style={styles.referralKicker}>Embark with Miles</p>
            <p style={styles.note}>
              New here? Create your account through Miles&apos; referral link and start your journey with the family.
            </p>
            <div style={styles.orbRowCenter}>
              <Orb
                label={copied ? 'Link copied ✓' : 'Create account'}
                glyph="Ω"
                onClick={embark}
                active
              />
            </div>
          </div>

          <div style={styles.olympusGrid}>
            {OLYMPUS_OPTIONS.map((o) => (
              <a key={o.route} href={o.route} style={styles.olympusCard}>
                <span style={styles.olympusTag}>{o.tag}</span>
                <span style={styles.olympusName}>{o.name}</span>
                <span style={styles.olympusDesc}>{o.desc}</span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

// --- guided finder -----------------------------------------------------------

function GuidedFinder({ onFind, searching, ...cardProps }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [matches, setMatches] = useState([]);
  const question = FINDER_QUESTIONS[step];

  const pick = async (value) => {
    const next = { ...answers, [question.id]: value };
    setAnswers(next);
    if (step + 1 >= FINDER_QUESTIONS.length) {
      setDone(true);
      const list = await onFind(next);
      setMatches(matchEntries(next, list).slice(0, 8));
    } else {
      setStep(step + 1);
    }
  };
  const restart = () => { setAnswers({}); setStep(0); setDone(false); setMatches([]); };

  return (
    <section style={{ ...styles.card, ...wrapBackground('finder-hero') }} aria-label="Guided finder" data-testid="guided-finder">
      <h2 style={styles.h2}>Not sure where to start?</h2>
      <p style={styles.note}>
        Answer {FINDER_QUESTIONS.length} short questions and we will match you with
        the schools that fit — with the reason for each match.
      </p>
      <div style={styles.orbRow} aria-hidden="true">
        {FINDER_QUESTIONS.map((q, i) => (
          <span
            key={q.id}
            style={done || i < step ? styles.stepOrbDone : i === step ? styles.stepOrbActive : styles.stepOrb}
          >
            {i + 1}
          </span>
        ))}
      </div>
      {/* One step view at a time, keyed by step: the old question is
          unmounted before the new one paints — no ghost double-text. */}
      {!done && question ? (
        <div key={`finder-step-${question.id}`} data-testid={`finder-step-${question.id}`}>
          <p style={styles.finderPrompt}>
            Step {step + 1} of {FINDER_QUESTIONS.length} — {question.prompt}
          </p>
          <div style={styles.chipRow}>
            {question.options.map((o) => (
              <button
                key={o.value}
                type="button"
                data-testid={`finder-${question.id}-${o.value}`}
                onClick={() => pick(o.value)}
                aria-pressed={answers[question.id] === o.value}
                style={answers[question.id] === o.value ? styles.chipActive : styles.chip}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div style={styles.orbRow}>
            {step > 0 ? <Orb label="Back" glyph="←" onClick={() => setStep(step - 1)} /> : null}
            {step > 0 ? <Orb label="Start over" glyph="↺" onClick={restart} /> : null}
          </div>
        </div>
      ) : null}
      {done ? (
        <div key="finder-results" data-testid="finder-results">
          <p style={styles.finderPrompt}>
            {searching ? 'Searching…' : `${matches.length} best matches for you`}
          </p>
          {!searching && matches.length === 0 ? (
            <p style={styles.note}>Nothing in the directory fits those answers yet — try a wider distance or any level. Preschool has no entries yet; licensed child-care data is still staged (see Sources).</p>
          ) : matches.map(({ entry, reasons }) => (
            <div key={entry.id}>
              <p style={styles.reasons} data-testid={`finder-reasons-${entry.id}`}>
                {reasons.join(' ')}
              </p>
              <ResultCard entry={entry} {...cardProps} />
            </div>
          ))}
          <div style={styles.orbRow}>
            <Orb label="Answer again" glyph="↺" onClick={restart} />
          </div>
        </div>
      ) : null}
    </section>
  );
}

// --- compare -----------------------------------------------------------------

function ComparePanel({ compare, onToggleCompare }) {
  const { entries, rows } = useMemo(() => compareEntries(compare), [compare]);
  return (
    <section style={{ ...styles.card, ...wrapBackground('compare-panel') }} aria-label="Compare saved schools" data-testid="compare-panel">
      <h2 style={styles.h2}>Compare side by side ({entries.length} of {COMPARE_MAX})</h2>
      {entries.length < 2 ? (
        <p style={styles.note}>
          Tap the Compare orb on two or three schools and they will line up
          here, field by field. Anything this directory does not state —
          deadlines and fees included — is marked “not stated” rather than
          guessed.
        </p>
      ) : (
        <div style={styles.tableScroll}>
          <table style={styles.table} data-testid="compare-table">
            <thead>
              <tr>
                <th style={styles.th} scope="col"> </th>
                {entries.map((e) => (
                  <th key={e.id} style={styles.th} scope="col">
                    {e.name}
                    <div style={styles.orbRow}>
                      <Orb label="Official site" glyph="↗" href={e.url} ariaLabel={`Official site of ${e.name}`} />
                      <Orb label="Remove" glyph="×" onClick={() => onToggleCompare(e)} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th style={styles.rowHead} scope="row">{row.label}</th>
                  {row.values.map((v, i) => (
                    <td key={entries[i].id} style={styles.td}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// --- deadline reminders --------------------------------------------------------

function RemindersPanel({ reminders, today, onDelete }) {
  const facts = useMemo(() => (today ? sortedReminders(reminders, today) : []), [reminders, today]);
  const downloadICS = (reminder) => {
    const blob = new Blob([buildReminderICS(reminder)], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reminder.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section style={{ ...styles.card, ...wrapBackground('deadline-panel') }} aria-label="Deadline reminders" data-testid="reminders-panel">
      <h2 style={styles.h2}>Your deadline reminders ({facts.length})</h2>
      <p style={styles.note}>
        This directory states no application deadlines, so we never invent
        one. Find the date on the school’s official site, open its card,
        and set your own reminder — saved on this device and synced to
        your account when signed in — and you can save it to your own
        calendar with its calendar file. This
        page sends no notifications.
      </p>
      {facts.length === 0 ? (
        <p style={styles.note}>No reminders set yet.</p>
      ) : facts.map((reminder) => {
        const days = daysUntil(reminder, today);
        const when = reminder.status === 'passed'
          ? `Passed ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`
          : reminder.status === 'today'
            ? 'Today'
            : `In ${days} day${days === 1 ? '' : 's'}`;
        return (
          <article key={reminder.id} style={styles.deadline} data-testid={`reminder-${reminder.id}`}>
            <p style={styles.deadlineTop}>
              <span style={reminder.status === 'passed' ? styles.badgePassed : styles.badgeSoon}>{when}</span>
              <strong style={styles.deadlineDate}>{reminder.date}</strong>
              <span>{reminder.name}</span>
            </p>
            <p style={styles.resultMeta}>{reminder.label}</p>
            <div style={styles.orbRow}>
              <Orb
                label="Add to my calendar (.ics)"
                glyph="▦"
                data-testid={`ics-${reminder.id}`}
                onClick={() => downloadICS(reminder)}
              />
              <Orb label="Official site" glyph="↗" href={reminder.url} ariaLabel={`Official site of ${reminder.name}`} />
              <Orb label="Delete reminder" glyph="×" data-testid={`delete-reminder-${reminder.id}`} onClick={() => onDelete(reminder.id)} />
            </div>
          </article>
        );
      })}
    </section>
  );
}

// --- one result card (expandable) --------------------------------------------

function ResultCard({
  entry, centre, radiusId, shortlist, compare, checklists,
  onToggleSave, onToggleCompare, onToggleCheck, onSaveReminder,
}) {
  const [open, setOpen] = useState(false);
  const [reminderDate, setReminderDate] = useState('');
  const [reminderLabel, setReminderLabel] = useState('');
  const [reminderNote, setReminderNote] = useState('');
  const distKm = entry.location && entry.location.lat != null && centre && centre.lat != null
    ? haversineKm(centre, entry.location)
    : null;
  const distance = entry.online
    ? 'Online too'
    : radiusId === 'anywhere'
      ? null
      : formatDistance(entry.distanceKm != null ? entry.distanceKm : distKm);
  const thumbSrc = levelImageSrc(entry.level);
  const fieldLabels = (entry.fields || [])
    .map((f) => (FIELDS.find((x) => x.id === f) || {}).label || f)
    .filter(Boolean);
  const saved = shortlist.some((e) => e.id === entry.id);
  const comparing = compare.some((e) => e.id === entry.id);
  const progress = checklistProgress(checklists, entry);

  const setReminder = () => {
    if (!isValidISODate(reminderDate)) {
      setReminderNote('Pick the date you found on the official site first.');
      return;
    }
    if (onSaveReminder(entry, reminderDate, reminderLabel)) {
      setReminderNote(`Reminder set for ${reminderDate} — see Your deadline reminders below.`);
      setReminderDate('');
      setReminderLabel('');
    }
  };

  return (
    <article style={styles.result} data-testid={`result-${entry.id}`}>
      <div style={styles.resultMedia}>
        {thumbSrc ? (
          <img src={thumbSrc} alt="" data-testid={`result-thumb-${entry.level}`} style={styles.resultThumb} />
        ) : null}
        <div style={styles.resultMain}>
          <div style={styles.resultTop}>
            <h3 style={styles.resultTitle}>{entry.name}</h3>
            <span style={styles.levelBadge} data-testid="result-level">{levelLabel(entry.level)}</span>
          </div>
          <p style={styles.resultMeta}>
            {locationLabel(entry)}
            {distance ? ` (${distance})` : ''}
          </p>
          {fieldLabels.length ? (
            <p style={styles.resultMeta}>{fieldLabels.join(', ')}</p>
          ) : null}
          {entry.programs && entry.programs.length ? (
            <p style={styles.resultDesc}>{entry.programs.slice(0, 4).join(' · ')}</p>
          ) : null}
          <div style={styles.orbRow}>
            <Orb
              label={open ? 'Hide details' : `Details${progress.done > 0 ? ` (${progress.done}/${progress.total})` : ''}`}
              glyph={open ? '−' : '+'}
              data-testid={`expand-${entry.id}`}
              onClick={() => setOpen(!open)}
              active={open}
            />
            <Orb
              label={saved ? 'Saved ✓' : 'Save'}
              glyph={saved ? '★' : '☆'}
              data-testid={`save-${entry.id}`}
              onClick={() => onToggleSave(entry)}
              active={saved}
            />
            <Orb
              label={comparing ? 'Comparing ✓' : 'Compare'}
              glyph="⇄"
              data-testid={`compare-${entry.id}`}
              onClick={() => onToggleCompare(entry)}
              active={comparing}
            />
            <Orb
              label="Visit official site"
              glyph="↗"
              href={entry.url}
              data-testid="visit-link"
              ariaLabel={`Visit official site of ${entry.name}`}
            />
          </div>
          {open ? (
            <div key={`details-${entry.id}`} data-testid={`details-${entry.id}`}>
              {entry.description ? <p style={styles.resultDesc}>{entry.description}</p> : null}
              {entry.programs && entry.programs.length > 4 ? (
                <p style={styles.resultMeta}>All programs listed: {entry.programs.join(' · ')}</p>
              ) : null}
              <div style={{ ...styles.checklist, ...wrapBackground('checklist-panel') }}>
                <p style={styles.checklistTitle}>
                  Before you apply — {progress.done} of {progress.total} checked
                  {progress.done === progress.total ? ' ✓' : ''}
                </p>
                <p style={styles.checklistNote}>
                  A reading checklist from this directory’s own data — the
                  institution decides eligibility, fees and deadlines, not
                  this list.
                </p>
                {applicationChecklist(entry).map((item) => {
                  const checked = Boolean(checklists[entry.id] && checklists[entry.id][item.id]);
                  return (
                    <label key={item.id} style={styles.checkRow}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCheck(entry.id, item.id)}
                        data-testid={`check-${entry.id}-${item.id}`}
                        style={styles.checkbox}
                      />
                      <span style={checked ? styles.checkDone : undefined}>{item.label}</span>
                    </label>
                  );
                })}
                <label style={styles.fieldLabel}>
                  Set a deadline reminder (date from the official site)
                  <span style={styles.row}>
                    <input
                      type="date"
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                      data-testid={`reminder-date-${entry.id}`}
                      style={{ ...styles.input, flex: 1, marginTop: 0 }}
                    />
                    <Orb label="Set reminder" glyph="◷" data-testid={`set-reminder-${entry.id}`} onClick={setReminder} />
                  </span>
                </label>
                <label style={styles.fieldLabel}>
                  Reminder note (optional)
                  <input
                    type="text"
                    value={reminderLabel}
                    onChange={(e) => setReminderLabel(e.target.value)}
                    placeholder="e.g. Fall application deadline"
                    data-testid={`reminder-label-${entry.id}`}
                    style={styles.input}
                  />
                </label>
                {reminderNote ? <p role="status" style={styles.checklistNote}>{reminderNote}</p> : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

// --- styles (gold / indigo Omega house family, plain flow layout) ----------

const GOLD = '#d4a017';
const GOLD_SOFT = '#f5c542';
const INDIGO_BG = '#0d0d1f';
const INDIGO_CARD = '#171730';
const INDIGO_LINE = '#2c2c52';
const TEXT = '#f2f0ff';
const MUTED = '#b9b4d6';

const styles = {
  page: { background: INDIGO_BG, color: TEXT, minHeight: '100vh', padding: '16px 12px 48px', fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", position: 'relative', fontVariantNumeric: 'tabular-nums' },
  // Page background graphic, fixed behind the content (the dark page
  // background above stays underneath as the fallback). Dimmed so the
  // cards and text stay fully legible; cards are opaque.
  bgImg: { position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0, opacity: 0.35, pointerEvents: 'none' },
  wrap: { maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', zIndex: 1, minWidth: 0 },
  header: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  mark: {
    width: 52, height: 52, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 30, fontWeight: 900, color: '#201600',
    background: 'radial-gradient(circle at 35% 30%, #fff3c4, #ffd700 45%, #c9962e 75%, #8a5a14)',
    border: `2px solid ${GOLD_SOFT}`, boxShadow: '0 0 18px rgba(255, 200, 60, 0.35)',
  },
  title: { margin: 0, fontSize: 30, lineHeight: 1.1, color: GOLD_SOFT },
  byline: { margin: '2px 0 0', color: MUTED, fontSize: 14 },
  sourceCount: { marginLeft: 'auto', color: GOLD_SOFT, fontSize: 13, fontWeight: 600 },
  card: { background: INDIGO_CARD, border: `1px solid ${INDIGO_LINE}`, borderRadius: 14, padding: 16, minWidth: 0 },
  h2: { margin: '0 0 8px', fontSize: 20, color: GOLD_SOFT },
  note: { margin: '0 0 12px', color: MUTED, fontSize: 14, lineHeight: 1.5 },
  error: { margin: '12px 0 0', color: '#ffb4a2', fontSize: 14, lineHeight: 1.5 },
  resNote: { margin: '8px 0 0', color: '#ffcf99', fontSize: 13, lineHeight: 1.45 },
  input: { width: '100%', boxSizing: 'border-box', background: '#0d0d1f', color: TEXT, border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: '10px 12px', fontSize: 15, marginTop: 4 },
  fieldLabel: { display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 10 },
  row: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  // Circle orbs: plain circle, glyph inside, label beneath.
  orbRow: { display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 10 },
  orbRowCenter: { display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 10, justifyContent: 'center' },
  orbWrap: { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, maxWidth: 96 },
  orb: {
    width: 52, height: 52, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#0d0d1f', color: GOLD_SOFT, border: `1px solid ${INDIGO_LINE}`,
    fontSize: 20, fontWeight: 700, cursor: 'pointer', textDecoration: 'none',
    boxSizing: 'border-box', padding: 0,
  },
  orbActive: {
    width: 52, height: 52, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: `linear-gradient(180deg, ${GOLD_SOFT}, ${GOLD})`, color: '#201600',
    border: `2px solid ${GOLD_SOFT}`,
    fontSize: 20, fontWeight: 800, cursor: 'pointer', textDecoration: 'none',
    boxSizing: 'border-box', padding: 0,
  },
  orbLabel: { fontSize: 11, lineHeight: 1.25, color: MUTED, textAlign: 'center', overflowWrap: 'break-word' },
  stepOrb: {
    width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `1px solid ${INDIGO_LINE}`, color: MUTED, fontSize: 14, fontWeight: 700, background: '#0d0d1f',
  },
  stepOrbActive: {
    width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `2px solid ${GOLD_SOFT}`, color: '#201600', fontSize: 14, fontWeight: 800, background: GOLD,
  },
  stepOrbDone: {
    width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `1px solid ${GOLD}`, color: GOLD_SOFT, fontSize: 14, fontWeight: 700, background: '#262640',
  },
  linkButton: { background: 'none', border: 'none', color: GOLD_SOFT, fontSize: 14, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', padding: 0 },
  centreLabel: { margin: '0 0 10px', fontSize: 17, fontWeight: 700, color: TEXT },
  fieldset: { border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: 12, margin: '12px 0 0', minWidth: 0 },
  legend: { fontSize: 14, fontWeight: 600, padding: '0 6px' },
  chipRow: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: { background: '#0d0d1f', color: TEXT, border: `1px solid ${INDIGO_LINE}`, borderRadius: 999, padding: '9px 14px', fontSize: 14, cursor: 'pointer', maxWidth: '100%' },
  chipActive: { background: GOLD, color: '#201600', border: `1px solid ${GOLD_SOFT}`, borderRadius: 999, padding: '9px 14px', fontSize: 14, fontWeight: 700, cursor: 'pointer', maxWidth: '100%' },
  finderPrompt: { margin: '0 0 10px', fontSize: 16, fontWeight: 700, lineHeight: 1.4 },
  reasons: { margin: '14px 0 0', color: GOLD_SOFT, fontSize: 13, lineHeight: 1.5 },
  empty: { border: `1px dashed ${INDIGO_LINE}`, borderRadius: 10, padding: '14px 14px 2px', marginTop: 8 },
  levelGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  level: { background: '#0d0d1f', border: `1px solid ${INDIGO_LINE}`, borderRadius: 12, padding: 12, textAlign: 'left', cursor: 'pointer', color: TEXT, minWidth: 0 },
  levelActive: { background: '#3a2f10', border: `1px solid ${GOLD}`, borderRadius: 12, padding: 12, textAlign: 'left', cursor: 'pointer', color: TEXT, minWidth: 0 },
  levelLabel: { display: 'block', fontSize: 15, fontWeight: 700 },
  // Level graphic, full width of the card above the label. Fixed 3:2
  // aspect (the art is 900x600) so the grid never shifts as images load.
  levelImg: { display: 'block', width: '100%', height: 'auto', aspectRatio: '3 / 2', objectFit: 'cover', borderRadius: 8, marginBottom: 8 },
  levelSub: { display: 'block', fontSize: 12, color: MUTED, marginTop: 4, lineHeight: 1.4 },
  sourceRow: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderTop: `1px solid ${INDIGO_LINE}` },
  sourceBody: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.45 },
  sourceKind: { color: MUTED },
  sourceGap: { margin: '4px 0 0', color: '#ffcf99', fontSize: 13 },
  sourceNote: { margin: '4px 0 0', color: GOLD_SOFT, fontSize: 13 },
  dotLive: { width: 12, height: 12, borderRadius: '50%', background: '#3ddc84', marginTop: 4, flexShrink: 0 },
  dotStaged: { width: 12, height: 12, borderRadius: '50%', background: '#ffb020', marginTop: 4, flexShrink: 0 },
  result: { borderTop: `1px solid ${INDIGO_LINE}`, padding: '14px 0 10px' },
  resultTop: { display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'space-between' },
  resultTitle: { margin: 0, fontSize: 16, lineHeight: 1.35, flex: 1, minWidth: 0, overflowWrap: 'break-word' },
  levelBadge: { background: '#3a2f10', color: GOLD_SOFT, borderRadius: 999, padding: '4px 10px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' },
  resultMeta: { margin: '6px 0 0', color: MUTED, fontSize: 14, lineHeight: 1.45, overflowWrap: 'break-word' },
  resultDesc: { margin: '8px 0 10px', color: TEXT, fontSize: 14, lineHeight: 1.5, overflowWrap: 'break-word' },
  // Thumb row: the level thumb sits left of the title/meta column,
  // in normal flow — it never overlaps anything, it just widens the
  // card's first row by its own 72 px.
  resultMedia: { display: 'flex', gap: 10, alignItems: 'flex-start' },
  resultMain: { flex: 1, minWidth: 0 },
  resultThumb: { width: 72, height: 48, objectFit: 'cover', borderRadius: 8, flexShrink: 0 },
  checklist: { border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: 12, marginTop: 12 },
  checklistTitle: { margin: '0 0 4px', fontSize: 14, fontWeight: 700, color: GOLD_SOFT },
  checklistNote: { margin: '0 0 10px', color: MUTED, fontSize: 12, lineHeight: 1.45 },
  checkRow: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '7px 0', fontSize: 14, lineHeight: 1.45, cursor: 'pointer' },
  checkbox: { width: 20, height: 20, flexShrink: 0, marginTop: 1, accentColor: GOLD },
  checkDone: { color: MUTED, textDecoration: 'line-through' },
  tableScroll: { overflowX: 'auto', maxWidth: '100%' },
  table: { borderCollapse: 'collapse', width: '100%', minWidth: 520, fontSize: 13, lineHeight: 1.45 },
  th: { textAlign: 'left', verticalAlign: 'top', padding: '8px 10px', borderBottom: `1px solid ${INDIGO_LINE}`, color: GOLD_SOFT, minWidth: 150 },
  rowHead: { textAlign: 'left', verticalAlign: 'top', padding: '8px 10px', borderBottom: `1px solid ${INDIGO_LINE}`, color: MUTED, fontWeight: 600, minWidth: 110 },
  td: { verticalAlign: 'top', padding: '8px 10px', borderBottom: `1px solid ${INDIGO_LINE}`, color: TEXT, overflowWrap: 'break-word' },
  deadline: { borderTop: `1px solid ${INDIGO_LINE}`, padding: '12px 0 6px' },
  deadlineTop: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', margin: 0, fontSize: 14, lineHeight: 1.4 },
  deadlineDate: { color: GOLD_SOFT },
  badgeSoon: { background: GOLD, color: '#201600', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' },
  badgePassed: { background: '#262640', color: MUTED, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' },
  referral: { border: `1px solid ${GOLD}`, borderRadius: 12, background: 'rgba(212, 160, 23, 0.06)', padding: 14, marginBottom: 12, textAlign: 'center' },
  referralKicker: { margin: '0 0 8px', fontSize: 11, fontWeight: 900, letterSpacing: '0.3em', textTransform: 'uppercase', color: GOLD_SOFT },
  olympusGrid: { display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr' },
  olympusCard: { display: 'block', background: '#0d0d1f', border: `1px solid ${INDIGO_LINE}`, borderRadius: 12, padding: 14, textDecoration: 'none', color: TEXT, minWidth: 0 },
  olympusTag: { display: 'inline-block', fontSize: 10, fontWeight: 900, letterSpacing: '0.25em', textTransform: 'uppercase', color: '#7dd3fc', border: '1px solid rgba(125, 211, 252, 0.3)', borderRadius: 999, padding: '2px 8px', marginBottom: 8 },
  olympusName: { display: 'block', fontSize: 15, fontWeight: 700, color: TEXT },
  olympusDesc: { display: 'block', fontSize: 12, color: MUTED, marginTop: 4, lineHeight: 1.45 },
};
