// tests/agora-social.test.mjs — AGORA social platform headless tests.
// Run: node tests/agora-social.test.mjs
// Pure logic + staged-SQL safety + source honesty checks. No network.
import { readFileSync } from 'node:fs';
import {
  isMissingTableError,
  classifyDbError,
  followButtonState,
  applyFollowToggle,
  followingIdsFromRows,
  nextLikeState,
} from '../lib/agora/social.js';

let passed = 0; let failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}
const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// --- missing-table detection (staged SQL not run yet) ---
t('42P01 is missing table', isMissingTableError({ code: '42P01', message: 'relation "public.agora_follows" does not exist' }));
t('PGRST205 is missing table', isMissingTableError({ code: 'PGRST205', message: "Could not find the table 'public.agora_follows' in the schema cache" }));
t('message-only missing table', isMissingTableError(new Error('relation agora_posts does not exist')));
t('RLS error is not missing', !isMissingTableError({ code: '42501', message: 'permission denied' }));
t('null error is not missing', !isMissingTableError(null));
t('classify: missing vs error vs none',
  classifyDbError({ code: '42P01' }) === 'missing'
  && classifyDbError({ code: '42501' }) === 'error'
  && classifyDbError(null) === null);

// --- follow button states: honesty matrix ---
t('self cannot follow self', followButtonState({ viewerId: 'a', targetId: 'a', following: false, backendReady: true }) === 'self');
t('missing backend is offline, even signed in', followButtonState({ viewerId: 'a', targetId: 'b', following: false, backendReady: false }) === 'offline');
t('signed out is sign-in', followButtonState({ viewerId: null, targetId: 'b', following: false, backendReady: true }) === 'sign-in');
t('unknown follow state loads, never guesses', followButtonState({ viewerId: 'a', targetId: 'b', following: null, backendReady: true }) === 'loading');
t('not following -> follow', followButtonState({ viewerId: 'a', targetId: 'b', following: false, backendReady: true }) === 'follow');
t('following -> following', followButtonState({ viewerId: 'a', targetId: 'b', following: true, backendReady: true }) === 'following');

// --- counts ---
t('follow increments followers', applyFollowToggle({ followers: 3, following: 9 }, true).followers === 4);
t('unfollow decrements, floored at zero', applyFollowToggle({ followers: 0, following: 0 }, false).followers === 0);
t('counts survive junk input', applyFollowToggle(null, true).followers === 1);
t('following ids dedupe + drop junk',
  JSON.stringify(followingIdsFromRows([{ following_id: 'x' }, { following_id: 'x' }, { following_id: 'y' }, {}, null])) === '["x","y"]');
t('like toggle moves count once each way',
  nextLikeState({ liked: false, likeCount: 2 }).likeCount === 3
  && nextLikeState({ liked: true, likeCount: 0 }).likeCount === 0);

// --- staged SQL safety ---
const sql = src('../supabase/agora-follows.sql');
t('follows SQL is staged + flagged not run', /STAGED, NOT RUN/.test(sql));
t('follows table keyed to auth.users', sql.includes('references auth.users(id)'));
t('no self-follow constraint', sql.includes('follower_id <> following_id'));
t('RLS enabled', sql.includes('alter table public.agora_follows enable row level security'));
t('writes are follower-scoped only',
  (sql.match(/auth\.uid\(\) = follower_id/g) || []).length >= 2
  && !/for (insert|delete)[\s\S]*?using\s*\(\s*true\s*\)/i.test(sql));
t('idempotent (drop policy if exists covers creates)',
  (sql.match(/drop policy if exists/g) || []).length >= (sql.match(/create policy/g) || []).length);

// --- source honesty: no fake data, errors never render as empty ---
const feed = src('../app/agora/page.jsx');
t('feed checks query error (not fake-empty)', feed.includes('classifyDbError(error)') && feed.includes('feedError'));
t('feed has following scope wired to agora_follows', feed.includes("from('agora_follows')") && feed.includes('The follow table is not switched on yet — try again shortly.'));
t('feed market controls are circle orbs', feed.includes('MarketOrb') && feed.includes('rounded-full'));
const follow = src('../components/agora/FollowButton.jsx');
t('follow button says offline when table missing', follow.includes('FOLLOW · OFFLINE') && follow.includes('Follow — offline') && follow.includes('isMissingTableError'));
t('follow button is a circle orb with press-glow', follow.includes('rounded-full') && follow.includes('active:shadow'));
const comments = src('../components/agora/CommentSection.jsx');
t('like toggle guards double-tap + surfaces errors', comments.includes('likeBusy') && comments.includes('Could not save your like'));
t('comments error is not an empty list', comments.includes('commentsError'));
for (const [name, s] of [['feed', feed], ['follow', follow], ['comments', comments]]) {
  t(`${name}: no fake/seed posts`, !/seedPost|fakePost|mockPost|samplePost/i.test(s));
}

console.log(`\nagora-social: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
