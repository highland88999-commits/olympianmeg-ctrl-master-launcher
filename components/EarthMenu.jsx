'use client';
// components/EarthMenu.jsx
// The Earth menu (Merlin Dec 29 2026), shared by /skyscraper
// (plaza Earth) and the hub (Earth planet): clicking Earth opens
// it where you are, no travel. One list from
// lib/planets/earth-menu.js — Earth versions, other planets,
// moons, solar creation system. Plain circle orbs, labels beside,
// card scrolls on small phones so nothing overlaps or runs off.
import { EARTH_MENU_SECTIONS } from '@/lib/planets/earth-menu';

export default function EarthMenu({
  onPick,
  onClose,
  earth1Disabled = false,
  earth1Note = null,
  footer = null,
}) {
  const pick = (entry) => {
    if (onPick) onPick(entry);
    else window.location.assign(entry.route);
  };
  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: 2147483001, background: 'rgba(2,6,16,0.72)' }}
      role="dialog"
      aria-label="Earth menu"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-slate-900/90 p-5 text-center shadow-2xl backdrop-blur-sm max-h-[calc(100dvh-2rem)] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 text-2xl font-extrabold text-amber-200">Choose your Earth</div>
        <div className="mb-4 text-sm text-slate-300">Earths, planets, moons — one tap.</div>
        {EARTH_MENU_SECTIONS.map((section) => (
          <div key={section.id} className="mb-4 text-left">
            <div className="mb-2 text-xs font-bold uppercase tracking-widest text-sky-300">
              {section.title}
            </div>
            {section.entries.map((entry) => {
              const disabled = entry.id === 'earth-1' && earth1Disabled;
              return (
                <button
                  key={entry.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(entry)}
                  className="mb-2 flex w-full items-center gap-3 text-left text-white disabled:opacity-60"
                  style={{ background: 'transparent', border: 'none', padding: 0, cursor: disabled ? 'default' : 'pointer' }}
                >
                  <span
                    aria-hidden="true"
                    className="flex shrink-0 items-center justify-center rounded-full text-xl"
                    style={{
                      width: 52, height: 52,
                      border: '2px solid rgba(212,175,55,0.85)',
                      background: 'rgba(15,23,42,0.9)',
                    }}
                  >
                    {entry.glyph}
                  </span>
                  <span>
                    <span className="block text-base font-bold">{entry.label}</span>
                    <span className="block text-sm text-slate-300">
                      {entry.id === 'earth-1' && earth1Note ? earth1Note : entry.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        <button
          type="button"
          onClick={onClose}
          className="mb-2 rounded-full px-5 py-2 text-sm font-bold uppercase tracking-widest text-amber-200"
          style={{ border: '2px solid rgba(212,175,55,0.85)', background: 'rgba(15,23,42,0.9)' }}
        >
          Not now
        </button>
        {footer}
      </div>
    </div>
  );
}
