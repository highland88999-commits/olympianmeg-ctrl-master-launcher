// app/housing/page.jsx — Housing, branded under Omega.
//
// One place to look for a home: houses for sale, long-term rentals, and
// a place to stay for a night or two. Same interactive suite as
// Business Services / Education: guided finder, shortlist (full
// snapshots, so saves survive a new search), compare up to 3, saved
// searches with honest in-page "new since last check" alerts,
// eligibility/affordability checklists, expandable cards.
//
// Data comes from the contracted API routes:
//   GET  /api/housing/sources        -> the source registry (array)
//   GET  /api/housing/search?...     -> { listings[], sources[] }
// Listings are always real: the page never invents one, and View always
// opens the source's own page in a new tab. A listing whose source gives
// no link shows no View orb. Stays from OpenStreetMap carry no price
// — the card says so plainly.
//
// Laws: plain English, no overlap, circle orbs for every action
// (glyph inside, label beneath), sources wall collapsed behind INFO,
// single opaque keyed panels (no ghost double-text). Saved on this
// device and synced to your account when signed in (account-sync
// bundle, Dec 20). Alerts are in-page only: no email/text/push is
// faked.

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { SECTIONS, PROPERTY_TYPES } from '@/lib/housing/taxonomy.js';
import {
  FINDER_QUESTIONS, finderToSearch, matchListings, budgetCap,
  toggleShortlist, toggleCompare, MAX_COMPARE,
  makeSavedSearch, checkSavedSearch, checklistFor, affordability,
  SHORTLIST_KEY, LEGACY_SAVED_KEY, COMPARE_KEY, SAVED_SEARCHES_KEY, CHECKLIST_KEY,
} from '@/lib/housing/interactive.js';
import { wrapBackground } from '@/lib/housing/wraps.js';
import { loadAccountSync, saveAccountSync, mergeSuiteBundle } from '@/lib/account-sync.js';

// Edmonton, AB — the default rental city (RentFaster carries thousands
// of real Edmonton rentals; Redwater itself has none in any feed, which
// is why the old default honestly returned 0). Redwater stays one tap
// away and the search widens to Edmonton automatically from there.
const DEFAULT_CENTRE = { lat: 53.5461, lon: -113.4938, label: 'Edmonton, AB' };
const REDWATER_CENTRE = { lat: 53.9489, lon: -113.1067, label: 'Redwater, AB' };

const RADIUS_OPTIONS = [
  { id: '5', label: '5 km' },
  { id: '10', label: '10 km' },
  { id: '25', label: '25 km' },
  { id: '50', label: '50 km' },
  { id: '100', label: '100 km' },
  { id: 'province', label: 'Province / state-wide' },
  { id: 'country', label: 'Country-wide' },
  { id: 'anywhere', label: 'Anywhere' },
];

// --- section + type graphics -------------------------------------------------
// Existing art in public/images/housing/. Only real ids have art;
// anything unmapped renders NO image — never a wrong or broken one.
const SECTION_IMAGE_IDS = new Set(['real-estate', 'rentals', 'temporary']);
const TYPE_IMAGE_IDS = new Set([
  'house', 'condo', 'townhouse', 'duplex', 'land',
  'hotel', 'hostel', 'guest-house', 'motel',
]);
const BACKGROUND_IMAGE_SRC = '/images/housing/background.webp';

function sectionImageSrc(id) {
  if (!id || typeof id !== 'string') return null;
  return SECTION_IMAGE_IDS.has(id) ? `/images/housing/sections/${id}.webp` : null;
}

function listingImageSrc(listing) {
  if (!listing) return null;
  if (listing.type && TYPE_IMAGE_IDS.has(listing.type)) {
    return `/images/housing/types/${listing.type}.webp`;
  }
  return sectionImageSrc(listing.section);
}

// --- small pure helpers -------------------------------------------------------

function formatDistance(km) {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}

function formatPrice(price) {
  if (!price || price.min == null) return null;
  const money = price.max != null && price.max > price.min
    ? `$${Math.round(price.min).toLocaleString('en-CA')}–$${Math.round(price.max).toLocaleString('en-CA')}`
    : `$${Math.round(price.min).toLocaleString('en-CA')}`;
  if (price.unit === 'monthly') return `${money}/mo`;
  if (price.unit === 'nightly') return `${money}/night`;
  return money;
}

