"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { noteTitle, noteFileName, shareUrl } from "@/lib/notepad/share";
import { wrapBackground, orbFace } from "@/lib/notepad/wraps";
import { loadAccountSync, saveAccountSync, mergeNotes } from "@/lib/account-sync";

/**
 * Notepad — saved on this device and synced to your account when
 * signed in (account-sync bundle, Dec 20; device copy always kept,
 * merge by note id with the newer edit winning).
 * Sharing is external: the share link carries the note in its
 * fragment (#n=...), which browsers never send to a server, and
 * sharing stores no extra copy. Anyone holding the link can read
 * the note — stated plainly before sharing.
 */

function storeKey(uid) {
  return `olympus:notepad:${uid || "guest"}`;
}
function loadNotes(uid) {
  try {
    const arr = JSON.parse(window.localStorage.getItem(storeKey(uid)) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function persistNotes(uid, notes) {
  try {
    window.localStorage.setItem(storeKey(uid), JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}
function fmtDate(ts) {
  const d = new Date(ts);
  return (
    d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
    ", " +
    d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  );
}
function noteSnippet(body) {
  return (body || "").split("\n").slice(1).join(" ").trim().slice(0, 90);
}
function newId() {
  if (globalThis.crypto && globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  return `n-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
function downloadNote(body, ext) {
  const blob = new Blob([body], { type: ext === "md" ? "text/markdown" : "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = noteFileName(body, ext);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function Orb({ label, wrap, glyph, onClick, disabled, size = 54, gold }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      style={{
        background: "none", border: "none", padding: 0, cursor: disabled ? "default" : "pointer",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
        opacity: disabled ? 0.38 : 1, flex: "0 0 auto", WebkitTapHighlightColor: "transparent",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: size, height: size, borderRadius: "50%",
          border: `2px solid ${gold ? "rgba(255,215,0,0.85)" : "rgba(125,215,255,0.55)"}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: size * 0.42, color: "#f1f5f9", fontWeight: 800,
          boxShadow: gold ? "0 0 14px rgba(255,215,0,0.35)" : "0 0 10px rgba(125,215,255,0.22)",
          ...orbFace(wrap),
        }}
      >
        {glyph}
      </span>
      <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#cbd5e1", lineHeight: 1.1, textAlign: "center", maxWidth: size + 22 }}>
        {label}
      </span>
    </button>
  );
}

export default function NotepadPage() {
  const [uid, setUid] = useState(null);
  const [uidReady, setUidReady] = useState(false);
  const [notes, setNotes] = useState([]);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [shareNote, setShareNote] = useState(null); // note being shared
  const [status, setStatus] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [deleted, setDeleted] = useState(null); // {note, index}
  const [saveOk, setSaveOk] = useState(true);
  const syncReadyRef = useRef(false);
  const statusTimer = useRef(null);
  const infoTimer = useRef(null);
  const undoTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (alive) setUid((data && data.session && data.session.user && data.session.user.id) || null);
      } catch {
        if (alive) setUid(null);
      } finally {
        if (alive) setUidReady(true);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!uidReady) return;
    setNotes(loadNotes(uid));
    syncReadyRef.current = false;
    if (!uid) return;
    let alive = true;
    (async () => {
      const server = await loadAccountSync("notepad");
      // null = signed out / setup pending / unreachable: device copy
      // only, and no pushes (a local subset must never overwrite the
      // account bundle sight-unseen).
      if (!alive || server === null) return;
      const merged = mergeNotes(
        loadNotes(uid),
        Array.isArray(server.notes) ? server.notes : []
      );
      setNotes(merged);
      persistNotes(uid, merged);
      syncReadyRef.current = true;
      saveAccountSync("notepad", { notes: merged });
    })();
    return () => { alive = false; };
  }, [uid, uidReady]);

  useEffect(() => {
    if (!uidReady) return;
    setSaveOk(persistNotes(uid, notes));
    if (uid && syncReadyRef.current) {
      saveAccountSync("notepad", { notes });
    }
  }, [notes, uid, uidReady]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter((n) => (n.body || "").toLowerCase().includes(q));
  }, [notes, query]);

  const editing = editingId ? notes.find((n) => n.id === editingId) || null : null;

  function say(msg) {
    setStatus(msg);
    clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(""), 4200);
  }
  function toggleInfo() {
    setShowInfo((v) => {
      clearTimeout(infoTimer.current);
      if (!v) infoTimer.current = setTimeout(() => setShowInfo(false), 7000);
      return !v;
    });
  }
  function startNew() {
    const now = Date.now();
    const note = { id: newId(), body: "", createdAt: now, updatedAt: now };
    setNotes((prev) => [note, ...prev]);
    setEditingId(note.id);
  }
  function editBody(body) {
    if (!editing) return;
    setNotes((prev) => prev.map((n) => (n.id === editing.id ? { ...n, body, updatedAt: Date.now() } : n)));
  }
  function closeEditor() {
    if (editing && !editing.body.trim()) {
      setNotes((prev) => prev.filter((n) => n.id !== editing.id));
    }
    setEditingId(null);
  }
  function deleteNote(note) {
    setNotes((prev) => {
      const index = prev.findIndex((n) => n.id === note.id);
      setDeleted({ note, index: index < 0 ? 0 : index });
      return prev.filter((n) => n.id !== note.id);
    });
    if (editingId === note.id) setEditingId(null);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setDeleted(null), 8000);
    say("Note deleted.");
  }
  function undoDelete() {
    if (!deleted) return;
    setNotes((prev) => {
      const next = [...prev];
      next.splice(Math.min(deleted.index, next.length), 0, deleted.note);
      return next;
    });
    setDeleted(null);
    say("Note restored.");
  }

  async function copyText(text, doneMsg) {
    try {
      await navigator.clipboard.writeText(text);
      say(doneMsg);
      return true;
    } catch {
      say("Copy was blocked by the browser — use Share or Download instead.");
      return false;
    }
  }
  async function shareExternally(note) {
    const { url, tooLong } = shareUrl(window.location.origin, note.body, note.createdAt);
    const title = noteTitle(note.body);
    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url });
        say("Shared.");
        setShareNote(null);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return; // user closed the sheet
      }
    }
    if (await copyText(url, tooLong
      ? "Link copied — it is long, some apps may cut it. Copy text or Download is safer."
      : "Share link copied — anyone with it can read this note.")) {
      setShareNote(null);
    }
  }

  const shareInfo = shareNote
    ? shareUrl(typeof window !== "undefined" ? window.location.origin : "", shareNote.body, shareNote.createdAt)
    : null;

  return (
    <div style={{
      position: "relative", minHeight: "100dvh", color: "#e8eef7",
      display: "flex", flexDirection: "column", ...wrapBackground("hero-plate", 0.96),
    }}>
      <div style={{
        position: "relative", zIndex: 1, display: "flex", flexDirection: "column", flex: 1,
        minHeight: 0, maxWidth: 640, width: "100%", margin: "0 auto", boxSizing: "border-box",
        padding: "1rem 1rem calc(7.5rem + env(safe-area-inset-bottom))",
      }}>
        {editing ? (
          <>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.9rem", marginBottom: "0.7rem", flexWrap: "wrap" }}>
              <Orb label="Notes" wrap="list-card" glyph="←" onClick={closeEditor} />
              <div style={{ flex: 1 }} />
              <Orb label="Share" wrap="share-orb" glyph="↗" gold disabled={!editing.body.trim()}
                onClick={() => setShareNote(editing)} />
              <Orb label="Copy" wrap="copy-orb" glyph="⧉" disabled={!editing.body.trim()}
                onClick={() => copyText(editing.body, "Note text copied.")} />
              <Orb label="Save file" wrap="download-orb" glyph="↓" disabled={!editing.body.trim()}
                onClick={() => { downloadNote(editing.body, "txt"); say("Downloaded as a text file."); }} />
              <Orb label="Delete" wrap="empty-state" glyph="✕" onClick={() => deleteNote(editing)} />
            </div>
            <textarea
              value={editing.body}
              onChange={(e) => editBody(e.target.value)}
              placeholder="Start writing…"
              autoFocus
              aria-label="Note text"
              style={{
                flex: 1, minHeight: "46dvh", resize: "none", borderRadius: 16,
                border: "1px solid rgba(255,217,122,0.35)", color: "#f1f5f9",
                padding: "1rem", fontSize: "1.05rem", lineHeight: 1.6, outline: "none",
                boxSizing: "border-box", width: "100%", ...wrapBackground("editor-parchment", 0.97),
              }}
            />
            <div style={{ marginTop: "0.6rem", fontSize: "0.8rem", color: "#9fb0c9" }}>
              {editing.body.trim()
                ? (saveOk ? "Saved on this device and synced to your account when signed in." : "This device blocked saving — download the note to keep it.")
                : "Empty notes are thrown away when you go back."}
            </div>
          </>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.9rem", marginBottom: "0.8rem" }}>
              <h1 style={{
                margin: 0, fontSize: "2rem", fontWeight: 900, lineHeight: 1.1, flex: 1,
                backgroundImage: "linear-gradient(100deg,#ffd97a,#7dd7ff 55%,#c084fc)",
                WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
              }}>
                Notepad
              </h1>
              <Orb label="Info" wrap="info-orb" glyph="i" onClick={toggleInfo} size={48} />
              <Orb label="New" wrap="new-orb" glyph="+" gold onClick={startNew} size={48} />
            </div>
            {showInfo && (
              <div style={{
                borderRadius: 14, border: "1px solid rgba(125,215,255,0.35)", padding: "0.8rem 1rem",
                fontSize: "0.88rem", lineHeight: 1.55, marginBottom: "0.8rem", color: "#dbeafe",
                ...wrapBackground("list-card", 0.97),
              }}>
                Saved on this device and synced to your account when signed in.
                Tap <strong>Share</strong> on any note to send it outside Olympus —
                the link itself carries the note, so anyone holding the link can
                read it, and sharing stores no extra copy.
              </div>
            )}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes…"
              aria-label="Search notes"
              style={{
                border: "1px solid rgba(125,215,255,0.3)", borderRadius: 999, color: "#f1f5f9",
                padding: "0.65rem 1.1rem", fontSize: "0.95rem", outline: "none",
                marginBottom: "0.9rem", width: "100%", boxSizing: "border-box",
                ...wrapBackground("search-plate", 0.97),
              }}
            />
            {filtered.length === 0 ? (
              <div style={{
                textAlign: "center", color: "#9fb0c9", padding: "2.6rem 1rem",
                fontSize: "0.95rem", lineHeight: 1.7, borderRadius: 16,
                border: "1px solid rgba(125,215,255,0.2)", ...wrapBackground("empty-state", 0.96),
              }}>
                {query ? (
                  <>No notes match “{query}”.</>
                ) : (
                  <>Nothing here yet.<br />Tap the <strong style={{ color: "#ffd97a" }}>New</strong> orb to write your first note.</>
                )}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", overflowY: "auto", minHeight: 0 }}>
                {filtered.map((n) => (
                  <div
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setEditingId(n.id)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setEditingId(n.id); }}
                    aria-label={`Open note: ${noteTitle(n.body)}`}
                    style={{
                      border: "1px solid rgba(125,215,255,0.22)", borderRadius: 16,
                      padding: "0.8rem 1rem", cursor: "pointer", ...wrapBackground("list-card", 0.97),
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "1rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {noteTitle(n.body)}
                    </div>
                    {noteSnippet(n.body) && (
                      <div style={{ color: "#9fb0c9", fontSize: "0.88rem", marginTop: "0.25rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {noteSnippet(n.body)}
                      </div>
                    )}
                    <div style={{ display: "flex", alignItems: "flex-end", gap: "0.8rem", marginTop: "0.45rem" }}>
                      <div style={{ color: "#7d8da6", fontSize: "0.75rem", flex: 1, paddingBottom: 6 }}>
                        {fmtDate(n.updatedAt)}
                      </div>
                      <Orb label="Share" wrap="share-orb" glyph="↗" size={40} gold
                        onClick={(e) => { e.stopPropagation(); setShareNote(n); }} />
                      <Orb label="Delete" wrap="empty-state" glyph="✕" size={40}
                        onClick={(e) => { e.stopPropagation(); deleteNote(n); }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {deleted && (
          <div style={{
            position: "fixed", left: "50%", transform: "translateX(-50%)",
            bottom: "calc(9.5rem + env(safe-area-inset-bottom))", zIndex: 5,
            display: "flex", alignItems: "center", gap: "0.9rem", borderRadius: 999,
            border: "1px solid rgba(255,217,122,0.5)", padding: "0.45rem 0.6rem 0.45rem 1.1rem",
            fontSize: "0.88rem", ...wrapBackground("list-card", 0.98),
          }}>
            <span>Note deleted</span>
            <Orb label="Undo" wrap="copy-orb" glyph="↩" size={40} gold onClick={undoDelete} />
          </div>
        )}

        {status && (
          <div role="status" style={{
            position: "fixed", left: "50%", transform: "translateX(-50%)",
            bottom: "calc(9.5rem + env(safe-area-inset-bottom))", zIndex: 6, maxWidth: "92vw",
            borderRadius: 999, border: "1px solid rgba(125,215,255,0.45)",
            padding: "0.55rem 1.1rem", fontSize: "0.86rem", textAlign: "center",
            ...wrapBackground("search-plate", 0.98),
          }}>
            {status}
          </div>
        )}

        {shareNote && (
          <div
            role="dialog" aria-label="Share note"
            style={{
              position: "fixed", inset: 0, zIndex: 7, background: "rgba(2,6,17,0.72)",
              display: "flex", alignItems: "flex-end", justifyContent: "center",
            }}
            onClick={() => setShareNote(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%", maxWidth: 640, boxSizing: "border-box", borderRadius: "22px 22px 0 0",
                border: "1px solid rgba(255,215,0,0.4)", padding: "1.1rem 1rem calc(9rem + env(safe-area-inset-bottom))",
                ...wrapBackground("shared-note-plate", 0.98),
              }}
            >
              <div style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: "0.35rem" }}>
                Share “{noteTitle(shareNote.body)}”
              </div>
              <div style={{ fontSize: "0.86rem", lineHeight: 1.55, color: "#cbd5e1", marginBottom: "0.9rem", paddingRight: "5.2rem" }}>
                The link itself carries this note — anyone holding it can read it.
                Sharing stores no extra copy on a server.
                {shareInfo && shareInfo.tooLong
                  ? " This note is long, so some apps may cut the link; Copy text or Save file is safer."
                  : ""}
              </div>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
                <Orb label="Share…" wrap="share-orb" glyph="↗" gold onClick={() => shareExternally(shareNote)} />
                <Orb label="Copy link" wrap="copy-orb" glyph="⧉"
                  onClick={async () => { if (await copyText(shareInfo.url, "Share link copied.")) setShareNote(null); }} />
                <Orb label="Copy text" wrap="list-card" glyph="≡"
                  onClick={async () => { if (await copyText(shareNote.body, "Note text copied.")) setShareNote(null); }} />
                <Orb label="Save file" wrap="download-orb" glyph="↓"
                  onClick={() => { downloadNote(shareNote.body, "txt"); say("Downloaded as a text file."); setShareNote(null); }} />
                <Orb label="Close" wrap="empty-state" glyph="✕" onClick={() => setShareNote(null)} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
