'use client';

// The Survivors Playbook lives IN Alexandria as a free house artifact and
// loads AS the Alexandria reader. This old address deep-links straight
// into that reader — same finished book, no separate reader anymore.
import { useEffect } from "react";
import { PLAYBOOK_READER_URL } from "@/lib/alexandria/house-books";
import { playbookWrapStyle } from "@/lib/playbook/wraps";

export default function PlaybookRedirect() {
  useEffect(() => {
    window.location.replace(PLAYBOOK_READER_URL);
  }, []);
  return (
    <main style={{ minHeight: "100dvh", background: "#050507", color: "#E0E0E0",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: 22, padding: 24, textAlign: "center",
      boxSizing: "border-box" }}>
      <h1 style={{ color: "#FFD700", letterSpacing: 3, textTransform: "uppercase",
        fontSize: "clamp(1.4rem, 6vw, 2.4rem)", margin: 0 }}>
        The Survivors Playbook
      </h1>
      <p style={{ margin: 0, lineHeight: 1.8, maxWidth: 520 }}>
        By Merlin Ambros. This finished book lives in Alexandria, free.
        Opening it in the Alexandria reader…
      </p>
      <a href={PLAYBOOK_READER_URL} aria-label="Read free in Alexandria"
        style={{ ...playbookWrapStyle("cover-plate"), width: 76, height: 76,
          borderRadius: "50%", border: "2px solid #FFD700", color: "#FFD700",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 26, textDecoration: "none" }}>▶</a>
      <span style={{ fontFamily: "monospace", fontSize: 11, letterSpacing: 2,
        textTransform: "uppercase", color: "#cfe8ec" }}>Read free</span>
      <a href="/alexandria" style={{ color: "#00f2ff", fontFamily: "monospace",
        letterSpacing: 2, textTransform: "uppercase", fontSize: 12 }}>
        Alexandria library
      </a>
    </main>
  );
}