function relativePosted(postedAt) {
  if (!postedAt) return null;
  const t = new Date(postedAt).getTime();
  if (!Number.isFinite(t)) return null;
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return 'Listed today';
  if (days === 1) return 'Listed yesterday';
  if (days < 30) return `Listed ${days}d ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'Listed 1mo ago' : `Listed ${months}mo ago`;
}

function locationLine(listing) {
  const loc = listing.location || {};
  return [loc.city, loc.region, loc.country].filter(Boolean).join(', ') || null;
}

function loadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function saveJson(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  pushSyncBundle();
}
// Account sync (Dec 20): the suite's localStorage keys ride one
// account bundle. Saved on this device and synced to your account when signed in.
// Pushes start only after a successful load-merge, so a local subset
// can never overwrite the account bundle sight-unseen.
const SYNC_BUNDLE_KEYS = [SHORTLIST_KEY, LEGACY_SAVED_KEY, COMPARE_KEY, SAVED_SEARCHES_KEY, CHECKLIST_KEY];
let accountSyncReady = false;
function bundleSnapshot() {
  const bundle = {};
  for (const key of SYNC_BUNDLE_KEYS) {
    bundle[key] = loadJson(key, key === CHECKLIST_KEY ? {} : []);
  }
  return bundle;
}
function pushSyncBundle() {
  if (accountSyncReady) saveAccountSync('housing', bundleSnapshot());
}
async function loadSyncBundle(applyMerged) {
  accountSyncReady = false;
  const server = await loadAccountSync('housing');
  if (server === null) return; // signed out / setup pending: device only
  const merged = mergeSuiteBundle(bundleSnapshot(), server);
  for (const key of SYNC_BUNDLE_KEYS) {
    try {
      window.localStorage.setItem(key, JSON.stringify(merged[key] ?? (key === CHECKLIST_KEY ? {} : [])));
    } catch { /* ignore */ }
  }
  applyMerged(merged);
  accountSyncReady = true;
  saveAccountSync('housing', merged);
}


// --- circle orb action --------------------------------------------------------
// Plain circle orb, glyph inside, label beneath — every action.

function Orb({ label, glyph, onClick, href, active, disabled, 'data-testid': testId, ariaLabel }) {
  const orbStyle = active ? styles.orbActive : styles.orb;
  const inner = href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" data-testid={testId} aria-label={ariaLabel || label} style={orbStyle}>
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

export default function HousingPage() {
  const [section, setSection] = useState('rentals');
  const [query, setQuery] = useState('');
  const [placeInput, setPlaceInput] = useState('');
  const [centre, setCentre] = useState({ ...DEFAULT_CENTRE, from: 'default' });
  const [radiusId, setRadiusId] = useState('25');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [beds, setBeds] = useState('');
  const [type, setType] = useState('');
  const [listings, setListings] = useState([]);
  const [listingSources, setListingSources] = useState([]);
  const [widenedToKm, setWidenedToKm] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [sources, setSources] = useState(null);
  const [sourcesError, setSourcesError] = useState('');
  const [showInfo, setShowInfo] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [shortlist, setShortlist] = useState([]);
  const [legacySavedIds, setLegacySavedIds] = useState([]);
  const [compare, setCompare] = useState([]);
  const [compareFull, setCompareFull] = useState(false);
  const [savedSearches, setSavedSearches] = useState([]);
  const [newIds, setNewIds] = useState([]);
  const [alertNote, setAlertNote] = useState('');
  const [checklists, setChecklists] = useState({});
  const [income, setIncome] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [finderStep, setFinderStep] = useState(0);
  const [finderAnswers, setFinderAnswers] = useState({});
  const [finderDone, setFinderDone] = useState(false);
  const geoAskedRef = useRef(false);

  // --- sources registry, once ----------------------------------------------
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/housing/sources');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (alive) setSources(Array.isArray(data) ? data : data.sources || []);
      } catch {
        if (alive) setSourcesError('The source list is not available yet — Housing’s sources are still being connected.');
      }
    })();
    return () => { alive = false; };
  }, []);

  // --- suite state: device copy first, account bundle merges in ------------
  useEffect(() => {
    setShortlist(loadJson(SHORTLIST_KEY, []));
    setLegacySavedIds(loadJson(LEGACY_SAVED_KEY, []));
    setCompare(loadJson(COMPARE_KEY, []));
    setSavedSearches(loadJson(SAVED_SEARCHES_KEY, []));
    setChecklists(loadJson(CHECKLIST_KEY, {}));
    loadSyncBundle((merged) => {
      setShortlist(Array.isArray(merged[SHORTLIST_KEY]) ? merged[SHORTLIST_KEY] : []);
      setLegacySavedIds(Array.isArray(merged[LEGACY_SAVED_KEY]) ? merged[LEGACY_SAVED_KEY] : []);
      setCompare(Array.isArray(merged[COMPARE_KEY]) ? merged[COMPARE_KEY] : []);
      setSavedSearches(Array.isArray(merged[SAVED_SEARCHES_KEY]) ? merged[SAVED_SEARCHES_KEY] : []);
      setChecklists(merged[CHECKLIST_KEY] && typeof merged[CHECKLIST_KEY] === 'object' ? merged[CHECKLIST_KEY] : {});
    });
  }, []);

  const isSaved = useCallback(
    (id) => shortlist.some((l) => l.id === id) || legacySavedIds.includes(id),
    [shortlist, legacySavedIds],
  );

  const toggleSave = useCallback((listing) => {
    setShortlist((prev) => {
      const next = toggleShortlist(prev, listing);
      saveJson(SHORTLIST_KEY, next);
      return next;
    });
    setLegacySavedIds((prev) => {
      if (!prev.includes(listing.id)) return prev;
      const next = prev.filter((id) => id !== listing.id);
      saveJson(LEGACY_SAVED_KEY, next);
      return next;
    });
  }, []);

  const toggleCompareId = useCallback((listingId) => {
    setCompare((prev) => {
      const { compare: next, refused } = toggleCompare(prev, listingId);
      setCompareFull(refused);
      saveJson(COMPARE_KEY, next);
      return next;
    });
  }, []);

  const toggleCheck = useCallback((listingId, itemId) => {
    setChecklists((prev) => {
      const mine = { ...(prev[listingId] || {}) };
      mine[itemId] = !mine[itemId];
      const next = { ...prev, [listingId]: mine };
      saveJson(CHECKLIST_KEY, next);
      return next;
    });
  }, []);

  // --- search ------------------------------------------------------------------
  const runSearch = useCallback(async (overrides = {}) => {
    const nextSection = overrides.section ?? section;
    const nextCentre = overrides.centre ?? centre;
    const nextRadiusId = overrides.radiusId ?? radiusId;
    const nextQuery = overrides.query ?? query;
    const nextMin = overrides.minPrice ?? minPrice;
    const nextMax = overrides.maxPrice ?? maxPrice;
    const nextBeds = overrides.beds ?? beds;
    const nextType = overrides.type ?? type;
    setSearching(true);
    setSearchError('');
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      params.set('section', nextSection);
      if (nextQuery.trim()) params.set('q', nextQuery.trim());
      const place = (overrides.placeInput ?? placeInput).trim();
      if (place) params.set('place', place);
      if (nextCentre && nextCentre.lat != null && nextCentre.lon != null) {
        params.set('lat', String(nextCentre.lat));
        params.set('lon', String(nextCentre.lon));
      }
      params.set('radiusKm', nextRadiusId);
      if (nextMin !== '') params.set('minPrice', nextMin);
      if (nextMax !== '') params.set('maxPrice', nextMax);
      if (nextBeds !== '') params.set('beds', nextBeds);
      if (nextType !== '') params.set('type', nextType);
      const res = await fetch(`/api/housing/search?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const found = Array.isArray(data.listings) ? data.listings : [];
      setListings(found);
      setListingSources(Array.isArray(data.sources) ? data.sources : []);
      setWidenedToKm(data.widenedToKm || null);
      return found;
    } catch {
      setSearchError('The search did not come back — check your connection and try again.');
      setListings([]);
      setListingSources([]);
      return [];
    } finally {
      setSearching(false);
    }
  }, [section, centre, radiusId, query, placeInput, minPrice, maxPrice, beds, type]);

  // --- guided finder -------------------------------------------------------------
  const answerFinder = useCallback((questionId, value) => {
    const answers = { ...finderAnswers, [questionId]: value };
    setFinderAnswers(answers);
    if (finderStep < FINDER_QUESTIONS.length - 1) {
      setFinderStep(finderStep + 1);
      return;
    }
    const applied = finderToSearch(answers);
    setSection(applied.section);
    setBeds(applied.beds);
    setMaxPrice(applied.maxPrice);
    setRadiusId(applied.radiusId);
    setFinderDone(true);
    runSearch({ section: applied.section, beds: applied.beds, maxPrice: applied.maxPrice, radiusId: applied.radiusId });
  }, [finderAnswers, finderStep, runSearch]);

  // Default view is real Edmonton rentals, not an empty prompt.
  const autoRanRef = useRef(false);
  useEffect(() => {
    if (autoRanRef.current) return;
    autoRanRef.current = true;
    runSearch({ section: 'rentals', centre: { ...DEFAULT_CENTRE, from: 'default' }, radiusId: '25' });
  }, [runSearch]);

  const restartFinder = useCallback(() => {
    setFinderAnswers({});
    setFinderStep(0);
    setFinderDone(false);
  }, []);

  // --- saved searches + honest alerts ---------------------------------------------
  const currentCriteria = useCallback(() => ({
    section, query: query.trim(), place: placeInput.trim(), radiusId,
    minPrice, maxPrice, beds, type,
  }), [section, query, placeInput, radiusId, minPrice, maxPrice, beds, type]);

  const saveCurrentSearch = useCallback(() => {
    const saved = makeSavedSearch(currentCriteria(), listings.map((l) => l.id));
    setSavedSearches((prev) => {
      const next = [saved, ...prev];
      saveJson(SAVED_SEARCHES_KEY, next);
      return next;
    });
    setAlertNote(`Saved “${saved.name}”. Run it again any time — places that were not there last time get a NEW badge here. No email or text alerts; this page is the alert.`);
  }, [currentCriteria, listings]);

  const runSavedSearch = useCallback(async (saved) => {
    const c = saved.criteria || {};
    setSection(c.section || 'real-estate');
    setQuery(c.query || '');
    setPlaceInput(c.place || '');
    setRadiusId(c.radiusId || '25');
    setMinPrice(c.minPrice || '');
    setMaxPrice(c.maxPrice || '');
    setBeds(c.beds || '');
    setType(c.type || '');
    const found = await runSearch({
      section: c.section || 'real-estate', query: c.query || '', placeInput: c.place || '',
      radiusId: c.radiusId || '25', minPrice: c.minPrice || '', maxPrice: c.maxPrice || '',
      beds: c.beds || '', type: c.type || '',
    });
    const { newIds: fresh, updated } = checkSavedSearch(saved, found);
    setNewIds(fresh);
    setSavedSearches((prev) => {
      const next = prev.map((s) => (s.id === saved.id ? updated : s));
      saveJson(SAVED_SEARCHES_KEY, next);
      return next;
    });
    setAlertNote(fresh.length
      ? `${fresh.length} new place${fresh.length === 1 ? '' : 's'} since you last ran “${saved.name}” — look for the NEW badge.`
      : `No new places since you last ran “${saved.name}”.`);
  }, [runSearch]);

  const deleteSavedSearch = useCallback((id) => {
    setSavedSearches((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveJson(SAVED_SEARCHES_KEY, next);
      return next;
    });
  }, []);

  // --- location ---------------------------------------------------------------
  const useMyLocation = useCallback(() => {
    if (geoAskedRef.current) return;
    geoAskedRef.current = true;
    if (!('geolocation' in navigator)) {
      setGeoError('This device has no location to share — type a city or postal code instead.');
      return;
    }
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location', from: 'device' };
        setCentre(next);
        if (hasSearched) runSearch({ centre: next });
      },
      () => setGeoError('Location is off or was not shared — no problem, the search stays on Edmonton, AB until you type a place.'),
      { timeout: 8000, maximumAge: 600000 },
    );
  }, [hasSearched, runSearch]);

  const applyPlace = useCallback(() => {
    const place = placeInput.trim();
    if (!place) return;
    setGeoError('');
    const next = { lat: null, lon: null, label: place, from: 'manual' };
    setCentre(next);
    if (hasSearched) runSearch({ centre: next });
  }, [placeInput, hasSearched, runSearch]);

  const resetCentre = useCallback(() => {
    const next = { ...REDWATER_CENTRE, from: 'manual' };
    setCentre(next);
    setPlaceInput('');
    if (hasSearched) runSearch({ centre: next });
  }, [hasSearched, runSearch]);

  const switchSection = useCallback((id) => {
    setSection(id);
    if (hasSearched) runSearch({ section: id });
  }, [hasSearched, runSearch]);

  // --- derived ------------------------------------------------------------------
  const matched = useMemo(
    () => (finderDone ? matchListings(finderAnswers, listings) : listings.map((listing) => ({ listing, reasons: [] }))),
    [finderDone, finderAnswers, listings],
  );
  const compareListings = useMemo(
    () => compare.map((id) => shortlist.find((l) => l.id === id) || listings.find((l) => l.id === id)).filter(Boolean),
    [compare, shortlist, listings],
  );
  const liveSourceCount = (sources || []).filter((s) => s.status === 'live').length;
  const centreLabel = radiusId === 'anywhere' ? 'Anywhere' : `Near ${centre.label}`;
  const sectionHint = SECTIONS.find((s) => s.id === section)?.hint || '';
  const finderQuestion = FINDER_QUESTIONS[finderStep];

  const listingCard = (listing, reasons) => (
    <ListingCard
      key={listing.id}
      listing={listing}
      reasons={reasons}
      isNew={newIds.includes(listing.id)}
      saved={isSaved(listing.id)}
      inCompare={compare.includes(listing.id)}
      expanded={expandedId === listing.id}
      checks={checklists[listing.id] || {}}
      income={income}
      onToggleSave={() => toggleSave(listing)}
      onToggleCompare={() => toggleCompareId(listing.id)}
      onToggleExpand={() => setExpandedId(expandedId === listing.id ? null : listing.id)}
      onToggleCheck={(itemId) => toggleCheck(listing.id, itemId)}
    />
  );

  return (
    <main style={styles.page} data-testid="housing-page">
      <img src={BACKGROUND_IMAGE_SRC} alt="" aria-hidden="true" data-testid="housing-background" style={styles.bgImg} />
      <div style={styles.wrap}>
        <header style={styles.header}>
          <div style={styles.mark} aria-hidden="true">Ω</div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <h1 style={styles.title}>Housing</h1>
            <p style={styles.byline}>by Omega — real listings only, never invented</p>
          </div>
          <Orb label="Info" glyph="i" active={showInfo} onClick={() => setShowInfo(!showInfo)} data-testid="housing-info" ariaLabel="About Housing and its sources" />
        </header>
        <p style={styles.note}>
          {sources === null && !sourcesError
            ? 'Searching live sources…'
            : sourcesError
              ? 'Source list still connecting'
              : `Searching ${liveSourceCount} live source${liveSourceCount === 1 ? '' : 's'}`}
          {' · '}{centreLabel}
        </p>

        {showInfo ? (
          <section key="info" style={{ ...styles.card, ...wrapBackground('sources-panel') }} aria-label="About Housing and its sources" data-testid="housing-info-panel">
            <h2 style={styles.h2}>How Housing works</h2>
            <p style={styles.note}>
              Housing searches real listing sources and shows what they return.
              Nothing here is invented: if a source gives no price or no link,
              the card says so. View always opens the source’s own page.
              Your shortlist, compare picks, saved searches and checklists:
              saved on this device and synced to your account when signed in.
              Saved-search alerts are on this
              page only — a NEW badge when you run the search again — no
              email, text or push alert is sent.
            </p>
            <h3 style={styles.h3}>Sources</h3>
            <p style={styles.note}>
              Every source Housing searches. A source marked “not live yet”
              is shown honestly instead of pretending.
            </p>
            {sourcesError ? <p role="status" style={styles.error}>{sourcesError}</p> : null}
            {sources === null && !sourcesError ? <p style={styles.note}>Loading sources…</p> : null}
            {(sources || []).map((src) => (
              <div key={src.id} style={styles.sourceRow} data-testid={`source-${src.id}`}>
                <span aria-label={src.status === 'live' ? 'live' : 'not live yet'} style={src.status === 'live' ? styles.dotLive : styles.dotStaged} />
                <div style={styles.sourceBody}>
                  <strong>{src.name}</strong>
                  <span style={styles.sourceKind}>{src.kind ? ` — ${src.kind}` : ''}</span>
                  {src.status === 'staged' && src.gap ? <p style={styles.sourceGap}>Not live yet: {src.gap}</p> : null}
                  {src.status === 'live' && src.notes ? <p style={styles.sourceNote}>{src.notes}</p> : null}
                </div>
                {src.url ? <Orb label="Visit" glyph="↗" href={src.url} ariaLabel={`Visit ${src.name}`} /> : null}
              </div>
            ))}
          </section>
        ) : null}

        {/* Guided finder */}
        <section key="finder" style={{ ...styles.card, ...wrapBackground('finder-hero') }} aria-label="Guided finder" data-testid="guided-finder">
          <h2 style={styles.h2}>Not sure where to start?</h2>
          {finderDone ? (
            <>
              <p style={styles.note}>
                {listings.length
                  ? 'Finder done — results below are sorted for your answers, with the reason on each card.'
                  : 'Finder done — nothing matched those answers yet; the source line under Results says exactly what each source returned. Try widening the distance or budget.'} Budget caps are plain guideposts
                {budgetCap(finderAnswers.need, finderAnswers.budget) != null
                  ? ` (yours: $${budgetCap(finderAnswers.need, finderAnswers.budget).toLocaleString('en-CA')})`
                  : ''}, not market promises.
              </p>
              <div style={styles.orbRow}>
                <Orb label="Start over" glyph="↺" onClick={restartFinder} data-testid="finder-restart" />
              </div>
            </>
          ) : (
            <>
              <p style={styles.note}>Step {finderStep + 1} of {FINDER_QUESTIONS.length}: {finderQuestion.prompt}</p>
              <div style={styles.orbRow}>
                {finderQuestion.options.map((opt) => (
                  <Orb
                    key={opt.value || 'any'}
                    label={opt.label}
                    glyph="⌂"
                    onClick={() => answerFinder(finderQuestion.id, opt.value)}
                    data-testid={`finder-${finderQuestion.id}-${opt.value || 'any'}`}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* Sections */}
        <section key="sections" style={styles.card} aria-label="Sections">
          <div style={styles.orbRow} role="tablist" aria-label="Housing sections">
            {SECTIONS.map((s) => (
              <span key={s.id} style={styles.sectionOrbWrap}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === s.id}
                  data-testid={`section-${s.id}`}
                  onClick={() => switchSection(s.id)}
                  style={section === s.id ? styles.sectionOrbActive : styles.sectionOrb}
                >
                  {sectionImageSrc(s.id) ? (
                    <img src={sectionImageSrc(s.id)} alt="" data-testid={`section-image-${s.id}`} style={styles.sectionImg} />
                  ) : '⌂'}
                </button>
                <span style={styles.orbLabel}><span>{s.label}</span></span>
              </span>
            ))}
          </div>
          <p style={styles.note}>{sectionHint} — real listings only, never invented.</p>
        </section>

        {/* Search */}
        <section key="search" style={styles.card} aria-label="Search">
          <h2 style={styles.h2}>Find a place</h2>
          <label style={styles.label}>
            Keywords
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. bungalow, downtown, pet friendly" style={styles.input} data-testid="housing-query" />
          </label>
          <label style={styles.label}>
            City or postal code
            <input
              type="text"
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') applyPlace(); }}
              placeholder="Redwater, Edmonton, T0A 2W0…"
              style={styles.input}
              data-testid="housing-place"
            />
          </label>
          <div style={styles.orbRow}>
            <Orb label="Use this place" glyph="◎" onClick={applyPlace} data-testid="housing-apply-place" />
            <Orb label="My location" glyph="⌖" onClick={useMyLocation} data-testid="housing-my-location" />
            <Orb label="Redwater" glyph="⌂" onClick={resetCentre} data-testid="housing-reset-place" />
          </div>
          {geoError ? <p role="status" style={styles.note}>{geoError}</p> : null}
          <div style={styles.grid2}>
            <label style={styles.label}>
              Distance
              <select value={radiusId} onChange={(e) => setRadiusId(e.target.value)} style={styles.input} data-testid="housing-radius">
                {RADIUS_OPTIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </label>
            <label style={styles.label}>
              Bedrooms
              <select value={beds} onChange={(e) => setBeds(e.target.value)} style={styles.input} data-testid="housing-beds">
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
              </select>
            </label>
            <label style={styles.label}>
              Min price
              <input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="No minimum" style={styles.input} data-testid="housing-min-price" />
            </label>
            <label style={styles.label}>
              Max price
              <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="No maximum" style={styles.input} data-testid="housing-max-price" />
            </label>
          </div>
          <label style={styles.label}>
            Property type
            <select value={type} onChange={(e) => setType(e.target.value)} style={styles.input} data-testid="housing-type">
              <option value="">Any type</option>
              {PROPERTY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          <label style={styles.label}>
            Your monthly income (optional, for the affordability check on rentals)
            <input type="number" min="0" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. 3200" style={styles.input} data-testid="housing-income" />
          </label>
          <div style={styles.orbRow}>
            <Orb label={searching ? 'Searching…' : 'Search'} glyph="⌕" onClick={() => runSearch()} disabled={searching} data-testid="housing-search" />
            <Orb label="Save search" glyph="🔔" onClick={saveCurrentSearch} data-testid="housing-save-search" ariaLabel="Save this search for new-place alerts on this page" />
          </div>
          {searchError ? <p role="alert" style={styles.error}>{searchError}</p> : null}
          {alertNote ? <p role="status" style={styles.note}>{alertNote}</p> : null}
        </section>

        {/* Saved searches */}
        {savedSearches.length ? (
          <section key="saved-searches" style={{ ...styles.card, ...wrapBackground('alerts-panel') }} aria-label="Saved searches" data-testid="saved-searches-panel">
            <h2 style={styles.h2}>Saved searches</h2>
            <p style={styles.note}>
              Run one again and places that were not there last time get a NEW
              badge. That is the whole alert — nothing is emailed or texted.
            </p>
            {savedSearches.map((saved) => (
              <div key={saved.id} style={styles.sourceRow} data-testid={`saved-search-${saved.id}`}>
                <div style={styles.sourceBody}>
                  <strong>{saved.name}</strong>
                  <p style={styles.sourceNote}>
                    Last checked {saved.lastCheckedAt ? new Date(saved.lastCheckedAt).toLocaleDateString('en-CA') : '—'}
                    {' · '}{saved.seenIds?.length || 0} place{(saved.seenIds?.length || 0) === 1 ? '' : 's'} seen
                  </p>
                </div>
                <Orb label="Run" glyph="▶" onClick={() => runSavedSearch(saved)} disabled={searching} data-testid={`run-saved-${saved.id}`} />
                <Orb label="Delete" glyph="✕" onClick={() => deleteSavedSearch(saved.id)} data-testid={`delete-saved-${saved.id}`} />
              </div>
            ))}
          </section>
        ) : null}

        {/* Results */}
        <section key="results" style={styles.card} aria-label="Results" id="housing-results">
          <h2 style={styles.h2}>
            {hasSearched ? `${matched.length} place${matched.length === 1 ? '' : 's'}` : 'Results'}
          </h2>
          {listingSources.length ? (
            <p style={styles.note}>
              {listingSources.map((s) => {
                const name = s.name || s.id;
                if (s.status === 'error') return `${name}: not answering (${s.error || 'error'})`;
                if (s.status === 'staged') return `${name}: not connected yet — ${s.gap || 'needs setup'}`;
                const total = s.total != null && s.total > s.count ? ` of ${s.total.toLocaleString('en-CA')}` : '';
                const city = s.city ? ` in ${s.city}${s.cityExact === false ? ' (nearest city with listings)' : ''}` : '';
                return `${name}: ${s.count} shown${total}${city}`;
              }).join(' · ')}
              {widenedToKm ? ` · Distance widened to ${widenedToKm} km automatically — nothing was listed closer.` : ''}
            </p>
          ) : null}
          {compareFull ? (
            <p role="status" style={styles.note}>Compare holds {MAX_COMPARE} places — remove one before adding another.</p>
          ) : null}
          {!hasSearched && !searching ? (
            <p style={styles.note}>Answer the finder or search above to see real listings from the live sources.</p>
          ) : null}
          {hasSearched && matched.length === 0 && !searching && !searchError ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-results') }} data-testid="empty-results">
              <p style={styles.note}>Nothing matched. The source line above says what each source returned — try clearing the price range or bedroom minimum, or pick Rentals near Edmonton.</p>
            </div>
          ) : null}
          <div data-testid="results-list">
            {matched.map(({ listing, reasons }) => listingCard(listing, reasons))}
          </div>
        </section>

        {/* Shortlist */}
        <section key="shortlist" style={{ ...styles.card, ...wrapBackground('shortlist-panel') }} aria-label="Your shortlist" data-testid="shortlist-panel">
          <h2 style={styles.h2}>Your shortlist ({shortlist.length})</h2>
          <p style={styles.note}>Saved on this device and synced to your account when signed in. A saved place stays here even after a new search.</p>
          {shortlist.length === 0 ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-shortlist') }} data-testid="empty-shortlist">
              <p style={styles.note}>Nothing saved yet — tap Save on any place and it waits for you here.</p>
            </div>
          ) : (
            <div data-testid="shortlist-list">
              {shortlist.map((listing) => listingCard(listing, []))}
            </div>
          )}
        </section>

        {/* Compare */}
        {compareListings.length ? (
          <section key="compare" style={{ ...styles.card, ...wrapBackground('compare-panel') }} aria-label="Compare places" data-testid="compare-panel">
            <h2 style={styles.h2}>Compare ({compareListings.length} of {MAX_COMPARE})</h2>
            <div style={{ ...styles.compareGrid, gridTemplateColumns: `repeat(${compareListings.length}, minmax(0, 1fr))` }}>
              {compareListings.map((listing) => (
                <div key={listing.id} style={styles.compareCol} data-testid={`compare-${listing.id}`}>
                  <strong style={styles.compareTitle}>{listing.title}</strong>
                  <p style={styles.listingPrice}>{formatPrice(listing.price) || 'Price not listed'}</p>
                  <p style={styles.listingMeta}>{listing.beds != null ? `${listing.beds} bd` : 'Beds not listed'}{listing.baths != null ? ` · ${listing.baths} ba` : ''}</p>
                  <p style={styles.listingMeta}>{listing.sqft != null ? `${listing.sqft.toLocaleString('en-CA')} sqft` : 'Size not listed'}</p>
                  <p style={styles.listingMeta}>{locationLine(listing) || 'Location not listed'}</p>
                  <p style={styles.listingMeta}>{listing.distanceKm != null ? formatDistance(listing.distanceKm) : 'Distance not listed'}</p>
                  <p style={styles.listingMeta}>{listing.source || ''}</p>
                  <Orb label="Remove" glyph="✕" onClick={() => toggleCompareId(listing.id)} data-testid={`compare-remove-${listing.id}`} />
                </div>
              ))}
            </div>
            <p style={styles.note}>“Not listed” means the source did not state it — ask before you decide.</p>
          </section>
        ) : null}
      </div>
    </main>
  );
}

// --- one expandable listing card ----------------------------------------------

function ListingCard({ listing, reasons, isNew, saved, inCompare, expanded, checks, income, onToggleSave, onToggleCompare, onToggleExpand, onToggleCheck }) {
  const price = formatPrice(listing.price);
  const posted = relativePosted(listing.postedAt);
  const where = locationLine(listing);
  const distance = listing.distanceKm != null ? formatDistance(listing.distanceKm) : null;
  const thumbSrc = listing.photo || listingImageSrc(listing);
  const specs = [
    listing.beds != null ? (listing.bedsMax != null && listing.bedsMax > listing.beds ? `${listing.beds}–${listing.bedsMax} bd` : `${listing.beds} bd`) : null,
    listing.baths != null ? `${listing.baths} ba` : null,
    listing.sqft != null ? `${listing.sqft.toLocaleString('en-CA')} sqft` : null,
  ].filter(Boolean).join(' · ');
  const items = checklistFor(listing);
  const doneCount = items.filter((i) => checks[i.id]).length;
  const afford = listing.price?.unit === 'monthly' ? affordability(listing.price.min, income) : null;
  return (
    <article style={styles.listing} data-testid={`listing-${listing.id}`}>
      <div style={styles.listingTop}>
        {thumbSrc ? (
          <img src={thumbSrc} alt="" data-testid={`listing-thumb-${listing.id}`} style={styles.listingThumb} />
        ) : null}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={styles.listingTitle}>
            {listing.title}
            {isNew ? <span style={styles.newBadge} data-testid={`new-${listing.id}`}> NEW</span> : null}
          </h3>
          <p style={styles.listingPrice}>{price || 'Price not listed'}</p>
        </div>
      </div>
      {specs ? <p style={styles.listingMeta}>{specs}</p> : null}
      {listing.address ? <p style={styles.listingMeta}>{listing.address}{where ? `, ${where}` : ''}{distance ? ` — ${distance}` : ''}</p>
        : where ? <p style={styles.listingMeta}>{where}{distance ? ` — ${distance}` : ''}</p> : null}
      {reasons && reasons.length ? <p style={styles.reasonLine}>{reasons.join(' · ')}</p> : null}
      <p style={styles.listingMeta}>
        {listing.attribution?.label || listing.source}
        {posted ? ` · ${posted}` : ''}
      </p>
      <div style={styles.orbRow}>
        <Orb label={saved ? 'Saved' : 'Save'} glyph={saved ? '★' : '☆'} active={saved} onClick={onToggleSave} data-testid={`save-${listing.id}`} ariaLabel={saved ? 'Remove from shortlist' : 'Save to shortlist'} />
        <Orb label="Compare" glyph="⚖" active={inCompare} onClick={onToggleCompare} data-testid={`compare-toggle-${listing.id}`} />
        <Orb label={expanded ? 'Close' : 'Details'} glyph={expanded ? '▴' : '▾'} active={expanded} onClick={onToggleExpand} data-testid={`details-${listing.id}`} />
        {listing.url ? <Orb label="View" glyph="↗" href={listing.url} data-testid={`view-${listing.id}`} ariaLabel={`View ${listing.title} at the source`} /> : null}
      </div>
      {expanded ? (
        <div key={`open-${listing.id}`} style={{ ...styles.expanded, ...wrapBackground('checklist-panel') }} data-testid={`expanded-${listing.id}`}>
          {listing.description ? <p style={styles.listingDesc}>{listing.description}</p> : null}
          {afford ? <p style={styles.note} data-testid={`afford-${listing.id}`}>{afford.label}</p> : null}
          {listing.price?.unit === 'monthly' && !afford ? (
            <p style={styles.note}>Add your monthly income above for a plain affordability check (30% guideline).</p>
          ) : null}
          <h4 style={styles.h3}>Before you commit ({doneCount}/{items.length})</h4>
          <p style={styles.note}>Eligibility is the landlord’s or seller’s call — this list just keeps you ready.</p>
          {items.map((item) => (
            <label key={item.id} style={styles.checkRow}>
              <input
                type="checkbox"
                checked={Boolean(checks[item.id])}
                onChange={() => onToggleCheck(item.id)}
                data-testid={`check-${listing.id}-${item.id}`}
              />
              <span>{item.label}</span>
            </label>
          ))}
          {doneCount === items.length && items.length ? (
            <p style={styles.note}>All checked — you are ready to talk to the source.</p>
          ) : null}
          {listing.attribution ? (
            <p style={styles.listingMeta}>
              <a href={listing.attribution.url} target="_blank" rel="noopener noreferrer" style={styles.attrLink}>{listing.attribution.label}</a>
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

// --- styles -------------------------------------------------------------------

const styles = {
  page: { minHeight: '100vh', background: '#0b0b12', color: '#f3f1e8', padding: '84px 12px 48px', position: 'relative' }, // top clearance: master orb band never overlaps the header
  bgImg: { position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0, opacity: 0.35, pointerEvents: 'none' },
  wrap: { maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', zIndex: 1 },
  header: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  mark: { width: 44, height: 44, borderRadius: '50%', background: '#b8860b', color: '#0b0b12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700, flexShrink: 0 },
  title: { margin: 0, fontSize: 28 },
  byline: { margin: 0, fontSize: 13, color: '#b9b4a3' },
  card: { background: '#14141f', border: '1px solid #2a2a3a', borderRadius: 16, padding: 16 },
  h2: { margin: '0 0 8px', fontSize: 18 },
  h3: { margin: '10px 0 4px', fontSize: 16 },
  note: { margin: '8px 0', fontSize: 14, color: '#d8d3c3', lineHeight: 1.5 },
  error: { margin: '8px 0', fontSize: 14, color: '#f87171' },
  label: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, margin: '10px 0' },
  input: { background: '#0b0b12', color: '#f3f1e8', border: '1px solid #3a3a4a', borderRadius: 10, padding: '10px 12px', fontSize: 15, width: '100%', boxSizing: 'border-box' },
  grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 12 },
  orbRow: { display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start', margin: '10px 0' },
  orbWrap: { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 76 },
  orb: { width: 56, height: 56, borderRadius: '50%', background: '#1c1c2a', color: '#f3f1e8', border: '2px solid #b8860b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, cursor: 'pointer', textDecoration: 'none', boxSizing: 'border-box' },
  orbActive: { width: 56, height: 56, borderRadius: '50%', background: '#b8860b', color: '#0b0b12', border: '2px solid #e8c15a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, cursor: 'pointer', textDecoration: 'none', boxSizing: 'border-box', boxShadow: '0 0 14px rgba(232,193,90,0.55)' },
  orbLabel: { fontSize: 12, color: '#d8d3c3', textAlign: 'center', lineHeight: 1.25, maxWidth: 92 },
  sectionOrbWrap: { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 92 },
  sectionOrb: { width: 72, height: 72, borderRadius: '50%', background: '#1c1c2a', color: '#f3f1e8', border: '2px solid #3a3a4a', padding: 0, overflow: 'hidden', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, boxSizing: 'border-box' },
  sectionOrbActive: { width: 72, height: 72, borderRadius: '50%', background: '#b8860b', color: '#0b0b12', border: '3px solid #e8c15a', padding: 0, overflow: 'hidden', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, boxSizing: 'border-box', boxShadow: '0 0 16px rgba(232,193,90,0.6)' },
  sectionImg: { display: 'block', width: '100%', height: '100%', aspectRatio: '1 / 1', objectFit: 'cover' },
  empty: { borderRadius: 12, padding: 16, margin: '8px 0' },
  checkRow: { display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, margin: '8px 0', cursor: 'pointer', lineHeight: 1.45 },
  listing: { borderTop: '1px solid #2a2a3a', padding: '14px 0' },
  listingTop: { display: 'flex', gap: 12, alignItems: 'flex-start' },
  listingThumb: { width: 72, height: 48, objectFit: 'cover', borderRadius: 8, flexShrink: 0 },
  listingTitle: { margin: 0, fontSize: 16, overflowWrap: 'anywhere' },
  newBadge: { color: '#ffb020', fontSize: 12, fontWeight: 800, letterSpacing: 1 },
  listingPrice: { margin: '4px 0 0', fontSize: 18, fontWeight: 700, color: '#e8c15a' },
  listingMeta: { margin: '4px 0', fontSize: 14, color: '#b9b4a3', overflowWrap: 'anywhere' },
  reasonLine: { margin: '4px 0', fontSize: 13, color: '#9fd8b4' },
  listingDesc: { margin: '8px 0', fontSize: 14, lineHeight: 1.5 },
  expanded: { borderRadius: 12, padding: 14, marginTop: 8 },
  attrLink: { fontSize: 13, color: '#b9b4a3' },
  compareGrid: { display: 'grid', gap: 12 },
  compareCol: { minWidth: 0, borderTop: '1px solid #2a2a3a', paddingTop: 10 },
  compareTitle: { fontSize: 15, overflowWrap: 'anywhere' },
  sourceRow: { display: 'flex', gap: 10, alignItems: 'flex-start', borderTop: '1px solid #2a2a3a', padding: '12px 0', flexWrap: 'wrap' },
  sourceBody: { flex: 1, fontSize: 14, minWidth: 160 },
  sourceKind: { color: '#b9b4a3' },
  sourceGap: { margin: '6px 0 0', fontSize: 13, color: '#d9a441' },
  sourceNote: { margin: '6px 0 0', fontSize: 13, color: '#b9b4a3' },
  dotLive: { width: 10, height: 10, borderRadius: '50%', background: '#22c55e', marginTop: 5, flexShrink: 0 },
  dotStaged: { width: 10, height: 10, borderRadius: '50%', background: '#d9a441', marginTop: 5, flexShrink: 0 },
};
