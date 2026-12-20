// lib/profile/reader-wraps.js — reading-shelf wraps (Merlin, Dec 19 2026).
// Art drops in at public/textures/reader-vault/ from mass-update round 2;
// opaque plates are the fallback so a missing file never leaves a hole
// or ghost text. Mirrored every edge; no magenta; no text in art.
export const READER_WRAPS = Object.freeze([
  { id: 'letter-wrap', surface: 'Reading shelf title letters', path: '/textures/reader-vault/letter-wrap.jpg', width: 1024, height: 1024, note: 'Warm gold light over dark library wood and book spines, bright even fill for title letters, seamless mirrored tile, no text' },
  { id: 'shelf-plate', surface: 'Reading shelf section plate', path: '/textures/reader-vault/shelf-plate.jpg', width: 1200, height: 1200, note: 'Quiet dark Alexandria library shelf with warm lamps and bound books at the edges, calm opaque centre, seamless mirrored tile, no text' },
  { id: 'book-card-plate', surface: 'Book card plate', path: '/textures/reader-vault/book-card-plate.jpg', width: 1200, height: 1200, note: 'Dark parchment and walnut bookplate panel with thin gold rule, calm behind book titles, seamless mirrored tile, no text' },
  { id: 'avatar-ring', surface: 'Reader picture ring', path: '/textures/reader-vault/avatar-ring.jpg', width: 1024, height: 1024, note: 'Circular golden library arch ring with small book spines and lamp glow on black, centred, no text' },
  { id: 'library-orb', surface: 'Library orb face', path: '/textures/reader-vault/library-orb.jpg', width: 1024, height: 1024, note: 'Open glowing book on a wooden shelf on black, centred, no text' },
  { id: 'borrowed-orb', surface: 'Borrowed orb face', path: '/textures/reader-vault/borrowed-orb.jpg', width: 1024, height: 1024, note: 'Book with a brass hourglass and bookmark ribbon on black, centred, no text' },
  { id: 'saved-orb', surface: 'Saved orb face', path: '/textures/reader-vault/saved-orb.jpg', width: 1024, height: 1024, note: 'Closed book with a gold bookmark ribbon glowing softly on black, centred, no text' },
  { id: 'save-orb', surface: 'Save orb face', path: '/textures/reader-vault/save-orb.jpg', width: 1024, height: 1024, note: 'Golden quill resting on an open notebook page on black, centred, no text' },
  { id: 'add-orb', surface: 'Add book orb face', path: '/textures/reader-vault/add-orb.jpg', width: 1024, height: 1024, note: 'New book sliding onto a warm library shelf with soft light, centred on black, no text' },
  { id: 'share-orb', surface: 'Share orb face', path: '/textures/reader-vault/share-orb.jpg', width: 1024, height: 1024, note: 'Golden paper plane carrying a small book over a dark library, centred, no text' },
  { id: 'remove-orb', surface: 'Remove orb face', path: '/textures/reader-vault/remove-orb.jpg', width: 1024, height: 1024, note: 'Book being gently lifted off a shelf into shadow, calm not destructive, centred on black, no text' },
  { id: 'alexandria-orb', surface: 'Alexandria orb face', path: '/textures/reader-vault/alexandria-orb.jpg', width: 1024, height: 1024, note: 'Grand golden library hall with tall shelves and a glowing doorway, centred on black, no text' },
]);
export const readerWrap = (id) => READER_WRAPS.find((w) => w.id === id)?.path || '';
