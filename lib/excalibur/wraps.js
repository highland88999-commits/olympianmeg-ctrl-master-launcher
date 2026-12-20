// lib/excalibur/wraps.js — Camelot wrap registry (Merlin,
// Dec 19 2026). Catalogue first, same pattern as CONEY_WRAPS:
// every surface names its planned art file; until the graphics
// package returns and is verified against its map, the scene
// renders the procedural canvas fallback (base colour + pattern).
// Package for the other Muse: ~/workspace/your_files/
// excalibur-graphics/ (map CSV + relay, one row per entry here).
//
// pattern: planks | stripes | dots | waves | lattice | panels |
// plain — the procedural fallback the scene draws today.

const wrap = (id, surface, base, accent, pattern, prompt) => Object.freeze({
  id, surface, base, accent, pattern, prompt,
  planned: `public/textures/excalibur/${id}.jpg`,
});

export const EXCALIBUR_WRAPS = Object.freeze([
  wrap('camelot-sky', 'Camelot sky dome', '#7ec8f2', '#ffffff', 'plain',
    'Bright morning sky over Camelot, soft white clouds, seamless equirectangular panorama, storybook Arthurian light'),
  wrap('courtyard-grass', 'Courtyard grass', '#4a7c3a', '#6aa84f', 'dots',
    'Lush green castle courtyard grass with tiny wildflowers, seamless tile, top-down, bright daylight'),
  wrap('courtyard-stone', 'Courtyard flagstones', '#8a8578', '#6b665a', 'panels',
    'Weathered medieval castle courtyard flagstones, large grey slabs with moss in the joints, seamless tile, top-down'),
  wrap('castle-wall', 'Castle curtain wall', '#9a958a', '#6e6a60', 'panels',
    'Medieval castle stone block wall, ashlar masonry with ivy at the base, seamless tile, flat elevation, bright daylight'),
  wrap('tower-roof', 'Tower cone roofs', '#3a4a6b', '#c9a227', 'stripes',
    'Blue slate conical castle tower roof shingles with gold finial trim, seamless vertical tile, storybook medieval'),
  wrap('round-table', 'The Round Table top', '#6b4a2a', '#c9a227', 'lattice',
    'Great round oak table top with inlaid gold ring and carved knightly divisions radiating from centre, top-down, rich polished wood'),
  wrap('banner-camelot', 'Camelot banners', '#7a1f1f', '#c9a227', 'stripes',
    'Crimson medieval heraldic banner cloth with gold lion crest and gold fringe, flat front view, rich velvet'),
  wrap('tent-canvas', 'Tournament tents', '#e8e0cc', '#7a1f1f', 'stripes',
    'Medieval tournament pavilion canvas, cream and crimson vertical stripes, seamless tile, bright daylight'),
  wrap('stone-anvil', 'The sword stone', '#5a5e66', '#3c4048', 'dots',
    'Ancient dark grey standing stone surface, weathered granite with faint carved runes and moss, seamless tile'),
  wrap('excalibur-blade', 'Excalibur blade energy', '#bfefff', '#00c2ff', 'waves',
    'Glowing cyan-white magical sword blade energy, flowing light bands over polished steel, seamless vertical tile, radiant'),
  wrap('knight-tabard', 'Knight tabards + shields', '#e8e8f0', '#c9a227', 'panels',
    'Medieval knight heraldic tabard cloth, white with gold cross and coloured quartering, flat front view, embroidered'),
  wrap('merlin-robe', 'Merlin robe + hat', '#27408b', '#e8e8f0', 'dots',
    'Deep blue wizard robe cloth scattered with silver stars and moons, seamless tile, storybook medieval'),
  wrap('training-dummy', 'Training dummies', '#a8845a', '#6b4a2a', 'lattice',
    'Straw training dummy sacking with painted target rings, coarse hessian weave, flat front view'),
  wrap('lake-water', 'Castle lake', '#2a6b8e', '#aef4ff', 'waves',
    'Calm castle moat lake water, gentle ripples reflecting blue sky, seamless tile, bright daylight'),
]);

export const wrapById = (id) => EXCALIBUR_WRAPS.find((w) => w.id === id) || null;
