// app/business-services/page.jsx — Omega Business Services.
//
// A directory of real business resources — grants, loans and financing,
// mentorship and advisory, registration and licensing, taxes, hiring
// help, and exporting and growth — for startups and for businesses
// that are already running, by jurisdiction. Canada first (federal +
// Alberta), then the United States (federal + states).
//
// Every entry links to its official source and says in plain words
// what it is, who it is for, and how to use it. Amounts and deadlines
// appear only when the official source states them. Nothing here is
// bought, and nothing is invented: a program that has ended is left
// out rather than listed as if it were live.
//
// Interactive layer (lib/business-services/interactive.js): a guided
// finder (step questions -> matched resources with reasons), a saved
// shortlist, side-by-side compare, per-resource eligibility checklists
// and a deadlines panel. Saved on this device and synced to your
// account when signed in (account-sync bundle, Dec 20). Deadline reminders are
// in-page plus a downloadable calendar (.ics) file per stated date;
// no notification permission is requested and no date is invented —
// resources with no stated date say so.
//
// Data lives in lib/business-services/resources.js (a static module).
// Laws: plain English, normal flow layout (no-overlap at 390px),
// tabular digits, expandable cards instead of a wall of text. The
// circle-orb law is for game screens — this utility uses normal
// buttons, with plain circle orbs for the finder step indicators.

'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  AUDIENCES,
  CATEGORIES,
  JURISDICTIONS,
  RESOURCES,
  categoryById,
  filterResources,
  jurisdictionById,
} from '@/lib/business-services/resources.js';
import {
  COMPARE_MAX,
  FINDER_QUESTIONS,
  buildICS,
  checklistProgress,
  compareResources,
  daysUntil,
  eligibilityChecklist,
  matchResources,
  pruneIds,
  sortedDeadlines,
  toggleChecklistItem,
  toggleCompare,
  toggleId,
} from '@/lib/business-services/interactive.js';
import { wrapBackground } from '@/lib/business-services/wraps.js';
import { loadAccountSync, saveAccountSync, mergeSuiteBundle } from '@/lib/account-sync.js';

// --- category graphics ---

// One 900x600 WebP per real business-services category, in
// public/images/business-services/<id>.webp, plus the page background
// at public/images/business-services/background.webp (1920x1080, very dark
// low-contrast gold nebula). Only the 7 real category ids have art:
// a resource whose category is null / unmapped renders NO image —
// never a wrong one, never a broken one.
const CATEGORY_IMAGE_IDS = new Set([
  'grants', 'loans', 'mentorship', 'registration', 'taxes', 'hiring', 'exporting',
]);
const BACKGROUND_IMAGE_SRC = '/images/business-services/background.webp';

function categoryImageSrc(id) {
  if (!id || typeof id !== 'string') return null;
  return CATEGORY_IMAGE_IDS.has(id) ? `/images/business-services/${id}.webp` : null;
}

const SHORTLIST_KEY = 'business-services-shortlist';
const COMPARE_KEY = 'business-services-compare';
const CHECKLIST_KEY = 'business-services-checklists';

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
const SYNC_BUNDLE_KEYS = [SHORTLIST_KEY, COMPARE_KEY, CHECKLIST_KEY];
let accountSyncReady = false;
function bundleSnapshot() {
  const bundle = {};
  for (const key of SYNC_BUNDLE_KEYS) {
    bundle[key] = loadJSON(key, key === CHECKLIST_KEY ? {} : []);
  }
  return bundle;
}
function pushSyncBundle() {
  if (accountSyncReady) saveAccountSync('business-services', bundleSnapshot());
}
async function loadSyncBundle(applyMerged) {
  accountSyncReady = false;
  const server = await loadAccountSync('business-services');
  if (server === null) return; // signed out / setup pending: device only
  const merged = mergeSuiteBundle(bundleSnapshot(), server);
  for (const key of SYNC_BUNDLE_KEYS) {
    try {
      window.localStorage.setItem(key, JSON.stringify(merged[key] ?? (key === CHECKLIST_KEY ? {} : [])));
    } catch { /* ignore */ }
  }
  applyMerged(merged);
  accountSyncReady = true;
  saveAccountSync('business-services', merged);
}


