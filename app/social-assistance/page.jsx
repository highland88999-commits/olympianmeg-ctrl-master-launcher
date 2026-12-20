'use client';
// app/social-assistance/page.jsx — Omega Social Assistance.
// Country → province/state/nation → city/town. Government help in
// plain words, official link on every program, honest gaps named.
import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, DISCLAIMER, categoryById } from '../../lib/social-assistance/data';
import {
  COUNTRIES, TOTAL_COUNTRIES, TOTAL_PROGRAMS, TOTAL_REGIONS,
  citiesFor, countryById, locationCounts, programsForLocation,
  regionById, regionsFor, searchPrograms,
} from '../../lib/social-assistance/locations';
import { wrapPlate } from '../../lib/social-assistance/wraps';

const GOLD = '#d4a017';
const INDIGO_BG = '#0d0d1f';
const BACKGROUND_IMAGE_SRC = '/images/social-assistance/background.webp';
const GOLD_SOFT = '#f5c542';
const LINE = '#2c2c52';
const TEXT = '#f2f0ff';
const MUTED = '#b9b4d6';
const LS_KEY = 'omega-social-assistance-v1';

const CATEGORY_IMAGE_IDS = new Set([
  'income', 'disability', 'children', 'food',
  'housing', 'health', 'emergency', 'education',
]);
function categoryImageSrc(id) {
  return CATEGORY_IMAGE_IDS.has(id) ? `/images/social-assistance/categories/${id}.webp` : null;
}

function Orb({ label, sub, active, disabled, onClick, testId }) {
  return (
    <button type="button" data-testid={testId} disabled={disabled} onClick={onClick}
      aria-pressed={!!active} style={styles.orbWrap}>
      <span style={{
        ...styles.orb,
        ...(active ? styles.orbActive : null),
        ...(disabled ? styles.orbDisabled : null),
      }}>{sub}</span>
      <span style={styles.orbLabel}>{label}</span>
    </button>
  );
}

const CHECKLIST = [
  'Read the official page for this program',
  'Check who it is for, in the program’s own words',
  'Gather what the official page asks for (ID, income, family papers)',
  'Apply the way the official page says',
  'Write down the date you applied and any reference number',
];

