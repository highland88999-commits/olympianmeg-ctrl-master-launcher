// lib/sports/volleyball-pvp.js — Friend-match lobby logic (pure).
// Merlin Dec 16: perfect it + PvP (friends system invite, realtime
// or honest lobby). This is the HONEST lobby: room codes, invite
// links, roster + ready states, friends-graph presence. Lobby
// presence + ready state sync live over a Supabase broadcast channel
// (volley-<code>, wired in app/volleyball/page.jsx); the rally itself
// plays vs AI with the friend slot reserved — rally sync is NOT faked.

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alikes

export function makeVolleyRoomCode(rng = Math.random) {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length) % CODE_ALPHABET.length];
  return code;
}

export function validVolleyRoomCode(code) {
  return typeof code === 'string' && /^[A-Z2-9]{6}$/.test(code.trim().toUpperCase())
    && [...code.trim().toUpperCase()].every((c) => CODE_ALPHABET.includes(c));
}

export function normalizeVolleyRoomCode(code) {
  return validVolleyRoomCode(code) ? code.trim().toUpperCase() : '';
}

export function volleyInviteUrl(code, origin = 'https://olympusverse.com') {
  const c = normalizeVolleyRoomCode(code);
  return c ? `${origin}/volleyball?room=${c}` : `${origin}/volleyball`;
}

export function parseVolleyRoom(search) {
  try {
    const params = new URLSearchParams(typeof search === 'string' ? search : '');
    return normalizeVolleyRoomCode(params.get('room') || '');
  } catch { return ''; }
}

/** Lobby state: host + one friend slot (2v2 with AI partners). */
export function createVolleyLobby(code, hostName = 'You') {
  return {
    code: normalizeVolleyRoomCode(code),
    host: { name: hostName, ready: false },
    guest: null, // { name, ready } once a friend joins the link
    realtime: true, // lobby presence + ready sync live; rally vs AI
  };
}

export function joinVolleyLobby(lobby, guestName = 'Friend') {
  if (!lobby || lobby.guest) return lobby;
  return { ...lobby, guest: { name: guestName, ready: false } };
}

export function toggleVolleyReady(lobby, who) {
  if (!lobby) return lobby;
  if (who === 'host') return { ...lobby, host: { ...lobby.host, ready: !lobby.host.ready } };
  if (who === 'guest' && lobby.guest) {
    return { ...lobby, guest: { ...lobby.guest, ready: !lobby.guest.ready } };
  }
  return lobby;
}

export function volleyLobbySummary(lobby) {
  if (!lobby || !lobby.code) return 'No lobby yet.';
  const guest = lobby.guest
    ? `${lobby.guest.name} ${lobby.guest.ready ? 'ready' : 'joined'}`
    : 'waiting for a friend';
  return `Room ${lobby.code} — ${lobby.host.name} ${lobby.host.ready ? 'ready' : 'hosting'}, ${guest}. Lobby presence syncs live; rally plays vs AI with friend slot reserved.`;
}