function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function BusinessServicesPage() {
  const [audience, setAudience] = useState('all');
  const [jurisdiction, setJurisdiction] = useState('all');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [shortlist, setShortlist] = useState([]);
  const [compare, setCompare] = useState([]);
  const [checklists, setChecklists] = useState({});
  const [compareFull, setCompareFull] = useState(false);
  const [today, setToday] = useState('');

  useEffect(() => {
    setShortlist(pruneIds(loadJSON(SHORTLIST_KEY, [])));
    setCompare(pruneIds(loadJSON(COMPARE_KEY, [])).slice(0, COMPARE_MAX));
    setChecklists(loadJSON(CHECKLIST_KEY, {}));
    setToday(todayISO());
    loadSyncBundle((merged) => {
      setShortlist(pruneIds(merged[SHORTLIST_KEY]));
      setCompare(pruneIds(merged[COMPARE_KEY]).slice(0, COMPARE_MAX));
      setChecklists(merged[CHECKLIST_KEY] && typeof merged[CHECKLIST_KEY] === 'object' ? merged[CHECKLIST_KEY] : {});
    });
  }, []);

  const shown = useMemo(
    () => filterResources({ audience, jurisdiction, category, query }),
    [audience, jurisdiction, category, query],
  );

  const audienceLabel = audience === 'all'
    ? 'startups and existing businesses'
    : audience === 'startup'
      ? 'startups'
      : 'existing businesses';
  const jurisdictionLabel = jurisdiction === 'all'
    ? 'everywhere we cover'
    : (jurisdictionById(jurisdiction) || {}).label || jurisdiction;
  const categoryLabel = category === 'all'
    ? 'every kind of help'
    : (categoryById(category) || {}).label || category;

  const toggleSave = (id) => {
    setShortlist((prev) => {
      const next = toggleId(prev, id);
      saveJSON(SHORTLIST_KEY, next);
      return next;
    });
  };
  const toggleComparePick = (id) => {
    setCompare((prev) => {
      const { list, full } = toggleCompare(prev, id);
      setCompareFull(full);
      saveJSON(COMPARE_KEY, list);
      return list;
    });
  };
  const toggleCheck = (resourceId, itemId) => {
    setChecklists((prev) => {
      const next = toggleChecklistItem(prev, resourceId, itemId);
      saveJSON(CHECKLIST_KEY, next);
      return next;
    });
  };

  const cardProps = {
    shortlist, compare, checklists,
    onToggleSave: toggleSave, onToggleCompare: toggleComparePick, onToggleCheck: toggleCheck,
  };
  const savedResources = shortlist
    .map((id) => RESOURCES.find((r) => r.id === id))
    .filter(Boolean);

  return (
    <main style={styles.page}>
      <img src={BACKGROUND_IMAGE_SRC} alt="" aria-hidden="true" data-testid="business-services-background" style={styles.bgImg} />
      <div style={styles.wrap}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.mark} aria-hidden="true">Ω</div>
          <div>
            <h1 style={styles.title}>Business Services</h1>
            <p style={styles.byline}>by Omega</p>
          </div>
          <p style={styles.sourceCount}>
            {RESOURCES.length} resources
          </p>
        </header>

        {/* What this is */}
        <section style={styles.card} aria-label="About this directory">
          <h2 style={styles.h2}>Grants, loans, mentors and the paperwork</h2>
          <p style={styles.note}>
            Real help for starting a business or growing one you already run:
            grants, loans and financing, free mentoring, registration and
            licensing, taxes, hiring help, and exporting. Every entry links
            to its official source — a government business portal, a grant
            program, or a recognised advisory body — and says in plain words
            what it is, who it is for, and how to use it.
          </p>
          <p style={styles.note}>
            Amounts and deadlines appear only when the official source states
            them, checked November 21, 2026. A program that has ended is left
            out on purpose — the Canada Digital Adoption Program, for example,
            closed March 31, 2025 and is not listed. Alberta runs no general
            startup grant: the money here is matched and targeted, so check
            each program’s terms.
          </p>
          <p style={styles.note}>
            Save anything that fits to your shortlist, compare up to {COMPARE_MAX} side
            by side, and tick off each program’s checklist as you read its
            official page. Saved on this device and synced to your account when signed in.
          </p>
        </section>

        <GuidedFinder {...cardProps} />

        {/* Filters + search */}
        <section style={styles.card} aria-label="Filter resources">
          <h2 style={styles.h2}>Find what fits</h2>
          <label style={styles.searchLabel} htmlFor="business-search">Search the directory</label>
          <input
            id="business-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try “mentor”, “export”, “register”…"
            data-testid="business-search"
            style={styles.search}
          />
          <fieldset style={styles.fieldset}>
            <legend style={styles.legend}>Who is it for?</legend>
            <div style={styles.chipRow}>
              <button
                key="all"
                type="button"
                data-testid="audience-all"
                onClick={() => setAudience('all')}
                aria-pressed={audience === 'all'}
                style={audience === 'all' ? styles.chipActive : styles.chip}
              >
                All businesses
              </button>
              {AUDIENCES.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  data-testid={`audience-${a.id}`}
                  onClick={() => setAudience(a.id)}
                  aria-pressed={audience === a.id}
                  style={audience === a.id ? styles.chipActive : styles.chip}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset style={styles.fieldset}>
            <legend style={styles.legend}>Where?</legend>
            <div style={styles.chipRow}>
              <button
                key="all"
                type="button"
                data-testid="jurisdiction-all"
                onClick={() => setJurisdiction('all')}
                aria-pressed={jurisdiction === 'all'}
                style={jurisdiction === 'all' ? styles.chipActive : styles.chip}
              >
                Everywhere
              </button>
              {JURISDICTIONS.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  data-testid={`jurisdiction-${j.id}`}
                  onClick={() => setJurisdiction(j.id)}
                  aria-pressed={jurisdiction === j.id}
                  style={jurisdiction === j.id ? styles.chipActive : styles.chip}
                >
                  {j.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset style={styles.fieldset}>
            <legend style={styles.legend}>What kind of help?</legend>
            <div style={styles.chipRow}>
              <button
                key="all"
                type="button"
                data-testid="category-all"
                onClick={() => setCategory('all')}
                aria-pressed={category === 'all'}
                style={category === 'all' ? styles.chipActive : styles.chip}
              >
                All kinds
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`category-${c.id}`}
                  onClick={() => setCategory(c.id)}
                  aria-pressed={category === c.id}
                  style={category === c.id ? styles.chipActive : styles.chip}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </fieldset>
          {(audience !== 'all' || jurisdiction !== 'all' || category !== 'all' || query) ? (
            <div style={styles.row}>
              <button type="button" onClick={() => { setAudience('all'); setJurisdiction('all'); setCategory('all'); setQuery(''); }} style={styles.buttonGhost}>
                Clear search and filters
              </button>
            </div>
          ) : null}
        </section>

        {/* Results */}
        <section style={styles.card} aria-label="Resources">
          <h2 style={styles.h2} data-testid="resource-count">
            {shown.length} of {RESOURCES.length} resources
          </h2>
          <p style={styles.note}>
            Showing {categoryLabel} for {audienceLabel} in {jurisdictionLabel}
            {query ? <> matching “{query}”</> : null}. Tap a card to open its
            details and checklist.
          </p>
          {shown.length === 0 ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-results') }} data-testid="empty-results">
              <p style={styles.note}>Nothing matches — try widening a filter or clearing the search.</p>
            </div>
          ) : null}
          <div data-testid="resource-list">
            {shown.map((r) => (
              <ResourceCard key={r.id} resource={r} {...cardProps} />
            ))}
          </div>
        </section>

        {/* Shortlist */}
        <section style={{ ...styles.card, ...wrapBackground('shortlist-panel') }} aria-label="Your shortlist">
          <h2 style={styles.h2} data-testid="shortlist-count">
            Your shortlist ({savedResources.length})
          </h2>
          {savedResources.length === 0 ? (
            <div style={{ ...styles.empty, ...wrapBackground('empty-shortlist') }} data-testid="empty-shortlist">
              <p style={styles.note}>
                Nothing saved yet. Tap “Save” on any resource and it will wait
                for you here. Saved on this device and synced to your account when signed in.
              </p>
            </div>
          ) : (
            <div data-testid="shortlist-list">
              {savedResources.map((r) => (
                <ResourceCard key={r.id} resource={r} {...cardProps} />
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

        <DeadlinesPanel today={today} />

        {/* Still to come */}
        <section style={styles.card} aria-label="Still to come">
          <h2 style={styles.h2}>Still to come</h2>
          <p style={styles.note}>
            More places are coming the same way: more Canadian provinces and
            territories, and more US states — Texas next. The U.S. Small
            Business Development Centers network (free one-to-one advising
            at nearly 1,000 local centers) belongs here too and will be
            added once its official link is confirmed.
          </p>
          <p style={styles.note}>
            Something wrong or out of date? Every link goes to the official
            source — that page is the authority, and this directory follows
            it.
          </p>
        </section>
      </div>
    </main>
  );
}

// --- guided finder -----------------------------------------------------------

function GuidedFinder(cardProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const matches = useMemo(
    () => (done ? matchResources(answers).slice(0, 8) : []),
    [done, answers],
  );
  const question = FINDER_QUESTIONS[step];

  const pick = (value) => {
    const next = { ...answers, [question.id]: value };
    setAnswers(next);
    if (step + 1 >= FINDER_QUESTIONS.length) setDone(true);
    else setStep(step + 1);
  };
  const restart = () => { setAnswers({}); setStep(0); setDone(false); };

  return (
    <section style={{ ...styles.card, ...wrapBackground('finder-hero') }} aria-label="Guided finder" data-testid="guided-finder">
      <h2 style={styles.h2}>Not sure where to start?</h2>
      <p style={styles.note}>
        Answer {FINDER_QUESTIONS.length} short questions and we will match you with
        the resources that fit — with the reason for each match.
      </p>
      <div style={styles.orbRow} aria-hidden="true">
        {FINDER_QUESTIONS.map((q, i) => (
          <span
            key={q.id}
            style={done || i < step ? styles.orbDone : i === step ? styles.orbActive : styles.orb}
          >
            {i + 1}
          </span>
        ))}
      </div>
      {!done && question ? (
        <div data-testid={`finder-step-${question.id}`}>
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
                style={answers[question.id] === o.value ? styles.chipActive : styles.chip}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div style={styles.row}>
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)} style={styles.buttonGhost}>Back</button>
            ) : null}
            {step > 0 ? (
              <button type="button" onClick={restart} style={styles.buttonGhost}>Start over</button>
            ) : null}
          </div>
        </div>
      ) : null}
      {done ? (
        <div data-testid="finder-results">
          <p style={styles.finderPrompt}>
            {matches.length} best matches for you
          </p>
          {matches.length === 0 ? (
            <p style={styles.note}>Nothing in the directory fits those answers yet — try “anywhere we cover”.</p>
          ) : matches.map(({ resource: r, reasons }) => (
            <div key={r.id}>
              <p style={styles.reasons} data-testid={`finder-reasons-${r.id}`}>
                {reasons.join(' ')}
              </p>
              <ResourceCard resource={r} {...cardProps} />
            </div>
          ))}
          <div style={styles.row}>
            <button type="button" onClick={restart} style={styles.buttonGhost}>Answer again</button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

// --- compare -----------------------------------------------------------------

function ComparePanel({ compare, onToggleCompare }) {
  const { resources, rows } = useMemo(() => compareResources(compare), [compare]);
  return (
    <section style={{ ...styles.card, ...wrapBackground('compare-panel') }} aria-label="Compare saved resources" data-testid="compare-panel">
      <h2 style={styles.h2}>Compare side by side ({resources.length} of {COMPARE_MAX})</h2>
      {resources.length < 2 ? (
        <p style={styles.note}>
          Tap “Compare” on two or three resources and they will line up here,
          field by field. Anything this directory does not state is marked
          “not stated” rather than guessed.
        </p>
      ) : (
        <div style={styles.tableScroll}>
          <table style={styles.table} data-testid="compare-table">
            <thead>
              <tr>
                <th style={styles.th} scope="col"> </th>
                {resources.map((r) => (
                  <th key={r.id} style={styles.th} scope="col">
                    {r.name}
                    <div style={styles.row}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer" style={styles.compareLink}>Official source</a>
                      <button type="button" onClick={() => onToggleCompare(r.id)} style={styles.miniGhost}>Remove</button>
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
                    <td key={resources[i].id} style={styles.td}>{v}</td>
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

// --- deadlines ---------------------------------------------------------------

function DeadlinesPanel({ today }) {
  const facts = useMemo(() => (today ? sortedDeadlines(today) : []), [today]);
  const downloadICS = (fact, resource) => {
    const blob = new Blob([buildICS(fact, resource)], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${resource.id}-${fact.date}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section style={{ ...styles.card, ...wrapBackground('deadline-panel') }} aria-label="Stated deadlines" data-testid="deadlines-panel">
      <h2 style={styles.h2}>Dates stated in this directory</h2>
      <p style={styles.note}>
        Only dates the official sources state (checked November 21, 2026) —
        most programs here state no deadline, and we do not invent one.
        Save any date to your own calendar with its calendar file; this
        page sends no notifications.
      </p>
      {facts.map((fact) => {
        const resource = RESOURCES.find((r) => r.id === fact.resourceId);
        if (!resource) return null;
        const days = daysUntil(fact, today);
        const when = fact.status === 'passed'
          ? `Passed ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`
          : fact.status === 'today'
            ? 'Today'
            : `In ${days} day${days === 1 ? '' : 's'}`;
        return (
          <article key={`${fact.resourceId}-${fact.date}`} style={styles.deadline} data-testid={`deadline-${fact.resourceId}-${fact.date}`}>
            <p style={styles.deadlineTop}>
              <span style={fact.status === 'passed' ? styles.badgePassed : styles.badgeSoon}>{when}</span>
              <strong style={styles.deadlineDate}>{fact.date}</strong>
              <span>{resource.name}</span>
            </p>
            <p style={styles.resourceLine}>{fact.label}</p>
            <div style={styles.row}>
              <button type="button" onClick={() => downloadICS(fact, resource)} style={styles.buttonGhost} data-testid={`ics-${fact.resourceId}-${fact.date}`}>
                Add to my calendar (.ics)
              </button>
              <a href={resource.url} target="_blank" rel="noopener noreferrer" style={styles.compareLink}>
                Official source: {resource.source}
              </a>
            </div>
          </article>
        );
      })}
    </section>
  );
}

// --- one resource card (expandable) ------------------------------------------

function ResourceCard({ resource: r, shortlist, compare, checklists, onToggleSave, onToggleCompare, onToggleCheck }) {
  const [open, setOpen] = useState(false);
  const category = categoryById(r.category);
  const jurisdiction = jurisdictionById(r.jurisdiction);
  const audienceText = r.audiences.length === 2
    ? 'Startups and existing businesses'
    : r.audiences[0] === 'startup'
      ? 'Startups'
      : 'Existing businesses';
  const thumbSrc = categoryImageSrc(r.category);
  const saved = shortlist.includes(r.id);
  const comparing = compare.includes(r.id);
  const progress = checklistProgress(checklists, r);
  return (
    <article style={styles.resource} data-testid={`resource-${r.id}`}>
      <div style={styles.resourceMedia}>
        {thumbSrc ? (
          <img src={thumbSrc} alt="" data-testid={`resource-thumb-${r.category}`} style={styles.resourceThumb} />
        ) : null}
        <div style={styles.resourceMain}>
          <div style={styles.resourceTop}>
            <h3 style={styles.resourceTitle}>{r.name}</h3>
          </div>
          <p style={styles.tags} data-testid={`resource-tags-${r.id}`}>
            <span style={styles.tag}>{category ? category.label : r.category}</span>
            {' '}
            <span style={styles.tag}>{jurisdiction ? jurisdiction.label : r.jurisdiction}</span>
            {' '}
            <span style={styles.tag}>{audienceText}</span>
          </p>
          <p style={styles.resourceLine}><strong>What it is: </strong>{r.what}</p>
          {r.amount ? <p style={styles.amount}>{r.amount}</p> : null}
          <div style={styles.row}>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              data-testid={`expand-${r.id}`}
              style={styles.buttonGhost}
            >
              {open ? 'Hide details' : 'Details and checklist'}
              {progress.done > 0 ? ` (${progress.done}/${progress.total} done)` : ''}
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(r.id)}
              aria-pressed={saved}
              data-testid={`save-${r.id}`}
              style={saved ? styles.chipActive : styles.chip}
            >
              {saved ? 'Saved ✓' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(r.id)}
              aria-pressed={comparing}
              data-testid={`compare-${r.id}`}
              style={comparing ? styles.chipActive : styles.chip}
            >
              {comparing ? 'Comparing ✓' : 'Compare'}
            </button>
          </div>
          {open ? (
            <div data-testid={`details-${r.id}`}>
              <p style={styles.resourceLine}><strong>Who it is for: </strong>{r.who}</p>
              <p style={styles.resourceLine}><strong>How to use it: </strong>{r.how}</p>
              {r.note ? <p style={styles.resNote}>{r.note}</p> : null}
              <div style={{ ...styles.checklist, ...wrapBackground('checklist-panel') }}>
                <p style={styles.checklistTitle}>
                  Before you apply — {progress.done} of {progress.total} checked
                  {progress.done === progress.total ? ' ✓' : ''}
                </p>
                <p style={styles.checklistNote}>
                  A reading checklist from this directory’s own words — the
                  official source decides eligibility, not this list.
                </p>
                {eligibilityChecklist(r).map((item) => {
                  const checked = Boolean(checklists[r.id] && checklists[r.id][item.id]);
                  return (
                    <label key={item.id} style={styles.checkRow}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCheck(r.id, item.id)}
                        data-testid={`check-${r.id}-${item.id}`}
                        style={styles.checkbox}
                      />
                      <span style={checked ? styles.checkDone : undefined}>{item.label}</span>
                    </label>
                  );
                })}
              </div>
              <div style={styles.row}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`official-source-${r.id}`}
                  style={styles.buttonPrimary}
                >
                  Official source
                </a>
                <span style={styles.sourceName}>Source: {r.source}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

// --- styles (gold / indigo Omega house family, plain flow layout) ----------
// Same palette as the Job Board (app/job-board/page.jsx): the two Omega
// directories read as one family.

const GOLD = '#d4a017';
const GOLD_SOFT = '#f5c542';
const INDIGO_BG = '#0d0d1f';
const INDIGO_CARD = '#171730';
const INDIGO_LINE = '#2c2c52';
const TEXT = '#f2f0ff';
const MUTED = '#b9b4d6';

const styles = {
  page: { background: INDIGO_BG, color: TEXT, minHeight: '100vh', padding: '16px 12px 48px', fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", position: 'relative', fontVariantNumeric: 'tabular-nums' },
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
  row: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 },
  buttonPrimary: {
    display: 'inline-block', background: `linear-gradient(180deg, ${GOLD_SOFT}, ${GOLD})`, color: '#201600',
    border: 'none', borderRadius: 10, padding: '11px 18px', fontSize: 15, fontWeight: 700,
    cursor: 'pointer', textDecoration: 'none', textAlign: 'center',
  },
  buttonGhost: {
    background: 'transparent', color: TEXT, border: `1px solid ${INDIGO_LINE}`,
    borderRadius: 10, padding: '10px 16px', fontSize: 15, fontWeight: 600, cursor: 'pointer',
  },
  miniGhost: {
    background: 'transparent', color: MUTED, border: `1px solid ${INDIGO_LINE}`,
    borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  },
  fieldset: { border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: 12, margin: '12px 0 0', minWidth: 0 },
  legend: { fontSize: 14, fontWeight: 600, padding: '0 6px' },
  chipRow: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: { background: '#0d0d1f', color: TEXT, border: `1px solid ${INDIGO_LINE}`, borderRadius: 999, padding: '9px 14px', fontSize: 14, cursor: 'pointer', maxWidth: '100%' },
  chipActive: { background: GOLD, color: '#201600', border: `1px solid ${GOLD_SOFT}`, borderRadius: 999, padding: '9px 14px', fontSize: 14, fontWeight: 700, cursor: 'pointer', maxWidth: '100%' },
  searchLabel: { display: 'block', fontSize: 14, fontWeight: 600, margin: '4px 0 6px' },
  search: {
    width: '100%', boxSizing: 'border-box', background: '#0d0d1f', color: TEXT,
    border: `1px solid ${INDIGO_LINE}`, borderRadius: 10, padding: '11px 14px', fontSize: 15,
  },
  orbRow: { display: 'flex', gap: 10, margin: '4px 0 12px' },
  orb: {
    width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `1px solid ${INDIGO_LINE}`, color: MUTED, fontSize: 14, fontWeight: 700, background: '#0d0d1f',
  },
  orbActive: {
    width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `2px solid ${GOLD_SOFT}`, color: '#201600', fontSize: 14, fontWeight: 800, background: GOLD,
  },
  orbDone: {
    width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `1px solid ${GOLD}`, color: GOLD_SOFT, fontSize: 14, fontWeight: 700, background: '#262640',
  },
  finderPrompt: { margin: '0 0 10px', fontSize: 16, fontWeight: 700, lineHeight: 1.4 },
  reasons: { margin: '14px 0 0', color: GOLD_SOFT, fontSize: 13, lineHeight: 1.5 },
  empty: { border: `1px dashed ${INDIGO_LINE}`, borderRadius: 10, padding: '14px 14px 2px', marginTop: 8 },
  resource: { borderTop: `1px solid ${INDIGO_LINE}`, padding: '14px 0 10px' },
  bgImg: { position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0, opacity: 0.35, pointerEvents: 'none' },
  resourceMedia: { display: 'flex', gap: 10, alignItems: 'flex-start' },
  resourceMain: { flex: 1, minWidth: 0 },
  resourceThumb: { width: 72, height: 48, objectFit: 'cover', borderRadius: 8, flexShrink: 0 },
  resourceTop: { display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'space-between' },
  resourceTitle: { margin: 0, fontSize: 16, lineHeight: 1.35, flex: 1, minWidth: 0 },
  tags: { margin: '6px 0 0', lineHeight: 1.9 },
  tag: { display: 'inline-block', background: '#262640', color: MUTED, borderRadius: 999, padding: '4px 10px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'top' },
  resourceLine: { margin: '6px 0 0', color: TEXT, fontSize: 14, lineHeight: 1.5, overflowWrap: 'break-word' },
  amount: { margin: '8px 0 0', color: GOLD_SOFT, fontSize: 14, fontWeight: 700, lineHeight: 1.45 },
  resNote: { margin: '8px 0 0', color: '#ffcf99', fontSize: 13, lineHeight: 1.45 },
  sourceName: { color: MUTED, fontSize: 13, lineHeight: 1.45 },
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
  compareLink: { color: GOLD_SOFT, fontSize: 13, fontWeight: 600 },
  deadline: { borderTop: `1px solid ${INDIGO_LINE}`, padding: '12px 0 6px' },
  deadlineTop: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', margin: 0, fontSize: 14, lineHeight: 1.4 },
  deadlineDate: { color: GOLD_SOFT },
  badgeSoon: { background: GOLD, color: '#201600', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' },
  badgePassed: { background: '#262640', color: MUTED, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' },
};
