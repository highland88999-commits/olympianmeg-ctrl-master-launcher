// lib/ships/glow-art.js — ships glow graphics registry (Dec 15, 2026).
// 42 wraps verified 42/42 vs filled map; catalog ids ships-glow-<surface>.
// Emissive masks are near-black with lit windows/strips: emissiveMap only,
// intensity inside the 0.6-1.0 glow ramp. Exterior/interior/port art is
// drop-in at public/textures/ships/glow/ via the catalog.
export const SHIP_GLOW_ART = {
  'astraeus-forward-hull-emissive': 'ships-glow-astraeus-forward-hull-emissive',
  'astraeus-habitat-ring-emissive': 'ships-glow-astraeus-habitat-ring-emissive',
  'ixion-hull-emissive': 'ships-glow-ixion-hull-emissive',
  'ixion-hall-emissive': 'ships-glow-ixion-hall-emissive',
  'ixion-pod-emissive': 'ships-glow-ixion-pod-emissive',
  'placeus-hull-emissive': 'ships-glow-placeus-hull-emissive',
  'placeus-nose-emissive': 'ships-glow-placeus-nose-emissive',
  'venus-port-hab-emissive': 'ships-glow-venus-port-hab-emissive',
  'venus-port-platform-emissive': 'ships-glow-venus-port-platform-emissive',
  'astraeus-escort-hull': 'ships-glow-astraeus-escort-hull',
  'astraeus-spine-light-strip': 'ships-glow-astraeus-spine-light-strip',
  'astraeus-engine-ring': 'ships-glow-astraeus-engine-ring',
  'astraeus-reactor-containment-ring': 'ships-glow-astraeus-reactor-containment-ring',
  'astraeus-engine-nozzle-inner': 'ships-glow-astraeus-engine-nozzle-inner',
  'ixion-pod-thruster-glow': 'ships-glow-ixion-pod-thruster-glow',
  'placeus-porthole-lit': 'ships-glow-placeus-porthole-lit',
  'placeus-jet-nozzle-inner': 'ships-glow-placeus-jet-nozzle-inner',
  'venus-port-platform-edge-lights': 'ships-glow-venus-port-platform-edge-lights',
  'venus-port-arm-light-strip': 'ships-glow-venus-port-arm-light-strip',
  'venus-port-dome-window-band': 'ships-glow-venus-port-dome-window-band',
  'airlock-door': 'ships-glow-airlock-door',
  'airlock-hazard-ring': 'ships-glow-airlock-hazard-ring',
  'airlock-status-lights': 'ships-glow-airlock-status-lights',
  'astraeus-ceiling': 'ships-glow-astraeus-ceiling',
  'ixion-ceiling': 'ships-glow-ixion-ceiling',
  'placeus-ceiling': 'ships-glow-placeus-ceiling',
  'ship-ceiling-light-strip': 'ships-glow-ship-ceiling-light-strip',
  'astraeus-spine-floor': 'ships-glow-astraeus-spine-floor',
  'astraeus-hub-floor': 'ships-glow-astraeus-hub-floor',
  'astraeus-engineering-wall': 'ships-glow-astraeus-engineering-wall',
  'astraeus-reactor-floor': 'ships-glow-astraeus-reactor-floor',
  'ixion-drive-wall': 'ships-glow-ixion-drive-wall',
  'placeus-cockpit-wall': 'ships-glow-placeus-cockpit-wall',
  'placeus-engine-floor': 'ships-glow-placeus-engine-floor',
  'placeus-farm-grow-light': 'ships-glow-placeus-farm-grow-light',
  'placeus-food-galley': 'ships-glow-placeus-food-galley',
  'placeus-med-bed': 'ships-glow-placeus-med-bed',
  'ship-cockpit-seat': 'ships-glow-ship-cockpit-seat',
  'ship-pod-bed': 'ships-glow-ship-pod-bed',
  'ship-stair-tread': 'ships-glow-ship-stair-tread',
  'ship-bridge-console': 'ships-glow-ship-bridge-console',
  'ship-orb-cabinet-frame': 'ships-glow-ship-orb-cabinet-frame',
};

export const SHIP_GLOW_MASKS = {
  'astraeus-forward-hull': 'ships-glow-astraeus-forward-hull-emissive',
  'astraeus-habitat-ring': 'ships-glow-astraeus-habitat-ring-emissive',
  'ixion-hull': 'ships-glow-ixion-hull-emissive',
  'ixion-hall': 'ships-glow-ixion-hall-emissive',
  'ixion-pod': 'ships-glow-ixion-pod-emissive',
  'placeus-hull': 'ships-glow-placeus-hull-emissive',
  'placeus-nose': 'ships-glow-placeus-nose-emissive',
  'venus-port-hab': 'ships-glow-venus-port-hab-emissive',
  'venus-port-platform': 'ships-glow-venus-port-platform-emissive',
};

export function shipGlowMaskId(surface) {
  return SHIP_GLOW_MASKS[surface] || null;
}
