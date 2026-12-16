'use client';
// components/agora/FollowButton.jsx — follow/unfollow a traveler.
//
// Backend: public.agora_follows (supabase/agora-follows.sql, staged).
// Until that SQL runs, the table is missing and this control says
// "coming soon" plainly — it never fakes a follow or a count.
// House laws: plain circle orb, press-glow while pressed, 44px target,
// label under the orb so nothing overlaps at 390px.

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  isMissingTableError,
  followButtonState,
  applyFollowToggle,
} from '@/lib/agora/social';

export default function FollowButton({ targetId, viewerId, compact = false }) {
  const [backendReady, setBackendReady] = useState(null); // null=unknown
  const [following, setFollowing] = useState(null);
  const [counts, setCounts] = useState(null); // { followers, following }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!targetId) return;
    try {
      const [followersRes, followingRes] = await Promise.all([
        supabase.from('agora_follows').select('follower_id', { count: 'exact', head: true })
          .eq('following_id', targetId),
        supabase.from('agora_follows').select('following_id', { count: 'exact', head: true })
          .eq('follower_id', targetId),
      ]);
      const err = followersRes.error || followingRes.error;
      if (err) {
        if (isMissingTableError(err)) { setBackendReady(false); return; }
        setError('Follow counts are unavailable right now.');
        return;
      }
      setBackendReady(true);
      setCounts({ followers: followersRes.count || 0, following: followingRes.count || 0 });
      if (viewerId && viewerId !== targetId) {
        const { data, error: ownErr } = await supabase
          .from('agora_follows')
          .select('follower_id')
          .eq('follower_id', viewerId)
          .eq('following_id', targetId)
          .maybeSingle();
        if (!ownErr) setFollowing(!!data);
      } else {
        setFollowing(false);
      }
    } catch {
      // Database unreachable: honest unavailability, not a fake zero.
      setError('Follow counts are unavailable right now.');
    }
  }, [targetId, viewerId]);

  useEffect(() => { load(); }, [load]);

  const state = followButtonState({
    viewerId, targetId, following, backendReady: backendReady !== false,
  });

  const toggle = async () => {
    if (busy || (state !== 'follow' && state !== 'following')) return;
    setBusy(true);
    setError('');
    const nowFollowing = state === 'follow';
    const { error: writeErr } = nowFollowing
      ? await supabase.from('agora_follows')
        .insert({ follower_id: viewerId, following_id: targetId })
      : await supabase.from('agora_follows')
        .delete().eq('follower_id', viewerId).eq('following_id', targetId);
    setBusy(false);
    if (writeErr) {
      if (isMissingTableError(writeErr)) { setBackendReady(false); return; }
      setError(nowFollowing ? 'Could not follow. Try again.' : 'Could not unfollow. Try again.');
      return;
    }
    setFollowing(nowFollowing);
    setCounts((c) => (c ? applyFollowToggle(c, nowFollowing) : c));
  };

  const label = {
    self: 'YOU',
    'sign-in': 'SIGN IN TO FOLLOW',
    'coming-soon': 'FOLLOW · COMING SOON',
    loading: '…',
    follow: 'FOLLOW',
    following: 'FOLLOWING',
  }[state];
  const lit = state === 'following';
  const disabled = busy || state === 'self' || state === 'sign-in'
    || state === 'coming-soon' || state === 'loading';

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={disabled}
          aria-pressed={lit}
          aria-label={state === 'coming-soon' ? 'Follow — coming soon' : label}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-shadow active:shadow-[0_0_18px_rgba(244,114,182,0.9)] disabled:opacity-60"
        >
          <span
            aria-hidden="true"
            className="block h-11 w-11 rounded-full border-2 text-center text-base leading-[42px]"
            style={{
              borderColor: lit ? '#f472b6' : 'rgba(244,114,182,0.55)',
              background: lit ? 'rgba(244,114,182,0.9)' : 'rgba(244,114,182,0.10)',
              color: lit ? '#000' : '#f9a8d4',
            }}
          >
            {lit ? '♥' : '+'}
          </span>
        </button>
        <span className="min-w-0">
          <span className="block text-xs font-semibold tracking-wide text-zinc-200">{label}</span>
          {counts && backendReady && (
            <span className="block text-xs text-zinc-500">
              {counts.followers} {counts.followers === 1 ? 'follower' : 'followers'}
              {' · '}{counts.following} following
            </span>
          )}
          {backendReady === false && !compact && (
            <span className="block text-xs text-zinc-500">
              Following arrives once the follow table is switched on.
            </span>
          )}
        </span>
      </div>
      {error && <p className="text-xs text-red-400" role="status">{error}</p>}
    </div>
  );
}
