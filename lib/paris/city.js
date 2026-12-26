// lib/paris/city.js — Paris mirror data + simulation (Merlin
// Dec 16 2026, plan ~/workspace/paris/PLAN.md). Pure and
// node-testable: Seine + islands, 20 arrondissements, Haussmann
// boulevards and fabric, landmarks at real heights (one shared
// x0.6 factor), rideable Métro subset, walkable Catacombs,
// climbable Eiffel Tower, street life. The scene renders what
// this module says; collision derives from the same tables.
//
// Local axes: +x east, +z south. Origin: Place de la Concorde
// (the guillotine plaza anchor). Accordion ~1:3 horizontal,
// human scale true, endless fabric past the mirror, no barriers.
import { ECOSYSTEM_VEHICLES, pickEcosystemVehicle, pickParkedVehicle, vehicleWeight } from '../world/ecosystem-vehicles.js';

export const PARIS_CHUNK_M = 128;
export const PARIS_STREAM_RADIUS = 2;
export const PARIS_FAR_RADIUS = 6;
export const PARIS_HEIGHT_SCALE = 0.6;
export const SPAWN = Object.freeze({ x: -34, z: 26, yaw: -0.91 }); // Concorde, facing the obelisk
// THE GUILLOTINE MACHINE BEHIND SPAWN (Merlin, Dec 26 2026): the
// exact /guillotine machine (lib/guillotine/machine.js, shared
// builder) stands as a physical object 10 m BEHIND where the user
// spawns, front (+z local: blade, log, winch) facing the spawn so
// turning around meets it face-on. Scale 0.01 of the original
// scene units: deck 4.2 x 2.7 m, crossbar top ~6.45 m. The older
// historical scaffold landmark at (-58, 34) stays where it was;
// /guillotine itself stays until Merlin reviews Paris and rules.
const GUILLOTINE_FORWARD = { x: -Math.sin(SPAWN.yaw), z: -Math.cos(SPAWN.yaw) };
export const PARIS_GUILLOTINE = Object.freeze({
  x: SPAWN.x - GUILLOTINE_FORWARD.x * 10,
  z: SPAWN.z - GUILLOTINE_FORWARD.z * 10,
  behindM: 10,
  scale: 0.01,
  // three.js rotation.y that turns the machine front (+z) toward spawn
  rotY: Math.atan2(GUILLOTINE_FORWARD.x, GUILLOTINE_FORWARD.z),
});
// Torch braziers in machine-local metres (TORCH_POSITIONS x scale).
export const PARIS_GUILLOTINE_TORCHES = Object.freeze(
  [[-3.3, 2], [3.3, 2], [0, -3.8]].map(([x, z]) => Object.freeze({ x, z })));
export function parisGuillotineSolids() {
  const g = PARIS_GUILLOTINE;
  const cos = Math.cos(g.rotY); const sin = Math.sin(g.rotY);
  // parisCollide rot convention is the negation of three.js rotY.
  const solids = [{ x: g.x, z: g.z, w: 4.8, d: 3.4, rot: -g.rotY, solid: true }];
  for (const t of PARIS_GUILLOTINE_TORCHES) {
    solids.push({
      x: g.x + t.x * cos + t.z * sin,
      z: g.z - t.x * sin + t.z * cos,
      w: 0.7, d: 0.7, rot: 0, solid: true,
    });
  }
  return solids;
}
export const CONCORDE = Object.freeze({ x: 0, z: 0 });
export const EIFFEL_POS = Object.freeze({ x: -520, z: 430 });
export const CATACOMBS_ENTRANCE = Object.freeze({ x: 180, z: 980 }); // Denfert-Rochereau
export const PARIS_RESEARCH = Object.freeze({
  population: 2100000, areaKm2: 105, arrondissements: 20,
  metroLines: 16, metroStations: 321, metroKm: 245.6, metroOpened: 1900,
  catacombsDepthM: 20, catacombsRouteKm: 1.5, catacombsRemains: 6000000,
  quarryGalleriesKm: 300, eiffelHeightM: 330, eiffelFloorsM: [57, 115, 276],
  concordeHa: 7.6, concordeGuillotinings: 1119, bridges: 37,
});
export const FARE = Object.freeze({
  currentGold: 0,
  status: 'free — Métro, Catacombs and Eiffel lift charge nothing; any fare is Merlin\'s number to set',
  proposal: 'If Merlin wants fares: propose 1 gold flat per ride/entry '
    + '(100 gold = $1). Not decided, not charged.',
});

// ---- Seine + islands ---------------------------------------------
export const SEINE_POINTS = Object.freeze([
  [-2100, 560], [-1500, 440], [-1050, 350], [-700, 300], [-420, 235],
  [-160, 185], [80, 155], [340, 135], [620, 112], [900, 128],
  [1180, 185], [1500, 275], [1900, 420], [2400, 600],
]);
export const SEINE_HALF_WIDTH = 38;
export function seineCenterZ(x) {
  const pts = SEINE_POINTS;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, z0] = pts[i - 1]; const [x1, z1] = pts[i];
      return z0 + (z1 - z0) * ((x - x0) / (x1 - x0));
    }
  }
  return pts[pts.length - 1][1];
}
export const ILE_DE_LA_CITE = Object.freeze({ x: 720, z: 108, rx: 165, rz: 33 });
export const ILE_SAINT_LOUIS = Object.freeze({ x: 955, z: 128, rx: 85, rz: 25 });
const inEllipse = (x, z, e) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2 <= 1;
export const PARIS_PARKS = Object.freeze([
  { id: 'tuileries', name: 'Jardin des Tuileries', x: 235, z: 55, rx: 150, rz: 55 },
  { id: 'luxembourg', name: 'Jardin du Luxembourg', x: 480, z: 455, rx: 110, rz: 85 },
  { id: 'champ-de-mars', name: 'Champ de Mars', x: -520, z: 545, rx: 95, rz: 130 },
  { id: 'trocadero', name: 'Trocadéro Gardens', x: -625, z: 300, rx: 80, rz: 55 },
  { id: 'bois-boulogne', name: 'Bois de Boulogne', x: -1250, z: 120, rx: 330, rz: 420 },
  { id: 'bois-vincennes', name: 'Bois de Vincennes', x: 1950, z: 330, rx: 360, rz: 330 },
  { id: 'buttes-chaumont', name: 'Parc des Buttes-Chaumont', x: 1080, z: -560, rx: 120, rz: 95 },
  { id: 'montsouris', name: 'Parc Montsouris', x: 330, z: 1130, rx: 95, rz: 80 },
  { id: 'pere-lachaise', name: 'Père Lachaise Cemetery', x: 1500, z: -430, rx: 150, rz: 115 },
  { id: 'jardin-plantes', name: 'Jardin des Plantes', x: 900, z: 330, rx: 95, rz: 75 },
]);
export const parkAt = (x, z) => PARIS_PARKS.find((p) => inEllipse(x, z, p)) || null;
export function parisZone(x, z) {
  if (inEllipse(x, z, ILE_DE_LA_CITE)) return 'ile-de-la-cite';
  if (inEllipse(x, z, ILE_SAINT_LOUIS)) return 'ile-saint-louis';
  const park = parkAt(x, z);
  if (park) return park.id;
  if (Math.abs(z - seineCenterZ(x)) < SEINE_HALF_WIDTH) return 'seine';
  if (Math.hypot(x - CONCORDE.x, z - CONCORDE.z) < 95) return 'concorde';
  return z < seineCenterZ(x) ? 'rive-droite' : 'rive-gauche';
}
export const isWaterZone = (zone) => zone === 'seine';