export default function SocialAssistancePage() {
  const [countryId, setCountryId] = useState('canada');
  const [regionId, setRegionId] = useState('alberta');
  const [city, setCity] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState([]);
  const [compare, setCompare] = useState([]);
  const [checks, setChecks] = useState({});
  const [reminder, setReminder] = useState('');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LS_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s.countryId && countryById(s.countryId)) setCountryId(s.countryId);
      if (s.regionId) setRegionId(s.regionId);
      if (typeof s.city === 'string') setCity(s.city);
      if (Array.isArray(s.saved)) setSaved(s.saved);
      if (s.checks && typeof s.checks === 'object') setChecks(s.checks);
    } catch { /* device storage is a bonus, never a blocker */ }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(
        { countryId, regionId, city, saved, checks }));
    } catch { /* ignore */ }
  }, [countryId, regionId, city, saved, checks]);

  const country = countryById(countryId) || COUNTRIES[0];
  const regions = regionsFor(country.id);
  const region = regionId ? regionById(country.id, regionId) : null;
  const counts = useMemo(
    () => locationCounts(country.id, region?.id || null, city),
    [country, region, city],
  );
  const visible = useMemo(
    () => searchPrograms(
      programsForLocation(country.id, region?.id || null, city, categoryId), query),
    [country, region, city, categoryId, query],
  );
  const allHere = useMemo(
    () => programsForLocation(country.id, region?.id || null, city),
    [country, region, city],
  );
  const savedPrograms = useMemo(() => {
    const byId = new Map();
    for (const c of COUNTRIES) {
      for (const p of c.programs) byId.set(p.id, p);
      for (const r of c.regions) for (const p of r.programs || []) byId.set(p.id, p);
    }
    return saved.map((id) => byId.get(id)).filter(Boolean);
  }, [saved]);
  const comparePrograms = savedPrograms.filter((p) => compare.includes(p.id));
  const emptyCategories = CATEGORIES.filter((c) => !counts.byCategory[c.id]);
  const placeName = [city.trim(), region?.name, country.name].filter(Boolean).join(', ');

  const pickCountry = (id) => {
    setCountryId(id);
    const first = regionsFor(id)[0];
    setRegionId(id === 'canada' ? 'alberta' : (first ? first.id : null));
    setCategoryId(null); setQuery('');
  };
  const toggleSaved = (id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleCompare = (id) => setCompare((s) => (
    s.includes(id) ? s.filter((x) => x !== id) : (s.length >= 3 ? s : [...s, id])));

  const downloadReminder = () => {
    if (!reminder) return;
    const day = reminder.replace(/-/g, '');
    const names = savedPrograms.map((p) => p.name).join(', ') || 'Social Assistance programs';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
      `DTSTART;VALUE=DATE:${day}`, `SUMMARY:Apply — ${names}`,
      'DESCRIPTION:Reminder from Omega Social Assistance. The official page for each program has the final word.',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'social-assistance-reminder.ics'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main style={styles.page} data-testid="social-assistance-page">
      <img src={BACKGROUND_IMAGE_SRC} alt="" aria-hidden="true" data-testid="social-assistance-background" style={styles.bgImg} />
      <div style={styles.wrap}>
        <header style={{ ...styles.card, ...wrapPlate('hero-plate') }}>
          <div style={styles.headerRow}>
            <div style={styles.mark} aria-hidden="true">Ω</div>
            <div>
              <h1 style={styles.title}>Social Assistance</h1>
              <p style={styles.byline}>by Omega · government help, in plain words</p>
            </div>
          </div>
          <p style={styles.note}>
            {TOTAL_PROGRAMS} programs · {TOTAL_COUNTRIES} countries · {TOTAL_REGIONS} provinces,
            states and nations. Every entry links to the official government page.
          </p>
          <p style={styles.note}>{DISCLAIMER}</p>
        </header>

        <section style={{ ...styles.card, ...wrapPlate('where-plate') }} aria-label="Where do you live?">
          <h2 style={styles.h2}>Where do you live?</h2>
          <label style={styles.label} htmlFor="sa-country">Country</label>
          <select id="sa-country" data-testid="country-picker" style={styles.select}
            value={country.id} onChange={(e) => pickCountry(e.target.value)}>
            {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {regions.length > 0 ? (
            <>
              <label style={styles.label} htmlFor="sa-region">{country.regionLabel}</label>
              <select id="sa-region" data-testid="region-picker" style={styles.select}
                value={region?.id || ''} onChange={(e) => { setRegionId(e.target.value || null); setCategoryId(null); }}>
                <option value="">Whole country only</option>
                {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </>
          ) : null}
          <label style={styles.label} htmlFor="sa-city">City or town (optional)</label>
          <input id="sa-city" data-testid="city-picker" style={styles.select} value={city}
            onChange={(e) => setCity(e.target.value)} list="sa-cities"
            placeholder="Type your city or town" autoComplete="off" />
          <datalist id="sa-cities">
            {citiesFor(region?.id).map((c) => <option key={c} value={c} />)}
          </datalist>
          <p style={styles.note} data-testid="place-summary">
            Showing help for <strong>{placeName}</strong> — {counts.total} program{counts.total === 1 ? '' : 's'} listed.
            {city.trim() ? ' City-run programs are not listed yet; country and province/state help below still applies where you live.' : ''}
          </p>
          {country.startingPointOnly ? (
            <p style={styles.note}>
              Programs for {country.name} are not listed here yet. {country.startHere}{' '}
              <a href={country.startHereUrl} target="_blank" rel="noopener noreferrer" style={styles.link}>
                Official starting point
              </a>
            </p>
          ) : (
            <>
              <p style={styles.note}>
                {country.startHere}{' '}
                <a href={country.startHereUrl} target="_blank" rel="noopener noreferrer" style={styles.link}>
                  Official starting point — {country.name}
                </a>
              </p>
              {region ? (
                <p style={styles.note}>
                  {region.startHere}{' '}
                  <a href={region.startHereUrl} target="_blank" rel="noopener noreferrer" style={styles.link}>
                    Official starting point — {region.name}
                  </a>
                </p>
              ) : null}
            </>
          )}
        </section>

        <section style={{ ...styles.card, ...wrapPlate('kind-plate') }} aria-label="What kind of help?">
          <h2 style={styles.h2}>What kind of help?</h2>
          <div style={styles.orbRow}>
            <Orb label="All" sub={counts.total} active={categoryId === null}
              testId="category-all" onClick={() => setCategoryId(null)} />
            {CATEGORIES.map((c) => (
              <Orb key={c.id} label={c.label} sub={counts.byCategory[c.id] || 0}
                active={categoryId === c.id} disabled={!counts.byCategory[c.id]}
                testId={`category-${c.id}`} onClick={() => setCategoryId(c.id)} />
            ))}
          </div>
          {categoryId ? <p style={styles.note}>{categoryById(categoryId)?.blurb}</p> : null}
          <label style={styles.label} htmlFor="sa-search">Search these programs</label>
          <input id="sa-search" data-testid="program-search" style={styles.select} value={query}
            onChange={(e) => setQuery(e.target.value)} placeholder="Try: rent, child, disability…" />
        </section>

        <section style={{ ...styles.card, ...wrapPlate('programs-plate') }}
          aria-label="Programs" data-testid="program-list">
          <h2 style={styles.h2}>
            {categoryId ? categoryById(categoryId)?.label : 'All programs'} — {placeName} ({visible.length})
          </h2>
          {visible.length === 0 ? (
            <p style={styles.note}>
              No program of this kind is listed for {placeName} yet. Try another kind of
              help, or use the official starting point above — it can point you to the right office.
            </p>
          ) : null}
          {visible.map((p) => {
            const thumbSrc = categoryImageSrc(p.category);
            const isSaved = saved.includes(p.id);
            return (
              <article key={p.id} style={styles.program} data-testid="program-card" data-program-id={p.id}>
                <div style={styles.programMedia}>
                  {thumbSrc ? (
                    <img src={thumbSrc} alt="" data-testid={`program-thumb-${p.category}`} style={styles.programThumb} />
                  ) : null}
                  <div style={styles.programMain}>
                    <h3 style={styles.h3}>{p.name}</h3>
                    <p style={styles.meta}>
                      {categoryById(p.category)?.label} · {p.level === 'region' ? region?.name : country.name} · {p.source}
                    </p>
                  </div>
                  <Orb label={isSaved ? 'Saved' : 'Save'} sub={isSaved ? '★' : '☆'}
                    active={isSaved} testId={`save-${p.id}`} onClick={() => toggleSaved(p.id)} />
                </div>
                <p style={styles.field}><strong>What it is: </strong>{p.what}</p>
                <p style={styles.field}><strong>Who it is for: </strong>{p.who}</p>
                <p style={styles.field}><strong>How to apply: </strong>{p.apply}</p>
                {p.note ? <p style={styles.field}>{p.note}</p> : null}
                <p style={styles.field}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" style={styles.link}>
                    Official page — {p.source}
                  </a>
                </p>
              </article>
            );
          })}
        </section>

        {savedPrograms.length > 0 ? (
          <section style={{ ...styles.card, ...wrapPlate('saved-plate') }} aria-label="Saved programs">
            <h2 style={styles.h2}>Your saved programs ({savedPrograms.length})</h2>
            <p style={styles.note}>
              Saved on this device only. Pick up to three to compare side by side.
            </p>
            {savedPrograms.map((p) => (
              <div key={p.id} style={styles.savedRow}>
                <span style={styles.savedName}>{p.name}</span>
                <Orb label={compare.includes(p.id) ? 'Comparing' : 'Compare'} sub="⇄"
                  active={compare.includes(p.id)} testId={`compare-${p.id}`}
                  onClick={() => toggleCompare(p.id)} />
                <Orb label="Remove" sub="✕" testId={`unsave-${p.id}`}
                  onClick={() => { toggleSaved(p.id); setCompare((s) => s.filter((x) => x !== p.id)); }} />
              </div>
            ))}
            {comparePrograms.length > 1 ? (
              <div data-testid="compare-table">
                {comparePrograms.map((p) => (
                  <article key={p.id} style={styles.program}>
                    <h3 style={styles.h3}>{p.name}</h3>
                    <p style={styles.field}><strong>What: </strong>{p.what}</p>
                    <p style={styles.field}><strong>Who: </strong>{p.who}</p>
                    <p style={styles.field}><strong>Apply: </strong>{p.apply}</p>
                    <p style={styles.field}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer" style={styles.link}>
                        Official page — {p.source}
                      </a>
                    </p>
                  </article>
                ))}
              </div>
            ) : null}
            <h3 style={styles.h3}>Before you apply</h3>
            {CHECKLIST.map((step, i) => {
              const key = `step-${i}`;
              return (
                <label key={key} style={styles.checkRow}>
                  <input type="checkbox" checked={!!checks[key]}
                    onChange={(e) => setChecks((s) => ({ ...s, [key]: e.target.checked }))} />
                  <span>{step}</span>
                </label>
              );
            })}
            <label style={styles.label} htmlFor="sa-reminder">Remind me on this day</label>
            <input id="sa-reminder" type="date" style={styles.select} value={reminder}
              onChange={(e) => setReminder(e.target.value)} />
            <div style={styles.orbRow}>
              <Orb label="Save reminder" sub="🔔" disabled={!reminder}
                testId="reminder-download" onClick={downloadReminder} />
            </div>
            <p style={styles.note}>
              The reminder is a calendar file for your phone. Nothing is sent anywhere.
            </p>
          </section>
        ) : null}

        {categoryId === null && emptyCategories.length > 0 && allHere.length > 0 ? (
          <section style={{ ...styles.card, ...wrapPlate('honest-plate') }} aria-label="Not listed here">
            <h2 style={styles.h2}>Not listed for {placeName} yet</h2>
            {emptyCategories.map((c) => (
              <p key={c.id} style={styles.note}>
                <strong>{c.label}:</strong> no program of this kind is listed for {placeName} yet.
                Check the official starting point above — help may exist under a different name,
                or through your city or town.
              </p>
            ))}
          </section>
        ) : null}

        <p style={styles.note}>
          More places and programs are added the same way — one jurisdiction at a
          time, from official sources only. Saved programs and your place stay on
          this device.
        </p>
      </div>
    </main>
  );
}

const styles = {
  page: { background: INDIGO_BG, position: 'relative', color: TEXT, minHeight: '100vh', padding: '16px 12px 140px', fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  bgImg: { position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0, opacity: 0.35, pointerEvents: 'none' },
  wrap: { position: 'relative', zIndex: 1, maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 },
  card: { backgroundColor: '#171730', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 },
  headerRow: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 },
  mark: {
    width: 52, height: 52, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 30, fontWeight: 900, color: '#201600',
    background: 'radial-gradient(circle at 35% 30%, #fff3c4, #ffd700 45%, #c9962e 75%, #8a5a14)',
    border: `2px solid ${GOLD_SOFT}`,
  },
  title: { margin: 0, fontSize: 30, lineHeight: 1.1, color: GOLD_SOFT },
  byline: { margin: '2px 0 0', color: MUTED, fontSize: 14 },
  h2: { margin: '0 0 10px', fontSize: 20, color: GOLD_SOFT },
  h3: { margin: '0 0 4px', fontSize: 16, color: TEXT },
  note: { margin: '0 0 12px', color: MUTED, fontSize: 14, lineHeight: 1.5 },
  meta: { margin: '0 0 10px', color: GOLD_SOFT, fontSize: 13, fontWeight: 600 },
  field: { margin: '0 0 8px', color: TEXT, fontSize: 14, lineHeight: 1.5, overflowWrap: 'break-word' },
  link: { color: GOLD_SOFT, fontWeight: 600 },
  label: { display: 'block', margin: '10px 0 6px', color: TEXT, fontSize: 14, fontWeight: 600 },
  select: {
    width: '100%', boxSizing: 'border-box', background: '#0d0d1f', color: TEXT,
    border: `1px solid ${LINE}`, borderRadius: 10, padding: '12px', fontSize: 16,
  },
  orbRow: { display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  orbWrap: {
    background: 'none', border: 'none', cursor: 'pointer', padding: 0,
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 76,
  },
  orb: {
    width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#0d0d1f', color: TEXT, border: `2px solid ${LINE}`,
    fontSize: 17, fontWeight: 700,
  },
  orbActive: { background: GOLD, color: '#201600', border: `2px solid ${GOLD_SOFT}` },
  orbDisabled: { color: '#6b6690', opacity: 0.55 },
  orbLabel: { color: MUTED, fontSize: 11, lineHeight: 1.25, textAlign: 'center', overflowWrap: 'break-word' },
  program: { borderTop: `1px solid ${LINE}`, padding: '14px 0 6px' },
  programMedia: { display: 'flex', gap: 10, alignItems: 'flex-start' },
  programMain: { flex: 1, minWidth: 0 },
  programThumb: { width: 72, height: 48, objectFit: 'cover', borderRadius: 8, flexShrink: 0 },
  savedRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: `1px solid ${LINE}` },
  savedName: { flex: 1, minWidth: 0, color: TEXT, fontSize: 15, fontWeight: 600, overflowWrap: 'break-word' },
  checkRow: { display: 'flex', gap: 10, alignItems: 'flex-start', color: TEXT, fontSize: 14, lineHeight: 1.5, padding: '6px 0' },
};
