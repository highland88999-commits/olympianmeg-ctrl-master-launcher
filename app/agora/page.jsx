'use client';
// app/agora/page.jsx — AGORA feed: the community town square.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';
import Starfield from '@/components/agora/Starfield';
import CategoryTabs from '@/components/agora/CategoryTabs';
import PostCard from '@/components/agora/PostCard';
import AphroIcon from '@/components/aphrodite/icons';
import { AphroVideoBg, aphroPanel } from '@/components/aphrodite/ambience';
import { PAGE_SIZE, pageOffset } from '@/lib/agora/format';
import { classifyDbError, followingIdsFromRows } from '@/lib/agora/social';
import { loadAuthorNames } from '@/lib/agora/authors';
import { timeOfDay01, getDayNightPlace, requestDayNightPlace, dayNightFor } from '@/lib/day-night';
import { AGORA_SEED, AGORA_WORLD_NAME } from '@/lib/agora/world';

// THE MARKET — the 3D market city (Merlin, Nov 15, 2026). Agora
// was a 2D feed with no 3D scene at all, so the market is built
// fresh as a stage above the feed: cobbled square, stoa, temple,
// stalls, crowd, Meltemi breeze, day/night on the shared law.
// The feed below is untouched — same posts, same mechanics.
// R3F scene loads client-side only (WebGL).
const AgoraScene = dynamic(() => import('@/components/agora/AgoraScene'), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f2c879', letterSpacing: 3, fontSize: 12 }}>
      BUILDING THE MARKET…
    </div>
  ),
});

// Same clock helpers the other surface pages use (t: 0..1 of a day).
function timeLabel(t) {
  const h = Math.floor((((t % 1) + 1) % 1) * 24);
  if (h >= 5 && h < 8) return 'DAWN';
  if (h >= 8 && h < 17) return 'DAY';
  if (h >= 17 && h < 20) return 'DUSK';
  return 'NIGHT';
}
function timeString(t) {
  const mins = Math.floor((((t % 1) + 1) % 1) * 24 * 60);
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}

// APHRODITE treatment: ambient video town-square backdrop (Video→Still→Off,
// persisted), art-framed header, icon buttons, skeleton loading state.
function LoadingSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading posts" role="status">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-rose-500/15 p-5"
          style={aphroPanel({ backgroundColor: 'rgba(20,6,14,0.55)' })}
        >
          <div className="mb-3 h-3 w-24 rounded-full bg-rose-400/20" />
          <div className="mb-2 h-5 w-3/4 rounded bg-white/10" />
          <div className="h-3 w-full rounded bg-white/5" />
          <div className="mt-2 h-3 w-5/6 rounded bg-white/5" />
        </div>
      ))}
      <p className="pt-2 text-center text-xs uppercase tracking-[0.3em] text-rose-300/60">
        Gathering voices…
      </p>
    </div>
  );
}

// Circle orb + label under it — the control shape under a game screen.
function MarketOrb({ label, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-label={label}
      className="flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center gap-1 rounded-full px-1 transition-shadow active:shadow-[0_0_18px_rgba(251,191,36,0.9)]">
      <span aria-hidden="true" className="block h-11 w-11 rounded-full border-2"
        style={{ borderColor: active ? '#fbbf24' : 'rgba(251,191,36,0.45)', background: active ? 'rgba(251,191,36,0.9)' : 'rgba(251,191,36,0.08)' }} />
      <span className={`text-[10px] font-semibold uppercase tracking-wide ${active ? 'text-amber-300' : 'text-zinc-400'}`}>{label}</span>
    </button>
  );
}

