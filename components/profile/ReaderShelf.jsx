// components/profile/ReaderShelf.jsx — Your reading shelf (Merlin Dec 19).
// The old Alexandria vault, compartmentalized into the ONE profile:
// Library / Borrowed / Saved / Browse in one plain section. Data stays
// on this device in the same keys it always used (lib/profile/
// reader-shelf.js); Alexandria bookmarks merge into Saved. Private by
// default — sharing sends one book at a time, never the whole shelf.
'use client';
import { useEffect, useRef, useState } from 'react';
import DefaultAvatarPicker from '@/components/profile/DefaultAvatarPicker';
import { supabase } from '@/lib/supabase';
import { mergeHouseBooks } from '@/lib/alexandria/house-books';
import {
  READER_TABS, READER_VAULT_KEY, READER_BOOKMARKS_KEY,
  loadReaderShelf, serializeReaderShelf, addBook, removeBook,
  restoreBook, dueLabel, shareText,
} from '@/lib/profile/reader-shelf';
import { readerWrap } from '@/lib/profile/reader-wraps';

const plate = (id, dark = 0.92) => ({
  backgroundImage: `linear-gradient(rgba(8,10,18,${dark}),rgba(8,10,18,${dark})), url(${readerWrap(id)})`,
  backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#0a0d16',
});
const inputCls = 'w-full min-w-0 min-h-[44px] rounded-lg bg-[#0a0c14] border border-white/20 px-3 py-2.5 text-neutral-100 placeholder:text-neutral-500 outline-none focus:border-amber-300/80';

function Orb({ label, wrap, onClick, href, active, glyph }) {
  const face = (
    <span className="w-14 h-14 rounded-full border-2 flex items-center justify-center text-lg font-black text-amber-100 shrink-0"
      style={{ ...plate(wrap, active ? 0.45 : 0.72), borderColor: active ? '#ffd166' : 'rgba(255,209,102,0.55)',
        boxShadow: active ? '0 0 16px rgba(255,209,102,0.55)' : 'none' }} aria-hidden="true">{glyph}</span>
  );
  const inner = <>{face}<span className="text-[10px] uppercase tracking-widest text-neutral-200 text-center leading-tight">{label}</span></>;
  const cls = 'flex flex-col items-center gap-1 w-[72px] shrink-0 bg-transparent border-0 cursor-pointer p-0';
  return href
    ? <a href={href} className={cls} aria-label={label}>{inner}</a>
    : <button type="button" className={cls} onClick={onClick} aria-label={label} aria-pressed={active || undefined}>{inner}</button>;
}

