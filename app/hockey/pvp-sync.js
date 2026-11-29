// Hockey — PvP sync over Supabase Realtime broadcast (Hockey Round 2,
// order 8). Follows the Flying Dutchman pattern exactly.
//
// Two players, one room code. Lobby rides the OASIS rooms table
// (createRoom/joinRoom/getRoom); the live game rides a broadcast
// channel `hockey-duel:<CODE>`:
//   - `state` — host-authoritative snapshot, ~10 Hz, host → guest
//   - `input` — the guest's joystick/buttons, ~10 Hz, guest → host
//   - `pick`  — a jersey pick (which team, which design)
//   - `start` — the host starts the game (jerseys + seed)
//   - `bye`   — a player left the game
//
// The host steps the engine with both humans (humanInputs map) and is
// the only writer of the game state. The guest renders from snapshots.
// Disconnects: the host flips a silent guest's skater to AI after 4 s
// (see lib/sports/hockey-pvp.js takeover); a guest that hears no state
// for 4 s promotes itself to host from the last snapshot
// (promoteGuestToHost). Either way the game goes on and the banner says so.
//
// Graceful degradation: connect() resolves { available: false } when
// Realtime can't subscribe — the caller must say so honestly.

import { supabase } from '@/lib/supabase';
import {
  createRoom, getRoom, joinRoom, setRoomStatus, subscribeToRoom, ROOM_STATUS,
} from '@/lib/oasis/rooms.js';
import {
  GUEST_SILENCE_MS, HOST_SILENCE_MS,
  applySnapshot, isStale, isValidRoomCode, mergeInputs,
  promoteGuestToHost, serializeSnapshot, takeover,
} from '@/lib/sports/hockey-pvp.js';

export { getRoom, setRoomStatus, subscribeToRoom, ROOM_STATUS };
export {
  GUEST_SILENCE_MS, HOST_SILENCE_MS,
  applySnapshot, isStale, isValidRoomCode, mergeInputs,
  promoteGuestToHost, serializeSnapshot, takeover,
};

const GAME_SLUG = 'hockey';
const CONNECT_TIMEOUT_MS = 9000;

/** Create a 2-player hockey room. Returns the room row (has room_code). */
export async function createHockeyRoom(hostId) {
  return createRoom(supabase, {
    game: GAME_SLUG, hostId, minPlayers: 2, maxPlayers: 2,
  });
}

/** Seat a player in a waiting hockey room. Returns { room } or { error }. */
export async function joinHockeyRoom(code, playerId) {
  return joinRoom(supabase, { code, playerId });
}

/** Mark a hockey room waiting / playing / finished (page helper). */
export async function setHockeyRoomStatus(code, status) {
  return setRoomStatus(supabase, { code, status });
}

/** Watch a hockey room row (lobby: has the friend joined?). Returns an unsubscribe. */
export function watchHockeyRoom(code, onRoom) {
  return subscribeToRoom(supabase, code, onRoom);
}

/** Stable player id: auth user when signed in, device id otherwise. */
export async function getHockeyPlayerId() {
  try {
    const { data } = await supabase.auth.getUser();
    if (data && data.user && data.user.id) return data.user.id;
  } catch { /* fall through to device id */ }
  try {
    let id = window.localStorage.getItem('hockey-player');
    if (!id) {
      id = `guest-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem('hockey-player', id);
    }
    return id;
  } catch {
    return `guest-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export class HockeySync {
  constructor(code, playerId) {
    this.code = String(code || '').toUpperCase();
    this.playerId = playerId;
    this.channel = null;
    this.handlers = {};
    this._timer = null;
  }

  /**
   * Subscribe to the duel channel.
   * handlers: { onState(snap), onInput(input), onPick(pick), onStart(start), onBye() }
   * Resolves { available: true } or { available: false, error }.
   */
  connect(handlers) {
    this.handlers = handlers || {};
    return new Promise((resolve) => {
      let done = false;
      const finish = (available, error) => {
        if (done) return;
        done = true;
        if (this._timer) { clearTimeout(this._timer); this._timer = null; }
        resolve({ available, error });
      };
      try {
        const ch = supabase.channel(`hockey-duel:${this.code}`, {
          config: { broadcast: { self: false } },
        });
        ch.on('broadcast', { event: 'state' }, ({ payload }) => {
          if (payload && payload.playerId !== this.playerId && this.handlers.onState) {
            this.handlers.onState(payload);
          }
        });
        ch.on('broadcast', { event: 'input' }, ({ payload }) => {
          if (payload && payload.playerId !== this.playerId && this.handlers.onInput) {
            this.handlers.onInput(payload);
          }
        });
        ch.on('broadcast', { event: 'pick' }, ({ payload }) => {
          if (payload && payload.playerId !== this.playerId && this.handlers.onPick) {
            this.handlers.onPick(payload);
          }
        });
        ch.on('broadcast', { event: 'start' }, ({ payload }) => {
          if (payload && payload.playerId !== this.playerId && this.handlers.onStart) {
            this.handlers.onStart(payload);
          }
        });
        ch.on('broadcast', { event: 'bye' }, ({ payload }) => {
          if (payload && payload.playerId !== this.playerId && this.handlers.onBye) {
            this.handlers.onBye(payload);
          }
        });
        this._timer = setTimeout(() => finish(false, 'Realtime timed out.'), CONNECT_TIMEOUT_MS);
        ch.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.channel = ch;
            finish(true);
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            finish(false, `Realtime ${status}.`);
          }
        });
      } catch (e) {
        finish(false, String((e && e.message) || e));
      }
    });
  }

  sendState(snapshot) {
    if (!this.channel) return;
    try {
      this.channel.send({
        type: 'broadcast',
        event: 'state',
        payload: { playerId: this.playerId, at: Date.now(), ...snapshot },
      });
    } catch { /* broadcast is best-effort */ }
  }

  sendInput(input) {
    if (!this.channel) return;
    try {
      this.channel.send({
        type: 'broadcast',
        event: 'input',
        payload: { playerId: this.playerId, at: Date.now(), ...input },
      });
    } catch { /* best-effort */ }
  }

  sendPick(pick) {
    if (!this.channel) return;
    try {
      this.channel.send({
        type: 'broadcast',
        event: 'pick',
        payload: { playerId: this.playerId, ...pick },
      });
    } catch { /* best-effort */ }
  }

  sendStart(start) {
    if (!this.channel) return;
    try {
      this.channel.send({
        type: 'broadcast',
        event: 'start',
        payload: { playerId: this.playerId, ...start },
      });
    } catch { /* best-effort */ }
  }

  sendBye() {
    if (!this.channel) return;
    try {
      this.channel.send({
        type: 'broadcast',
        event: 'bye',
        payload: { playerId: this.playerId },
      });
    } catch { /* best-effort */ }
  }

  disconnect() {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    try {
      if (this.channel) supabase.removeChannel(this.channel);
    } catch { /* ignore */ }
    this.channel = null;
  }
}