// 20 arrondissements, spiral from the Louvre. Anchor points are
// approximate centres at mirror scale; classifier = nearest anchor
// (honest approximation, stated in INFO).
export const ARRONDISSEMENTS = Object.freeze([
  [1, 'Louvre', 330, -30], [2, 'Bourse', 470, -190], [3, 'Temple', 760, -170],
  [4, 'Hôtel-de-Ville', 820, -40], [5, 'Panthéon', 680, 430],
  [6, 'Luxembourg', 400, 320], [7, 'Palais-Bourbon', -260, 300],
  [8, 'Élysée', -190, -170], [9, 'Opéra', 210, -360],
  [10, 'Entrepôt', 760, -430], [11, 'Popincourt', 1120, -230],
  [12, 'Reuilly', 1420, 90], [13, 'Gobelins', 900, 640],
  [14, 'Observatoire', 120, 900], [15, 'Vaugirard', -520, 720],
  [16, 'Passy', -820, 180], [17, 'Batignolles-Monceau', -260, -560],
  [18, 'Butte-Montmartre', 330, -820], [19, 'Buttes-Chaumont', 1120, -620],
  [20, 'Ménilmontant', 1450, -430],
].map(([n, name, x, z]) => Object.freeze({ n, name, x, z })));
export function arrondissementAt(x, z) {
  let best = null; let bestD = 1e18;
  for (const a of ARRONDISSEMENTS) {
    const d = (a.x - x) ** 2 + (a.z - z) ** 2;
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}

// ---- Boulevards (traffic + pedestrian axes) ----------------------
export const BOULEVARDS = Object.freeze([
  { id: 'champs-elysees', name: 'Champs-Élysées', width: 26,
    points: [[-40, -18], [-330, -130], [-640, -255]] },
  { id: 'rivoli', name: 'Rue de Rivoli', width: 15,
    points: [[-30, 30], [300, 18], [620, 8], [900, -6], [1150, -40]] },
  { id: 'saint-germain', name: 'Boulevard Saint-Germain', width: 16,
    points: [[-160, 260], [180, 285], [520, 300], [800, 270]] },
  { id: 'sebastopol', name: 'Boulevard de Sébastopol', width: 16,
    points: [[620, -560], [610, -200], [615, 60], [640, 330]] },
  { id: 'haussmann', name: 'Boulevard Haussmann', width: 17,
    points: [[-420, -300], [60, -335], [520, -330], [900, -300]] },
  { id: 'magenta', name: 'Boulevard de Magenta', width: 16,
    points: [[250, -420], [620, -470], [1050, -430]] },
  { id: 'montparnasse', name: 'Boulevard du Montparnasse', width: 16,
    points: [[-420, 700], [60, 735], [420, 700]] },
  { id: 'denfert', name: 'Avenue Denfert-Rochereau', width: 15,
    points: [[120, 700], [170, 900], [205, 1080]] },
  { id: 'republique', name: 'Boulevard Voltaire', width: 16,
    points: [[980, -330], [1250, -180], [1580, 20]] },
  { id: 'grande-armee', name: 'Avenue de la Grande Armée', width: 22,
    points: [[-640, -255], [-1050, -350], [-1500, -420]] },
  { id: 'saint-michel', name: 'Boulevard Saint-Michel', width: 15,
    points: [[640, 180], [650, 460], [640, 720]] },
  { id: 'clichy', name: 'Boulevard de Clichy', width: 15,
    points: [[-160, -520], [180, -560], [520, -540]] },
]);
export function boulevardDistance(x, z) {
  let best = 1e18; let bestId = null;
  for (const b of BOULEVARDS) {
    for (let i = 0; i < b.points.length - 1; i++) {
      const [ax, az] = b.points[i]; const [bx, bz] = b.points[i + 1];
      const dx = bx - ax; const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
      if (d < best) { best = d; bestId = b.id; }
    }
  }
  return { distance: best, id: bestId };
}
export function boulevardPoint(b, s) {
  // s = metres along the polyline from its first point.
  let remaining = s;
  for (let i = 0; i < b.points.length - 1; i++) {
    const [ax, az] = b.points[i]; const [bx, bz] = b.points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (remaining <= len) {
      const t = len ? remaining / len : 0;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t,
        heading: Math.atan2(bx - ax, bz - az) };
    }
    remaining -= len;
  }
  const [ax, az] = b.points[b.points.length - 2];
  const [bx, bz] = b.points[b.points.length - 1];
  return { x: bx, z: bz, heading: Math.atan2(bx - ax, bz - az) };
}
export const boulevardLength = (b) => b.points.reduce((sum, p, i) =>
  i === 0 ? 0 : sum + Math.hypot(p[0] - b.points[i - 1][0], p[1] - b.points[i - 1][1]), 0);

// ---- Landmarks (real heights, one shared factor) -----------------
export const PARIS_LANDMARKS = Object.freeze([
  { id: 'eiffel', name: 'Eiffel Tower', x: EIFFEL_POS.x, z: EIFFEL_POS.z, h: 330, w: 125, shape: 'eiffel' },
  { id: 'arc-triomphe', name: 'Arc de Triomphe', x: -665, z: -268, h: 50, w: 45, d: 22, shape: 'arch' },
  { id: 'notre-dame', name: 'Notre-Dame', x: 815, z: 105, h: 69, w: 48, d: 90, shape: 'cathedral' },
  { id: 'sacre-coeur', name: 'Sacré-Cœur', x: 350, z: -930, h: 83, w: 60, d: 48, shape: 'basilica' },
  { id: 'pantheon', name: 'Panthéon', x: 665, z: 520, h: 83, w: 55, d: 70, shape: 'dome' },
  { id: 'invalides', name: 'Les Invalides', x: -270, z: 345, h: 107, w: 60, d: 60, shape: 'gold-dome' },
  { id: 'louvre', name: 'Louvre', x: 400, z: 30, h: 30, w: 180, d: 60, shape: 'palace' },
  { id: 'louvre-pyramid', name: 'Louvre Pyramid', x: 345, z: 62, h: 21, w: 35, shape: 'pyramid' },
  { id: 'opera', name: 'Opéra Garnier', x: 205, z: -345, h: 56, w: 70, d: 55, shape: 'opera' },
  { id: 'madeleine', name: 'La Madeleine', x: -85, z: -165, h: 30, w: 55, d: 32, shape: 'temple' },
  { id: 'sainte-chapelle', name: 'Sainte-Chapelle', x: 675, z: 92, h: 42, w: 20, d: 36, shape: 'chapel' },
  { id: 'conciergerie', name: 'Conciergerie', x: 620, z: 82, h: 28, w: 70, d: 26, shape: 'palace' },
  { id: 'bastille-column', name: 'July Column, Bastille', x: 1150, z: -55, h: 52, w: 8, shape: 'column' },
  { id: 'montparnasse-tower', name: 'Tour Montparnasse', x: -70, z: 765, h: 210, w: 42, d: 28, shape: 'slab' },
  { id: 'grande-arche', name: 'Grande Arche', x: -1620, z: -445, h: 110, w: 70, d: 30, shape: 'arche' },
  { id: 'moulin-rouge', name: 'Moulin Rouge', x: 235, z: -585, h: 24, w: 34, d: 22, shape: 'moulin' },
  { id: 'gare-du-nord', name: 'Gare du Nord', x: 625, z: -600, h: 32, w: 90, d: 40, shape: 'station' },
  { id: 'gare-de-lyon', name: 'Gare de Lyon', x: 1060, z: 175, h: 38, w: 80, d: 38, shape: 'station' },
  { id: 'hotel-de-ville', name: 'Hôtel de Ville', x: 825, z: -28, h: 32, w: 75, d: 40, shape: 'palace' },
  { id: 'palais-royal', name: 'Palais Royal', x: 335, z: -65, h: 26, w: 85, d: 50, shape: 'palace' },
  { id: 'luxembourg-palace', name: 'Luxembourg Palace', x: 455, z: 415, h: 28, w: 80, d: 40, shape: 'palace' },
  { id: 'obelisk', name: 'Luxor Obelisk', x: 0, z: 0, h: 23, w: 5, shape: 'obelisk' },
  { id: 'guillotine', name: 'Guillotine (historical site)', x: -58, z: 34, h: 5, w: 6, shape: 'guillotine' },
  { id: 'pantheon-dome-note', name: 'Sorbonne', x: 600, z: 430, h: 34, w: 45, d: 45, shape: 'dome' },
  { id: 'trocadero-palais', name: 'Palais de Chaillot', x: -640, z: 285, h: 28, w: 95, d: 40, shape: 'palace' },
  { id: 'canal-saint-martin', name: 'Canal Saint-Martin', x: 930, z: -430, h: 6, w: 26, d: 260, shape: 'canal' },
]);
export const landmarkById = (id) => PARIS_LANDMARKS.find((l) => l.id === id);

