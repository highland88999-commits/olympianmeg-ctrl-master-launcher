'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { BackButton } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { summarize } from '@/lib/ares/intel';
import { findCohorts } from '@/lib/ares/cohorts';
import { aresLawSummary } from '@/lib/ares/law';
import ThreatGauge from '@/components/ares/ThreatGauge';
import HivePanel from '@/components/ares/HivePanel';
import CommandPanel from '@/components/ares/CommandPanel';
import CohortsPanel from '@/components/ares/CohortsPanel';
import ReviewQueue from '@/components/ares/ReviewQueue';
import ScalingPolicyPanel from '@/components/ares/ScalingPolicyPanel';
import EventsFeed from '@/components/ares/EventsFeed';
import TopLists from '@/components/ares/TopLists';
import ListsManager from '@/components/ares/ListsManager';
import UsersManager from '@/components/ares/UsersManager';
import AttackSources from '@/components/ares/AttackSources';
import ModuleToggles from '@/components/ares/ModuleToggles';
import LearningPanel from '@/components/ares/LearningPanel';
import MollyPanel from '@/components/ares/MollyPanel';
import DuoMathPanel from '@/components/ares/DuoMathPanel';
import BroadcastStudio from '@/components/broadcast/BroadcastStudio';
import { GlyphShield, GlyphRefresh, ARES_SECTIONS, AresSection, AresOrbDock } from '@/components/ares/AresSections';

const ARES_CSS = `
.ares-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none;
  background: linear-gradient(rgba(5,5,5,0.84), rgba(5,5,5,0.91)), url('/images/ares/bg.webp') center / cover no-repeat, #050505; }
.ares-shell { position: relative; z-index: 1; }
.ares-head { background: linear-gradient(rgba(5,5,5,0.55), rgba(5,5,5,0.78)), url('/images/ares/header.webp') center / cover no-repeat;
  border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 14px 18px; }
.ares-panel { border-radius: 14px; padding: 5px;
  background: linear-gradient(rgba(9,9,14,0.5), rgba(9,9,14,0.58)), url('/images/ares/ares-panel.webp');
  border: 1px solid rgba(255,255,255,0.06); }
.ares-veil { display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 14px; padding: 4rem 1rem; color: #f0abfc; font-size: 0.72rem; letter-spacing: 3px;
  text-transform: uppercase; }
.ares-veil svg { animation: ares-breathe 1.8s ease-in-out infinite; }
@keyframes ares-breathe { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
.ares-empty { display: flex; align-items: center; gap: 10px; margin-top: 1rem;
  border: 1px dashed rgba(240,171,252,0.35); border-radius: 10px; padding: 14px 16px;
  color: #d4a5e8; font-size: 0.85rem; letter-spacing: 1px; }
.ares-refresh { display: inline-flex; align-items: center; gap: 8px; }
/* Shared text-entry look inside the dressed panels (sweep F14):
   one base for every plain input/textarea — zinc-900 on zinc-700,
   house radius, zinc-100 text, muted placeholder. Focus stays
   per-element in Tailwind (fuchsia house focus on the plain ones;
   ListsManager keeps emerald, DuoMath keeps amber — deliberate
   per-panel accents, not flattened by this class). */
.ares-input { background: #18181b; border: 1px solid #3f3f46; border-radius: 0.75rem; color: #f4f4f5; outline: none; }
.ares-input::placeholder { color: #71717a; }
.ares-orb-dock { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; gap: 8px 10px; padding: 10px 12px;
  border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; background: rgba(5,5,5,0.92); backdrop-filter: blur(8px); }
.ares-orb { display: flex; flex-direction: column; align-items: center; gap: 4px; background: none; border: 0; padding: 0; cursor: pointer; }
.ares-orb-circle { width: 48px; height: 48px; border-radius: 9999px; border: 1px solid rgba(255,255,255,0.18);
  background: rgba(255,255,255,0.04); color: #d4d4d8; display: flex; align-items: center; justify-content: center;
  transition: border-color .15s, color .15s, background .15s; }
.ares-orb[data-open="true"] .ares-orb-circle { border-color: rgba(240,171,252,0.55); color: #f0abfc; }
.ares-orb:hover .ares-orb-circle, .ares-orb:focus-visible .ares-orb-circle { border-color: rgba(240,171,252,0.9); color: #f0abfc; outline: none; }
.ares-orb-label { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #a1a1aa; max-width: 64px; text-align: center; line-height: 1.25; }
@media (prefers-reduced-motion: reduce) { .ares-veil svg { animation: none; } }
`;

