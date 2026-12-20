"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import AchievementBanner from "@/components/achievements/AchievementBanner";
import { parseIcs, mergeImported, removeSource, buildIcs } from "@/lib/calendar/ics";
import {
  COUNTRIES, CA_REGIONS, holidaysByDate, dedupeHolidaysAgainst,
} from "@/lib/calendar/holidays";
import {
  REMINDER_CHOICES, sanitizeTasksMap, sortTasks, hourlyTimeline,
  dueReminders, plannerProgress,
} from "@/lib/calendar/planner";
import {
  PROVIDERS, providerById, normalizeIcsUrl, guessProvider,
  sanitizeCalendarPrefs, defaultCalendarPrefs,
} from "@/lib/calendar/prefs";
import { CALENDAR_BACKGROUNDS, backgroundById } from "@/lib/calendar/backgrounds";
import { loadAccountSync, saveAccountSync, mergeCalendarBundle } from "@/lib/account-sync";

/**
 * Calendar — month / day / daily-planner, one active view at a time.
 *
 * Ghost double-text fix (Dec 17): the old page stacked translucent
 * (rgba + backdrop-blur) cards over a moving video, so text from the
 * layer beneath bled through during month/day changes. Now exactly one
 * view renders (keyed remount on switch), every panel is fully opaque,
 * and there are no opacity transitions to stack.
 *
 * Data honesty:
 * - Events + planner tasks + prefs: saved on this device and synced
 *   to your account when signed in (account-sync `calendar` bundle,
 *   Dec 20 — a newer server stamp wins whole, otherwise events/tasks
 *   union by id; the device copy is always kept).
 * - Sync sources + holiday/background prefs also ride account
 *   preferences (/api/ui-state `calendar` key) when signed in.
 * - A custom background upload stays on this device (IndexedDB blob,
 *   not part of the sync bundle).
 * - Google/Apple/Outlook sync is subscribe-by-URL (.ics), one-way
 *   read-only. No OAuth is claimed or faked.
 * - Reminders fire in-page while open + VALARM in .ics exports.
 */

const VIDEO_SRC = "/videos/calendar-bg.mp4";
const FALLBACK_BG =
  "linear-gradient(160deg, #0b1526 0%, #16294a 45%, #0b1526 100%), radial-gradient(ellipse at 50% 0%, rgba(129,140,248,0.14), transparent 55%)";
const SCRIM =
  "linear-gradient(180deg, rgba(4,8,18,0.62) 0%, rgba(4,8,18,0.55) 50%, rgba(4,8,18,0.72) 100%)";
const DB_NAME = "olympus-calendar";
const DB_STORE = "backgrounds";
const PANEL_BG = "#0b1329"; // opaque — nothing bleeds through

const eventsKey = (uid) => `olympus:calendar:${uid || "guest"}`;
const tasksKey = (uid) => `olympus:calendar:tasks:${uid || "guest"}`;
const prefsKey = (uid) => `olympus:calendar:prefs:${uid || "guest"}`;
const sourcesKey = (uid) => `olympus:calendar:sources:${uid || "guest"}`;
const createdCountKey = (uid) => `olympus:calendar:created-count:${uid || "guest"}`;
const syncStampKey = (uid) => `olympus:calendar:sync-stamp:${uid || "guest"}`;

function loadJson(key, fallback) {
  try {
    const v = JSON.parse(window.localStorage.getItem(key) || "null");
    return v === null ? fallback : v;
  } catch { return fallback; }
}
function saveJson(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* full/blocked */ }
}
function newId(prefix) {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
function dayKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function keyParts(key) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m: m - 1, d };
}
function shiftKey(key, days) {
  const { y, m, d } = keyParts(key);
  const dt = new Date(y, m, d + days);
  return dayKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}