// Bridges: walkable decks over the Seine at real crossings.
export const PARIS_BRIDGES = Object.freeze([
  ['Pont de Grenelle', -820], ['Pont Mirabeau', -760], ['Pont de Bir-Hakeim', -640],
  ['Pont d\'Iéna', -545], ['Pont de l\'Alma', -415], ['Pont Alexandre III', -295],
  ['Pont des Invalides', -175], ['Pont de la Concorde', -8], ['Pont Royal', 330],
  ['Pont du Carrousel', 430], ['Pont des Arts', 540], ['Pont Neuf', 625],
  ['Pont Saint-Michel', 700], ['Pont au Double', 790], ['Pont de Sully', 905],
  ['Pont d\'Austerlitz', 1055], ['Pont de Bercy', 1260], ['Pont de Tolbiac', 1420],
].map(([name, x]) => Object.freeze({
  id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, x,
  z: seineCenterZ(x), deckH: 7, width: 15,
})));
export function bridgeAt(x, z) {
  for (const b of PARIS_BRIDGES) {
    if (Math.abs(x - b.x) <= b.width / 2 && Math.abs(z - b.z) <= SEINE_HALF_WIDTH + 26)
      return b;
  }
  return null;
}
// Montmartre hill + bridge decks + islands proud of the water.
export function parisGroundHeight(x, z) {
  const bridge = bridgeAt(x, z);
  if (bridge) {
    const t = Math.abs(z - bridge.z) / (SEINE_HALF_WIDTH + 26);
    return bridge.deckH * Math.max(0, 1 - t * t);
  }
  const hill = Math.hypot(x - 350, z + 930);
  if (hill < 260) return 26 * Math.max(0, 1 - hill / 260) ** 1.5;
  const zone = parisZone(x, z);
  if (zone === 'ile-de-la-cite' || zone === 'ile-saint-louis') return 2;
  return 0;
}

// ---- Chunk generator: Haussmann fabric ---------------------------
function seedInt(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = Math.imul(t ^ (t >>> 7), 61 | t) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const nearLandmark = (x, z, pad = 0) => PARIS_LANDMARKS.some((l) =>
  Math.hypot(l.x - x, l.z - z) < Math.max(l.w, l.d || 0) * 0.62 + 16 + pad);

// Sector street angles: Paris blocks turn with the boulevards.
function sectorAngle(x, z) {
  if (x < -700) return 0.42;
  if (z < -450) return -0.18;
  if (x > 900) return 0.24;
  if (z > 550) return -0.3;
  return 0.08;
}
function generateChunk(cx, cz, far) {
  const out = [];
  const x0 = cx * PARIS_CHUNK_M; const z0 = cz * PARIS_CHUNK_M;
  const x1 = x0 + PARIS_CHUNK_M; const z1 = z0 + PARIS_CHUNK_M;
  const inChunk = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  const tile = far ? 32 : 16;
  for (let tx = Math.floor(x0 / tile) * tile; tx < x1; tx += tile)
    for (let tz = Math.floor(z0 / tile) * tile; tz < z1; tz += tile) {
      const gx = tx + tile / 2; const gz = tz + tile / 2;
      if (!inChunk(gx, gz)) continue;
      const zone = parisZone(gx, gz);
      if (zone === 'seine') out.push({ kind: 'water', x: gx, z: gz, w: tile + 0.4, d: tile + 0.4, solid: false });
      else if (parkAt(gx, gz)) out.push({ kind: 'park-ground', x: gx, z: gz, w: tile + 0.4, d: tile + 0.4, solid: false });
      else if (zone === 'concorde') out.push({ kind: 'plaza', x: gx, z: gz, w: tile + 0.4, d: tile + 0.4, solid: false });
    }
  if (!far) {
    const rand = rng32(seedInt(`PAR-trees-${cx},${cz}`));
    for (let i = 0; i < 46; i++) {
      const x = x0 + rand() * PARIS_CHUNK_M; const z = z0 + rand() * PARIS_CHUNK_M;
      if (parkAt(x, z) || parisZone(x, z) === 'concorde')
        out.push({ kind: 'tree', x, z, h: 6 + rand() * 4, w: 2.2, solid: true });
    }
    // Boulevard road ribbons through the chunk.
    for (const b of BOULEVARDS) {
      const len = boulevardLength(b);
      for (let s = 0; s < len; s += 32) {
        const p = boulevardPoint(b, s + 16);
        if (!inChunk(p.x, p.z)) continue;
        out.push({ kind: 'road', x: p.x, z: p.z, w: b.width, d: 34,
          rot: -p.heading, solid: false, boulevard: b.id });
      }
    }
  }
  // Haussmann blocks on the sector grid.
  const ccx = (x0 + x1) / 2; const ccz = (z0 + z1) / 2;
  const angle = sectorAngle(ccx, ccz);
  const cos = Math.cos(angle); const sin = Math.sin(angle);
  const pitchU = 54; const pitchV = 30;
  const cu = ccx * cos + ccz * sin; const cv = -ccx * sin + ccz * cos;
  const reach = 115;
  const iu0 = Math.floor((cu - reach) / pitchU); const iu1 = Math.floor((cu + reach) / pitchU);
  const iv0 = Math.floor((cv - reach) / pitchV); const iv1 = Math.floor((cv + reach) / pitchV);
  for (let iu = iu0; iu <= iu1; iu++) for (let iv = iv0; iv <= iv1; iv++) {
    const u = (iu + 0.5) * pitchU; const v = (iv + 0.5) * pitchV;
    const rand = rng32(seedInt(`PAR-block-${iu},${iv},${angle.toFixed(2)}`));
    const lots = far ? 1 : 3;
    for (let lot = 0; lot < lots; lot++) {
      const lotU = u + (far ? 0 : (lot - 1) * ((pitchU - 10) / lots));
      const lx = lotU * cos - v * sin; const lz = lotU * sin + v * cos;
      const skip = rand(); const tone = rand();
      const floors = 5 + Math.floor(rand() * 3); // Haussmann 5-7 storeys
      const modern = Math.hypot(lx, lz) > 1500 && rand() < 0.3;
      const h = modern ? 26 + rand() * 42 : floors * 3.1 * PARIS_HEIGHT_SCALE + 3;
      if (!inChunk(lx, lz)) continue;
      const zone = parisZone(lx, lz);
      if (zone === 'seine' || zone === 'concorde' || parkAt(lx, lz)) continue;
      if (skip < 0.07) continue; // courtyard / pocket garden
      if (boulevardDistance(lx, lz).distance < 17) continue;
      if (bridgeAt(lx, lz)) continue; // bridge decks + approaches stay clear
      if (nearLandmark(lx, lz)) continue;
      if (Math.abs(lz - seineCenterZ(lx)) < SEINE_HALF_WIDTH + 14
        && zone !== 'ile-de-la-cite' && zone !== 'ile-saint-louis') continue;
      out.push({
        kind: 'building', x: lx, z: lz, rot: angle,
        w: far ? pitchU - 8 : (pitchU - 10) / lots - 1.2,
        d: pitchV - 11, h, floors, tone, modern,
        shape: modern ? 'modern' : 'haussmann', solid: true,
      });
    }
    if (!far) {
      // Local street along the block edge.
      const rv = v + pitchV / 2;
      const rx = u * cos - rv * sin; const rz = u * sin + rv * cos;
      if (inChunk(rx, rz) && parisZone(rx, rz) !== 'seine'
        && boulevardDistance(rx, rz).distance > 14)
        out.push({ kind: 'road', x: rx, z: rz, w: pitchU, d: 7, rot: angle, solid: false });
    }
  }
  return out;
}
export const parisChunkBuildings = (cx, cz) => generateChunk(cx, cz, false);
export const parisFarChunkBuildings = (cx, cz) => generateChunk(cx, cz, true);
export function parisChunksAround(x, z, radius = PARIS_STREAM_RADIUS) {
  const cx = Math.floor(x / PARIS_CHUNK_M); const cz = Math.floor(z / PARIS_CHUNK_M);
  const out = [];
  for (let dx = -radius; dx <= radius; dx++)
    for (let dz = -radius; dz <= radius; dz++) out.push([cx + dx, cz + dz]);
  return out;
}
export function parisFarChunksAround(x, z) {
  const cx = Math.floor(x / PARIS_CHUNK_M); const cz = Math.floor(z / PARIS_CHUNK_M);
  const out = [];
  for (let dx = -PARIS_FAR_RADIUS; dx <= PARIS_FAR_RADIUS; dx++)
    for (let dz = -PARIS_FAR_RADIUS; dz <= PARIS_FAR_RADIUS; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) <= PARIS_STREAM_RADIUS) continue;
      out.push([cx + dx, cz + dz]);
    }
  return out;
}
export const parisLandmarkSolids = () => PARIS_LANDMARKS
  .filter((l) => !['eiffel', 'obelisk', 'guillotine', 'canal-saint-martin',
    'louvre-pyramid', 'arc-triomphe', 'grande-arche'].includes(l.id))
  .map((l) => ({ x: l.x, z: l.z, w: l.w * PARIS_HEIGHT_SCALE + 8,
    d: (l.d || l.w) * PARIS_HEIGHT_SCALE + 8, rot: 0, solid: true }))
  .concat([
    { x: 0, z: 0, w: 7, d: 7, rot: 0, solid: true }, // obelisk base
    { x: -58, z: 34, w: 7, d: 5, rot: 0, solid: true }, // guillotine scaffold
    { x: 0, z: -42, w: 11, d: 11, rot: 0, solid: true }, // Concorde fountain N
    { x: 0, z: 42, w: 11, d: 11, rot: 0, solid: true }, // Concorde fountain S
    // Arc de Triomphe piers — the arch itself stays walk-through.
    { x: -661.3, z: -277, w: 7.5, d: 13, rot: -1.18, solid: true },
    { x: -668.7, z: -259, w: 7.5, d: 13, rot: -1.18, solid: true },
    // Grande Arche legs — walk-through frame.
    { x: -1613.7, z: -460.3, w: 9, d: 18, rot: -1.18, solid: true },
    { x: -1626.3, z: -429.7, w: 9, d: 18, rot: -1.18, solid: true },
  ])
  // The exact /guillotine machine behind spawn + its torch stands.
  .concat(parisGuillotineSolids());

