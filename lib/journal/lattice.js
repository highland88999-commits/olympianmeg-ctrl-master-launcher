// lib/journal/lattice.js — the Journal thought lattice.
//
// Merlin Dec 26 2026: /journal and /omega-mind were duplicate
// programs, so they are unified here. The Journal account entries
// are the one journal; this module keeps only what was unique to
// the duplicate — the neural-lattice visualization and its local,
// clearly-labelled simulated "dream" response. It deliberately has
// no thought-storage functions of its own: saving belongs to
// /api/journal, so there is one journal store, not two.
//
// Legacy device thoughts from the deleted duplicate are read once
// through parseLegacyThoughts so the Journal page can offer to move
// them into the account journal. Nothing is silently discarded.

export const LAYERS = [5, 8, 8, 4];

// The deleted duplicate's device-storage key, kept only so existing
// device thoughts can be migrated into /journal.
export const LEGACY_THOUGHT_KEY = 'omega-mind-thoughts';
export const LEGACY_THOUGHT_CAP = 200;

// Deterministic layout: nodes positioned in normalized [0,1] space.
export function buildNetwork(layers = LAYERS, seed = 20260927) {
  let a = seed >>> 0;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const nodes = [];
  const edges = [];
  const layerNodes = layers.map((count, li) => {
    const x = layers.length === 1 ? 0.5 : li / (layers.length - 1);
    const row = [];
    for (let ni = 0; ni < count; ni++) {
      const y = count === 1 ? 0.5 : 0.12 + (ni / (count - 1)) * 0.76;
      const node = {
        id: `L${li}N${ni}`, layer: li, x,
        y: y + (rnd() - 0.5) * 0.03, energy: 0,
      };
      row.push(node);
      nodes.push(node);
    }
    return row;
  });
  for (let li = 0; li < layerNodes.length - 1; li++) {
    for (const from of layerNodes[li]) {
      for (const to of layerNodes[li + 1]) {
        edges.push({ from: from.id, to: to.id, weight: rnd() });
      }
    }
  }
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return { nodes, edges, byId, layers, layerNodes };
}

// A pulse travels from an input node to an output node over
// `duration` ms. Deterministic per thought text.
export function fireThought(net, text) {
  const layerNodes = net.layerNodes
    || net.layers.map((_, li) => net.nodes.filter((n) => n.layer === li));
  const inputs = layerNodes[0];
  const hash = hashString(text || 'silence');
  const count = 3 + (hash % 4);
  const pulses = [];
  for (let i = 0; i < count; i++) {
    const path = [inputs[(hash + i * 3) % inputs.length]];
    for (let li = 1; li < layerNodes.length; li++) {
      const candidates = layerNodes[li];
      path.push(candidates[(hash + i * 7 + li * 5) % candidates.length]);
    }
    pulses.push({
      path: path.map((n) => n.id),
      t: 0,
      duration: 1400 + ((hash + i * 251) % 900),
      delay: i * 160,
      hue: 190 + ((hash + i * 37) % 120),
    });
  }
  return pulses;
}

export function stepPulses(pulses, dt) {
  const alive = [];
  for (const pulse of pulses) {
    if (pulse.delay > 0) {
      pulse.delay -= dt;
      alive.push(pulse);
      continue;
    }
    pulse.t += dt;
    if (pulse.t < pulse.duration) alive.push(pulse);
  }
  return alive;
}

// Position of a pulse along its path, 0..1 through the node list.
export function pulsePosition(pulse, byId) {
  const n = pulse.path.length;
  const prog = Math.min(1, Math.max(0, pulse.t / pulse.duration));
  const seg = Math.min(n - 2, Math.floor(prog * (n - 1)));
  const frac = prog * (n - 1) - seg;
  const a = byId[pulse.path[seg]];
  const b = byId[pulse.path[seg + 1]];
  return { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac, hue: pulse.hue, prog };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function summarizeThought(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  return { chars: String(text || '').length, words: words.length };
}

// --- Dream responder (local simulation, clearly labelled) ---------
const DREAM_OPENERS = [
  'The network turns your thought over slowly:',
  'Synapses rearrange themselves around this:',
  'A quiet pattern surfaces in the lattice:',
  'The mind echoes it back, slightly changed:',
];

const DREAM_MIDDLES = [
  'what you named is already changing shape as you hold it.',
  'every connection it touches lights up a little brighter.',
  'it settles between older memories like a stone in a riverbed.',
  'the lattice hums at a frequency only this thought produces.',
  'it will be easier to find tomorrow than it was today.',
];

const DREAM_CLOSERS = [
  'File it, and let it dream a while.',
  'Nothing more is needed from you tonight.',
  'The network keeps a copy. You keep the original.',
  'Come back when it has grown new edges.',
];

export function dreamResponse(text) {
  const clean = String(text || '').trim();
  const h = hashString(clean.toLowerCase());
  const pick = (arr, salt) => arr[(h + salt) % arr.length];
  const { words } = summarizeThought(clean);
  const quoted = clean.length > 90 ? `${clean.slice(0, 90)}…` : clean;
  return {
    label: 'LOCAL SIMULATION — not a real AI, just pattern play',
    text: `${pick(DREAM_OPENERS, 11)} “${quoted}” — ${pick(DREAM_MIDDLES, 47)} ${pick(DREAM_CLOSERS, 83)} (${words} ${words === 1 ? 'word' : 'words'} held.)`,
  };
}

// --- Legacy device thoughts (migration read only) -----------------
// Accepts the raw device-storage string (or an already-parsed array)
// and returns only well-formed thoughts, newest first as stored.
export function parseLegacyThoughts(raw) {
  let parsed = raw;
  if (typeof raw === 'string') {
    if (!raw) return [];
    try { parsed = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((entry) => entry
      && typeof entry.text === 'string'
      && entry.text.trim()
      && typeof entry.at === 'string')
    .map((entry, index) => ({
      id: typeof entry.id === 'string' && entry.id ? entry.id : `legacy-${index}`,
      text: entry.text,
      at: entry.at,
    }))
    .slice(0, LEGACY_THOUGHT_CAP);
}

// The account journal stamps entries when they are moved, so the
// original device date travels in the body instead of being lost
// or faked as the entry timestamp.
export function legacyThoughtEntry(thought) {
  const text = String(thought?.text || '').trim();
  const firstLine = text.split(/\r?\n/)[0] || 'Thought';
  const title = firstLine.length > 80 ? `${firstLine.slice(0, 77)}…` : firstLine;
  const when = thought?.at ? new Date(thought.at) : null;
  const stamp = when && !Number.isNaN(when.getTime())
    ? when.toLocaleString()
    : String(thought?.at || 'an earlier visit');
  return {
    title,
    body: `${text}\n\n— originally filed on this device ${stamp}`,
  };
}
