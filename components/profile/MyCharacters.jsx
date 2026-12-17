'use client';
// Profile — Characters: the platform character roster (Olympus 3D
// generator output), usable by every signed-in user in their profile
// (Merlin, 2026-10-13). Picking one sets it as your profile character:
// it shows here and on your public Agora profile.
//
// Persistence: the pick is stored per account on the PERSONAL
// user_profiles row (profile_character_id) through PATCH
// /api/profiles/me — the same pattern as the TikTok handle and
// preferred language. That column arrives with the
// 20261013_profile_character migration; until Merlin green-lights it,
// the API write is tolerated-but-skipped server-side and the pick is
// kept in localStorage on this device meanwhile (and mirrored back to
// localStorage on every save once account sync is live, so the two
// never disagree). Selection is free — no payment anywhere near this.
//
// Renders only when signed in — the account row needs the account id.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import { CHARACTERS, getCharacterById, isCharacterId } from '@/lib/characters/roster';

const LS_KEY = 'olympus.profileCharacterId';

async function authHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  return session && session.access_token
    ? { Authorization: 'Bearer ' + session.access_token }
    : null;
}

// Roster card portrait: the preview renders are full-body
// T-pose shots, so the card crops to a head-and-shoulders
// portrait (top-anchored, zoomed) over a designed gradient —
// and if a preview file is missing, initials on the gradient
// stand in. Never a T-pose, never blank (Dec 17, 2026).
function RosterPortrait({ character }) {
  const [broken, setBroken] = useState(false);
  const initials = String(character.name || '◆').trim().split(/\s+/).slice(0, 2)
    .map((w) => w[0]).join('').toUpperCase();
  return (
    <span
      className="relative block aspect-[4/5] overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 28%, rgba(103,232,249,0.35), transparent 62%), ' +
          'linear-gradient(180deg, #1b2440 0%, #0a0a12 88%), ' +
          'url(/textures/profile/roster-card-backdrop.jpg) center / cover no-repeat',
      }}
    >
      {broken ? (
        <span className="absolute inset-0 grid place-items-center text-4xl font-black tracking-widest text-cyan-100"
          style={{ textShadow: '0 2px 14px rgba(0,0,0,0.8)' }}>
          {initials}
        </span>
      ) : (
        <Image
          src={character.preview}
          alt={character.name}
          width={512}
          height={512}
          onError={() => setBroken(true)}
          className="w-full h-full object-cover"
          style={{ objectPosition: '50% 12%', transform: 'scale(1.55)', transformOrigin: '50% 18%' }}
        />
      )}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-10"
        style={{ background: 'linear-gradient(180deg, transparent, rgba(5,5,8,0.85))' }} />
    </span>
  );
}

