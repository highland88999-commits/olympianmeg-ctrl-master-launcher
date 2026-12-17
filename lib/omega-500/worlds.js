// lib/omega-500/worlds.js — every track reflects its world (Merlin,
// Dec 16 2026). One scenery recipe per track: models placed around
// the ribbon by RaceScene, surface tint, sun, and the hero wrap id.
// Pure data — node tests pin all 20.
export const TRACK_WORLDS = Object.freeze({
  'olympus-superspeedway': { scenery: 'grandstand', surfaceColor: '#2b2b30', sun: '#fff3c4', accent: '#facc15', label: 'Flagship grandstands, gold banners, laurel pylons' },
  'nexus-tri-oval': { scenery: 'grandstand', surfaceColor: '#2e2e34', sun: '#ffffff', accent: '#38bdf8', label: 'Nexus grandstands and sky-blue banners' },
  'golden-mile-oval': { scenery: 'wheat', surfaceColor: '#33302a', sun: '#ffd98a', accent: '#f59e0b', label: 'Golden wheat fields and low sun' },
  'aether-ring': { scenery: 'floodlights', surfaceColor: '#23232e', sun: '#c8d8ff', accent: '#818cf8', label: 'Night floodlight towers and aether glow' },
  'titan-bowl': { scenery: 'grandstand', surfaceColor: '#2b2b30', sun: '#ffb37a', accent: '#fb923c', label: 'Steep bowl stands, sunset light' },
  'redwater-ridge-road': { scenery: 'pines', surfaceColor: '#2c2c30', sun: '#fff3c4', accent: '#4ade80', label: 'Ridge pines and rolling green hills' },
  'hawkins-hills': { scenery: 'pines', surfaceColor: '#2c2c30', sun: '#eaffea', accent: '#22c55e', label: 'Hawkins hill pines and crests' },
  'olympus-grand-circuit': { scenery: 'columns', surfaceColor: '#2b2b30', sun: '#ffffff', accent: '#facc15', label: 'Marble columns and temple pylons' },
  'vinewood-valley-run': { scenery: 'vines', surfaceColor: '#2e2c28', sun: '#fff7cc', accent: '#a3e635', label: 'Vineyard rows down the valley' },
  'storm-coast-road': { scenery: 'coast', surfaceColor: '#2a2e33', sun: '#dbeafe', accent: '#38bdf8', label: 'Cliff rocks, sea stacks and storm light' },
  'ember-canyon-course': { scenery: 'canyon', surfaceColor: '#3a2c26', sun: '#ffb37a', accent: '#f97316', label: 'Red canyon walls and ember rocks' },
  'atlas-mountain-pass': { scenery: 'mountains', surfaceColor: '#2c2f33', sun: '#ffffff', accent: '#e2e8f0', label: 'Snow peaks and alpine pines' },
  'nexus-city-streets': { scenery: 'city', surfaceColor: '#26262c', sun: '#ffffff', accent: '#facc15', label: 'Downtown towers and street lamps' },
  'olympus-harbour-front': { scenery: 'harbour', surfaceColor: '#2a2e33', sun: '#fff3c4', accent: '#2dd4bf', label: 'Harbour cranes, boats and water' },
  'redwater-downtown': { scenery: 'city', surfaceColor: '#2a2a2e', sun: '#ffe9c4', accent: '#f87171', label: 'Redwater blocks and storefront glow' },
  'agora-plaza-circuit': { scenery: 'plaza', surfaceColor: '#35302a', sun: '#fff3c4', accent: '#fbbf24', label: 'Agora columns, plaza trees and statues' },
  'luge-ice-run': { scenery: 'ice', surfaceColor: '#bfe3f5', sun: '#ffffff', accent: '#7dd3fc', label: 'Ice shards, snow banks and frozen pines' },
  'earth-2-dino-valley': { scenery: 'dinos', surfaceColor: '#3a3226', sun: '#ff9a3c', accent: '#f59e0b', label: 'Dino herds grazing at sunset, acacia trees' },
  'vortex-spiral': { scenery: 'vortex', surfaceColor: '#2a2438', sun: '#c4b5fd', accent: '#a78bfa', label: 'Spiralling violet rings and floating shards' },
  'erebus-night-circuit': { scenery: 'night', surfaceColor: '#1e1e28', sun: '#a5b4fc', accent: '#818cf8', label: 'Night lamps, moon and dark pines' },
});
export function trackWorld(id) {
  return TRACK_WORLDS[id] || { scenery: 'pines', surfaceColor: '#2b2b30', sun: '#ffffff', accent: '#facc15', label: 'Olympus countryside' };
}