// Collision, shared renderer<->physics (same pattern as NYC).
export function parisCollide(pos, radius, solids) {
  let { x, z } = pos;
  for (const s of solids) {
    if (!s.solid && s.kind) continue;
    const rot = s.rot || 0;
    const cos = Math.cos(rot); const sin = Math.sin(rot);
    let dx = x - s.x; let dz = z - s.z;
    let lx = dx * cos + dz * sin; let lz = -dx * sin + dz * cos;
    const hw = (s.w || 4) / 2 + radius; const hd = (s.d || s.w || 4) / 2 + radius;
    if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
      if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx || 1) * hw;
      else lz = Math.sign(lz || 1) * hd;
      dx = lx * cos - lz * sin; dz = lx * sin + lz * cos;
      x = s.x + dx; z = s.z + dz;
    }
  }
  return { x, z };
}
export function parisMove(pos, delta, radius, solids) {
  // Axis-separated slide (Merlin Dec 20: movement snapped back to
  // the plaza; buildings must be solid). The old loop accepted a
  // collide push-out even when it teleported the walker across a
  // solid, then broke — one frame could jump metres. Now each
  // axis moves in small steps and a step that would need a push
  // bigger than the step itself is refused, so the walker slides
  // along walls and can never pass through or snap.
  const dist = Math.hypot(delta.x, delta.z);
  const steps = Math.max(1, Math.ceil(dist / 0.3));
  let cur = { x: pos.x, z: pos.z };
  for (let i = 0; i < steps; i++) {
    for (const axis of ['x', 'z']) {
      const step = (axis === 'x' ? delta.x : delta.z) / steps;
      if (!step) continue;
      const target = { ...cur, [axis]: cur[axis] + step };
      const pushed = parisCollide(target, radius, solids);
      // Accept only a push no larger than the step (a graze);
      // anything bigger means the step entered a solid — refuse
      // it and keep the other axis sliding.
      if (Math.hypot(pushed.x - target.x, pushed.z - target.z)
        <= Math.abs(step) + 0.02) cur = pushed;
    }
  }
  // Never move farther than the input asked (graze push-outs
  // included) — displacement is capped at the delta length.
  const moved = Math.hypot(cur.x - pos.x, cur.z - pos.z);
  if (moved > dist && moved > 0) {
    cur = { x: pos.x + (cur.x - pos.x) * (dist / moved),
      z: pos.z + (cur.z - pos.z) * (dist / moved) };
  }
  return cur;
}

// ---- Street furniture + sidewalks (Paris style) ------------------
export const FURNITURE_COLOURS = Object.freeze({
  lamp: 0x2e4a3e, 'plane-tree': 0x4a7d3c, 'morris-column': 0x1e5d3a,
  'wallace-fountain': 0x1e6d4a, 'cafe-table': 0xd8d2c4, bench: 0x2e5d3a,
  'velib-dock': 0x3a9a5a, 'bouquiniste-box': 0x2e5d3a, 'metro-entrance': 0x1e7d4a,
});
export function parisStreetChunk(cx, cz) {
  const out = [];
  const x0 = cx * PARIS_CHUNK_M; const z0 = cz * PARIS_CHUNK_M;
  const x1 = x0 + PARIS_CHUNK_M; const z1 = z0 + PARIS_CHUNK_M;
  const inChunk = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  const push = (item) => { if (inChunk(item.x, item.z)) out.push(item); };
  // Along boulevards: lamps + plane trees at the curb, café
  // terraces + Morris columns + Wallace fountains on the wide
  // sidewalk, clear walking path between (never blocked).
  for (const b of BOULEVARDS) {
    const len = boulevardLength(b);
    // Sidewalk slabs both sides, clear path centre unblocked.
    for (let s = 12; s < len; s += 24) {
      const p = boulevardPoint(b, s);
      push({ kind: 'sidewalk', x: p.x, z: p.z, rot: -p.heading,
        w: b.width + 11, d: 25, solid: false, zone: 'sidewalk' });
    }
    const rand = rng32(seedInt(`PAR-furn-${b.id}`));
    for (let s = 12; s < len; s += 24) {
      const p = boulevardPoint(b, s);
      const rx = Math.cos(p.heading); const rz = -Math.sin(p.heading);
      for (const side of [-1, 1]) {
        const curb = b.width / 2 + 1.1;
        const front = b.width / 2 + 4.6;
        const roll = rand();
        push({ kind: s % 48 < 24 ? 'lamp' : 'plane-tree',
          x: p.x + rx * side * curb, z: p.z + rz * side * curb,
          rot: 0, w: 0.4, d: 0.4, h: s % 48 < 24 ? 5.6 : 7, solid: true, zone: 'furnishing' });
        if (roll < 0.3)
          push({ kind: 'cafe-table', x: p.x + rx * side * front, z: p.z + rz * side * front,
            rot: 0, w: 0.9, d: 0.9, h: 0.75, solid: true, zone: 'frontage' });
        else if (roll < 0.42)
          push({ kind: 'morris-column', x: p.x + rx * side * front, z: p.z + rz * side * front,
            rot: 0, w: 1.3, d: 1.3, h: 3.4, solid: true, zone: 'frontage' });
        else if (roll < 0.5)
          push({ kind: 'wallace-fountain', x: p.x + rx * side * curb, z: p.z + rz * side * curb,
            rot: 0, w: 0.8, d: 0.8, h: 2.7, solid: true, zone: 'furnishing' });
        else if (roll < 0.6)
          push({ kind: 'bench', x: p.x + rx * side * front, z: p.z + rz * side * front,
            rot: -p.heading, w: 2.2, d: 0.7, h: 0.6, solid: true, zone: 'frontage' });
        else if (roll < 0.68)
          push({ kind: 'velib-dock', x: p.x + rx * side * curb, z: p.z + rz * side * curb,
            rot: -p.heading, w: 1.1, d: 6, h: 1.1, solid: true, zone: 'furnishing' });
        // Parked row at the curb — every ecosystem vehicle parks.
        if (rand() < 0.72) {
          const spec = pickParkedVehicle(rand, 'paris');
          push({ kind: 'parked-car', type: spec.id,
            x: p.x + rx * side * (b.width / 2 - 1.6),
            z: p.z + rz * side * (b.width / 2 - 1.6), rot: -p.heading,
            w: spec.w, d: spec.len, h: spec.h, solid: true, zone: 'roadway', tone: rand() });
        }
      }
    }
  }
  // Bouquiniste boxes along the quais.
  for (let x = Math.floor(x0 / 18) * 18; x < x1; x += 18) {
    for (const side of [-1, 1]) {
      const z = seineCenterZ(x) + side * (SEINE_HALF_WIDTH + 3);
      if (parkAt(x, z)) continue;
      push({ kind: 'bouquiniste-box', x, z, rot: 0, w: 2.6, d: 1, h: 1.15,
        solid: true, zone: 'frontage' });
    }
  }
  return out;
}
export function furnitureBlocksClearPath(item) {
  if (!item.solid) return false;
  // Clear path = band between furnishing curb and frontage on
  // boulevards; placement tags prove the zone, geometry check
  // verifies distance from boulevard centreline is outside it.
  const { distance, id } = boulevardDistance(item.x, item.z);
  const b = BOULEVARDS.find((v) => v.id === id);
  if (!b) return false;
  const clearInner = b.width / 2 + 1.9;
  const clearOuter = b.width / 2 + 3.9;
  return distance > clearInner && distance < clearOuter
    && item.zone !== 'roadway';
}

