// FriendsPanel — friends through your profile (Merlin Dec 16): search,
// request, accept/decline, presence, remove, block/unblock. One canonical
// graph (lib/friends.js + /api/friends/*) shared by every P2P program.
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  fetchFriends, fetchPendingRequests, searchPlayersClient, sendFriendRequest,
  respondToFriendshipClient, removeFriendClient, blockUserClient,
  unblockUserClient, fetchBlockedClient, heartbeatPresence, profileUrl,
} from '@/lib/friends';

async function token() {
  try { const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || ''; } catch { return ''; }
}
const btn = 'min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold';

export default function FriendsPanel() {
  const [state, setState] = useState('loading'); // loading|signedout|ready|error
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [q, setQ] = useState(''); const [results, setResults] = useState([]);
  const [note, setNote] = useState(''); const [busy, setBusy] = useState('');
  const timer = useRef(null);

  const load = useCallback(async () => {
    const t = await token();
    if (!t) { setState('signedout'); return; }
    try {
      const [f, p, b] = await Promise.all([fetchFriends(t), fetchPendingRequests(t),
        fetchBlockedClient(t).catch(() => ({ blocked: [] }))]);
      setFriends(f.friends || []); setPending(p.requests || []);
      setBlocked(b.blocked || b.users || []); setState('ready');
      heartbeatPresence(t, 'profile');
    } catch (e) { setNote(e?.message || 'Could not load friends.'); setState('error'); }
  }, []);
  useEffect(() => { load();
    const iv = setInterval(async () => { const t = await token();
      if (t) heartbeatPresence(t, 'profile'); }, 45000);
    return () => clearInterval(iv); }, [load]);

  const act = async (key, fn, done) => { setBusy(key); setNote('');
    try { await fn(await token()); setNote(done); await load(); }
    catch (e) { setNote(e?.message || 'That did not work.'); }
    setBusy(''); };

  const onSearch = (v) => { setQ(v); clearTimeout(timer.current);
    if (v.trim().length < 2) { setResults([]); return; }
    timer.current = setTimeout(async () => {
      try { const d = await searchPlayersClient(await token(), v);
        setResults(d.players || []); } catch { setResults([]); } }, 350); };

  if (state === 'loading') return null;
  return (
    <section aria-label="Friends" className="rounded-2xl border border-emerald-300/25 p-5">
      <h2 className="text-lg font-bold text-white">Friends
        {state === 'ready' && <span className="ml-2 text-sm text-emerald-300">{friends.length}</span>}</h2>
      {state === 'signedout' && <p className="mt-2 text-sm text-neutral-400">
        Sign in to add friends — then call them into Beer Pong, holo calls and games.</p>}
      {state === 'error' && <p className="mt-2 text-sm text-red-300">{note}</p>}
      {state === 'ready' && (<>
        <input value={q} onChange={(e) => onSearch(e.target.value)}
          placeholder="Search players by name…" aria-label="Search players"
          className="mt-3 min-h-[44px] w-full rounded-xl bg-black/50 px-4 text-white" />
        {results.map((p) => (
          <div key={p.user_id} className="mt-2 flex items-center justify-between gap-3">
            <Link href={profileUrl(p)} className="text-white underline">{p.display_name}</Link>
            <button className={`${btn} bg-emerald-400 text-black`} disabled={!!busy}
              onClick={() => act(p.user_id, (t) => sendFriendRequest(t, p.user_id),
                `Request sent to ${p.display_name}.`)}>Add friend</button>
          </div>))}
        {pending.length > 0 && <h3 className="mt-4 font-semibold text-amber-200">Requests for you</h3>}
        {pending.map((r) => (
          <div key={r.friendship_id} className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-white">{r.requester.display_name} wants to be friends</span>
            <span className="flex gap-2">
              <button className={`${btn} bg-emerald-400 text-black`} disabled={!!busy}
                onClick={() => act(r.friendship_id, (t) =>
                  respondToFriendshipClient(t, r.friendship_id, 'accept'), 'Friends now.')}>Accept</button>
              <button className={`${btn} bg-white/10 text-white`} disabled={!!busy}
                onClick={() => act(r.friendship_id, (t) =>
                  respondToFriendshipClient(t, r.friendship_id, 'decline'), 'Declined.')}>Decline</button>
            </span></div>))}
        {friends.length === 0 && <p className="mt-3 text-sm text-neutral-400">
          No friends yet — search above to add your first.</p>}
        {friends.map((f) => (
          <div key={f.user_id} className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span aria-label={f.online ? 'online' : 'offline'}
                className={`inline-block h-2.5 w-2.5 rounded-full ${f.online ? 'bg-emerald-400' : 'bg-neutral-600'}`} />
              <Link href={profileUrl(f)} className="text-white underline">{f.display_name}</Link>
              {f.online && f.realm && <span className="text-xs text-neutral-400">in {f.realm}</span>}
            </span>
            <span className="flex gap-2">
              <button className={`${btn} bg-white/10 text-white`} disabled={!!busy}
                onClick={() => act(f.user_id, (t) => removeFriendClient(t, f.user_id), 'Removed.')}>Remove</button>
              <button className={`${btn} bg-red-500/20 text-red-200`} disabled={!!busy}
                onClick={() => act('b' + f.user_id, (t) => blockUserClient(t, f.user_id), 'Blocked.')}>Block</button>
            </span></div>))}
        {blocked.length > 0 && <h3 className="mt-4 font-semibold text-neutral-300">Blocked</h3>}
        {blocked.map((f) => (
          <div key={f.user_id} className="mt-2 flex items-center justify-between gap-3">
            <span className="text-neutral-300">{f.display_name}</span>
            <button className={`${btn} bg-white/10 text-white`} disabled={!!busy}
              onClick={() => act('u' + f.user_id, (t) => unblockUserClient(t, f.user_id), 'Unblocked.')}>Unblock</button>
          </div>))}
        {note && <p role="status" className="mt-3 text-sm text-emerald-200">{note}</p>}
      </>)}
    </section>);
}
