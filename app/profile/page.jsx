// app/profile/page.jsx — PROFILE: the universal rider identity.
//
// One profile for the whole launcher: character creation/customization
// (rider name, callsign, suit / helmet / tron bike glow colors, avatar
// frame) plus the user's own photos and videos.
//
// Honesty rules:
// - Photos/videos are stored FOR REAL on this device in IndexedDB.
//   Nothing is uploaded anywhere. The page says so in plain words.
// - No telemetry, no phone-home. Everything local — except "My Creations"
//   (your forged items from your signed-in account) and the account
//   identity read (your actual name/avatar from your account profile,
//   Dec 17, 2026) plus avatar sync when you pick a profile photo.
// - Reduced motion: glow pulse is disabled under prefers-reduced-motion.
// - Plain-English labels. Touch targets >= 44px. Page scrolls with
//   Safari bottom-bar clearance.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import OrbControlLink from '@/components/ui/OrbControlLink';
import Image from 'next/image';
import {
  AVATAR_STYLES,
  deleteMediaItem,
  getMediaItem,
  listMediaItems,
  loadProfile,
  saveMediaItem,
  saveProfile,
} from '@/lib/profile';
import {
  registerAllProfileMedia,
  registerProfileMedia,
  unregisterProfileMedia,
} from '@/lib/user-content/bridges';
import DefaultAvatarPicker from '@/components/profile/DefaultAvatarPicker';
import ForgedAvatarPicker from '@/components/profile/ForgedAvatarPicker';
import MiniViewport from '@/components/world-engine/MiniViewport';
import MyCreations from '@/components/profile/MyCreations';
import HubArQr from '@/components/hub/HubArQr';
import BackpackSection from '@/components/profile/BackpackSection';
import MyCharacters from '@/components/profile/MyCharacters';
import MyStorefront from '@/components/profile/MyStorefront';
import CreatorStudio from '@/components/profile/CreatorStudio';
import ReaderVault from '@/components/profile/ReaderVault';
import Achievements from '@/components/profile/Achievements';
import FriendsPanel from '@/components/profile/FriendsPanel';
import OasisAvatarSection from '@/components/profile/OasisAvatarSection';
import PublicProfile from '@/components/profile/PublicProfile';
import { PROFILE_SECTIONS } from '@/lib/profile/unified';
import MyShelf from '@/components/profile/MyShelf';
import MyGreetingShelf from '@/components/greeting-globes/MyGreetingShelf';
import ConnectMuseButton from '@/components/muse-connector/ConnectMuseButton';
import PressGlowStyle from '@/components/wallet/PressGlowStyle';
import { supabase } from '@/lib/supabase';
import { resolveDisplayName, resolveAvatarSource, initialsOf } from '@/lib/profile-identity';

const SUIT_COLORS = [
  '#00f2ff', '#ff2fd6', '#ffd166', '#06d6a0', '#8b5cf6',
  '#f8f9fa', '#ff4d4d', '#3a86ff', '#5c677d', '#0b0b10',
];
const HELMET_COLORS = [
  '#23233a', '#0b0b10', '#3a3a4d', '#8b93a7', '#c0c6d4',
  '#5b3a8c', '#0e4d5c', '#7a1f2b', '#2f5d34', '#b8860b',
];
const GLOW_COLORS = [
  '#00f2ff', '#ff2fd6', '#ffd166', '#06d6a0', '#8b5cf6',
  '#ff4d4d', '#3a86ff', '#7dff5e', '#ff8c42', '#f8f9fa',
];

const FRAME_LABELS = { ring: 'Ring', hex: 'Hex', none: 'None' };

// Designed monogram fallback (Dec 17, 2026): when no photo,
// forged character, default, or account avatar exists, the
// frame shows initials on a lit gradient with the rider's
// colours — never blank, black, or garbage.
function MonogramAvatar({ name, suit, helmet, glow }) {
  return (
    <div
      role="img"
      aria-label={name ? `${name} monogram` : 'Rider monogram'}
      className="w-full h-full grid place-items-center"
      style={{
        background:
          `radial-gradient(circle at 35% 28%, ${glow}55, transparent 62%), ` +
          `linear-gradient(160deg, ${suit} 0%, ${helmet} 58%, #050508 100%), ` +
          'url(/textures/profile/avatar-monogram-backdrop.jpg) center / cover no-repeat',
      }}
    >
      <span className="text-6xl font-black tracking-widest text-white"
        style={{ textShadow: `0 0 22px ${glow}, 0 3px 12px rgba(0,0,0,0.8)` }}>
        {initialsOf(name)}
      </span>
    </div>
  );
}

