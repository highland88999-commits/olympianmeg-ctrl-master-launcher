"use client";

// /journal — the Journal (Merlin, 2026-10-22): a per-user journal in
// the UTILITIES menu. Entries are stored in the user's own database
// rows via /api/journal and timestamped AUTOMATICALLY by the
// database — the page never invents a date. Default view: a
// horizontal carousel, newest -> oldest. Two toggle switches let the
// user flip the order (newest <-> oldest) and the layout
// (carousel <-> vertical list); both preferences persist on-device.
//
// CSS rule (Merlin): no overlapping — every region is plain flex/grid
// flow with gaps; cards have fixed shrink-0 widths in the carousel
// and min-w-0 text runs, so nothing can collide at 390px or 1280px.
//
// Honest states: signed-out and setup-pending (until
// supabase/journal.sql gets Merlin's green light) are shown plainly;
// entries are never fake-saved.
//
// Parchment chronicle (Dec 17): covers, parchment tones, fonts,
// page layouts, stickers/wraps — all customizable and persisted on
// this device. Mood, weather, tags, photo and stickers sync to your
// account when signed in; this device keeps a copy (Dec 20 — account
// columns in supabase/journal-meta-columns.sql; until that SQL runs
// the API answers metaStored:false and the device copy carries them).
// Export carries everything. Streak calendar, daily prompt, search
// across tags/mood/weather, circle orbs for every action, subtitle
// kept clear of the master portal.
//
// Unified Dec 26 2026: Omega Mind was a duplicate journal, so it
// is deleted and its one unique surface — the thought lattice and
// local simulated dream — lives here. Thinking saves nothing by
// itself; "Use in entry" feeds this page's one composer, and any
// legacy device thoughts can be moved into the account journal.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import JournalEntryCard from "@/components/journal/JournalEntryCard";
import JournalOrb from "@/components/journal/JournalOrb";
import ThoughtLattice from "@/components/journal/ThoughtLattice";
import ToggleSwitch from "@/components/journal/ToggleSwitch";
import { normalizeLayout, normalizeOrder } from "@/lib/journal/entries";
import {
  COVERS, PARCHMENT_TONES, JOURNAL_FONTS, PAGE_LAYOUTS, STICKERS,
  MOODS, WEATHERS, promptOfDay, normalizeCustom, coverOf, toneOf,
  fontOf, normalizeMeta, parseTags, filterEntries, streakCalendar,
  exportMarkdown, exportJson,
} from "@/lib/journal/chronicle";
import { wrapBackground } from "@/lib/journal/wraps";
import {
  LEGACY_THOUGHT_KEY, parseLegacyThoughts, legacyThoughtEntry,
} from "@/lib/journal/lattice";

const PREFS_KEY = "olympus:journal:prefs:v1";
const CUSTOM_KEY = "olympus:journal:custom:v1";
const META_KEY = "olympus:journal:meta:v1";

function loadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function saveJson(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

const Orb = JournalOrb;

async function getToken() {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
}

function loadPrefs() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PREFS_KEY) || "{}");
    return { order: normalizeOrder(raw.order), layout: normalizeLayout(raw.layout) };
  } catch {
    return { order: "desc", layout: "horizontal" };
  }
}

function savePrefs(prefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* storage blocked — preferences still apply for this visit */
  }
}

