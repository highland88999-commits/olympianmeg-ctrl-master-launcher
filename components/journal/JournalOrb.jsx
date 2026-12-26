"use client";

// Plain circle orb, glyph inside, label beneath — every Journal
// action, shared by the chronicle page and the thought lattice so
// the two surfaces never grow duplicate button code.

export default function JournalOrb({
  label, glyph, onClick, href, active, disabled, testId, ariaLabel,
  accent, type = "button", wrapImage,
}) {
  const style = {
    width: 56, height: 56, borderRadius: "50%", flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "center",
    background: active
      ? "radial-gradient(circle at 35% 30%, #fff3c4, #ffd700 45%, #c9962e 80%)"
      : wrapImage
        ? `linear-gradient(rgba(5,0,17,0.35), rgba(5,0,17,0.55)), url('${wrapImage}') center / cover no-repeat, #1c160c`
        : "radial-gradient(circle at 35% 30%, #3a2f1a, #1c160c 72%)",
    color: active ? "#201600" : (accent || "#e8c15a"),
    border: `2px solid ${active ? "#f5c542" : "rgba(232,193,90,0.45)"}`,
    fontSize: 22, fontWeight: 800, cursor: disabled ? "default" : "pointer",
    textDecoration: "none", boxSizing: "border-box", padding: 0,
    opacity: disabled ? 0.45 : 1,
    boxShadow: active ? "0 0 14px rgba(255,200,60,0.35)" : "none",
    textShadow: wrapImage && !active ? "0 1px 6px rgba(0,0,0,0.9)" : "none",
  };
  const inner = href ? (
    <a href={href} data-testid={testId} aria-label={ariaLabel || label} style={style}>{glyph}</a>
  ) : (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      aria-label={ariaLabel || label}
      aria-pressed={active != null ? Boolean(active) : undefined}
      style={style}
    >
      {glyph}
    </button>
  );
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 4, width: 76 }}>
      {inner}
      <span style={{ fontSize: 12, color: "#cbbd97", textAlign: "center", lineHeight: 1.25, maxWidth: 76, overflowWrap: "anywhere" }}>{label}</span>
    </span>
  );
}