// ---- Traffic + pedestrians ---------------------------------------
export const PARIS_SIGNAL = Object.freeze({ cycleS: 48, greenS: 26, amberS: 4 });
// Signals at boulevard crossings: deterministic phase by position.
export function parisSignalState(x, z, t) {
  const phase = ((Math.round(x / 160) + Math.round(z / 160)) * 13) % PARIS_SIGNAL.cycleS;
  const local = ((t + phase) % PARIS_SIGNAL.cycleS + PARIS_SIGNAL.cycleS) % PARIS_SIGNAL.cycleS;
  if (local < PARIS_SIGNAL.greenS) return 'green';
  if (local < PARIS_SIGNAL.greenS + PARIS_SIGNAL.amberS) return 'amber';
  return 'red';
}
// Traffic = the whole ecosystem street fleet (Merlin Dec 21
// 2026), weighted Paris: taxis + scooters common, every Earth
// craft + lightcycle + landspeeder runs the boulevards.
export const VEHICLE_TYPES = Object.freeze(ECOSYSTEM_VEHICLES.map((v) => ({
  type: v.id, w: v.w, d: v.len, h: v.h, share: vehicleWeight(v, 'paris'),
  cruise: v.cruise, colour: v.colour, sign: !!v.sign,
})));
export function parisVehicleCap(x, z) {
  const d = Math.hypot(x, z);
  if (d < 500) return 64;
  if (d < 1100) return 44;
  return 26;
}
export function createParisTraffic(seed = 7) {
  return { vehicles: [], rand: rng32(seedInt(`PAR-traffic-${seed}`)), nextId: 1 };
}
export function updateParisTraffic(state, dt, t, player) {
  const cap = parisVehicleCap(player.x, player.z);
  // Spawn on boulevards within 260 m of the player.
  let guard = 0;
  while (state.vehicles.length < cap && guard++ < 24) {
    const near = BOULEVARDS.filter((b) => b.points.some(([x, z]) =>
      Math.hypot(x - player.x, z - player.z) < 420));
    if (!near.length) break;
    const b = near[Math.floor(state.rand() * near.length)];
    const len = boulevardLength(b);
    const s = state.rand() * len;
    const p = boulevardPoint(b, s);
    if (Math.hypot(p.x - player.x, p.z - player.z) > 300) continue;
    if (state.vehicles.some((v) => v.boulevard === b.id && Math.abs(v.s - s) < 14)) continue;
    const spec = pickEcosystemVehicle(state.rand, 'paris');
    state.vehicles.push({
      id: state.nextId++, boulevard: b.id, s, dir: state.rand() < 0.5 ? 1 : -1,
      lane: 2.6 + state.rand() * Math.max(0.5, b.width / 2 - 5.4),
      speed: 0, cruise: spec.cruise, type: spec.id, len: spec.len,
      tone: state.rand(), x: p.x, z: p.z, heading: p.heading,
    });
  }
  for (const v of state.vehicles) {
    const b = BOULEVARDS.find((x) => x.id === v.boulevard);
    const len = boulevardLength(b);
    const ahead = boulevardPoint(b, Math.max(0, Math.min(len, v.s + v.dir * 16)));
    let target = v.cruise;
    // Stop line every ~160 m: red/amber means stop before it.
    const nextStop = v.dir > 0
      ? Math.ceil((v.s + 4) / 160) * 160 : Math.floor((v.s - 4) / 160) * 160;
    const distStop = Math.abs(nextStop - v.s);
    if (distStop < 26 && distStop > 2) {
      const sp = boulevardPoint(b, Math.max(0, Math.min(len, nextStop)));
      const sig = parisSignalState(sp.x, sp.z, t);
      if (sig !== 'green') target = Math.min(target, Math.max(0, (distStop - 5) * 0.45));
    }
    // Queue behind the vehicle ahead in the same lane/direction.
    for (const o of state.vehicles) {
      if (o === v || o.boulevard !== v.boulevard || o.dir !== v.dir) continue;
      const gap = (o.s - v.s) * v.dir;
      if (gap > 0 && gap < 13 && Math.abs(o.lane - v.lane) < 1.6)
        target = Math.min(target, Math.max(0, (gap - 6.5) * 0.7));
    }
    // Yield to the player in the roadway ahead.
    const pdx = player.x - v.x; const pdz = player.z - v.z;
    const fwd = pdx * Math.sin(v.heading) * v.dir + pdz * Math.cos(v.heading) * v.dir;
    const side = Math.abs(pdx * Math.cos(v.heading) - pdz * Math.sin(v.heading));
    if (fwd > 0 && fwd < 15 && side < 2.6) target = 0;
    v.speed += Math.max(-7 * dt, Math.min(3.2 * dt, target - v.speed));
    v.s += v.dir * v.speed * dt;
    if (v.s < 0) { v.s = 0; v.dir = 1; }
    if (v.s > len) { v.s = len; v.dir = -1; }
    const p = boulevardPoint(b, v.s);
    const rx = Math.cos(p.heading); const rz = -Math.sin(p.heading);
    // Right-hand traffic: lane offset flips with direction.
    v.x = p.x + rx * v.lane * v.dir;
    v.z = p.z + rz * v.lane * v.dir;
    v.heading = v.dir > 0 ? p.heading : p.heading + Math.PI;
    void ahead;
  }
  state.vehicles = state.vehicles.filter((v) =>
    Math.hypot(v.x - player.x, v.z - player.z) < 340);
  return state.vehicles;
}
export function createParisPedestrians(seed = 11) {
  return { peds: [], rand: rng32(seedInt(`PAR-peds-${seed}`)), nextId: 1 };
}
export function parisPedestrianCap(x, z) {
  const d = Math.hypot(x, z);
  if (d < 450) return 66;
  if (d < 1100) return 42;
  return 24;
}
export function updateParisPedestrians(state, dt, t, player) {
  const cap = parisPedestrianCap(player.x, player.z);
  let guard = 0;
  while (state.peds.length < cap && guard++ < 24) {
    const near = BOULEVARDS.filter((b) => b.points.some(([x, z]) =>
      Math.hypot(x - player.x, z - player.z) < 380));
    if (!near.length) break;
    const b = near[Math.floor(state.rand() * near.length)];
    const s = state.rand() * boulevardLength(b);
    const p = boulevardPoint(b, s);
    if (Math.hypot(p.x - player.x, p.z - player.z) > 240) continue;
    state.peds.push({
      id: state.nextId++, boulevard: b.id, s, dir: state.rand() < 0.5 ? 1 : -1,
      side: state.rand() < 0.5 ? -1 : 1, speed: 1.1 + state.rand() * 0.7,
      tone: state.rand(), x: p.x, z: p.z, heading: 0, wait: 0,
    });
  }
  for (const ped of state.peds) {
    const b = BOULEVARDS.find((x) => x.id === ped.boulevard);
    const len = boulevardLength(b);
    // Wait at crossings on don't-walk (ped phase = vehicle red).
    const nextCross = ped.dir > 0
      ? Math.ceil((ped.s + 2) / 160) * 160 : Math.floor((ped.s - 2) / 160) * 160;
    const distCross = Math.abs(nextCross - ped.s);
    let moving = true;
    if (distCross < 2.2 && distCross > 0.4) {
      const sp = boulevardPoint(b, Math.max(0, Math.min(len, nextCross)));
      if (parisSignalState(sp.x, sp.z, t) === 'green') moving = false;
    }
    if (moving) ped.s += ped.dir * ped.speed * dt;
    if (ped.s < 4) { ped.s = 4; ped.dir = 1; }
    if (ped.s > len - 4) { ped.s = len - 4; ped.dir = -1; }
    const p = boulevardPoint(b, ped.s);
    const rx = Math.cos(p.heading); const rz = -Math.sin(p.heading);
    const offset = b.width / 2 + 2.9; // centre of the clear path
    ped.x = p.x + rx * ped.side * offset;
    ped.z = p.z + rz * ped.side * offset;
    ped.heading = ped.dir > 0 ? p.heading : p.heading + Math.PI;
    // Soft push aside around the player.
    const dx = ped.x - player.x; const dz = ped.z - player.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.01 && d < 1.1) { ped.x += (dx / d) * (1.1 - d); ped.z += (dz / d) * (1.1 - d); }
  }
  state.peds = state.peds.filter((p) =>
    Math.hypot(p.x - player.x, p.z - player.z) < 300);
  return state.peds;
}

