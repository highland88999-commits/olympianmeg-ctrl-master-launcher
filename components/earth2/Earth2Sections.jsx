// Earth 2 orb sections (Merlin, Dec 4): the plain-circle orb dock, the
// foldable section shells, and the single section registry — mirroring
// the ARES sections-as-orbs round (components/ares/AresSections.jsx).
// The registry is the single source of truth: the dock and the shells
// both read it, so a section can never have an orb without a shell.
// Glyphs are inline SVG (zero image weight, no video wraps), following
// the page's existing icon style. The world-HUD panels (CONTROLS,
// SECONDARY, ENVIRONMENTAL-INFORMATION) are NOT in this registry — they
// already collapse to their own orbs inside Earth2World (E2Panel); this
// dock covers the chamber menu only, one orb per chamber section.

// Inline-SVG glyph set (zero image weight).
export function Earth2Glyph({ size = 14, className, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}
      className={className}>
      {children}
    </svg>
  );
}
const GlyphChevron = ({ size = 14, className }) => (
  <Earth2Glyph size={size} className={className}>
    <path d="M6 9.5 L12 15.5 L18 9.5" />
  </Earth2Glyph>
);
// Section glyphs: one centred symbol per chamber section.
const GlyphUnlock = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
    <path d="M8 10.5 V7.5 a4 4 0 0 1 7.8 -1.2" />
    <circle cx="12" cy="15" r="1.2" fill="currentColor" />
  </Earth2Glyph>
);
const GlyphWalk = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <ellipse cx="8.5" cy="7.5" rx="2.6" ry="3.6" />
    <ellipse cx="15.5" cy="16.5" rx="2.6" ry="3.6" />
    <circle cx="5.8" cy="3.4" r="0.9" fill="currentColor" />
    <circle cx="18.2" cy="20.6" r="0.9" fill="currentColor" />
  </Earth2Glyph>
);
const GlyphPlane = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M3 15 L21 4.5 L14 20.5 L11 13.5 Z" />
    <path d="M11 13.5 L21 4.5" />
  </Earth2Glyph>
);
const GlyphBridge = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M3 20 H21" />
    <path d="M5 20 a7 6.5 0 0 1 14 0" />
    <path d="M5 20 V17.5" />
    <path d="M19 20 V17.5" />
    <path d="M12 13.5 V11" />
  </Earth2Glyph>
);
const GlyphMap = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M9 4 L3 6 V20 L9 18 L15 20 L21 18 V4 L15 6 Z" />
    <path d="M9 4 V18" />
    <path d="M15 6 V20" />
  </Earth2Glyph>
);
const GlyphPin = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M12 21 C7 16 5 12.6 5 9.5 a7 7 0 0 1 14 0 C19 12.6 17 16 12 21 Z" />
    <circle cx="12" cy="9.5" r="2.4" />
  </Earth2Glyph>
);
const GlyphFlame = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M12 3 C8.5 7 6 10 6 14 a6 6 0 0 0 12 0 C18 10 15.5 7 12 3 Z" />
    <path d="M12 10.5 C10.5 12.5 9.8 13.8 9.8 15.2 a2.2 2.2 0 0 0 4.4 0 C14.2 13.8 13.5 12.5 12 10.5 Z" />
  </Earth2Glyph>
);
const GlyphDoor = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M6 21 V5 a2 2 0 0 1 2 -2 h8 a2 2 0 0 1 2 2 V21" />
    <path d="M3 21 H21" />
    <circle cx="14.5" cy="12.5" r="1" fill="currentColor" />
  </Earth2Glyph>
);
const GlyphTag = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M3.5 12 V4.5 H12 L20.5 13 L13 20.5 Z" />
    <circle cx="8" cy="9" r="1.3" />
  </Earth2Glyph>
);
const GlyphBox = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M3 8 L12 3.5 L21 8 V16 L12 20.5 L3 16 Z" />
    <path d="M3 8 L12 12.5 L21 8" />
    <path d="M12 12.5 V20.5" />
  </Earth2Glyph>
);
const GlyphDrop = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <path d="M12 3 C12 3 5.5 11 5.5 15 a6.5 6.5 0 0 0 13 0 C18.5 11 12 3 12 3 Z" />
  </Earth2Glyph>
);
const GlyphPaw = ({ size = 14 }) => (
  <Earth2Glyph size={size}>
    <ellipse cx="12" cy="16.5" rx="5" ry="3.4" />
    <circle cx="6.3" cy="10.5" r="1.7" />
    <circle cx="12" cy="8.8" r="1.7" />
    <circle cx="17.7" cy="10.5" r="1.7" />
  </Earth2Glyph>
);

