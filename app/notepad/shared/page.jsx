"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { noteTitle, noteFileName, noteFromHash } from "@/lib/notepad/share";
import { wrapBackground, orbFace } from "@/lib/notepad/wraps";

/**
 * Shared note view — the note arrives in the URL fragment, which browsers
 * never send to a server. Read-only; the reader can save their own copy
 * into their Notepad, copy the text, or download it.
 */

function Orb({ label, wrap, glyph, onClick, gold }) {
  return (
    <button
      type="button" onClick={onClick} aria-label={label}
      style={{
        background: "none", border: "none", padding: 0, cursor: "pointer",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
        flex: "0 0 auto", WebkitTapHighlightColor: "transparent",
      }}
    >
      <span aria-hidden="true" style={{
        width: 54, height: 54, borderRadius: "50%",
        border: `2px solid ${gold ? "rgba(255,215,0,0.85)" : "rgba(125,215,255,0.55)"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 22, color: "#f1f5f9", fontWeight: 800,
        boxShadow: gold ? "0 0 14px rgba(255,215,0,0.35)" : "0 0 10px rgba(125,215,255,0.22)",
        ...orbFace(wrap),
      }}>{glyph}</span>
      <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#cbd5e1", lineHeight: 1.1, textAlign: "center", maxWidth: 76 }}>
        {label}
      </span>
    </button>
  );
}

export default function SharedNotePage() {
  const [note, setNote] = useState(undefined); // undefined=reading, null=bad link
  const [status, setStatus] = useState("");

  useEffect(() => {
    setNote(noteFromHash(window.location.hash));
  }, []);

  async function saveCopy() {
    if (!note) return;
    let uid = null;
    try {
      const { data } = await supabase.auth.getSession();
      uid = (data && data.session && data.session.user && data.session.user.id) || null;
    } catch { uid = null; }
    const key = `olympus:notepad:${uid || "guest"}`;
    try {
      const arr = JSON.parse(window.localStorage.getItem(key) || "[]");
      const notes = Array.isArray(arr) ? arr : [];
      const now = Date.now();
      const id = globalThis.crypto && globalThis.crypto.randomUUID
        ? globalThis.crypto.randomUUID() : `n-${now}-${Math.floor(Math.random() * 1e6)}`;
      notes.unshift({ id, body: note.body, createdAt: note.createdAt || now, updatedAt: now });
      window.localStorage.setItem(key, JSON.stringify(notes));
      setStatus("Saved to your Notepad on this device.");
    } catch {
      setStatus("This device blocked saving — copy the text or download it instead.");
    }
  }
  async function copyText() {
    try {
      await navigator.clipboard.writeText(note.body);
      setStatus("Note text copied.");
    } catch {
      setStatus("Copy was blocked by the browser — download the note instead.");
    }
  }
  function download() {
    const blob = new Blob([note.body], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = noteFileName(note.body, "txt");
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setStatus("Downloaded as a text file.");
  }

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
        <h1 style={{
          margin: "0 0 0.8rem", fontSize: "1.6rem", fontWeight: 900, lineHeight: 1.15,
          backgroundImage: "linear-gradient(100deg,#ffd97a,#7dd7ff 55%,#c084fc)",
          WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
        }}>
          {note ? noteTitle(note.body) : "Shared note"}
        </h1>
        {note === undefined ? (
          <div style={{ color: "#9fb0c9", fontSize: "0.95rem" }}>Opening the note…</div>
        ) : note === null ? (
          <div style={{
            borderRadius: 16, border: "1px solid rgba(125,215,255,0.25)", padding: "1.4rem 1.1rem",
            fontSize: "0.95rem", lineHeight: 1.65, color: "#dbeafe", ...wrapBackground("empty-state", 0.97),
          }}>
            This share link is broken or incomplete — the note itself travels inside
            the link, so a cut-off link cannot be opened. Ask the sender to share it
            again, or to send the note as text or a file.
          </div>
        ) : (
          <>
            <div style={{
              flex: 1, minHeight: "42dvh", overflowY: "auto", borderRadius: 16,
              border: "1px solid rgba(192,132,252,0.4)", padding: "1rem",
              fontSize: "1.05rem", lineHeight: 1.65, whiteSpace: "pre-wrap", wordBreak: "break-word",
              boxSizing: "border-box", ...wrapBackground("shared-note-plate", 0.97),
            }}>
              {note.body}
            </div>
            <div style={{ fontSize: "0.8rem", color: "#9fb0c9", marginTop: "0.6rem", lineHeight: 1.5 }}>
              Someone shared this note with you. It travelled inside the link — no
              copy is kept on a server.
              {note.createdAt ? ` Written ${new Date(note.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.` : ""}
            </div>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "0.9rem" }}>
              <Orb label="Save copy" wrap="new-orb" glyph="+" gold onClick={saveCopy} />
              <Orb label="Copy text" wrap="copy-orb" glyph="⧉" onClick={copyText} />
              <Orb label="Save file" wrap="download-orb" glyph="↓" onClick={download} />
              <Orb label="Notepad" wrap="list-card" glyph="←"
                onClick={() => { window.location.href = "/notepad"; }} />
            </div>
          </>
        )}
        {status && (
          <div role="status" style={{
            marginTop: "0.9rem", borderRadius: 999, border: "1px solid rgba(125,215,255,0.45)",
            padding: "0.55rem 1.1rem", fontSize: "0.86rem", textAlign: "center",
            ...wrapBackground("search-plate", 0.98),
          }}>
            {status}
          </div>
        )}
      </div>
    </div>
  );
}
