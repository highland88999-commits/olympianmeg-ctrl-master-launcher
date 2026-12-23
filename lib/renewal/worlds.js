// lib/renewal/worlds.js — Renewal 3D system law (Merlin, Dec 22 2026).
//
// Each of the eight Renewal Plan parts is its own walkable 3D
// world/component. Atlantis and the Omega Tower elevator both reach
// the system, every world portal-connects to its neighbours, to
// Atlantis, to the combined world and back to the elevator, and the
// combined world (/renewal) holds all eight districts together as an
// addition — individual access is never replaced by the merge.
//
// Factory law (Merlin): Aura Genesis and the air purifiers are built
// in a factory, shipping routes carry parts/products between the
// worlds, and Mordor smelting runs with NO employees on site —
// remote operation only. Physical status stays honest: this is the
// working digital system; the physical factory/material/vehicle/
// island are not built yet. Every counter is a labelled simulation.

export const RENEWAL_COMBINED_ROUTE = '/renewal';
export const RENEWAL_ELEVATOR_ROUTE = '/skyscraper';
export const RENEWAL_ELEVATOR_FLOOR = 17; // Renewal & Olympus Works
export const ATLANTIS_ROUTE = '/atlantis';

export const RENEWAL_WORLDS = [
  {
    index: 1, slug: 'air-purifiers', title: 'OUTDOOR AIR PURIFIERS', short: 'Purifiers',
    accent: '#5eead4', sky: 0x071a1c, ground: 0x12312e, fog: 0x071a1c,
    legacy: '/aetheris', status: 'Digital module built',
    role: 'Clean the air where people live.',
    summary: 'Tensegrity purifier towers draw dirty air in at the base, filter it in four stages, and push clean air out the top. The towers are factory-built, shipped to site, and serviced on a tracked cycle.',
    systems: ['Factory line: frame, filter column, ionizer, HEPA + carbon, UV-C', 'Tensegrity tower field, 360° base intake, diffused top exhaust', 'Filter-swap bay and service dock'],
    process: ['Factory build', 'Ship to site', 'Install + register', 'Filter air', 'Service / swap filters'],
    factory: true, remote: false,
    shipping: ['Purifier towers factory → installation sites', 'Spent filters site → Mordor intake'],
    honest: 'Digital working model. Physical towers are not built yet; airflow and coverage figures in the legacy module are design targets, not measured results.',
  },
  {
    index: 2, slug: 'installation-tracking', title: 'PURIFIER INSTALLATION TRACKING', short: 'Tracking',
    accent: '#7dd3fc', sky: 0x081426, ground: 0x10233d, fog: 0x081426,
    legacy: '/olympus-aetheris', status: 'Digital module built',
    role: 'Track every purifier installed and maintained.',
    summary: 'Every purifier gets an identity the day it leaves the factory: where it was installed, who maintains it, filter health, airflow, and when the next service is due.',
    systems: ['Registry globe: every installed unit as a live node', 'Maintenance ledger: installs, swaps, alerts', 'Service routing: crews dispatched by due date'],
    process: ['Unit leaves factory', 'Install registered', 'Health telemetry', 'Alert before failure', 'Service logged'],
    factory: false, remote: false,
    shipping: ['Service crews + filter kits → due sites', 'Health data sites → registry'],
    honest: 'Digital working model with simulated telemetry. No physical units are reporting yet.',
  },
  {
    index: 3, slug: 'aetheris-business', title: 'AETHERIS BUSINESS MODEL', short: 'Business',
    accent: '#fbbf24', sky: 0x1a1206, ground: 0x2e2110, fog: 0x1a1206,
    legacy: '/aetheris', status: 'Digital module built',
    role: 'The business model that pays for the chain.',
    summary: 'The factory, the shipping routes, the service contracts and the money: Aetheris is the engine that funds every other part, from purifier production to the Atlantis foundation.',
    systems: ['Factory hall: production bays for purifiers and Aura Genesis', 'Shipping yard: routes to sites, ports and Mordor', 'Ledger tower: contracts, service revenue, chain funding'],
    process: ['Build in factory', 'Ship + install', 'Service contracts', 'Revenue funds chain', 'Next part unlocks'],
    factory: true, remote: false,
    shipping: ['Factory → installation sites', 'Factory → ports → Atlantis', 'Waste freight → Mordor'],
    honest: 'Digital working model. Buyer, pricing and margin terms are Merlin’s to ratify; nothing here charges anyone.',
  },
  {
    index: 4, slug: 'aura-genesis', title: 'AURA GENESIS', short: 'Aura Genesis',
    accent: '#c4b5fd', sky: 0x120a24, ground: 0x211640, fog: 0x120a24,
    legacy: '/aura-genesis', status: 'Prototype',
    role: 'The air-car — still a prototype.',
    summary: 'A lightweight air-car with solar skin, wind-streaming tunnels, ram-air turbines and compressed-air drive — no combustion engine. It is built on the factory line beside the purifiers and tested on the loop track.',
    systems: ['Factory assembly line + test loop', 'Solar skin, wind tunnels, ram-air turbines', 'Compressed-air tank bay and charge dock'],
    process: ['Factory assembly', 'Energy-balance test', 'Loop-track run', 'Ship to owners', 'Service + refill'],
    factory: true, remote: false,
    shipping: ['Finished cars factory → owners', 'Cars factory → Atlantis dock'],
    honest: 'Prototype only. The archive energy numbers do not close yet — a bench pneumatic loop with a full energy balance is the next physical step, not another render.',
  },
  {
    index: 5, slug: 'waste-extraction', title: 'LAND/WATER WASTE EXTRACTION', short: 'Extraction',
    accent: '#86efac', sky: 0x0a1a10, ground: 0x17301f, fog: 0x0a1a10,
    legacy: '/waste-extraction', status: 'Digital module built',
    role: 'Pull waste out of land and water.',
    summary: 'Crews and vessels pull waste out of landfills, rivers and the ocean garbage patch, sort and recover what can be reused, compress the rest, and freight it to Mordor. Nothing unsorted is ever melted.',
    systems: ['Land extraction terraces + sorting lines', 'Water extraction fleet: skimmers and barges', 'Compression yard and freight dock'],
    process: ['Extract land + water', 'Sort + recover first', 'Remove hazards', 'Compress bales', 'Freight to Mordor'],
    factory: false, remote: false,
    shipping: ['Compressed bales extraction → Mordor', 'Recovered material → factory'],
    honest: 'Digital working model. Throughput, permits and site rules are not settled yet.',
  },
  {
    index: 6, slug: 'mordor', title: 'MORDOR', short: 'Mordor',
    accent: '#fb923c', sky: 0x1c0d05, ground: 0x33190b, fog: 0x1c0d05,
    legacy: '/mordor-smelting', status: 'Digital module built',
    role: 'Smelt waste into Karbonite, starting with the foundation for Atlantis.',
    summary: 'Sorted waste arrives by freight, is pelletized and smelted into Karbonite megablocks, cooled, inspected and shipped out. On top sits the filtration canopy: a ring of air purifiers captures the exhaust before it ever leaves the site and pushes clean air out above. The smelting floor runs with no employees on site — remote operation and autonomous shutdown only.',
    systems: ['The Maw port, intake silos and pellet line', 'Remote smelting caldera — no employees on site', 'Air purifiers on top: filtration canopy over the whole works', 'Eye of Artemis remote operations spire', 'Cooling drydocks, inspection, megablock shipping'],
    process: ['Freight arrives', 'Pelletize feed', 'Remote smelt', 'Filter exhaust through canopy', 'Cool + inspect', 'Ship Karbonite'],
    factory: true, remote: true,
    shipping: ['Karbonite megablocks Mordor → Atlantis foundation', 'Karbonite Mordor → factory products'],
    honest: 'Digital working model. Karbonite is not lab-characterised yet; coastal vs Rockies siting is Merlin’s ruling to make.',
  },
  {
    index: 7, slug: 'atlantis', title: 'ATLANTIS', short: 'Atlantis',
    accent: '#00d4ff', sky: 0x04141f, ground: 0x0a2a3d, fog: 0x04141f,
    legacy: '/atlantis', status: 'Digital island built · number seven',
    role: 'The destination, built digital first — number seven of eight.',
    summary: 'The floating island at the end of the chain: Aegis dome sealed against the sea, gyro pods on the rim, pentagon plaza, dock and speedboat. Every other part feeds this place, and every portal in the system leads back here.',
    systems: ['Aegis dome + sealed island, water never through', 'Gyro pods, pentagon benches, housing + forest rings', 'Dock, speedboat, portal ring to all eight parts'],
    process: ['Karbonite arrives', 'Foundation grows', 'Pods assigned', 'Roll survival', 'Beyond the Gods'],
    factory: false, remote: false,
    shipping: ['Megablocks + supplies → Atlantis dock', 'Aura Genesis cars → Atlantis', 'Launch freight Atlantis → orbit'],
    honest: 'Digital island built and walkable at /atlantis. The physical island waits on parts 1–6.',
  },
  {
    index: 8, slug: 'beyond-the-gods', title: 'BEYOND THE GODS', short: 'Beyond',
    accent: '#e2e8f0', sky: 0x05030f, ground: 0x17102e, fog: 0x05030f,
    legacy: '/beyond-the-gods', status: 'Future — not yet built',
    role: 'Space mining, after Atlantis — last in the chain.',
    summary: 'After Atlantis: spacecraft mine extraterrestrial resources for stronger, replenishing materials, growing international economies. The digital world stands ready; the physical program comes last.',
    systems: ['Launch ring + mining craft', 'Asteroid field and extraction rigs', 'Return freight to Atlantis and Earth'],
    process: ['Launch from Atlantis', 'Survey targets', 'Mine + process', 'Return freight', 'Stronger materials'],
    factory: false, remote: true,
    shipping: ['Craft + rigs Atlantis → orbit', 'Mined resources orbit → Atlantis / Earth'],
    honest: 'Future part. This digital world is the design space; no physical spacecraft exist yet.',
  },
];

