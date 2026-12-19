'use client';

// AuthPortalPanel — the page function behind the Concourse
// sign-in portal (Merlin, Dec 19, 2026). The portal card looks
// like the portal videos; clicking it plays NO video — this
// panel opens directly. Sign in and sign out at will, then back
// to the Concourse (the menu stays open underneath).
//
// Reuses the one identity system (Supabase, same as
// components/Auth.jsx): Google one-tap first, email fallback,
// sign-up and password reset. Signed in: account plate with the
// unified profile link, one-tap Sign out, Switch account
// (signs out and lands on the sign-in form).

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { GOOGLE_PROVIDER, mapGoogleSignInError } from '@/lib/auth/google-errors';
import { captureRefFromUrl, bindPendingReferral } from '@/lib/affiliates/ref-client';
import {
  accountDisplayName,
  accountAvatarUrl,
  friendlyAuthError,
} from '@/lib/concourse-auth/auth-portal';
import { authWrapStyle, authWrapAccent } from '@/lib/concourse-auth/wraps';

function Orb({ label, glyph, accent, onClick, disabled, busy, submit }) {
  return (
    <span className="flex w-[76px] flex-col items-center gap-1">
      <button
        type={submit ? 'submit' : 'button'}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className="flex h-16 w-16 items-center justify-center rounded-full border-2 text-[22px] text-zinc-50 transition active:scale-95 disabled:opacity-40"
        style={{
          borderColor: accent,
          background: `radial-gradient(circle at 35% 30%, ${accent}55, #0a0618 72%)`,
          boxShadow: `0 0 16px ${accent}44`,
        }}
      >
        {busy ? '…' : glyph}
      </button>
      <span className="text-center text-[11px] font-bold leading-tight text-zinc-100">{label}</span>
    </span>
  );
}