function monthCells(year, month) {
  const startDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const cells = [];
  const pm = month === 0 ? 11 : month - 1;
  const py = month === 0 ? year - 1 : year;
  for (let i = startDay - 1; i >= 0; i--) cells.push({ y: py, m: pm, d: daysInPrev - i, other: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ y: year, m: month, d, other: false });
  const nm = month === 11 ? 0 : month + 1;
  const ny = month === 11 ? year + 1 : year;
  let t = 1;
  while (cells.length % 7 !== 0) cells.push({ y: ny, m: nm, d: t++, other: true });
  return cells;
}
function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h)) return t;
  const ampm = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${ampm}`;
}
function fmtLong(key) {
  const { y, m, d } = keyParts(key);
  return new Date(y, m, d).toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
}

// --- IndexedDB custom background (existing pattern, kept) ------------------
function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB unavailable")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}
async function readUpload(uid) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readonly");
    const req = tx.objectStore(DB_STORE).get(uid || "guest");
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error("read failed"));
    tx.oncomplete = () => db.close();
  });
}
async function writeUpload(uid, blob, mimeType) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).put({ blob, mimeType }, uid || "guest");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error || new Error("write failed"));
  });
}
async function deleteUpload(uid) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).delete(uid || "guest");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error || new Error("delete failed"));
  });
}

// --- styles -----------------------------------------------------------------
const shell = {
  position: "relative", height: "100dvh", overflow: "hidden",
  backgroundColor: "#0b1526", color: "#e8eef7",
  display: "flex", flexDirection: "column",
  fontVariantNumeric: "tabular-nums",
};
const content = {
  position: "relative", zIndex: 1, flex: 1, minHeight: 0,
  overflowY: "auto", WebkitOverflowScrolling: "touch",
  maxWidth: 560, width: "100%", margin: "0 auto", boxSizing: "border-box",
  padding: "1rem 1rem calc(1.5rem + env(safe-area-inset-bottom))",
};
const btn = {
  border: "1px solid rgba(165,180,252,0.45)", background: "#232a52",
  color: "#e0e7ff", borderRadius: 10, padding: "0.55rem 0.9rem",
  fontSize: "0.9rem", fontWeight: 700, cursor: "pointer", minHeight: 40,
};
const ghostBtn = { ...btn, background: "#131c36", borderColor: "rgba(148,163,184,0.4)", color: "#cbd5e1" };
const dangerBtn = { ...btn, background: "#4a1620", borderColor: "rgba(248,113,113,0.55)", color: "#fecaca" };
const field = {
  background: "#060b1a", border: "1px solid rgba(165,180,252,0.35)",
  borderRadius: 10, color: "#f1f5f9", padding: "0.6rem 0.9rem",
  fontSize: "0.95rem", outline: "none", width: "100%",
  boxSizing: "border-box", colorScheme: "dark", minHeight: 42,
};
const card = {
  background: PANEL_BG, border: "1px solid rgba(165,180,252,0.28)",
  borderRadius: 12, padding: "1rem", marginBottom: "0.9rem",
};
const small = { fontSize: "0.8rem", color: "#93a5c4", lineHeight: 1.55 };
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LAYER_LABELS = [
  ["federal", "Federal holidays"], ["provincial", "Provincial / territorial"],
  ["observance", "Observances"], ["personal", "My events"], ["imported", "Imported / synced"],
];

export default function CalendarPage() {
  const todayDate = useMemo(() => new Date(), []);
  const todayKey = dayKey(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  const [uid, setUid] = useState(null);
  const [uidReady, setUidReady] = useState(false);
  const [view, setView] = useState("month"); // month | day | planner — ONE active
  const [panel, setPanel] = useState(null); // background|import|sync|holidays|schedules
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [events, setEvents] = useState({});
  const [tasks, setTasks] = useState({});
  const [prefs, setPrefs] = useState(() => defaultCalendarPrefs());
  const [sources, setSources] = useState([]); // sync (url) + file-import sources
  const [prefsNote, setPrefsNote] = useState("");
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [undo, setUndo] = useState(null); // { label, events, sources }
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null); // import/sync preview
  const [busy, setBusy] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [syncProvider, setSyncProvider] = useState("google");
  const [syncLabel, setSyncLabel] = useState("");
  const [syncUrl, setSyncUrl] = useState("");
  const [taskDraft, setTaskDraft] = useState({ title: "", time: "", reminderMins: "" });
  const [reminderAlerts, setReminderAlerts] = useState([]);
  const [now, setNow] = useState(() => new Date());
  const [videoOk, setVideoOk] = useState(true);
  const [bgImgOk, setBgImgOk] = useState(true);
  const [upload, setUpload] = useState(null);
  const [uploadUrl, setUploadUrl] = useState(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [celebrateKey, setCelebrateKey] = useState(null);
  const fileRef = useRef(null);
  const icsFileRef = useRef(null);
  const uploadUrlRef = useRef(null);
  const firedRef = useRef(new Set());
  const undoTimerRef = useRef(null);
  const prefsSaveTimerRef = useRef(null);
  const loadedRef = useRef(false);
  const syncReadyRef = useRef(false);
  const lastSyncedRef = useRef("");

  // --- auth + load ----------------------------------------------------------
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (alive) setUid(data?.session?.user?.id || null);
      } catch { if (alive) setUid(null); }
      finally { if (alive) setUidReady(true); }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!uidReady) return;
    loadedRef.current = false;
    syncReadyRef.current = false;
    const localEvents = loadJson(eventsKey(uid), {});
    const localTasks = sanitizeTasksMap(loadJson(tasksKey(uid), {}));
    setEvents(localEvents);
    setTasks(localTasks);
    const localPrefs = sanitizeCalendarPrefs(loadJson(prefsKey(uid), {})) || defaultCalendarPrefs();
    const localSources = loadJson(sourcesKey(uid), []);
    setPrefs(localPrefs);
    setSources(Array.isArray(localSources) ? localSources : []);
    setPrefsNote(uid ? "" : "Saved on this device and synced to your account when signed in.");
    let alive = true;
    let effectivePrefs = localPrefs;
    let effectiveSources = Array.isArray(localSources) ? localSources : [];
    (async () => {
      try {
        const rec = await readUpload(uid);
        if (alive) setUpload(rec);
      } catch { if (alive) setUpload(null); }
      // Account prefs win over the local copy when signed in.
      if (uid) {
        try {
          const { data } = await supabase.auth.getSession();
          const token = data?.session?.access_token;
          if (token) {
            const res = await fetch("/api/ui-state", { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json().catch(() => ({}));
            const acct = json?.preferences?.calendar;
            if (alive && acct) {
              const sane = sanitizeCalendarPrefs(acct);
              if (sane) {
                effectivePrefs = sane;
                const fileOnly = effectiveSources.filter((s) => !s.url);
                const mergedSources = [...sane.sources];
                for (const s of fileOnly) if (!mergedSources.some((m) => m.id === s.id)) mergedSources.push(s);
                effectiveSources = mergedSources;
                setPrefs(sane);
                setSources(mergedSources);
                setPrefsNote("Sync links and preferences are saved to your account.");
              }
            } else if (alive) {
              setPrefsNote("Sync links and preferences save to your account when you change them.");
            }
          }
        } catch { if (alive) setPrefsNote("Could not load account preferences; using this device's copy."); }
      }
      // Account-sync bundle: events + tasks + prefs. null = signed
      // out / setup pending / unreachable — device copy only, and no
      // pushes until a load succeeds.
      if (uid && alive) {
        const server = await loadAccountSync("calendar");
        if (alive && server !== null) {
          const localBundle = {
            events: loadJson(eventsKey(uid), {}),
            tasks: sanitizeTasksMap(loadJson(tasksKey(uid), {})),
            prefs: { ...effectivePrefs, sources: effectiveSources.filter((s) => s.url) },
            updatedAt: Number(loadJson(syncStampKey(uid), 0)) || 0,
          };
          const merged = mergeCalendarBundle(localBundle, server);
          const appliedEvents = merged.events || {};
          const appliedTasks = sanitizeTasksMap(merged.tasks || {});
          const appliedPrefs = sanitizeCalendarPrefs(merged.prefs) || effectivePrefs;
          const fileOnly = effectiveSources.filter((s) => !s.url);
          const appliedSources = [...(appliedPrefs.sources || [])];
          for (const s of fileOnly) if (!appliedSources.some((m) => m.id === s.id)) appliedSources.push(s);
          setEvents(appliedEvents);
          setTasks(appliedTasks);
          setPrefs(appliedPrefs);
          setSources(appliedSources);
          saveJson(eventsKey(uid), appliedEvents);
          saveJson(tasksKey(uid), appliedTasks);
          saveJson(prefsKey(uid), { ...appliedPrefs, sources: appliedSources.filter((s) => s.url) });
          saveJson(sourcesKey(uid), appliedSources);
          saveJson(syncStampKey(uid), merged.updatedAt || 0);
          lastSyncedRef.current = JSON.stringify({
            events: appliedEvents,
            tasks: appliedTasks,
            prefs: { ...appliedPrefs, sources: appliedSources.filter((s) => s.url) },
          });
          syncReadyRef.current = true;
        }
      }
      if (alive) loadedRef.current = true;
    })();
    return () => { alive = false; };
  }, [uid, uidReady]);

  // Push the account-sync bundle on change (debounced in the lib).
  // The merged-on-load state is marked last-synced, so only real
  // changes after load push, each with a fresh updatedAt stamp.
  useEffect(() => {
    if (!uid || !uidReady || !loadedRef.current || !syncReadyRef.current) return;
    const bundle = {
      events,
      tasks,
      prefs: { ...prefs, sources: sources.filter((s) => s.url) },
    };
    const json = JSON.stringify(bundle);
    if (json === lastSyncedRef.current) return;
    lastSyncedRef.current = json;
    const stamp = Date.now();
    saveJson(syncStampKey(uid), stamp);
    saveAccountSync("calendar", { ...bundle, updatedAt: stamp });
  }, [events, tasks, prefs, sources, uid, uidReady]);

  useEffect(() => { if (uidReady && loadedRef.current) saveJson(eventsKey(uid), events); }, [events, uid, uidReady]);
  useEffect(() => { if (uidReady && loadedRef.current) saveJson(tasksKey(uid), tasks); }, [tasks, uid, uidReady]);
  useEffect(() => { if (uidReady && loadedRef.current) saveJson(sourcesKey(uid), sources); }, [sources, uid, uidReady]);

  // Persist prefs locally always; to the account (debounced) when signed in.
  useEffect(() => {
    if (!uidReady || !loadedRef.current) return;
    const withSync = { ...prefs, sources: sources.filter((s) => s.url) };
    saveJson(prefsKey(uid), withSync);
    if (!uid) return;
    if (prefsSaveTimerRef.current) clearTimeout(prefsSaveTimerRef.current);
    prefsSaveTimerRef.current = setTimeout(async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (!token) return;
        await fetch("/api/ui-state", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ preferences: { calendar: withSync } }),
        });
      } catch { /* local copy still saved; note stays honest */ }
    }, 600);
  }, [prefs, sources, uid, uidReady]);

  // Clock (true local time) + in-page reminder check.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const items = [];
    for (const k of [todayKey, shiftKey(todayKey, 1)]) {
      for (const ev of events[k] || []) items.push({ ...ev, dateKey: k });
      for (const t of tasks[k] || []) items.push({ ...t, dateKey: k });
    }
    const due = dueReminders(items, now, firedRef.current);
    if (due.length) {
      for (const d of due) firedRef.current.add(d.id);
      setReminderAlerts((prev) => [...due, ...prev].slice(0, 5));
    }
  }, [now, events, tasks, todayKey]);

  // Upload object URL lifecycle.
  useEffect(() => {
    if (uploadUrlRef.current) { URL.revokeObjectURL(uploadUrlRef.current); uploadUrlRef.current = null; }
    if (upload && upload.blob) {
      const url = URL.createObjectURL(upload.blob);
      uploadUrlRef.current = url;
      setUploadUrl(url);
    } else setUploadUrl(null);
    return () => {
      if (uploadUrlRef.current) { URL.revokeObjectURL(uploadUrlRef.current); uploadUrlRef.current = null; }
    };
  }, [upload]);

  useEffect(() => { setBgImgOk(true); }, [prefs.bg]);

  // --- derived --------------------------------------------------------------
  const layers = prefs.layers;
  const holidayMap = useMemo(
    () => holidaysByDate([viewYear - 1, viewYear, viewYear + 1], {
      country: prefs.country, region: prefs.region, layers,
    }),
    [viewYear, prefs.country, prefs.region, layers]
  );
  const cells = useMemo(() => monthCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const dayEventsAll = useMemo(
    () => [...(events[selectedKey] || [])].sort((a, b) => (a.time || "99") < (b.time || "99") ? -1 : 1),
    [events, selectedKey]
  );
  const dayEvents = dayEventsAll.filter((ev) => (ev.imported ? layers.imported : layers.personal));
  const dayHolidays = dedupeHolidaysAgainst(holidayMap[selectedKey] || [], dayEventsAll);
  const dayTasks = sortTasks(tasks[selectedKey] || []);
  const timeline = useMemo(() => hourlyTimeline(dayEvents, dayTasks), [dayEvents, dayTasks]);
  const progress = plannerProgress(dayTasks);
  const sourceCounts = useMemo(() => {
    const counts = {};
    let personal = 0;
    for (const list of Object.values(events)) {
      for (const ev of list) {
        if (ev.sourceId) counts[ev.sourceId] = (counts[ev.sourceId] || 0) + 1;
        else personal += 1;
      }
    }
    return { counts, personal };
  }, [events]);

  function flash(msg) { setStatus(msg); setError(""); }
  function fail(msg) { setError(msg); setStatus(""); }

  function offerUndo(label, prevEvents, prevSources) {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndo({ label, events: prevEvents, sources: prevSources });
    undoTimerRef.current = setTimeout(() => setUndo(null), 10000);
  }
  function doUndo() {
    if (!undo) return;
    setEvents(undo.events);
    setSources(undo.sources);
    setUndo(null);
    flash("Undone.");
  }

  // --- navigation -----------------------------------------------------------
  function shiftMonth(delta) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }
  function goToday(nextView) {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedKey(todayKey);
    if (nextView) setView(nextView);
  }
  function pickDay(cell) {
    setConfirmId(null);
    setEditing(null);
    setViewYear(cell.y);
    setViewMonth(cell.m);
    setSelectedKey(dayKey(cell.y, cell.m, cell.d));
    setView("day"); // single active view replaces month — no stacked text
  }
  function shiftDay(delta) {
    const k = shiftKey(selectedKey, delta);
    const { y, m } = keyParts(k);
    setSelectedKey(k);
    setViewYear(y);
    setViewMonth(m);
    setConfirmId(null);
    setEditing(null);
  }

  // --- events ---------------------------------------------------------------
  function startNewEvent() {
    setConfirmId(null);
    setEditing({ id: null, title: "", time: "", endTime: "", notes: "", location: "", reminderMins: "" });
  }
  function startEditEvent(ev) {
    setConfirmId(null);
    setEditing({
      id: ev.id, title: ev.title || "", time: ev.time || "", endTime: ev.endTime || "",
      notes: ev.notes || "", location: ev.location || "",
      reminderMins: ev.reminderMins === null || ev.reminderMins === undefined ? "" : String(ev.reminderMins),
    });
  }
  function saveEvent() {
    if (!editing || !editing.title.trim()) return;
    const isNew = !editing.id;
    const rec = {
      title: editing.title.trim(),
      time: editing.time || "",
      endTime: editing.endTime || "",
      notes: (editing.notes || "").trim(),
      location: (editing.location || "").trim(),
      reminderMins: editing.time && editing.reminderMins !== "" ? Number(editing.reminderMins) : null,
      updatedAt: Date.now(),
    };
    setEvents((prev) => {
      const list = [...(prev[selectedKey] || [])];
      if (editing.id) {
        const i = list.findIndex((e) => e.id === editing.id);
        if (i >= 0) list[i] = { ...list[i], ...rec };
      } else {
        list.push({ id: newId("e"), createdAt: Date.now(), ...rec });
      }
      return { ...prev, [selectedKey]: list };
    });
    setEditing(null);
    flash(isNew ? "Event added." : "Event saved.");
    if (isNew) {
      let count = 0;
      try {
        count = (parseInt(window.localStorage.getItem(createdCountKey(uid)) || "0", 10) || 0) + 1;
        window.localStorage.setItem(createdCountKey(uid), String(count));
      } catch { /* ignore */ }
      if (count === 1) grantAchievement("calendar-first-entry");
      else if (count === 10) grantAchievement("calendar-tenth-entry");
    }
  }
  async function grantAchievement(key) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) return;
      const res = await fetch("/api/achievements/grant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json && json.awarded) setCelebrateKey(key);
    } catch { /* never break the calendar */ }
  }

  // Delete one event — confirm first, undo after.
  function deleteEvent(ev) {
    if (confirmId !== ev.id) { setConfirmId(ev.id); return; }
    const prevEvents = events;
    setEvents((prev) => {
      const list = (prev[selectedKey] || []).filter((e) => e.id !== ev.id);
      const next = { ...prev };
      if (list.length) next[selectedKey] = list; else delete next[selectedKey];
      return next;
    });
    setConfirmId(null);
    if (editing && editing.id === ev.id) setEditing(null);
    offerUndo(`Deleted “${ev.title}”.`, prevEvents, sources);
  }

  // Delete a whole schedule/source — confirm first, undo after.
  function deleteSource(source) {
    const cid = `source:${source.id}`;
    if (confirmId !== cid) { setConfirmId(cid); return; }
    const { events: nextEvents, removed } = removeSource(events, source.id);
    const prevEvents = events;
    const prevSources = sources;
    setEvents(nextEvents);
    setSources(sources.filter((s) => s.id !== source.id));
    setConfirmId(null);
    offerUndo(`Deleted schedule “${source.label}” (${removed} events).`, prevEvents, prevSources);
  }

  function deleteAllPersonal() {
    if (confirmId !== "all-personal") { setConfirmId("all-personal"); return; }
    const prevEvents = events;
    const next = {};
    let removed = 0;
    for (const [k, list] of Object.entries(events)) {
      const kept = list.filter((ev) => { if (!ev.sourceId) { removed += 1; return false; } return true; });
      if (kept.length) next[k] = kept;
    }
    setEvents(next);
    setConfirmId(null);
    offerUndo(`Deleted all my events (${removed}).`, prevEvents, sources);
  }

  // --- import + sync ----------------------------------------------------------
  async function fetchIcsByUrl(rawUrl) {
    const url = normalizeIcsUrl(rawUrl);
    if (!url) throw new Error("That does not look like a calendar link. It should start with https:// or webcal://.");
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
      throw new Error("Sign in to import by link (our server fetches it, since browsers block calendar links). File import works signed out.");
    }
    const res = await fetch("/api/calendar/fetch-ics", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ url }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ics) throw new Error(json.error || "Could not fetch that calendar link.");
    return { ics: json.ics, url };
  }

  function stagePreview(icsText, meta) {
    const parsed = parseIcs(icsText);
    if (!parsed.veventCount) {
      fail("That file/link had no events in it.");
      return;
    }
    const dry = mergeImported(events, parsed.events, { id: meta.sourceId || "preview", label: meta.label });
    setPreview({
      ...meta,
      calName: parsed.calName,
      occurrences: parsed.events,
      veventCount: parsed.veventCount,
      wouldAdd: dry.added,
      wouldSkip: dry.skipped,
    });
    flash("");
  }

  async function handleIcsFile(file) {
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      if (!text.includes("BEGIN:VCALENDAR")) {
        fail("That file is not a calendar (.ics) file.");
        return;
      }
      const label = file.name.replace(/\.ics$/i, "") || "Imported calendar";
      stagePreview(text, { kind: "file", label, provider: "other" });
    } catch {
      fail("Could not read that file.");
    } finally { setBusy(false); }
  }

  async function handleImportUrl() {
    setBusy(true);
    try {
      const { ics, url } = await fetchIcsByUrl(importUrl);
      stagePreview(ics, {
        kind: "sync", label: "Imported calendar", url, provider: guessProvider(url),
      });
    } catch (e) { fail(e.message); }
    finally { setBusy(false); }
  }

  async function handleAddSync() {
    setBusy(true);
    try {
      const { ics, url } = await fetchIcsByUrl(syncUrl);
      const label = syncLabel.trim() || `${providerById(syncProvider).label} calendar`;
      stagePreview(ics, { kind: "sync", label, url, provider: syncProvider });
    } catch (e) { fail(e.message); }
    finally { setBusy(false); }
  }

  function confirmPreview() {
    if (!preview) return;
    const sourceId = preview.sourceId || newId("src");
    const label = preview.label || preview.calName || "Imported calendar";
    const { events: nextEvents, added, skipped } = mergeImported(
      events, preview.occurrences, { id: sourceId, label }
    );
    setEvents(nextEvents);
    setSources((prev) => {
      const rec = {
        id: sourceId, label, provider: preview.provider || "other",
        url: preview.url || "", lastSyncAt: preview.url ? Date.now() : null,
      };
      const rest = prev.filter((s) => s.id !== sourceId && !(preview.url && s.url === preview.url));
      return [...rest, rec];
    });
    setPreview(null);
    setImportUrl("");
    setSyncUrl("");
    setSyncLabel("");
    flash(`Imported ${added} events into “${label}”${skipped ? ` (${skipped} already here, skipped)` : ""}.`);
  }

  async function refreshSource(source) {
    if (!source.url) { fail("That schedule came from a file, so there is no link to refresh. Import the file again to update it."); return; }
    setBusy(true);
    try {
      const { ics } = await fetchIcsByUrl(source.url);
      const parsed = parseIcs(ics);
      const { events: nextEvents, added, skipped } = mergeImported(
        events, parsed.events, { id: source.id, label: source.label }
      );
      setEvents(nextEvents);
      setSources((prev) => prev.map((s) => (s.id === source.id ? { ...s, lastSyncAt: Date.now() } : s)));
      flash(`Refreshed “${source.label}”: ${added} new, ${skipped} already here. Events deleted at the source are not removed here — delete the schedule to clear it.`);
    } catch (e) {
      fail(`Refresh failed for “${source.label}”: ${e.message}`);
    } finally { setBusy(false); }
  }

  // --- planner ----------------------------------------------------------------
  function addTask() {
    const title = taskDraft.title.trim();
    if (!title) return;
    const task = {
      id: newId("t"), title, time: taskDraft.time || "", done: false,
      reminderMins: taskDraft.time && taskDraft.reminderMins !== "" ? Number(taskDraft.reminderMins) : null,
      createdAt: Date.now(),
    };
    setTasks((prev) => ({ ...prev, [selectedKey]: [...(prev[selectedKey] || []), task] }));
    setTaskDraft({ title: "", time: "", reminderMins: "" });
  }
  function toggleTask(task) {
    setTasks((prev) => ({
      ...prev,
      [selectedKey]: (prev[selectedKey] || []).map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
    }));
  }
  function deleteTask(task) {
    setTasks((prev) => {
      const list = (prev[selectedKey] || []).filter((t) => t.id !== task.id);
      const next = { ...prev };
      if (list.length) next[selectedKey] = list; else delete next[selectedKey];
      return next;
    });
  }

  function downloadIcs(filename, items, calName) {
    const blob = new Blob([buildIcs(items, calName)], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function exportDay() {
    const items = [
      ...dayEventsAll.map((ev) => ({ ...ev, dateKey: selectedKey })),
      ...dayTasks.map((t) => ({ ...t, dateKey: selectedKey, title: `Task: ${t.title}` })),
    ];
    if (!items.length) { fail("Nothing on this day to export."); return; }
    downloadIcs(`olympus-${selectedKey}.ics`, items, `Olympus ${selectedKey}`);
    flash("Day exported as .ics (reminders included as alarms).");
  }
  function exportAll() {
    const items = [];
    for (const [k, list] of Object.entries(events)) {
      for (const ev of list) items.push({ ...ev, dateKey: k });
    }
    if (!items.length) { fail("No events to export yet."); return; }
    downloadIcs("olympus-calendar.ics", items, "Olympus Calendar");
    flash(`Exported ${items.length} events as .ics.`);
  }

  // --- background ---------------------------------------------------------------
  function chooseBg(bg) { setPrefs((p) => ({ ...p, bg })); }
  async function handleBgFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      fail("Please choose an image or video file for the background.");
      return;
    }
    setUploadBusy(true);
    try {
      await writeUpload(uid, file, file.type || "application/octet-stream");
      setUpload({ blob: file, mimeType: file.type });
      chooseBg("upload");
      flash("Background saved on this device.");
    } catch {
      fail("Could not save that file on this device (storage may be full).");
    } finally { setUploadBusy(false); }
  }
  async function removeBgUpload() {
    setUploadBusy(true);
    try { await deleteUpload(uid); } catch { /* may not exist */ }
    setUpload(null);
    chooseBg("default");
    setUploadBusy(false);
  }

  const wrap = backgroundById(prefs.bg);
  const useUploadBg = prefs.bg === "upload" && upload && uploadUrl;
  const uploadIsVideo = upload && (upload.mimeType || "").startsWith("video/");
  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: "long", year: "numeric",
  });
  const clockText = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  // --- shared bits ------------------------------------------------------------
  const tabBtn = (id, label) => (
    <button
      key={id}
      onClick={() => setView(id)}
      aria-pressed={view === id}
      style={{ ...(view === id ? btn : ghostBtn), flex: 1, minWidth: 0 }}
    >
      {label}
    </button>
  );
  const panelBtn = (id, label) => (
    <button
      key={id}
      onClick={() => { setPanel(panel === id ? null : id); setConfirmId(null); }}
      aria-pressed={panel === id}
      aria-expanded={panel === id}
      style={{ ...(panel === id ? btn : ghostBtn), padding: "0.45rem 0.7rem", fontSize: "0.82rem", minHeight: 36 }}
    >
      {label}
    </button>
  );

  function eventRow(ev) {
    return (
      <div key={ev.id} style={{
        background: "#111a33", border: "1px solid rgba(165,180,252,0.3)",
        borderRadius: 10, padding: "0.7rem 0.9rem", marginBottom: "0.6rem",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: "0.98rem", overflowWrap: "anywhere" }}>{ev.title}</div>
            <div style={{ color: "#a5b4fc", fontSize: "0.82rem", marginTop: "0.15rem" }}>
              {ev.allDay || !ev.time ? "All day" : fmtTime(ev.time)}
              {ev.endTime ? ` – ${fmtTime(ev.endTime)}` : ""}
              {ev.location ? ` · ${ev.location}` : ""}
              {ev.imported ? ` · ${ev.sourceLabel || "Imported"}` : ""}
              {ev.reminderMins !== null && ev.reminderMins !== undefined && ev.time
                ? ` · reminder ${ev.reminderMins === 0 ? "at start" : `${ev.reminderMins} min before`}` : ""}
            </div>
            {ev.notes && (
              <div style={{ color: "#b6c4de", fontSize: "0.88rem", marginTop: "0.35rem", lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {ev.notes}
              </div>
            )}
          </div>
          <button onClick={() => startEditEvent(ev)} aria-label={`Edit event: ${ev.title}`}
            style={{ background: "transparent", border: "none", color: "#a5b4fc", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, padding: "0.3rem 0.3rem", minHeight: 36 }}>
            Edit
          </button>
          <button onClick={() => deleteEvent(ev)} aria-label={`Delete event: ${ev.title}`}
            style={{ background: "transparent", border: "none", color: confirmId === ev.id ? "#fca5a5" : "#8b9bb8", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, padding: "0.3rem 0.3rem", minHeight: 36 }}>
            {confirmId === ev.id ? "Delete?" : "✕"}
          </button>
        </div>
        {confirmId === ev.id && (
          <div style={{ ...small, marginTop: "0.4rem" }}>
            Tap “Delete?” again to delete this event. You can undo right after.
          </div>
        )}
      </div>
    );
  }

  function taskRow(task) {
    return (
      <div key={task.id} style={{ display: "flex", alignItems: "center", gap: "0.6rem", padding: "0.35rem 0" }}>
        <input
          type="checkbox" checked={task.done} onChange={() => toggleTask(task)}
          aria-label={`Mark done: ${task.title}`}
          style={{ width: 20, height: 20, flexShrink: 0, accentColor: "#6366f1" }}
        />
        <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere",
          textDecoration: task.done ? "line-through" : "none",
          color: task.done ? "#7d8da6" : "#e8eef7", fontSize: "0.94rem" }}>
          {task.title}
          {task.time && <span style={{ color: "#a5b4fc", fontSize: "0.82rem" }}> · {fmtTime(task.time)}</span>}
          {task.reminderMins !== null && task.reminderMins !== undefined && task.time && (
            <span style={{ color: "#93a5c4", fontSize: "0.82rem" }}>
              {" "}· reminder {task.reminderMins === 0 ? "at start" : `${task.reminderMins} min before`}
            </span>
          )}
        </div>
        <button onClick={() => deleteTask(task)} aria-label={`Delete task: ${task.title}`}
          style={{ background: "transparent", border: "none", color: "#8b9bb8", cursor: "pointer", fontWeight: 700, padding: "0.3rem", minHeight: 36 }}>
          ✕
        </button>
      </div>
    );
  }

  const previewBlock = preview && (
    <div style={{ ...card, borderColor: "rgba(52,211,153,0.5)" }}>
      <div style={{ fontWeight: 800, marginBottom: "0.4rem" }}>
        Import preview{preview.calName ? `: ${preview.calName}` : ""}
      </div>
      <div style={small}>
        {preview.veventCount} calendar entries, {preview.occurrences.length} dated events
        (recurring entries expanded). {preview.wouldAdd} new, {preview.wouldSkip} already
        here and will be skipped — nothing is imported until you confirm.
      </div>
      <div style={{ maxHeight: 220, overflowY: "auto", margin: "0.7rem 0" }}>
        {preview.occurrences.slice(0, 25).map((occ, i) => (
          <div key={i} style={{ fontSize: "0.88rem", padding: "0.25rem 0", borderBottom: "1px solid rgba(148,163,184,0.15)", overflowWrap: "anywhere" }}>
            <span style={{ color: "#a5b4fc" }}>{occ.dateKey}{occ.time ? ` ${fmtTime(occ.time)}` : ""}</span>
            {" — "}{occ.title}{occ.recurring ? " (recurring)" : ""}
          </div>
        ))}
        {preview.occurrences.length > 25 && (
          <div style={small}>…and {preview.occurrences.length - 25} more.</div>
        )}
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button onClick={confirmPreview} style={btn} disabled={busy}>
          Confirm import ({preview.wouldAdd} new)
        </button>
        <button onClick={() => setPreview(null)} style={ghostBtn}>Cancel</button>
      </div>
    </div>
  );

  return (
    <div style={shell}>
      {/* Background: procedural gradient always; wrap art / video / upload over it */}
      <div aria-hidden="true" style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: wrap ? wrap.gradient : FALLBACK_BG,
      }} />
      {prefs.bg === "default" && videoOk && (
        <video src={VIDEO_SRC} autoPlay muted loop playsInline aria-hidden="true"
          onError={() => setVideoOk(false)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
      )}
      {wrap && bgImgOk && (
        <img src={wrap.path} alt="" aria-hidden="true" onError={() => setBgImgOk(false)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
      )}
      {useUploadBg && (uploadIsVideo ? (
        <video src={uploadUrl} autoPlay muted loop playsInline aria-hidden="true"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
      ) : (
        <div aria-hidden="true" style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage: `url(${uploadUrl})`, backgroundSize: "cover", backgroundPosition: "center",
        }} />
      ))}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", background: SCRIM }} />

      <div style={content}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.7rem" }}>
          <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800 }}>Calendar</h1>
          <div style={{ flex: 1 }} />
          <div aria-label="Current local time" style={{
            background: PANEL_BG, border: "1px solid rgba(165,180,252,0.3)",
            borderRadius: 10, padding: "0.4rem 0.7rem", fontWeight: 700, fontSize: "0.92rem",
          }}>
            {clockText}
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.6rem" }} role="tablist" aria-label="Calendar view">
          {tabBtn("month", "Month")}
          {tabBtn("day", "Day")}
          {tabBtn("planner", "Planner")}
        </div>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.9rem" }}>
          {panelBtn("import", "Import")}
          {panelBtn("sync", "Sync")}
          {panelBtn("holidays", "Holidays")}
          {panelBtn("schedules", "Schedules")}
          {panelBtn("background", "Background")}
        </div>

        {reminderAlerts.length > 0 && (
          <div style={{ ...card, borderColor: "rgba(251,191,36,0.6)" }} role="alert">
            {reminderAlerts.map((r) => (
              <div key={r.id} style={{ display: "flex", gap: "0.6rem", alignItems: "center", padding: "0.2rem 0" }}>
                <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                  <strong>Reminder:</strong> {r.title} at {fmtTime(r.time)}
                </div>
                <button style={ghostBtn} aria-label={`Dismiss reminder: ${r.title}`}
                  onClick={() => setReminderAlerts((prev) => prev.filter((x) => x.id !== r.id))}>
                  OK
                </button>
              </div>
            ))}
          </div>
        )}
        {status && <div style={{ ...card, borderColor: "rgba(52,211,153,0.5)" }} role="status">{status}</div>}
        {error && <div style={{ ...card, borderColor: "rgba(248,113,113,0.6)", color: "#fecaca" }} role="alert">{error}</div>}
        {undo && (
          <div style={{ ...card, display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{undo.label}</div>
            <button onClick={doUndo} style={btn}>Undo</button>
            <button onClick={() => setUndo(null)} style={ghostBtn}>Dismiss</button>
          </div>
        )}
        {previewBlock}

        {panel === "import" && (
          <div style={card}>
            <div style={{ fontWeight: 800, fontSize: "1.02rem", marginBottom: "0.5rem" }}>Import a calendar (.ics)</div>
            <div style={{ ...small, marginBottom: "0.7rem" }}>
              Bring events in from Google, Apple, Outlook, or any app that exports .ics.
              Recurring events are expanded, duplicates are skipped, and you preview
              everything before it lands.
            </div>
            <input ref={icsFileRef} type="file" accept=".ics,text/calendar" aria-label="Choose an .ics file"
              onChange={(e) => { handleIcsFile(e.target.files && e.target.files[0]); e.target.value = ""; }}
              style={{ display: "none" }} />
            <button onClick={() => icsFileRef.current && icsFileRef.current.click()} style={btn} disabled={busy}>
              {busy ? "Working…" : "Choose .ics file"}
            </button>
            <div style={{ ...small, margin: "0.9rem 0 0.4rem" }}>Or paste a calendar link (.ics / webcal):</div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input value={importUrl} onChange={(e) => setImportUrl(e.target.value)}
                placeholder="https://…/calendar.ics" aria-label="Calendar link to import"
                inputMode="url" style={{ ...field, flex: "1 1 200px", width: "auto" }} />
              <button onClick={handleImportUrl} style={btn} disabled={busy || !importUrl.trim()}>
                Fetch &amp; preview
              </button>
            </div>
            <div style={{ ...small, marginTop: "0.6rem" }}>
              Browsers block reading calendar links directly, so Olympus fetches the link
              on its server for you (sign-in required for links; files work signed out).
              A link import also becomes a sync source you can refresh later.
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.8rem" }}>
              <button onClick={exportAll} style={ghostBtn}>Export all my events (.ics)</button>
            </div>
          </div>
        )}

        {panel === "sync" && (
          <div style={card}>
            <div style={{ fontWeight: 800, fontSize: "1.02rem", marginBottom: "0.5rem" }}>
              Sync Google / Apple / Outlook
            </div>
            <div style={{ ...small, marginBottom: "0.7rem" }}>
              This is subscribe-by-link sync: your other calendar publishes a private
              .ics link, Olympus reads it. It is one-way (changes flow in, never back
              out) and there is no account sign-in to Google/Apple/Microsoft involved.
              {prefsNote ? ` ${prefsNote}` : ""}
            </div>
            <label style={{ ...small, display: "block", marginBottom: "0.3rem" }} htmlFor="sync-provider">Provider</label>
            <select id="sync-provider" value={syncProvider} onChange={(e) => setSyncProvider(e.target.value)} style={field}>
              {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <ol style={{ ...small, margin: "0.7rem 0", paddingLeft: "1.2rem" }}>
              {providerById(syncProvider).steps.map((s, i) => <li key={i} style={{ marginBottom: "0.3rem" }}>{s}</li>)}
            </ol>
            <input value={syncLabel} onChange={(e) => setSyncLabel(e.target.value)}
              placeholder="Name for this schedule (e.g. Work)" aria-label="Schedule name"
              style={{ ...field, marginBottom: "0.5rem" }} />
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input value={syncUrl} onChange={(e) => setSyncUrl(e.target.value)}
                placeholder="Paste the .ics / webcal link" aria-label="Sync link"
                inputMode="url" style={{ ...field, flex: "1 1 200px", width: "auto" }} />
              <button onClick={handleAddSync} style={btn} disabled={busy || !syncUrl.trim()}>
                {busy ? "Working…" : "Connect & preview"}
              </button>
            </div>
            {sources.filter((s) => s.url).length > 0 && (
              <div style={{ marginTop: "0.9rem" }}>
                <div style={{ fontWeight: 700, marginBottom: "0.4rem" }}>Connected schedules</div>
                {sources.filter((s) => s.url).map((s) => (
                  <div key={s.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", padding: "0.45rem 0", borderTop: "1px solid rgba(148,163,184,0.18)" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{s.label}</div>
                      <div style={small}>
                        {providerById(s.provider).label} · {sourceCounts.counts[s.id] || 0} events
                        {s.lastSyncAt ? ` · refreshed ${new Date(s.lastSyncAt).toLocaleString()}` : ""}
                      </div>
                    </div>
                    <button onClick={() => refreshSource(s)} style={ghostBtn} disabled={busy}>Refresh</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {panel === "holidays" && (
          <div style={card}>
            <div style={{ fontWeight: 800, fontSize: "1.02rem", marginBottom: "0.5rem" }}>Holidays</div>
            <div style={{ ...small, marginBottom: "0.7rem" }}>
              Holidays are computed fresh for every year (Easter, Good Friday, Victoria
              Day, Thanksgiving, Family Day and the rest) — nothing to import. Your own
              entries always win: if you add “Christmas Day” yourself, the computed one
              steps aside instead of doubling up.
            </div>
            <label style={{ ...small, display: "block", marginBottom: "0.3rem" }} htmlFor="hol-country">Country</label>
            <select id="hol-country" value={prefs.country}
              onChange={(e) => setPrefs((p) => ({ ...p, country: e.target.value }))}
              style={{ ...field, marginBottom: "0.6rem" }}>
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
            {prefs.country === "CA" && (
              <>
                <label style={{ ...small, display: "block", marginBottom: "0.3rem" }} htmlFor="hol-region">Province / territory</label>
                <select id="hol-region" value={prefs.region}
                  onChange={(e) => setPrefs((p) => ({ ...p, region: e.target.value }))}
                  style={{ ...field, marginBottom: "0.6rem" }}>
                  {CA_REGIONS.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
                </select>
              </>
            )}
            <div style={{ fontWeight: 700, margin: "0.4rem 0" }}>Show on calendar</div>
            {LAYER_LABELS.map(([key, label]) => (
              <label key={key} style={{ display: "flex", gap: "0.6rem", alignItems: "center", padding: "0.35rem 0", cursor: "pointer" }}>
                <input type="checkbox" checked={layers[key] !== false}
                  onChange={(e) => setPrefs((p) => ({ ...p, layers: { ...p.layers, [key]: e.target.checked } }))}
                  style={{ width: 20, height: 20, accentColor: "#6366f1" }} />
                <span>{label}</span>
              </label>
            ))}
            <div style={{ ...small, marginTop: "0.6rem" }}>
              Federal days are the Canada-wide statutory set; a few are not statutory in
              every province (for example Remembrance Day in Ontario) — the provincial
              layer adds your province's own days on top.
            </div>
          </div>
        )}

        {panel === "schedules" && (
          <div style={card}>
            <div style={{ fontWeight: 800, fontSize: "1.02rem", marginBottom: "0.5rem" }}>My schedules</div>
            <div style={{ ...small, marginBottom: "0.7rem" }}>
              Delete a whole schedule (an imported/synced calendar) or clear your own
              events. Everything asks first, and Undo appears right after.
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", padding: "0.5rem 0", borderTop: "1px solid rgba(148,163,184,0.18)" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>My events</div>
                <div style={small}>{sourceCounts.personal} events added by you</div>
              </div>
              <button onClick={deleteAllPersonal} style={confirmId === "all-personal" ? dangerBtn : ghostBtn}
                disabled={sourceCounts.personal === 0}>
                {confirmId === "all-personal" ? "Delete all?" : "Delete all"}
              </button>
            </div>
            {sources.length === 0 && <div style={small}>No imported or synced schedules yet — use Import or Sync above.</div>}
            {sources.map((s) => (
              <div key={s.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", padding: "0.5rem 0", borderTop: "1px solid rgba(148,163,184,0.18)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{s.label}</div>
                  <div style={small}>
                    {s.url ? `${providerById(s.provider).label} sync` : "Imported from file"} · {sourceCounts.counts[s.id] || 0} events
                  </div>
                </div>
                {s.url && <button onClick={() => refreshSource(s)} style={ghostBtn} disabled={busy}>Refresh</button>}
                <button onClick={() => deleteSource(s)} style={confirmId === `source:${s.id}` ? dangerBtn : ghostBtn}>
                  {confirmId === `source:${s.id}` ? "Delete schedule?" : "Delete"}
                </button>
              </div>
            ))}
            {confirmId && confirmId.startsWith("source:") && (
              <div style={{ ...small, marginTop: "0.5rem" }}>
                Tap “Delete schedule?” again to remove that schedule and all its events. You can undo right after.
              </div>
            )}
          </div>
        )}

        {panel === "background" && (
          <div style={card}>
            <div style={{ fontWeight: 800, fontSize: "1.02rem", marginBottom: "0.5rem" }}>Background</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: "0.6rem", marginBottom: "0.8rem" }}>
              <button onClick={() => chooseBg("default")} aria-pressed={prefs.bg === "default"}
                style={{ border: prefs.bg === "default" ? "2px solid #a5b4fc" : "1px solid rgba(148,163,184,0.4)",
                  borderRadius: 10, padding: 0, overflow: "hidden", cursor: "pointer", background: FALLBACK_BG, minHeight: 64 }}>
                <span style={{ display: "block", padding: "0.5rem 0.4rem", fontSize: "0.78rem", fontWeight: 700, color: "#e0e7ff", background: "rgba(4,8,18,0.72)" }}>
                  Default
                </span>
              </button>
              {CALENDAR_BACKGROUNDS.map((b) => (
                <button key={b.id} onClick={() => chooseBg(b.id)} aria-pressed={prefs.bg === b.id}
                  aria-label={`Background: ${b.label}`}
                  style={{ border: prefs.bg === b.id ? "2px solid #a5b4fc" : "1px solid rgba(148,163,184,0.4)",
                    borderRadius: 10, padding: 0, overflow: "hidden", cursor: "pointer", background: b.gradient, minHeight: 64 }}>
                  <span style={{ display: "block", padding: "0.5rem 0.4rem", fontSize: "0.78rem", fontWeight: 700, color: "#e0e7ff", background: "rgba(4,8,18,0.72)" }}>
                    {b.label}
                  </span>
                </button>
              ))}
            </div>
            <input ref={fileRef} type="file" accept="image/*,video/*" aria-label="Upload your own background"
              onChange={(e) => { handleBgFile(e.target.files && e.target.files[0]); e.target.value = ""; }}
              style={{ display: "none" }} />
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button onClick={() => fileRef.current && fileRef.current.click()} style={ghostBtn} disabled={uploadBusy}>
                {uploadBusy ? "Saving…" : upload ? "Replace my upload" : "Upload my own"}
              </button>
              {upload && (
                <button onClick={() => chooseBg("upload")} style={prefs.bg === "upload" ? btn : ghostBtn} aria-pressed={prefs.bg === "upload"}>
                  Use my upload
                </button>
              )}
              {upload && <button onClick={removeBgUpload} style={ghostBtn} disabled={uploadBusy}>Remove upload</button>}
            </div>
            <div style={{ ...small, marginTop: "0.6rem" }}>
              Scene backgrounds paint instantly; their artwork layers in when delivered.
              Your upload is stored on this device only, under your account.
            </div>
          </div>
        )}

        {/* ONE active view, keyed so switching remounts cleanly (no stacked ghosts) */}
        <div key={view}>
          {view === "month" && (
            <div style={card}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                <button onClick={() => shiftMonth(-1)} aria-label="Previous month" style={ghostBtn}>‹</button>
                <div style={{ flex: 1, textAlign: "center", fontWeight: 800, fontSize: "1.1rem", minWidth: 0 }}>{monthTitle}</div>
                <button onClick={() => shiftMonth(1)} aria-label="Next month" style={ghostBtn}>›</button>
                <button onClick={() => goToday()} style={ghostBtn}>Today</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: "0.4rem" }}>
                {WEEKDAYS.map((w) => (
                  <div key={w} style={{ textAlign: "center", fontSize: "0.72rem", fontWeight: 700, color: "#93a5c4", padding: "0.3rem 0", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {w}
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
                {cells.map((c) => {
                  const key = dayKey(c.y, c.m, c.d);
                  const list = events[key] || [];
                  const hasPersonal = layers.personal && list.some((e) => !e.imported);
                  const hasImported = layers.imported && list.some((e) => e.imported);
                  const hasHoliday = (dedupeHolidaysAgainst(holidayMap[key] || [], list)).length > 0;
                  const isToday = key === todayKey;
                  const isSelected = key === selectedKey;
                  return (
                    <button key={key} onClick={() => pickDay(c)}
                      aria-label={`${fmtLong(key)}${list.length ? `, ${list.length} events` : ""}${hasHoliday ? ", holiday" : ""}`}
                      style={{
                        position: "relative", aspectRatio: "1", borderRadius: 10,
                        border: isSelected ? "1px solid #a5b4fc" : "1px solid transparent",
                        background: isSelected ? "#2a3170" : isToday ? "#1b2450" : "transparent",
                        color: c.other ? "#5b6b85" : "#e8eef7",
                        fontSize: "0.92rem", fontWeight: isToday || isSelected ? 800 : 500,
                        cursor: "pointer", display: "flex", flexDirection: "column",
                        alignItems: "center", justifyContent: "center", gap: 3, minWidth: 0, padding: 0,
                      }}>
                      <span>{c.d}</span>
                      <span aria-hidden="true" style={{ display: "flex", gap: 3, height: 5 }}>
                        {hasPersonal && <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#a5b4fc" }} />}
                        {hasImported && <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#2dd4bf" }} />}
                        {hasHoliday && <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#fbbf24" }} />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div style={{ ...small, marginTop: "0.7rem", display: "flex", gap: "0.9rem", flexWrap: "wrap" }}>
                <span><span style={{ color: "#a5b4fc" }}>●</span> My events</span>
                <span><span style={{ color: "#2dd4bf" }}>●</span> Imported / synced</span>
                <span><span style={{ color: "#fbbf24" }}>●</span> Holiday</span>
                <span>Tap a day to open it.</span>
              </div>
            </div>
          )}

          {(view === "day" || view === "planner") && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
                <button onClick={() => shiftDay(-1)} aria-label="Previous day" style={ghostBtn}>‹</button>
                <div style={{ flex: 1, textAlign: "center", fontWeight: 800, fontSize: "1rem", minWidth: 0, overflowWrap: "anywhere" }}>
                  {fmtLong(selectedKey)}
                </div>
                <button onClick={() => shiftDay(1)} aria-label="Next day" style={ghostBtn}>›</button>
                <button onClick={() => goToday()} style={ghostBtn}>Today</button>
              </div>

              {dayHolidays.length > 0 && (
                <div style={{ ...card, borderColor: "rgba(251,191,36,0.45)" }}>
                  {dayHolidays.map((h) => (
                    <div key={h.title} style={{ display: "flex", gap: "0.6rem", alignItems: "center", padding: "0.2rem 0", flexWrap: "wrap" }}>
                      <span style={{ color: "#fbbf24" }}>●</span>
                      <span style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{h.title}</span>
                      <span style={small}>{h.layer === "federal" ? "Federal" : h.layer === "provincial" ? "Provincial" : "Observance"}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {view === "day" && (
            <div style={card}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <div style={{ fontWeight: 800, fontSize: "1.05rem", flex: 1 }}>Events</div>
                <button onClick={startNewEvent} style={btn}>+ Add</button>
              </div>
              {editing ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Event title" aria-label="Event title" autoFocus style={field} />
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <label style={{ ...small, flex: "1 1 130px" }}>Start
                      <input type="time" value={editing.time} aria-label="Start time (optional)"
                        onChange={(e) => setEditing({ ...editing, time: e.target.value })} style={field} />
                    </label>
                    <label style={{ ...small, flex: "1 1 130px" }}>End
                      <input type="time" value={editing.endTime} aria-label="End time (optional)"
                        onChange={(e) => setEditing({ ...editing, endTime: e.target.value })} style={field} />
                    </label>
                  </div>
                  <label style={small}>Reminder
                    <select value={editing.reminderMins} aria-label="Reminder"
                      onChange={(e) => setEditing({ ...editing, reminderMins: e.target.value })} style={field}>
                      {REMINDER_CHOICES.map((r) => (
                        <option key={r.label} value={r.mins === null ? "" : String(r.mins)}>{r.label}</option>
                      ))}
                    </select>
                  </label>
                  <input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                    placeholder="Location (optional)" aria-label="Event location" style={field} />
                  <textarea value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                    placeholder="Notes (optional)" aria-label="Event notes" rows={3}
                    style={{ ...field, resize: "vertical" }} />
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button onClick={saveEvent} disabled={!editing.title.trim()}
                      style={{ ...btn, opacity: editing.title.trim() ? 1 : 0.5 }}>
                      Save
                    </button>
                    <button onClick={() => setEditing(null)} style={ghostBtn}>Cancel</button>
                  </div>
                  <div style={small}>
                    Reminders pop up here while the calendar is open, and ride along as
                    alarms when you export .ics.
                  </div>
                </div>
              ) : dayEvents.length === 0 ? (
                <div style={{ textAlign: "center", color: "#93a5c4", padding: "1.2rem 1rem", lineHeight: 1.7 }}>
                  Nothing scheduled{dayEventsAll.length ? " in the layers you are showing" : ""}.
                  <br />Tap <strong style={{ color: "#c7d2fe" }}>+ Add</strong> to plan something.
                </div>
              ) : (
                dayEvents.map(eventRow)
              )}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.6rem" }}>
                <button onClick={() => setView("planner")} style={ghostBtn}>Open daily planner</button>
                <button onClick={exportDay} style={ghostBtn}>Export day (.ics)</button>
              </div>
            </div>
          )}

          {view === "planner" && (
            <>
              <div style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <div style={{ fontWeight: 800, fontSize: "1.05rem", flex: 1, minWidth: 0 }}>Daily planner</div>
                  <div style={small}>{progress.done}/{progress.total} tasks done · {progress.pct}%</div>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: "#1b2450", margin: "0.6rem 0", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${progress.pct}%`, background: "#6366f1" }} />
                </div>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <input value={taskDraft.title} aria-label="New task"
                    onChange={(e) => setTaskDraft({ ...taskDraft, title: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter") addTask(); }}
                    placeholder="Add a task for this day" style={{ ...field, flex: "2 1 160px", width: "auto" }} />
                  <input type="time" value={taskDraft.time} aria-label="Task time (optional)"
                    onChange={(e) => setTaskDraft({ ...taskDraft, time: e.target.value })}
                    style={{ ...field, flex: "1 1 110px", width: "auto" }} />
                  <select value={taskDraft.reminderMins} aria-label="Task reminder"
                    onChange={(e) => setTaskDraft({ ...taskDraft, reminderMins: e.target.value })}
                    style={{ ...field, flex: "1 1 140px", width: "auto" }}>
                    {REMINDER_CHOICES.map((r) => (
                      <option key={r.label} value={r.mins === null ? "" : String(r.mins)}>{r.label}</option>
                    ))}
                  </select>
                  <button onClick={addTask} style={btn} disabled={!taskDraft.title.trim()}>Add task</button>
                </div>
                <div style={{ ...small, marginTop: "0.6rem" }}>
                  Saved on this device and synced to your account when signed in. Reminders pop up here while
                  the calendar is open and are included as alarms in the .ics export —
                  Olympus has no push notifications yet, so none are promised.
                </div>
                {(timeline.anytime.events.length > 0 || timeline.anytime.tasks.length > 0) && (
                  <div style={{ marginTop: "0.7rem" }}>
                    <div style={{ fontWeight: 700, marginBottom: "0.3rem" }}>Anytime</div>
                    {timeline.anytime.events.map(eventRow)}
                    {timeline.anytime.tasks.map(taskRow)}
                  </div>
                )}
              </div>

              <div style={card}>
                <div style={{ fontWeight: 800, marginBottom: "0.5rem" }}>Hour by hour</div>
                {timeline.slots.map((slot) => {
                  const isNowHour = selectedKey === todayKey && now.getHours() === slot.hour;
                  const empty = !slot.events.length && !slot.tasks.length;
                  return (
                    <div key={slot.hour} style={{
                      display: "flex", gap: "0.7rem", padding: "0.35rem 0.4rem",
                      borderTop: "1px solid rgba(148,163,184,0.14)",
                      background: isNowHour ? "#1b2450" : "transparent",
                      borderRadius: isNowHour ? 8 : 0,
                    }}>
                      <div style={{ width: 64, flexShrink: 0, color: isNowHour ? "#e0e7ff" : "#93a5c4", fontWeight: 700, fontSize: "0.85rem", paddingTop: "0.3rem" }}>
                        {fmtTime(`${String(slot.hour).padStart(2, "0")}:00`)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {empty && <div style={{ color: "#46587a", fontSize: "0.85rem", padding: "0.3rem 0" }}>—</div>}
                        {slot.events.map(eventRow)}
                        {slot.tasks.map(taskRow)}
                      </div>
                    </div>
                  );
                })}
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.8rem" }}>
                  <button onClick={exportDay} style={btn}>Export day + reminders (.ics)</button>
                  <button onClick={() => setView("day")} style={ghostBtn}>Back to day events</button>
                </div>
              </div>
            </>
          )}
        </div>

        <div style={{ ...small, textAlign: "center", marginTop: "0.4rem" }}>
          Saved on this device and synced to your account when signed in.
          {prefsNote ? ` ${prefsNote}` : ""}
        </div>
      </div>
      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