// ---- Métro (rideable subset, honest scope) -----------------------
// Real network: 16 lines, 321 stations. Built here: 6 lines with
// real station names in real order along the mirror (~48 stations).
export const METRO_STATIONS = Object.freeze(Object.fromEntries([
  ['La Défense', -1560, -430], ['Charles de Gaulle-Étoile', -640, -262],
  ['George V', -430, -195], ['Franklin D. Roosevelt', -260, -140],
  ['Champs-Élysées-Clemenceau', -120, -85], ['Concorde', -24, -34],
  ['Tuileries', 140, 6], ['Palais Royal-Musée du Louvre', 320, -8],
  ['Louvre-Rivoli', 455, 2], ['Châtelet', 615, 18],
  ['Hôtel de Ville', 800, -12], ['Saint-Paul', 960, -30],
  ['Bastille', 1140, -48], ['Gare de Lyon', 1052, 158],
  ['Nation', 1560, 55], ['Porte de Vincennes', 1760, 120],
  ['Porte de Clignancourt', 330, -1020], ['Simplon', 335, -880],
  ['Marcadet-Poissonniers', 345, -745], ['Château Rouge', 360, -660],
  ['Barbès-Rochechouart', 420, -565], ['Gare du Nord', 620, -575],
  ['Gare de l\'Est', 700, -500], ['Strasbourg-Saint-Denis', 665, -350],
  ['Réaumur-Sébastopol', 628, -215], ['Étienne Marcel', 620, -95],
  ['Pont Neuf', 618, 55], ['Cité', 700, 105],
  ['Saint-Michel', 645, 195], ['Saint-Germain-des-Prés', 430, 292],
  ['Saint-Sulpice', 345, 385], ['Notre-Dame-des-Champs', 120, 560],
  ['Montparnasse-Bienvenüe', -55, 730], ['Denfert-Rochereau', 185, 955],
  ['Alésia', 150, 1085], ['Porte d\'Orléans', 120, 1230],
  ['Place d\'Italie', 855, 560], ['Glacière', 560, 735],
  ['Saint-Jacques', 330, 820], ['Raspail', 60, 705],
  ['Cambronne', -390, 585], ['La Motte-Picquet-Grenelle', -470, 505],
  ['Dupleix', -540, 430], ['Bir-Hakeim', -625, 350],
  ['Trocadéro', -638, 272], ['Victor Hugo', -700, -60],
  ['Porte Maillot', -880, -330],
  ['Cluny-La Sorbonne', 660, 320], ['Maubert-Mutualité', 720, 345],
  ['Cardinal Lemoine', 760, 395], ['Jussieu', 815, 300],
  ['Pont Marie', 885, 95], ['Sully-Morland', 930, 60],
  ['Ledru-Rollin', 1230, -5], ['Faidherbe-Chaligny', 1330, -120],
  ['Rue des Boulets', 1420, -60],
  ['Madeleine', -82, -148], ['Opéra', 198, -330],
  ['Chaussée d\'Antin-La Fayette', 330, -385],
  ['Bonne Nouvelle', 540, -360], ['République', 975, -330],
  ['Oberkampf', 1085, -250], ['Parmentier', 1155, -190],
  ['Père Lachaise', 1435, -390],
  ['Mairie de Clichy', -330, -760], ['Brochant', -190, -640],
  ['Villiers', -150, -470], ['Saint-Lazare', 40, -335],
  ['Miromesnil', -95, -260], ['Invalides', -262, 322],
  ['Varenne', -190, 415], ['Sèvres-Babylone', 210, 395],
  ['Rennes', 95, 640],
].map(([name, x, z]) => [name, Object.freeze({ name, x, z })])));
export const METRO_LINES = Object.freeze([
  { id: '1', name: 'Line 1', colour: '#f2c200', stations: [
    'La Défense', 'Porte Maillot', 'Charles de Gaulle-Étoile', 'George V',
    'Franklin D. Roosevelt', 'Champs-Élysées-Clemenceau', 'Concorde',
    'Tuileries', 'Palais Royal-Musée du Louvre', 'Louvre-Rivoli',
    'Châtelet', 'Hôtel de Ville', 'Saint-Paul', 'Bastille',
    'Gare de Lyon', 'Nation', 'Porte de Vincennes'] },
  { id: '4', name: 'Line 4', colour: '#a0006e', stations: [
    'Porte de Clignancourt', 'Simplon', 'Marcadet-Poissonniers',
    'Château Rouge', 'Barbès-Rochechouart', 'Gare du Nord',
    'Gare de l\'Est', 'Strasbourg-Saint-Denis', 'Réaumur-Sébastopol',
    'Étienne Marcel', 'Châtelet', 'Cité', 'Saint-Michel',
    'Saint-Germain-des-Prés', 'Saint-Sulpice', 'Notre-Dame-des-Champs',
    'Montparnasse-Bienvenüe', 'Raspail', 'Denfert-Rochereau',
    'Alésia', 'Porte d\'Orléans'] },
  { id: '6', name: 'Line 6', colour: '#6eca97', elevated: true, stations: [
    'Nation', 'Place d\'Italie', 'Glacière', 'Saint-Jacques',
    'Denfert-Rochereau', 'Raspail', 'Montparnasse-Bienvenüe',
    'Cambronne', 'La Motte-Picquet-Grenelle', 'Dupleix',
    'Bir-Hakeim', 'Trocadéro', 'Victor Hugo',
    'Charles de Gaulle-Étoile'] },
  { id: '7', name: 'Line 7', colour: '#f5a3b7', stations: [
    'Opéra', 'Chaussée d\'Antin-La Fayette', 'Bonne Nouvelle',
    'Châtelet', 'Pont Neuf', 'Palais Royal-Musée du Louvre',
    'Pont Marie', 'Sully-Morland', 'Jussieu', 'Place d\'Italie'] },
  { id: '8', name: 'Line 8', colour: '#c5a3ca', stations: [
    'Madeleine', 'Concorde', 'Invalides', 'Varenne',
    'Sèvres-Babylone', 'Rennes', 'Montparnasse-Bienvenüe'] },
  { id: '12', name: 'Line 12', colour: '#007852', stations: [
    'Mairie de Clichy', 'Brochant', 'Villiers', 'Saint-Lazare',
    'Madeleine', 'Concorde', 'Sèvres-Babylone', 'Rennes',
    'Montparnasse-Bienvenüe', 'Porte d\'Orléans'] },
  { id: '3', name: 'Line 3', colour: '#837902', stations: [
    'Pont de Levallois', 'Villiers', 'Saint-Lazare', 'Opéra',
    'Bonne Nouvelle', 'Réaumur-Sébastopol', 'République',
    'Oberkampf', 'Parmentier', 'Père Lachaise'] },
].filter((l) => l.stations.every((s) => METRO_STATIONS[s])
  || l.stations.filter((s) => METRO_STATIONS[s]).length >= 4)
  .map((l) => Object.freeze({ ...l,
    stations: l.stations.filter((s) => METRO_STATIONS[s]) })));
