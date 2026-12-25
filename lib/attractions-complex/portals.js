// lib/attractions-complex/portals.js — Attractions Complex portal
// register (Merlin, Dec 25 2026).
//
// One row per program reachable through a portal gate in the
// Attractions Complex. Merlin's next batch of links lands here:
// append a row per program, skip any route already registered
// (the test pins unique routes, so a duplicate cannot stage),
// and the gates re-spread evenly around the midway on their own.
// No portal is invented ahead of his list.
//
// Every portal wears its own graphic wrap (mirrored in every
// edge) on its gate ring and pedestal, and its button in the
// list. Scene wraps dress the sky, midway, monument and pillars
// so the whole realm pops harder without losing its cosmic
// midway identity.

export const ATTRACTION_PORTALS = [
  {
    key: 'rollercoaster',
    name: 'Rollercoaster',
    route: '/rollercoaster',
    icon: '🎢',
    color: '#e74c3c',
    wrap: '/textures/coney-island/cyclone-sign-upgrade.jpg',
  },
  {
    key: 'merry-go-round',
    name: 'Merry-Go-Round',
    route: '/merry-go-round',
    icon: '🎠',
    color: '#f472b6',
    wrap: '/textures/coney-island/carousel-canopy.jpg',
  },
  {
    key: 'water-slide',
    name: 'Water Slide',
    route: '/water-slide',
    icon: '🌊',
    color: '#00b4d8',
    wrap: '/textures/coney-island/slide-neon-flume.jpg',
  },
  {
    key: 'hall-of-mirrors',
    name: 'Hall of Mirrors',
    route: '/hall-of-mirrors',
    icon: '🪞',
    color: '#a855f7',
    wrap: '/textures/coney-island/mirror-panels.jpg',
  },
  {
    key: 'coney-island',
    name: 'Coney Island',
    route: '/coney-island',
    icon: '🎡',
    color: '#fbbf24',
    wrap: '/textures/coney-island/wonder-wheel.jpg',
  },
];

// Scene-wide wraps: the cosmic midway, amplified. Skyline dome
// behind the stars, midway ground underfoot, Luna sign on the
// monument, neon slide art in the god-ray pillars, park letter
// art filled into the title letters.
export const ATTRACTIONS_SCENE_WRAPS = {
  sky: '/textures/coney-island/park-skyline.jpg',
  midway: '/textures/coney-island/midway-ground.jpg',
  monument: '/textures/coney-island/luna-sign.jpg',
  core: '/textures/coney-island/entry-sign.jpg',
  pillars: '/textures/coney-island/slide-neon-env.jpg',
  inlay: '/textures/coney-island/carousel-mirrors.jpg',
  titleLetters: '/textures/coney-island/park-letter-title.jpg',
  orbitRings: [
    '/textures/coney-island/carousel-canopy.jpg',
    '/textures/coney-island/slide-neon-flume.jpg',
    '/textures/coney-island/gate-arch.jpg',
  ],
};

// Gates stand evenly around the midway, however many portals
// Merlin's list grows to. First gate keeps the 0° spot.
export function portalAngle(index, count) {
  if (!count || count < 1) return 0;
  return (index * 360) / count;
}

export function portalByRoute(route) {
  return ATTRACTION_PORTALS.find((p) => p.route === route) || null;
}