// Locked screen: what anyone who is not the keeper sees. ARES aesthetic,
// honest, on-brand — no pop-ups, no redirect tricks. The data routes
// enforce the same lock server-side, so this is the veil, not the vault.
function LockedScreen({ reason }) {
  const signedOut = reason === 'signed-out';
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#050505] px-6 py-10 text-center">
      <style>{ARES_CSS}</style>
      <div className="ares-bg" aria-hidden="true" />
      <div className="ares-shell flex w-full max-w-sm flex-col items-center gap-5">
        <div>
          <h1 className="bg-gradient-to-br from-fuchsia-400 to-red-500 bg-clip-text text-4xl font-black uppercase tracking-[0.2em] text-transparent">
            Ares
          </h1>
          <p className="mt-2 text-[11px] uppercase tracking-[0.25em] text-zinc-500">
            Autonomous Response and Evidence System
          </p>
        </div>
        <div className="w-full rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/[0.04] px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-fuchsia-300">
            Restricted to the throne
          </p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            {signedOut
              ? 'The watchtower answers only to its keeper. Sign in to approach the console.'
              : 'You are signed in, but not as the keeper. Sign in with Merlin\u2019s account to open the console.'}
          </p>
        </div>
        <BackButton label="Go sign in" href="/" />
      </div>
    </main>
  );
}

