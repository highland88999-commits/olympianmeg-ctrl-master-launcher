// app/oauth/consent/page.jsx — the OAuth consent screen
// (Merlin, Dec 21 2026: "Wire it").
//
// Supabase Auth is Olympus's OAuth 2.1 provider. When Muse (or any
// registered client) starts connecting, Supabase redirects the user
// here — Site URL + Authorization Path (/oauth/consent) — with
// ?authorization_id=<id>. This page:
//   1. makes sure the user is signed in to Olympus (inline sign-in,
//      the authorization_id never leaves the page),
//   2. shows who is asking and what it may touch (own account only),
//   3. on Approve, registers the connector row first (POST
//      /api/muse-connector { action: 'connect' }) so registry/assets
//      answer immediately, then approves with Supabase and follows
//      its redirect back to the client,
//   4. on Deny, tells Supabase no and follows its redirect.
// No key is shown, copied, or pasted at any point — the token Muse
// receives is a Supabase session, verified server-side every call.
'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  authorizationDetailsUrl,
  authorizationConsentUrl,
  describeAuthorization,
  consentRedirectUrl,
} from '@/lib/muse-connector/oauth-consent';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function authHeaders(session) {
  return {
    apikey: SUPABASE_ANON_KEY,
    authorization: `Bearer ${session.access_token}`,
    'content-type': 'application/json',
  };
}

function ConsentInner() {
  const searchParams = useSearchParams();
  const authorizationId = searchParams.get('authorization_id');
  // loading | signin | consent | busy | error
  const [phase, setPhase] = useState('loading');
  const [session, setSession] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const loadDetails = useCallback(async (liveSession) => {
    const res = await fetch(authorizationDetailsUrl(SUPABASE_URL, authorizationId), {
      headers: authHeaders(liveSession),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        (data && (data.msg || data.message || data.error)) ||
          'This connection request is no longer valid. Start again from Muse.'
      );
    }
    const described = describeAuthorization(data);
    if (described && described.alreadyConsented) {
      window.location.assign(described.redirectUrl);
      return;
    }
    setDetails(described);
    setPhase('consent');
  }, [authorizationId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!authorizationId) {
        setError('No connection request here. Start the connection from Muse.');
        setPhase('error');
        return;
      }
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        setError('Olympus sign-in is not configured on this deployment yet.');
        setPhase('error');
        return;
      }
      const { data: { session: live } } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!live || !live.access_token) {
        setPhase('signin');
        return;
      }
      setSession(live);
      try {
        await loadDetails(live);
      } catch (e) {
        if (cancelled) return;
        setError(e.message || 'Could not read this connection request.');
        setPhase('error');
      }
    })();
    return () => { cancelled = true; };
  }, [authorizationId, loadDetails]);

  async function signIn(event) {
    event.preventDefault();
    setPhase('busy');
    setError('');
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError || !data.session) {
      setError((signInError && signInError.message) || 'Sign-in did not work. Check your email and password.');
      setPhase('signin');
      return;
    }
    setSession(data.session);
    try {
      await loadDetails(data.session);
    } catch (e) {
      setError(e.message || 'Could not read this connection request.');
      setPhase('error');
    }
  }

  async function signInGoogle() {
    setError('');
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href },
    });
    if (oauthError) setError(oauthError.message || 'Google sign-in did not start.');
  }

  async function decide(action) {
    setPhase('busy');
    setError('');
    try {
      if (action === 'approve') {
        // Register the connector row first so the very first Muse
        // call (registry/assets) answers instead of "not connected".
        const connectRes = await fetch('/api/muse-connector', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ action: 'connect' }),
        });
        const connectData = await connectRes.json().catch(() => ({}));
        if (!connectRes.ok || !connectData.ok) {
          throw new Error(
            (connectData && connectData.error) ||
              'Olympus could not register the connection. Try again.'
          );
        }
      }
      const res = await fetch(authorizationConsentUrl(SUPABASE_URL, authorizationId), {
        method: 'POST',
        headers: authHeaders(session),
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          (data && (data.msg || data.message || data.error)) ||
            'The decision did not go through. Try again.'
        );
      }
      const redirectUrl = consentRedirectUrl(data);
      if (redirectUrl) {
        window.location.assign(redirectUrl);
        return;
      }
      setError(action === 'approve'
        ? 'Connected. You can close this page and return to Muse.'
        : 'Declined. You can close this page.');
      setPhase('error');
    } catch (e) {
      setError(e.message || 'Something went wrong. Try again.');
      setPhase('consent');
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-6">
        <h1 className="text-sm font-black uppercase tracking-[0.2em] text-zinc-100">
          Connect to Olympus
        </h1>

        {phase === 'loading' && (
          <p className="mt-4 text-sm text-zinc-400">Reading the connection request…</p>
        )}

        {phase === 'signin' && (
          <form onSubmit={signIn} className="mt-4 flex flex-col gap-3">
            <p className="text-xs leading-relaxed text-zinc-500">
              Sign in to your Olympus account first — the connection belongs to your account.
            </p>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-sky-400 px-4 py-3 text-sm font-bold text-black"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={signInGoogle}
              className="min-h-11 rounded-xl border border-zinc-700 px-4 py-3 text-sm font-bold text-zinc-100"
            >
              Continue with Google
            </button>
          </form>
        )}

        {(phase === 'consent' || phase === 'busy') && details && (
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-sm leading-relaxed text-zinc-300">
              <strong className="text-zinc-100">{details.clientName}</strong> wants to connect
              to your Olympus account{details.userEmail ? ` (${details.userEmail})` : ''}.
            </p>
            <p className="text-xs leading-relaxed text-zinc-500">
              It can read your creations and re-forge your own worlds, alter your own solar
              systems, and run your own news program. It can only ever touch what belongs to
              your account — nothing else. Anything that costs helium or money, or deletes
              something, is stated back first and only applies when you confirm it. No key to
              copy: your Olympus sign-in is the credential, checked on every request. You can
              revoke it any time in your Profile.
            </p>
            {details.scopes && details.scopes.length > 0 && (
              <p className="text-[11px] leading-relaxed text-zinc-500">
                Requested scopes: {details.scopes.join(', ')}
              </p>
            )}
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="button"
              disabled={phase === 'busy'}
              onClick={() => decide('approve')}
              className="min-h-11 rounded-xl bg-sky-400 px-4 py-3 text-sm font-bold text-black disabled:opacity-50"
            >
              {phase === 'busy' ? 'Connecting…' : 'Approve connection'}
            </button>
            <button
              type="button"
              disabled={phase === 'busy'}
              onClick={() => decide('deny')}
              className="min-h-11 rounded-xl border border-zinc-700 px-4 py-3 text-sm font-bold text-zinc-100 disabled:opacity-50"
            >
              Deny
            </button>
          </div>
        )}

        {phase === 'error' && (
          <p className="mt-4 text-sm leading-relaxed text-zinc-300">{error}</p>
        )}
      </section>
    </main>
  );
}

export default function OAuthConsentPage() {
  return (
    <Suspense fallback={null}>
      <ConsentInner />
    </Suspense>
  );
}