export const METRO_PLATFORM_Y = -6.5;
export const METRO_MEZZ_Y = -3.2;
export function metroStationAxis(line, index) {
  const st = METRO_STATIONS[line.stations[index]];
  const prev = METRO_STATIONS[line.stations[Math.max(0, index - 1)]];
  const next = METRO_STATIONS[line.stations[Math.min(line.stations.length - 1, index + 1)]];
  return Math.atan2(next.x - prev.x, next.z - prev.z);
}
export function nearestMetroStation(x, z) {
  let best = null; let bestD = 1e18;
  for (const line of METRO_LINES)
    line.stations.forEach((name, index) => {
      const st = METRO_STATIONS[name];
      const d = Math.hypot(st.x - x, st.z - z);
      if (d < bestD) { bestD = d; best = { line, index, station: st, distance: d }; }
    });
  return best;
}
export function metroInterchanges() {
  const byName = new Map();
  for (const line of METRO_LINES)
    for (const name of line.stations) {
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push(line.id);
    }
  return [...byName.entries()].filter(([, ids]) => ids.length > 1)
    .map(([name, lines]) => ({ name, lines }));
}
const METRO_DWELL_S = 7;
const METRO_SPEED = 13;
export function createMetroSim() {
  const trains = [];
  for (const line of METRO_LINES) {
    const points = line.stations.map((n) => METRO_STATIONS[n]);
    let total = 0;
    const cum = [0];
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
      cum.push(total);
    }
    // ~45 s headway at mirror speed: trains = route time / headway.
    const routeTime = total / METRO_SPEED + line.stations.length * METRO_DWELL_S;
    const count = Math.max(2, Math.round(routeTime / 45));
    for (let k = 0; k < count; k++)
      trains.push({
        id: `${line.id}-${k}`, line, points, cum, total,
        s: (total * k) / count, dir: k % 2 ? -1 : 1,
        dwell: 0, speed: 0, x: points[0].x, z: points[0].z,
        heading: 0, atStation: null, nextStation: null, doorsOpen: false,
      });
  }
  return { trains, t: 0 };
}
export function updateMetroSim(sim, dt) {
  sim.t += dt;
  for (const train of sim.trains) {
    const { points, cum, total } = train;
    if (train.dwell > 0) {
      train.dwell -= dt;
      train.doorsOpen = train.dwell > 0.8;
      train.speed = 0;
      if (train.dwell <= 0) {
        train.doorsOpen = false;
        if (train.s <= 1) train.dir = 1;
        if (train.s >= total - 1) train.dir = -1;
      }
    } else {
      // Next station distance in travel direction.
      let nextIdx = null; let nextDist = 1e18;
      cum.forEach((c, i) => {
        const d = (c - train.s) * train.dir;
        if (d > 0.2 && d < nextDist) { nextDist = d; nextIdx = i; }
      });
      train.nextStation = nextIdx === null ? null : train.line.stations[nextIdx];
      let target = METRO_SPEED;
      if (nextDist < 55) target = Math.max(1.6, METRO_SPEED * (nextDist / 55));
      train.speed += Math.max(-4.5 * dt, Math.min(3 * dt, target - train.speed));
      train.s += train.dir * train.speed * dt;
      train.s = Math.max(0, Math.min(total, train.s));
      if (nextIdx !== null && nextDist - train.speed * dt <= 1.2) {
        train.s = cum[nextIdx];
        train.dwell = METRO_DWELL_S;
        train.atStation = train.line.stations[nextIdx];
        train.doorsOpen = true;
        train.speed = 0;
      }
      if (train.s <= 0.01 || train.s >= total - 0.01) {
        train.dwell = Math.max(train.dwell, METRO_DWELL_S);
        train.atStation = train.s <= 0.01 ? train.line.stations[0]
          : train.line.stations[train.line.stations.length - 1];
        train.doorsOpen = true;
      }
    }
    // Position along the polyline.
    let i = 1;
    while (i < cum.length - 1 && cum[i] < train.s) i++;
    const segLen = Math.max(0.001, cum[i] - cum[i - 1]);
    const tt = Math.max(0, Math.min(1, (train.s - cum[i - 1]) / segLen));
    train.x = points[i - 1].x + (points[i].x - points[i - 1].x) * tt;
    train.z = points[i - 1].z + (points[i].z - points[i - 1].z) * tt;
    train.heading = Math.atan2(points[i].x - points[i - 1].x,
      points[i].z - points[i - 1].z) + (train.dir < 0 ? Math.PI : 0);
    if (train.dwell <= 0) train.atStation = null;
  }
  return sim.trains;
}

// ---- Catacombs (walkable underground) ----------------------------
// Real: entrance Denfert-Rochereau, 131 steps down ~20 m, 1.5 km
// route, ossuary bone walls, exit avenue René-Coty. Mirror depth
// -14 m (stated in INFO), route compressed to ~420 m of galleries.
export const CATACOMBS_FLOOR_Y = -14;
export const CATACOMBS_ROUTE = Object.freeze([
  [180, 980], [196, 1012], [214, 1052], [205, 1095], [232, 1130],
  [268, 1148], [300, 1122], [318, 1080], [305, 1038], [332, 1005],
  [368, 1018], [392, 1058], [385, 1105], [415, 1140], [452, 1132],
].map(([x, z]) => Object.freeze({ x, z })));
export const CATACOMBS_EXIT = CATACOMBS_ROUTE[CATACOMBS_ROUTE.length - 1];
export const CATACOMBS_FEATURES = Object.freeze([
  { name: 'Quarry galleries', at: 2 },
  { name: '“Stop! This is the empire of Death”', at: 4 },
  { name: 'Ossuary — walls of femurs and skulls', at: 6 },
  { name: 'Crypt of the Sepulchral Lamp', at: 8 },
  { name: 'Port-Mahon sculpture (quarryman\'s model)', at: 10 },
  { name: 'Exit stairs — avenue René-Coty', at: 14 },
]);
export function catacombsRouteLength() {
  let total = 0;
  for (let i = 1; i < CATACOMBS_ROUTE.length; i++)
    total += Math.hypot(CATACOMBS_ROUTE[i].x - CATACOMBS_ROUTE[i - 1].x,
      CATACOMBS_ROUTE[i].z - CATACOMBS_ROUTE[i - 1].z);
  return total;
}
export function catacombsWalls() {
  // Solid wall segments both sides of every gallery, gap at joints.
  const walls = [];
  for (let i = 0; i < CATACOMBS_ROUTE.length - 1; i++) {
    const a = CATACOMBS_ROUTE[i]; const b = CATACOMBS_ROUTE[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const heading = Math.atan2(b.x - a.x, b.z - a.z);
    const rx = Math.cos(heading); const rz = -Math.sin(heading);
    const ossuary = i >= 4 && i <= 10;
    for (const side of [-1, 1])
      walls.push({
        kind: ossuary ? 'bone-wall' : 'quarry-wall',
        x: (a.x + b.x) / 2 + rx * side * 2.6,
        z: (a.z + b.z) / 2 + rz * side * 2.6,
        w: 1.6, d: len + 1.5, rot: -heading, h: 3.2, solid: true,
        segment: i, side,
      });
    walls.push({ kind: 'gallery-floor', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2,
      w: 5.4, d: len + 3, rot: -heading, solid: false, segment: i });
  }
  return walls;
}
export function catacombsNearestFeature(x, z) {
  let best = null; let bestD = 1e18;
  for (const f of CATACOMBS_FEATURES) {
    const p = CATACOMBS_ROUTE[f.at];
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) { bestD = d; best = { ...f, distance: d }; }
  }
  return best;
}
export const inCatacombs = (x, z) =>
  x > 150 && x < 490 && z > 950 && z < 1180;

