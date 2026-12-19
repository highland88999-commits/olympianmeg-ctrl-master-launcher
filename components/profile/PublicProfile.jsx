'use client';
// Public view of the ONE profile: /profile?user=<id> or ?username=.
// Same merged identity, Agora posts, canonical friends graph.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { mergeIdentity } from '@/lib/profile/unified';
import { getAvatar } from '@/lib/oasis/profile';
import { sendFriendRequest, fetchFriends } from '@/lib/friends';
import { wrapStyle } from '@/lib/profile/wraps';

export default function PublicProfile({ userId, username, business }) {
  const [idn, setIdn] = useState(null);
  const [posts, setPosts] = useState([]);
  const [note, setNote] = useState('');
  const [isFriend, setIsFriend] = useState(false);
  const [me, setMe] = useState(null);

  useEffect(() => {
    (async () => {
      let uid = userId;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setMe(session?.user || null);
        if (!uid && username) {
          const { data } = await supabase.from('user_profiles').select('user_id')
            .eq('username', username).eq('type', business ? 'business' : 'personal').maybeSingle();
          uid = data?.user_id || null;
        }
        if (!uid) { setNote('No profile found for that link.'); return; }
        const [acct, biz, agora, oasis] = await Promise.all([
          supabase.from('user_profiles').select('*').eq('user_id', uid).eq('type', 'personal').maybeSingle(),
          supabase.from('user_profiles').select('*').eq('user_id', uid).eq('type', 'business').maybeSingle(),
          supabase.from('agora_profiles').select('*').eq('user_id', uid).maybeSingle(),
          supabase.from('oasis_profiles').select('id,callsign,avatar,avatar_glb,avatar_tint,stats,boss_wins').eq('id', uid).maybeSingle(),
        ]);
        setIdn(mergeIdentity({ account: acct.data || {}, business: biz.data || {}, agora: agora.data || {}, oasis: oasis.data || {} }));
        const { data: list } = await supabase.from('agora_posts')
          .select('id,title,body,category,like_count,comment_count,created_at')
          .eq('user_id', uid).order('created_at', { ascending: false }).limit(20);
        setPosts(list || []);
        if (session?.access_token) {
          const f = await fetchFriends(session.access_token).catch(() => ({ friends: [] }));
          setIsFriend((f.friends || []).some((x) => x.user_id === uid));
        }
      } catch { setNote('Profile could not load right now — cloud may be offline.'); }
    })();
  }, [userId, username, business]);

  const addFriend = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setNote('Sign in to add friends.'); return; }
      await sendFriendRequest(session.access_token, idn.userId);
      setNote('Friend request sent.');
    } catch (e) { setNote(e?.message || 'That did not work.'); }
  };

  if (!idn) return <main className="min-h-dvh bg-[#050508] text-neutral-300 px-6 py-16 text-center">{note || 'Loading profile…'}</main>;
  const sigil = getAvatar(idn.sigil);
  const mine = me && me.id === idn.userId;
  return (
    <main className="min-h-dvh bg-[#050508] text-neutral-200 px-4 py-8">
      <div className="max-w-2xl mx-auto flex flex-col gap-5">
        <section className="rounded-2xl border border-cyan-300/25 p-5 text-center" style={wrapStyle('hero-plate')}>
          {idn.avatarUrl
            ? <img src={idn.avatarUrl} alt="" className="w-24 h-24 rounded-full object-cover mx-auto border border-cyan-300/40" />
            : <div className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center text-4xl font-black ${sigil.bg} ${sigil.fg} border border-zinc-700`}>{sigil.glyph}</div>}
          <h1 className="text-2xl font-black mt-3">{idn.name}</h1>
          {idn.username && <p className="text-sm text-neutral-400">@{idn.username}</p>}
          {idn.callsign && <p className="text-xs tracking-[0.25em] uppercase text-cyan-300 mt-1">{idn.callsign} · {idn.frame}</p>}
          {idn.businessName && <p className="text-sm text-amber-200 mt-1">{idn.businessName}</p>}
          {idn.bio && <p className="text-sm text-neutral-300 mt-3">{idn.bio}</p>}
          <div className="flex justify-center gap-6 mt-5">
            {!mine && (
              <span className="flex flex-col items-center gap-1">
                <button type="button" onClick={addFriend} disabled={isFriend} aria-label="Add friend"
                  className="w-14 h-14 rounded-full border border-emerald-400/70 bg-emerald-950/60 text-emerald-200 text-xl font-black disabled:opacity-40">+</button>
                <span className="text-[11px] uppercase tracking-widest">{isFriend ? 'Friends' : 'Add friend'}</span>
              </span>
            )}
            {!mine && (
              <span className="flex flex-col items-center gap-1">
                <Link href={isFriend ? `/omega-comms?tab=p2p&to=${idn.userId}` : '#'} aria-label="Message"
                  className="w-14 h-14 rounded-full border border-cyan-400/70 bg-cyan-950/60 text-cyan-200 text-xl font-black flex items-center justify-center">✉</Link>
                <span className="text-[11px] uppercase tracking-widest">{isFriend ? 'Message' : 'Add first'}</span>
              </span>
            )}
            <span className="flex flex-col items-center gap-1">
              <Link href={mine ? '/profile' : '#storefront'} aria-label="Storefront"
                className="w-14 h-14 rounded-full border border-amber-400/70 bg-amber-950/60 text-amber-200 text-xl font-black flex items-center justify-center">Ω</Link>
              <span className="text-[11px] uppercase tracking-widest">{mine ? 'My profile' : 'Storefront'}</span>
            </span>
          </div>
          {note && <p className="text-xs text-neutral-300 mt-3" role="status">{note}</p>}
        </section>
        <section id="posts" className="rounded-2xl border border-rose-300/20 p-5 scroll-mt-24" style={wrapStyle('posts-plate')}>
          <h2 className="text-sm font-bold tracking-[0.3em] uppercase mb-3">Posts</h2>
          {posts.length === 0 ? <p className="text-sm text-neutral-500">No Agora posts yet.</p>
            : posts.map((p) => (
              <Link key={p.id} href={`/agora/post/${p.id}`} className="block bg-black/60 border border-zinc-800 rounded-xl px-4 py-3 mb-2">
                <div className="font-bold">{p.title || 'Untitled'}</div>
                <div className="text-xs text-neutral-400 line-clamp-2">{p.body}</div>
              </Link>
            ))}
        </section>
        <section id="storefront" className="rounded-2xl border border-amber-300/20 p-5 scroll-mt-24" style={wrapStyle('shelf-plate')}>
          <h2 className="text-sm font-bold tracking-[0.3em] uppercase mb-2">Shelf &amp; storefront</h2>
          <p className="text-sm text-neutral-400">Creations and storefront live on this same profile.</p>
          <Link href="/store" className="text-cyan-300 underline text-sm">Browse the store</Link>
        </section>
      </div>
    </main>
  );
}
