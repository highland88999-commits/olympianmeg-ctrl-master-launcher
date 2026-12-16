'use client';
// components/agora/CommentSection.jsx
// Comments list + add-comment form + like toggle for a post.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { validateComment, sanitizeText, LIMITS } from '@/lib/agora/validation';
import { timeAgo, displayNameOf } from '@/lib/agora/format';
import { classifyDbError, nextLikeState } from '@/lib/agora/social';

export default function CommentSection({ postId, initialLikeCount, initialLiked }) {
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState('');
  const [user, setUser] = useState(null);
  const [liked, setLiked] = useState(!!initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount || 0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [likeBusy, setLikeBusy] = useState(false);
  const [commentsError, setCommentsError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!cancelled) setUser(session?.user || null);
        const { data, error: commentsErr } = await supabase
          .from('agora_comments')
          .select('id, body, created_at, user_id')
          .eq('post_id', postId)
          .order('created_at', { ascending: true });
        if (commentsErr) {
          if (!cancelled) { setCommentsError(classifyDbError(commentsErr)); setLoading(false); }
          return;
        }
        const list = data || [];
        // Batch-load display names for the comment authors.
        const ids = [...new Set(list.map((c) => c.user_id))];
        let nameMap = {};
        if (ids.length) {
          const { data: profiles } = await supabase
            .from('agora_profiles')
            .select('user_id, display_name')
            .in('user_id', ids);
          for (const p of profiles || []) nameMap[p.user_id] = p;
        }
        if (!cancelled) {
          setComments(list.map((c) => ({ ...c, agora_profiles: nameMap[c.user_id] || null })));
          setLoading(false);
        }
      } catch (e) {
        // Cloud unreachable or unconfigured: show an honest message instead of a crash.
        if (!cancelled) {
          setLoading(false);
          setError('Comments are unavailable right now — the database connection is offline.');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [postId]);

  const addComment = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) { setError('Sign in to join the conversation.'); return; }
    const err = validateComment({ body });
    if (err) { setError(err); return; }
    const clean = sanitizeText(body, LIMITS.commentMax);
    const { data, error } = await supabase
      .from('agora_comments')
      .insert({ post_id: postId, user_id: user.id, body: clean })
      .select('id, body, created_at, user_id')
      .single();
    if (error) { setError(classifyDbError(error) === 'missing' ? 'Comments are coming soon — their table is not switched on yet.' : 'Could not post your comment. Try again.'); return; }
    // Attach our own display name so the new comment does not render as
    // a stranger until reload.
    let mine = null;
    try {
      const { data: prof } = await supabase.from('agora_profiles')
        .select('user_id, display_name').eq('user_id', user.id).maybeSingle();
      mine = prof || null;
    } catch { /* name lookup is best-effort */ }
    setComments((c) => [...c, { ...data, agora_profiles: mine }]);
    setBody('');
  };

  const deleteComment = async (id, ownerId) => {
    if (!user || user.id !== ownerId) return;
    if (!window.confirm('Delete this comment?')) return;
    const { error } = await supabase.from('agora_comments').delete().eq('id', id);
    if (!error) setComments((c) => c.filter((x) => x.id !== id));
  };

  const toggleLike = async () => {
    if (!user) { setError('Sign in to like posts.'); return; }
    if (likeBusy) return; // double-tap must not double-write
    setError('');
    setLikeBusy(true);
    const { error } = liked
      ? await supabase.from('agora_likes').delete()
        .eq('post_id', postId).eq('user_id', user.id)
      : await supabase.from('agora_likes')
        .insert({ post_id: postId, user_id: user.id });
    setLikeBusy(false);
    if (error) {
      setError(classifyDbError(error) === 'missing'
        ? 'Likes are coming soon — their table is not switched on yet.'
        : 'Could not save your like. Try again.');
      return;
    }
    const next = nextLikeState({ liked, likeCount });
    setLiked(next.liked);
    setLikeCount(next.likeCount);
  };

  return (
    <div className="mt-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleLike}
          disabled={likeBusy}
          aria-pressed={liked}
          aria-label={liked ? 'Unlike this post' : 'Like this post'}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-shadow active:shadow-[0_0_18px_rgba(58,134,255,0.9)] disabled:opacity-60"
        >
          <span aria-hidden="true" className="block h-11 w-11 rounded-full border-2 text-center text-base leading-[42px]"
            style={{ borderColor: liked ? '#3a86ff' : 'rgba(58,134,255,0.5)', background: liked ? 'rgba(58,134,255,0.9)' : 'rgba(58,134,255,0.08)', color: liked ? '#fff' : '#9dbfff' }}>
            {liked ? '♥' : '♡'}
          </span>
        </button>
        <span className="text-sm font-semibold text-zinc-200">
          {liked ? 'Liked' : 'Like'} · {likeCount}
        </span>
      </div>

      <h2 className="mt-8 mb-4 text-lg font-semibold text-white">
        Comments ({comments.length})
      </h2>

      {commentsError ? (
        <p className="text-sm text-zinc-400" role="status">{commentsError === 'missing'
          ? 'Comments are coming soon — their table is not switched on yet.'
          : 'Comments are unavailable right now.'}</p>
      ) : loading ? (
        <p className="text-sm text-zinc-500">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-zinc-500">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="rounded-lg border border-white/10 bg-[#0a1230]/50 p-4">
              <div className="mb-1 flex items-center justify-between text-xs text-zinc-500">
                <span>
                  {c.user_id ? (
                    <Link href={`/agora/profile/${c.user_id}`} className="font-medium text-rose-200 underline decoration-rose-300/40 underline-offset-2 hover:text-white">
                      {displayNameOf(c.agora_profiles)}
                    </Link>
                  ) : (
                    displayNameOf(c.agora_profiles)
                  )}{' '}
                  · {timeAgo(c.created_at)}
                </span>
                {user && user.id === c.user_id && (
                  <button
                    onClick={() => deleteComment(c.id, c.user_id)}
                    className="min-h-[44px] px-2 text-zinc-500 underline hover:text-red-400"
                  >
                    Delete
                  </button>
                )}
              </div>
              <p className="whitespace-pre-wrap text-sm text-zinc-200">{c.body}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={addComment} className="mt-4">
        <label htmlFor="agora-comment" className="mb-2 block text-sm font-medium text-zinc-300">
          Add a comment
        </label>
        <textarea
          id="agora-comment"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          maxLength={LIMITS.commentMax}
          placeholder={user ? 'Share your thoughts…' : 'Sign in to join the conversation.'}
          className="w-full rounded-lg border border-white/10 bg-[#0a1230]/70 p-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#3a86ff]/60 focus:outline-none"
        />
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          className="mt-2 min-h-[44px] rounded-full bg-[#3a86ff] px-5 text-sm font-semibold text-white hover:bg-[#2f6fe0]"
        >
          Post comment
        </button>
      </form>
    </div>
  );
}
