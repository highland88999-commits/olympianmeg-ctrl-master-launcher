"use client";

import { useState } from "react";
import { formatEntryTimestamp, entryWasEdited } from "@/lib/journal/entries";
import { moodOf, weatherOf, stickerGlyph } from "@/lib/journal/chronicle";

/**
 * JournalEntryCard — one parchment chronicle page: automatic
 * timestamp, optional title, body, device-side mood/weather/tags/
 * photo/stickers, and circle-orb Edit / Delete. Edit happens inline
 * (title + body, Save / Cancel orbs); Delete asks first. Pure flow
 * layout, min-w-0 text runs — nothing overlaps at any width.
 */

function CardOrb({ label, glyph, onClick, disabled, danger }) {
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 4, width: 76 }}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        style={{
          width: 56, height: 56, borderRadius: "50%", flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "radial-gradient(circle at 35% 30%, #3a2f1a, #1c160c 72%)",
          color: danger ? "#ff9e8a" : "#e8c15a",
          border: `2px solid ${danger ? "rgba(255,120,90,0.55)" : "rgba(232,193,90,0.45)"}`,
          fontSize: 22, fontWeight: 800, cursor: "pointer",
          boxSizing: "border-box", padding: 0, opacity: disabled ? 0.45 : 1,
        }}
      >
        {glyph}
      </button>
      <span style={{ fontSize: 12, textAlign: "center", lineHeight: 1.25, maxWidth: 76, overflowWrap: "anywhere", opacity: 0.75 }}>
        {label}
      </span>
    </span>
  );
}

export default function JournalEntryCard({
  entry, onSave, onDelete, busy,
  meta = {}, tone, fontFamily, pageLayout = "chronicle", coverStickers = [],
}) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");

  function startEdit() {
    setDraftTitle(entry.title || "");
    setDraftBody(entry.body || "");
    setEditing(true);
  }

  async function saveEdit() {
    const saved = await onSave(entry.id, { title: draftTitle, body: draftBody });
    if (saved) setEditing(false);
  }

  function askDelete() {
    if (window.confirm("Delete this journal entry? This cannot be undone.")) {
      onDelete(entry.id);
    }
  }

  const paper = tone?.paper || "#f3e5c3";
  const ink = tone?.ink || "#3a2a14";
  const edge = tone?.edge || "#d9c08a";
  const mood = moodOf(meta.mood);
  const weather = weatherOf(meta.weather);
  const stickers = [...(meta.stickers || []), ...coverStickers].slice(0, 8);
  const minimal = pageLayout === "minimal";

  return (
    <article
      className="flex h-full min-w-0 flex-col gap-3 p-5"
      style={{
        background: minimal ? "transparent" : paper,
        color: minimal ? "#f2f0ff" : ink,
        border: minimal ? "1px solid rgba(255,255,255,0.14)" : `1px solid ${edge}`,
        borderRadius: pageLayout === "cards" ? 20 : 6,
        fontFamily: fontFamily || "Georgia, serif",
        boxShadow: minimal ? "none" : "inset 0 0 40px rgba(120,85,30,0.18)",
      }}
      data-testid={`journal-entry-${entry.id}`}
    >
      <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <time className="text-xs font-semibold tracking-wide" style={{ opacity: 0.75 }}>
          {formatEntryTimestamp(entry.created_at)}
        </time>
        {entryWasEdited(entry) && (
          <span className="rounded-full border px-2 py-0.5 text-[11px]" style={{ borderColor: edge }}>
            edited
          </span>
        )}
        {mood && <span className="text-xs">{mood.glyph} {mood.label}</span>}
        {weather && <span className="text-xs">{weather.glyph} {weather.label}</span>}
        {stickers.length > 0 && (
          <span aria-label="Stickers" className="text-base">{stickers.map(stickerGlyph).join(" ")}</span>
        )}
      </header>

      {meta.photo && !editing && (
        <img src={meta.photo} alt="Entry photo" className="max-h-64 w-full rounded-lg object-cover" />
      )}

      {editing ? (
        <div className="flex min-w-0 flex-col gap-3">
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Title (optional)"
            maxLength={200}
            className="w-full min-w-0 rounded-lg border border-black/20 bg-white/60 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
          />
          <textarea
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            rows={6}
            className="w-full min-w-0 resize-y rounded-lg border border-black/20 bg-white/60 px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus:outline-none"
          />
          <div className="flex flex-wrap gap-3">
            <CardOrb label="Save" glyph="✓" onClick={saveEdit} disabled={busy || !draftBody.trim()} />
            <CardOrb label="Cancel" glyph="✕" onClick={() => setEditing(false)} disabled={busy} />
          </div>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {entry.title && (
            <h3 className="min-w-0 break-words text-lg font-bold">{entry.title}</h3>
          )}
          <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">
            {entry.body}
          </p>
          {meta.tags && meta.tags.length > 0 && (
            <p className="text-xs" style={{ opacity: 0.75 }}>
              {meta.tags.map((t) => `#${t}`).join(" ")}
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <CardOrb label="Edit" glyph="✎" onClick={startEdit} disabled={busy} />
            <CardOrb label="Delete" glyph="✕" onClick={askDelete} disabled={busy} danger />
          </div>
        </div>
      )}
    </article>
  );
}
