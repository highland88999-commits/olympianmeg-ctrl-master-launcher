// lib/sports/volleyball-wraps.js — Volleyball wrap registry
// (Merlin Dec 16: graphic wrap upgrades = experience upgrade, and
// the sunset landing vs flat blue court unify — one sunset beach
// everywhere). Registry + fallback colour: art drops in at
// public/textures/volleyball/ from the ONE evening bundle; a
// missing load never leaves a hole. Mirrored tile, no magenta.

const ROWS = [
  { id: 'volley-sky-sunset', surface: 'Sunset sky dome', file: 'volley-sky-sunset.jpg', fallback: '#f2a65a', note: 'Beach sunset sky, gold horizon into violet, soft clouds, mirrored tile.' },
  { id: 'volley-sand', surface: 'Sand court', file: 'volley-sand.jpg', fallback: '#e8c98f', note: 'Warm sunset sand with wind ripples and footprints, mirrored tile.' },
  { id: 'volley-ocean', surface: 'Ocean beyond baseline', file: 'volley-ocean.jpg', fallback: '#2a7a9a', note: 'Sunset ocean surface, gold path of light on gentle waves, mirrored tile.' },
  { id: 'volley-net-tape', surface: 'Net top tape', file: 'volley-net-tape.jpg', fallback: '#f8fafc', note: 'White net tape band with subtle stitching, mirrored tile, no text.' },
  { id: 'volley-ball', surface: 'Ball panels', file: 'volley-ball.jpg', fallback: '#f5b93f', note: 'Beach volleyball panels, blue yellow white swirls, mirrored tile.' },
  { id: 'volley-umbrella', surface: 'Beach umbrellas', file: 'volley-umbrella.jpg', fallback: '#ef4444', note: 'Striped beach umbrella canopy cloth, sunset colours, mirrored tile.' },
  { id: 'volley-court-line', surface: 'Court lines', file: 'volley-court-line.jpg', fallback: '#ffffff', note: 'Woven court boundary tape on sand, mirrored tile.' },
  { id: 'volley-jersey-blue', surface: 'Blue jerseys', file: 'volley-jersey-blue.jpg', fallback: '#3b82f6', note: 'Blue beach jersey fabric with white trim, mirrored tile, no text.' },
  { id: 'volley-jersey-red', surface: 'Red jerseys', file: 'volley-jersey-red.jpg', fallback: '#ef4444', note: 'Red beach jersey fabric with white trim, mirrored tile, no text.' },
  { id: 'volley-letter-wrap', surface: 'Title letters', file: 'volley-letter-wrap.jpg', fallback: '#f2a65a', note: 'One matching wrap for all title letters: sunset gold over ocean blue, no text.' },
  { id: 'volley-hud-pill', surface: 'Score HUD pill', file: 'volley-hud-pill.jpg', fallback: '#1c2e44', note: 'Dark sunset-glass HUD pill surface with thin gold edge, mirrored tile.' },
  { id: 'volley-orb-hit', surface: 'HIT orb face', file: 'volley-orb-hit.webp', fallback: '#0284c7', note: 'Hit orb face, plain disc, ball over net silhouette, no text.' },
  { id: 'volley-orb-spike', surface: 'SPIKE orb face', file: 'volley-orb-spike.webp', fallback: '#dc2626', note: 'Spike orb face, plain disc, flaming ball diving, no text.' },
  { id: 'volley-lobby-panel', surface: 'Friend lobby panel', file: 'volley-lobby-panel.jpg', fallback: '#24405e', note: 'Lobby panel tile, deep ocean blue with sunset gold pinstripes, mirrored tile.' },
];

export const VOLLEYBALL_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w, width: 1170, height: 1170, path: `/textures/volleyball/${w.file}`,
})));
const BY_ID = new Map(VOLLEYBALL_WRAPS.map((w) => [w.id, w]));
export function volleyballWrap(id) { return BY_ID.get(id) || null; }

/** Load a wrap onto a three.js material; failure keeps fallback. */
export function wireVolleyballWrap(THREE, loader, material, id, track) {
  const row = volleyballWrap(id);
  if (!row || !material || !loader || typeof loader.load !== 'function') return;
  loader.load(row.path, (tex) => {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    material.map = tex;
    if (material.color && typeof material.color.set === 'function') material.color.set(0xffffff);
    material.needsUpdate = true;
    if (typeof track === 'function') track(tex);
  }, undefined, () => { /* fallback stays */ });
}
