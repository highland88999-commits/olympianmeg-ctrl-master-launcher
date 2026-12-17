// lib/ar/registry.js — Universal AR registry (Merlin, 2026-12-17).
// One AR layer for just about everything: camera window, true room
// scale (lexicon metres, capped so nothing clips the room), circle
// orbs, motion-or-drag look, tap placement, portal back to the realm.
//
// OPTING A REALM IN = adding one entry below. The dynamic route
// /ar/<id> and the realm's own /<route>/ar page both render the same
// components/ar/UniversalAR.jsx from this entry. No new AR code.
//
// Object kinds are procedural builders in UniversalAR (original
// shapes only): dino, parcel, tree, kaiju, ape, moth, spinner,
// neon-tower, sign, pyramid, dragon, castle, ship, crystal, portal,
// rock, dome, vehicle, creature, tower, lighthouse, egg, mushroom,
// sword, ring, mountain, waterfall.
// heightM = true height in metres before the room cap (1.9 m).

const o = (id, label, kind, heightM, color, emissive, blurb) =>
  ({ id, label, kind, heightM, color, emissive, blurb });

export const AR_REALMS = [
  { id: 'earth-2', name: 'Earth 2', route: '/earth-2', arRoute: '/earth-2/ar',
    tagline: 'Dinosaurs and your parcel, standing in your room.',
    accent: '#7ee787', sky: ['#0b2e1a', '#14532d'], particles: 'spores', ground: '#1d4d2b',
    objects: [
      o('trex', 'T-Rex', 'dino', 4.2, '#5b7a3a', '#2d4d1a', 'Apex of Earth 2, room-sized.'),
      o('raptor', 'Raptor', 'dino', 1.8, '#8a6a3a', '#4d3a1a', 'Fast, feathered, watching you.'),
      o('longneck', 'Longneck', 'dino', 9, '#6a8a5a', '#33502a', 'Gentle giant, capped to fit.'),
      o('parcel', 'My Parcel', 'parcel', 1.2, '#c9a227', '#8a6a00', 'Your plot marker and boundary glow.'),
      o('fern-tree', 'Fern Tree', 'tree', 6, '#2d6a3a', '#14401f', 'Primeval canopy for the corner.'),
      o('egg-nest', 'Egg Nest', 'egg', 0.8, '#e8dcc0', '#8a7a4a', 'Warm eggs. Do not tap twice.'),
    ] },
  { id: 'monsterverse', name: 'Monsterverse', route: '/hollow-earth', arRoute: '/monsterverse/ar',
    tagline: 'Titans in your room. Hollow Earth comes up to visit.',
    accent: '#ffb454', sky: ['#1a0f2e', '#3a1a4d'], particles: 'embers', ground: '#2e1a3a',
    objects: [
      o('titan-lizard', 'Titan Lizard', 'kaiju', 120, '#3a4d5a', '#22d3ee', 'Dorsal plates glowing, room-capped.'),
      o('ape-titan', 'Ape Titan', 'ape', 100, '#4a3a2e', '#ffb454', 'King of the hollow places.'),
      o('moth-titan', 'Moth Titan', 'moth', 60, '#e8e0c8', '#ffd97a', 'Wings of light over your desk.'),
      o('hollow-crystal', 'Hollow Crystal', 'crystal', 8, '#7dd7ff', '#2b7fff', 'Energy crystal from below.'),
      o('sanctuary-ring', 'Sanctuary Ring', 'ring', 12, '#c9a227', '#8a6a00', 'The ring that guards the hollow.'),
    ] },
  { id: 'blade-runner', name: 'Blade Runner', route: '/blade-runner', arRoute: '/blade-runner/ar',
    tagline: 'Neon rain and a spinner hovering over your floor.',
    accent: '#22d3ee', sky: ['#050a14', '#0a1a2e'], particles: 'rain', ground: '#0a1622',
    objects: [
      o('spinner', 'Spinner', 'spinner', 2.2, '#3a4a5a', '#22d3ee', 'Police spinner, hovering, lights on.'),
      o('neon-tower', 'Neon Tower', 'neon-tower', 60, '#1a2432', '#ff5c8f', 'A slice of the city skyline.'),
      o('holo-sign', 'Holo Sign', 'sign', 6, '#0a2a3a', '#22d3ee', 'Advertising ghost, original art.'),
      o('rain-umbrella', 'Rain Umbrella', 'dome', 2.4, '#2a3a4a', '#7dd7ff', 'Lit canopy against the rain.'),
      o('street-pyramid', 'Arcology', 'pyramid', 80, '#141c28', '#ffb454', 'The great pyramid block, mini.'),
    ] },
  { id: 'dream-engine', name: 'Dream Engine', route: '/dream-engine', arRoute: '/dream-engine/ar',
    tagline: '647 words you can place in your room.',
    accent: '#c9a227', sky: ['#140a2e', '#2b1a5e'], particles: 'stars', ground: '#1d1440',
    objects: [ o('dream-door', 'Dream Door', 'portal', 2.4, '#3a2a6e', '#7a5cff', 'The full lexicon lives in Dream AR.') ] },
  { id: 'mars-2', name: 'Mars 2', route: '/mars-2', arRoute: '/ar/mars-2',
    tagline: 'Your mine and the orb spaceship, on your table.',
    accent: '#ff8a5c', sky: ['#2e1208', '#5e2410'], particles: 'embers', ground: '#4d2010',
    objects: [
      o('orb-ship', 'Orb Spaceship', 'ship', 6, '#dfe8ff', '#7dd7ff', 'See-through sphere craft.'),
      o('mine-rig', 'Mine Rig', 'tower', 8, '#8a5a3a', '#ffb454', 'Iron, silica, titan, ice.'),
      o('mars-rock', 'Mars Rock', 'rock', 2, '#a04a2a', '#5e2410', 'Red rock, honest weight.'),
      o('hab-dome', 'Hab Dome', 'dome', 5, '#c8d8e8', '#7dd7ff', 'Barracks dome for the crew.'),
    ] },
  { id: 'middle-earth', name: 'Middle-earth', route: '/middle-earth', arRoute: '/ar/middle-earth',
    tagline: 'Dragon, horse-country tree and a glowing door.',
    accent: '#a7f3a0', sky: ['#0a2414', '#1d4d2b'], particles: 'spores', ground: '#1d3a24',
    objects: [
      o('dragon', 'Dragon', 'dragon', 12, '#7a2a2a', '#ff8a3c', 'Wings folded, hoard nearby.'),
      o('great-tree', 'Great Tree', 'tree', 18, '#3a5a2e', '#a7f3a0', 'Old beyond counting.'),
      o('round-door', 'Round Door', 'portal', 2.2, '#2d6a3a', '#c9a227', 'A very comfortable hole.'),
      o('watch-tower', 'Watch Tower', 'tower', 20, '#6a6a72', '#ffd97a', 'Stone tower, lit window.'),
    ] },
  { id: 'hamunaptra', name: 'Hamunaptra', route: '/hamunaptra', arRoute: '/ar/hamunaptra',
    tagline: 'Pyramid, Anubis guard and hidden gold.',
    accent: '#ffd97a', sky: ['#2e1f08', '#5e4510'], particles: 'embers', ground: '#4d3a18',
    objects: [
      o('pyramid', 'Pyramid', 'pyramid', 40, '#c8a85c', '#8a6a2a', 'South entrance open.'),
      o('anubis-guard', 'Anubis Guard', 'creature', 3.2, '#1a1a22', '#ffd97a', 'Jackal warrior, standing watch.'),
      o('gold-pile', 'Gold Pile', 'crystal', 1, '#ffd97a', '#c9a227', 'One of the nine, found.'),
      o('palm', 'Palm', 'tree', 9, '#3a7a3a', '#1d4d1d', 'Oasis shade.'),
    ] },
  { id: 'alien', name: 'Alien', route: '/alien', arRoute: '/ar/alien',
    tagline: 'The hunt, in your hallway. Quietly.',
    accent: '#9be15d', sky: ['#060a06', '#12240f'], particles: 'spores', ground: '#0f1f0c',
    objects: [
      o('hunter', 'The Hunter', 'creature', 2.6, '#1c2416', '#9be15d', 'It knows you are looking.'),
      o('egg-pod', 'Egg Pod', 'egg', 1.1, '#8a9a6a', '#4d5e33', 'Do not lean over it.'),
      o('derelict', 'Derelict Arch', 'portal', 7, '#3a4038', '#9be15d', 'Bone-white doorway.'),
    ] },
  { id: 'predator', name: 'Predator', route: '/predator', arRoute: '/ar/predator',
    tagline: 'Three red dots. Jungle heat in your room.',
    accent: '#ff5c5c', sky: ['#140806', '#33150c'], particles: 'embers', ground: '#241009',
    objects: [
      o('jungle-hunter', 'Jungle Hunter', 'creature', 2.4, '#4a3a26', '#ff5c5c', 'Cloak shimmering.'),
      o('jungle-tree', 'Jungle Tree', 'tree', 14, '#24512a', '#0f2e14', 'Canopy to hide in.'),
      o('trophy', 'Trophy Skull', 'rock', 0.7, '#e8e0d0', '#8a7a5c', 'Earned, not given.'),
    ] },
  { id: 'new-york-city', name: 'New York City', route: '/new-york-city', arRoute: '/ar/new-york-city',
    tagline: 'Liberty and a skyline slice on your floor.',
    accent: '#ffd97a', sky: ['#0a1428', '#1d335e'], particles: 'stars', ground: '#14233d',
    objects: [
      o('liberty', 'Lady Liberty', 'tower', 93, '#4a8a7a', '#ffb454', 'Flame always rolling.'),
      o('empire', 'Empire Tower', 'neon-tower', 381, '#2a3444', '#ffd97a', 'Lit crown, mini.'),
      o('taxi', 'Yellow Taxi', 'vehicle', 1.8, '#f2c230', '#8a6a00', 'Curb-side, meter running.'),
    ] },
  { id: 'paris', name: 'Paris', route: '/paris', arRoute: '/ar/paris',
    tagline: 'The tower, the arch, café light.',
    accent: '#f2b8c6', sky: ['#1a1028', '#3a245e'], particles: 'stars', ground: '#241838',
    objects: [
      o('eiffel', 'Eiffel Tower', 'tower', 330, '#5a4a3a', '#ffd97a', 'Tip to base, room-capped.'),
      o('arc', 'Triumphal Arch', 'portal', 50, '#c8b898', '#8a7a5c', 'Walk through it.'),
      o('cafe-lamp', 'Café Lamp', 'sign', 3.5, '#2a2a33', '#ffb454', 'Terrace glow.'),
    ] },
  { id: 'coney-island', name: 'Coney Island', route: '/coney-island', arRoute: '/ar/coney-island',
    tagline: 'Wonder Wheel and the Cyclone, tabletop size.',
    accent: '#ff8fb0', sky: ['#0a1e33', '#1d4d6e'], particles: 'stars', ground: '#14334d',
    objects: [
      o('wonder-wheel', 'Wonder Wheel', 'ring', 45, '#e8e8f0', '#ff8fb0', 'Gondolas swinging.'),
      o('cyclone', 'Cyclone Arch', 'portal', 26, '#f0e6d2', '#ff5c5c', 'Three laps per ride.'),
      o('carousel-horse', 'Carousel Horse', 'creature', 1.9, '#f2e2c8', '#c9a227', 'Painted and proud.'),
    ] },
  { id: 'perfect-storm', name: 'Perfect Storm', route: '/perfect-storm', arRoute: '/ar/perfect-storm',
    tagline: 'A boat on a very small, very angry sea.',
    accent: '#7dd7ff', sky: ['#060f1a', '#122e44'], particles: 'rain', ground: '#0a2233',
    objects: [
      o('storm-boat', 'Storm Boat', 'ship', 9, '#e8eef2', '#ff8a3c', 'Riding the swell.'),
      o('great-wave', 'Great Wave', 'waterfall', 22, '#1d5e8a', '#7dd7ff', 'Seventy feet, capped.'),
      o('lighthouse', 'Lighthouse', 'lighthouse', 30, '#f0e6d2', '#ffd97a', 'Harbour light.'),
    ] },
  { id: 'land-of-the-dead', name: 'Land of the Dead', route: '/land-of-the-dead', arRoute: '/ar/land-of-the-dead',
    tagline: 'Ash floor, Cerberus, a spectral gate.',
    accent: '#b8c4d4', sky: ['#0a0a10', '#1c1c28'], particles: 'embers', ground: '#16161f',
    objects: [
      o('cerberus', 'Cerberus', 'creature', 5, '#1c1c24', '#ff5c3c', 'Three heads, one watch.'),
      o('spectral-gate', 'Spectral Gate', 'portal', 6, '#2a3242', '#b8c4d4', 'Ghosts pass here.'),
      o('ash-rock', 'Ash Rock', 'rock', 2.4, '#3a3a42', '#16161f', 'Cold ash, solid.'),
    ] },
  { id: 'heaven', name: 'Heaven', route: '/heaven', arRoute: '/ar/heaven',
    tagline: 'Clouds of the Blessed, drifting through.',
    accent: '#fff3c8', sky: ['#2a3a5e', '#7aa8d8'], particles: 'stars', ground: '#d8e6f5',
    objects: [
      o('cloud-isle', 'Cloud Isle', 'dome', 4, '#ffffff', '#fff3c8', 'Soft ground, high up.'),
      o('gold-gate', 'Golden Gate', 'portal', 8, '#f2d98a', '#c9a227', 'Open, welcoming.'),
      o('dove', 'Dove', 'creature', 0.5, '#ffffff', '#ffd97a', 'At peace.'),
    ] },
  { id: 'aethelgard', name: 'Aethelgard', route: '/aethelgard', arRoute: '/ar/aethelgard',
    tagline: 'Seed-world forest and standing stones.',
    accent: '#8fe3b0', sky: ['#081c12', '#14402a'], particles: 'spores', ground: '#10331f',
    objects: [
      o('seed-tree', 'Seed Tree', 'tree', 16, '#2d6a44', '#8fe3b0', 'Endless forest, one tree.'),
      o('standing-stone', 'Standing Stone', 'rock', 4, '#6a7268', '#2d3a2e', 'Older than the path.'),
      o('stag', 'Stag', 'creature', 2.1, '#7a5a3a', '#3a2a18', 'Watching from the trees.'),
    ] },
  { id: 'mega-city', name: 'Mega City', route: '/mega-city', arRoute: '/ar/mega-city',
    tagline: 'District towers and street neon.',
    accent: '#ffb454', sky: ['#120a1a', '#2e1a44'], particles: 'rain', ground: '#1c1230',
    objects: [
      o('district-tower', 'District Tower', 'neon-tower', 120, '#241a33', '#ffb454', 'Stacked city, mini.'),
      o('street-sign', 'Street Sign', 'sign', 5, '#1a1226', '#ff8fb0', 'Noodles this way.'),
      o('hover-car', 'Hover Car', 'vehicle', 1.6, '#8a2a3a', '#ff5c5c', 'Parked mid-air.'),
    ] },
  { id: 'statue-of-liberty', name: 'Statue of Liberty', route: '/statue-of-liberty', arRoute: '/ar/statue-of-liberty',
    tagline: 'Liberty herself, flame rolling.',
    accent: '#7ad8c0', sky: ['#0a1e2e', '#1d4d5e'], particles: 'stars', ground: '#12333d',
    objects: [
      o('liberty-full', 'Lady Liberty', 'tower', 93, '#4a8a7a', '#ffb454', 'Crown, tablet, flame.'),
      o('harbour-wave', 'Harbour Wave', 'waterfall', 3, '#1d5e7a', '#7dd7ff', 'Ferry wake.'),
    ] },
  { id: 'labyrinth', name: 'Labyrinth', route: '/labyrinth', arRoute: '/ar/labyrinth',
    tagline: 'A maze corner and the watching eye.',
    accent: '#b49ae8', sky: ['#0d0a1c', '#241a44'], particles: 'stars', ground: '#181233',
    objects: [
      o('maze-wall', 'Maze Wall', 'portal', 3.4, '#3a3352', '#b49ae8', 'One corner of nine levels.'),
      o('watching-eye', 'Watching Eye', 'crystal', 1.4, '#e8e4f5', '#7a5cff', 'It tracks you. Kindly.'),
      o('gold-token', 'Gold Token', 'ring', 0.8, '#ffd97a', '#c9a227', 'Stage treasure.'),
    ] },
  { id: 'quidditch', name: 'Quidditch', route: '/quidditch', arRoute: '/ar/quidditch',
    tagline: 'Hoops, broom and the golden snitch.',
    accent: '#ffd97a', sky: ['#0a1e33', '#1d4d7a'], particles: 'stars', ground: '#1d4d2b',
    objects: [
      o('goal-hoop', 'Goal Hoop', 'ring', 15, '#c9a227', '#ffd97a', 'God-planet glow.'),
      o('snitch', 'Golden Snitch', 'crystal', 0.4, '#ffd97a', '#c9a227', 'Catch it if you can.'),
      o('broom', 'Broom', 'sword', 1.7, '#7a5a3a', '#3a2a18', 'Four hits ends it.'),
    ] },
  { id: 'neon-racer', name: 'Neon Racer', route: '/neon-racer', arRoute: '/ar/neon-racer',
    tagline: 'Your ship and wrapped gold shards.',
    accent: '#ff5ce1', sky: ['#12041f', '#2e0a44'], particles: 'stars', ground: '#1c0633',
    objects: [
      o('racer-ship', 'Racer Ship', 'ship', 3, '#2a2a44', '#ff5ce1', 'True-direction steering.'),
      o('gold-shard', 'Gold Shard', 'crystal', 1.2, '#ffd97a', '#c9a227', 'Faceted, glowing.'),
      o('neon-ring', 'Neon Ring', 'ring', 8, '#1a1a33', '#22d3ee', 'Fly through it.'),
    ] },
  { id: 'omega-500', name: 'Omega 500', route: '/omega-500', arRoute: '/ar/omega-500',
    tagline: 'A track car under the floodlights.',
    accent: '#ff8a3c', sky: ['#160c06', '#3a2010'], particles: 'embers', ground: '#2a1a0e',
    objects: [
      o('track-car', 'Track Car', 'vehicle', 1.4, '#c23a2a', '#ffd97a', 'Five hundred miles ready.'),
      o('floodlight', 'Floodlight', 'sign', 18, '#2a2a33', '#fff3c8', 'Grandstand glare.'),
    ] },
  { id: 'saber-forge', name: 'Saber Forge', route: '/saber-forge', arRoute: '/ar/saber-forge',
    tagline: 'Your saber, ignited in your room.',
    accent: '#7dd7ff', sky: ['#060a16', '#12244d'], particles: 'stars', ground: '#0c1833',
    objects: [
      o('saber', 'Ignited Saber', 'sword', 1.3, '#c8ccd4', '#7dd7ff', 'Hum not included. Yet.'),
      o('crystal-kyber', 'Forge Crystal', 'crystal', 0.6, '#7dd7ff', '#2b7fff', 'Eight styles to choose.'),
    ] },
  { id: 'ghost-rider', name: 'Ghost Rider', route: '/ghost-rider', arRoute: '/ar/ghost-rider',
    tagline: 'The Rider\u2019s chain and hellfire bike.',
    accent: '#ff7a2a', sky: ['#140604', '#33120a'], particles: 'embers', ground: '#1f0d08',
    objects: [
      o('hell-bike', 'Hellfire Bike', 'vehicle', 1.5, '#1a1a1a', '#ff7a2a', 'Wheels of fire.'),
      o('chain', 'The Chain', 'ring', 2, '#8a8a92', '#ff7a2a', 'Ten charges an hour.'),
    ] },
  { id: 'ice-monster', name: 'Ice Monster', route: '/ice-monster', arRoute: '/ar/ice-monster',
    tagline: 'Frozen giant and ice shards.',
    accent: '#a8e6ff', sky: ['#081826', '#1d4466'], particles: 'snow', ground: '#dceef8',
    objects: [
      o('ice-giant', 'Ice Giant', 'creature', 7, '#cfeaf8', '#7dd7ff', 'Slow, cold, awake.'),
      o('ice-shard', 'Ice Shard', 'crystal', 3, '#a8e6ff', '#5cc8ff', 'Sharp enough.'),
    ] },
  { id: 'sports-complex', name: 'Sports Complex', route: '/sports-complex', arRoute: '/ar/sports-complex',
    tagline: 'The gate, the gold omega, the stadium.',
    accent: '#ffd97a', sky: ['#0c1420', '#24344d'], particles: 'stars', ground: '#1a2a3d',
    objects: [
      o('stadium-gate', 'Stadium Gate', 'portal', 9, '#8a7a5c', '#ffd97a', 'Stone pillars, gold omega.'),
      o('trophy-cup', 'Trophy Cup', 'crystal', 1.1, '#ffd97a', '#c9a227', 'Twelve sports, one cup.'),
    ] },
  { id: 'jupiter-2', name: 'Jupiter 2', route: '/jupiter-2', arRoute: '/ar/jupiter-2',
    tagline: 'Stormwing\u2019s shadow and the green lever.',
    accent: '#8fe3b0', sky: ['#1a0f08', '#442a14'], particles: 'embers', ground: '#2e1c0e',
    objects: [
      o('storm-dragon', 'Storm Dragon', 'dragon', 20, '#4a5e3a', '#8fe3b0', 'Guardian of the cave.'),
      o('oblivion-lever', 'Oblivion Lever', 'sign', 1.6, '#1d4d2b', '#3dff7a', 'Do not pull. Seriously.'),
    ] },
];

export const arRealmById = (id) => AR_REALMS.find((r) => r.id === id) || null;
export const AR_REGISTRY_COUNT = AR_REALMS.length;
// Room cap: nothing taller than this stands in the room (lexicon law).
export const AR_ROOM_CAP_M = 1.9;
export function arRoomHeight(heightM) {
  return Math.min(Math.max(Number(heightM) || 1, 0.2), AR_ROOM_CAP_M);
}
