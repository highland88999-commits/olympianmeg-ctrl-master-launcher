// lib/drones/stream-links.js — streaming-service links for the drones
// (Merlin, Dec 6, 2026).
//
// A link records INTENT only: which service a drone (or all four) feeds,
// so the RTMP-out bridge (a separate build, not this one) knows where to
// send the live render. NO real OAuth happens here, NO stream is started,
// and the UI must NEVER show a fake LIVE badge — a linked drone reads
// "Linked — feed ready for the bridge" in plain words.
//
// Modes (settled Dec 5):
//   (A) per-drone — one drone attaches to one service (up to 4 services,
//       one per drone);
//   (B) all-four — ALL FOUR drones register to the chosen service (one
//       service gets all four angles, the director cuts between them).
// (B) is the natural default.
//
// Persistence is device-local (localStorage, the backpack idiom): a
// `storage` object ({getItem, setItem, removeItem}) is injected so node
// tests can pass a fake and the browser passes window.localStorage.
// No SQL, no API routes — server saving is a separate decision if he
// wants it.

/** The services a drone can link to. */
export const STREAM_SERVICES = [
  { id: 'twitch', label: 'Twitch' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'facebook', label: 'Facebook' },
];

/** Service ids, for validation. */
export const STREAM_SERVICE_IDS = STREAM_SERVICES.map((s) => s.id);

/** The two attach modes: 'per-drone' (A) and 'all-four' (B, the default). */
export const DRONE_LINK_MODES = ['per-drone', 'all-four'];

/** The default attach mode: all four drones to the chosen service. */
export const DEFAULT_LINK_MODE = 'all-four';

/** localStorage key for the recorded links. */
export const DRONE_LINKS_KEY = 'nexus_drone_stream_links_v1';

/** The drone ids a link can name — one per angle (see drone-agent.js). */
export const DRONE_LINK_IDS = ['drone-close-up', 'drone-wide', 'drone-high', 'drone-monument'];

/** A fresh, unlinked record. */
export function createDroneLinks() {
  return { version: 1, mode: DEFAULT_LINK_MODE, attachments: {} };
}

/** True when the service id is one a drone can link to. */
export function isStreamService(serviceId) {
  return STREAM_SERVICE_IDS.includes(serviceId);
}

/**
 * Attach a service. Mode 'all-four' registers ALL FOUR drones to it;
 * mode 'per-drone' attaches only the named drone (up to 4 services, one
 * per drone). Returns a NEW links record; the input is untouched.
 * Unknown services, unknown drones and unknown modes are ignored.
 */
export function attachService(links, { service, mode, droneId }) {
  const next = {
    ...(links || createDroneLinks()),
    attachments: { ...((links && links.attachments) || {}) },
  };
  if (!isStreamService(service)) return next;
  const useMode = DRONE_LINK_MODES.includes(mode) ? mode : DEFAULT_LINK_MODE;
  next.mode = useMode;
  if (useMode === 'all-four') {
    for (const id of DRONE_LINK_IDS) next.attachments[id] = service;
  } else if (DRONE_LINK_IDS.includes(droneId)) {
    next.attachments[droneId] = service;
  }
  return next;
}

/** Detach one drone (its service link is forgotten). Returns a new record. */
export function detachDrone(links, droneId) {
  const next = {
    ...(links || createDroneLinks()),
    attachments: { ...((links && links.attachments) || {}) },
  };
  delete next.attachments[droneId];
  return next;
}

/** Detach a service everywhere it is attached. Returns a new record. */
export function detachService(links, service) {
  const next = {
    ...(links || createDroneLinks()),
    attachments: { ...((links && links.attachments) || {}) },
  };
  for (const id of Object.keys(next.attachments)) {
    if (next.attachments[id] === service) delete next.attachments[id];
  }
  return next;
}

/** The service a drone is linked to, or null when unlinked. */
export function serviceForDrone(links, droneId) {
  if (!links || !links.attachments) return null;
  return links.attachments[droneId] || null;
}

/** True when the drone has a service linked. */
export function isDroneLinked(links, droneId) {
  return serviceForDrone(links, droneId) !== null;
}

/** Every distinct service linked across the swarm, in service order. */
export function linkedServices(links) {
  if (!links || !links.attachments) return [];
  const found = new Set(Object.values(links.attachments));
  return STREAM_SERVICE_IDS.filter((id) => found.has(id));
}

/** How many drones are linked (0–4). */
export function linkedDroneCount(links) {
  if (!links || !links.attachments) return 0;
  return DRONE_LINK_IDS.filter((id) => links.attachments[id]).length;
}

/** Default storage: window.localStorage in the browser, null in node. */
export function defaultDroneLinksStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Load the recorded links from storage; a fresh record when absent or corrupt. */
export function loadDroneLinks(storage) {
  const store = storage === undefined ? defaultDroneLinksStorage() : storage;
  if (!store) return createDroneLinks();
  let raw = null;
  try {
    raw = store.getItem(DRONE_LINKS_KEY);
  } catch {
    return createDroneLinks();
  }
  if (!raw) return createDroneLinks();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.attachments) return createDroneLinks();
    const attachments = {};
    for (const id of DRONE_LINK_IDS) {
      if (isStreamService(parsed.attachments[id])) attachments[id] = parsed.attachments[id];
    }
    return {
      version: 1,
      mode: DRONE_LINK_MODES.includes(parsed.mode) ? parsed.mode : DEFAULT_LINK_MODE,
      attachments,
    };
  } catch {
    return createDroneLinks();
  }
}

/** Save the recorded links to storage. Returns true when written. */
export function saveDroneLinks(storage, links) {
  const store = storage === undefined ? defaultDroneLinksStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(DRONE_LINKS_KEY, JSON.stringify(links || createDroneLinks()));
    return true;
  } catch {
    return false;
  }
}
