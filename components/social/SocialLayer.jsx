'use client';
// components/social/SocialLayer.jsx — Merlin, Dec 20 2026.
// Facebook-style Olympus notifications: a banner slides down from the
// top, stays a few seconds, slides up and away; tapping it opens the
// thing it is about, and everything lives on inside Messages (inbox
// history + unread badge + mute). Also hosts the holographic player
// card that opens when a plus/check marker above a player character
// is clicked (window event 'olympus:social-card' {userId,label,realm}).
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  fetchNotifications, markNotificationsRead, respondToNotification,
} from '@/lib/notifications';
import {
  fetchFriends, fetchPendingRequests, sendFriendRequest,
  respondToFriendshipClient, removeFriendClient, blockUserClient,
  unblockUserClient, fetchBlockedClient,
} from '@/lib/friends';
import {
  BANNER_MS, bannerReducer, notificationRoute, toggleMuted, markerFor, markerGlyph,
} from '@/lib/social/presence-social';
import HoloCalls from '@/components/social/HoloCalls';

const MUTE_KEY = 'olympus-social-muted';
const BANNERS_OFF_KEY = 'olympus-social-banners-off';

function loadList(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
}

async function token() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return { token: session?.access_token || '', me: session?.user || null };
  } catch { return { token: '', me: null }; }
}

