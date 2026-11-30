// lib/monopoly/tile-graphics.js — pure mapping from a board space to its tile graphic.
// The graphic is the color-coded concept for the space: every property group
// reads as a little house in the group colour; railroads, utilities, Chance,
// Community Chest, tax and the four corners each get their own pictogram.
// The page renders the pictogram as inline SVG (TileGraphic in
// app/monopoly/page.jsx); this module stays JSX-free so node tests can
// import it directly.

export const TILE_GRAPHIC_KINDS = [
  'house', // property — a little house in the group colour
  'train', // railroad
  'bolt', // Electric Company
  'drop', // Water Works
  'chance', // Chance
  'chest', // Community Chest
  'tax', // Income Tax / Luxury Tax
  'go', // Go
  'jail', // Jail / Just Visiting
  'parking', // Free Parking
  'gotojail', // Go To Jail
];

// Which graphic a space wears on its tile.
export function tileGraphicKey(space) {
  if (!space || typeof space.type !== 'string') return 'house';
  switch (space.type) {
    case 'property':
      return 'house';
    case 'railroad':
      return 'train';
    case 'utility':
      return (space.name || '').toLowerCase().includes('water') ? 'drop' : 'bolt';
    case 'chance':
      return 'chance';
    case 'chest':
      return 'chest';
    case 'tax':
      return 'tax';
    case 'go':
      return 'go';
    case 'jail':
      return 'jail';
    case 'parking':
      return 'parking';
    case 'gotojail':
      return 'gotojail';
    default:
      return 'house';
  }
}

// Short plain-words label for the graphic (aria-label / title text).
export function tileGraphicLabel(space) {
  const key = tileGraphicKey(space);
  switch (key) {
    case 'house':
      return `${space.group || 'property'} property`;
    case 'train':
      return 'railroad';
    case 'bolt':
      return 'electric company';
    case 'drop':
      return 'water works';
    case 'chance':
      return 'chance card';
    case 'chest':
      return 'community chest card';
    case 'tax':
      return 'tax';
    case 'go':
      return 'go';
    case 'jail':
      return 'jail';
    case 'parking':
      return 'free parking';
    case 'gotojail':
      return 'go to jail';
    default:
      return 'property';
  }
}