// One entry per chamber menu section, in page order. `title` is the
// section's own heading (the shell renders it — the old h2 is gone, so a
// title never appears twice). `titleClass` keeps each heading's colour.
// `anchor` is the element id the orb scrolls to: the two sections other
// code already scrolls to keep their legacy ids (draculas-exchange,
// dinosaur-bay); the rest use earth2-section-<id>.
export const EARTH2_SECTIONS = [
  { id: 'powers', title: 'EARTH 2 POWERS', label: 'Powers', glyph: GlyphUnlock, titleClass: 'text-purple-100' },
  { id: 'walk', title: 'WALK THE PLANET', label: 'Walk', glyph: GlyphWalk, titleClass: 'text-emerald-100' },
  { id: 'airport', title: 'TYRRELL FIELD — THE FLEET', label: 'Airport', glyph: GlyphPlane, titleClass: 'text-sky-100' },
  { id: 'crossings', title: 'THE CROSSINGS & THE WILD FLEET', label: 'Crossings', glyph: GlyphBridge, titleClass: 'text-emerald-100' },
  { id: 'map', title: 'THE PARCEL MAP', label: 'Map', glyph: GlyphMap, titleClass: 'text-zinc-100' },
  { id: 'parcel', title: 'THE PARCEL', label: 'Parcel', glyph: GlyphPin, titleClass: 'text-zinc-100' },
  { id: 'forge', title: 'THE GOLD FORGE', label: 'Forge', glyph: GlyphFlame, titleClass: 'text-orange-100' },
  { id: 'rent', title: 'RENT — THE HOUSE RULE', label: 'Rent', glyph: GlyphDoor, titleClass: 'text-zinc-100' },
  { id: 'land-sale', title: 'FIRST ROUND LAND SALE', label: 'Land Sale', glyph: GlyphTag, titleClass: 'text-amber-100' },
  { id: 'blueprints', title: 'YOUR BLUEPRINT SHELF', label: 'Blueprints', glyph: GlyphBox, titleClass: 'text-sky-100' },
  { id: 'exchange', title: 'DRACULA’S EXCHANGE', label: 'Exchange', glyph: GlyphDrop, titleClass: 'text-purple-100', anchor: 'draculas-exchange' },
  { id: 'dino-bay', title: 'DINOSAUR BAY', label: 'Dino Bay', glyph: GlyphPaw, titleClass: 'text-emerald-100', anchor: 'dinosaur-bay' },
];

// The scroll target for a section id (its anchor when it has a legacy one).
export function earth2SectionAnchor(id) {
  const s = EARTH2_SECTIONS.find((x) => x.id === id);
  return (s && s.anchor) || `earth2-section-${id}`;
}

// One foldable shell per chamber section. The shell owns the fold display
// only — the section inside stays mounted (its data keeps refreshing and
// its own state survives a fold); the body is just hidden. The shell's
// header IS the section heading: the old h2 is gone, the glyph + title +
// chevron replace it, so the page looks the same at first (all open).
export function Earth2Section({ id, title, glyph: Glyph, titleClass, anchor, open, onToggle, className, children }) {
  return (
    <section id={anchor || `earth2-section-${id}`} data-section={id} data-open={open ? 'true' : 'false'}
      className={className}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        aria-controls={`earth2-body-${id}`}
        aria-label={open ? `Minimize ${title}` : `Expand ${title}`}
        className="flex w-full items-center justify-between gap-2 pb-1 pt-1 text-left">
        <span className="flex min-w-0 items-center gap-2">
          <span className={titleClass || 'text-zinc-100'}><Glyph size={14} /></span>
          <span className={`truncate text-sm font-black tracking-[0.25em] ${titleClass || 'text-zinc-100'}`}>{title}</span>
        </span>
        <GlyphChevron size={14} className={`shrink-0 text-zinc-500 transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      <div id={`earth2-body-${id}`} className={open ? '' : 'hidden'}>
        {children}
      </div>
    </section>
  );
}

// The sticky orb dock under the chamber header: one plain-circle orb per
// chamber section, in registry order. An orb opens its section (and
// scrolls it into view); folding is via the section's own shell header.
export function Earth2OrbDock({ openSections, onOpen }) {
  return (
    <div className="sticky top-0 z-20 mt-5 flex flex-wrap gap-x-2.5 gap-y-2 rounded-2xl border border-white/10 bg-black/90 px-3 py-2.5 backdrop-blur-md"
      role="navigation" aria-label="Earth 2 sections">
      {EARTH2_SECTIONS.map((s) => {
        const Glyph = s.glyph;
        const open = !!openSections[s.id];
        return (
          <button key={s.id} type="button" onClick={() => onOpen(s.id)}
            data-section-orb={s.id} data-open={open ? 'true' : 'false'}
            aria-label={`Open ${s.title} section`} title={s.title}
            className="flex flex-col items-center gap-1 border-0 bg-transparent p-0">
            <span className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${open ? 'border-emerald-300/60 bg-emerald-400/15 text-emerald-200' : 'border-white/20 bg-white/5 text-zinc-300'} hover:border-emerald-300/70 hover:text-emerald-200`}>
              <Glyph size={20} />
            </span>
            <span className="max-w-16 text-center text-[10px] uppercase leading-tight tracking-wider text-zinc-400">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