export default function ReaderShelf() {
  const [state, setState] = useState(null);
  const [tab, setTab] = useState('library');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [days, setDays] = useState(14);
  const [note, setNote] = useState('');
  const [undo, setUndo] = useState(null);
  const [browse, setBrowse] = useState(null); // null=not loaded, []=empty
  const [browseError, setBrowseError] = useState('');
  const [query, setQuery] = useState('');
  const fileRef = useRef(null);
  const undoTimer = useRef(null);

  useEffect(() => {
    try { setState(loadReaderShelf(window.localStorage)); }
    catch { setState(loadReaderShelf({ getItem: () => null })); }
  }, []);

  useEffect(() => {
    if (!state) return;
    try { window.localStorage.setItem(READER_VAULT_KEY, serializeReaderShelf(state)); } catch { /* full/blocked: note on save */ }
  }, [state]);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  if (!state) return <p className="text-sm text-neutral-400">Opening your reading shelf…</p>;

  const patch = (p) => setState((s) => ({ ...s, ...p }));
  const say = (msg) => { setNote(msg); };

  const saveNow = () => {
    try {
      window.localStorage.setItem(READER_VAULT_KEY, serializeReaderShelf(state));
      say('Saved on this device.');
    } catch { say('This device would not save — storage may be full or blocked.'); }
  };

  const onAvatarFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > 600 * 1024) { say('That picture is too large — pick one under 600 KB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { patch({ avatar: String(reader.result) }); say('Reader picture updated.'); };
    reader.readAsDataURL(f);
  };

  const add = () => {
    const r = addBook(state, tab, { title, author, dueDays: days });
    if (r.error) { say(r.error); return; }
    setState(r.state); setTitle(''); setAuthor('');
    say(`Added to ${(READER_TABS.find((t) => t.id === tab) || {}).label}.`);
  };

  const remove = (book) => {
    const r = removeBook(state, tab, book.id);
    if (!r.removed) return;
    setState(r.state);
    setUndo({ tab, book: r.removed, index: r.index });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 8000);
    say(`Removed “${book.title}”.`);
  };

  const share = async (book) => {
    const text = shareText(book);
    try {
      if (navigator.share) { await navigator.share({ title: book.title, text }); say('Shared.'); }
      else { await navigator.clipboard.writeText(text); say('Copied — paste it anywhere to share.'); }
    } catch { say('Sharing was cancelled or blocked on this device.'); }
  };

  const loadBrowse = async () => {
    setBrowseError('');
    try {
      const { data, error } = await supabase.from('manuscripts').select('*').limit(100);
      if (error) throw error;
      setBrowse(mergeHouseBooks(data || []));
    } catch {
      const house = mergeHouseBooks([]);
      if (house.length) { setBrowse(house); setBrowseError('The full library could not load — showing free house books. Your shelf still works.'); }
      else { setBrowse([]); setBrowseError('The library could not load. Check your connection and try again. Your shelf still works.'); }
    }
  };

  const openTab = (id) => { setTab(id); if (id === 'browse' && browse === null) loadBrowse(); };

  const savedIds = new Set(state.vault.saved.map((b) => String(b.id)));
  const toggleSaved = (book) => {
    const entry = { id: String(book.id), title: book.title || 'Untitled', author: book.author || 'Unknown' };
    let marks = [];
    try { marks = JSON.parse(window.localStorage.getItem(READER_BOOKMARKS_KEY) || '[]'); } catch { marks = []; }
    if (savedIds.has(entry.id)) {
      marks = marks.filter((b) => String(b.id) !== entry.id);
      setState((s) => ({ ...s, vault: { ...s.vault, saved: s.vault.saved.filter((b) => String(b.id) !== entry.id) } }));
      say(`Removed “${entry.title}” from Saved.`);
    } else {
      if (!marks.some((b) => String(b.id) === entry.id)) marks.push(entry);
      setState((s) => ({ ...s, vault: { ...s.vault, saved: [...s.vault.saved, entry] } }));
      say(`Saved “${entry.title}” to your reading shelf.`);
    }
    try { window.localStorage.setItem(READER_BOOKMARKS_KEY, JSON.stringify(marks)); } catch { /* shelf copy still saved */ }
  };

  const books = tab === 'browse' ? [] : state.vault[tab] || [];
  const browseShown = (browse || []).filter((b) =>
    !query.trim() || `${b.title} ${b.author}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <section aria-label="Your reading shelf" className="rounded-2xl border border-amber-300/30 p-5 min-w-0" style={plate('shelf-plate', 0.94)}>
      <h2 className="text-xl font-black tracking-wide mb-1" style={{
        backgroundImage: `url(${readerWrap('letter-wrap')})`, backgroundSize: 'cover',
        WebkitBackgroundClip: 'text', backgroundClip: 'text', color: '#ffd166',
      }}>Your reading shelf</h2>
      <p className="text-sm text-neutral-300 mb-4">
        Books you own, borrowed, and saved — part of your one profile.
        Everything here stays on this device and is private unless you share a book.
      </p>

      {note && <p role="status" className="text-sm text-amber-100 border border-amber-300/40 rounded-lg px-3 py-2 mb-4 bg-[#14100a]">{note}</p>}
      {undo && (
        <div className="flex items-center gap-3 border border-white/20 rounded-lg px-3 py-2 mb-4 bg-[#0a0c14]">
          <span className="text-sm text-neutral-200 min-w-0 break-words">Removed “{undo.book.title}”.</span>
          <button type="button" className="ml-auto min-h-[44px] px-4 rounded-full border border-amber-300/70 text-amber-100 font-bold shrink-0"
            onClick={() => { setState((s) => restoreBook(s, undo.tab, undo.book, undo.index)); setUndo(null); say('Put back on your shelf.'); }}>
            Undo
          </button>
        </div>
      )}

      {/* Who you are as a reader */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-20 h-20 rounded-full border-2 border-amber-300/70 overflow-hidden shrink-0 grid place-items-center bg-[#0a0c14]"
            style={plate('avatar-ring', 0.55)}>
            {state.avatar
              ? <img src={state.avatar} alt="Your reader picture" className="w-full h-full object-cover" />
              : <span className="text-3xl" aria-hidden="true">📖</span>}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-neutral-100 break-words">{state.alias || 'Anonymous Reader'}</div>
            <div className="text-sm text-neutral-400 break-words">{state.bio || 'No bio yet — say what you are reading.'}</div>
          </div>
        </div>
        <div>
          <label htmlFor="reader-alias" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">Reading name</label>
          <input id="reader-alias" className={inputCls} maxLength={40} value={state.alias}
            onChange={(e) => patch({ alias: e.target.value })} placeholder="e.g. Night Owl" />
        </div>
        <div>
          <label htmlFor="reader-email" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">Email (optional — stays on this device)</label>
          <input id="reader-email" type="email" className={inputCls} maxLength={80} value={state.email}
            onChange={(e) => patch({ email: e.target.value })} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="reader-bio" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">About you</label>
          <textarea id="reader-bio" className={inputCls} rows={3} maxLength={500} value={state.bio}
            onChange={(e) => patch({ bio: e.target.value })} placeholder="What are you reading?" />
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onAvatarFile} aria-label="Upload profile picture" />
        <div className="flex flex-wrap gap-2 pr-16">
          <Orb label="Picture" wrap="avatar-ring" glyph="◉" onClick={() => fileRef.current && fileRef.current.click()} />
          <Orb label="Save" wrap="save-orb" glyph="✓" onClick={saveNow} />
          <Orb label="Alexandria" wrap="alexandria-orb" glyph="⌂" href="/alexandria" />
        </div>
        <DefaultAvatarPicker value={state.avatar} onPick={(src) => { patch({ avatar: src }); say('Reader picture updated.'); }} />
      </div>

      {/* Shelf tabs */}
      <div className="flex flex-wrap gap-2 mb-4 pr-16" role="tablist" aria-label="Reading shelf sections">
        {READER_TABS.map((t) => (
          <Orb key={t.id} label={`${t.label} ${state.vault[t.id].length}`} wrap={`${t.id === 'rentals' ? 'borrowed' : t.id}-orb`}
            glyph={t.id === 'library' ? '▤' : t.id === 'rentals' ? '◷' : '⚑'}
            active={tab === t.id} onClick={() => openTab(t.id)} />
        ))}
        <Orb label="Browse" wrap="alexandria-orb" glyph="⌕" active={tab === 'browse'} onClick={() => openTab('browse')} />
      </div>

      {tab !== 'browse' ? (
        <>
          <p className="text-sm text-neutral-400 mb-3">{(READER_TABS.find((t) => t.id === tab) || {}).plain}.</p>
          <div className="grid grid-cols-1 gap-3 mb-5 pr-20">
            <div>
              <label htmlFor="reader-title" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">Book title</label>
              <input id="reader-title" className={inputCls} maxLength={120} value={title}
                onChange={(e) => setTitle(e.target.value)} placeholder="Title of the book" />
            </div>
            <div>
              <label htmlFor="reader-author" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">Author</label>
              <input id="reader-author" className={inputCls} maxLength={80} value={author}
                onChange={(e) => setAuthor(e.target.value)} placeholder="Author name" />
            </div>
            {tab === 'rentals' && (
              <div>
                <label htmlFor="reader-days" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">Due back in (days)</label>
                <input id="reader-days" type="number" min="1" max="365" className={inputCls} value={days}
                  onChange={(e) => setDays(Math.max(1, Math.min(365, Number(e.target.value) || 14)))} />
              </div>
            )}
            <div className="pr-16"><Orb label="Add book" wrap="add-orb" glyph="+" onClick={add} /></div>
          </div>

          {books.length === 0
            ? <p className="text-sm text-neutral-400">Nothing here yet — add a book above, or find one under Browse.</p>
            : (
              <div className="flex flex-col gap-3">
                {books.map((book) => (
                  <article key={book.id} className="rounded-xl border border-white/15 p-4 min-w-0" style={plate('book-card-plate', 0.93)}>
                    <div className="text-[10px] uppercase tracking-widest text-amber-300 mb-1">{(READER_TABS.find((t) => t.id === tab) || {}).tag}</div>
                    <h3 className="font-bold text-neutral-50 break-words">{book.title}</h3>
                    <p className="text-sm text-neutral-400 break-words">By {book.author}</p>
                    {book.due && <p className="text-sm text-amber-200 mt-1">{dueLabel(book.due)}</p>}
                    <div className="flex flex-wrap gap-2 mt-3 pr-16">
                      <Orb label="Share" wrap="share-orb" glyph="➤" onClick={() => share(book)} />
                      <Orb label="Remove" wrap="remove-orb" glyph="−" onClick={() => remove(book)} />
                    </div>
                  </article>
                ))}
              </div>
            )}
        </>
      ) : (
        <>
          <p className="text-sm text-neutral-400 mb-3">Find a book in Alexandria. Read it, or save it to your shelf.</p>
          <label htmlFor="reader-search" className="text-xs uppercase tracking-widest text-neutral-400 block mb-1.5">Search the library</label>
          <input id="reader-search" type="search" className={`${inputCls} mb-4 pr-20`} value={query}
            onChange={(e) => setQuery(e.target.value)} placeholder="Title or author" />
          {browseError && <p role="status" className="text-sm text-amber-100 border border-amber-300/40 rounded-lg px-3 py-2 mb-4 bg-[#14100a]">{browseError}</p>}
          {browse === null
            ? <p className="text-sm text-neutral-400">Loading the library…</p>
            : browseShown.length === 0
              ? <p className="text-sm text-neutral-400">No books match. Try another search, or open Alexandria.</p>
              : (
                <div className="flex flex-col gap-3">
                  {browseShown.map((book) => (
                    <article key={String(book.id)} className="rounded-xl border border-white/15 p-4 min-w-0" style={plate('book-card-plate', 0.93)}>
                      <h3 className="font-bold text-neutral-50 break-words">{book.title || 'Untitled'}</h3>
                      <p className="text-sm text-neutral-400 break-words">By {book.author || 'Unknown author'}</p>
                      <div className="flex flex-wrap gap-2 mt-3 pr-16">
                        <Orb label="Read" wrap="library-orb" glyph="▤" href={book.reader_url || `/alexandria/artifact?id=${encodeURIComponent(String(book.id))}`} />
                        <Orb label={savedIds.has(String(book.id)) ? 'Saved' : 'Save'} wrap="saved-orb" glyph="⚑"
                          active={savedIds.has(String(book.id))} onClick={() => toggleSaved(book)} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
        </>
      )}
    </section>
  );
}
