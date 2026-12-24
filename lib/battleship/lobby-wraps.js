// lib/battleship/lobby-wraps.js
// Battleship lobby water wraps (Merlin, Dec 24 2026: "Make this more
// water themed please" — the lobby was dark marble with gold/crimson
// buttons). Every lobby surface wears a catalog ocean wrap: backdrop,
// card, buttons, code input, and the letters themselves, filled with
// the graphic via background-clip: text (same law as the Flying
// Dutchman menu). Tint rides over the wrap for readability, never
// instead of it.

export const BATTLESHIP_LOBBY_WRAPS = {
  rogueWave: '/textures/perfect-storm/ps-ocean-rogue-wave.jpg',
  galeSea: '/textures/perfect-storm/ps-ocean-gale-sea.jpg',
  calmSea: '/textures/perfect-storm/ps-ocean-calm-sea.jpg',
  buildingSea: '/textures/perfect-storm/ps-ocean-building-sea.jpg',
  peakSea: '/textures/perfect-storm/ps-ocean-peak-sea.jpg',
  foam: '/textures/perfect-storm/ps-ocean-foam-overlay.jpg',
  spray: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  depths: '/textures/perfect-storm/ps-loop-underwater-depths.jpg',
  harbourEdge: '/textures/perfect-storm/ps-harbour-water-edge.jpg',
  ocean: '/textures/ocean/ocean.jpg',
};

/** Wrap surface: catalog ocean graphic under a readability tint. */
export function lobbyWrapBg(file, overlay) {
  return {
    backgroundImage: `linear-gradient(${overlay}), url(${file})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
}

/** Letters filled with the graphic itself. */
export function lobbyWrapText(file, tint, shadow = 'drop-shadow(0 1px 2px rgba(0,20,35,0.9))') {
  return {
    backgroundImage: `linear-gradient(${tint}), url(${file})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    WebkitTextFillColor: 'transparent',
    filter: shadow,
  };
}
