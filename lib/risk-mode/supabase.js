// lib/risk-mode/supabase.js — Risk Mode cloud lobby (PvP +
// AI/agent seats, spectator link/code). Tables live in
// supabase/risk-mode.sql, run and verified Dec 27 2026 —
// cloud hosting/joining/spectating is live. Calls still fail
// soft with an honest reason (signed out, bad code, network)
// and the game plays local vs AI — never a fake "connected".
import { supabase } from '@/lib/supabase';

export const lobbyCode = () => {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 },
    () => abc[Math.floor(Math.random() * abc.length)]).join('');
};
export const joinLink = (code) =>
  `${window.location.origin}/risk-mode?code=${code}`;
export const spectatorLink = (code) =>
  `${window.location.origin}/risk-mode?code=${code}&spectate=1`;

async function user() {
  const { data } = await supabase.auth.getUser();
  return data?.user || null;
}
const fail = (error) => ({
  error: /relation|does not exist|schema cache/i.test(error?.message || '')
    ? 'Cloud lobby could not reach the Risk tables — try again in a moment; local vs AI works now.'
    : (error?.message || 'Cloud lobby unavailable.'),
});

export async function createLobby({ scope, seats, timerSeconds }) {
  try {
    const me = await user();
    if (!me) return { error: 'Sign in to host a cloud lobby — local vs AI works signed out.' };
    const code = lobbyCode();
    const startsAt = timerSeconds > 0
      ? new Date(Date.now() + timerSeconds * 1000).toISOString() : null;
    const { data: lobby, error } = await supabase.from('risk_lobbies')
      .insert({ code, host_id: me.id, scope, timer_seconds: timerSeconds, starts_at: startsAt })
      .select().single();
    if (error) return fail(error);
    const rows = seats.map((s, seat) => ({
      lobby_id: lobby.id, seat,
      user_id: seat === 0 && s.kind === 'human' ? me.id : null,
      kind: s.kind, name: s.name,
      flag_country: s.flagCountry || null, flag: s.flag || null,
    }));
    const { error: seatError } = await supabase.from('risk_players').insert(rows);
    if (seatError) return fail(seatError);
    return { lobby, code, hostId: me.id };
  } catch (e) { return fail(e); }
}

export async function joinLobby(code, { spectate = false, name = 'Player' } = {}) {
  try {
    const me = await user();
    if (!me) return { error: 'Sign in to join a cloud lobby.' };
    const { data: lobby, error } = await supabase.from('risk_lobbies')
      .select('*').eq('code', code.toUpperCase()).single();
    if (error) return fail(error);
    const { data: seats } = await supabase.from('risk_players')
      .select('*').eq('lobby_id', lobby.id).order('seat');
    const mine = (seats || []).find((s) => s.user_id === me.id);
    if (!spectate && !mine) {
      const open = (seats || []).find((s) => s.kind === 'human' && !s.user_id);
      if (!open) return { error: 'Every human seat is taken — spectate instead.', lobby, seats };
      const { error: claimError } = await supabase.from('risk_players')
        .update({ user_id: me.id, name })
        .eq('lobby_id', lobby.id).eq('seat', open.seat);
      if (claimError) return fail(claimError);
      open.user_id = me.id; open.name = name;
    }
    const { data: game } = await supabase.from('risk_games')
      .select('*').eq('lobby_id', lobby.id).maybeSingle();
    return { lobby, seats: seats || [], game: game || null, myId: me.id, spectate };
  } catch (e) { return fail(e); }
}

export async function pushGame(lobbyId, state, kind = 'move') {
  try {
    const me = await user();
    const { error } = await supabase.from('risk_games').upsert({
      lobby_id: lobbyId, state, version: state.version,
      updated_by: me?.id || null, updated_at: new Date().toISOString(),
    });
    if (error) return fail(error);
    await supabase.from('risk_moves').insert({
      lobby_id: lobbyId, version: state.version, kind,
      detail: { turn: state.turn, phase: state.phase, winner: state.winner },
    });
    if (state.phase === 'ended') {
      await supabase.from('risk_lobbies')
        .update({ status: 'ended' }).eq('id', lobbyId);
    }
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function setLobbyStatus(lobbyId, status, startsAt) {
  try {
    const patch = { status };
    if (startsAt !== undefined) patch.starts_at = startsAt;
    const { error } = await supabase.from('risk_lobbies')
      .update(patch).eq('id', lobbyId);
    return error ? fail(error) : { ok: true };
  } catch (e) { return fail(e); }
}

// Realtime: game state (turns), lobby row (timer/status),
// seats (joins). Returns an unsubscribe function.
export function subscribeLobby(lobbyId, { onGame, onLobby, onSeats }) {
  try {
    const channel = supabase.channel(`risk-mode-${lobbyId}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'risk_games', filter: `lobby_id=eq.${lobbyId}` },
        (payload) => onGame && onGame(payload.new))
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'risk_lobbies', filter: `id=eq.${lobbyId}` },
        (payload) => onLobby && onLobby(payload.new))
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'risk_players', filter: `lobby_id=eq.${lobbyId}` },
        () => onSeats && onSeats())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  } catch {
    return () => {};
  }
}
