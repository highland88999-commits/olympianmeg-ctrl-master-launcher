'use client';
// app/agora/new/page.jsx — write a new post. Sign-in required.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Auth from '@/components/Auth';
import Starfield from '@/components/agora/Starfield';
import { CATEGORIES } from '@/lib/agora/categories';
import { validatePost, sanitizeText, LIMITS } from '@/lib/agora/validation';

// Composer wraps (agora-composer-graphics package): art lands at
// public/textures/agora-composer/<id>.jpg; gradient alone renders the
// old flat colours until it does, so missing art never breaks the page.
const wrapBg = (id, a = 0.86) => ({
  backgroundImage: `linear-gradient(rgba(7,13,29,${a}), rgba(7,13,29,${a})), url(/textures/agora-composer/${id}.jpg)`,
  backgroundSize: 'cover', backgroundPosition: 'center',
});
const letterWrap = {
  backgroundImage: 'linear-gradient(180deg,#ffe9b0,#e8b64c 55%,#9a6a1e), url(/textures/agora-composer/letter-wrap.jpg)',
  backgroundSize: 'cover', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
};
const orb = (id) => ({
  width: 76, height: 76, borderRadius: '50%', display: 'flex', flexDirection: 'column',
  alignItems: 'center', justifyContent: 'center', gap: 2, fontSize: 11, fontWeight: 800,
  letterSpacing: '0.08em', color: '#ffe9b0', border: '1px solid rgba(255,215,130,.55)',
  boxShadow: '0 0 18px rgba(232,182,76,.25), inset 0 0 14px rgba(0,0,0,.55)',
  backgroundImage: `linear-gradient(rgba(10,18,48,.55), rgba(10,18,48,.75)), url(/textures/agora-composer/${id}.jpg)`,
  backgroundSize: 'cover', backgroundPosition: 'center', cursor: 'pointer',
});

export default function NewPost() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [cloudOffline, setCloudOffline] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let auth;
    try {
      auth = supabase.auth; // throws 'Supabase is not configured' when env vars are missing
    } catch {
      setCloudOffline(true);
      setChecking(false);
      return;
    }
    auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
      setChecking(false);
    });
    const { data: sub } = auth.onAuthStateChange((_e, s) => {
      setUser(s?.user || null);
      setChecking(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const err = validatePost({ title, body, category });
    if (err) { setError(err); return; }
    setSaving(true);
    const { data, error } = await supabase
      .from('agora_posts')
      .insert({
        user_id: user.id,
        title: sanitizeText(title, LIMITS.titleMax),
        body: sanitizeText(body, LIMITS.bodyMax),
        category,
      })
      .select('id')
      .single();
    setSaving(false);
    if (error) { setError('Could not publish your post. Try again.'); return; }
    router.push(`/agora/post/${data.id}`);
  };

  if (cloudOffline) {
    return (
      <main className="relative min-h-dvh bg-[#070d1d] text-white" style={wrapBg('composer-backdrop', 0.82)}>
        <Starfield />
        <div className="relative z-10 mx-auto max-w-md px-4 pb-24 pt-16 text-center">
          <h1 className="mb-2 text-3xl font-black uppercase tracking-wide" style={letterWrap}>New post</h1>
          <p className="mb-6 text-sm text-zinc-400">
            Cloud features are offline — this page needs the database connection.
            Sign-in and publishing are unavailable until it&apos;s back.
          </p>
          <Link href="/agora" className="text-sm text-zinc-500 underline">
            Back to the feed
          </Link>
          <div aria-hidden="true" className="player-clear" />
        </div>
      </main>
    );
  }

  if (checking) {
    return (
      <main className="min-h-dvh bg-[#070d1d] p-10 text-center text-zinc-500">Loading…</main>
    );
  }

  if (!user) {
    return (
      <main className="relative min-h-dvh bg-[#070d1d] text-white" style={wrapBg('composer-backdrop', 0.82)}>
        <Starfield />
        <div className="relative z-10 mx-auto max-w-md px-4 pb-24 pt-16">
          <h1 className="mb-2 text-3xl font-black uppercase tracking-wide" style={letterWrap}>Sign in to post</h1>
          <p className="mb-6 text-sm text-zinc-400">
            You need an account to write in the Agora. Reading is free for everyone.
          </p>
          <Auth onLogin={() => {}} />
          <Link href="/agora" className="mt-6 inline-block text-sm text-zinc-500 underline">
            Back to the feed
          </Link>
          <div aria-hidden="true" className="player-clear" />
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-dvh bg-[#070d1d] text-white" style={wrapBg('composer-backdrop', 0.82)}>
      <Starfield />
      <div className="relative z-10 mx-auto max-w-2xl px-4 pb-24 pt-10">
        <h1 className="mb-6 text-3xl font-black uppercase tracking-wide" style={letterWrap}>New post</h1>
        <form onSubmit={submit} className="space-y-4 rounded-3xl border border-amber-200/20 p-5" style={wrapBg('composer-panel', 0.88)}>
          <div>
            <label htmlFor="post-title" className="mb-1 block text-sm font-medium text-zinc-300">
              Title
            </label>
            <input
              id="post-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={LIMITS.titleMax}
              placeholder="Give it a clear title"
              className="min-h-[44px] w-full rounded-lg border border-amber-200/25 bg-[#0a1230]/70 p-3 text-white placeholder:text-zinc-500 focus:border-amber-300/70 focus:outline-none" style={wrapBg('field-title', 0.9)}
            />
          </div>
          <div>
            <label htmlFor="post-category" className="mb-1 block text-sm font-medium text-zinc-300">
              Category
            </label>
            <select
              id="post-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-amber-200/25 bg-[#0a1230]/70 p-3 text-white focus:border-amber-300/70 focus:outline-none" style={wrapBg('field-category', 0.9)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="post-body" className="mb-1 block text-sm font-medium text-zinc-300">
              What do you want to say?
            </label>
            <textarea
              id="post-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={8}
              maxLength={LIMITS.bodyMax}
              placeholder="Write your post…"
              className="w-full rounded-lg border border-amber-200/25 bg-[#0a1230]/70 p-3 text-white placeholder:text-zinc-500 focus:border-amber-300/70 focus:outline-none" style={wrapBg('field-body', 0.92)}
            />
            <p className="mt-1 text-right text-xs text-zinc-600">{body.trim().length}/{LIMITS.bodyMax}</p>
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div className="flex items-start gap-6 pt-1">
            <div className="flex flex-col items-center gap-1">
              <button type="submit" disabled={saving} aria-label="Publish post"
                className="disabled:opacity-50" style={orb('orb-publish')}>
                <span aria-hidden="true" style={{ fontSize: 20 }}>✦</span>
              </button>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-100/90">
                {saving ? 'Publishing…' : 'Publish'}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Link href="/agora" aria-label="Cancel and return to the feed" style={orb('orb-cancel')}>
                <span aria-hidden="true" style={{ fontSize: 20 }}>✕</span>
              </Link>
              <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-300">Cancel</span>
            </div>
          </div>
        </form>
        <div aria-hidden="true" className="player-clear" />
      </div>
    </main>
  );
}
