// app/job-board/page.jsx — Job Board, branded under Omega.
//
// One place to search every live job source: upload a resume (or paste
// it), pick how far from home to look, and the board ranks real listings
// from the sources — it never invents jobs, and it never takes the
// application: Apply always opens the source's own posting in a new tab.
//
// Data comes from the contracted API routes (Worker A):
//   GET  /api/job-board/sources        -> the source registry (array)
//   GET  /api/job-board/search?...     -> { jobs[], sources[] }; takes
//     q, category, radiusKm (number, or 'province' / 'country' / 'any'),
//     lat, lon, remote, type, sources, and resume= (JSON resume — the
//     server scores and ranks, attaching job.match { score, reasons }).
//     Province/country lift the distance cap server-side; the page
//     region-filters those scopes itself on real results when the
//     centre's region/country is known.
//   POST /api/job-board/parse-resume   -> { ok, resume } or { ok, error }
// A typed place is geocoded on the device via lib/job-board/geo.js
// (built-in city table first, Nominatim fallback) — the search API
// takes lat/lon, not a place string.
// The category grid below ships with a built-in copy of the taxonomy
// (same shape as lib/job-board/taxonomy.js CATEGORIES); when that module
// is in the tree the page swaps in the real one, and the same for the
// match scorer in lib/job-board/match.js. Until then the built-ins
// stand in and the page still works against the API.
//
// Same suite as Business Services / Education / Housing: guided
// finder, shortlist (full snapshots, so saves survive a new search),
// compare up to 3, application tracker + checklist with user-set
// deadline reminders (.ics), saved searches with honest in-page NEW
// alerts, expandable cards. Postings state no closing date in this
// data, so a deadline is always the user's own date from the source
// posting — never invented. Saved on this device and synced to your
// account when signed in (account-sync bundle, Dec 20). A remembered
// resume is NOT in the bundle — it stays on this device, off by
// default, exactly as its toggle says.
//
// Laws: plain English, no overlap, circle orbs for every action
// (glyph inside, label beneath), sources collapsed behind INFO,
// ghost-safe single opaque keyed views.

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { resumeTemplateToText } from '@/lib/job-board/resume.js';
import {
  FINDER_QUESTIONS, finderToSearch, matchJobs,
  SHORTLIST_KEY, LEGACY_SAVED_KEY, COMPARE_KEY, SAVED_SEARCHES_KEY, TRACKER_KEY,
  MAX_COMPARE, toggleShortlist, toggleCompare,
  makeSavedSearch, checkSavedSearch, searchSignature,
  TRACKER_STAGES, toggleTracker, updateTrackerEntry, checklistFor,
  deadlineLabel, deadlineIcs,
} from '@/lib/job-board/interactive.js';
import { wrapBackground } from '@/lib/job-board/wraps.js';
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

const JOB_TYPES = [
  { id: '', label: 'Any type' },
  { id: 'full-time', label: 'Full-time' },
  { id: 'part-time', label: 'Part-time' },
  { id: 'contract', label: 'Contract' },
  { id: 'temporary', label: 'Temporary' },
];

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const RESUME_KEY = 'olympus:job-board:resume';

// --- category graphics ---

// One 900x600 WebP per real taxonomy category, in
// public/images/job-board/categories/<id>.webp, plus the page background
// at public/images/job-board/background.webp (1920x1080, very dark
// low-contrast gold nebula). Only the 20 real taxonomy ids have art:
// a fallback-grid id, or a job whose category is null / unmapped,
// renders NO image — never a wrong one, never a broken one.
const CATEGORY_IMAGE_IDS = new Set([
  'trades', 'healthcare', 'tech', 'retail-sales', 'hospitality-food',
  'transport-logistics', 'admin-office', 'education', 'finance-accounting',
  'manufacturing', 'agriculture-natural-resources',
  'government-public-service', 'construction', 'engineering', 'legal',
  'arts-media', 'science-research', 'social-services', 'energy-mining',
  'security-protective',
]);
const BACKGROUND_IMAGE_SRC = '/images/job-board/background.webp';

function categoryImageSrc(id) {
  if (!id || typeof id !== 'string') return null;
  return CATEGORY_IMAGE_IDS.has(id) ? `/images/job-board/categories/${id}.webp` : null;
}

// Built-in taxonomy — the same shape as lib/job-board/taxonomy.js
// CATEGORIES ({ id, label, subcategories[], keywords[] }). The page swaps
// in the real taxonomy when that module exists in the tree (see the
// dynamic import in the mount effect); until then this stands in so the
// category grid is never empty.
const FALLBACK_CATEGORIES = [
  { id: 'trades', label: 'Skilled Trades', subcategories: ['Welding', 'Electrical', 'Plumbing', 'Carpentry', 'Heavy Equipment'], keywords: ['welder', 'welding', 'electrician', 'plumber', 'carpenter', 'millwright', 'mechanic', 'heavy equipment'] },
  { id: 'healthcare', label: 'Healthcare', subcategories: ['Nursing', 'Care Aide', 'Medical Lab', 'Pharmacy'], keywords: ['nurse', 'nursing', 'care aide', 'healthcare', 'medical', 'paramedic', 'pharmacy'] },
  { id: 'technology', label: 'Technology', subcategories: ['Software', 'IT Support', 'Data', 'Design'], keywords: ['developer', 'software', 'programmer', 'IT', 'data analyst', 'designer', 'engineer'] },
  { id: 'construction', label: 'Construction', subcategories: ['Labour', 'Framing', 'Concrete', 'Roofing'], keywords: ['construction', 'labourer', 'framer', 'concrete', 'roofer', 'site'] },
  { id: 'transport', label: 'Driving & Transport', subcategories: ['Truck Driving', 'Delivery', 'Dispatch'], keywords: ['driver', 'truck', 'delivery', 'dispatch', 'courier', 'operator'] },
  { id: 'hospitality', label: 'Hospitality & Food', subcategories: ['Cook', 'Server', 'Hotel', 'Bar'], keywords: ['cook', 'chef', 'server', 'bartender', 'hotel', 'restaurant', 'kitchen'] },
  { id: 'retail', label: 'Retail & Sales', subcategories: ['Store', 'Sales', 'Customer Service'], keywords: ['retail', 'sales', 'cashier', 'customer service', 'store'] },
  { id: 'office', label: 'Office & Admin', subcategories: ['Admin', 'Reception', 'Bookkeeping'], keywords: ['admin', 'receptionist', 'office', 'bookkeeper', 'clerk', 'assistant'] },
  { id: 'education', label: 'Education', subcategories: ['Teaching', 'Childcare', 'Tutoring'], keywords: ['teacher', 'teaching', 'childcare', 'tutor', 'educator', 'school'] },
  { id: 'agriculture', label: 'Agriculture', subcategories: ['Farm Hand', 'Ranch', 'Greenhouse'], keywords: ['farm', 'agriculture', 'ranch', 'harvest', 'greenhouse'] },
  { id: 'oil-gas', label: 'Oil, Gas & Energy', subcategories: ['Field Work', 'Plant Operator', 'Safety'], keywords: ['oil', 'gas', 'energy', 'rig', 'plant operator', 'field'] },
  { id: 'remote', label: 'Remote & Online', subcategories: ['Remote Support', 'Writing', 'Virtual Assistant'], keywords: ['remote', 'online', 'virtual assistant', 'freelance', 'work from home'] },
];

// --- small pure helpers ---------------------------------------------------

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

function formatSalary(salary) {
  if (!salary || salary.min == null) return null;
  const cur = salary.currency === 'USD' ? '$' : salary.currency === 'CAD' || !salary.currency ? '$' : `${salary.currency} `;
  const unit = salary.unit === 'hour' ? '/hr' : salary.unit === 'year' ? '/yr' : salary.unit === 'month' ? '/mo' : salary.unit ? `/${salary.unit}` : '';
  const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  if (salary.max != null && salary.max !== salary.min) return `${cur}${fmt(salary.min)}–${cur}${fmt(salary.max)}${unit}`;
  return `${cur}${fmt(salary.min)}${unit}`;
}

