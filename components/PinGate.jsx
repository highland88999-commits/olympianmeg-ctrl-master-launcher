'use client';
// components/PinGate.jsx — Merlin's PIN door (Dec 26 2026):
// the whole Yomi planet and /liquid-gold are locked with the
// same PIN as Ares. This reuses the exact same server check
// as the Ares console and Molly's sandbox — POST
// /api/molly/gate — so the same PIN opens every door, and no
// passcode value ever appears in client code. Tab-only:
// closing the tab locks it again (same 'ares-unlocked'
// session flag the Ares door sets, so one unlock per tab
// opens Ares, Yomi and Liquid Gold alike).
//
// Honest level: like the Ares pin wall, this is a privacy
// screen — the PIN itself is checked on the server, but the
// unlock flag lives in the tab, so it stops a casual visitor,
// not someone determined with devtools. Program routes placed
// on Yomi stay reachable by direct link/search; the planet
// and its portals are what is locked.
import { useEffect, useState } from 'react';

export default function PinGate({ title, blurb, children }) {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { if (sessionStorage.getItem('ares-unlocked') === '1') setUnlocked(true); } catch {}
    setChecking(false);
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/molly/gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      if (!res.ok) {
        setError('That didn’t open it.');
        setPasscode('');
        return;
      }
      try { sessionStorage.setItem('ares-unlocked', '1'); } catch {}
      setUnlocked(true);
    } catch {
      setError('The door didn’t answer. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (unlocked) return children;
  if (checking) return null;
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#050505] px-6 py-10 text-center text-white">
      <div className="flex w-full max-w-sm flex-col items-center gap-5">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-[0.2em]">{title}</h1>
          <p className="mt-2 text-sm text-zinc-400">{blurb}</p>
        </div>
        <form onSubmit={submit} className="flex w-full flex-col items-center gap-4">
          <label htmlFor="pin-gate-passcode" className="text-xs font-bold uppercase tracking-widest text-zinc-400">
            Passcode
          </label>
          <input
            id="pin-gate-passcode"
            type="password"
            autoComplete="off"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter the passcode"
            className="w-full rounded-full border border-white/25 bg-white/5 px-5 py-3 text-center text-base text-white outline-none focus:border-white/60"
          />
          {error && <p className="text-sm text-red-400">{error}</p>}
          {/* Plain circle orb, Merlin's control law. */}
          <button
            type="submit"
            disabled={busy || !passcode}
            aria-label="Unlock"
            className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/50 bg-white/10 text-xs font-black uppercase tracking-widest text-white disabled:opacity-40"
          >
            {busy ? '…' : 'Open'}
          </button>
        </form>
        <a href="/" aria-label="Leave" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-white no-underline">
          ←
        </a>
      </div>
    </main>
  );
}