export default function JournalPage() {
  // phase: loading | signed-out | setup | error | ready
  const [phase, setPhase] = useState("loading");
  const [entries, setEntries] = useState([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [order, setOrder] = useState("desc");
  const [layout, setLayout] = useState("horizontal");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [custom, setCustom] = useState(() => normalizeCustom({}));
  const [metaById, setMetaById] = useState({});
  const [showCustomize, setShowCustomize] = useState(false);
  const [showLattice, setShowLattice] = useState(false);
  const [legacyThoughts, setLegacyThoughts] = useState([]);
  const [draftMood, setDraftMood] = useState(null);
  const [draftWeather, setDraftWeather] = useState(null);
  const [draftTags, setDraftTags] = useState("");
  const [draftPhoto, setDraftPhoto] = useState(null);
  const [draftStickers, setDraftStickers] = useState([]);
  const scrollerRef = useRef(null);

  // Hydrate the two view preferences (order + layout) from this device.
  useEffect(() => {
    const prefs = loadPrefs();
    setOrder(prefs.order);
    setLayout(prefs.layout);
    setCustom(normalizeCustom(loadJson(CUSTOM_KEY, {})));
    setMetaById(loadJson(META_KEY, {}));
    // Thoughts filed in the deleted duplicate stay discoverable:
    // load them for migration and open the lattice when any exist.
    try {
      const legacy = parseLegacyThoughts(
        window.localStorage.getItem(LEGACY_THOUGHT_KEY));
      setLegacyThoughts(legacy);
      if (legacy.length) setShowLattice(true);
    } catch { /* storage blocked — account journal still works */ }
  }, []);

  const updateCustom = useCallback((patch) => {
    setCustom((prev) => {
      const next = normalizeCustom({ ...prev, ...patch });
      saveJson(CUSTOM_KEY, next);
      return next;
    });
  }, []);

  const saveMeta = useCallback((entryId, meta) => {
    setMetaById((prev) => {
      const next = { ...prev, [entryId]: normalizeMeta(meta) };
      saveJson(META_KEY, next);
      return next;
    });
  }, []);

  // Search is server-side; debounce keystrokes before asking.
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const loadEntries = useCallback(
    async (q = debouncedQuery, ord = order) => {
      const token = await getToken();
      if (!token) {
        setPhase("signed-out");
        setEntries([]);
        return;
      }
      try {
        const res = await fetch(
          `/api/journal?q=${encodeURIComponent(q)}&order=${ord}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json().catch(() => null);
        if (res.status === 401) {
          setPhase("signed-out");
          return;
        }
        if (data && data.setupRequired) {
          setPhase("setup");
          return;
        }
        if (!res.ok || !data || !data.ok) {
          setPhase("error");
          setNotice((data && data.error) || "Your journal could not be loaded.");
          return;
        }
        const loaded = Array.isArray(data.entries) ? data.entries : [];
        setEntries(loaded);
        // Account meta merges over the device copy, field by field:
        // a non-empty account field wins; an empty one keeps the
        // device value, so meta written before the account columns
        // existed is never wiped before its next edit syncs it up.
        if (data.metaStored) {
          setMetaById((prev) => {
            const next = { ...prev };
            for (const entry of loaded) {
              if (!entry || !entry.id) continue;
              const device = normalizeMeta(prev[entry.id] || {});
              next[entry.id] = normalizeMeta({
                mood: entry.mood || device.mood,
                weather: entry.weather || device.weather,
                tags: Array.isArray(entry.tags) && entry.tags.length ? entry.tags : device.tags,
                photo: entry.photo || device.photo,
                stickers: Array.isArray(entry.stickers) && entry.stickers.length ? entry.stickers : device.stickers,
              });
            }
            saveJson(META_KEY, next);
            return next;
          });
        }
        setActiveIndex(0);
        setPhase("ready");
      } catch {
        setPhase("error");
        setNotice("Your journal could not be loaded.");
      }
    },
    [debouncedQuery, order]
  );

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  async function authedFetch(path, init) {
    const token = await getToken();
    if (!token) {
      setPhase("signed-out");
      return null;
    }
    return fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async function createEntry({ title: entryTitle, body: entryBody, meta }) {
    const res = await authedFetch("/api/journal", {
      method: "POST",
      body: JSON.stringify({ title: entryTitle || null, body: entryBody, meta }),
    });
    const data = res ? await res.json().catch(() => null) : null;
    if (data && data.setupRequired) {
      setPhase("setup");
      return null;
    }
    if (!res || !res.ok || !data || !data.ok) {
      setNotice((data && data.error) || "That entry could not be saved.");
      return null;
    }
    if (data.entry && data.entry.id) {
      // Device copy either way: the fallback when metaStored is
      // false (account columns not landed yet), a mirror when true.
      saveMeta(data.entry.id, meta);
      if (data.metaStored === false) {
        setNotice("Entry saved. Mood, weather, tags, photo and stickers are kept on this device until account sync setup finishes.");
      }
    }
    return data;
  }

  async function handleCreate() {
    if (busy || !body.trim()) return;
    setBusy(true);
    setNotice("");
    try {
      const meta = {
        mood: draftMood, weather: draftWeather, tags: parseTags(draftTags),
        photo: draftPhoto, stickers: draftStickers,
      };
      const data = await createEntry({ title: title.trim(), body, meta });
      if (!data) return;
      setTitle("");
      setBody("");
      setDraftMood(null);
      setDraftWeather(null);
      setDraftTags("");
      setDraftPhoto(null);
      setDraftStickers([]);
      setQuery("");
      setDebouncedQuery("");
      await loadEntries("", order);
    } finally {
      setBusy(false);
    }
  }

  function useLatticeThought(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    setBody((prev) => (prev.trim() ? `${prev.trim()}\n\n${clean}` : clean));
    setNotice(phase === "ready"
      ? "Thought placed in the entry box below — add the entry when ready."
      : "Thought placed in the entry box. Sign in to save it in your journal.");
  }

  function forgetLegacyThought(id) {
    setLegacyThoughts((prev) => {
      const next = prev.filter((thought) => thought.id !== id);
      try {
        if (next.length) {
          window.localStorage.setItem(LEGACY_THOUGHT_KEY, JSON.stringify(next));
        } else {
          window.localStorage.removeItem(LEGACY_THOUGHT_KEY);
        }
      } catch { /* storage blocked — list still updates for this visit */ }
      return next;
    });
  }

  async function importLegacyThought(thought) {
    if (busy || phase !== "ready" || !thought) return;
    setBusy(true);
    setNotice("");
    try {
      const entry = legacyThoughtEntry(thought);
      const data = await createEntry({
        title: entry.title,
        body: entry.body,
        meta: normalizeMeta({ tags: ["thought-lattice"] }),
      });
      if (!data) return;
      // Only forget the device copy after the account save lands.
      forgetLegacyThought(thought.id);
      setNotice("Thought moved into your account journal.");
      await loadEntries("", order);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id, draft) {
    setBusy(true);
    setNotice("");
    try {
      const meta = normalizeMeta(draft.meta || metaById[id] || {});
      const res = await authedFetch("/api/journal", {
        method: "PATCH",
        body: JSON.stringify({ id, title: draft.title, body: draft.body, meta }),
      });
      const data = res ? await res.json().catch(() => null) : null;
      if (data && data.setupRequired) {
        setPhase("setup");
        return false;
      }
      if (!res || !res.ok || !data || !data.ok) {
        setNotice((data && data.error) || "That edit could not be saved.");
        return false;
      }
      saveMeta(id, meta);
      if (data.metaStored === false) {
        setNotice("Edit saved. Mood, weather, tags, photo and stickers are kept on this device until account sync setup finishes.");
      }
      await loadEntries();
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    setBusy(true);
    setNotice("");
    try {
      const res = await authedFetch(`/api/journal?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = res ? await res.json().catch(() => null) : null;
      if (data && data.setupRequired) {
        setPhase("setup");
        return;
      }
      if (!res || !res.ok || !data || !data.ok) {
        setNotice((data && data.error) || "That entry could not be deleted.");
        return;
      }
      setMetaById((prev) => {
        const next = { ...prev };
        delete next[id];
        saveJson(META_KEY, next);
        return next;
      });
      await loadEntries();
    } finally {
      setBusy(false);
    }
  }

  function changeOrder(showOldestFirst) {
    const next = showOldestFirst ? "asc" : "desc";
    setOrder(next);
    savePrefs({ order: next, layout });
  }

  function changeLayout(showVertical) {
    const next = showVertical ? "vertical" : "horizontal";
    setLayout(next);
    savePrefs({ order, layout: next });
  }

  function cardStep() {
    const el = scrollerRef.current;
    if (!el || !el.firstElementChild) return 336;
    return el.firstElementChild.offsetWidth + 16; // card width + gap-4
  }

  function scrollByCard(dir) {
    const el = scrollerRef.current;
    if (el) el.scrollBy({ left: dir * cardStep(), behavior: "smooth" });
  }

  function scrollToIndex(i) {
    const el = scrollerRef.current;
    if (el) el.scrollTo({ left: i * cardStep(), behavior: "smooth" });
  }

  function handleScrollerScroll() {
    const el = scrollerRef.current;
    if (!el || entries.length === 0) return;
    const idx = Math.round(el.scrollLeft / cardStep());
    setActiveIndex(Math.max(0, Math.min(entries.length - 1, idx)));
  }

  const searching = debouncedQuery.length > 0;
  const cover = coverOf(custom);
  const tone = toneOf(custom);
  const font = fontOf(custom);
  const visibleEntries = filterEntries(entries, metaById, debouncedQuery);
  const streak = streakCalendar(entries);
  const todayPrompt = promptOfDay();

  function downloadExport(kind) {
    const text = kind === "json"
      ? exportJson(entries, metaById, custom)
      : exportMarkdown(entries, metaById, custom);
    const blob = new Blob([text], { type: kind === "json" ? "application/json" : "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = kind === "json" ? "olympus-journal.json" : "olympus-journal.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function onPhotoPick(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 800 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        setDraftPhoto(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  const cardProps = (entry) => ({
    entry,
    meta: normalizeMeta(metaById[entry.id] || {}),
    tone,
    fontFamily: font.family,
    pageLayout: custom.pageLayout,
    coverStickers: custom.stickers,
    onSave: handleSaveEdit,
    onDelete: handleDelete,
    busy,
  });

  return (
    <main className="min-h-[100dvh] text-slate-100" style={{ background: cover.base, fontFamily: font.family }}>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6">
        <header
          className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border p-5"
          style={{ ...wrapBackground(`cover-${custom.cover}`), borderColor: cover.accent, paddingRight: 104 }}
          data-testid="journal-cover"
        >
          <Orb label="Hub" glyph="⌂" href="/" ariaLabel="Back to the hub" accent={cover.accent} />
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight" style={{ color: cover.accent }}>📓 Journal</h1>
            <p className="text-sm" style={{ color: cover.ink, maxWidth: 420 }}>
              Your parchment chronicle and thought lattice — entries kept
              in your account, timestamped automatically.
            </p>
          </div>
          <Orb label="Lattice" glyph="∿" active={showLattice} onClick={() => setShowLattice(!showLattice)} testId="journal-lattice-toggle" accent={cover.accent} />
          <Orb label="Customize" glyph="✎" active={showCustomize} onClick={() => setShowCustomize(!showCustomize)} testId="journal-customize" accent={cover.accent} />
          <Orb label="Export" glyph="⇩" onClick={() => downloadExport("md")} testId="journal-export" ariaLabel="Export journal as Markdown" accent={cover.accent} />
          <Orb label="Export JSON" glyph="{}" onClick={() => downloadExport("json")} testId="journal-export-json" ariaLabel="Export journal as JSON" accent={cover.accent} />
        </header>

        {showCustomize && (
          <section key="customize" aria-label="Customize your journal" data-testid="journal-customize-panel"
            className="flex flex-col gap-4 rounded-2xl border p-5"
            style={{ ...wrapBackground("sticker-sheet"), borderColor: cover.accent }}>
            <h2 className="text-lg font-semibold" style={{ color: cover.accent }}>Make it yours</h2>
            <p className="text-sm text-slate-300">
              Cover, parchment, font, layout and stickers — saved on this
              device and applied at once.
            </p>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Cover</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {COVERS.map((c) => (
                  <Orb key={c.id} label={c.label} glyph="Ω" active={custom.cover === c.id}
                    onClick={() => updateCustom({ cover: c.id })} testId={`cover-${c.id}`} accent={c.accent} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Parchment tone</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {PARCHMENT_TONES.map((t) => (
                  <Orb key={t.id} label={t.label} glyph="▤" active={custom.tone === t.id}
                    onClick={() => updateCustom({ tone: t.id })} testId={`tone-${t.id}`} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Font</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {JOURNAL_FONTS.map((f) => (
                  <Orb key={f.id} label={f.label} glyph="Aa" active={custom.font === f.id}
                    onClick={() => updateCustom({ font: f.id })} testId={`font-${f.id}`} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Page layout</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {PAGE_LAYOUTS.map((l) => (
                  <Orb key={l.id} label={l.label} glyph="▦" active={custom.pageLayout === l.id}
                    onClick={() => updateCustom({ pageLayout: l.id })} testId={`page-layout-${l.id}`} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Cover stickers / wraps</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {STICKERS.map((st) => (
                  <Orb key={st.id} label={st.label} glyph={st.glyph} active={custom.stickers.includes(st.id)}
                    onClick={() => updateCustom({
                      stickers: custom.stickers.includes(st.id)
                        ? custom.stickers.filter((x) => x !== st.id)
                        : [...custom.stickers, st.id],
                    })} testId={`sticker-${st.id}`} />
                ))}
              </div>
            </div>
          </section>
        )}

        {showLattice && (
          <ThoughtLattice
            legacyThoughts={legacyThoughts}
            canImport={phase === "ready"}
            busy={busy}
            onUseThought={useLatticeThought}
            onImportLegacy={importLegacyThought}
            onForgetLegacy={forgetLegacyThought}
          />
        )}

        {notice && phase !== "ready" && phase !== "error" && (
          <p className="rounded-lg border border-sky-300/30 bg-sky-400/10 px-3 py-2 text-sm text-sky-100">
            {notice}
          </p>
        )}

        {phase === "loading" && (
          <p className="text-sm text-slate-400">Loading your journal…</p>
        )}

        {phase === "signed-out" && (
          <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-lg font-semibold">Sign in to keep your journal</h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Journal entries live in your own account — timestamped by the
              database the moment you write them, and visible only to you.
              Sign in from the hub, then come back here.
            </p>
            <div className="flex flex-wrap gap-3">
              <Orb label="Hub" glyph="⌂" href="/" ariaLabel="Back to the hub" />
            </div>
          </section>
        )}

        {phase === "setup" && (
          <section className="flex flex-col gap-3 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-6">
            <h2 className="text-lg font-semibold text-amber-200">
              Database setup pending
            </h2>
            <p className="text-sm leading-relaxed text-amber-100/90">
              The <span className="font-mono">journal_entries</span> table has
              not landed yet, so entries cannot be saved. Nothing is written
              anywhere until setup completes — the journal switches on the
              moment the table exists.
            </p>
          </section>
        )}

        {phase === "error" && (
          <section className="flex flex-col gap-3 rounded-2xl border border-red-400/30 bg-red-500/10 p-6">
            <p className="text-sm text-red-200">
              {notice || "Your journal could not be loaded."}
            </p>
            <div className="flex flex-wrap gap-3">
              <Orb label="Try again" glyph="↺" onClick={() => loadEntries()} />
            </div>
          </section>
        )}

        {phase === "ready" && (
          <>
            <section
              aria-label="Write a new entry"
              className="flex flex-col gap-3 rounded-2xl border p-5"
              style={{ ...wrapBackground("parchment-classic", "rgba(243,229,195,0.88)"), borderColor: tone.edge, color: tone.ink }}
            >
              <div className="flex flex-wrap items-center gap-3" data-testid="journal-prompt">
                <p className="min-w-0 flex-1 text-sm italic">Prompt of the day: {todayPrompt}</p>
                <Orb label="Use prompt" glyph="✎" onClick={() => setBody((b) => (b.trim() ? b : `${todayPrompt}

`))} testId="journal-use-prompt" />
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (optional)"
                maxLength={200}
                className="w-full min-w-0 rounded-lg border border-white/15 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              />
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Dear journal…"
                rows={4}
                className="w-full min-w-0 resize-y rounded-lg border border-white/15 bg-slate-900/70 px-3 py-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Mood</p>
                <div className="flex flex-wrap gap-3 pt-2">
                  {MOODS.map((m) => (
                    <Orb key={m.id} label={m.label} glyph={m.glyph} active={draftMood === m.id}
                      onClick={() => setDraftMood(draftMood === m.id ? null : m.id)} testId={`mood-${m.id}`} />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Weather</p>
                <div className="flex flex-wrap gap-3 pt-2">
                  {WEATHERS.map((w) => (
                    <Orb key={w.id} label={w.label} glyph={w.glyph} active={draftWeather === w.id}
                      onClick={() => setDraftWeather(draftWeather === w.id ? null : w.id)} testId={`weather-${w.id}`} />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Stickers for this entry</p>
                <div className="flex flex-wrap gap-3 pt-2">
                  {STICKERS.map((st) => (
                    <Orb key={st.id} label={st.label} glyph={st.glyph} active={draftStickers.includes(st.id)}
                      onClick={() => setDraftStickers(draftStickers.includes(st.id)
                        ? draftStickers.filter((x) => x !== st.id)
                        : [...draftStickers, st.id])} testId={`entry-sticker-${st.id}`} />
                  ))}
                </div>
              </div>
              <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
                Tags (comma separated)
                <input
                  type="text"
                  value={draftTags}
                  onChange={(e) => setDraftTags(e.target.value)}
                  placeholder="e.g. family, work, olympus"
                  data-testid="journal-tags"
                  className="w-full min-w-0 rounded-lg border border-black/20 bg-white/60 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
                Photo
                <input
                  type="file"
                  accept="image/*"
                  data-testid="journal-photo"
                  onChange={(e) => onPhotoPick(e.target.files && e.target.files[0])}
                  className="w-full min-w-0 text-sm"
                />
              </label>
              {draftPhoto ? (
                <img src={draftPhoto} alt="Photo for this entry" className="max-h-48 w-auto rounded-xl object-cover" />
              ) : null}
              <div className="flex flex-wrap items-center gap-3">
                <Orb label={busy ? "Saving…" : "Add entry"} glyph="✎" onClick={handleCreate}
                  disabled={busy || !body.trim()} testId="journal-add" />
                <span className="text-xs opacity-70">
                  Date and time stamp automatically. Mood, weather, tags, photo and stickers sync to your account when signed in; this device keeps a copy.
                </span>
              </div>
            </section>

            <section
              aria-label="Journal controls"
              className="flex flex-wrap items-center gap-x-8 gap-y-4"
            >
              <label className="flex min-w-[220px] flex-1 items-center gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Search
                </span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search your entries…"
                  className="w-full min-w-0 rounded-lg border border-white/15 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                />
              </label>
              <ToggleSwitch
                label="Order"
                offLabel="Newest first"
                onLabel="Oldest first"
                checked={order === "asc"}
                onToggle={changeOrder}
              />
              <ToggleSwitch
                label="Layout"
                offLabel="Carousel"
                onLabel="List"
                checked={layout === "vertical"}
                onToggle={changeLayout}
              />
            </section>

            <section aria-label="Streak calendar" data-testid="journal-streak"
              className="flex flex-col gap-3 rounded-2xl border p-5"
              style={{ ...wrapBackground("streak-calendar"), borderColor: cover.accent }}>
              <h2 className="text-lg font-semibold" style={{ color: cover.accent }}>
                {streak.monthLabel} — {streak.streak} day streak
              </h2>
              <p className="text-sm text-slate-300">
                Longest streak {streak.longest} days · {streak.totalDays} days written in all.
              </p>
              <div className="grid grid-cols-7 gap-1.5" aria-label="Days with entries this month">
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                  <span key={i} className="text-center text-[11px] font-semibold text-slate-400">{d}</span>
                ))}
                {streak.cells.map((cell, i) => (
                  <span key={i}
                    className="flex aspect-square items-center justify-center rounded-full text-xs"
                    style={{
                      background: cell && cell.hasEntry ? cover.accent : "rgba(255,255,255,0.06)",
                      color: cell && cell.hasEntry ? "#201600" : "#94a3b8",
                      fontWeight: cell && cell.isToday ? 900 : 400,
                      outline: cell && cell.isToday ? `2px solid ${cover.accent}` : "none",
                    }}>
                    {cell ? cell.day : ""}
                  </span>
                ))}
              </div>
            </section>

            {notice && (
              <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {notice}
              </p>
            )}

            {visibleEntries.length === 0 && (
              <section className="flex flex-col gap-2 rounded-2xl border border-dashed border-white/15 p-8 text-center">
                <p className="text-base font-medium text-slate-200">
                  {searching ? "No entries match your search" : "Your journal is empty"}
                </p>
                <p className="text-sm text-slate-400">
                  {searching
                    ? "Try different words, or clear the search to see everything."
                    : "Write your first entry above — it will be stamped with today's date and time."}
                </p>
              </section>
            )}

            {visibleEntries.length > 0 && layout === "horizontal" && (
              <section aria-label="Entries carousel" className="flex flex-col gap-3">
                <div
                  ref={scrollerRef}
                  onScroll={handleScrollerScroll}
                  className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
                >
                  {visibleEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="w-[86%] shrink-0 snap-center sm:w-[380px]"
                    >
                      <JournalEntryCard {...cardProps(entry)} />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="flex gap-3">
                    <Orb label="Prev" glyph="←" onClick={() => scrollByCard(-1)} ariaLabel="Previous entry" />
                    <Orb label="Next" glyph="→" onClick={() => scrollByCard(1)} ariaLabel="Next entry" />
                  </div>
                  <span className="text-xs text-slate-400">
                    Entry {activeIndex + 1} of {visibleEntries.length}
                  </span>
                  {visibleEntries.length <= 30 && (
                    <div className="flex flex-wrap gap-1.5">
                      {visibleEntries.map((entry, i) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => scrollToIndex(i)}
                          aria-label={`Go to entry ${i + 1}`}
                          className={`h-2.5 w-2.5 rounded-full transition ${
                            i === activeIndex ? "bg-sky-300" : "bg-white/25 hover:bg-white/50"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {visibleEntries.length > 0 && layout === "vertical" && (
              <section aria-label="Entries list" className="flex flex-col gap-4">
                {visibleEntries.map((entry) => (
                  <JournalEntryCard key={entry.id} {...cardProps(entry)} />
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