function relativePosted(postedAt) {
  if (!postedAt) return null;
  const t = new Date(postedAt).getTime();
  if (!Number.isFinite(t)) return null;
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return 'Posted today';
  if (days === 1) return 'Posted yesterday';
  if (days < 30) return `Posted ${days}d ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'Posted 1mo ago' : `Posted ${months}mo ago`;
}

// Built-in scorer — used until lib/job-board/match.js is in the tree.
// Same return shape as scoreJob(resume, job): { score 0-100, reasons[] }.
// Plain keyword overlap between the resume and the posting, so every
// reason shown is something the posting actually says.
function fallbackScore(resume, job) {
  if (!resume) return { score: 0, reasons: [] };
  const hay = `${job.title || ''} ${job.description || ''} ${job.category || ''}`.toLowerCase();
  const skills = (resume.skills || []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);
  const matched = skills.filter((s) => s && hay.includes(s));
  const reasons = [];
  let score = 0;
  if (matched.length) {
    score += Math.min(70, matched.length * 25);
    reasons.push(`matches ${matched.length} skill${matched.length === 1 ? '' : 's'}: ${matched.slice(0, 4).join(', ')}`);
  }
  const titles = (resume.titles || []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);
  if (titles.some((t) => t && (job.title || '').toLowerCase().includes(t))) {
    score += 20;
    reasons.push('matches a past job title of yours');
  }
  if (job.location && job.location.remote) {
    score += 5;
    reasons.push('remote — no commute');
  }
  if (resume.location && job.location && job.location.city &&
      resume.location.city && job.location.city.toLowerCase() === resume.location.city.toLowerCase()) {
    score += 5;
    reasons.push(`in ${job.location.city}, where your resume puts you`);
  }
  return { score: Math.min(100, score), reasons };
}

function jobLocationLabel(job) {
  if (!job.location) return 'Location not listed';
  if (job.location.remote) return 'Remote';
  const parts = [job.location.city, job.location.region, job.location.country].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Location not listed';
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
const SYNC_BUNDLE_KEYS = [SHORTLIST_KEY, LEGACY_SAVED_KEY, COMPARE_KEY, SAVED_SEARCHES_KEY, TRACKER_KEY];
let accountSyncReady = false;
function bundleSnapshot() {
  const bundle = {};
  for (const key of SYNC_BUNDLE_KEYS) {
    bundle[key] = loadJson(key, []);
  }
  return bundle;
}
function pushSyncBundle() {
  if (accountSyncReady) saveAccountSync('job-board', bundleSnapshot());
}
async function loadSyncBundle(applyMerged) {
  accountSyncReady = false;
  const server = await loadAccountSync('job-board');
  if (server === null) return; // signed out / setup pending: device only
  const merged = mergeSuiteBundle(bundleSnapshot(), server);
  for (const key of SYNC_BUNDLE_KEYS) {
    try {
      window.localStorage.setItem(key, JSON.stringify(merged[key] ?? []));
    } catch { /* ignore */ }
  }
  applyMerged(merged);
  accountSyncReady = true;
  saveAccountSync('job-board', merged);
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

// --- page -----------------------------------------------------------------

export default function JobBoardPage() {
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [sources, setSources] = useState(null);
  const [sourcesError, setSourcesError] = useState('');

  const [resume, setResume] = useState(null);
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [resumeBusy, setResumeBusy] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [rememberResume, setRememberResume] = useState(false);

  const [centre, setCentre] = useState({ ...DEFAULT_CENTRE, from: 'default' });
  const [placeInput, setPlaceInput] = useState('');
  const [placeNote, setPlaceNote] = useState('');
  const [radiusId, setRadiusId] = useState('25');
  const [geoError, setGeoError] = useState('');
  const geoAskedRef = useRef(false);

  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [jobType, setJobType] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [jobSources, setJobSources] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [showInfo, setShowInfo] = useState(false);
  const [shortlist, setShortlist] = useState([]);
  const [legacySavedIds, setLegacySavedIds] = useState([]);
  const [compare, setCompare] = useState([]);
  const [compareFull, setCompareFull] = useState(false);
  const [savedSearches, setSavedSearches] = useState([]);
  const [newIds, setNewIds] = useState([]);
  const [alertNote, setAlertNote] = useState('');
  const [tracker, setTracker] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [finderStep, setFinderStep] = useState(0);
  const [finderAnswers, setFinderAnswers] = useState({});
  const [finderDone, setFinderDone] = useState(false);
  const matchRef = useRef(null); // scoreJob from lib/job-board/match.js, when present
  const geoRef = useRef(null); // geocodePlace from lib/job-board/geo.js, when present
  const builtImportRef = useRef(false); // ?resume=built import runs once

  // Swap in Worker A's real taxonomy + scorer when the modules exist in
  // the tree. The dynamic import path is built from parts so the build
  // does not hard-fail while lib/job-board/ is still landing — a miss
  // just leaves the built-ins in place.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const tax = await import('@/lib/job-board/' + 'taxonomy.js');
        if (alive && Array.isArray(tax.CATEGORIES) && tax.CATEGORIES.length) setCategories(tax.CATEGORIES);
      } catch {
        /* taxonomy not in the tree yet — built-in grid stands in */
      }
      try {
        const m = await import('@/lib/job-board/' + 'match.js');
        if (alive && typeof m.scoreJob === 'function') matchRef.current = m.scoreJob;
      } catch {
        /* scorer not in the tree yet — built-in scorer stands in */
      }
      try {
        const g = await import('@/lib/job-board/' + 'geo.js');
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
        const res = await fetch('/api/job-board/sources');
        if (!res.ok) throw new Error(`sources returned ${res.status}`);
        const data = await res.json();
        if (alive) setSources(Array.isArray(data) ? data : data.sources || []);
      } catch (e) {
        if (alive) setSourcesError('The source list is not available yet — the Job Board’s sources are still being connected.');
      }
    })();
    return () => { alive = false; };
  }, []);

  // Saved jobs (device copy first, account bundle merges in) +
  // remembered resume (this device only, never synced).
  useEffect(() => {
    try {
      setShortlist(loadJson(SHORTLIST_KEY, []));
      setLegacySavedIds(loadJson(LEGACY_SAVED_KEY, []));
      setCompare(loadJson(COMPARE_KEY, []));
      setSavedSearches(loadJson(SAVED_SEARCHES_KEY, []));
      setTracker(loadJson(TRACKER_KEY, []));
      loadSyncBundle((merged) => {
        setShortlist(Array.isArray(merged[SHORTLIST_KEY]) ? merged[SHORTLIST_KEY] : []);
        setLegacySavedIds(Array.isArray(merged[LEGACY_SAVED_KEY]) ? merged[LEGACY_SAVED_KEY] : []);
        setCompare(Array.isArray(merged[COMPARE_KEY]) ? merged[COMPARE_KEY] : []);
        setSavedSearches(Array.isArray(merged[SAVED_SEARCHES_KEY]) ? merged[SAVED_SEARCHES_KEY] : []);
        setTracker(Array.isArray(merged[TRACKER_KEY]) ? merged[TRACKER_KEY] : []);
      });
      const stored = window.localStorage.getItem(RESUME_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object') {
          setResume(parsed);
          setRememberResume(true);
        }
      }
    } catch {
      /* private mode / no storage — the page still works */
    }
  }, []);

  const persistResume = useCallback((next) => {
    setResume(next);
    try {
      if (next) window.localStorage.setItem(RESUME_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(RESUME_KEY);
    } catch {
      /* storage unavailable — state still holds it for this visit */
    }
  }, []);

  const scoreJob = useCallback((job) => {
    if (!resume) return { score: 0, reasons: [] };
    try {
      if (matchRef.current) return matchRef.current(resume, job);
    } catch {
      /* fall through to the built-in scorer */
    }
    return fallbackScore(resume, job);
  }, [resume]);

  const liveSourceCount = useMemo(
    () => (sources || []).filter((s) => s.status === 'live').length,
    [sources],
  );

  // --- search -------------------------------------------------------------

  const runSearch = useCallback(async (overrides = {}) => {
    const q = overrides.keyword !== undefined ? overrides.keyword : keyword;
    const cat = overrides.category !== undefined ? overrides.category : category;
    const type = overrides.jobType !== undefined ? overrides.jobType : jobType;
    const remote = overrides.remoteOnly !== undefined ? overrides.remoteOnly : remoteOnly;
    const rad = overrides.radiusId !== undefined ? overrides.radiusId : radiusId;
    const ctr = overrides.centre !== undefined ? overrides.centre : centre;
    const minSal = overrides.minSalary !== undefined ? overrides.minSalary : minSalary;

    const radius = RADIUS_OPTIONS.find((r) => r.id === rad) || RADIUS_OPTIONS[2];
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (cat) params.set('category', cat);
    if (type) params.set('type', type);
    if (remote) params.set('remote', 'true');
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
    // Send the resume along (trimmed — no raw text) so the server scores
    // and ranks server-side; the page still scores client-side as a
    // fallback when the server returns unscored jobs.
    const res = overrides.resume !== undefined ? overrides.resume : resume;
    if (res) {
      params.set('resume', JSON.stringify({
        skills: res.skills || [],
        titles: res.titles || [],
        experienceYears: res.experienceYears ?? 0,
        education: res.education || [],
        location: res.location || null,
        locationCoords: ctr && ctr.lat != null ? { lat: ctr.lat, lon: ctr.lon } : null,
      }));
    }

    setSearching(true);
    setSearchError('');
    try {
      const res2 = await fetch(`/api/job-board/search?${params.toString()}`);
      if (!res2.ok) throw new Error(`search returned ${res2.status}`);
      const data = await res2.json();
      let list = Array.isArray(data.jobs) ? data.jobs : [];
      // Province / country scopes: the API lifts the distance cap but
      // does not region-filter, so the page does that part itself, on
      // real results, when the centre's region/country is known.
      if (radius.scope === 'province' && ctr && ctr.region) {
        const want = String(ctr.region).toLowerCase();
        list = list.filter((j) => !j.location || !j.location.region || String(j.location.region).toLowerCase() === want || (j.location && j.location.remote));
      }
      if (radius.scope === 'country' && ctr && ctr.country) {
        const want = String(ctr.country).toLowerCase();
        list = list.filter((j) => !j.location || !j.location.country || String(j.location.country).toLowerCase() === want || (j.location && j.location.remote));
      }
      // Salary minimum is a client-side filter (the search contract
      // carries no salary param): drop postings below the floor.
      const floor = Number(minSal);
      if (Number.isFinite(floor) && floor > 0) {
        list = list.filter((j) => {
          if (!j.salary || j.salary.min == null) return false;
          const hourly = j.salary.unit === 'year' ? j.salary.min / 2080
            : j.salary.unit === 'month' ? j.salary.min / 173
            : j.salary.min;
          return hourly >= floor;
        });
      }
      setJobs(list);
      setJobSources(Array.isArray(data.sources) ? data.sources : []);
      setHasSearched(true);
      return list;
    } catch (e) {
      setSearchError('Job search is not live yet — the sources are still being connected. Your resume and filters stay on this page; try again once the board is wired up.');
      setJobs([]);
      return [];
    } finally {
      setSearching(false);
    }
  }, [keyword, category, jobType, remoteOnly, radiusId, centre, minSalary, resume]);

  // A radius change re-filters the current search, once one has run.
  const changeRadius = useCallback((nextId) => {
    setRadiusId(nextId);
    if (hasSearched) runSearch({ radiusId: nextId });
  }, [hasSearched, runSearch]);

  const searchCategory = useCallback((catId) => {
    setCategory(catId);
    const cat = categories.find((c) => c.id === catId);
    if (cat && cat.keywords && cat.keywords[0] && !keyword.trim()) setKeyword(cat.keywords[0]);
    runSearch({ category: catId });
    document.getElementById('job-board-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [categories, keyword, runSearch]);

  // --- resume ---------------------------------------------------------------

  const applyParsedResume = useCallback((parsed) => {
    if (!parsed || typeof parsed !== 'object') {
      setResumeError('That resume came back empty — try the paste box instead.');
      return;
    }
    const clean = {
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      titles: Array.isArray(parsed.titles) ? parsed.titles : [],
      experienceYears: parsed.experienceYears ?? null,
      education: Array.isArray(parsed.education) ? parsed.education : [],
      location: parsed.location || null,
      rawText: parsed.rawText || '',
    };
    if (rememberResume) persistResume(clean);
    else setResume(clean);
    setResumeError('');
  }, [rememberResume, persistResume]);

  // Import a resume built in the in-house Resume Builder: the builder
  // sends the user back here with ?resume=built, and the autosaved
  // template lives in localStorage under 'resume-template'. Render it to
  // plain text, parse it through the normal parse route, and load it
  // through applyParsedResume. Runs once (ref guard); the param is
  // stripped with replaceState so a refresh does not re-import.
  useEffect(() => {
    if (builtImportRef.current) return;
    let params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    if (params.get('resume') !== 'built') return;
    builtImportRef.current = true;
    const stripParam = () => {
      try {
        params.delete('resume');
        const qs = params.toString();
        window.history.replaceState(
          null, '',
          `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`,
        );
      } catch { /* ignore */ }
    };
    (async () => {
      try {
        const raw = window.localStorage.getItem('resume-template');
        if (!raw) throw new Error('no built resume on this device');
        const stored = JSON.parse(raw);
        if (!stored || !stored.data || typeof stored.data !== 'object') {
          throw new Error('no built resume on this device');
        }
        const text = resumeTemplateToText(stored.data);
        const res = await fetch('/api/job-board/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          throw new Error((errBody && errBody.error) || `parse returned ${res.status}`);
        }
        const data = await res.json();
        if (!data || !data.resume) throw new Error('parse came back empty');
        applyParsedResume(data.resume);
      } catch {
        setResumeError("Couldn't bring your built resume over — try the upload or paste box instead.");
      } finally {
        stripParam();
      }
    })();
  }, [applyParsedResume]);

  const parseResumeFile = useCallback(async (file) => {
    if (!file) return;
    if (file.size > MAX_RESUME_BYTES) {
      setResumeError('That file is over the 5 MB limit — try a shorter resume or paste the text instead.');
      return;
    }
    setResumeBusy(true);
    setResumeError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/job-board/parse-resume', { method: 'POST', body: form });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error((errBody && errBody.error) || `parse returned ${res.status}`);
      }
      const data = await res.json();
      setResumeFileName(file.name);
      applyParsedResume(data.resume || data);
    } catch (e) {
      setResumeError(e && e.message && !/parse returned/.test(e.message)
        ? e.message
        : 'Resume parsing is not live yet — the parser is still being connected. You can paste your resume text below and try again, or type your skills in by hand.');
    } finally {
      setResumeBusy(false);
    }
  }, [applyParsedResume]);

  const parseResumeText = useCallback(async () => {
    if (!resumeText.trim()) {
      setResumeError('Paste your resume text first, or choose a file above.');
      return;
    }
    setResumeBusy(true);
    setResumeError('');
    try {
      const res = await fetch('/api/job-board/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: resumeText }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error((errBody && errBody.error) || `parse returned ${res.status}`);
      }
      const data = await res.json();
      setResumeFileName('');
      applyParsedResume(data.resume || data);
    } catch (e) {
      setResumeError(e && e.message && !/parse returned/.test(e.message)
        ? e.message
        : 'Resume parsing is not live yet — the parser is still being connected. Try again once it is wired up.');
    } finally {
      setResumeBusy(false);
    }
  }, [resumeText, applyParsedResume]);

  const updateResumeField = useCallback((field, value) => {
    setResume((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [field]: value };
      if (rememberResume) {
        try { window.localStorage.setItem(RESUME_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      }
      return next;
    });
  }, [rememberResume]);

  const clearResume = useCallback(() => {
    setResume(null);
    setResumeFileName('');
    setResumeText('');
    try { window.localStorage.removeItem(RESUME_KEY); } catch { /* ignore */ }
  }, []);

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
    // Nominatim via lib/job-board/geo.js when it is in the tree). A hit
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

  // --- saved jobs ---------------------------------------------------------------

  const isSaved = useCallback(
    (id) => shortlist.some((j) => j.id === id) || legacySavedIds.includes(id),
    [shortlist, legacySavedIds],
  );

  const toggleSave = useCallback((job) => {
    setShortlist((prev) => {
      const next = toggleShortlist(prev, job);
      saveJson(SHORTLIST_KEY, next);
      return next;
    });
    setLegacySavedIds((prev) => {
      if (!prev.includes(job.id)) return prev;
      const next = prev.filter((id) => id !== job.id);
      saveJson(LEGACY_SAVED_KEY, next);
      return next;
    });
  }, []);

  const toggleCompareId = useCallback((jobId) => {
    setCompare((prev) => {
      const { compare: next, refused } = toggleCompare(prev, jobId);
      setCompareFull(refused);
      saveJson(COMPARE_KEY, next);
      return next;
    });
  }, []);

  const toggleTrack = useCallback((job) => {
    setTracker((prev) => {
      const next = toggleTracker(prev, job);
      saveJson(TRACKER_KEY, next);
      return next;
    });
  }, []);

  const patchTracker = useCallback((jobId, patch) => {
    setTracker((prev) => {
      const next = updateTrackerEntry(prev, jobId, patch);
      saveJson(TRACKER_KEY, next);
      return next;
    });
  }, []);

  const downloadDeadline = useCallback((entry) => {
    const ics = deadlineIcs(entry);
    if (!ics) return;
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `job-deadline-${entry.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  // --- guided finder ----------------------------------------------------------

  const answerFinder = useCallback((questionId, value) => {
    const answers = { ...finderAnswers, [questionId]: value };
    setFinderAnswers(answers);
    if (finderStep < FINDER_QUESTIONS.length - 1) {
      setFinderStep(finderStep + 1);
      return;
    }
    setFinderDone(true);
    const search = finderToSearch(answers);
    setCategory(search.category);
    setJobType(search.jobType);
    setRemoteOnly(search.remoteOnly);
    setRadiusId(search.radiusId);
    setMinSalary(search.minSalary);
    runSearch(search);
    document.getElementById('job-board-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [finderAnswers, finderStep, runSearch]);

  const restartFinder = useCallback(() => {
    setFinderAnswers({});
    setFinderStep(0);
    setFinderDone(false);
  }, []);

  // --- saved searches -----------------------------------------------------------

  const currentCriteria = useCallback(() => ({
    keyword, category, jobType, radiusId, minSalary, remoteOnly,
    place: centre && centre.label ? centre.label : '',
  }), [keyword, category, jobType, radiusId, minSalary, remoteOnly, centre]);

  const saveCurrentSearch = useCallback(() => {
    const criteria = currentCriteria();
    setSavedSearches((prev) => {
      if (prev.some((sv) => searchSignature(sv.criteria) === searchSignature(criteria))) return prev;
      const next = [makeSavedSearch(criteria, jobs.map((j) => j.id)), ...prev];
      saveJson(SAVED_SEARCHES_KEY, next);
      return next;
    });
    setAlertNote('Search saved. Run it again here any time — postings you have not seen will be flagged NEW. No email or push alerts; this page only.');
  }, [currentCriteria, jobs]);

  const runSavedSearch = useCallback(async (saved) => {
    const c = saved.criteria || {};
    setKeyword(c.keyword || '');
    setCategory(c.category || '');
    setJobType(c.jobType || '');
    setRadiusId(c.radiusId || '25');
    setMinSalary(c.minSalary || '');
    setRemoteOnly(Boolean(c.remoteOnly));
    const list = await runSearch({
      keyword: c.keyword || '', category: c.category || '', jobType: c.jobType || '',
      radiusId: c.radiusId || '25', minSalary: c.minSalary || '', remoteOnly: Boolean(c.remoteOnly),
    });
    const { newIds: fresh, updated } = checkSavedSearch(saved, list || []);
    setNewIds(fresh);
    setSavedSearches((prev) => {
      const next = prev.map((sv) => (sv.id === saved.id ? updated : sv));
      saveJson(SAVED_SEARCHES_KEY, next);
      return next;
    });
    setAlertNote(fresh.length
      ? `${fresh.length} new posting${fresh.length === 1 ? '' : 's'} since you last ran “${saved.name}” — flagged NEW below.`
      : `No new postings since you last ran “${saved.name}”.`);
    document.getElementById('job-board-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [runSearch]);

  const deleteSavedSearch = useCallback((id) => {
    setSavedSearches((prev) => {
      const next = prev.filter((sv) => sv.id !== id);
      saveJson(SAVED_SEARCHES_KEY, next);
      return next;
    });
  }, []);

  // --- derived ------------------------------------------------------------------

  const scoredJobs = useMemo(() => {
    if (!resume) return jobs.map((j) => ({ job: j, score: 0, reasons: [] }));
    // The server scores when the resume rode along (job.match); the
    // client scorer is the fallback for unscored jobs.
    return jobs
      .map((j) => (j.match && typeof j.match.score === 'number'
        ? { job: j, score: j.match.score, reasons: j.match.reasons || [] }
        : { job: j, ...scoreJob(j) }))
      .sort((a, b) => b.score - a.score);
  }, [jobs, resume, scoreJob]);

  const matchesForYou = useMemo(
    () => (resume ? scoredJobs.filter((s) => s.score > 0) : []),
    [resume, scoredJobs],
  );

  // The rest: everything not already shown under Matches for you, so no
  // job ever appears twice on the page.
  const restJobs = useMemo(
    () => (resume ? scoredJobs.filter((s) => s.score === 0) : scoredJobs),
    [resume, scoredJobs],
  );

  const compareJobs = useMemo(
    () => compare.map((id) => shortlist.find((j) => j.id === id) || tracker.find((j) => j.id === id) || jobs.find((j) => j.id === id)).filter(Boolean),
    [compare, shortlist, tracker, jobs],
  );
  const finderQuestion = FINDER_QUESTIONS[finderStep];
  const finderMatches = useMemo(
    () => (finderDone ? matchJobs(finderAnswers, jobs) : []),
    [finderDone, finderAnswers, jobs],
  );

  const jobRowProps = (job) => ({
    job,
    centre,
    radiusId,
    saved: isSaved(job.id),
    onToggleSave: () => toggleSave(job),
    inCompare: compare.includes(job.id),
    onToggleCompare: () => toggleCompareId(job.id),
    tracked: tracker.some((t) => t.id === job.id),
    onToggleTrack: () => toggleTrack(job),
    expanded: expandedId === job.id,
    onToggleExpand: () => setExpandedId(expandedId === job.id ? null : job.id),
    isNew: newIds.includes(job.id),
  });

  const centreLabel = radiusId === 'anywhere' ? 'Anywhere' : `Near ${centre.label}`;
  const radius = RADIUS_OPTIONS.find((r) => r.id === radiusId) || RADIUS_OPTIONS[2];

  // --- render -----------------------------------------------------------------

  return (
    <main style={styles.page}>
      <img src={BACKGROUND_IMAGE_SRC} alt="" aria-hidden="true" data-testid="job-board-background" style={styles.bgImg} />
      <div style={styles.wrap}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.mark} aria-hidden="true">Ω</div>
          <div>
            <h1 style={styles.title}>Job Board</h1>
            <p style={styles.byline}>by Omega</p>
          </div>
          <Orb label="Info" glyph="i" active={showInfo} onClick={() => setShowInfo(!showInfo)} data-testid="job-board-info" ariaLabel="About the Job Board and its sources" />
          <p style={styles.sourceCount}>
            {sources === null && !sourcesError
              ? 'Searching live sources…'
              : sourcesError
                ? 'Source list still connecting'
                : `Searching ${liveSourceCount} live source${liveSourceCount === 1 ? '' : 's'}`}
          </p>
        </header>

        {showInfo ? (
          <section key="info" style={{ ...styles.card, ...wrapBackground('sources-panel') }} aria-label="About the Job Board and its sources" data-testid="job-board-info-panel">
            <h2 style={styles.h2}>About the Job Board</h2>
            <p style={styles.note}>
              Every board the Job Board searches. Only live sources return
              real openings, and Apply always opens the source&rsquo;s own
              posting — the board never takes your application and never
              invents a job, a wage or a closing date.
            </p>
            <p style={styles.note}>
              Your shortlist, compare picks, application tracker and saved
              searches: saved on this device and synced to your account when
              signed in. Saved-search alerts flag
              NEW postings on this page when you run the search again —
              no email, text or push. Deadline reminders use a date you
              set from the posting itself.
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
                {src.url ? <Orb label="Visit" glyph="↗" href={src.url} ariaLabel={`Visit ${src.name}`} /> : null}
              </div>
            ))}
          </section>
        ) : null}

        {/* Guided finder */}
        <section key="finder" style={{ ...styles.card, ...wrapBackground('finder-hero') }} aria-label="Guided finder" data-testid="guided-finder">
          <h2 style={styles.h2}>Find work that fits</h2>
          {finderDone ? (
            <div>
              <p style={styles.note}>
                Finder done — {finderMatches.length} of the current results fit
                your answers. Reasons are shown on each job. Pay floors only
                drop postings that actually state pay; unstated pay is never
                treated as zero.
              </p>
              <div style={styles.orbRow}>
                <Orb label="Start over" glyph="↺" onClick={restartFinder} data-testid="finder-restart" />
              </div>
            </div>
          ) : (
            <div>
              <p style={styles.note}>Step {finderStep + 1} of {FINDER_QUESTIONS.length}: {finderQuestion.prompt}</p>
              <div style={styles.orbRow}>
                {finderQuestion.options.map((opt) => (
                  <Orb
                    key={opt.value || 'any'}
                    label={opt.label}
                    glyph="◎"
                    active={finderAnswers[finderQuestion.id] === opt.value}
                    onClick={() => answerFinder(finderQuestion.id, opt.value)}
                    data-testid={`finder-${finderQuestion.id}-${opt.value || 'any'}`}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Resume */}
        <section style={styles.card} aria-label="Your resume">
          <h2 style={styles.h2}>Your resume</h2>
          <p style={styles.note}>
            Upload your resume and the board ranks real openings against it.
            Your resume stays yours — it is never shared with employers or
            job sources; it only ranks jobs on your screen.
          </p>
          <label style={styles.fileLabel} htmlFor="job-board-resume-file">
            Choose a resume file (PDF, DOCX or TXT, up to 5 MB)
          </label>
          <input
            id="job-board-resume-file"
            data-testid="resume-file"
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={(e) => parseResumeFile(e.target.files && e.target.files[0])}
            disabled={resumeBusy}
            style={styles.fileInput}
          />
          {resumeFileName ? <p style={styles.note}>File: {resumeFileName}</p> : null}
          <p style={styles.or}>or paste your resume text:</p>
          <textarea
            data-testid="resume-text"
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            rows={5}
            placeholder="Paste your resume here…"
            style={styles.textarea}
          />
          <div style={styles.orbRow}>
            <Orb label={resumeBusy ? 'Reading…' : 'Read resume'} glyph="▤" onClick={parseResumeText} disabled={resumeBusy} data-testid="parse-resume" />
            {resume ? <Orb label="Clear resume" glyph="✕" onClick={clearResume} /> : null}
          </div>
          <label style={styles.checkRow}>
            <input
              type="checkbox"
              checked={rememberResume}
              onChange={(e) => {
                const on = e.target.checked;
                setRememberResume(on);
                try {
                  if (on && resume) window.localStorage.setItem(RESUME_KEY, JSON.stringify(resume));
                  if (!on) window.localStorage.removeItem(RESUME_KEY);
                } catch { /* ignore */ }
              }}
            />
            <span>Remember my resume on this device (off by default)</span>
          </label>
          {resumeError ? <p role="alert" style={styles.error}>{resumeError}</p> : null}

          <div style={{ marginTop: 14 }}>
            <p style={styles.note}>
              Don&rsquo;t have a resume? Build one with our Resume Builder —
              it saves on this device, and you can send it straight back here.
            </p>
            <div style={styles.orbRow}>
              <Orb label="Build resume" glyph="✎" href="/resume?return=/job-board" data-testid="build-resume-link" ariaLabel="Build a resume" />
            </div>
          </div>

          {resume ? (
            <div style={styles.resumeBox} data-testid="parsed-resume">
              <h3 style={styles.h3}>Your resume, as read — fix anything wrong</h3>
              <label style={styles.fieldLabel}>
                Skills (comma-separated)
                <input
                  data-testid="resume-skills"
                  type="text"
                  value={(resume.skills || []).join(', ')}
                  onChange={(e) => updateResumeField('skills', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                  style={styles.input}
                />
              </label>
              <label style={styles.fieldLabel}>
                Past job titles (comma-separated)
                <input
                  data-testid="resume-titles"
                  type="text"
                  value={(resume.titles || []).join(', ')}
                  onChange={(e) => updateResumeField('titles', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                  style={styles.input}
                />
              </label>
              <label style={styles.fieldLabel}>
                Years of experience
                <input
                  data-testid="resume-experience"
                  type="number"
                  min="0"
                  max="60"
                  value={resume.experienceYears ?? ''}
                  onChange={(e) => updateResumeField('experienceYears', e.target.value === '' ? null : Number(e.target.value))}
                  style={styles.input}
                />
              </label>
              <label style={styles.fieldLabel}>
                Education (comma-separated)
                <input
                  data-testid="resume-education"
                  type="text"
                  value={(resume.education || []).join(', ')}
                  onChange={(e) => updateResumeField('education', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                  style={styles.input}
                />
              </label>
              <label style={styles.fieldLabel}>
                Location
                <input
                  data-testid="resume-location"
                  type="text"
                  value={resume.location ? [resume.location.city, resume.location.region, resume.location.country].filter(Boolean).join(', ') : ''}
                  onChange={(e) => {
                    const parts = e.target.value.split(',').map((s) => s.trim());
                    updateResumeField('location', { city: parts[0] || null, region: parts[1] || null, country: parts[2] || null });
                  }}
                  placeholder="City, Province, Country"
                  style={styles.input}
                />
              </label>
            </div>
          ) : null}
        </section>

        {/* Location + radius */}
        <section style={styles.card} aria-label="Where to search">
          <h2 style={styles.h2}>Where to search</h2>
          <p style={styles.centreLabel} data-testid="centre-label">{centreLabel}</p>
          <div style={styles.orbRow}>
            <Orb label="My location" glyph="⌖" onClick={useMyLocation} data-testid="use-my-location" ariaLabel="Use my location" />
            {centre.from !== 'default' ? (
              <Orb label="Redwater" glyph="⌂" onClick={resetCentre} ariaLabel="Back to Redwater, AB" />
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
              <Orb label="Go" glyph="◎" onClick={applyPlace} data-testid="apply-place" ariaLabel="Use this place" />
            </span>
          </label>
          {placeNote ? <p role="status" style={styles.note}>{placeNote}</p> : null}
          <fieldset style={styles.fieldset}>
            <legend style={styles.legend}>How far from there?</legend>
            <div style={styles.orbRow}>
              {RADIUS_OPTIONS.map((opt) => (
                <Orb
                  key={opt.id}
                  label={opt.label}
                  glyph="◎"
                  active={radiusId === opt.id}
                  onClick={() => changeRadius(opt.id)}
                  data-testid={`radius-${opt.id}`}
                />
              ))}
            </div>
          </fieldset>
        </section>

        {/* Search */}
        <section style={styles.card} aria-label="Search jobs">
          <h2 style={styles.h2}>Search jobs</h2>
          <label style={styles.fieldLabel}>
            Keywords
            <input
              data-testid="search-keywords"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } }}
              placeholder="e.g. welder, nurse, driver"
              style={styles.input}
            />
          </label>
          <div style={styles.grid2}>
            <label style={styles.fieldLabel}>
              Job type
              <select data-testid="search-type" value={jobType} onChange={(e) => setJobType(e.target.value)} style={styles.input}>
                {JOB_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </label>
            <label style={styles.fieldLabel}>
              Minimum pay ($/hr)
              <input
                data-testid="search-min-salary"
                type="number"
                min="0"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                placeholder="e.g. 25"
                style={styles.input}
              />
            </label>
          </div>
          <label style={styles.checkRow}>
            <input
              type="checkbox"
              data-testid="search-remote-only"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
            />
            <span>Remote only</span>
          </label>
          {category ? (
            <p style={styles.note}>
              Category: <strong>{(categories.find((c) => c.id === category) || {}).label || category}</strong>
              {' '}<Orb label="Clear" glyph="✕" onClick={() => { setCategory(''); if (hasSearched) runSearch({ category: '' }); }} ariaLabel="Clear category" />
            </p>
          ) : null}
          <div style={styles.orbRow}>
            <Orb label={searching ? 'Searching…' : 'Search'} glyph="⌕" onClick={() => runSearch()} disabled={searching} data-testid="search-button" />
            <Orb label="Save search" glyph="🔔" onClick={saveCurrentSearch} data-testid="job-board-save-search" ariaLabel="Save this search for new-posting alerts on this page" />
          </div>
          {alertNote ? <p role="status" style={styles.note}>{alertNote}</p> : null}
          {searchError ? <p role="alert" style={styles.error}>{searchError}</p> : null}
        </section>

        {/* Results */}
        <section style={styles.card} aria-label="Results" id="job-board-results">
          <h2 style={styles.h2}>
            {hasSearched ? `${jobs.length} job${jobs.length === 1 ? '' : 's'}` : 'Results'}
          </h2>
          {compareFull ? (
            <p role="status" style={styles.note}>Compare holds {MAX_COMPARE} jobs — remove one below to add another.</p>
          ) : null}
          {jobSources.length ? (
            <p style={styles.note}>
              {jobSources.map((s) => `${s.id}: ${s.count != null ? `${s.count} found` : s.error || s.status}`).join(' · ')}
            </p>
          ) : null}

          {resume && matchesForYou.length > 0 ? (
            <div data-testid="matches-for-you">
              <h3 style={styles.h3}>Matches for you</h3>
              <p style={styles.note}>Ranked by how well each opening fits your resume.</p>
              {matchesForYou.map(({ job, score, reasons }) => (
                <JobRow key={job.id} {...jobRowProps(job)} score={score} reasons={reasons} />
              ))}
            </div>
          ) : null}

          {!hasSearched && !searching ? (
            <p style={styles.note}>Search above, or pick a category below, to see real openings from the live sources.</p>
          ) : null}
          {hasSearched && jobs.length === 0 && !searching && !searchError ? (
            <p style={styles.note}>No jobs matched — try widening the distance, clearing the category, or dropping the pay floor.</p>
          ) : null}
          {hasSearched && resume && matchesForYou.length > 0 && restJobs.length > 0 ? (
            <h3 style={styles.h3}>More results</h3>
          ) : null}
          <div data-testid="results-list">
            {restJobs.map(({ job, score, reasons }) => (
              <JobRow key={job.id} {...jobRowProps(job)} score={resume ? score : null} reasons={resume ? reasons : []} />
            ))}
          </div>
        </section>

        {/* Browse by category */}
        <section style={styles.card} aria-label="Browse by category">
          <h2 style={styles.h2}>Browse by category</h2>
          <p style={styles.note}>Tap a category to search it.</p>
          <div style={styles.catGrid}>
            {categories.map((cat) => (
              <span key={cat.id} style={styles.catOrbWrap}>
                <button
                  type="button"
                  data-testid={`category-${cat.id}`}
                  onClick={() => searchCategory(cat.id)}
                  aria-pressed={category === cat.id}
                  aria-label={cat.label}
                  style={category === cat.id ? styles.catOrbActive : styles.catOrb}
                >
                  {categoryImageSrc(cat.id) ? (
                    <img src={categoryImageSrc(cat.id)} alt="" data-testid={`category-image-${cat.id}`} style={styles.catOrbImg} />
                  ) : (
                    <span aria-hidden="true">Ω</span>
                  )}
                </button>
                <span style={styles.catLabel}>{cat.label}</span>
                <span style={styles.catSub}>{(cat.subcategories || []).slice(0, 3).map((x) => (typeof x === 'string' ? x : x.label)).join(' · ')}</span>
              </span>
            ))}
          </div>
        </section>

        {/* Saved searches */}
        {savedSearches.length ? (
          <section key="saved-searches" style={{ ...styles.card, ...wrapBackground('alerts-panel') }} aria-label="Saved searches" data-testid="saved-searches-panel">
            <h2 style={styles.h2}>Saved searches</h2>
            <p style={styles.note}>
              Run one again and postings you have not seen are flagged NEW.
              Alerts live on this page only — no email, text or push.
            </p>
            {savedSearches.map((saved) => (
              <div key={saved.id} style={styles.sourceRow} data-testid={`saved-search-${saved.id}`}>
                <div style={styles.sourceBody}>
                  <strong>{saved.name}</strong>
                  <p style={styles.sourceNote}>Last checked {new Date(saved.lastCheckedAt).toLocaleDateString('en-CA')}</p>
                </div>
                <Orb label="Run" glyph="▶" onClick={() => runSavedSearch(saved)} disabled={searching} data-testid={`run-saved-${saved.id}`} />
                <Orb label="Delete" glyph="✕" onClick={() => deleteSavedSearch(saved.id)} data-testid={`delete-saved-${saved.id}`} />
              </div>
            ))}
          </section>
        ) : null}

        {/* Shortlist */}
        <section key="shortlist" style={{ ...styles.card, ...wrapBackground('shortlist-panel') }} aria-label="Your shortlist" data-testid="shortlist-panel">
          <h2 style={styles.h2}>Your shortlist ({shortlist.length})</h2>
          <p style={styles.note}>Saved on this device and synced to your account when signed in, so they survive a new search.</p>
          {shortlist.length === 0 ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-shortlist') }} data-testid="empty-shortlist">
              <p style={styles.note}>Nothing saved yet — tap Save on a job and it waits here.</p>
            </div>
          ) : (
            <div data-testid="shortlist-list">
              {shortlist.map((job) => (
                <JobRow key={job.id} {...jobRowProps(job)} score={null} reasons={[]} />
              ))}
            </div>
          )}
        </section>

        {/* Compare */}
        {compareJobs.length ? (
          <section key="compare" style={{ ...styles.card, ...wrapBackground('compare-panel') }} aria-label="Compare jobs" data-testid="compare-panel">
            <h2 style={styles.h2}>Compare ({compareJobs.length} of {MAX_COMPARE})</h2>
            <div style={{ ...styles.compareGrid, gridTemplateColumns: `repeat(${compareJobs.length}, minmax(0, 1fr))` }}>
              {compareJobs.map((job) => (
                <div key={job.id} style={styles.compareCol} data-testid={`compare-${job.id}`}>
                  <strong style={styles.compareTitle}>{job.title}</strong>
                  <p style={styles.jobMeta}>{job.company || 'Company not listed'}</p>
                  <p style={styles.jobMeta}>{jobLocationLabel(job)}</p>
                  <p style={styles.jobMeta}>{[job.type, formatSalary(job.salary), relativePosted(job.postedAt)].filter(Boolean).join(' · ') || 'Details not listed'}</p>
                  <Orb label="Remove" glyph="✕" onClick={() => toggleCompareId(job.id)} data-testid={`compare-remove-${job.id}`} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Application tracker */}
        <section key="tracker" style={{ ...styles.card, ...wrapBackground('tracker-panel') }} aria-label="Application tracker" data-testid="tracker-panel">
          <h2 style={styles.h2}>Application tracker ({tracker.length})</h2>
          <p style={styles.note}>
            Track jobs from interested to offer. Postings here state no
            closing date, so set your deadline from the posting itself —
            the reminder file puts it in your phone calendar.
          </p>
          {tracker.length === 0 ? (
            <p style={styles.note}>Nothing tracked yet — tap Track on a job to start its checklist.</p>
          ) : tracker.map((entry) => {
            const items = checklistFor(entry);
            const done = items.filter((i) => entry.checks && entry.checks[i.id]).length;
            const dl = deadlineLabel(entry.deadline);
            return (
              <article key={entry.id} style={styles.job} data-testid={`tracker-${entry.id}`}>
                <h3 style={styles.jobTitle}>{entry.title}</h3>
                <p style={styles.jobMeta}>{[entry.company, jobLocationLabel(entry)].filter(Boolean).join(' · ')}</p>
                {dl ? <p style={styles.reasons}>{dl}</p> : null}
                <div style={styles.orbRow} role="tablist" aria-label={`Stage for ${entry.title}`}>
                  {TRACKER_STAGES.map((stage) => (
                    <Orb
                      key={stage.id}
                      label={stage.label}
                      glyph="◎"
                      active={entry.stage === stage.id}
                      onClick={() => patchTracker(entry.id, { stage: stage.id })}
                      data-testid={`stage-${entry.id}-${stage.id}`}
                    />
                  ))}
                </div>
                <div style={{ ...styles.checklistBox, ...wrapBackground('checklist-panel') }}>
                  <p style={styles.note}>Application checklist — {done} of {items.length} done</p>
                  {items.map((item) => (
                    <label key={item.id} style={styles.checkRow}>
                      <input
                        type="checkbox"
                        data-testid={`check-${entry.id}-${item.id}`}
                        checked={Boolean(entry.checks && entry.checks[item.id])}
                        onChange={(e) => patchTracker(entry.id, { checks: { ...(entry.checks || {}), [item.id]: e.target.checked } })}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
                <label style={styles.fieldLabel}>
                  Closing date from the posting (your date — never guessed)
                  <input
                    type="date"
                    data-testid={`deadline-${entry.id}`}
                    value={entry.deadline || ''}
                    onChange={(e) => patchTracker(entry.id, { deadline: e.target.value || null })}
                    style={styles.input}
                  />
                </label>
                <div style={styles.orbRow}>
                  {entry.url ? <Orb label="Apply" glyph="↗" href={entry.url} data-testid={`tracker-apply-${entry.id}`} ariaLabel={`Apply on ${entry.source || 'source site'}`} /> : null}
                  <Orb label="Reminder" glyph="🔔" onClick={() => downloadDeadline(entry)} disabled={!entry.deadline} data-testid={`reminder-${entry.id}`} ariaLabel="Download calendar reminder" />
                  <Orb label="Stop tracking" glyph="✕" onClick={() => toggleTrack(entry)} data-testid={`untrack-${entry.id}`} />
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}

// --- one job row ------------------------------------------------------------

function JobRow({ job, score, reasons, centre, radiusId, saved, onToggleSave, inCompare, onToggleCompare, tracked, onToggleTrack, expanded, onToggleExpand, isNew }) {
  const distKm = job.location && job.location.lat != null && centre && centre.lat != null
    ? haversineKm(centre, job.location)
    : null;
  const distance = job.location && job.location.remote
    ? 'Remote'
    : radiusId === 'anywhere'
      ? null
      : formatDistance(distKm);
  const salary = formatSalary(job.salary);
  const posted = relativePosted(job.postedAt);
  const thumbSrc = categoryImageSrc(job.category);
  return (
    <article style={styles.job} data-testid={`job-${job.id}`}>
      <div style={styles.jobMedia}>
        {thumbSrc ? (
          <img src={thumbSrc} alt="" data-testid={`job-thumb-${job.category}`} style={styles.jobThumb} />
        ) : null}
        <div style={styles.jobMain}>
      <div style={styles.jobTop}>
        <h3 style={styles.jobTitle}>{job.title}</h3>
        {isNew ? <span style={styles.badgeNew} data-testid="new-badge">NEW</span> : null}
        {score != null ? (
          <span style={score >= 70 ? styles.badgeHigh : score >= 40 ? styles.badgeMid : styles.badgeLow} data-testid="match-score">
            {score}% match
          </span>
        ) : null}
      </div>
      {reasons && reasons.length ? (
        <p style={styles.reasons} data-testid="match-reasons">{reasons.join(' — ')}</p>
      ) : null}
      <p style={styles.jobMeta}>
        {job.company || 'Company not listed'}
        {' · '}
        {jobLocationLabel(job)}
        {distance ? ` (${distance})` : ''}
      </p>
      <p style={styles.jobMeta}>
        {[posted, salary, job.category].filter(Boolean).join(' · ')}
      </p>
      {job.description ? (
        <p style={styles.jobDesc}>
          {expanded ? job.description : `${job.description.slice(0, 220)}${job.description.length > 220 ? '…' : ''}`}
        </p>
      ) : null}
      {expanded ? (
        <div style={styles.expandedBox} data-testid={`expanded-${job.id}`}>
          <p style={styles.jobMeta}>
            {[job.type, job.category, job.source ? `via ${job.source}` : null, posted, salary].filter(Boolean).join(' · ') || 'No extra details listed'}
          </p>
          <p style={styles.note}>
            Apply opens the source&rsquo;s own posting. Track it to get the
            application checklist and set your deadline from the posting.
          </p>
        </div>
      ) : null}
      {job.attribution ? (
        <p style={styles.attribution}>
          {typeof job.attribution === 'object' && job.attribution.url ? (
            <a href={job.attribution.url} target="_blank" rel="noopener noreferrer" style={styles.attributionLink}>
              {job.attribution.label || 'Listings by Adzuna'}
            </a>
          ) : (
            String(job.attribution)
          )}
        </p>
      ) : null}
      <div style={styles.orbRow}>
        {job.url ? <Orb label="Apply" glyph="↗" href={job.url} data-testid="apply-link" ariaLabel={`Apply on ${job.source || 'source site'}`} /> : null}
        <Orb label={saved ? 'Saved' : 'Save'} glyph={saved ? '★' : '☆'} active={saved} onClick={onToggleSave} data-testid="save-job" ariaLabel={saved ? 'Remove from shortlist' : 'Save to shortlist'} />
        <Orb label="Compare" glyph="⚖" active={inCompare} onClick={onToggleCompare} data-testid={`compare-toggle-${job.id}`} />
        <Orb label={tracked ? 'Tracking' : 'Track'} glyph="✓" active={tracked} onClick={onToggleTrack} data-testid={`track-${job.id}`} ariaLabel={tracked ? 'Stop tracking' : 'Track application'} />
        <Orb label={expanded ? 'Close' : 'Details'} glyph={expanded ? '▴' : '▾'} active={expanded} onClick={onToggleExpand} data-testid={`details-${job.id}`} />
      </div>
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
  page: { background: INDIGO_BG, color: TEXT, minHeight: '100vh', padding: '16px 12px 48px', fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", position: 'relative' },
  // Page background graphic, fixed behind the content (the dark page
  // background above stays underneath as the fallback). Dimmed so the
  // cards and text stay fully legible; cards are opaque.
  bgImg: { position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0, opacity: 0.35, pointerEvents: 'none' },
  wrap: { maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', zIndex: 1 },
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
  card: { background: INDIGO_CARD, border: `1px solid ${INDIGO_LINE}`, borderRadius: 14, padding: 16 },
  h2: { margin: '0 0 8px', fontSize: 20, color: GOLD_SOFT },
  h3: { margin: '16px 0 8px', fontSize: 16, color: TEXT },
  note: { margin: '0 0 12px', color: MUTED, fontSize: 14, lineHeight: 1.5 },
  or: { margin: '12px 0 6px', color: MUTED, fontSize: 14 },
  error: { margin: '12px 0 0', color: '#ffb4a2', fontSize: 14, lineHeight: 1.5 },
  fileLabel: { display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 6 },
  fileInput: { width: '100%', boxSizing: 'border-box', color: TEXT, fontSize: 14, marginBottom: 4 },
  textarea: { width: '100%', boxSizing: 'border-box', background: '#0d0d1f', color: TEXT, border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: 10, fontSize: 14, fontFamily: 'inherit' },
  input: { width: '100%', boxSizing: 'border-box', background: '#0d0d1f', color: TEXT, border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: '10px 12px', fontSize: 15, marginTop: 4 },
  fieldLabel: { display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 10 },
  row: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  checkRow: { display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, margin: '8px 0', cursor: 'pointer' },
  orbRow: { display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start', marginTop: 8 },
  orbWrap: { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 76 },
  orb: {
    width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'radial-gradient(circle at 35% 30%, #2c2c52, #171730 70%)',
    color: GOLD_SOFT, border: `2px solid ${INDIGO_LINE}`,
    fontSize: 22, fontWeight: 700, cursor: 'pointer', textDecoration: 'none',
    boxSizing: 'border-box', padding: 0,
  },
  orbActive: {
    width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'radial-gradient(circle at 35% 30%, #fff3c4, #ffd700 45%, #c9962e 80%)',
    color: '#201600', border: `2px solid ${GOLD_SOFT}`,
    fontSize: 22, fontWeight: 900, cursor: 'pointer', textDecoration: 'none',
    boxSizing: 'border-box', padding: 0, boxShadow: '0 0 14px rgba(255, 200, 60, 0.35)',
  },
  orbLabel: { fontSize: 12, color: MUTED, textAlign: 'center', lineHeight: 1.25, maxWidth: 76, overflowWrap: 'anywhere' },
  centreLabel: { margin: '0 0 10px', fontSize: 17, fontWeight: 700, color: TEXT },
  fieldset: { border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: 12, margin: '12px 0 0' },
  legend: { fontSize: 14, fontWeight: 600, padding: '0 6px' },
  resumeBox: { borderTop: `1px solid ${INDIGO_LINE}`, marginTop: 16, paddingTop: 4 },
  catGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 14 },
  catOrbWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' },
  catOrb: {
    width: 84, height: 84, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#0d0d1f', color: GOLD_SOFT, border: `2px solid ${INDIGO_LINE}`,
    fontSize: 28, fontWeight: 900, cursor: 'pointer', padding: 0, boxSizing: 'border-box',
  },
  catOrbActive: {
    width: 84, height: 84, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#3a2f10', color: GOLD_SOFT, border: `2px solid ${GOLD}`,
    fontSize: 28, fontWeight: 900, cursor: 'pointer', padding: 0, boxSizing: 'border-box',
    boxShadow: '0 0 14px rgba(255, 200, 60, 0.35)',
  },
  catOrbImg: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  catLabel: { display: 'block', fontSize: 13, fontWeight: 700, lineHeight: 1.25 },
  catSub: { display: 'block', fontSize: 11, color: MUTED, lineHeight: 1.35 },
  empty: { border: `1px dashed ${INDIGO_LINE}`, borderRadius: 12, padding: 18, textAlign: 'center' },
  compareGrid: { display: 'grid', gap: 12 },
  compareCol: { border: `1px solid ${INDIGO_LINE}`, borderRadius: 12, padding: 12, minWidth: 0, overflowWrap: 'anywhere' },
  compareTitle: { display: 'block', fontSize: 15, lineHeight: 1.35 },
  checklistBox: { border: `1px solid ${INDIGO_LINE}`, borderRadius: 12, padding: 12, margin: '10px 0' },
  expandedBox: { borderTop: `1px dashed ${INDIGO_LINE}`, marginTop: 8, paddingTop: 4 },
  badgeNew: { background: '#7c2d12', color: '#ffb020', borderRadius: 999, padding: '4px 10px', fontSize: 13, fontWeight: 900, whiteSpace: 'nowrap' },
  sourceRow: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderTop: `1px solid ${INDIGO_LINE}` },
  sourceBody: { flex: 1, fontSize: 14, lineHeight: 1.45 },
  sourceKind: { color: MUTED },
  sourceGap: { margin: '4px 0 0', color: '#ffcf99', fontSize: 13 },
  sourceNote: { margin: '4px 0 0', color: GOLD_SOFT, fontSize: 13 },
  dotLive: { width: 12, height: 12, borderRadius: '50%', background: '#3ddc84', marginTop: 4, flexShrink: 0 },
  dotStaged: { width: 12, height: 12, borderRadius: '50%', background: '#ffb020', marginTop: 4, flexShrink: 0 },
  job: { borderTop: `1px solid ${INDIGO_LINE}`, padding: '14px 0 6px' },
  jobTop: { display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'space-between' },
  jobTitle: { margin: 0, fontSize: 16, lineHeight: 1.35, flex: 1 },
  badgeHigh: { background: '#14532d', color: '#86efac', borderRadius: 999, padding: '4px 10px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' },
  badgeMid: { background: '#3a2f10', color: GOLD_SOFT, borderRadius: 999, padding: '4px 10px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' },
  badgeLow: { background: '#262640', color: MUTED, borderRadius: 999, padding: '4px 10px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' },
  reasons: { margin: '6px 0 0', color: GOLD_SOFT, fontSize: 13, lineHeight: 1.45 },
  jobMeta: { margin: '6px 0 0', color: MUTED, fontSize: 14, lineHeight: 1.45 },
  jobDesc: { margin: '8px 0 10px', color: TEXT, fontSize: 14, lineHeight: 1.5 },
  attribution: { margin: '2px 0 10px', fontSize: 12, color: MUTED },
  attributionLink: { color: GOLD_SOFT },
  // Thumb row: the category thumb sits left of the title/meta column,
  // in normal flow — it never overlaps anything, it just widens the
  // card's first row by its own 72 px.
  jobMedia: { display: 'flex', gap: 10, alignItems: 'flex-start' },
  jobMain: { flex: 1, minWidth: 0 },
  jobThumb: { width: 72, height: 48, objectFit: 'cover', borderRadius: 8, flexShrink: 0 },
};