// Pin wall: the same passcode door as Molly's sandbox. The form posts
// to /api/molly/gate — the exact same check, so the same pin opens both
// doors. Tab-only: closing the tab locks it again. Like Molly's door,
// this is a privacy screen on top of the keeper gate, not the vault:
// the keeper check and the data routes still enforce who may see
// anything, and no passcode value ever appears in this file.
function PinWall({ onUnlock }) {
  const [passcode, setPasscode] = useState('');
  const [gateError, setGateError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitGate(event) {
    event.preventDefault();
    setGateError('');
    setBusy(true);
    try {
      const res = await fetch('/api/molly/gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      if (!res.ok) {
        setGateError('That didn’t open it.');
        setPasscode('');
        return;
      }
      try { sessionStorage.setItem('ares-unlocked', '1'); } catch {}
      onUnlock();
    } catch {
      setGateError('The door didn’t answer. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#050505] px-6 py-10 text-center">
      <style>{ARES_CSS}</style>
      <div className="ares-bg" aria-hidden="true" />
      <div className="ares-shell flex w-full max-w-sm flex-col items-center gap-5">
        <div>
          <h1 className="bg-gradient-to-br from-fuchsia-400 to-red-500 bg-clip-text text-4xl font-black uppercase tracking-[0.2em] text-transparent">
            Ares
          </h1>
          <p className="mt-2 text-[11px] uppercase tracking-[0.25em] text-zinc-500">
            Autonomous Response and Evidence System
          </p>
        </div>
        <div className="w-full rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/[0.04] px-6 py-6 text-left">
          <p className="text-sm text-zinc-400">This console asks for a passcode before it opens — the same door as Molly&apos;s sandbox.</p>
          <form onSubmit={submitGate} className="mt-4 flex flex-col gap-3">
            <label htmlFor="ares-passcode" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Passcode</label>
            <input
              id="ares-passcode"
              type="password"
              autoComplete="off"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter the passcode"
              className="ares-input px-4 py-3 text-base focus:border-fuchsia-400/60"
            />
            {gateError && <p className="text-sm text-red-400">{gateError}</p>}
            <button type="submit" disabled={busy || !passcode}
              className="rounded-xl bg-fuchsia-400 px-4 py-3 text-sm font-bold text-black disabled:opacity-50">
              {busy ? 'Checking…' : 'Open the door'}
            </button>
          </form>
        </div>
        <BackButton label="Exit" />
      </div>
    </main>
  );
}

export default function AresConsole() {
  const [token, setToken] = useState(null);
  // Owner gate: 'checking' = verifying, 'locked' = sealed shut,
  // 'open' = the keeper is verified. Fail closed — anything unverified
  // sees only the locked screen, never the console.
  const [gate, setGate] = useState('checking');
  const [lockedReason, setLockedReason] = useState('signed-out'); // 'signed-out' | 'sealed'
  // Pin wall state: same door as Molly's sandbox (same pin, same check
  // endpoint), tab-only. Checked after the keeper gate opens.
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinChecking, setPinChecking] = useState(true);
  useEffect(() => {
    try { if (sessionStorage.getItem('ares-unlocked') === '1') setPinUnlocked(true); } catch {}
    setPinChecking(false);
  }, []);
  const [events, setEvents] = useState([]);
  const [hive, setHive] = useState(null);
  const [command, setCommand] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [whitelist, setWhitelist] = useState([]);
  const [regUsers, setRegUsers] = useState([]);
  const [trapped, setTrapped] = useState([]);
  const [sources, setSources] = useState([]);
  const [releaseCutoff, setReleaseCutoff] = useState(false);
  const [settings, setSettings] = useState({ sentinelEnabled: true, phalanxEnabled: true, killSwitch: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);
  // Orb sections: which console sections are folded open. Every section
  // starts open (the console looks exactly as it did before the orbs),
  // and folding only hides the body — the panel stays mounted so its
  // data keeps refreshing on the 15 s tick and its own state survives.
  const [openSections, setOpenSections] = useState(() => {
    const all = {};
    ARES_SECTIONS.forEach((s) => { all[s.id] = true; });
    return all;
  });

  useEffect(() => {
    const init = async () => {
      let auth;
      try {
        auth = supabase.auth; // throws 'Supabase is not configured' when env vars are missing
      } catch {
        setCloudOffline(true);
        return;
      }
      let { data: { session } } = await auth.getSession();
      if (session) {
        const exp = session.expires_at ? session.expires_at * 1000 : 0;
        if (exp && exp < Date.now() + 60000) {
          try { const r = await auth.refreshSession(); if (r.data && r.data.session) session = r.data.session; } catch {}
        }
      }
      if (!session) {
        // No session at all — show the locked screen with a sign-in prompt
        // instead of silently bouncing away.
        setLockedReason('signed-out');
        setGate('locked');
        return;
      }
      // Keeper-style gate: the server validates this session's token
      // against the Supabase Auth API and checks it belongs to the
      // console owner. Fail closed — if the gate can't verify, the
      // console stays shut.
      try {
        const res = await fetch('/api/ares/gate', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ access_token: session.access_token }),
        });
        if (res.ok) {
          setToken(session.access_token);
          setGate('open');
        } else {
          setLockedReason('sealed');
          setGate('locked');
        }
      } catch {
        setLockedReason('sealed');
        setGate('locked');
      }
    };
    init();
  }, []);

  const authedFetch = useCallback(async (url, opts = {}) => {
    const res = await fetch(url, {
      ...opts,
      headers: { ...(opts.headers || {}), authorization: `Bearer ${token}` },
    });
    return res;
  }, [token]);

  const load = useCallback(async (opts = {}) => {
    if (!token) return;
    const silent = !!opts.silent;
    if (!silent) setLoading(true);
    try {
      const [ev, hv, bl, wl, st, us, tr, cmd] = await Promise.all([
        authedFetch('/api/ares/events?limit=100').then((r) => r.json()),
        authedFetch('/api/ares/agents').then((r) => r.json()).catch(() => ({})),
        authedFetch('/api/ares/blocks').then((r) => r.json()),
        authedFetch('/api/ares/whitelist').then((r) => r.json()),
        authedFetch('/api/ares/settings').then((r) => r.json()),
        authedFetch('/api/ares/users').then((r) => r.json()).catch(() => ({})),
        authedFetch('/api/ares/trapped').then((r) => r.json()).catch(() => ({})),
        authedFetch('/api/ares/command').then((r) => r.json()).catch(() => ({})),
      ]);
      setEvents(ev.events || []);
      if (Array.isArray(hv.agents)) setHive(hv);
      if (cmd && typeof cmd.provisioned === 'boolean') setCommand(cmd);
      setBlocks(bl.blocks || []);
      setWhitelist(wl.whitelist || []);
      if (Array.isArray(us.users)) setRegUsers(us.users);
      setTrapped(tr.trapped || []);
      setSources(tr.sources || []);
      setReleaseCutoff(tr.cutoff === true);
      if (st.settings) setSettings(st.settings);
    } catch { /* keep whatever loaded */ }
    if (!silent) setLoading(false);
  }, [token, authedFetch]);

  useEffect(() => { load(); }, [load]);

  // REAL-TIME (Merlin, 2026-11-03): everything auto-populates —
  // threats, events, blocks, whitelist, users, trapped, sources,
  // settings. Silent background refresh every 15 seconds; the
  // header Refresh button is now just a manual nudge. A failed
  // tick keeps the last good data and retries on the next tick.
  useEffect(() => {
    if (!token) return undefined;
    const tick = async () => {
      try {
        await load({ silent: true });
      } catch { /* next tick retries */ }
    };
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [token, load]);

  // Phase 1 cohort correlation v1: cross-IP clusters in the recent
  // events, computed client-side from the rows already loaded.
  // NOTE: this useMemo MUST stay above the early returns below — hooks
  // run in the same order on every render, so a hook after a
  // gate/pin early return changes the hook count once the gate opens
  // (React error #310: "Rendered more hooks than during the previous
  // render"). findCohorts([]) on the pre-gate renders is harmless.
  const cohorts = useMemo(() => findCohorts(events), [events]);

  // Orb controls: fold a section from its shell header; an orb opens its
  // section and scrolls it into view (the shell header is always rendered,
  // so the scroll target exists whether the body is open or folded).
  const toggleSection = useCallback((id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);
  const openSection = useCallback((id) => {
    setOpenSections((prev) => ({ ...prev, [id]: true }));
    const reduce = typeof window !== 'undefined' && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = typeof document !== 'undefined' ? document.getElementById(`ares-section-${id}`) : null;
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, []);
  // Shell props for a section id, from the single registry — the orb dock
  // and the shells can never disagree about a section's title or glyph.
  const sectionProps = (id) => {
    const s = ARES_SECTIONS.find((x) => x.id === id);
    return {
      id,
      title: s.title,
      glyph: s.glyph,
      open: !!openSections[id],
      onToggle: () => toggleSection(id),
    };
  };

  const saveSettings = async (next) => {
    setSettings(next);
    setSaving(true);
    try {
      await authedFetch('/api/ares/settings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(next),
      });
    } catch { /* UI already reflects the intent; a refresh shows truth */ }
    setSaving(false);
  };

  if (gate !== 'open') {
    if (cloudOffline) {
      return (
        <div className="flex h-dvh w-screen items-center justify-center bg-black p-8 text-center">
          <style>{ARES_CSS}</style>
          <div className="ares-bg" aria-hidden="true" />
          <p className="ares-shell max-w-md text-sm text-zinc-400">
            Cloud features are offline — Ares needs the database connection. The watchtower will come back online once it&apos;s connected.
          </p>
        </div>
      );
    }
    if (gate === 'locked') {
      return <LockedScreen reason={lockedReason} />;
    }
    return (
      <div className="h-dvh w-screen bg-black">
        <style>{ARES_CSS}</style>
        <div className="ares-veil h-full" role="status" aria-label="Verifying keeper credentials">
          <GlyphShield size={38} />
          <span>Approaching the watchtower…</span>
        </div>
      </div>
    );
  }

  if (pinChecking) {
    return (
      <div className="h-dvh w-screen bg-black">
        <style>{ARES_CSS}</style>
        <div className="ares-veil h-full" role="status" aria-label="Verifying keeper credentials">
          <GlyphShield size={38} />
          <span>Approaching the watchtower…</span>
        </div>
      </div>
    );
  }

  if (!pinUnlocked) {
    return <PinWall onUnlock={() => setPinUnlocked(true)} />;
  }

  const summary = summarize(events);

  return (
    <main className="min-h-dvh w-full bg-[#050505] px-4 py-6 text-zinc-200 sm:px-8">
      <style>{ARES_CSS}</style>
      <div className="ares-bg" aria-hidden="true" />
      <div className="ares-shell mx-auto flex max-w-5xl flex-col gap-4">
        <header className="ares-head flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-fuchsia-300/90"><GlyphShield /></span>
            <div>
              <h1 className="bg-gradient-to-br from-fuchsia-400 to-red-500 bg-clip-text text-2xl font-black uppercase tracking-[0.2em] text-transparent sm:text-3xl">
                Ares
              </h1>
              <p className="mt-1 text-[11px] uppercase tracking-[0.25em] text-zinc-500">
                Autonomous Response and Evidence System
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load}
              className="ares-refresh rounded-lg border border-zinc-700 px-4 py-2 text-xs font-bold uppercase tracking-widest text-zinc-400 transition-colors hover:border-fuchsia-400 hover:text-fuchsia-300">
              <GlyphRefresh />
              <span>Refresh</span>
            </button>
            <BackButton label="Exit" />
          </div>
        </header>

        {loading ? (
          <div className="ares-veil" role="status" aria-label="Loading threat data">
            <GlyphShield size={38} />
            <span>Reading the watchtower…</span>
          </div>
        ) : (
          <>
            <AresOrbDock openSections={openSections} onOpen={openSection} />
            <div className="grid gap-4 md:grid-cols-5">
              <AresSection {...sectionProps('threat')} className="md:col-span-3">
                <ThreatGauge level={summary.level} label={summary.label} trend={summary.trend} />
              </AresSection>
              <AresSection {...sectionProps('modules')} className="md:col-span-2">
                <ModuleToggles settings={settings} onChange={saveSettings} disabled={saving} />
              </AresSection>
            </div>
            <AresSection {...sectionProps('top-lists')}>
              <TopLists events={events} />
            </AresSection>
            <section className="ares-panel px-4 py-3" aria-label="ARES law">
              <p className="text-[11px] uppercase tracking-[0.25em] text-fuchsia-300/80">ARES Law</p>
              <p className="mt-1 text-sm text-zinc-300">{aresLawSummary().statement}</p>
              <p className="mt-1 text-xs text-zinc-500">
                Defensive floor {aresLawSummary().defensiveFloor.toLocaleString('en-US')} agents · standing total {aresLawSummary().standingTotal.toLocaleString('en-US')} · posture defensive · offensive gated to Merlin&rsquo;s explicit order
              </p>
            </section>
            <AresSection {...sectionProps('hive')}>
              <HivePanel hive={hive} />
            </AresSection>
            <AresSection {...sectionProps('command')}>
              <CommandPanel command={command} authedFetch={authedFetch} onRefresh={load} />
            </AresSection>
            <AresSection {...sectionProps('cohorts')}>
              <CohortsPanel cohorts={cohorts} />
            </AresSection>
            <AresSection {...sectionProps('review')}>
              <ReviewQueue events={events} authedFetch={authedFetch} onRefresh={load} />
            </AresSection>
            <AresSection {...sectionProps('scaling')}>
              <ScalingPolicyPanel />
            </AresSection>
            <AresSection {...sectionProps('events')}>
              <EventsFeed events={events} />
            </AresSection>
            <AresSection {...sectionProps('learning')}>
              <LearningPanel events={events} authedFetch={authedFetch} />
            </AresSection>
            <AresSection {...sectionProps('lists')}>
              <ListsManager authedFetch={authedFetch} whitelist={whitelist} blocks={blocks} onRefresh={load} />
            </AresSection>
            <AresSection {...sectionProps('users')}>
              <UsersManager authedFetch={authedFetch} users={regUsers} onRefresh={load} />
            </AresSection>
            <AresSection {...sectionProps('attack')}>
              <AttackSources authedFetch={authedFetch} trapped={trapped} sources={sources} cutoff={releaseCutoff} onRefresh={load} />
            </AresSection>
            <AresSection {...sectionProps('molly')}>
              <MollyPanel />
            </AresSection>
            <AresSection {...sectionProps('duomath')}>
              <DuoMathPanel />
            </AresSection>
            <footer className="pb-8 pt-2 text-center text-[11px] text-zinc-600">
              Defensive by default. Ares logs, traps and blocks; offensive only if ever needed, on Merlin&rsquo;s explicit order. Evidence older than 90 days is purged.
            </footer>
            <AresSection {...sectionProps('broadcast')}>
              <BroadcastStudio />
            </AresSection>
            <div aria-hidden="true" className="player-clear" />
          </>
        )}
      </div>
    </main>
  );
}
