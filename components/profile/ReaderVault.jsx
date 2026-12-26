'use client';
// Reader Vault — inside the ONE profile (Merlin, Dec 26 2026,
// "tacos" unify). Everything the old /vault page did lives
// here and nowhere else:
//   - reader alias + bio (same legacy `profiles` row, same
//     upsert — your data does not move)
//   - Browse the Alexandria library (manuscripts, first 50)
//   - Saved shelf on this device (same localStorage key)
//   - Open in the reader + copy a share link per artifact
// The duplicate profile card (avatar/email/name editor) is
// gone: Name & colours above is the one identity editor.
// Signed out, the saved shelf still works; browse and alias
// sync say plainly that they need sign-in / the database.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  BOOKMARKS_KEY,
  artifactUrl,
  isSaved,
  parseBookmarks,
  toggleBookmarkList,
} from '@/lib/profile/reader-vault';

const inputCls =
  'w-full min-h-[44px] rounded-lg bg-white/5 border border-white/15 px-4 py-2.5 ' +
  'text-neutral-100 placeholder:text-neutral-600 outline-none focus:border-cyan-300/70';

function loadSaved() {
  try {
    return parseBookmarks(window.localStorage.getItem(BOOKMARKS_KEY));
  } catch {
    return [];
  }
}

export default function ReaderVault() {
  const [tab, setTab] = useState('browse'); // browse | saved
  const [saved, setSaved] = useState([]);
  const [books, setBooks] = useState(null); // null = not loaded yet
  const [browseNote, setBrowseNote] = useState('');
  const [user, setUser] = useState(null);
  const [alias, setAlias] = useState('');
  const [bio, setBio] = useState('');
  const [syncNote, setSyncNote] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    setSaved(loadSaved());
    let cancelled = false;
    (async () => {
      let session = null;
      try {
        ({ data: { session } } = await supabase.auth.getSession());
      } catch {
        if (!cancelled) {
          setBrowseNote('Cloud features are offline — browsing needs the database connection. Your saved artifacts on this device still work under Saved.');
        }
        return;
      }
      if (cancelled) return;
      if (!session || !session.user) {
        setBrowseNote('Sign in to browse the Alexandria library and sync your reader alias. Your saved artifacts on this device still work under Saved.');
        return;
      }
      setUser(session.user);
      try {
        const { data: profile } = await supabase
          .from('profiles').select('*').eq('id', session.user.id).single();
        if (!cancelled && profile) {
          if (profile.alias) setAlias(profile.alias);
          if (profile.bio) setBio(profile.bio);
        }
      } catch { /* reader identity sync unavailable — fields stay editable */ }
      try {
        const { data, error } = await supabase.from('manuscripts').select('*').limit(50);
        if (cancelled) return;
        if (error) throw error;
        setBooks(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) {
          setBrowseNote('Cloud features are offline — the library needs the database connection. Your saved artifacts on this device are still under Saved.');
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const toggleSaved = useCallback((book) => {
    setSaved((prev) => {
      const next = toggleBookmarkList(prev, book);
      try {
        window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch { /* shelf stays in memory for this visit */ }
      return next;
    });
  }, []);

  const share = useCallback(async (book) => {
    try {
      await navigator.clipboard.writeText(window.location.origin + artifactUrl(book.id));
      setCopiedId(book.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch { /* clipboard unavailable — the Open link still works */ }
  }, []);

  const syncReader = useCallback(async () => {
    if (!user) return;
    setSyncNote('Syncing…');
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        alias: alias.trim(),
        bio: bio.trim(),
        updated_at: new Date(),
      });
      setSyncNote(error ? 'Sync failed — try again.' : 'Reader alias and bio synced ✓');
    } catch {
      setSyncNote('Sync failed — the database connection is unavailable.');
    }
  }, [user, alias, bio]);

  const shown = tab === 'saved' ? saved : (books || []);

  return (
    <section aria-label="Reader Vault" className="rounded-2xl border border-cyan-300/20 p-5" style={{
      background: 'linear-gradient(160deg, rgba(0,242,255,0.07), transparent 55%), rgba(255,255,255,0.03)',
    }}>
      <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">Reader Vault</h2>
      <p className="text-xs text-neutral-500 mb-4">
        Your Alexandria reading shelf, on the same one profile. Browse the library,
        save artifacts to this device, and keep your reader alias and bio here.
        Saved artifacts live on this device only — this is your personal shelf, not a store.
      </p>

      <div className="rounded-xl overflow-hidden border border-white/10 mb-4">
        <video src="/assets/vault/holo-hall.mp4" autoPlay loop muted playsInline
          className="w-full h-28 object-cover opacity-70" aria-hidden="true" />
      </div>

      {user ? (
        <div className="flex flex-col gap-3 mb-5">
          <div>
            <label htmlFor="reader-alias" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 block mb-1.5">
              Reader alias
            </label>
            <input id="reader-alias" type="text" value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="What the vault calls you" className={inputCls} />
          </div>
          <div>
            <label htmlFor="reader-bio" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 block mb-1.5">
              Reader bio
            </label>
            <textarea id="reader-bio" value={bio} rows={3}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What are you reading?" className={inputCls} />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button type="button" onClick={syncReader}
              className="min-h-[44px] px-5 rounded-lg border border-cyan-300/60 text-cyan-200 text-sm font-bold tracking-widest uppercase hover:bg-cyan-300/10">
              Sync reader data
            </button>
            {syncNote && <span className="text-xs text-neutral-400" role="status">{syncNote}</span>}
          </div>
          <p className="text-[11px] text-neutral-600">Signed in as {user.email}</p>
        </div>
      ) : (
        <p className="text-xs text-neutral-500 mb-5">
          Sign in to set your reader alias and bio. Your name, colours and picture
          are edited once, in Name &amp; colours above.
        </p>
      )}

      <div className="flex gap-4 mb-4" role="tablist" aria-label="Vault tabs">
        {[['browse', 'Browse'], ['saved', 'Saved']].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="w-16 h-16 rounded-full border text-[11px] font-black tracking-widest uppercase flex items-center justify-center shrink-0"
            style={{
              borderColor: tab === id ? '#00f2ff' : 'rgba(255,255,255,0.2)',
              color: tab === id ? '#a5f3fc' : '#a3a3a3',
              background: tab === id ? 'rgba(0,242,255,0.12)' : 'rgba(255,255,255,0.03)',
            }}>
            {label}
          </button>
        ))}
        <a href="/alexandria"
          className="w-16 h-16 rounded-full border border-white/20 text-[11px] font-black tracking-widest uppercase flex items-center justify-center shrink-0 text-neutral-300 text-center">
          Library
        </a>
      </div>

      {tab === 'browse' && browseNote && (
        <p className="text-sm text-neutral-400">{browseNote}</p>
      )}
      {tab === 'browse' && !browseNote && books === null && (
        <p className="text-sm text-neutral-500">Browsing the library…</p>
      )}
      {tab === 'browse' && books !== null && books.length === 0 && (
        <p className="text-sm text-neutral-500">No artifacts detected in this sector.</p>
      )}
      {tab === 'saved' && saved.length === 0 && (
        <p className="text-sm text-neutral-500">
          Nothing saved yet. Use Save on any artifact in Browse to keep it here.
        </p>
      )}

      {shown.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {shown.map((book) => (
            <article key={String(book.id)} className="rounded-xl border border-white/10 bg-black/30 p-4 flex flex-col gap-2">
              <span className="text-[10px] tracking-[0.25em] uppercase text-cyan-300/80">
                {tab === 'saved' ? 'Saved' : 'Artifact'}
              </span>
              <h3 className="text-base font-bold text-neutral-100">{book.title || 'Untitled'}</h3>
              <p className="text-xs text-neutral-500">By {book.author || 'Unknown'}</p>
              <div className="flex flex-wrap gap-2 mt-auto pt-2">
                <a href={artifactUrl(book.id)} target="_blank" rel="noreferrer"
                  className="min-h-[44px] inline-flex items-center px-4 rounded-lg border border-cyan-300/60 text-cyan-200 text-xs font-bold tracking-widest uppercase">
                  Open reader
                </a>
                <button type="button" onClick={() => share(book)}
                  className="min-h-[44px] px-4 rounded-lg border border-white/15 text-neutral-300 text-xs font-bold tracking-widest uppercase">
                  {copiedId === book.id ? 'Link copied ✓' : 'Share'}
                </button>
                <button type="button" onClick={() => toggleSaved(book)}
                  className="min-h-[44px] px-4 rounded-lg border border-white/15 text-neutral-300 text-xs font-bold tracking-widest uppercase">
                  {isSaved(saved, book.id) ? 'Remove' : 'Save'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
