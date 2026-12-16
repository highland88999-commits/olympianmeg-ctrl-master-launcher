// lib/coney-island/wraps.js — Coney Island wrap registry (Merlin,
// Dec 16 2026). Catalogue first, same pattern as NYC_WRAP_PLAN:
// every surface names its planned art file; until the graphics
// package returns and is verified against its map, the scene
// renders the procedural canvas fallback (base colour + pattern).
// Package for the other Muse: ~/workspace/your_files/
// coney-island-graphics/ (map CSV + relay, one row per entry here).
//
// pattern: planks | stripes | dots | waves | lattice | panels |
// plain — the procedural fallback the scene draws today.

const wrap = (id, surface, base, accent, pattern, prompt) => Object.freeze({
  id, surface, base, accent, pattern, prompt,
  planned: `public/textures/coney-island/${id}.jpg`,
});

export const CONEY_WRAPS = Object.freeze([
  wrap('sky-day', 'Day sky dome', '#7ec8f2', '#ffffff', 'plain',
    'Bright summer day sky over Coney Island, soft white clouds, seamless equirectangular panorama, cheerful seaside light'),
  wrap('ocean', 'Atlantic ocean', '#1b7fa8', '#bfeaf5', 'waves',
    'Atlantic ocean surface off Coney Island beach, gentle foam-capped waves, seamless tile, bright daylight'),
  wrap('beach-sand', 'Beach sand', '#e8d29a', '#c9ab6a', 'dots',
    'Pale beach sand with footprints and scattered shells, seamless tile, top-down, bright daylight'),
  wrap('boardwalk-planks', 'Riegelmann Boardwalk planks', '#9a6b42', '#6e4a2a', 'planks',
    'Weathered wooden boardwalk planks running lengthwise, grey-brown, seamless tile, top-down'),
  wrap('midway-ground', 'Park midway ground', '#cbb98a', '#a68d5f', 'panels',
    'Amusement park midway pavement, warm concrete slabs with painted guide lines, seamless tile, top-down'),
  wrap('gate-arch', 'Luna Park gate arch', '#f4e3c2', '#c0392b', 'stripes',
    'Luna Park entrance arch facade, cream and red trim, crescent moons and stars, vintage Coney Island ornament, flat elevation'),
  wrap('luna-sign', 'LUNA PARK sign face', '#c0392b', '#ffd94d', 'dots',
    'Vintage amusement sign face reading LUNA PARK in bulb-lit letters, red ground gold bulbs, flat front view'),
  wrap('entry-sign', 'Entry price sign', '#fdf6e0', '#1a3a5c', 'panels',
    'Painted wooden ticket sign, cream board navy lettering, seaside amusement park style, flat front view'),
  wrap('carousel-canopy', 'Carousel canopy', '#c0392b', '#fdf6e0', 'stripes',
    'Carousel canopy canvas, red and cream radial stripes with gold scalloped valance, seamless around the cone'),
  wrap('carousel-horses', 'Carousel horse paint', '#fdf6e0', '#c0392b', 'panels',
    'Hand-painted carousel horse coat, dappled cream with red and gold trappings, side elevation texture'),
  wrap('carousel-mirrors', 'Carousel centre mirrors', '#bfe3ee', '#c9a227', 'panels',
    'Carousel centre drum panels, bevelled mirrors in gilded frames with painted scenes between, seamless strip'),
  wrap('cyclone-wood', 'Cyclone lattice wood', '#8a6a48', '#5d4226', 'lattice',
    'Weathered wooden roller coaster lattice structure, white-painted timber bracing, seamless tile'),
  wrap('cyclone-train', 'Cyclone train cars', '#c0392b', '#fdf6e0', 'stripes',
    'Wooden coaster train car side, red with cream stripe and gold lettering, flat side elevation'),
  wrap('wonder-wheel', 'Wonder Wheel steel', '#e8e4da', '#c0392b', 'lattice',
    'Painted white steel Ferris wheel structure with red accents, riveted lattice, seamless tile'),
  wrap('gondolas', 'Wonder Wheel gondolas', '#2e7fb8', '#fdf6e0', 'stripes',
    'Ferris wheel gondola cabin side, blue and cream panels with small windows, flat side elevation'),
  wrap('water-slide-tube', 'Water slide tube', '#29b6d8', '#fdf6e0', 'stripes',
    'Fibreglass water slide flume, bright aqua with white racing stripe, glossy wet surface, seamless along length'),
  wrap('splash-pool', 'Splash pool water', '#3ec6e0', '#ffffff', 'waves',
    'Chlorinated splash pool water, turquoise ripples and foam, seamless tile, top-down'),
  wrap('hall-mirrors-facade', 'Hall of Mirrors facade', '#7d3c98', '#ffd94d', 'dots',
    'Funhouse Hall of Mirrors facade, purple and gold with bulb trim and warped mirror windows, flat elevation'),
  wrap('mirror-panels', 'Mirror corridor panels', '#cfe8f2', '#8fb8cc', 'panels',
    'Funhouse mirror panels, slightly warped reflective glass in dark frames, seamless strip'),
  wrap('bumper-arena', 'Bumper car arena floor', '#3a3f4a', '#ffd94d', 'panels',
    'Bumper car arena steel floor plates with painted boundary lines, scuffed metal, seamless tile, top-down'),
  wrap('bumper-cars', 'Bumper car bodies', '#e67e22', '#1a3a5c', 'stripes',
    'Bumper car body side, glossy orange fibreglass with navy rubber bumper, flat side elevation'),
  wrap('drop-tower', 'Drop tower column', '#2e7fb8', '#ffd94d', 'stripes',
    'Drop tower column cladding, blue panels with gold chevrons rising, seamless vertical tile'),
  wrap('swing-ride', 'Swing ride canopy + chairs', '#27ae60', '#fdf6e0', 'stripes',
    'Chair-o-plane canopy, green and cream radial stripes, painted seaside scenes on the rim band'),
  wrap('food-stands', 'Boardwalk food stands', '#fdf6e0', '#c0392b', 'stripes',
    'Coney Island boardwalk food stand front, cream with red awning stripes, hot dog and lemonade signage, flat elevation'),
  wrap('park-fence', 'Park fence + string-light poles', '#1a3a5c', '#ffd94d', 'lattice',
    'Amusement park perimeter fence, navy iron railing with gold finials, seamless horizontal tile'),
]);

export const wrapById = (id) => CONEY_WRAPS.find((w) => w.id === id) || null;