// ---- Eiffel Tower (climbable + lifts) ----------------------------
// Real floors 57 / 115 / 276 m, tip 330 m; one shared x0.6 factor.
export const EIFFEL_FLOORS = Object.freeze([
  { name: 'Ground', realM: 0, y: 0, half: 37 },
  { name: 'First floor', realM: 57, y: 34, half: 26 },
  { name: 'Second floor', realM: 115, y: 69, half: 17 },
  { name: 'Summit', realM: 276, y: 166, half: 6.5 },
  // Olympus addition, stated in INFO: a small tip platform under
  // the antenna so base-to-tip is literal (real tip 330 m).
  { name: 'Tip platform', realM: 330, y: 192, half: 3 },
]);
export const EIFFEL_TIP_Y = 330 * PARIS_HEIGHT_SCALE; // 198
export function eiffelLegPositions() {
  const h = EIFFEL_FLOORS[0].half;
  return [[-h, -h], [h, -h], [-h, h], [h, h]]
    .map(([dx, dz]) => ({ x: EIFFEL_POS.x + dx, z: EIFFEL_POS.z + dz }));
}
// Stair ramp inside the south-east leg: walk up ground -> floor 1
// -> floor 2 along a corridor; ground height follows the ramp.
export const EIFFEL_STAIR = Object.freeze({
  x0: EIFFEL_POS.x + 30, z0: EIFFEL_POS.z + 34,
  x1: EIFFEL_POS.x + 12, z1: EIFFEL_POS.z + 12,
});
export function eiffelStairHeight(x, z) {
  const { x0, z0, x1, z1 } = EIFFEL_STAIR;
  const dx = x1 - x0; const dz = z1 - z0;
  const t = ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz);
  const px = x0 + dx * Math.max(0, Math.min(1, t));
  const pz = z0 + dz * Math.max(0, Math.min(1, t));
  if (Math.hypot(x - px, z - pz) > 3.2 || t < -0.05 || t > 1.05) return null;
  // Two flights: ground->34 (first half), 34->69 (second half).
  return Math.max(0, Math.min(1, t)) * EIFFEL_FLOORS[2].y;
}
export const onEiffelFloor = (x, z, floorIdx) => {
  const f = EIFFEL_FLOORS[floorIdx];
  return Math.abs(x - EIFFEL_POS.x) <= f.half && Math.abs(z - EIFFEL_POS.z) <= f.half;
};

export const PARIS_WRAP_CATALOG = Object.freeze({
  haussmannFacade: 'paris/haussmann-facade',
  zincRoof: 'paris/zinc-roof',
  cafeFrontage: 'paris/cafe-frontage',
  boulevardRoad: 'paris/boulevard-road',
  seineQuay: 'paris/seine-quay',
  concordePlaza: 'paris/concorde-plaza',
  eiffelIron: 'paris/eiffel-iron',
  metroTile: 'paris/metro-tile',
  metroTrain: 'paris/metro-train',
  guimardEntrance: 'paris/guimard-entrance',
  catacombsBone: 'paris/catacombs-bone-wall',
  quarryStone: 'paris/quarry-stone',
  notreDame: 'paris/notre-dame',
  arcTriomphe: 'paris/arc-triomphe',
  sacreCoeur: 'paris/sacre-coeur',
  louvrePalace: 'paris/louvre-palace',
  operaFacade: 'paris/opera-facade',
  morrisColumn: 'paris/morris-column',
  wallaceFountain: 'paris/wallace-fountain',
  bouquinisteBox: 'paris/bouquiniste-box',
  parkLawn: 'paris/park-lawn',
  modernFacade: 'paris/modern-facade',
  bridgeStone: 'paris/bridge-stone',
  pantheonDome: 'paris/pantheon',
  skyDay: 'paris/sky-day',
  skyNight: 'paris/sky-night',
  hero: 'paris/hero',
  orbFace: 'paris/orb-face',
  guillotineOrb: 'paris/guillotine-orb',
  infoPanel: 'paris/info-panel',
  metroMapPanel: 'paris/metro-map-panel',
  joystickBase: 'paris/joystick-base',
  cityGround: 'paris/city-ground',
  sidewalkPaving: 'paris/sidewalk-paving',
  treeCanopy: 'paris/tree-canopy',
  treeTrunk: 'paris/tree-trunk',
  lampPost: 'paris/lamp-post',
  cafeTable: 'paris/cafe-table',
  bench: 'paris/bench',
  velibDock: 'paris/velib-dock',
  trafficSignal: 'paris/traffic-signal',
  carBody: 'paris/car-body',
  taxiBody: 'paris/taxi-body',
  busBody: 'paris/bus-body',
  scooter: 'paris/scooter',
  pedestrianOutfits: 'paris/pedestrian-outfits',
  seineWater: 'paris/seine-water',
  bateauMouche: 'paris/bateau-mouche',
  islandPaving: 'paris/island-paving',
  limestoneBlock: 'paris/limestone-block',
  limestoneColumn: 'paris/limestone-column',
  landmarkGlass: 'paris/landmark-glass',
  greenIronwork: 'paris/green-ironwork',
  invalides: 'paris/invalides',
  madeleine: 'paris/madeleine',
  sainteChapelle: 'paris/sainte-chapelle',
  conciergerie: 'paris/conciergerie',
  hotelDeVille: 'paris/hotel-de-ville',
  palaisRoyal: 'paris/palais-royal',
  luxembourgPalace: 'paris/luxembourg-palace',
  palaisChaillot: 'paris/palais-chaillot',
  sorbonne: 'paris/sorbonne',
  julyColumn: 'paris/july-column',
  montparnasseTower: 'paris/montparnasse-tower',
  grandeArche: 'paris/grande-arche',
  moulinRouge: 'paris/moulin-rouge',
  gareDuNord: 'paris/gare-du-nord',
  gareDeLyon: 'paris/gare-de-lyon',
  stationClock: 'paris/station-clock',
  louvrePyramidGlass: 'paris/louvre-pyramid-glass',
  obeliskGranite: 'paris/obelisk-granite',
  concordeFountain: 'paris/concorde-fountain',
  guillotineScaffold: 'paris/guillotine-scaffold',
  notreDameRose: 'paris/notre-dame-rose',
  sacreCoeurDome: 'paris/sacre-coeur-dome',
  operaDome: 'paris/opera-dome',
  eiffelLiftCabin: 'paris/eiffel-lift-cabin',
  eiffelStairTreads: 'paris/eiffel-stair-treads',
  metroStairRamp: 'paris/metro-stair-ramp',
  metroPlatformFloor: 'paris/metro-platform-floor',
  metroTrackBed: 'paris/metro-track-bed',
  metroVaultCeiling: 'paris/metro-vault-ceiling',
  metroTunnelWall: 'paris/metro-tunnel-wall',
  metroBench: 'paris/metro-bench',
  metroTurnstile: 'paris/metro-turnstile',
  metroElevatedCanopy: 'paris/metro-elevated-canopy',
  metroTrainDoors: 'paris/metro-train-doors',
  metroInteriorWall: 'paris/metro-interior-wall',
  metroSeat: 'paris/metro-seat',
  metroInteriorFloor: 'paris/metro-interior-floor',
  catacombsFloor: 'paris/catacombs-floor',
  catacombsPavilion: 'paris/catacombs-pavilion',
});
export function parisSummary() {
  return {
    research: PARIS_RESEARCH, fare: FARE,
    arrondissements: ARRONDISSEMENTS.length,
    landmarks: PARIS_LANDMARKS.length, bridges: PARIS_BRIDGES.length,
    metroLinesBuilt: METRO_LINES.length,
    metroStationsBuilt: new Set(METRO_LINES.flatMap((l) => l.stations)).size,
    metroInterchanges: metroInterchanges().length,
    catacombsRouteM: Math.round(catacombsRouteLength()),
    eiffelFloors: EIFFEL_FLOORS.map((f) => f.name),
    wrapCatalog: PARIS_WRAP_CATALOG,
  };
}