export default function AuthPortalPanel({ onClose }) {
  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [mode, setMode] = useState('login'); // login | signup | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showResend, setShowResend] = useState(false);

  useEffect(() => {
    captureRefFromUrl();
    let alive = true;
    supabase.auth.getSession()
      .then(({ data }) => {
        if (!alive) return;
        setUser(data?.session?.user || null);
        setChecked(true);
      })
      .catch(() => { if (alive) setChecked(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      setUser(session?.user || null);
      setChecked(true);
      const token = session ? session.access_token : null;
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && token) {
        bindPendingReferral(token);
      }
    });
    return () => {
      alive = false;
      if (sub && sub.subscription) sub.subscription.unsubscribe();
    };
  }, []);

  const switchMode = (m) => {
    setMode(m);
    setError('');
    setMessage('');
    setShowResend(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setShowResend(false);
    try {
      if (mode === 'signup') {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage('Almost done! Check your email for a confirmation link (look in spam too).');
        setShowResend(true);
      } else if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        setPassword('');
        setMessage('Signed in. Welcome back.');
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/?concourse=1`,
        });
        if (err) throw err;
        setMessage('Password reset link sent. Check your email.');
      }
    } catch (err) {
      const friendly = friendlyAuthError(err && err.message);
      if (/confirm your email/i.test(friendly)) setShowResend(true);
      setError(friendly);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) { setError('Enter your email first.'); return; }
    setLoading(true);
    setError('');
    try {
      const { error: err } = await supabase.auth.resend({ type: 'signup', email });
      if (err) throw err;
      setMessage('Confirmation email re-sent. Check your inbox and spam folder.');
    } catch {
      setError('Could not resend. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    setError('');
    setMessage('');
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: GOOGLE_PROVIDER,
        // Land back on the hub with the Concourse open.
        options: { redirectTo: `${window.location.origin}/?concourse=1` },
      });
      if (err) throw err;
    } catch (err) {
      setError(mapGoogleSignInError((err && err.message) || err));
      setGoogleLoading(false);
    }
  };

  const handleSignOut = async (thenMode) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await supabase.auth.signOut();
    } catch {
      // Local session is cleared by supabase-js either way; the
      // auth listener flips this panel to the sign-in form.
    }
    try { window.localStorage.removeItem('nexus_user'); } catch {}
    setUser(null);
    setPassword('');
    setMode(thenMode || 'login');
    setMessage(thenMode === 'login' && user ? 'Signed out. Sign in with the other account.' : 'Signed out.');
    setLoading(false);
  };

  const avatarUrl = accountAvatarUrl(user);
  const displayName = accountDisplayName(user);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={user ? 'Account' : 'Sign in'}
    >
      <button
        type="button"
        aria-label="Back to Concourse"
        onClick={onClose}
        className="absolute inset-0 bg-black/70"
      />
      <div
        className="relative max-h-[92dvh] w-full max-w-[400px] overflow-y-auto rounded-[28px] border border-amber-200/30 p-6 pr-6 text-zinc-100 shadow-[0_0_40px_rgba(255,217,122,0.18)]"
        style={authWrapStyle(user ? 'account-plate' : 'sign-in-plate')}
      >
        {/* The arch: this panel is what the portal opens — no video. */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mb-3 h-20 w-20 rounded-full border-2"
          style={{
            borderColor: authWrapAccent('portal-arch'),
            background:
              'radial-gradient(circle at 50% 65%, rgba(255,217,122,0.85), rgba(34,211,238,0.45) 45%, #0a0618 78%)',
            boxShadow: '0 0 28px rgba(255,217,122,0.45)',
          }}
        />
        <h2 className="text-center font-['Orbitron'] text-lg tracking-[0.12em] text-amber-100">
          {user ? 'ACCOUNT' : mode === 'signup' ? 'JOIN OLYMPUS' : mode === 'reset' ? 'RESET PASSWORD' : 'SIGN IN'}
        </h2>
        <p className="mb-5 mt-1 text-center text-xs text-zinc-300">
          {user ? 'You are signed in.' : 'One account for everything. No video — straight in.'}
        </p>

        {!checked ? (
          <p className="py-6 text-center text-sm text-zinc-300">Checking your account…</p>
        ) : user ? (
          <div className="flex flex-col items-center gap-4">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                className="h-20 w-20 rounded-full border-2 border-emerald-300/60 object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-emerald-300/60 text-3xl text-emerald-100"
                style={{ background: 'radial-gradient(circle at 35% 30%, rgba(52,211,153,0.5), #0a0618 72%)' }}
              >
                Ω
              </span>
            )}
            <div className="text-center">
              <div className="text-base font-bold">{displayName}</div>
              <div className="break-all text-xs text-zinc-300">{user.email}</div>
            </div>
            {message && <div className="text-center text-xs text-emerald-300">{message}</div>}
            {error && <div className="text-center text-xs text-red-300">{error}</div>}
            <div className="flex flex-wrap items-start justify-center gap-3">
              <Orb
                label="My Profile"
                glyph="◉"
                accent={authWrapAccent('profile-orb')}
                onClick={() => { window.location.href = '/profile'; }}
              />
              <Orb
                label="Sign Out"
                glyph="⏻"
                accent={authWrapAccent('sign-out-orb')}
                busy={loading}
                disabled={loading}
                onClick={() => handleSignOut(null)}
              />
              <Orb
                label="Switch Account"
                glyph="⇄"
                accent={authWrapAccent('switch-orb')}
                disabled={loading}
                onClick={() => handleSignOut('login')}
              />
              <Orb label="Concourse" glyph="←" accent="#ffd97a" onClick={onClose} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-start justify-center gap-3">
              <Orb
                label="Google"
                glyph="G"
                accent={authWrapAccent('google-orb')}
                busy={googleLoading}
                disabled={googleLoading || loading}
                onClick={handleGoogle}
              />
            </div>
            <div className="flex w-full items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-zinc-700" />
              <span className="text-[11px] text-zinc-400">or use email</span>
              <div className="h-px flex-1 bg-zinc-700" />
            </div>
            <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full rounded-full border border-zinc-600 bg-black/70 p-3 text-center text-white outline-none placeholder:text-zinc-500 focus:border-amber-200"
              />
              {mode !== 'reset' && (
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="w-full rounded-full border border-zinc-600 bg-black/70 p-3 text-center text-white outline-none placeholder:text-zinc-500 focus:border-amber-200"
                />
              )}
              {error && <div className="min-h-[18px] text-center text-xs text-red-300">{error}</div>}
              {message && <div className="min-h-[18px] text-center text-xs text-emerald-300">{message}</div>}
              <div className="flex flex-wrap items-start justify-center gap-3 pt-1">
                <Orb
                  label={mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset'}
                  glyph="⚿"
                  accent={authWrapAccent('sign-in-orb')}
                  busy={loading}
                  disabled={loading}
                  submit
                />
                <Orb label="Concourse" glyph="←" accent="#ffd97a" onClick={onClose} />
              </div>
            </form>
            <div className="flex flex-col items-center gap-2 text-xs">
              {showResend && (
                <button type="button" onClick={handleResend} disabled={loading} className="text-cyan-300 underline disabled:opacity-50">
                  Didn&apos;t get the email? Send it again
                </button>
              )}
              {mode === 'login' && (
                <>
                  <button type="button" onClick={() => switchMode('signup')} className="text-zinc-300">
                    New here? <span className="underline">Create an account</span>
                  </button>
                  <button type="button" onClick={() => switchMode('reset')} className="text-zinc-400">
                    Forgot your password?
                  </button>
                </>
              )}
              {mode !== 'login' && (
                <button type="button" onClick={() => switchMode('login')} className="text-zinc-300">
                  Already have an account? <span className="underline">Sign in</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
