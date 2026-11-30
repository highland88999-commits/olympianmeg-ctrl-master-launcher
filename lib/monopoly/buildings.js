// lib/monopoly/buildings.js — CGI houses and hotels (pure helpers).
//
// The flat 🏠/🏨 icons are replaced by small procedural 3D buildings drawn
// as inline SVG in app/monopoly/page.jsx (HouseIcon / HotelIcon: gradient
// walls, pitched or flat roof, door, lit windows, drop shadow). Counts stay
// exact — this is presentation only; the level always comes from the
// engine's houseLevel state (0..4 houses, 5 = hotel).

// Level -> the buildings drawn for it: 0..4 houses, 5 = one hotel.
export function buildingsForLevel(level) {
  if (level >= 5) return ['hotel'];
  if (level <= 0) return [];
  return Array.from({ length: Math.min(level, 4) }, () => 'house');
}
