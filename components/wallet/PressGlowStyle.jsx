'use client';

// components/wallet/PressGlowStyle.jsx
// Press glow (Merlin, Dec 15, 2026): every button lights up while
// pressed so it is obvious what is being pressed and that it is
// working. Scoped to a page root class so it never leaks into game
// HUDs (those carry their own orb press glow). Works for tap, mouse
// hold, and keyboard focus-visible.

export default function PressGlowStyle({ scope }) {
  const s = `.${scope}`;
  return (
    <style>{`
      ${s} button, ${s} a[href], ${s} select, ${s} input[type="submit"] {
        transition: filter 90ms ease, box-shadow 90ms ease, transform 90ms ease;
      }
      ${s} button:active:not(:disabled),
      ${s} a[href]:active,
      ${s} input[type="submit"]:active:not(:disabled) {
        filter: brightness(1.45) saturate(1.2);
        box-shadow: 0 0 0 2px rgba(255,255,255,0.85), 0 0 22px rgba(56,189,248,0.85), 0 0 44px rgba(251,191,36,0.45);
        transform: scale(0.97);
      }
      ${s} button:focus-visible, ${s} a[href]:focus-visible,
      ${s} select:focus-visible, ${s} input:focus-visible {
        outline: 2px solid rgba(56,189,248,0.9);
        outline-offset: 2px;
        box-shadow: 0 0 18px rgba(56,189,248,0.55);
      }
      @media (prefers-reduced-motion: reduce) {
        ${s} button, ${s} a[href] { transition: none; }
        ${s} button:active:not(:disabled), ${s} a[href]:active { transform: none; }
      }
    `}</style>
  );
}
