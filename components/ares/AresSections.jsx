// Ares orb sections (Merlin, Dec 1): the plain-circle orb dock, the foldable
// section shells, and the single section registry — extracted from
// app/ares/page.jsx so the orb UI can be probed on its own (the console
// itself is owner-gated, so no headless browser can reach it).
// The registry is the single source of truth: the dock and the shells
// both read it, so a section can never have an orb without a shell.
// Glyphs are inline SVG (zero image weight, no video wraps), following
// the page's existing AresGlyph pattern. AresGlyph, GlyphShield and
// GlyphRefresh are the page's originals, moved here verbatim.

// ATHENA interior treatment: inline SVG glyph set (zero image weight).
export function AresGlyph({ size = 14, className, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}
      className={className}>
      {children}
    </svg>
  );
}
export const GlyphShield = ({ size = 30 }) => (
  <AresGlyph size={size}>
    <path d="M12 3 L20 6 V11 C20 16 16.6 19.4 12 21 C7.4 19.4 4 16 4 11 V6 Z" />
    <path d="M9 11.5 L11.4 14 L15.4 9.6" />
  </AresGlyph>
);
export const GlyphRefresh = () => (
  <AresGlyph>
    <path d="M20 12 a8 8 0 1 1 -2.34 -5.66" />
    <path d="M20 3.5 V8 H15.5" />
  </AresGlyph>
);
const GlyphChevron = ({ size = 14, className }) => (
  <AresGlyph size={size} className={className}>
    <path d="M6 9.5 L12 15.5 L18 9.5" />
  </AresGlyph>
);
// Section glyphs: one centred symbol per console section, same inline-SVG
// pattern as the rest of the page (zero image weight, no video wraps).
const GlyphGauge = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M4 15 a8 8 0 0 1 16 0" />
    <path d="M12 15 L16.5 9.5" />
  </AresGlyph>
);
const GlyphToggle = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M4 8 h10" />
    <circle cx="17" cy="8" r="2.2" />
    <path d="M10 16 h10" />
    <circle cx="7" cy="16" r="2.2" />
  </AresGlyph>
);
const GlyphTrophy = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M8 4 h8 v4.5 a4 4 0 0 1 -8 0 Z" />
    <path d="M8 5.5 H5.5 a2.5 2.5 0 0 0 2.5 4" />
    <path d="M16 5.5 h2.5 a2.5 2.5 0 0 1 -2.5 4" />
    <path d="M12 12.5 V16" />
    <path d="M8.5 20 h7" />
  </AresGlyph>
);
const GlyphHex = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M12 3 L19 7.5 V16.5 L12 21 L5 16.5 V7.5 Z" />
    <circle cx="12" cy="12" r="1.6" />
  </AresGlyph>
);
const GlyphTerminal = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M4 5 h16 v14 H4 Z" />
    <path d="M7.5 9.5 L10.5 12 L7.5 14.5" />
    <path d="M13 15 h4" />
  </AresGlyph>
);
const GlyphPeople = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <circle cx="8.5" cy="9" r="3" />
    <path d="M3.5 19 c.8 -3.2 2.8 -4.5 5 -4.5 s4.2 1.3 5 4.5" />
    <circle cx="16.5" cy="9.5" r="2.4" />
    <path d="M15.5 14.7 c2.6 -.3 4.4 1 5 4.3" />
  </AresGlyph>
);
const GlyphCheck = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <rect x="6" y="4.5" width="12" height="16" rx="2" />
    <path d="M9.5 12.5 L11.5 14.5 L15 10" />
  </AresGlyph>
);
const GlyphBars = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M6 20 V13" />
    <path d="M12 20 V6" />
    <path d="M18 20 V9" />
    <path d="M4 20 h16" />
  </AresGlyph>
);
const GlyphPulse = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M3 12 h4 l2 -5 4 10 2.5 -5 H21" />
  </AresGlyph>
);
const GlyphBook = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M4 6.5 C7 5 10 5 12 6.5 C14 5 17 5 20 6.5 V19 C17 17.5 14 17.5 12 19 C10 17.5 7 17.5 4 19 Z" />
    <path d="M12 6.5 V19" />
  </AresGlyph>
);
const GlyphList = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M10 6 h10" />
    <path d="M10 12 h10" />
    <path d="M10 18 h10" />
    <circle cx="5.5" cy="6" r="1" fill="currentColor" />
    <circle cx="5.5" cy="12" r="1" fill="currentColor" />
    <circle cx="5.5" cy="18" r="1" fill="currentColor" />
  </AresGlyph>
);
const GlyphUser = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <circle cx="12" cy="8" r="3.4" />
    <path d="M5 20 c.9 -3.8 3.6 -5 7 -5 s6.1 1.2 7 5" />
  </AresGlyph>
);
const GlyphTarget = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="3" />
    <path d="M12 1.5 V5" />
    <path d="M12 19 v3.5" />
    <path d="M1.5 12 H5" />
    <path d="M19 12 h3.5" />
  </AresGlyph>
);
const GlyphChat = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M4 6 h16 v11 h-9.5 L7 20.5 V17 H4 Z" />
    <circle cx="9" cy="11.5" r="0.9" fill="currentColor" />
    <circle cx="12" cy="11.5" r="0.9" fill="currentColor" />
    <circle cx="15" cy="11.5" r="0.9" fill="currentColor" />
  </AresGlyph>
);
const GlyphSigma = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M17 6 H7 l6 6 -6 6 h10" />
  </AresGlyph>
);
const GlyphRadio = ({ size = 14 }) => (
  <AresGlyph size={size}>
    <path d="M12 18 V7" />
    <circle cx="12" cy="18" r="1.3" fill="currentColor" />
    <path d="M8 10.5 a5.5 5.5 0 0 1 8 0" />
    <path d="M5.5 8 a9 9 0 0 1 13 0" />
  </AresGlyph>
);