export const renewalRoute = (world) => `/renewal/${world.slug}`;
export const worldBySlug = (slug) => RENEWAL_WORLDS.find((w) => w.slug === slug) || null;
export const worldByIndex = (index) => RENEWAL_WORLDS.find((w) => w.index === index) || null;

// Material/money flow between parts — the shipping routes drawn in
// the combined world and listed in every individual world.
export const RENEWAL_FLOWS = [
  { from: 3, to: 1, label: 'Factory builds purifiers', kind: 'factory' },
  { from: 1, to: 2, label: 'Installed units register + report', kind: 'data' },
  { from: 2, to: 1, label: 'Service crews + filter kits', kind: 'shipping' },
  { from: 3, to: 4, label: 'Factory builds Aura Genesis', kind: 'factory' },
  { from: 5, to: 6, label: 'Compressed waste freight to Mordor', kind: 'shipping' },
  { from: 6, to: 7, label: 'Karbonite megablocks to Atlantis foundation', kind: 'shipping' },
  { from: 6, to: 3, label: 'Karbonite to factory products', kind: 'shipping' },
  { from: 4, to: 7, label: 'Aura Genesis cars to Atlantis dock', kind: 'shipping' },
  { from: 1, to: 6, label: 'Spent filters to Mordor intake', kind: 'shipping' },
  { from: 7, to: 8, label: 'Launch freight Atlantis to orbit', kind: 'shipping' },
  { from: 8, to: 7, label: 'Mined resources return to Atlantis', kind: 'shipping' },
  { from: 3, to: 7, label: 'Chain funding + supplies to Atlantis', kind: 'funding' },
];

