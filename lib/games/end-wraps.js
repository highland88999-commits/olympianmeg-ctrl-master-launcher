// lib/games/end-wraps.js — victory/defeat end-screen wrap registry.
// Catalog checked first (lib/textures/catalog.js, 978 entries): no
// victory/defeat/end-screen art exists. Two honest reuses wire now
// (star field + gold coin icon, both 'current' in the catalog); the
// rest is a missing-art package (~/workspace/your_files/
// end-screen-graphics/) and wears its procedural fallback colour
// until delivery — never bare white, never magenta (magenta means
// "wrap me"). Delivery paths are fixed by the package map CSV.

const T = '/textures/end-screen/';

function missing(file, fallback, group, label, type) {
  return { path: `${T}${file}`, fallback, group, label, type, status: 'existing', catalogId: file.replace(/\.[^.]+$/, '') };
}
function existing(path, fallback, group, label, type, catalogId) {
  return { path, fallback, group, label, type, status: 'existing', catalogId };
}

export const END_WRAPS = {
  // --- Backdrops & panels ---
  'end-victory-backdrop': missing('end-victory-backdrop.jpg', '#2a1e08', 'Backdrops and Panels', 'victory end-screen backdrop, dawn gold light over a quiet arena', 'backdrop wrap'),
  'end-defeat-backdrop': missing('end-defeat-backdrop.jpg', '#141824', 'Backdrops and Panels', 'defeat end-screen backdrop, dusk blue-grey, calm not grim', 'backdrop wrap'),
  'end-victory-panel': missing('end-victory-panel.jpg', '#3a2a10', 'Backdrops and Panels', 'victory stats/rewards panel tile, warm carved stone and gold inlay', 'panel tile'),
  'end-defeat-panel': missing('end-defeat-panel.jpg', '#1c2233', 'Backdrops and Panels', 'defeat stats panel tile, cool slate with a thin silver line', 'panel tile'),
  'end-victory-confetti': missing('end-victory-confetti.jpg', '#4a3410', 'Backdrops and Panels', 'falling gold confetti and ribbon overlay, transparent-feeling dark ground', 'overlay wrap'),
  'end-defeat-rain': missing('end-defeat-rain.jpg', '#10141f', 'Backdrops and Panels', 'soft rain-streak overlay for defeat, gentle and hopeful', 'overlay wrap'),
  // --- Emblems & rewards ---
  'end-victory-trophy': missing('end-victory-trophy.jpg', '#5a4214', 'Emblems and Rewards', 'original golden trophy emblem, laurel and star, no words', 'emblem'),
  'end-defeat-emblem': missing('end-defeat-emblem.jpg', '#232b40', 'Emblems and Rewards', 'original fallen-banner emblem, playful not grim, no words', 'emblem'),
  'end-victory-stars': existing('/textures/solar-suite/solar-suite-tab-stars.jpg', '#1a1430', 'Emblems and Rewards', 'star field strip behind the victory title (catalog reuse)', 'overlay wrap', 'solar-suite-tab-stars'),
  'end-reward-gold': existing('/textures/wallet/icon-gold-coin.webp', '#6a5210', 'Emblems and Rewards', 'gold coin reward icon (catalog reuse)', 'reward icon', 'wallet-icon-gold-coin'),
  'end-reward-star': missing('end-reward-star.webp', '#4a3a10', 'Emblems and Rewards', 'star reward icon, plain disc face', 'reward icon'),
  'end-reward-soul': missing('end-reward-soul.webp', '#2a2440', 'Emblems and Rewards', 'soul reward icon, plain disc face', 'reward icon'),
  // --- Action orbs (plain circle faces, no glow) ---
  'end-orb-again': missing('end-orb-again.webp', '#2e4a3a', 'Action Orbs', 'play-again orb face, circular arrow', 'orb face'),
  'end-orb-next': missing('end-orb-next.webp', '#3a4a2e', 'Action Orbs', 'next-stage orb face, forward chevron through a ring', 'orb face'),
  'end-orb-home': missing('end-orb-home.webp', '#2e3a4a', 'Action Orbs', 'return-home orb face, small temple on a disc', 'orb face'),
  'end-orb-info': missing('end-orb-info.webp', '#33302a', 'Action Orbs', 'info orb face for end screens', 'orb face'),
  // --- Dec 16 upgrade sections (stat cards / rewards / orbs) ---
  'end-stat-card': missing('end-stat-card.jpg', '#1a1e2c', 'Backdrops and Panels', 'stat card tile, dark slate with thin gold top edge, mirrored tile', 'panel tile'),
  'end-reward-card': missing('end-reward-card.jpg', '#2a2008', 'Backdrops and Panels', 'rewards card tile, warm dark gold with soft coin glow, mirrored tile', 'panel tile'),
  'end-letter-wrap': missing('end-letter-wrap.jpg', '#8a6a1e', 'Backdrops and Panels', 'one matching wrap for all end-screen title letters: molten gold over dark stone, no text', 'letter wrap'),
  'end-orb-share': missing('end-orb-share.webp', '#2e4a3a', 'Action Orbs', 'share orb face, plain disc, share arrow', 'orb face'),
};


export const END_WRAP_GROUPS = ['Backdrops and Panels', 'Emblems and Rewards', 'Action Orbs'];

/** Wrap for a surface ID — unknown IDs get safe slate, never white. */
export function endWrapFor(surfaceId) {
  return END_WRAPS[surfaceId] || { path: null, fallback: '#232b40', group: 'Backdrops and Panels', label: surfaceId, type: 'wrap', status: 'missing', catalogId: null };
}

/** Backdrop + panel + emblem surfaces for an outcome. */
export function endSurfacesFor(outcome) {
  return outcome === 'defeat'
    ? { backdrop: 'end-defeat-backdrop', panel: 'end-defeat-panel', emblem: 'end-defeat-emblem', overlay: 'end-defeat-rain' }
    : { backdrop: 'end-victory-backdrop', panel: 'end-victory-panel', emblem: 'end-victory-trophy', overlay: 'end-victory-confetti' };
}

/** Action id -> orb face surface (unknown actions wear play-again). */
export const END_ACTION_FACES = {
  again: 'end-orb-again', retry: 'end-orb-again', replay: 'end-orb-again',
  next: 'end-orb-next', continue: 'end-orb-next',
  home: 'end-orb-home', worlds: 'end-orb-home', exit: 'end-orb-home',
  info: 'end-orb-info',
  share: 'end-orb-share',
};
export function endActionFace(actionId) {
  return END_ACTION_FACES[actionId] || 'end-orb-again';
}