export const ARES_SECTIONS = [
  { id: 'threat', title: 'Threat level', label: 'Threat', glyph: GlyphGauge },
  { id: 'modules', title: 'Defense modules', label: 'Modules', glyph: GlyphToggle },
  { id: 'top-lists', title: 'Top lists', label: 'Top lists', glyph: GlyphTrophy },
  { id: 'hive', title: 'The Hive', label: 'Hive', glyph: GlyphHex },
  { id: 'command', title: 'Command space', label: 'Command', glyph: GlyphTerminal },
  { id: 'cohorts', title: 'Cohorts', label: 'Cohorts', glyph: GlyphPeople },
  { id: 'review', title: 'Gold-label review', label: 'Review', glyph: GlyphCheck },
  { id: 'scaling', title: 'Scaling policy', label: 'Scaling', glyph: GlyphBars },
  { id: 'events', title: 'Recent events', label: 'Events', glyph: GlyphPulse },
  { id: 'learning', title: 'Sentinel Learning', label: 'Learning', glyph: GlyphBook },
  { id: 'lists', title: 'Allowlist & bans', label: 'Lists', glyph: GlyphList },
  { id: 'users', title: 'Registered users', label: 'Users', glyph: GlyphUser },
  { id: 'attack', title: 'Attack sources', label: 'Attack', glyph: GlyphTarget },
  { id: 'molly', title: 'Molly', label: 'Molly', glyph: GlyphChat },
  { id: 'duomath', title: 'DuoMath codec', label: 'DuoMath', glyph: GlyphSigma },
  { id: 'broadcast', title: 'Broadcast studio', label: 'Broadcast', glyph: GlyphRadio },
];

// One foldable shell per console section. The shell owns the fold display
// only — the panel inside stays mounted (its data keeps refreshing on the
// 15 s tick and its own state survives a fold); the body is just hidden.
export function AresSection({ id, title, glyph: Glyph, open, onToggle, className, children }) {
  return (
    <section id={`ares-section-${id}`} data-section={id} data-open={open ? 'true' : 'false'}
      className={`ares-panel ${className || ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        aria-controls={`ares-body-${id}`}
        aria-label={open ? `Minimize ${title}` : `Expand ${title}`}
        className="flex w-full items-center justify-between gap-2 px-2 pb-1 pt-1 text-left">
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-fuchsia-300/90"><Glyph size={14} /></span>
          <span className="truncate text-xs font-bold uppercase tracking-[0.25em] text-zinc-400">{title}</span>
        </span>
        <GlyphChevron size={14} className={`shrink-0 text-zinc-500 transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      <div id={`ares-body-${id}`} className={open ? '' : 'hidden'}>
        {children}
      </div>
    </section>
  );
}

// The sticky orb dock under the console header: one plain-circle orb per
// console section, in registry order. An orb opens its section (and scrolls
// it into view); folding is via the section's own shell header.
export function AresOrbDock({ openSections, onOpen }) {
  return (
    <div className="ares-orb-dock" role="navigation" aria-label="Ares sections">
      {ARES_SECTIONS.map((s) => {
        const Glyph = s.glyph;
        const open = !!openSections[s.id];
        return (
          <button key={s.id} type="button" onClick={() => onOpen(s.id)}
            data-section-orb={s.id} data-open={open ? 'true' : 'false'}
            aria-label={`Open ${s.title} section`} title={s.title}
            className="ares-orb">
            <span className="ares-orb-circle"><Glyph size={20} /></span>
            <span className="ares-orb-label">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