export default function SocialLayer() {
  const pathname = usePathname() || '/';
  const [banner, dispatch] = useReducer(bannerReducer, { queue: [], current: null });
  const [inboxOpen, setInboxOpen] = useState(false);
  const [tab, setTab] = useState('notifications');
  const [items, setItems] = useState([]);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [msgUnread, setMsgUnread] = useState(0);
  const [muted, setMuted] = useState([]);
  const [bannersOff, setBannersOff] = useState(false);
  const [card, setCard] = useState(null);
  const [note, setNote] = useState('');
  const [onlineCount, setOnlineCount] = useState(null); // live online count, Messages footer (Merlin Dec 21)
  const seenRef = useRef(null); // ids seen on first load: no backlog banners
  const meRef = useRef(null);

  useEffect(() => {
    setMuted(loadList(MUTE_KEY));
    try { setBannersOff(localStorage.getItem(BANNERS_OFF_KEY) === '1'); } catch { /* private mode */ }
  }, []);

  const poll = useCallback(async () => {
    const { token: tk, me } = await token();
    meRef.current = me;
    if (!tk || !me) return;
    try {
      const data = await fetchNotifications(tk);
      const list = data.items || [];
      setItems(list);
      setUnread(data.unread || 0);
      if (seenRef.current === null) {
        seenRef.current = new Set(list.map((n) => n.id));
      } else {
        for (const n of [...list].reverse()) {
          if (!seenRef.current.has(n.id)) {
            seenRef.current.add(n.id);
            if (!n.read) {
              dispatch({
                type: 'enqueue', notification: n,
                muted: bannersOff || (n.actor_id && muted.includes(n.actor_id)),
              });
            }
          }
        }
      }
    } catch { /* offline: keep last state */ }
    // Direct messages (Omega Comms p2p) — defensive: table may be pending setup.
    try {
      const { data, error } = await supabase.from('p2p_chat')
        .select('id,sender_id,receiver_id,message,read_at,created_at')
        .eq('repo_id', 'olympus').eq('receiver_id', me.id)
        .order('created_at', { ascending: false }).limit(30);
      if (!error && data) {
        setMessages(data);
        setMsgUnread(data.filter((m) => m.read_at == null).length);
      }
    } catch { /* comms not connected yet */ }
    // Live online count (90 s heartbeat window, honest null on failure).
    // Heartbeat FIRST, from everywhere: the only sender used to be
    // the profile FriendsPanel, so a user standing in a world never
    // counted — Merlin's count read 0 while he was in the tower
    // (Dec 22). SocialLayer is mounted app-wide and polls 15 s, so
    // the heartbeat rides the same poll; realm = current route.
    try {
      await fetch('/api/friends/presence', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ realm: window.location.pathname.slice(0, 60) }),
      }).catch(() => null);
      const res = await fetch('/api/friends/presence', { headers: { Authorization: `Bearer ${tk}` } });
      if (res.ok) { const d = await res.json(); setOnlineCount(typeof d.online === 'number' ? d.online : null); }
    } catch { /* keep last count */ }
  }, [bannersOff, muted]);

  useEffect(() => {
    poll();
    const t = setInterval(poll, 15000);
    return () => clearInterval(t);
  }, [poll]);

  // Banner lifetime: stays BANNER_MS, then slides away, next in queue.
  useEffect(() => {
    if (!banner.current) return undefined;
    const t = setTimeout(() => dispatch({ type: 'dismiss' }), BANNER_MS);
    return () => clearTimeout(t);
  }, [banner.current]);

  // Holographic card open requests from in-world markers.
  useEffect(() => {
    const handler = (e) => {
      const d = e?.detail || {};
      if (d.userId) { setNote(''); setCard({ userId: d.userId, label: d.label || 'Player', realm: d.realm || null, profile: null, state: 'loading' }); }
    };
    window.addEventListener('olympus:social-card', handler);
    const openInbox = () => setInboxOpen(true);
    window.addEventListener('olympus:messages-open', openInbox);
    return () => {
      window.removeEventListener('olympus:social-card', handler);
      window.removeEventListener('olympus:messages-open', openInbox);
    };
  }, []);

  // Card data: profile + friendship state + presence realm.
  useEffect(() => {
    if (!card || card.state !== 'loading') return;
    (async () => {
      const { token: tk, me } = await token();
      let profile = null; let state = 'stranger'; let realm = card.realm; let online = false;
      try {
        const { data } = await supabase.from('user_profiles')
          .select('user_id,username,display_name,avatar_url,type,bio')
          .eq('user_id', card.userId);
        profile = (data || []).find((p) => p.type === 'personal') || (data || [])[0] || null;
      } catch { /* keep label */ }
      if (tk && me) {
        try {
          const [f, p, b] = await Promise.all([
            fetchFriends(tk).catch(() => ({ friends: [] })),
            fetchPendingRequests(tk).catch(() => ({ requests: [] })),
            fetchBlockedClient(tk).catch(() => ({ blocked: [] })),
          ]);
          const friend = (f.friends || []).find((x) => x.user_id === card.userId);
          if (friend) { state = 'friend'; online = !!friend.online; realm = friend.realm || realm; }
          else if ((b.blocked || []).some((x) => x.user_id === card.userId)) state = 'blocked';
          else if ((p.requests || []).some((r) => r.requester?.user_id === card.userId)) state = 'incoming';
          if (me.id === card.userId) state = 'self';
        } catch { /* stranger */ }
      } else if (!me) state = 'guest';
      setCard((c) => (c && c.userId === card.userId ? { ...c, profile, state, realm, online } : c));
    })();
  }, [card]);

  const act = async (fn, done) => {
    const { token: tk } = await token();
    if (!tk) { setNote('Sign in first.'); return; }
    try { await fn(tk); setNote(done); setCard((c) => (c ? { ...c, state: 'loading' } : c)); poll(); }
    catch (e) { setNote(e?.message || 'That did not work.'); }
  };

  const invite = (kind) => act(async (tk) => {
    let itemName = null;
    if (kind === 'trade' || kind === 'gift') {
      itemName = window.prompt(kind === 'gift' ? 'Gift which item?' : 'Offer which item in trade?');
      if (!itemName) throw new Error('Name an item first.');
    }
    const res = await fetch('/api/social/invite', {
      method: 'POST', cache: 'no-store',
      headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        friend_id: card.userId, kind, item_name: itemName,
        href: kind === 'realm' ? window.location.pathname : null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Invite failed.');
  }, { realm: 'Realm invite sent.', party: 'Party invite sent.', trade: 'Trade offer sent.', gift: 'Gift offer sent.' }[kind]);

  const openBanner = async () => {
    const n = banner.current;
    dispatch({ type: 'dismiss' });
    if (!n) return;
    const { token: tk } = await token();
    if (tk) markNotificationsRead(tk, [n.id]).catch(() => {});
    window.location.href = notificationRoute(n);
  };

  const respondBanner = async (decision) => {
    const n = banner.current;
    dispatch({ type: 'dismiss' });
    const { token: tk } = await token();
    if (tk && n) { try { await respondToNotification(tk, n.id, decision); } catch { /* handled */ } poll(); }
  };

  const toggleMuteActor = (actorId) => {
    const next = toggleMuted(muted, actorId);
    setMuted(next);
    try { localStorage.setItem(MUTE_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };

  const totalUnread = unread + msgUnread;
  const cur = banner.current;
  const cardName = card?.profile?.display_name || card?.profile?.username || card?.label || 'Player';
  const marker = card ? markerFor({
    meId: meRef.current?.id, peerId: card.userId,
    friendship: card.state === 'friend' ? { status: 'accepted' }
      : card.state === 'blocked' ? { status: 'blocked' } : null,
  }) : 'none';

  return (
    <>
      {/* Banner: slides down from the top, stays, slides up away. */}
      <div aria-live="polite" className="fixed left-1/2 top-[max(0.5rem,env(safe-area-inset-top))] z-[95] w-[min(24rem,calc(100vw-1.5rem))] -translate-x-1/2 pointer-events-none">
        {cur && (
          <div className="pointer-events-auto rounded-2xl border border-cyan-300/40 bg-zinc-950/92 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.65)] px-4 py-3 animate-[social-banner_0.45s_ease-out]">
            <button type="button" onClick={openBanner} className="block w-full text-left">
              <span className="block text-[10px] font-bold tracking-[0.25em] uppercase text-cyan-300">Olympus</span>
              <span className="block text-sm font-bold text-white mt-0.5">{cur.title}</span>
              {cur.body && <span className="block text-xs text-neutral-300 mt-0.5 line-clamp-2">{cur.body}</span>}
            </button>
            <div className="flex gap-2 mt-2">
              {cur.type === 'friend_request' && (
                <>
                  <button type="button" onClick={() => respondBanner('accept')} className="w-14 h-14 rounded-full bg-emerald-400/90 text-emerald-950 text-[10px] font-black">Accept</button>
                  <button type="button" onClick={() => respondBanner('decline')} className="w-14 h-14 rounded-full border border-zinc-600 text-zinc-200 text-[10px] font-bold">Decline</button>
                </>
              )}
              <button type="button" onClick={() => dispatch({ type: 'dismiss' })} aria-label="Dismiss notification"
                className="ml-auto w-10 h-10 rounded-full border border-zinc-700 text-zinc-300">✕</button>
            </div>
          </div>
        )}
      </div>
      <style>{`@keyframes social-banner{from{transform:translateY(-130%);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>

      {/* Messages orb with unread badge (clear of bottom control bands).
          Hidden on Omega Comms itself: the orb sat on its BACK orb
          (Merlin Dec 22 — controls overlaying Omega Comms) and the
          inbox is redundant inside the comms program. */}
      {pathname !== '/omega-comms' && (
      <button type="button" aria-label={`Messages${totalUnread ? `, ${totalUnread} unread` : ''}`}
        onClick={() => { setInboxOpen(true); poll(); }}
        className="fixed left-3 top-[max(0.75rem,calc(env(safe-area-inset-top)+0.5rem))] z-[60] w-12 h-12 rounded-full border border-cyan-300/50 bg-zinc-950/80 backdrop-blur text-cyan-200 text-lg">
        ✉
        {totalUnread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-black flex items-center justify-center">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>
      )}

      {/* Messages inbox: notification history + direct messages + mute. */}
      {inboxOpen && (
        <div className="fixed inset-0 z-[96] bg-black/50" onClick={() => setInboxOpen(false)}>
          <section aria-label="Messages" onClick={(e) => e.stopPropagation()}
            className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] w-[min(24rem,calc(100vw-1.5rem))] max-h-[78dvh] flex flex-col rounded-2xl border border-cyan-300/30 bg-zinc-950/95 backdrop-blur-xl shadow-2xl">
            <header className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800">
              <h2 className="text-sm font-black tracking-[0.2em] uppercase">Messages</h2>
              <span className="ml-auto flex gap-1">
                {['notifications', 'direct', 'holo'].map((t) => (
                  <button key={t} type="button" onClick={() => setTab(t)}
                    className={`w-14 h-14 rounded-full text-[9px] font-bold uppercase ${tab === t ? 'bg-cyan-400/90 text-cyan-950' : 'border border-zinc-700 text-zinc-300'}`}>
                    {t === 'notifications' ? `Alerts${unread ? ` ${unread}` : ''}` : t === 'direct' ? `Direct${msgUnread ? ` ${msgUnread}` : ''}` : 'Holo'}
                  </button>
                ))}
                <button type="button" aria-label="Close messages" onClick={() => setInboxOpen(false)}
                  className="w-9 h-9 rounded-full border border-zinc-700 text-zinc-300">✕</button>
              </span>
            </header>
            <div className="overflow-y-auto px-3 py-2">
              {tab === 'notifications' && (items.length === 0
                ? <p className="text-sm text-neutral-400 py-6 text-center">No notifications yet.</p>
                : items.map((n) => (
                  <div key={n.id} className={`rounded-xl px-3 py-2 mb-1 ${n.read ? 'bg-zinc-900/60' : 'bg-cyan-950/50 border border-cyan-400/30'}`}>
                    <button type="button" className="block w-full text-left"
                      onClick={async () => { const { token: tk } = await token(); if (tk) markNotificationsRead(tk, [n.id]).catch(() => {}); window.location.href = notificationRoute(n); }}>
                      <span className="block text-sm font-bold text-white">{n.title}</span>
                      {n.body && <span className="block text-xs text-neutral-300 line-clamp-2">{n.body}</span>}
                    </button>
                    {n.actor_id && (
                      <button type="button" onClick={() => toggleMuteActor(n.actor_id)}
                        className="mt-1 text-[11px] text-zinc-400 underline">
                        {muted.includes(n.actor_id) ? 'Unmute their banners' : 'Mute their banners'}
                      </button>
                    )}
                  </div>
                )))}
              {tab === 'direct' && (messages.length === 0
                ? <p className="text-sm text-neutral-400 py-6 text-center">No direct messages yet. Message a friend from their card or profile.</p>
                : messages.map((m) => (
                  <a key={m.id} href={`/omega-comms?tab=p2p&to=${m.sender_id}`}
                    className={`block rounded-xl px-3 py-2 mb-1 ${m.read_at ? 'bg-zinc-900/60' : 'bg-cyan-950/50 border border-cyan-400/30'}`}>
                    <span className="block text-sm text-white line-clamp-2">{m.message}</span>
                    <span className="block text-[11px] text-zinc-400">{new Date(m.created_at).toLocaleString()}</span>
                  </a>
                )))}
            </div>
            <footer className="px-4 py-3 border-t border-zinc-800 flex items-center gap-2">
              <button type="button" onClick={() => {
                const next = !bannersOff; setBannersOff(next);
                try { localStorage.setItem(BANNERS_OFF_KEY, next ? '1' : '0'); } catch { /* private mode */ }
              }} className="w-[72px] h-[72px] rounded-full border border-zinc-700 text-[10px] font-bold text-zinc-200 px-1">
                Banners {bannersOff ? 'off' : 'on'}
              </button>
              <button type="button" onClick={async () => { const { token: tk } = await token(); if (tk) { await markNotificationsRead(tk, 'all').catch(() => {}); poll(); } }}
                className="w-[72px] h-[72px] rounded-full border border-zinc-700 text-[10px] font-bold text-zinc-200 px-1">
                Mark alerts read
              </button>
              <div aria-label="Users online now" className="ml-auto text-right pr-1">
                <span className="block text-2xl font-black text-emerald-300 leading-none">
                  {onlineCount === null ? '—' : onlineCount}
                </span>
                <span className="block text-[10px] font-bold text-zinc-300 mt-1">online now</span>
              </div>
            </footer>
          </section>
        </div>
      )}

      {/* Holo calls — ONE always-mounted instance (Merlin Dec 21):
          panel over the Messages sheet on the Holo tab, mini
          hologram orb floats outside while a call is live, and a
          live call survives closing Messages / switching tabs. */}
      <HoloCalls panelVisible={inboxOpen && tab === 'holo'} />

      {/* Holographic player card (plus/check marker tap). */}
      {card && (
        <div className="fixed inset-0 z-[97] bg-black/40 flex items-end sm:items-center justify-center p-3" onClick={() => setCard(null)}>
          <section aria-label={`${cardName} player card`} onClick={(e) => e.stopPropagation()}
            className="w-[min(22rem,calc(100vw-1.5rem))] max-h-[86dvh] overflow-y-auto rounded-3xl border border-cyan-300/50 bg-cyan-950/40 backdrop-blur-xl shadow-[0_0_60px_rgba(34,211,238,0.35)] px-5 py-4 text-center">
            <div className="flex items-start">
              <span aria-hidden="true" className="w-9 h-9 rounded-full border border-cyan-300/60 text-cyan-200 font-black flex items-center justify-center">
                {markerGlyph(marker) || 'Ω'}
              </span>
              <button type="button" aria-label="Close player card" onClick={() => setCard(null)}
                className="ml-auto w-9 h-9 rounded-full border border-zinc-600 text-zinc-200">✕</button>
            </div>
            {card.profile?.avatar_url
              ? <img src={card.profile.avatar_url} alt="" className="w-20 h-20 rounded-full object-cover mx-auto border border-cyan-300/50" />
              : <div className="w-20 h-20 rounded-full mx-auto bg-cyan-900/60 border border-cyan-300/40 flex items-center justify-center text-3xl font-black text-cyan-100">{cardName.slice(0, 1)}</div>}
            <h2 className="text-xl font-black mt-2">{cardName}</h2>
            {card.profile?.username && <p className="text-sm text-cyan-200/80">@{card.profile.username}</p>}
            <p className="text-xs text-neutral-300 mt-1">
              {card.state === 'friend' ? (card.online ? `Online${card.realm ? ` · ${card.realm}` : ''}` : 'Friend · offline')
                : card.state === 'incoming' ? 'Wants to be friends'
                : card.state === 'blocked' ? 'Blocked'
                : card.state === 'self' ? 'That is you'
                : card.realm ? `In ${card.realm}` : 'Player'}
            </p>
            {card.profile?.bio && <p className="text-sm text-neutral-200 mt-2 line-clamp-3">{card.profile.bio}</p>}
            {note && <p role="status" className="text-xs text-amber-200 mt-2">{note}</p>}
            <div className="grid grid-cols-3 gap-2 mt-4">
              <a href={`/profile?user=${card.userId}`} className="aspect-square rounded-full border border-cyan-300/50 text-cyan-100 text-xs font-bold flex items-center justify-center px-1">Profile</a>
              <a href={`/omega-comms?tab=p2p&to=${card.userId}`} className="aspect-square rounded-full border border-cyan-300/50 text-cyan-100 text-xs font-bold flex items-center justify-center px-1">Message</a>
              {card.state === 'friend' && (
                <button type="button" onClick={() => invite('realm')} className="aspect-square rounded-full border border-emerald-300/50 text-emerald-100 text-xs font-bold px-1">Invite here</button>
              )}
              {card.state === 'stranger' && (
                <button type="button" onClick={() => act((tk) => sendFriendRequest(tk, card.userId), 'Friend request sent.')}
                  className="aspect-square rounded-full bg-emerald-400/90 text-emerald-950 text-xs font-black px-1">+ Add friend</button>
              )}
              {card.state === 'incoming' && (
                <button type="button" onClick={() => act(async (tk) => {
                  const p = await fetchPendingRequests(tk);
                  const req = (p.requests || []).find((r) => r.requester?.user_id === card.userId);
                  if (!req) throw new Error('Request already handled.');
                  await respondToFriendshipClient(tk, req.friendship_id, 'accept');
                }, 'Friends now ✓')} className="aspect-square rounded-full bg-emerald-400/90 text-emerald-950 text-xs font-black px-1">Accept ✓</button>
              )}
              {card.state === 'friend' && (
                <>
                  <button type="button" onClick={() => invite('party')} className="aspect-square rounded-full border border-cyan-300/50 text-cyan-100 text-xs font-bold px-1">Party</button>
                  <button type="button" onClick={() => invite('trade')} className="aspect-square rounded-full border border-amber-300/50 text-amber-100 text-xs font-bold px-1">Trade</button>
                  <button type="button" onClick={() => invite('gift')} className="aspect-square rounded-full border border-rose-300/50 text-rose-100 text-xs font-bold px-1">Gift</button>
                </>
              )}
            </div>
            {card.state !== 'self' && card.state !== 'guest' && (
              <div className="flex flex-wrap justify-center gap-2 mt-3">
                <button type="button" onClick={() => { toggleMuteActor(card.userId); setNote(muted.includes(card.userId) ? 'Banners unmuted.' : 'Their banners are muted.'); }}
                  className="w-16 h-16 rounded-full border border-zinc-600 text-[10px] text-zinc-200 px-1">
                  {muted.includes(card.userId) ? 'Unmute' : 'Mute'}
                </button>
                {card.state === 'friend' && (
                  <button type="button" onClick={() => act((tk) => removeFriendClient(tk, card.userId), 'Unfriended.')}
                    className="w-16 h-16 rounded-full border border-zinc-600 text-[10px] text-zinc-200 px-1">Unfriend</button>
                )}
                {card.state === 'blocked'
                  ? <button type="button" onClick={() => act((tk) => unblockUserClient(tk, card.userId), 'Unblocked.')}
                      className="w-16 h-16 rounded-full border border-zinc-600 text-[10px] text-zinc-200 px-1">Unblock</button>
                  : <button type="button" onClick={() => act((tk) => blockUserClient(tk, card.userId), 'Blocked. They cannot reach you.')}
                      className="w-16 h-16 rounded-full border border-rose-500/60 text-[10px] text-rose-200 px-1">Block</button>}
              </div>
            )}
            {card.state === 'guest' && <p className="text-xs text-neutral-300 mt-3">Sign in to add friends and message.</p>}
          </section>
        </div>
      )}
    </>
  );
}
