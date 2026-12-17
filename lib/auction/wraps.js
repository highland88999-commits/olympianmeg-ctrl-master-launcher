// lib/auction/wraps.js — Auction House graphic-wrap registry.
// Art drops into public/textures/auction/ at these exact paths (package:
// your_files/auction-graphics). Every surface layers the wrap over a
// procedural gradient fallback, so a missing file never breaks the room.
export const AUCTION_WRAPS = Object.freeze([
  { id: 'header-panel', surface: 'Auction House header', path: '/textures/auction/header-panel.jpg', fallback: 'linear-gradient(135deg,#3a2a08,#120d04)' },
  { id: 'floor-panel', surface: 'Empty-floor / showcase panel', path: '/textures/auction/floor-panel.jpg', fallback: 'linear-gradient(160deg,#241a06,#0d0903)' },
  { id: 'lot-card', surface: 'Lot cards', path: '/textures/auction/lot-card.jpg', fallback: 'linear-gradient(150deg,#1c1406,#0a0805)' },
  { id: 'house-card', surface: 'House showcase cards', path: '/textures/auction/house-card.jpg', fallback: 'linear-gradient(150deg,#2e2108,#0d0903)' },
  { id: 'modal-panel', surface: 'Lot detail + sell modal panels', path: '/textures/auction/modal-panel.jpg', fallback: 'linear-gradient(165deg,#171106,#090909)' },
  { id: 'orb-wrap', surface: 'Circle control orbs', path: '/textures/auction/orb-wrap.jpg', fallback: 'radial-gradient(circle at 35% 30%,#8a6a1f,#241a06)' },
  { id: 'category-chip', surface: 'Category orbs/chips', path: '/textures/auction/category-chip.jpg', fallback: 'linear-gradient(140deg,#33260c,#120d04)' },
  { id: 'gavel-medallion', surface: 'Medallion fallback art', path: '/textures/auction/gavel-medallion.jpg', fallback: 'radial-gradient(circle at 40% 35%,#b8860b,#3a2a08)' },
  { id: 'sell-panel', surface: 'Sell form panel', path: '/textures/auction/sell-panel.jpg', fallback: 'linear-gradient(160deg,#201806,#0a0805)' },
  { id: 'presence-plaque', surface: 'Watching-now plaque', path: '/textures/auction/presence-plaque.jpg', fallback: 'linear-gradient(140deg,#1e2a12,#0a0d05)' },
  { id: 'ambience-video', surface: 'Ambience video-mode fog tint', path: '/textures/auction/ambience-video.jpg', fallback: 'radial-gradient(ellipse at 50% 0%,rgba(245,158,11,0.25),rgba(10,8,5,0.6))' },
  { id: 'ambience-still', surface: 'Ambience still-mode fog tint', path: '/textures/auction/ambience-still.jpg', fallback: 'radial-gradient(ellipse at 50% 0%,rgba(56,189,248,0.2),rgba(5,8,14,0.65))' },
]);

const BY_ID = new Map(AUCTION_WRAPS.map((w) => [w.id, w]));

/** CSS background layering the wrap over its procedural fallback. */
export function auctionWrapStyle(id) {
  const w = BY_ID.get(id);
  if (!w) return {};
  return { backgroundImage: `url(${w.path}), ${w.fallback}`, backgroundSize: 'cover, cover', backgroundPosition: 'center, center' };
}