export const flowsFor = (index) =>
  RENEWAL_FLOWS.filter((f) => f.from === index || f.to === index);

// Portal graph: neighbours in the chain, Atlantis (the hub of the
// system), the combined world, and the Omega Tower elevator.
export function portalsFor(world) {
  if (!world) return [];
  const portals = [];
  const prev = worldByIndex(world.index - 1);
  const next = worldByIndex(world.index + 1);
  if (prev) portals.push({ label: `${prev.index} · ${prev.short}`, route: renewalRoute(prev), kind: 'prev' });
  if (next) portals.push({ label: `${next.index} · ${next.short}`, route: renewalRoute(next), kind: 'next' });
  if (world.index !== 7) {
    portals.push({ label: '7 · Atlantis', route: renewalRoute(worldByIndex(7)), kind: 'atlantis' });
  } else {
    portals.push({ label: 'Full Atlantis island', route: ATLANTIS_ROUTE, kind: 'atlantis' });
  }
  portals.push({ label: 'Combined world', route: RENEWAL_COMBINED_ROUTE, kind: 'combined' });
  portals.push({ label: 'Elevator · Floor 17', route: RENEWAL_ELEVATOR_ROUTE, kind: 'elevator' });
  const seen = new Set();
  return portals.filter((p) => (seen.has(p.route) ? false : (seen.add(p.route), true)));
}

export const combinedPortals = () => [
  ...RENEWAL_WORLDS.map((w) => ({ label: `${w.index} · ${w.short}`, route: renewalRoute(w), kind: 'part' })),
  { label: 'Without Renewal — if it never happens', route: '/renewal/without-renewal', kind: 'without' },
  { label: 'New York Without Renewal — garbage streets', route: '/renewal/new-york-without-renewal', kind: 'nyc-without', short: 'NYC?' },
  { label: 'Moscow Without Renewal — garbage streets', route: '/renewal/moscow-without-renewal', kind: 'moscow-without', short: 'MSK?' },
  { label: 'London Without Renewal — garbage streets', route: '/renewal/london-without-renewal', kind: 'london-without', short: 'LDN?' },
  { label: 'Full Atlantis island', route: ATLANTIS_ROUTE, kind: 'atlantis' },
  { label: 'Elevator · Floor 17', route: RENEWAL_ELEVATOR_ROUTE, kind: 'elevator' },
];

// District placement in the combined world: Atlantis at the centre,
// the other seven around it in chain order.
export function districtPosition(index) {
  if (index === 7) return { x: 0, z: 0 };
  const ring = [1, 2, 3, 4, 5, 6, 8];
  const slot = ring.indexOf(index);
  const angle = (slot / ring.length) * Math.PI * 2 - Math.PI / 2;
  return { x: Math.cos(angle) * 150, z: Math.sin(angle) * 150 };
}

// Labelled simulation state for HUDs: which process stage is active
// and a throughput readout. Simulation only — never real telemetry.
export function processState(world, tSeconds) {
  const steps = world.process.length;
  const cycle = 24; // seconds per full simulated cycle
  const phase = ((tSeconds % cycle) + cycle) % cycle / cycle;
  const stage = Math.min(steps - 1, Math.floor(phase * steps));
  const units = Math.floor(phase * 100);
  return { stage, stageLabel: world.process[stage], units, simulated: true };
}
