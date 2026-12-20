'use client';
// app/agora/post/[id]/page.jsx — post detail with comments and likes.

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Starfield from '@/components/agora/Starfield';
import CommentSection from '@/components/agora/CommentSection';
import { categoryName } from '@/lib/agora/categories';
import { timeAgo, displayNameOf } from '@/lib/agora/format';
import { classifyDbError } from '@/lib/agora/social';
import { loadAuthorNames } from '@/lib/agora/authors';

export default function PostDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const [post, setPost] = useState(null);
  const [author, setAuthor] = useState(null);
  const [user, setUser] = useState(null);
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);
  const [loadError, setLoadError] = useState(null);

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
      const { data: p, error } = await supabase
        .from('agora_posts')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) { if (!cancelled) { setLoadError(classifyDbError(error)); setLoading(false); } return; }
      if (!p) { if (!cancelled) { setNotFound(true); setLoading(false); } return; }
      if (!cancelled) setPost(p);
      const { data: prof } = await supabase
        .from('agora_profiles')
        .select('display_name, bio')
        .eq('user_id', p.user_id)
        .maybeSingle();
      // Name falls back to the main Olympus profile (Dec 16).
      const names = await loadAuthorNames(supabase, [p.user_id]);
      if (!cancelled) {
        setAuthor({ ...(prof || {}), display_name: names[p.user_id]?.display_name || prof?.display_name || null });
      }
      if (session?.user && !cancelled) {
        const { data: like } = await supabase
          .from('agora_likes')
          .select('post_id')
          .eq('post_id', id)
          .eq('user_id', session.user.id)
          .maybeSingle();
        setLiked(!!like);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id]);

  const deletePost = async () => {
    if (!user || user.id !== post.user_id) return;
    if (!window.confirm('Delete this post and all its comments?')) return;
    const { error } = await supabase.from('agora_posts').delete().eq('id', id);
    if (!error) router.push('/agora');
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

  if (loadError) {
    return (
      <main className="min-h-dvh bg-[#070d1d] p-10 text-center text-white">
        <p className="text-zinc-400">{loadError === 'missing'
          ? 'The posts table is not switched on yet — try again shortly.'
          : 'This post is unavailable right now.'}</p>
        <Link href="/agora" className="mt-4 inline-block text-cyan-300 underline">Back to the feed</Link>
      </main>
    );
  }

  if (notFound || !post) {
    return (
      <main className="min-h-dvh bg-[#070d1d] p-10 text-center text-white">
        <p className="text-zinc-400">That post doesn&apos;t exist or was deleted.</p>
        <Link href="/agora" className="mt-4 inline-block text-cyan-300 underline">Back to the feed</Link>
      </main>
    );
  }

  const isOwner = user && user.id === post.user_id;

  return (
    <main className="relative min-h-dvh bg-[#070d1d] text-white">
      <Starfield />
      <div className="relative z-10 mx-auto max-w-3xl px-4 pb-24 pt-10">
        <Link href="/agora" className="text-sm text-zinc-500 underline hover:text-zinc-300">
          ← Back to the feed
        </Link>

        <article className="mt-4 rounded-xl border border-white/10 bg-[#0a1230]/60 p-6">
          <div className="mb-3 flex items-center gap-2 text-xs">
            <span className="rounded-full bg-[#3a86ff]/15 px-2.5 py-1 font-medium text-[#9dbfff]">
              {categoryName(post.category)}
            </span>
            <span className="text-zinc-500">{timeAgo(post.created_at)}</span>
          </div>
          <h1 className="mb-3 text-2xl font-black">{post.title}</h1>
          <p className="mb-4 text-sm text-zinc-500">
            by{' '}
            <Link href={`/agora/profile/${post.user_id}`} className="text-cyan-300 underline">
              {displayNameOf(author)}
            </Link>
          </p>
          <p className="whitespace-pre-wrap text-zinc-200">{post.body}</p>
          {isOwner && (
            <button
              onClick={deletePost}
              className="mt-6 min-h-[44px] rounded-full bg-white/5 px-4 text-sm text-zinc-400 underline hover:text-red-400"
            >
              Delete this post
            </button>
          )}
        </article>

        <CommentSection postId={id} initialLikeCount={post.like_count} initialLiked={liked} />

        {/* Safari bottom-bar clearance */}
        <div aria-hidden="true" className="player-clear" />
      </div>
    </main>
  );
}
