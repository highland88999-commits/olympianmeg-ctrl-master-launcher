// lib/planets/earth-menu.js
// Earth menu law (Merlin Dec 29 2026): clicking Earth opens this
// menu where you are — in /skyscraper and in the hub alike, one
// shared list, same logic both places. Order is Merlin's: Earth
// versions first, then our other planets under them, then our
// moons, then the solar creation system. Existing destinations
// only — every route below is a live page, no dead portals.
// Earth 1's route is its standalone door; the hub overrides the
// pick with its in-hub vehicle menu (its Earth 1 lives there).
export const EARTH_MENU_SECTIONS = [
  {
    id: 'earth-versions',
    title: 'Earth versions',
    entries: [
      { id: 'earth-1', label: 'Earth 1', glyph: '🌍', route: '/earth-1',
        description: 'The world you know. Streets, driving, the grind.' },
      { id: 'earth-2', label: 'Earth 2', glyph: '🌑', route: '/earth-2',
        description: 'Monsters, gunplay, land, building — unlock what you want.' },
      { id: 'earth-3', label: 'Earth 3', glyph: '🌍', route: '/earth-3',
        description: 'True Earth size. Fully explorable. True textures.' },
    ],
  },
  {
    id: 'other-planets',
    title: 'Other planets',
    entries: [
      { id: 'mars-1', label: 'Mars 1', glyph: '🔴', route: '/mars',
        description: 'The red planet — seeded exobiology surface.' },
      { id: 'mars-2', label: 'Mars 2', glyph: '🚙', route: '/mars-2',
        description: 'Driveable rovers and the ARES outpost.' },
      { id: 'jupiter-1', label: 'Jupiter 1', glyph: '🪐', route: '/jupiter-1',
        description: 'Skim helium from the gas giant’s atmosphere — clouds and storms.' },
      { id: 'jupiter-2', label: 'Jupiter 2', glyph: '⚡', route: '/jupiter-2',
        description: 'Street-level storms, a speeder, lightning monsters and demobats.' },
      { id: 'planet-x', label: 'Planet X', glyph: '🪐', route: '/planet-x',
        description: 'An explorable procedural world.' },
    ],
  },
  {
    id: 'moons',
    title: 'Moons',
    entries: [
      { id: 'moon', label: 'The Moon', glyph: '🌕', route: '/moon',
        description: 'Walk it under real lunar gravity — bounce high, hang long.' },
      { id: 'mars-moon', label: 'Mars Moon', glyph: '🌑', route: '/mars-moon',
        description: 'The red moon over Mars — bounce around the whole of it.' },
    ],
  },
  {
    id: 'solar-creation',
    title: 'Solar creation',
    entries: [
      { id: 'solar-suite', label: 'Solar Creation System', glyph: '☀️', route: '/solar-suite',
        description: 'Your solar systems — view the ones you created and build on their planets.' },
    ],
  },
];

export const EARTH_MENU_ENTRIES = EARTH_MENU_SECTIONS.flatMap((s) => s.entries);