export default function AgoraFeed() {
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [cloudOffline, setCloudOffline] = useState(false);
  const [feedError, setFeedError] = useState(null); // null | 'missing' | 'error'
  const [scope, setScope] = useState('all'); // all | following
  const [followNote, setFollowNote] = useState('');

  // THE MARKET — day/night + walk mode for the 3D stage above
  // the feed. The clock runs on REAL time by default (the shared
  // law's timeOfDay01 for the walker's place, refreshed every
  // 10 s). The slider and presets take it manual; REAL TIME
  // hands it back. Same pattern as Mars 2.
  const marketInputRef = useRef({ keys: { fwd: false, back: false, left: false, right: false, up: false, down: false } });
  const [marketTime, setMarketTime] = useState(0.32);
  const [marketLiveTime, setMarketLiveTime] = useState(true);
  const marketLiveTimeRef = useRef(true);
  const [marketMode, setMarketMode] = useState('orbit'); // orbit | walk
  const setManualMarketTime = (t) => {
    marketLiveTimeRef.current = false;
    setMarketLiveTime(false);
    setMarketTime(t);
  };
  const resumeMarketLiveTime = () => {
    marketLiveTimeRef.current = true;
    setMarketLiveTime(true);
  };

  useEffect(() => {
    requestDayNightPlace();
    if (!marketLiveTime) return undefined;
    const applyRealTime = () => {
      try {
        const place = getDayNightPlace();
        setMarketTime(timeOfDay01(Date.now(), place.lat, place.lon));
      } catch {}
    };
    applyRealTime();
    const id = setInterval(applyRealTime, 10000);
    return () => clearInterval(id);
  }, [marketLiveTime]);

  const marketClock = (() => {
    try {
      const place = getDayNightPlace();
      return dayNightFor(Date.now(), place.lat, place.lon).clock;
    } catch {
      return '';
    }
  })();

  useEffect(() => {
    let auth;
    try {
      auth = supabase.auth; // throws 'Supabase is not configured' when env vars are missing
    } catch {
      setCloudOffline(true);
      setLoading(false);
      return;
    }
    auth.getSession().then(({ data: { session } }) => setUser(session?.user || null));
    const { data: sub } = auth.onAuthStateChange((_e, s) => setUser(s?.user || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const load = useCallback(async (cat, pg, append, scp, viewerId) => {
    setLoading(true);
    try {
      let authorIds = null;
      if (scp === 'following') {
        if (!viewerId) { setFollowNote('Sign in to see posts from people you follow.'); setPosts([]); setHasMore(false); setLoading(false); return; }
        const { data: rows, error: followErr } = await supabase
          .from('agora_follows').select('following_id').eq('follower_id', viewerId);
        if (followErr) {
          setFollowNote(classifyDbError(followErr) === 'missing'
            ? 'Following is coming soon — the follow table is not switched on yet.'
            : 'Your following list is unavailable right now.');
          setPosts([]); setHasMore(false); setLoading(false); return;
        }
        authorIds = followingIdsFromRows(rows);
        setFollowNote(authorIds.length ? '' : 'You are not following anyone yet — visit People to find travelers.');
        if (!authorIds.length) { setPosts([]); setHasMore(false); setLoading(false); return; }
      } else setFollowNote('');
      let query = supabase
        .from('agora_posts')
        .select('id, title, body, category, like_count, comment_count, created_at, user_id')
        .order('created_at', { ascending: false })
        .range(pageOffset(pg), pageOffset(pg) + PAGE_SIZE);
      if (cat !== 'all') query = query.eq('category', cat);
      if (authorIds) query = query.in('user_id', authorIds);
      const { data, error } = await query;
      if (error) {
        // A failed query is NOT an empty square: missing table = staged
        // SQL not run yet; anything else = unavailable right now.
        setFeedError(classifyDbError(error));
        setPosts((prev) => (append ? prev : []));
        setHasMore(false); setLoading(false); return;
      }
      setFeedError(null);
      const raw = data || [];
      const list = raw.slice(0, PAGE_SIZE);
      // Batch-load author display names.
      // Author names resolve Agora profile -> main Olympus
      // profile -> handle (lib/agora/authors.js), so a poster
      // with no Agora profile row still reads by their real
      // profile name, never "Someone".
      const nameMap = await loadAuthorNames(supabase, list.map((p) => p.user_id));
      const enriched = list.map((p) => ({ ...p, agora_profiles: nameMap[p.user_id] || null }));
      setPosts((prev) => (append ? [...prev, ...enriched] : enriched));
      setHasMore(raw.length > PAGE_SIZE);
    } catch {
      // Database unreachable (missing env vars or network down): degrade honestly.
      setCloudOffline(true);
      setPosts((prev) => (append ? prev : []));
      setHasMore(false);
    }
    setLoading(false);
  }, []);

  const viewerId = user?.id || null;
  useEffect(() => {
    if (cloudOffline) { setLoading(false); return; }
    setPage(1);
    load(category, 1, false, scope, viewerId);
  }, [category, scope, viewerId, load, cloudOffline]);

  const showMore = () => {
    const next = page + 1;
    setPage(next);
    load(category, next, true, scope, viewerId);
  };

  return (
    <main className="relative min-h-dvh bg-black text-white">
      <AphroVideoBg
        video="/images/aphrodite/agora-loop.mp4"
        still="/images/aphrodite/agora-still.jpg"
        storageKey="agora-bg"
        opacity={0.4}
      />
      <Starfield />
      {/* THE MARKET — the 3D market city above the feed. Orbit to
          look around, Walk to stroll the square. */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-6">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300">Agora · {AGORA_WORLD_NAME}</p>
            <h2 className="mt-1 text-xl font-black text-white">The Market</h2>
            <p className="mt-1 text-sm text-zinc-400">
              The square itself — stalls, stoa, temple, and the crowd. Walk it, then read the voices below.
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-black" style={{ height: 'min(52dvh, 560px)', minHeight: 300 }}>
          <AgoraScene
            worldKey={AGORA_SEED}
            timeOfDay={marketTime}
            mode={marketMode}
            inputRef={marketInputRef}
          />
        </div>
        {/* Two deliberate rows (Dec 16): time slider + readout,
            then the orbs in one scrollable row. The right gutter
            keeps both rows clear of the fixed VIDEO orb
            (56px at right-12) on phones — nothing overlaps it. */}
        <div className="mt-3 space-y-2 pr-[72px] sm:pr-0">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-xs uppercase tracking-[0.2em] text-zinc-500">Time</span>
            <input
              type="range" min="0" max="1000" value={Math.round(marketTime * 1000)}
              onChange={(e) => setManualMarketTime(Number(e.target.value) / 1000)}
              aria-label="Time of day in the market"
              className="min-w-0 flex-1 accent-amber-400 sm:max-w-44"
            />
            <span className="shrink-0 text-xs font-semibold tabular-nums text-white">
              {timeString(marketTime)} · {timeLabel(marketTime)}{marketLiveTime ? ' · LIVE' : ' · MANUAL'}{marketClock ? ` · ${marketClock}` : ''}
            </span>
          </div>
          <div className="flex items-start gap-2 overflow-x-auto pb-1">
            {[['Dawn', 0.26], ['Day', 0.5], ['Dusk', 0.72], ['Night', 0.95]].map(([label, t]) => (
              <MarketOrb key={label} label={label} active={!marketLiveTime && Math.abs(marketTime - t) < 0.01} onClick={() => setManualMarketTime(t)} />
            ))}
            <MarketOrb label="REAL TIME" active={marketLiveTime} onClick={resumeMarketLiveTime} />
            <MarketOrb label="WALK" active={marketMode === 'walk'} onClick={() => setMarketMode('walk')} />
            <MarketOrb label="ORBIT" active={marketMode === 'orbit'} onClick={() => setMarketMode('orbit')} />
          </div>
        </div>
      </div>
      <div className="relative z-10 mx-auto max-w-3xl pb-24 pl-4 pr-[76px] pt-10 sm:px-4">
        {/* Header art: town-square banner in a rose-gold frame */}
        <header className="mb-6 overflow-hidden rounded-2xl border border-rose-400/25 shadow-[0_0_40px_rgba(244,114,182,0.12)]">
          <div className="relative">
            <img
              src="/images/aphrodite/agora-bg.webp"
              alt=""
              aria-hidden="true"
              className="h-36 w-full object-cover sm:h-44"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose-300">Agora</p>
              <h1 className="mt-1 text-3xl font-black text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                The Town Square
              </h1>
              <p className="mt-2 text-sm text-zinc-300">
                Conversations from across the multiverse. Read everything — sign in to join in.
              </p>
            </div>
          </div>
        </header>

        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <CategoryTabs active={category} onChange={setCategory} />
          </div>
          {user ? (
            <Link
              href="/agora/new"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-rose-400 px-5 py-2.5 text-sm font-semibold text-black hover:bg-rose-300"
            >
              <AphroIcon name="plus" size={16} /> New post
            </Link>
          ) : (
            <Link
              href="/agora/new"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/15"
            >
              <AphroIcon name="user" size={16} /> Sign in to post
            </Link>
          )}
        </div>

        <div className="mb-4 flex items-center gap-3">
          <Link
            href="/agora/people"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/15"
          >
            <AphroIcon name="user" size={16} /> People
          </Link>
          {user && (
            <Link
              href={`/agora/profile/${user.id}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/15"
            >
              <AphroIcon name="user" size={16} /> My profile
            </Link>
          )}
        </div>

        <div className="mb-4 flex items-center gap-2" role="group" aria-label="Feed scope">
          <MarketOrb label="Everyone" active={scope === 'all'} onClick={() => setScope('all')} />
          <MarketOrb label="Following" active={scope === 'following'} onClick={() => setScope('following')} />
          {followNote && <p className="min-w-0 flex-1 text-sm text-zinc-400" role="status">{followNote}</p>}
        </div>

        {cloudOffline ? (
          <div className="rounded-xl border border-white/10 bg-black/50 p-10 text-center">
            <p className="text-zinc-400">Cloud features are offline — this page needs the database connection.</p>
            <p className="mt-2 text-sm text-zinc-600">The feed will load once the database is connected.</p>
          </div>
        ) : feedError ? (
          <div className="rounded-xl border border-white/10 bg-black/50 p-10 text-center">
            <p className="text-zinc-400">{feedError === 'missing'
              ? 'The town square is coming soon — its tables are not switched on yet.'
              : 'The feed is unavailable right now. Try again in a moment.'}</p>
          </div>
        ) : posts.length === 0 && !loading ? (
          <div className="rounded-xl border border-white/10 bg-black/50 p-10 text-center">
            <p className="text-zinc-400">{scope === 'following' ? 'No posts from people you follow yet.' : 'Nothing here yet. Be the first to start a conversation.'}</p>
            {user && (
              <Link href="/agora/new" className="mt-4 inline-flex items-center gap-2 text-rose-300 underline hover:text-rose-200">
                <AphroIcon name="pen" size={15} /> Write the first post
              </Link>
            )}
          </div>
        ) : posts.length === 0 ? (
          <LoadingSkeleton />
        ) : (
          <div className="space-y-4">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        )}

        {loading && posts.length > 0 && (
          <p className="mt-6 text-center text-xs uppercase tracking-[0.3em] text-rose-300/60">Gathering more…</p>
        )}

        {hasMore && !loading && (
          <div className="mt-6 text-center">
            <button
              onClick={showMore}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/15"
            >
              <AphroIcon name="chevron-down" size={16} /> Show more
            </button>
          </div>
        )}

        <footer className="mt-12 border-t border-white/10 pt-4 text-xs text-zinc-600">
          <Link href="/" className="inline-flex items-center gap-2 underline hover:text-zinc-400">
            <AphroIcon name="arrow-left" size={14} /> Back to the launcher
          </Link>
        </footer>

        {/* Safari bottom-bar clearance: keeps last content above the browser bar */}
        <div aria-hidden="true" className="player-clear" />
      </div>
    </main>
  );
}