function AvatarFrame({ frame, glow, size, children, label }) {
  const s = { width: size, height: size };
  if (frame === 'hex') {
    const hex = 'polygon(25% 5%, 75% 5%, 95% 27%, 95% 73%, 75% 95%, 25% 95%, 5% 73%, 5% 27%)';
    return (
      <div aria-label={label} style={{ ...s, clipPath: hex, background: glow, padding: 4 }}>
        <div style={{ width: '100%', height: '100%', clipPath: hex, background: '#0a0a12', overflow: 'hidden' }}>
          {children}
        </div>
      </div>
    );
  }
  if (frame === 'none') {
    return (
      <div aria-label={label} style={{ ...s, borderRadius: 14, overflow: 'hidden', background: '#0a0a12' }}>
        {children}
      </div>
    );
  }
  return (
    <div aria-label={label} style={{
      ...s, borderRadius: '50%', border: `3px solid ${glow}`, padding: 3,
      background:
        `radial-gradient(circle at 50% 30%, ${glow}33, transparent 65%), ` +
        'url(/textures/profile/avatar-frame-wrap.jpg) center / cover no-repeat, #0a0a12',
      boxShadow: `0 0 26px ${glow}44, inset 0 0 18px rgba(0,0,0,0.55)`,
    }}>
      <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

function Swatches({ label, colors, value, onPick, labelledBy }) {
  return (
    <div>
      <div id={labelledBy} className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 mb-2">
        {label}
      </div>
      <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const active = c.toLowerCase() === String(value).toLowerCase();
          return (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${label} ${c}`}
              onClick={() => onPick(c)}
              className="min-h-[44px] min-w-[44px] rounded-full border-2 transition-transform"
              style={{
                background: c,
                borderColor: active ? '#ffffff' : 'rgba(255,255,255,0.18)',
                transform: active ? 'scale(1.12)' : 'scale(1)',
                boxShadow: active ? `0 0 14px ${c}` : 'none',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

const inputCls =
  'w-full min-h-[44px] rounded-lg bg-white/5 border border-white/15 px-4 py-2.5 ' +
  'text-neutral-100 placeholder:text-neutral-600 outline-none focus:border-cyan-300/70';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [publicView, setPublicView] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('user') || q.get('username')) {
      setPublicView({ userId: q.get('user'), username: q.get('username'), business: q.get('v') === 'business' });
    }
  }, []);


  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved
  const [media, setMedia] = useState([]);
  const [urls, setUrls] = useState({});
  const [photoUrl, setPhotoUrl] = useState(null);
  // The forged character picked as the avatar (the creation row behind
  // profile.forgedAvatarId, reported by ForgedAvatarPicker once its
  // list loads) and whether that report has landed yet.
  const [forgedAvatar, setForgedAvatar] = useState(null);
  const [forgedState, setForgedState] = useState('loading'); // loading | signed-out | loaded | error
  const onForgedSelected = useCallback((creation, meta) => {
    setForgedAvatar(creation || null);
    setForgedState(meta && meta.state ? meta.state : 'loaded');
  }, []);
  const [viewerId, setViewerId] = useState(null);
  // Account identity (Dec 17, 2026): the signed-in account's own
  // profile row + auth user, so the panel shows the actual name
  // (Merlin) instead of "Unnamed rider" when the device-local
  // rider name is empty, and the account avatar can stand in.
  const [accountProfile, setAccountProfile] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [avatarSyncNote, setAvatarSyncNote] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const saveTimer = useRef(null);
  const dirtyRef = useRef(false);

  // Load profile + media on mount. Existing gallery uploads are registered
  // into the shared user-content pool exactly once (dedupe by id).
  useEffect(() => {
    setProfile(loadProfile());
    listMediaItems()
      .then((list) => {
        setMedia(list);
        registerAllProfileMedia(list, getMediaItem).catch(() => {});
      })
      .catch(() => setMedia([]));
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (cancelled || !session || !session.user) return;
        setAuthUser(session.user);
        const res = await fetch('/api/profiles/me', {
          headers: { Authorization: 'Bearer ' + session.access_token },
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && data.profiles && data.profiles.personal) {
          setAccountProfile(data.profiles.personal);
        }
      } catch { /* device-local profile still renders honestly */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // Revoke object URLs on unmount.
  useEffect(() => {
    const snapshot = urls;
    return () => {
      Object.values(snapshot).forEach((u) => {
        try { URL.revokeObjectURL(u); } catch { /* noop */ }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced autosave.
  useEffect(() => {
    if (!profile || !dirtyRef.current) return;
    setSaveState('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      setProfile((p) => saveProfile(p));
      dirtyRef.current = false;
      setSaveState('saved');
    }, 700);
  }, [profile]);

  const patch = useCallback((fields) => {
    dirtyRef.current = true;
    setProfile((p) => ({ ...p, ...fields }));
  }, []);

  // Load thumbnail URLs for media items as they appear.
  useEffect(() => {
    let cancelled = false;
    media.forEach((m) => {
      if (urls[m.id]) return;
      getMediaItem(m.id)
        .then((item) => {
          if (!item || cancelled) return;
          setUrls((u) => ({ ...u, [m.id]: item.url }));
        })
        .catch(() => {});
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media]);

  // Resolve the chosen profile photo.
  useEffect(() => {
    let cancelled = false;
    const id = profile && profile.profilePhotoId;
    if (!id) { setPhotoUrl(null); return; }
    getMediaItem(id)
      .then((item) => {
        if (cancelled) return;
        if (item && item.kind === 'photo') setPhotoUrl(item.url);
        else {
          setPhotoUrl(null);
          patch({ profilePhotoId: null }); // stale reference: clear it
        }
      })
      .catch(() => { if (!cancelled) setPhotoUrl(null); });
    return () => { cancelled = true; };
  }, [profile && profile.profilePhotoId, patch]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshMedia = useCallback(() => {
    listMediaItems().then(setMedia).catch(() => {});
  }, []);

  // Avatar upload/change (Dec 17, 2026): a photo picked as the
  // rider picture also uploads to the account (existing
  // /api/profiles/upload-url path) and PATCHes avatar_url, so
  // profile, Agora and people all show the same face. Honest
  // note either way — device-only when signed out or on error.
  const syncAvatarToAccount = useCallback(async (file) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.access_token) {
        setAvatarSyncNote('Saved on this device. Sign in and pick it again to sync it to your account everywhere.');
        return;
      }
      const auth = { Authorization: 'Bearer ' + session.access_token };
      const upRes = await fetch('/api/profiles/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ kind: 'avatar', contentType: file.type, sizeBytes: file.size }),
      });
      const up = await upRes.json().catch(() => ({}));
      if (!upRes.ok || !up.uploadUrl) throw new Error(up.error || 'The avatar upload could not start.');
      const put = await fetch(up.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });
      if (!put.ok) throw new Error('The avatar file did not upload. Try again.');
      const patchRes = await fetch('/api/profiles/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ type: 'personal', avatar_url: up.publicUrl }),
      });
      const patched = await patchRes.json().catch(() => ({}));
      if (!patchRes.ok || patched.ok === false) {
        throw new Error(patched.error || 'The avatar uploaded but could not be saved to your profile.');
      }
      setAccountProfile((prev) => ({ ...(prev || {}), avatar_url: up.publicUrl }));
      setAvatarSyncNote('Avatar saved to your account — it now shows on your profile, Agora and people pages.');
    } catch (err) {
      setAvatarSyncNote(
        'Avatar saved on this device, but account sync failed: '
        + (err && err.message ? err.message : 'unknown error')
        + ' Pick the photo again to retry.'
      );
    }
  }, []);

  const onFiles = useCallback(async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setUploadError('');
    try {
      for (const f of files) {
        // eslint-disable-next-line no-await-in-loop
        const mediaId = await saveMediaItem(f);
        // Register the new upload in the shared user-content pool (best-effort).
        try {
          // eslint-disable-next-line no-await-in-loop
          const full = await getMediaItem(mediaId);
          if (full && full.blob) {
            // eslint-disable-next-line no-await-in-loop
            await registerProfileMedia(
              { id: mediaId, kind: full.kind, name: full.name, createdAt: full.createdAt },
              full.blob
            );
          }
        } catch { /* pool registration must never break uploads */ }
      }
      refreshMedia();
      const firstPhoto = files.find((f) => (f.type || '').startsWith('image/'));
      if (firstPhoto) {
        setAvatarSyncNote('Photo added below — open it and tap “Use as profile photo” to make it your avatar everywhere.');
      }
    } catch (err) {
      setUploadError(
        'That file could not be added: '
        + (err && err.message ? err.message : 'unknown error')
        + ' Nothing was saved — try another photo.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }, [refreshMedia]);

  const removeMedia = useCallback(async (id) => {
    await deleteMediaItem(id).catch(() => {});
    unregisterProfileMedia(id).catch(() => {}); // drop from the shared pool too
    setUrls((u) => {
      const next = { ...u };
      if (next[id]) {
        try { URL.revokeObjectURL(next[id]); } catch { /* noop */ }
        delete next[id];
      }
      return next;
    });
    setMedia((list) => list.filter((m) => m.id !== id));
    setViewerId(null);
    setConfirmDelete(false);
    setProfile((p) => {
      if (p && p.profilePhotoId === id) {
        dirtyRef.current = true;
        return { ...p, profilePhotoId: null };
      }
      return p;
    });
  }, []);

  const randomize = useCallback(() => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    patch({ suitColor: pick(SUIT_COLORS), helmetColor: pick(HELMET_COLORS), bikeGlow: pick(GLOW_COLORS) });
  }, [patch]);

  if (publicView) return <PublicProfile {...publicView} />;
  if (!profile) {
    return (
      <div className="min-h-dvh bg-[#050508] text-neutral-200 flex items-center justify-center">
        <p className="tracking-[0.3em] uppercase text-xs text-neutral-500">Loading profile…</p>
      </div>
    );
  }

  const viewer = viewerId ? media.find((m) => m.id === viewerId) : null;

  // One live preview, first picture that exists wins: your uploaded photo,
  // then your forged character (a live 3D render from its forge params),
  // then a picked default avatar (or your profile character), then the
  // drawn rider in your colours. Picking any one clears the others, so
  // at most one picture source is ever set.
  const accountAvatarUrl = accountProfile && accountProfile.avatar_url
    ? accountProfile.avatar_url : null;
  const previewImage = photoUrl || profile.defaultAvatar || accountAvatarUrl || null;

  // A forged character has no image — its preview is the live
  // MiniViewport render of the creation's generation_params.
  const showForgedPreview = !photoUrl && !profile.defaultAvatar && !!forgedAvatar;

  // Actual name first (device pick -> account profile -> username
  // -> auth metadata); "Unnamed rider" only when none exists.
  const identity = resolveDisplayName({
    localName: profile.displayName,
    accountProfile,
    authUser,
  });
  const avatarSource = resolveAvatarSource({
    photoUrl,
    forgedAvatar: showForgedPreview ? forgedAvatar : null,
    defaultAvatar: profile.defaultAvatar,
    accountAvatarUrl,
  });

  return (
    <div className="profile-makeover min-h-dvh text-neutral-200" style={{
      background:
        'radial-gradient(1100px 520px at 50% -8%, rgba(56,189,248,0.16), transparent 62%), ' +
        'radial-gradient(800px 420px at 88% 12%, rgba(251,191,36,0.10), transparent 60%), ' +
        'linear-gradient(180deg, #070a18 0%, #050508 46%)',
    }}>
      <PressGlowStyle scope="profile-makeover" />
      <style>{`
        .profile-makeover section {
          box-shadow: 0 0 26px rgba(56,189,248,0.07), inset 0 0 30px rgba(143,216,255,0.04);
        }
        .rider-glow { animation: riderPulse 3.2s ease-in-out infinite; }
        @keyframes riderPulse { 0%,100% { opacity: 0.55; } 50% { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .rider-glow { animation: none; } }
      `}</style>

      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-[#050508]/90 backdrop-blur border-b border-white/10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Client-side nav keeps the root layout — and the radio — alive. */}
          <OrbControlLink href="/" label="All satellites" accent="#7dd3fc" />
          <div className="text-right">
            <div className="text-[10px] tracking-[0.3em] uppercase text-cyan-300/80">Universal</div>
            <h1 className="text-lg font-bold tracking-widest">PROFILE</h1>
          </div>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 pt-6 pb-10 flex flex-col gap-6">
        <nav aria-label="Profile sections" className="flex gap-3 overflow-x-auto pb-1 pr-20">
          {PROFILE_SECTIONS.map((sec) => (
            <a key={sec.id} href={`#${sec.id}`} className="flex flex-col items-center gap-1 shrink-0">
              <span className="w-12 h-12 rounded-full border border-cyan-300/50 bg-cyan-950/60 text-cyan-200 font-black flex items-center justify-center">{sec.label[0]}</span>
              <span className="text-[10px] uppercase tracking-widest text-neutral-300">{sec.label}</span>
            </a>
          ))}
        </nav>
        <OasisAvatarSection />
        {/* Your rider — the whole avatar setup in one panel: the live
            preview stays front and centre, and every control that shapes
            it (name, callsign, frame, colours, picture) lives here, so
            setting up a rider takes no scrolling around the page. */}
        <section id="identity" aria-label="Name and colours" className="rounded-2xl border border-cyan-300/25 p-5" style={{
          background:
            'linear-gradient(180deg, rgba(5,8,20,0.30), rgba(5,8,20,0.90) 62%), ' +
            'url(/textures/wallet/profile-hero-rider.jpg) center 22% / cover no-repeat, rgba(255,255,255,0.03)',
          boxShadow: '0 0 34px rgba(56,189,248,0.18), inset 0 0 44px rgba(56,189,248,0.08)',
        }}>
          <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">Name &amp; colours</h2>
          <p className="text-xs text-neutral-500 mb-4">Your name and colours on the same one profile. Your Oasis avatar above is your face everywhere.</p>

          <div className="flex flex-col sm:flex-row gap-5">
            <div className="shrink-0 mx-auto sm:mx-0 text-center">
              <AvatarFrame frame={profile.avatarStyle} glow={profile.bikeGlow} size={180} label="Your rider preview">
                {photoUrl ? (
                  <Image src={photoUrl} alt="Your rider" width={360} height={360} unoptimized className="w-full h-full object-cover" />
                ) : showForgedPreview ? (
                  <div className="relative w-full h-full">
                    <MiniViewport category="character" params={forgedAvatar.generation_params || {}} />
                  </div>
                ) : previewImage ? (
                  <Image src={previewImage} alt="Your rider" width={360} height={360} unoptimized className="w-full h-full object-cover" />
                ) : (
                  <MonogramAvatar name={identity.name} suit={profile.suitColor} helmet={profile.helmetColor} glow={profile.bikeGlow} />
                )}
              </AvatarFrame>
              <div className="text-lg font-bold truncate mt-3 max-w-[180px] mx-auto">{identity.name}</div>
              {identity.source !== 'device' && identity.source !== 'fallback' && (
                <div className="text-[11px] text-neutral-500">from your account profile</div>
              )}
              <div className="text-sm text-neutral-400 tracking-widest uppercase">
                {profile.callsign ? `“${profile.callsign}”` : 'No callsign yet'}
              </div>
              <div className="text-[11px] text-neutral-500 mt-1 h-4" role="status" aria-live="polite">
                {saveState === 'saving' && 'Saving…'}
                {saveState === 'saved' && <span className="text-emerald-300">Saved</span>}
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-4 min-w-0">
              <div>
                <label htmlFor="displayName" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 block mb-1.5">
                  Rider name
                </label>
                <input id="displayName" type="text" maxLength={60} value={profile.displayName}
                  onChange={(e) => patch({ displayName: e.target.value })}
                  placeholder={identity.source === 'fallback' ? 'What should the launcher call you?' : identity.name} className={inputCls} />
              </div>
              <div>
                <label htmlFor="callsign" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 block mb-1.5">
                  Callsign
                </label>
                <input id="callsign" type="text" maxLength={24} value={profile.callsign}
                  onChange={(e) => patch({ callsign: e.target.value })}
                  placeholder="e.g. NIGHTFALL" className={inputCls + ' uppercase'} />
              </div>
              <div>
                <div className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 mb-2">Avatar frame</div>
                <div className="flex gap-2" role="radiogroup" aria-label="Avatar frame">
                  {AVATAR_STYLES.map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={profile.avatarStyle === s}
                      onClick={() => patch({ avatarStyle: s })}
                      className="min-h-[44px] px-4 rounded-lg border text-sm tracking-widest uppercase transition-colors"
                      style={{
                        borderColor: profile.avatarStyle === s ? profile.bikeGlow : 'rgba(255,255,255,0.15)',
                        color: profile.avatarStyle === s ? '#fff' : '#a3a3a3',
                        background: profile.avatarStyle === s ? 'rgba(255,255,255,0.08)' : 'transparent',
                      }}>
                      {FRAME_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={randomize}
                className="min-h-[44px] self-start px-4 rounded-lg border border-white/15 text-sm text-neutral-300 hover:bg-white/10">
                Surprise me — random colors
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <Swatches labelledBy="suitLabel" label="Suit color" colors={SUIT_COLORS}
              value={profile.suitColor} onPick={(c) => patch({ suitColor: c })} />
            <Swatches labelledBy="helmetLabel" label="Helmet color" colors={HELMET_COLORS}
              value={profile.helmetColor} onPick={(c) => patch({ helmetColor: c })} />
            <Swatches labelledBy="glowLabel" label="Tron bike glow" colors={GLOW_COLORS}
              value={profile.bikeGlow} onPick={(c) => patch({ bikeGlow: c })} />
          </div>

          {/* Picture — pick a default, use your character, or upload your own. */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <div className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 mb-1">Picture</div>
            <p className="text-xs text-neutral-500 mb-4">
              What shows in the preview above. A photo beats a forged avatar;
              a forged avatar beats a default avatar; a default avatar beats
              the drawn rider.
            </p>
            <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden"
              onChange={onFiles} aria-label="Choose photos or videos" />
            <button type="button" onClick={() => fileRef.current && fileRef.current.click()}
              disabled={uploading}
              className="min-h-[44px] px-5 rounded-lg bg-cyan-300/90 text-black text-sm font-bold tracking-widest uppercase hover:bg-cyan-200 disabled:opacity-50">
              {uploading ? 'Adding…' : 'Add photos / videos'}
            </button>
            {uploadError && <p className="text-xs text-red-300 mt-2" role="alert">{uploadError}</p>}
            {avatarSyncNote && <p className="text-xs text-cyan-200/90 mt-2" role="status">{avatarSyncNote}</p>}
            {avatarSource === 'account' && (
              <p className="text-[11px] text-neutral-500 mt-2">Showing your account avatar — the same picture Agora and people see.</p>
            )}
            {avatarSource === 'monogram' && (
              <p className="text-[11px] text-neutral-500 mt-2">Showing your monogram — add a photo, pick a default, or forge a character to replace it.</p>
            )}
            <div className="mt-5">
              <DefaultAvatarPicker
                value={profile.defaultAvatar || null}
                onPick={(src) => patch({ defaultAvatar: profile.defaultAvatar === src ? null : src, profilePhotoId: null, forgedAvatarId: null })}
              />
              <p className="text-[11px] text-neutral-500 mt-2">
                {profile.profilePhotoId
                  ? 'Using your photo as your rider picture.'
                  : profile.forgedAvatarId
                    ? forgedState === 'loaded' && forgedAvatar
                      ? `Using your forged character “${forgedAvatar.display_name || 'Untitled character'}” as your rider picture.`
                      : forgedState === 'signed-out'
                        ? 'Your forged character needs sign-in to show — pick another picture, or sign in.'
                        : forgedState === 'error'
                          ? 'Your forged character could not be loaded — pick another picture, or try again below.'
                          : forgedState === 'loaded'
                            ? 'That forged character is gone from your account — pick another picture.'
                            : 'Loading your forged character…'
                    : profile.defaultAvatar
                      ? 'Using a default avatar. Upload a photo above to use your own instead.'
                      : 'No photo yet — pick a default avatar, forge your own, or upload a photo.'}
              </p>
            </div>
            <div className="mt-5 pt-5 border-t border-white/10">
              <ForgedAvatarPicker
                value={profile.forgedAvatarId || null}
                onPick={(id) => patch({ forgedAvatarId: profile.forgedAvatarId === id ? null : id, profilePhotoId: null, defaultAvatar: null })}
                onSelectedCreation={onForgedSelected}
              />
            </div>
          </div>
        </section>

        {/* Photos & videos — your gallery. Photos are added from Your rider
            above; they land here, and any photo can become your rider
            picture from its viewer. */}
        <section id="photos" aria-label="Photos and videos" className="scroll-mt-24 rounded-2xl border border-amber-300/20 p-5" style={{
          background: 'linear-gradient(160deg, rgba(251,191,36,0.07), transparent 55%), rgba(255,255,255,0.03)',
        }}>
          <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">Photos &amp; videos</h2>
          <p className="text-xs text-neutral-500 mb-4">
            Yours, kept on this device in private browser storage. Nothing is uploaded
            anywhere — personal cloud sync arrives later with your own storage bucket.
            Add photos from Your rider above; they land here.
          </p>

          {media.length === 0 ? (
            <p className="text-sm text-neutral-500 mt-4">Nothing here yet — add your first photo or video from Your rider above.</p>
          ) : (
            <>
              <p className="text-[11px] text-neutral-500 tracking-widest uppercase mt-4 mb-2">
                {media.length} item{media.length === 1 ? '' : 's'} on this device
              </p>
              <div className="grid grid-cols-3 gap-2">
                {media.map((m) => (
                  <button key={m.id} type="button" onClick={() => { setViewerId(m.id); setConfirmDelete(false); }}
                    aria-label={`Open ${m.kind} ${m.name}`}
                    className="relative aspect-square rounded-lg overflow-hidden bg-black/40 border border-white/10 min-h-[44px]">
                    {m.kind === 'video' ? (
                      urls[m.id] ? (
                        <video src={urls[m.id]} muted playsInline preload="metadata"
                          className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-neutral-600 text-xs">video…</span>
                      )
                    ) : urls[m.id] ? (
                      <Image src={urls[m.id]} alt={m.name} fill sizes="(max-width: 768px) 50vw, 33vw" unoptimized className="object-cover" />
                    ) : (
                      <span className="text-neutral-600 text-xs">photo…</span>
                    )}
                    {m.kind === 'video' && (
                      <span className="absolute bottom-1 right-1 text-[10px] px-1.5 py-0.5 rounded bg-black/70 text-neutral-200">
                        VIDEO
                      </span>
                    )}
                    {profile.profilePhotoId === m.id && m.kind === 'photo' && (
                      <span className="absolute top-1 left-1 text-[10px] px-1.5 py-0.5 rounded bg-cyan-300/90 text-black font-bold">
                        PROFILE
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {/* The Backpack (Merlin, 2026-10-23) — the pack that follows
            the traveller into every realm: forged weapons, Earth 2
            field finds, the live currency header, and its chosen
            style. Account-persisted via /api/ui-state when signed
            in; device-local when not (the section says which). */}
        <div id="wallet" className="scroll-mt-24"><BackpackSection /></div>

        {/* My Creations — server-backed forge items (the one section that
            talks to the network: your creations live on your account). */}
        <div id="creations" className="scroll-mt-24"><MyCreations /></div>

        {/* Connect Muse — the one in-Olympus step of the connector
            setup (Merlin, Nov 27, 2026): register the account here
            with the live session, then copy the setup prompt below
            and paste it to Muse. No key anywhere — Supabase is the
            gatekeeper (key placement dropped Nov 27 ~04:15); the
            prompt is copyable in-app (Nov 27 ~04:16). */}
        <div id="connect-Muse" className="scroll-mt-24"><ConnectMuseButton /></div>

        {/* AR hub in the sky — scan QR, look at sky (Merlin Dec 20) */}
        <div id="ar-hub" className="scroll-mt-24"><HubArQr /></div>

        {/* Characters — the platform roster from the Olympus 3D
            generator. Pick one as your profile character; the pick is
            stored on your account (device-local until the character
            column's platform update lands). Signed-in only. */}
        <div id="characters" className="scroll-mt-24"><MyCharacters /></div>

        {/* My Storefront — the creator's public Omega Store page (their
            Custom Designer products for sale), plus design/marketplace
            links. Renders only when signed in. */}
        <div id="storefront" className="scroll-mt-24"><MyStorefront /></div>

        {/* Creator Studio — folded in from /creator (Dec 26 2026
            tacos unify): steps, earnings, world sale listings. */}
        <div id="creator" className="scroll-mt-24"><CreatorStudio /></div>

        {/* Reader Vault — folded in from /vault (Dec 26 2026
            tacos unify): Alexandria shelf + reader alias/bio. */}
        <div id="vault" className="scroll-mt-24"><ReaderVault /></div>

        {/* Achievements — Vecna Slayer milestones, Olympian Scholar, … */}
        <div id="friends" className="scroll-mt-24"><FriendsPanel /></div>
        <div id="achievements" className="scroll-mt-24"><Achievements /></div>

        {/* My Shelf — the user's own Krampus snow globes on a 3D shelf
            (Merlin, Dec 2 ~01:30): wooden shelves, red velvet behind,
            Christmas balls and a stocking; a globe claimed in the
            Krampus world appears here, left to right in claim order,
            with a copy-share-link control under each globe. */}
        <div id="shelf" className="scroll-mt-24"><MyShelf /></div>

        {/* My Greeting Shelf — the user's bought + received greeting
            globes (Greeting Globes, Dec 2, 2026): $1.00 each,
            shareable with a friend; a shared globe saved from a
            link lands here too, with a copy-share-link control. */}
        <div id="greeting-globes" className="scroll-mt-24"><MyGreetingShelf /></div>

        <p className="text-[11px] text-neutral-600 text-center px-6">
          This profile lives in your browser on this device. It travels with you
          once your personal storage bucket is ready. Your creations are saved
          to your signed-in account and show up wherever you sign in.
        </p>
      </main>

      {/* Viewer */}
      {viewer && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog" aria-modal="true" aria-label={`${viewer.kind} viewer`}
          onClick={() => { setViewerId(null); setConfirmDelete(false); }}>
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0a0a12] p-4"
            onClick={(e) => e.stopPropagation()}>
            <div className="rounded-xl overflow-hidden bg-black max-h-[60vh] flex items-center justify-center">
              {viewer.kind === 'video' ? (
                urls[viewer.id] ? (
                  <video src={urls[viewer.id]} controls playsInline className="w-full max-h-[60vh]" />
                ) : (
                  <p className="text-neutral-500 text-sm p-8">Loading video…</p>
                )
              ) : urls[viewer.id] ? (
                <Image src={urls[viewer.id]} alt={viewer.name} width={1200} height={900} unoptimized className="w-full h-auto max-h-[60vh] object-contain" />
              ) : (
                <p className="text-neutral-500 text-sm p-8">Loading photo…</p>
              )}
            </div>
            <p className="text-xs text-neutral-500 truncate mt-3 mb-3">{viewer.name}</p>
            <div className="flex flex-wrap gap-2">
              {viewer.kind === 'photo' && (
                <button type="button"
                  onClick={async () => {
                    patch({ profilePhotoId: viewer.id, defaultAvatar: null, forgedAvatarId: null });
                    setViewerId(null);
                    const full = await getMediaItem(viewer.id).catch(() => null);
                    if (full && full.blob) {
                      const blob = full.blob;
                      const file = new Blob([blob], { type: blob.type || full.mime || 'image/jpeg' });
                      syncAvatarToAccount(file);
                    }
                  }}
                  className="min-h-[44px] px-4 rounded-lg bg-cyan-300/90 text-black text-sm font-bold hover:bg-cyan-200">
                  {profile.profilePhotoId === viewer.id ? 'This is your profile photo ✓' : 'Use as profile photo'}
                </button>
              )}
              <button type="button"
                onClick={() => {
                  if (confirmDelete) removeMedia(viewer.id);
                  else setConfirmDelete(true);
                }}
                className={`min-h-[44px] px-4 rounded-lg border text-sm ${
                  confirmDelete
                    ? 'border-red-400 bg-red-500/20 text-red-200'
                    : 'border-white/15 text-neutral-300 hover:bg-white/10'
                }`}>
                {confirmDelete ? 'Tap again to confirm delete' : 'Delete'}
              </button>
              <button type="button" onClick={() => { setViewerId(null); setConfirmDelete(false); }}
                className="min-h-[44px] px-4 rounded-lg border border-white/15 text-sm text-neutral-300 hover:bg-white/10 ml-auto">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" className="player-clear" />
    </div>
  );
}