export default function MyCharacters() {
  const [userId, setUserId] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [accountSync, setAccountSync] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id || null;
        if (cancelled) return;
        setUserId(uid);
        if (!uid) { setLoaded(true); return; }

        let localId = null;
        try {
          const raw = window.localStorage.getItem(LS_KEY);
          if (isCharacterId(raw)) localId = raw;
        } catch { /* private mode etc. — local fallback just unavailable */ }

        const auth = await authHeader();
        if (auth) {
          const res = await fetch('/api/profiles/me', { headers: { ...auth } });
          const data = await res.json().catch(() => ({}));
          if (cancelled) return;
          const personal = data?.profiles?.personal || null;
          if (personal && 'profile_character_id' in personal) {
            // Column live: the account row is the source of truth.
            const serverId = isCharacterId(personal.profile_character_id)
              ? personal.profile_character_id
              : null;
            setSelectedId(serverId);
            setAccountSync(true);
            try {
              if (serverId) window.localStorage.setItem(LS_KEY, serverId);
              else window.localStorage.removeItem(LS_KEY);
            } catch { /* mirror is best-effort */ }
          } else {
            // Migration not live yet: fall back to this device's pick.
            setSelectedId(localId);
            setAccountSync(false);
          }
        } else {
          setSelectedId(localId);
        }
      } catch {
        if (!cancelled) setSelectedId(null);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const choose = async (id) => {
    if (busyId) return;
    setBusyId(id || 'clear');
    setNote('');
    setSelectedId(id);
    try {
      if (id) window.localStorage.setItem(LS_KEY, id);
      else window.localStorage.removeItem(LS_KEY);
    } catch { /* best-effort */ }
    try {
      const auth = await authHeader();
      if (auth) {
        const res = await fetch('/api/profiles/me', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...auth },
          body: JSON.stringify({ type: 'personal', profile_character_id: id }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) throw new Error(data.error || 'save failed');
        const persisted = data?.profileCharacter?.persisted;
        if (persisted === false) {
          setAccountSync(false);
          setNote('Saved on this device for now — account sync for characters switches on with a pending platform update, then your pick follows you everywhere.');
        } else if (persisted === true) {
          setAccountSync(true);
        }
      }
    } catch {
      setNote('Could not reach your account just now — your pick is saved on this device and will sync when you set it again.');
    } finally {
      setBusyId(null);
    }
  };

  if (!userId || !loaded) return null;

  const selected = getCharacterById(selectedId);

  return (
    <section aria-label="Characters" className="rounded-2xl border border-white/10 p-5" style={{
      background:
        'linear-gradient(160deg, rgba(139,92,246,0.10), transparent 55%), ' +
        'linear-gradient(180deg, rgba(5,8,20,0.72), rgba(5,8,20,0.92)), ' +
        'url(/textures/profile/characters-panel.jpg) center / cover no-repeat, rgba(255,255,255,0.03)',
    }}>
      <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">Characters</h2>
      <p className="text-xs text-neutral-500 mb-4">
        Characters from the Olympus roster, free for every account. Set one as your
        profile character and it represents you on your profile and your public
        Agora page.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {CHARACTERS.map((c) => {
          const active = c.id === selectedId;
          return (
            <button
              key={c.id}
              type="button"
              disabled={busyId !== null}
              aria-pressed={active}
              onClick={() => choose(active ? null : c.id)}
              className="relative rounded-xl overflow-hidden border text-left transition-colors disabled:opacity-60"
              style={{
                borderColor: active ? '#67e8f9' : 'rgba(255,255,255,0.12)',
                background: active ? 'rgba(103,232,249,0.08)' : 'rgba(0,0,0,0.3)',
              }}
            >
              <RosterPortrait character={c} />
              <span className="block px-3 py-2.5">
                <span className="block text-sm font-semibold text-neutral-100 truncate">{c.name}</span>
                <span className="block text-[11px] text-neutral-500 tracking-widest uppercase" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  Roster #{c.queueNumber}
                </span>
              </span>
              {active && (
                <span className="absolute top-2 left-2 text-[10px] px-2 py-1 rounded bg-cyan-300 text-black font-bold tracking-wide">
                  YOUR CHARACTER
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3" role="status" aria-live="polite">
        {selected ? (
          <p className="text-sm text-neutral-300">
            Your character: <span className="font-semibold text-neutral-100">{selected.name}</span>
            <span className="text-neutral-500"> — tap its card again, or Clear, to unset it.</span>
          </p>
        ) : (
          <p className="text-sm text-neutral-500">No character set yet — tap a card to make it yours.</p>
        )}
        {selected && (
          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => choose(null)}
            className="min-h-[44px] px-4 rounded-lg border border-white/15 text-sm text-neutral-300 hover:bg-white/10 disabled:opacity-60"
          >
            Clear
          </button>
        )}
      </div>
      {!accountSync && selected && !note && (
        <p className="text-[11px] text-neutral-500 mt-2">
          Saved on this device for now — account sync for characters switches on with a pending platform update.
        </p>
      )}
      {note && <p className="text-[11px] text-amber-200/80 mt-2">{note}</p>}
    </section>
  );
}
