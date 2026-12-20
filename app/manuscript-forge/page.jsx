// Manuscript Forge — Alexandria's writing room.
// Write chapters here (saved on this device), then Publish sends the book
// to Alexandria: same `manuscripts` row Publisher Studio mints, shelved in
// the library, opened by the artifact reader. Terms stated on the page:
// author 97% / Olympus 3% + $1 transaction fee, paid to Olympus wallet.
"use client";

import { useEffect, useRef, useState } from 'react';
import {
  STORAGE_KEY, createDoc, createChapter, addChapter, renameChapter,
  updateChapterBody, deleteChapter, moveChapter, reorderChapter,
  wordCount, readingMinutes, totalWords, goalProgress, saleSplit,
  publishProblems, buildAlexandriaPayload,
  exportText, exportMarkdown, exportHtml, importTextFile,
  serializeDoc, deserializeDoc, downloadFilename,
} from './manuscript.js';
import { wrapBackground } from '@/lib/manuscript-forge/wraps.js';
import { supabase } from '@/lib/supabase';
import MuseEngineChat from '@/components/muse/MuseEngineChat';

// Ghost double-text fix: every panel/editor surface is OPAQUE (solid
// fallback colour under a 0.92+ veil). The old translucent panels let the
// backdrop image and scrolled text show through each other on scroll.
// The editor also remounts per chapter (key=active.id) so no stale text
// layer survives a chapter switch.
const MF_CSS = `
.mf-amb { position: fixed; inset: 0; z-index: 0; pointer-events: none; background:#050508; }
.mf-amb img { width: 100%; height: 100%; object-fit: cover; opacity: 0.22; }
.mf-editor { background-color:#171008; color:#f5ead6; caret-color:#f59e0b; }
.mf-editor:focus { outline:2px solid #b45309; outline-offset:-2px; }
.mf-dragging { opacity:0.45; }
.mf-dragover { box-shadow: inset 0 2px 0 #f59e0b; }
.mf-orb { transition: transform .12s ease, box-shadow .12s ease; }
.mf-orb:active { transform: scale(0.94); box-shadow: 0 0 0 3px rgba(245,158,11,.55), 0 0 18px rgba(245,158,11,.45); }
.mf-pulse { animation: mf-pulse 1.6s ease-in-out infinite; }
@keyframes mf-pulse { 0%,100% { opacity: 0.55; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .mf-pulse { animation: none; } }
`;

function Glyph({ size = 15, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ flexShrink: 0 }}>{children}</svg>
  );
}
const IC = {
  bold: <><path d="M7 4h7a4 4 0 0 1 0 8H7z" /><path d="M7 12h8a4 4 0 0 1 0 8H7z" /></>,
  italic: <path d="M19 4h-9M14 20H5M15 4L9 20" />,
  underline: <><path d="M6 3v7a6 6 0 0 0 12 0V3" /><path d="M4 21h16" /></>,
  strike: <><path d="M16 4H8a4 4 0 0 0 0 8h8a4 4 0 0 1 0 8H8" /><path d="M3 12h18" /></>,
  quote: <><path d="M7 6h4v5c0 3-2 4.5-3.5 5.5" /><path d="M14 6h4v5c0 3-2 4.5-3.5 5.5" /></>,
  bullets: <><path d="M9 6h12M9 12h12M9 18h12" /><circle cx="5" cy="6" r="1.4" /><circle cx="5" cy="12" r="1.4" /><circle cx="5" cy="18" r="1.4" /></>,
  ordered: <><path d="M10 6h11M10 12h11M10 18h11" /><text x="2.5" y="8.5" fontSize="7" fill="currentColor" stroke="none" fontWeight="700">1</text><text x="2.5" y="14.5" fontSize="7" fill="currentColor" stroke="none" fontWeight="700">2</text><text x="2.5" y="20.5" fontSize="7" fill="currentColor" stroke="none" fontWeight="700">3</text></>,
  eraser: <><path d="M5 15l8.5-8.5 5 5L13 17H8z" /><path d="M4 20l4.5-4.5M13 21h8" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: <path d="M17 3l4 4L8 20l-5 1 1-5z" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  trash: <><path d="M4 7h16" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" /></>,
  upload: <><path d="M12 16V4m0 0L7 9m5-5l5 5" /><path d="M4 20h16" /></>,
  download: <><path d="M12 4v12m0 0l-5-5m5 5l5-5" /><path d="M4 20h16" /></>,
  quill: <path d="M20 4c-6 0-12 4-14 12l-2 4 4-2c8-2 12-8 12-14zM6 18c2-4 5-8 9-10" />,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>,
  grip: <><circle cx="9" cy="6" r="1.3" /><circle cx="15" cy="6" r="1.3" /><circle cx="9" cy="12" r="1.3" /><circle cx="15" cy="12" r="1.3" /><circle cx="9" cy="18" r="1.3" /><circle cx="15" cy="18" r="1.3" /></>,
  cover: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3v18" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" /></>,
};

