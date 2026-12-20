// lib/trifold/wraps.js — golden News wraps (Devan's program, Merlin Dec 19 2026).
// Interface wraps + one hero wrap per existing story (80 stories, 11 editions,
// inventoried from the public editions API Dec 19 2026). Art drops in at
// public/textures/trifold/ from mass-update round 2; opaque golden plates are
// the fallback so a missing file never leaves a hole or ghost text. Mirrored
// every edge; no magenta; no text in art — labels stay real DOM text.
export const TRIFOLD_INTERFACE_WRAPS = Object.freeze([
  {
    "id": "letter-wrap",
    "surface": "News title letter wrap",
    "path": "/textures/trifold/letter-wrap.jpg",
    "note": "Molten gold light flowing over black marble, bright even fill for title letters, seamless mirrored tile, no text"
  },
  {
    "id": "masthead",
    "surface": "Golden masthead plate",
    "path": "/textures/trifold/masthead.jpg",
    "note": "Grand golden newspaper masthead architecture, black and gold press hall, three folded papers fanned, no text"
  },
  {
    "id": "backdrop",
    "surface": "Page backdrop",
    "path": "/textures/trifold/backdrop.jpg",
    "note": "Near-black newsroom at night, warm gold desk lamps and stacked newspapers, quiet opaque centre, no text"
  },
  {
    "id": "story-card-plate",
    "surface": "Story card plate",
    "path": "/textures/trifold/story-card-plate.jpg",
    "note": "Black lacquer panel with thin gold rule lines and corner ornaments, seamless mirrored tile, calm behind headlines, no text"
  },
  {
    "id": "reader-plate",
    "surface": "Reader page plate",
    "path": "/textures/trifold/reader-plate.jpg",
    "note": "Warm black parchment panel with faint gold column rules, seamless mirrored tile, calm behind body text, no text"
  },
  {
    "id": "archive-plate",
    "surface": "Archive plate",
    "path": "/textures/trifold/archive-plate.jpg",
    "note": "Golden archive shelves of bound newspapers in a dark vault, quiet opaque centre, no text"
  },
  {
    "id": "lens-og",
    "surface": "The OG real lens",
    "path": "/textures/trifold/lens-og.jpg",
    "note": "Golden globe and printing press, real world newsroom, black and gold, no text"
  },
  {
    "id": "lens-ruin",
    "surface": "Ruin fiction lens",
    "path": "/textures/trifold/lens-ruin.jpg",
    "note": "Cracked golden newspaper tower under storm light, fictional ruin mood, black and gold, no text"
  },
  {
    "id": "lens-radiant",
    "surface": "Radiant fiction lens",
    "path": "/textures/trifold/lens-radiant.jpg",
    "note": "Radiant golden sunrise over a newspaper city, hopeful fictional mood, black and gold, no text"
  },
  {
    "id": "read-orb",
    "surface": "Read orb face",
    "path": "/textures/trifold/read-orb.jpg",
    "note": "Open golden newspaper glowing on black, centred, no text"
  },
  {
    "id": "archive-orb",
    "surface": "Archive orb face",
    "path": "/textures/trifold/archive-orb.jpg",
    "note": "Golden archive drawer with bound papers on black, centred, no text"
  },
  {
    "id": "share-orb",
    "surface": "Share orb face",
    "path": "/textures/trifold/share-orb.jpg",
    "note": "Golden paper plane carrying a folded newspaper on black, centred, no text"
  },
  {
    "id": "trial-plate",
    "surface": "Trial offer plate",
    "path": "/textures/trifold/trial-plate.jpg",
    "note": "Black and gold ticket to a grand press hall, quiet opaque centre, no text"
  },
  {
    "id": "edition-cover",
    "surface": "Edition cover frame",
    "path": "/textures/trifold/edition-cover.jpg",
    "note": "Ornate golden newspaper front-page frame with empty centre, black background, no text"
  }
]);
export const TRIFOLD_STORY_INVENTORY = Object.freeze([
  {
    "issue": 15,
    "paper": "Sydney Morning Herald",
    "region": "Australia",
    "stories": 8
  },
  {
    "issue": 14,
    "paper": "Folha de S.Paulo",
    "region": "Brazil",
    "stories": 8
  },
  {
    "issue": 12,
    "paper": "The Guardian",
    "region": "United Kingdom",
    "stories": 8
  },
  {
    "issue": 10,
    "paper": "The Hindu",
    "region": "India",
    "stories": 8
  },
  {
    "issue": 9,
    "paper": "The Hindu",
    "region": "India",
    "stories": 8
  },
  {
    "issue": 8,
    "paper": "Folha de S.Paulo",
    "region": "Brazil",
    "stories": 8
  },
  {
    "issue": 5,
    "paper": "The Japan Times",
    "region": "Japan",
    "stories": 5
  },
  {
    "issue": 4,
    "paper": "Le Monde",
    "region": "France",
    "stories": 8
  },
  {
    "issue": 3,
    "paper": "Al Jazeera",
    "region": "Qatar",
    "stories": 8
  },
  {
    "issue": 2,
    "paper": "The Guardian",
    "region": "United Kingdom",
    "stories": 8
  },
  {
    "issue": 0,
    "paper": "Sampleville Gazette",
    "region": "Sampleville",
    "stories": 3
  }
]);
export const TRIFOLD_STORY_WRAP_COUNT = 80;
export function storyWrapPath(issueNumber, storyIndex) {
  const issue = Number.isFinite(Number(issueNumber)) ? Number(issueNumber) : 0;
  const n = Math.max(0, Math.floor(Number(storyIndex) || 0)) + 1;
  return `/textures/trifold/stories/issue-${issue}-story-${n}.jpg`;
}
const BY_ID = new Map(TRIFOLD_INTERFACE_WRAPS.map((w) => [w.id, w]));
export function trifoldWrap(id) { return BY_ID.get(id) || null; }
export function trifoldWrapStyle(id, scrim) {
  const row = trifoldWrap(id); if (!row) return {};
  const veil = scrim || 'linear-gradient(180deg, rgba(10,8,3,0.92), rgba(10,8,3,0.86))';
  return { backgroundImage: `${veil}, url(${row.path})`, backgroundSize: 'cover', backgroundPosition: 'center' };
}
export function storyWrapStyle(issueNumber, storyIndex, scrim) {
  const veil = scrim || 'linear-gradient(180deg, rgba(10,8,3,0.25), rgba(10,8,3,0.88))';
  return { backgroundImage: `${veil}, url(${storyWrapPath(issueNumber, storyIndex)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
}
