'use client';
// app/agora/profile/[id]/page.jsx — public profile. Owners can edit their own.

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Starfield from '@/components/agora/Starfield';
import PostCard from '@/components/agora/PostCard';
import FollowButton from '@/components/agora/FollowButton';
import { classifyDbError } from '@/lib/agora/social';
import { validateProfile, sanitizeText, LIMITS } from '@/lib/agora/validation';
import { displayNameOf } from '@/lib/agora/format';
import { getCharacterById } from '@/lib/characters/roster';
import AddFriendButton from '@/components/friends/AddFriendButton';
import { mergeProfile } from '@/lib/agora/profile-sync';
const wrapBg = (id, a = 0.86) => ({ backgroundImage: `linear-gradient(rgba(7,13,29,${a}), rgba(7,13,29,${a})), url(/textures/agora-people/${id}.jpg)`, backgroundSize: 'cover', backgroundPosition: 'center' });
const letterWrap = { backgroundImage: 'linear-gradient(180deg,#ffe9b0,#e8b64c 55%,#9a6a1e), url(/textures/agora-people/letter-wrap.jpg)', backgroundSize: 'cover', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
const orbStyle = (id) => ({ width: 76, height: 76, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#ffe9b0', border: '1px solid rgba(255,215,130,.55)', boxShadow: '0 0 18px rgba(232,182,76,.25), inset 0 0 14px rgba(0,0,0,.55)', backgroundImage: `linear-gradient(rgba(10,18,48,.55), rgba(10,18,48,.75)), url(/textures/agora-people/${id}.jpg)`, backgroundSize: 'cover', backgroundPosition: 'center', cursor: 'pointer' });

export default function ProfilePage() {
  const params = useParams();
  const id = params?.id;
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [character, setCharacter] = useState(null);
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cloudOffline, setCloudOffline] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [friends, setFriends] = useState([]);
  const [messageNote, setMessageNote] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      let auth;
      try {
        auth = supabase.auth; // throws 'Supabase is not configured' when env vars are missing
      } catch {
        if (!cancelled) { setCloudOffline(true); setLoading(false); }
        return;
      }
      const { data: { session } } = await auth.getSession();
      if (!cancelled) setUser(session?.user || null);
      const { data: prof, error: profErr } = await supabase
        .from('agora_profiles')
        .select('*')
        .eq('user_id', id)
        .maybeSingle();
      // No profile row yet is a real empty state; a failed query is not.
      if (profErr && !cancelled) setLoadError(classifyDbError(profErr));
      // Sync the account profile: real name/avatar/bio/cover even
      // with no Agora row; Agora-set name/bio win when present.
      const { data: mainRows } = await supabase
        .from('profiles')
        .select('user_id, display_name, username, bio, avatar_url, cover_url, type, updated_at')
        .eq('user_id', id);
      const merged = mergeProfile(prof || null, mainRows || []);
      if (!cancelled) {
        setProfile(merged.display_name || merged.username ? merged : (prof || null));
        setName(prof?.display_name || merged.display_name || '');
        setBio(prof?.bio || merged.bio || '');
      }
      // Friends (canonical graph), when signed in.
      if (session?.access_token) {
        try {
          const fr = await fetch(`/api/friends/of?user_id=${encodeURIComponent(id)}`, {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          const fdata = await fr.json().catch(() => ({}));
          if (!cancelled && Array.isArray(fdata.friends)) setFriends(fdata.friends);
        } catch { /* friends section simply stays empty */ }
      }
      const { data: list } = await supabase
        .from('agora_posts')
        .select('id, title, body, category, like_count, comment_count, created_at, user_id')
        .eq('user_id', id)
        .order('created_at', { ascending: false })
        .limit(20);
      // The user's profile character (platform roster) — public by
      // design, served by the profiles API (roster id only, resolved
      // against the local roster here). Best-effort: a character that
      // fails to load simply doesn't render.
      try {
        const res = await fetch(`/api/profiles/${encodeURIComponent(id)}/character`);
        const cdata = await res.json().catch(() => ({}));
        if (!cancelled) setCharacter(getCharacterById(cdata?.characterId) || null);
      } catch { /* no character block — fine */ }
      if (!cancelled) {
        setPosts((list || []).map((p) => ({ ...p, agora_profiles: merged })));
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const isOwner = user && user.id === id;

  // Message = Omega Comms Direct (the existing P2P system), friends only.
  const openMessage = async () => {
    setMessageNote('');
    if (!user) { setMessageNote('Sign in to message.'); return; }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/friends', { headers: { Authorization: `Bearer ${session?.access_token || ''}` } });
      const data = await res.json().catch(() => ({}));
      const list = data.friends || data.accepted || [];
      const isFriend = Array.isArray(list) && list.some((f) => (f.user_id || f.id || f.friend_id) === id);
      if (!isFriend) {
        setMessageNote('Messages are for friends — add them first, and once they accept, Message opens your direct chat.');
        return;
      }
      window.location.href = `/omega-comms?tab=p2p&to=${encodeURIComponent(id)}`;
    } catch {
      setMessageNote('Could not check friendship right now. Try again.');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const err = validateProfile({ displayName: name, bio });
    if (err) { setError(err); return; }
    setSaving(true);
    const clean = {
      user_id: id,
      display_name: sanitizeText(name, LIMITS.nameMax),
      bio: sanitizeText(bio, LIMITS.bioMax),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('agora_profiles').upsert(clean);
    setSaving(false);
    if (error) { setError('Could not save your profile. Try again.'); return; }
    setProfile((p) => ({ ...(p || {}), ...clean }));
    setEditing(false);
  };

  if (loading) {
    return <main className="min-h-dvh bg-[#070d1d] p-10 text-center text-zinc-500">Loading…</main>;
  }

  if (cloudOffline) {
    return (
      <main className="min-h-dvh bg-[#070d1d] p-10 text-center text-white">
        <p className="text-zinc-400">Cloud features are offline — this page needs the database connection.</p>
        <Link href="/agora" className="mt-4 inline-block text-cyan-300 underline">Back to the feed</Link>
      </main>
    );
  }

  return (
    <main className="relative min-h-dvh bg-[#070d1d] text-white" style={wrapBg('profile-backdrop', 0.82)}>
      <Starfield />
      <div className="relative z-10 mx-auto max-w-3xl px-4 pb-24 pt-10">
        <Link href="/agora" className="text-sm text-zinc-500 underline hover:text-zinc-300">
          ← Back to the feed
        </Link>

        <section className="mt-4 rounded-3xl border border-amber-200/20 bg-[#0a1230]/60 p-6" style={wrapBg('profile-panel', 0.88)}>
          {!editing ? (
            <>
              <div className="flex items-center gap-4">
                {profile?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar_url} alt="" width={80} height={80} className="h-20 w-20 shrink-0 rounded-full object-cover ring-2 ring-amber-200/60" />
                ) : (
                  <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-3xl font-black text-amber-100 ring-2 ring-amber-200/60" style={wrapBg('avatar-fallback', 0.55)}>
                    {(displayNameOf(profile, '?') || '?').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <h1 className="truncate text-3xl font-black uppercase tracking-wide" style={letterWrap}>{displayNameOf(profile, 'Unnamed traveler')}</h1>
                  {profile?.username && <p className="text-sm text-amber-200/85">@{profile.username}</p>}
                  {profile?.business_name && <p className="text-xs text-zinc-400">{profile.business_name}</p>}
                </div>
              </div>
              {profile?.bio ? (
                <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-300">{profile.bio}</p>
              ) : (
                <p className="mt-2 text-sm text-zinc-600">No bio yet.</p>
              )}
              <div className="mt-4 flex flex-wrap items-start gap-5">
                <FollowButton targetId={id} viewerId={user?.id || null} />
                <AddFriendButton targetId={id} viewerId={user?.id || null} />
                {!isOwner && (
                  <div className="flex flex-col items-center gap-1">
                    <button type="button" onClick={openMessage} aria-label="Message this person" style={orbStyle('orb-message')}>
                      <span aria-hidden="true">✉</span>
                    </button>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-100/90">Message</span>
                  </div>
                )}
              </div>
              {messageNote && <p className="mt-3 text-sm text-amber-200/90" role="status">{messageNote}</p>}
              {friends.length > 0 && (
                <div className="mt-5 rounded-2xl border border-amber-200/15 p-4" style={wrapBg('friends-panel', 0.9)}>
                  <h2 className="text-sm font-bold uppercase tracking-widest text-amber-100/90">Friends ({friends.length})</h2>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {friends.map((f) => (
                      <Link key={f.user_id} href={`/agora/profile/${f.user_id}`} className="flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-sm hover:bg-white/10">
                        {f.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={f.avatar_url} alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
                        ) : (
                          <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-200/20 text-xs font-black">{(f.display_name || f.username || '?').slice(0, 1).toUpperCase()}</span>
                        )}
                        <span className="max-w-[10rem] truncate">{f.display_name || f.username || 'Traveler'}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {loadError && (
                <p className="mt-3 text-sm text-zinc-400" role="status">
                  {loadError === 'missing'
                    ? 'Profiles are coming soon — their table is not switched on yet.'
                    : 'This profile is unavailable right now.'}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/store/creator/${encodeURIComponent(id)}`}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15"
                >
                  View storefront
                </Link>
                {isOwner && (
                  <button
                    onClick={() => setEditing(true)}
                    className="min-h-[44px] rounded-full bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15"
                  >
                    Edit profile
                  </button>
                )}
              </div>
              {character && (
                <div className="mt-5 flex items-center gap-4 rounded-lg border border-white/10 bg-white/5 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={character.preview}
                    alt={character.name}
                    width={64}
                    height={64}
                    className="h-16 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Profile character</div>
                    <div className="truncate text-base font-bold text-white">{character.name}</div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <h1 className="text-2xl font-black">Edit profile</h1>
              <div>
                <label htmlFor="profile-name" className="mb-1 block text-sm font-medium text-zinc-300">
                  Display name
                </label>
                <input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={LIMITS.nameMax}
                  placeholder="What should people call you?"
                  className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0a1230]/70 p-3 text-white placeholder:text-zinc-600 focus:border-[#3a86ff]/60 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="profile-bio" className="mb-1 block text-sm font-medium text-zinc-300">
                  Bio
                </label>
                <textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  maxLength={LIMITS.bioMax}
                  placeholder="A line or two about you."
                  className="w-full rounded-lg border border-white/10 bg-[#0a1230]/70 p-3 text-white placeholder:text-zinc-600 focus:border-[#3a86ff]/60 focus:outline-none"
                />
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] rounded-full bg-[#3a86ff] px-6 text-sm font-semibold text-white hover:bg-[#2f6fe0] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[44px] rounded-full bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/15"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        <h2 className="mb-4 mt-8 text-lg font-semibold">
          Posts by {displayNameOf(profile, 'this traveler')} ({posts.length})
        </h2>
        {posts.length === 0 ? (
          <p className="text-sm text-zinc-500">No posts yet.</p>
        ) : (
          <div className="space-y-4">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        )}

        {/* Safari bottom-bar clearance */}
        <div aria-hidden="true" className="player-clear" />
      </div>
    </main>
  );
}