// Plain circle orb, label beneath — every control on the page.
function Orb({ label, icon, onClick, wrap, size = 52, danger = false, href = null, title = null }) {
  const inner = (
    <>
      <span className="mf-orb" style={{
        width: size, height: size, borderRadius: '50%', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        border: `1.5px solid ${danger ? '#e11d48' : '#b45309'}`,
        color: danger ? '#fda4af' : '#fcd34d',
        ...wrapBackground(wrap || 'chapter-orb', 0.9),
      }}><Glyph size={Math.round(size * 0.42)}>{icon}</Glyph></span>
      <span style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#d6c9ae', textAlign: 'center', lineHeight: 1.15, maxWidth: size + 18 }}>{label}</span>
    </>
  );
  const style = { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', padding: 2, textDecoration: 'none' };
  return href
    ? <a href={href} style={style} aria-label={label} title={title || label}>{inner}</a>
    : <button type="button" style={style} onClick={onClick} aria-label={label} title={title || label}>{inner}</button>;
}

function downloadFile(name, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default function ManuscriptForgePage() {
  const [doc, setDoc] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [savedAt, setSavedAt] = useState(null);
  const [renaming, setRenaming] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const [catalog, setCatalog] = useState(null);
  const [coverQuery, setCoverQuery] = useState('');
  const [publishState, setPublishState] = useState({ kind: 'idle', message: '' });
  const editorRef = useRef(null);
  const suppressSyncRef = useRef(false);

  useEffect(() => {
    let initial = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) initial = deserializeDoc(raw);
    } catch (e) { /* corrupted storage: start fresh */ }
    if (!initial) initial = createDoc('Untitled draft', '');
    setDoc(initial);
    setActiveId(initial.chapters[0].id);
  }, []);

  useEffect(() => {
    if (!doc) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeDoc(doc));
      setSavedAt(new Date());
    } catch (e) { /* storage full or blocked: keep working in memory */ }
  }, [doc]);

  // Author defaults to the signed-in profile name (same chain Publisher
  // Studio uses) — only while the field is still empty, never overwriting.
  useEffect(() => {
    if (!doc || doc.author) return;
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || cancelled) return;
        let name = session.user.user_metadata?.display_name || session.user.user_metadata?.full_name || '';
        try {
          const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
          name = prof?.alias || prof?.display_name || prof?.username || name;
        } catch (e) { /* profile row optional */ }
        if (name && !cancelled) setDoc((d) => (d && !d.author ? { ...d, author: name } : d));
      } catch (e) { /* signed out or offline: author stays blank, stated at publish */ }
    })();
    return () => { cancelled = true; };
  }, [doc && doc.author ? 'set' : 'empty']); // eslint-disable-line react-hooks/exhaustive-deps

  const active = doc ? doc.chapters.find((c) => c.id === activeId) || doc.chapters[0] : null;

  useEffect(() => {
    if (editorRef.current && active) {
      suppressSyncRef.current = true;
      editorRef.current.innerHTML = active.body || '';
    }
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  function flushEditor() {
    if (editorRef.current && active) {
      const html = editorRef.current.innerHTML;
      setDoc((d) => (d ? updateChapterBody(d, active.id, html) : d));
      return html;
    }
    return active ? active.body : '';
  }
  function onEditorInput() {
    if (suppressSyncRef.current) { suppressSyncRef.current = false; return; }
    flushEditor();
  }
  function exec(cmd, value = null) {
    document.execCommand(cmd, false, value);
    if (editorRef.current) editorRef.current.focus();
    onEditorInput();
  }
  function selectChapter(id) { flushEditor(); setActiveId(id); setRenaming(false); }

  function onImportFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const imported = importTextFile(String(ev.target.result || ''), file.name);
      setDoc((d) => ({ ...imported, author: imported.author || (d ? d.author : '') }));
      setActiveId(imported.chapters[0].id);
    };
    reader.readAsText(file);
  }

  async function openCoverPicker() {
    setCoverOpen((o) => !o);
    if (!catalog) {
      try {
        const mod = await import('@/lib/textures/catalog.js');
        setCatalog(mod.TEXTURE_DATABASE || []);
      } catch (e) { setCatalog([]); }
    }
  }
  const coverHits = catalog
    ? catalog.filter((e) => !coverQuery.trim()
        || `${e.id} ${e.name} ${e.use || ''}`.toLowerCase().includes(coverQuery.trim().toLowerCase())).slice(0, 48)
    : [];

  async function publish() {
    const html = flushEditor();
    const current = { ...doc, chapters: doc.chapters.map((c) => (c.id === active.id ? { ...c, body: html } : c)) };
    const problems = publishProblems(current);
    if (problems.length) { setPublishState({ kind: 'error', message: problems.join(' ') }); return; }
    const split = saleSplit(current.priceUsd);
    const terms = split
      ? `At $${split.price.toFixed(2)}: you keep $${split.author.toFixed(2)} (97%), Olympus $${split.olympus.toFixed(2)} (3%) + $1 transaction fee, paid to your Olympus wallet.`
      : 'This book will be free in Alexandria.';
    if (!window.confirm(`Publish "${current.title}" to Alexandria?\n\n${terms}\n\nIt shelves in the library for anyone to read.`)) return;
    setPublishState({ kind: 'working', message: 'Publishing to Alexandria…' });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setPublishState({ kind: 'error', message: 'Sign in first — publishing needs your Olympus account so the book (and its earnings) are yours. Your draft is saved on this device.' });
        return;
      }
      const { error } = await supabase.from('manuscripts').insert([buildAlexandriaPayload(current, session.user.id)]);
      if (error) throw error;
      setPublishState({ kind: 'done', message: 'Published. Your book is on the Alexandria shelves now.' });
    } catch (e) {
      setPublishState({ kind: 'error', message: 'Publishing did not go through — nothing was shelved. Check your connection and try again. Your draft is saved on this device.' });
    }
  }

  if (!doc || !active) {
    return (
      <div className="relative min-h-[100dvh] bg-[#050508] text-zinc-200 flex items-center justify-center overflow-hidden">
        <style>{MF_CSS}</style>
        <div className="mf-amb" aria-hidden="true"><img src="/images/manuscript-forge/manuscript-bg.webp" alt="" /></div>
        <p className="relative z-10 flex items-center gap-3 font-mono text-sm tracking-[0.25em] uppercase text-orange-200 mf-pulse">
          <Glyph size={18}>{IC.quill}</Glyph>Opening the forge…
        </p>
      </div>
    );
  }

  const words = totalWords(doc);
  const goal = goalProgress(doc);
  const split = saleSplit(doc.priceUsd);
  const inputCls = 'bg-black/70 border border-zinc-700 focus:border-amber-400 outline-none text-zinc-100 text-sm px-2 py-2 rounded w-full min-w-0';

  return (
    <div className="relative min-h-[100dvh] bg-[#050508] text-zinc-100 flex flex-col overflow-x-hidden">
      <style>{MF_CSS}</style>
      <div className="mf-amb" aria-hidden="true"><img src="/images/manuscript-forge/manuscript-bg.webp" alt="" /></div>
      <div className="relative z-10 flex flex-col min-h-[100dvh]">
        {/* Header — right gutter keeps title clear of the master portal */}
        <header className="border-b border-orange-900/60 py-3 flex flex-wrap items-center gap-3"
          style={{ ...wrapBackground('header-plate', 0.94), paddingLeft: 16, paddingRight: 116 }}>
          <h1 className="flex items-center gap-2 text-lg font-bold tracking-[0.2em] uppercase">
            <span style={{ color: '#fb923c' }}><Glyph size={20}>{IC.quill}</Glyph></span>
            <span style={{
              backgroundImage: `linear-gradient(180deg,#fff3b0,#f59e0b 55%,#92400e), url(/textures/manuscript-forge/letter-wrap.jpg)`,
              backgroundSize: 'cover', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            }}>Manuscript Forge</span>
          </h1>
          <span className="text-[11px] uppercase tracking-widest text-cyan-300">Part of Alexandria</span>
          <div className="font-mono text-[11px] text-zinc-300">
            {words.toLocaleString()} words &middot; ~{readingMinutes(words)} min read &middot; {savedAt ? 'saved on this device' : 'unsaved'}
          </div>
          <Orb label="Alexandria" icon={IC.book} wrap="alexandria-orb" size={44} href="/alexandria" title="Open the Alexandria library" />
          <Orb label="My Shelf" icon={IC.book} wrap="alexandria-orb" size={44} href="/profile#reader-shelf" title="Your reading shelf in your profile" />
        </header>

        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Sidebar */}
          <aside className="w-full md:w-80 shrink-0 border-b md:border-b-0 md:border-r border-orange-900/60 p-4 flex flex-col gap-4 max-h-[52dvh] md:max-h-none overflow-y-auto"
            style={wrapBackground('chapter-panel', 0.95)}>
            <label className="block">
              <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-orange-400">Book title</span>
              <input className={inputCls} value={doc.title} placeholder="Untitled draft" aria-label="Manuscript title"
                onChange={(e) => setDoc({ ...doc, title: e.target.value })} />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-orange-400">Author</span>
              <input className={inputCls} value={doc.author} placeholder="Your name (fills from your profile when signed in)" aria-label="Author name"
                onChange={(e) => setDoc({ ...doc, author: e.target.value })} />
            </label>

            {/* Word goal */}
            <section className="rounded border border-emerald-900/70 p-3" style={wrapBackground('goal-panel', 0.94)} aria-label="Word goal">
              <div className="flex items-center gap-2 mb-2">
                <span style={{ color: '#34d399' }}><Glyph size={15}>{IC.target}</Glyph></span>
                <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-emerald-300">Word goal</h2>
              </div>
              <input className={inputCls} type="number" min="0" inputMode="numeric" placeholder="e.g. 50000 — blank for no goal"
                value={doc.wordGoal || ''} aria-label="Word goal"
                onChange={(e) => setDoc({ ...doc, wordGoal: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
              {goal.goal > 0 && (
                <>
                  <div className="mt-2 h-2.5 rounded-full bg-black/70 border border-emerald-900 overflow-hidden" role="progressbar"
                    aria-valuenow={goal.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Word goal progress">
                    <div style={{ width: `${goal.percent}%`, height: '100%', background: 'linear-gradient(90deg,#065f46,#34d399)' }} />
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-200">
                    {goal.words.toLocaleString()} of {goal.goal.toLocaleString()} words ({goal.percent}%)
                    {goal.remaining > 0 ? ` — ${goal.remaining.toLocaleString()} to go` : ' — goal reached'}
                  </p>
                </>
              )}
            </section>

            {/* Chapters — drag to reorder, arrows kept for touch */}
            <div>
              <div className="flex items-end justify-between mb-1">
                <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-orange-400">Chapters</h2>
                <Orb label="Add" icon={IC.plus} wrap="chapter-orb" size={44}
                  onClick={() => { flushEditor(); const ch = createChapter(`Chapter ${doc.chapters.length + 1}`); setDoc(addChapter(doc, ch)); setActiveId(ch.id); }} />
              </div>
              <p className="text-[11px] text-zinc-400 mb-2">Drag a chapter by its grip to reorder, or use the arrows below.</p>
              <ul className="flex flex-col gap-1">
                {doc.chapters.map((c, i) => (
                  <li key={c.id}
                    draggable={!(renaming && c.id === active.id)}
                    onDragStart={(e) => { setDragIndex(i); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(i)); } catch (err) {} }}
                    onDragOver={(e) => { e.preventDefault(); setOverIndex(i); }}
                    onDragLeave={() => setOverIndex(null)}
                    onDrop={(e) => { e.preventDefault(); flushEditor(); setDoc((d) => reorderChapter(d, dragIndex, i)); setDragIndex(null); setOverIndex(null); }}
                    onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
                    className={`rounded border px-2 py-2 flex items-center gap-2 cursor-pointer bg-black/60 ${dragIndex === i ? 'mf-dragging' : ''} ${overIndex === i && dragIndex !== null && dragIndex !== i ? 'mf-dragover' : ''} ${c.id === active.id ? 'border-orange-500' : 'border-zinc-800'}`}
                    onClick={() => selectChapter(c.id)}>
                    <span className="text-zinc-500 cursor-grab" aria-hidden="true"><Glyph size={14}>{IC.grip}</Glyph></span>
                    <span className="font-mono text-[10px] text-zinc-400 w-5">{i + 1}</span>
                    {renaming && c.id === active.id ? (
                      <input autoFocus className="bg-black border border-orange-600 rounded px-1 text-sm flex-1 min-w-0"
                        value={c.title} aria-label="Chapter title"
                        onChange={(e) => setDoc(renameChapter(doc, c.id, e.target.value))}
                        onBlur={() => setRenaming(false)}
                        onKeyDown={(e) => { if (e.key === 'Enter') setRenaming(false); }}
                        onClick={(e) => e.stopPropagation()} />
                    ) : (
                      <span className="text-sm flex-1 truncate">{c.title}</span>
                    )}
                    <span className="font-mono text-[10px] text-zinc-400">{wordCount(c.body).toLocaleString()}w</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 mt-2">
                <Orb label="Rename" icon={IC.pencil} size={44} onClick={() => setRenaming(true)} />
                <Orb label="Up" icon={IC.up} size={44} title="Move chapter up" onClick={() => { flushEditor(); setDoc((d) => moveChapter(d, active.id, -1)); }} />
                <Orb label="Down" icon={IC.down} size={44} title="Move chapter down" onClick={() => { flushEditor(); setDoc((d) => moveChapter(d, active.id, 1)); }} />
                <Orb label="Delete" icon={IC.trash} size={44} danger onClick={() => {
                  if (window.confirm(`Delete "${active.title}"?`)) {
                    const next = deleteChapter(doc, active.id);
                    setDoc(next); setActiveId(next.chapters[0].id);
                  }
                }} />
              </div>
            </div>

            {/* Cover from the graphics catalog */}
            <section className="rounded border border-violet-900/70 p-3" style={wrapBackground('cover-picker', 0.94)} aria-label="Book cover">
              <div className="flex items-end justify-between gap-2">
                <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-violet-300">Cover</h2>
                <Orb label={coverOpen ? 'Close' : 'Choose'} icon={IC.cover} wrap="cover-orb" size={44} onClick={openCoverPicker} />
              </div>
              <div className="mt-2 flex gap-3 items-center">
                <div className="shrink-0 rounded overflow-hidden border border-violet-800 flex flex-col items-center justify-center text-center px-1"
                  style={{
                    width: 72, aspectRatio: '2/3',
                    background: doc.cover
                      ? `linear-gradient(rgba(5,3,8,0.25),rgba(5,3,8,0.55)), url(${doc.cover.file}) center/cover`
                      : 'radial-gradient(120% 90% at 50% 0%, #7c3aed 0%, #17102a 60%, #050508 100%)',
                  }}>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-white" style={{ textShadow: '0 1px 6px #000' }}>{doc.title || 'Untitled'}</span>
                  <span className="text-[9px] text-zinc-200" style={{ textShadow: '0 1px 6px #000' }}>{doc.author || ''}</span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  {doc.cover ? <>Wrap: <span className="text-violet-200">{doc.cover.name}</span>. It becomes the book cover in Alexandria.</>
                    : 'No cover wrap chosen — Alexandria shows a gold title cover. Pick any graphic from the Olympus catalog.'}
                </p>
              </div>
              {coverOpen && (
                <div className="mt-3">
                  <input className={inputCls} placeholder="Search the graphics catalog…" value={coverQuery}
                    aria-label="Search cover graphics" onChange={(e) => setCoverQuery(e.target.value)} />
                  {catalog === null && <p className="text-[11px] text-zinc-400 mt-2">Loading catalog…</p>}
                  {catalog !== null && coverHits.length === 0 && <p className="text-[11px] text-zinc-400 mt-2">No graphics match that search.</p>}
                  <div className="grid grid-cols-4 gap-2 mt-2 max-h-56 overflow-y-auto pr-1">
                    {coverHits.map((e) => (
                      <button key={e.id} type="button" title={e.name} aria-label={`Use ${e.name} as cover`}
                        className={`rounded overflow-hidden border ${doc.cover && doc.cover.id === e.id ? 'border-amber-400' : 'border-zinc-800'}`}
                        onClick={() => setDoc({ ...doc, cover: { id: e.id, name: e.name, file: e.file } })}>
                        <img src={e.file} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', display: 'block', background: '#111' }} />
                      </button>
                    ))}
                  </div>
                  {doc.cover && (
                    <button type="button" className="mt-2 text-[11px] text-violet-300 underline"
                      onClick={() => setDoc({ ...doc, cover: null })}>Remove cover wrap</button>
                  )}
                </div>
              )}
            </section>

            {/* Publish to Alexandria */}
            <section className="rounded border border-cyan-900/70 p-3" style={wrapBackground('publish-panel', 0.94)} aria-label="Publish to Alexandria">
              <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-cyan-300 mb-2">Publish to Alexandria</h2>
              <label className="block mb-2">
                <span className="text-[11px] text-zinc-300">Price in USD — blank or 0 means free</span>
                <input className={inputCls} type="number" min="0" step="0.01" inputMode="decimal" placeholder="Free"
                  value={doc.priceUsd} aria-label="Price in USD"
                  onChange={(e) => setDoc({ ...doc, priceUsd: e.target.value })} />
              </label>
              <label className="block mb-2">
                <span className="text-[11px] text-zinc-300">Settlement address (optional — wallet payout needs none)</span>
                <input className={inputCls} placeholder="Optional" value={doc.walletAddress} aria-label="Settlement address"
                  onChange={(e) => setDoc({ ...doc, walletAddress: e.target.value })} />
              </label>
              <p className="text-[11px] text-zinc-200 leading-relaxed mb-2">
                Terms: you keep <strong>97%</strong> of every sale, Olympus keeps <strong>3% + a $1 transaction fee</strong>,
                paid to your Olympus wallet.
                {split
                  ? <> At ${split.price.toFixed(2)} that is <strong>${split.author.toFixed(2)}</strong> to you and ${split.olympus.toFixed(2)} + $1 to Olympus, per sale.</>
                  : ' This book will be free.'}
              </p>
              <div className="flex items-end gap-3">
                <Orb label={publishState.kind === 'working' ? 'Working' : 'Publish'} icon={IC.book} wrap="publish-orb" size={60} onClick={publish} />
                <p className="text-[11px] leading-relaxed" role="status"
                  style={{ color: publishState.kind === 'error' ? '#fda4af' : publishState.kind === 'done' ? '#6ee7b7' : '#a5f3fc' }}>
                  {publishState.message || 'Shelves the book in the Alexandria library, under your account.'}
                  {publishState.kind === 'done' && <> <a href="/alexandria" className="underline text-cyan-200">Open the library</a></>}
                </p>
              </div>
            </section>

            {/* Import / export */}
            <div className="border-t border-zinc-800 pt-3">
              <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-amber-400 mb-2">Import / Export</h2>
              <div className="flex flex-wrap gap-2">
                <label style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: 'pointer', padding: 2 }}>
                  <span className="mf-orb" style={{ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #b45309', color: '#fcd34d', ...wrapBackground('export-orb', 0.9) }}>
                    <Glyph size={18}>{IC.upload}</Glyph>
                  </span>
                  <span style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#d6c9ae' }}>Import</span>
                  <input type="file" accept=".txt,text/plain" className="hidden" onChange={onImportFile} aria-label="Import text file" />
                </label>
                <Orb label=".txt" icon={IC.download} wrap="export-orb" size={44} onClick={() => downloadFile(downloadFilename(doc, 'txt'), exportText(doc), 'text/plain')} />
                <Orb label=".md" icon={IC.download} wrap="export-orb" size={44} onClick={() => downloadFile(downloadFilename(doc, 'md'), exportMarkdown(doc), 'text/markdown')} />
                <Orb label=".html" icon={IC.download} wrap="export-orb" size={44} onClick={() => downloadFile(downloadFilename(doc, 'html'), exportHtml(doc), 'text/html')} />
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed mt-2">
                Drafts save automatically to this device. Export to take a copy with you; Publish to shelve it in Alexandria.
              </p>
            </div>
          </aside>

          {/* Editor — opaque page, remounts per chapter */}
          <main className="flex-1 flex flex-col min-h-0 p-4" style={{ paddingBottom: 96 }}>
            <div className="flex flex-wrap gap-1 mb-2 items-start" role="toolbar" aria-label="Formatting">
              <Orb label="Bold" icon={IC.bold} size={40} onClick={() => exec('bold')} />
              <Orb label="Italic" icon={IC.italic} size={40} onClick={() => exec('italic')} />
              <Orb label="Under" icon={IC.underline} size={40} title="Underline" onClick={() => exec('underline')} />
              <Orb label="Strike" icon={IC.strike} size={40} title="Strikethrough" onClick={() => exec('strikeThrough')} />
              <Orb label="H2" icon={IC.book} size={40} title="Heading" onClick={() => exec('formatBlock', 'h2')} />
              <Orb label="H3" icon={IC.book} size={40} title="Subheading" onClick={() => exec('formatBlock', 'h3')} />
              <Orb label="Quote" icon={IC.quote} size={40} onClick={() => exec('formatBlock', 'blockquote')} />
              <Orb label="List" icon={IC.bullets} size={40} title="Bullet list" onClick={() => exec('insertUnorderedList')} />
              <Orb label="Number" icon={IC.ordered} size={40} title="Numbered list" onClick={() => exec('insertOrderedList')} />
              <Orb label="Clear" icon={IC.eraser} size={40} title="Clear formatting" onClick={() => exec('removeFormat')} />
              <span className="ml-auto font-mono text-[11px] text-zinc-300 self-center bg-black/70 rounded px-2 py-1">
                {wordCount(active.body).toLocaleString()} words in this chapter
              </span>
            </div>
            <div
              key={active.id}
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={onEditorInput}
              className="mf-editor flex-1 min-h-[50dvh] rounded border border-orange-900/60 p-6 md:p-10 text-[1.05rem] leading-8 overflow-y-auto prose-styles"
              style={wrapBackground('editor-page', 0.96)}
              aria-label={`Editing ${active.title}`}
            />
            <style>{`
              .prose-styles h2 { color: #ffd700; font-size: 1.5rem; margin: 1em 0 0.5em; font-weight: bold; }
              .prose-styles h3 { color: #ffd700; font-size: 1.2rem; margin: 1em 0 0.5em; font-weight: bold; }
              .prose-styles p { margin: 0 0 1em; }
              .prose-styles blockquote { border-left: 3px solid #00f2ff; padding-left: 1em; color: #d4d4d8; margin: 1em 0; }
              .prose-styles ul, .prose-styles ol { margin: 0 0 1em 1.5em; }
            `}</style>
          </main>
        </div>
      </div>
      <MuseEngineChat engine="manuscript-forge" title="Manuscript Forge"
        context={{ title: doc.title, author: doc.author, activeChapter: active ? active.title : null, totalWords: words, chapterCount: doc.chapters.length }} accent="#f59e0b" />
    </div>
  );
}
