// lib/blade-runner/player-state.js
// Blade Runner saved state (entry/loading brief decisions 5+6):
// where the player left last (city + position + heading) and where
// they left their spinner (the "car memory" — Mars 2's summon pattern
// plus the cross-session parked position Mars 2 does NOT have).
// Pure, node-safe. The storage helpers take a storage-like object
// ({ getItem, setItem, removeItem }) so node can test them with a
// fake; the page passes localStorage. The server copy (Supabase,
// app/api/blade-runner/state) is the same shape; newest updatedAt wins.

export const BR_PLAYER_STATE_KEY = 'blade-runner-player-state:v1';
export const BR_VEHICLE_STATE_KEY = 'blade-runner-vehicle-state:v1';
export const BR_CITY_KEYS = ['teal-city', 'gold-city', 'orange-city'];
export const BR_VEHICLE_IDS = ['spinner'];
export const BR_MODES = ['walk', 'train', 'fly', 'orb'];

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

// { city, x, z, yaw, updatedAt } — the player's last spot.
// Optional state-persistence fields (Merlin Dec 27 2026): y (feet
// height — a roof spot resumes on the roof), buildingId (the
// interior they were inside; x/z is that building's street-door
// spot, so resume lands at the door and walks back in), mode
// (what they were doing; resume always starts on foot, the mode
// is remembered for the Continue label). Old saves without them
// stay valid.
export function validPlayerState(s) {
  if (!s || typeof s !== 'object') return false;
  if (!BR_CITY_KEYS.includes(s.city)) return false;
  if (!isFiniteNumber(s.x) || !isFiniteNumber(s.z) || !isFiniteNumber(s.yaw)) return false;
  if (!isFiniteNumber(s.updatedAt)) return false;
  if (s.y !== undefined && !isFiniteNumber(s.y)) return false;
  if (s.buildingId !== undefined && s.buildingId !== null
    && (typeof s.buildingId !== 'string' || s.buildingId.length < 1 || s.buildingId.length > 80)) return false;
  if (s.mode !== undefined && !BR_MODES.includes(s.mode)) return false;
  return true;
}

// { vehicleId, city, x, z, yaw, updatedAt } — one parked vehicle.
// Optional y: parked on a roof resumes on that roof.
export function validVehicleState(s) {
  if (!s || typeof s !== 'object') return false;
  if (!BR_VEHICLE_IDS.includes(s.vehicleId)) return false;
  if (!BR_CITY_KEYS.includes(s.city)) return false;
  if (!isFiniteNumber(s.x) || !isFiniteNumber(s.z) || !isFiniteNumber(s.yaw)) return false;
  if (!isFiniteNumber(s.updatedAt)) return false;
  if (s.y !== undefined && !isFiniteNumber(s.y)) return false;
  return true;
}

export function validVehicleStates(list) {
  return Array.isArray(list) && list.every((v) => validVehicleState(v));
}

// Newest updatedAt wins; null/invalid loses to anything valid.
export function newestPlayerState(a, b) {
  if (!validPlayerState(a)) return validPlayerState(b) ? b : null;
  if (!validPlayerState(b)) return a;
  return b.updatedAt > a.updatedAt ? b : a;
}

export function newestVehicleStates(a, b) {
  const byId = new Map();
  for (const list of [a, b]) {
    if (!Array.isArray(list)) continue;
    for (const v of list) {
      if (!validVehicleState(v)) continue;
      const prev = byId.get(v.vehicleId);
      if (!prev || v.updatedAt > prev.updatedAt) byId.set(v.vehicleId, v);
    }
  }
  return [...byId.values()];
}

function readJson(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalPlayerState(storage) {
  const s = readJson(storage, BR_PLAYER_STATE_KEY);
  return validPlayerState(s) ? s : null;
}

export function saveLocalPlayerState(storage, state) {
  if (!validPlayerState(state)) return false;
  return writeJson(storage, BR_PLAYER_STATE_KEY, state);
}

export function loadLocalVehicleStates(storage) {
  const list = readJson(storage, BR_VEHICLE_STATE_KEY);
  return validVehicleStates(list) ? list : [];
}

export function saveLocalVehicleStates(storage, list) {
  if (!validVehicleStates(list)) return false;
  return writeJson(storage, BR_VEHICLE_STATE_KEY, list);
}
