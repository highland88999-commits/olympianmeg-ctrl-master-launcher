'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { highlight } from './highlight.js';
import {
  insertIndent,
  outdent,
  countStats,
  findMatches,
  replaceAll,
  guessLanguage,
  defaultExtFor,
} from './editor.js';
import {
  loadTabs,
  saveTabs,
  loadActiveId,
  saveActiveId,
  blankTab,
  MAX_TABS,
  MAX_TAB_CHARS,
} from './storage.js';
import { sanitizeFilename, triggerDownload } from './download.js';
import { TEMPLATES, buildPreviewDoc, canRun, makeRunToken } from './run.js';
import { wrapBackground } from './wraps.js';
import MuseEngineChat from '@/components/muse/MuseEngineChat';

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'json', label: 'JSON' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'python', label: 'Python' },
  { id: 'text', label: 'Plain text' },
];

const WELCOME = [
  '// Welcome to the Code Editor — a pocket code editor.',
  '// Everything you type is saved on this device only. Nothing leaves it.',
  '//',
  '// Try it:',
  '// - Tab indents, Shift+Tab removes a level of indent',
  '// - Ctrl/Command + S saves the file to your device',
  '// - Ctrl/Command + F opens find & replace',
  '// - Double-click a tab to rename it',
  '',
].join('\n');

const CSS = `
.forge-mono { font-family: ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, monospace; font-size: 14px; line-height: 1.6; letter-spacing: 0; word-spacing: 0; -webkit-text-size-adjust: 100%; }
/* Ghost double-text fix: the TEXTAREA is the only scroll container.
   The highlighted <pre> and the gutter sit behind/beside it and are
   translated by the textarea's exact scroll offsets on every scroll
   event, so the coloured layer can never drift from the caret layer.
   Both layers share identical font metrics, padding and wrapping. */
.forge-editor { display: flex; align-items: stretch; }
.forge-gutter { position: relative; overflow: hidden; flex: 0 0 52px; user-select: none; text-align: right; color: #3d4455; background: #0a0a10; border-right: 1px solid rgba(255,255,255,0.06); }
.forge-gutter-inner { padding: 12px 10px 12px 6px; will-change: transform; }
.forge-code-wrap { position: relative; flex: 1; min-width: 0; overflow: hidden; }
.forge-pre, .forge-ta { margin: 0; padding: 12px 16px; white-space: pre; tab-size: 4; border: 0; box-sizing: border-box; }
.forge-pre { position: absolute; top: 0; left: 0; min-width: 100%; min-height: 100%; color: #d6deeb; pointer-events: none; will-change: transform; }
.forge-ta { position: absolute; inset: 0; width: 100%; height: 100%; background: transparent; color: transparent; caret-color: #ffb066; resize: none; overflow: auto; outline: none; }
.forge-ta::selection { background: rgba(249,115,22,0.28); }
.forge-wrap-on .forge-pre { width: 100%; white-space: pre-wrap; overflow-wrap: break-word; }
.forge-wrap-on .forge-ta { white-space: pre-wrap; overflow-wrap: break-word; }
.forge-orb-wrap { display: inline-flex; flex-direction: column; align-items: center; gap: 4px; max-width: 92px; }
.forge-orb { width: 48px; height: 48px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.55); color: #fdba74; border: 1px solid rgba(255,255,255,0.14); cursor: pointer; box-sizing: border-box; padding: 0; }
.forge-orb-on { background: linear-gradient(180deg, #fbbf24, #ea580c); color: #1a0f05; border: 2px solid #fcd34d; }
.forge-orb-label { font-size: 11px; line-height: 1.25; color: #a1a1aa; text-align: center; overflow-wrap: break-word; }
.tok-kw { color: #c792ea; }
.tok-str { color: #9ece6a; }
.tok-com { color: #5c6773; font-style: italic; }
.tok-num { color: #ff9e64; }
.tok-const { color: #7dcfff; }
.tok-fn { color: #7aa2f7; }
.tok-tag { color: #f7768e; }
.tok-attr { color: #bb9af7; }
.tok-attrv { color: #9ece6a; }
.tok-sel { color: #7aa2f7; }
.tok-prop { color: #bb9af7; }
.tok-val { color: #9ece6a; }
.tok-punc { color: #89ddff; }
.tok-key { color: #7aa2f7; }
.tok-head { color: #7dcfff; font-weight: 700; }
.tok-bold { font-weight: 700; color: #e0e0e0; }
.tok-italic { font-style: italic; color: #c0c8d8; }
.tok-code { color: #9ece6a; background: rgba(158,206,106,0.08); border-radius: 3px; }
.tok-link { color: #00d2ff; text-decoration: underline; }
.tok-quote { color: #5c6773; font-style: italic; }
.tok-list { color: #ff9e64; }
.forge-theme { --forge-noise: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 0.72 0 0 0 0 0.42 0 0 0 0.07 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E"); }
.forge-amb { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.forge-amb img, .forge-amb video { width: 100%; height: 100%; object-fit: cover; opacity: 0.38; }
.forge-scrim { position: fixed; inset: 0; z-index: 1; pointer-events: none;
  background: linear-gradient(180deg, rgba(5,3,2,0.84) 0%, rgba(5,3,2,0.55) 30%, rgba(5,3,2,0.9) 100%); }
.forge-panel { background-image: var(--forge-noise), linear-gradient(180deg, rgba(34,20,9,0.5), rgba(10,6,3,0.6)); background-size: 140px 140px, cover; }
.forge-btn { display: inline-flex; align-items: center; gap: 7px; }
.forge-bed { background: rgba(5,5,8,0.94); }
.forge-pulse { animation: forge-pulse 1.6s ease-in-out infinite; }
@keyframes forge-pulse { 0%,100% { opacity: 0.55; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .forge-pulse { animation: none; } }
`;

/* ---------- forge ambience: video -> still -> off, persisted ---------- */
const AMB_KEY = 'forge-ambience';
function useAmbience() {
  const [amb, setAmb] = useState('video');
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(AMB_KEY);
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (saved === 'video' || saved === 'still' || saved === 'off') setAmb(saved);
      else if (reduce) setAmb('still');
    } catch { /* keep default */ }
  }, []);
  const cycle = () => {
    const order = ['video', 'still', 'off'];
    const next = order[(order.indexOf(amb) + 1) % order.length];
    setAmb(next);
    try { window.localStorage.setItem(AMB_KEY, next); } catch { /* ignore */ }
  };
  return [amb, cycle];
}

function Glyph({ size = 15, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  );
}

const IC = {
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  download: <><path d="M12 3v12m0 0l-4-4m4 4l4-4" /><path d="M4 21h16" /></>,
  wrap: <><path d="M4 6h11a4 4 0 0 1 4 4v2" /><path d="M4 12h11a4 4 0 0 1 4 4v2" /></>,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  swap: <><path d="M4 7h13m0 0l-3-3m3 3l-3 3" /><path d="M20 17H7m0 0l3-3m-3 3l3 3" /></>,
  swapAll: <><path d="M4 5h11m0 0l-2.5-2.5M15 5l-2.5 2.5" /><path d="M20 12H9m0 0l2.5-2.5M9 12l2.5 2.5" /><path d="M4 19h11m0 0l-2.5-2.5M15 19l-2.5 2.5" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  flame: <path d="M12 2c1 4-4 6-4 11a4 4 0 0 0 8 0c0-2-1-3-1-3s3 1 3 5a6 6 0 0 1-12 0C6 8 12 6 12 2z" />,
  video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3" /></>,
  play: <path d="M7 4l13 8-13 8z" />,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" /><circle cx="12" cy="12" r="3" /></>,
  upload: <><path d="M12 15V3m0 0L8 7m4-4l4 4" /><path d="M4 21h16" /></>,
  template: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 10h16M10 10v10" /></>,
};

// Plain circle orb, glyph inside, label beneath — every Forge action.
function Orb({ label, icon, onClick, active, testId, ariaLabel }) {
  return (
    <span className="forge-orb-wrap">
      <button
        type="button"
        onClick={onClick}
        data-testid={testId}
        aria-label={ariaLabel || label}
        aria-pressed={active != null ? Boolean(active) : undefined}
        className={'forge-orb' + (active ? ' forge-orb-on' : '')}
      >
        <Glyph size={19}>{icon}</Glyph>
      </button>
      <span className="forge-orb-label">{label}</span>
    </span>
  );
}

function ForgeBackdrop({ amb }) {
  if (amb === 'off') return null;
  return (
    <>
      <div className="forge-amb" aria-hidden="true">
        {amb === 'video' ? (
          <video autoPlay muted loop playsInline preload="metadata"
            poster="/images/forge/forge-bg.webp" src="/images/forge/forge-bg-loop.mp4" />
        ) : (
          <img src="/images/forge/forge-bg.webp" alt="" />
        )}
      </div>
      <div className="forge-scrim" aria-hidden="true" />
    </>
  );
}

export default function ForgePage() {
  const [tabs, setTabs] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [ready, setReady] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [matchIndex, setMatchIndex] = useState(0);
  const [wrap, setWrap] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [toast, setToast] = useState(null);
  const [amb, cycleAmb] = useAmbience();
  const [selTick, setSelTick] = useState(0);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [preview, setPreview] = useState(null); // { doc, token, name }
  const [consoleLines, setConsoleLines] = useState([]);
  const taRef = useRef(null);
  const preRef = useRef(null);
  const gutterRef = useRef(null);
  const fileRef = useRef(null);
  const frameRef = useRef(null);
  const saveTimer = useRef(null);
  const toastTimer = useRef(null);

  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0] || null;
  const content = activeTab ? activeTab.content : '';

  // Load tabs from this device once.
  useEffect(() => {
    let initial = null;
    try {
      initial = loadTabs(window.localStorage);
    } catch {
      initial = null;
    }
    if (!initial || initial.length === 0) {
      const t = blankTab('welcome', 'javascript');
      t.content = WELCOME;
      initial = [t];
    }
    let aid = null;
    try {
      aid = loadActiveId(window.localStorage);
    } catch {
      aid = null;
    }
    if (!initial.some((t) => t.id === aid)) aid = initial[0].id;
    setTabs(initial);
    setActiveId(aid);
    setReady(true);
  }, []);

  // Auto-save to this device (debounced).
  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        saveTabs(window.localStorage, tabs);
        saveActiveId(window.localStorage, activeId);
      } catch {
        /* storage unavailable — editing still works */
      }
    }, 400);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [tabs, activeId, ready]);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  // Console output from the sandboxed preview iframe (token-checked).
  useEffect(() => {
    const onMessage = (e) => {
      if (!preview || !e.data || e.data.forgeRun !== preview.token) return;
      if (frameRef.current && e.source !== frameRef.current.contentWindow) return;
      setConsoleLines((prev) => [...prev.slice(-99), { level: e.data.level || 'log', text: String(e.data.text || '') }]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [preview]);

  // Keep the highlighted layer + gutter glued to the textarea scroll.
  const syncScroll = useCallback(() => {
    const ta = taRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.style.transform = 'translate(' + (-ta.scrollLeft) + 'px,' + (-ta.scrollTop) + 'px)';
    }
    if (gutterRef.current) {
      gutterRef.current.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)';
    }
  }, []);

  const runPreview = () => {
    if (!activeTab) return;
    if (!canRun(activeTab.lang)) {
      showToast(activeTab.lang + ' cannot run in the browser forge yet — JavaScript, HTML and CSS can');
      return;
    }
    const token = makeRunToken();
    setConsoleLines([]);
    setPreview({
      doc: buildPreviewDoc(activeTab.lang, activeTab.content, token),
      token,
      name: activeTab.name + activeTab.ext,
      lang: activeTab.lang,
    });
  };

  const addTabWith = (name, lang, content) => {
    if (tabs.length >= MAX_TABS) {
      showToast('Tab limit reached (' + MAX_TABS + ')');
      return false;
    }
    const t = blankTab(name, lang);
    t.content = content.slice(0, MAX_TAB_CHARS);
    setTabs((prev) => [...prev, t]);
    setActiveId(t.id);
    return true;
  };

  const importFile = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const dot = file.name.lastIndexOf('.');
      const base = dot > 0 ? file.name.slice(0, dot) : file.name;
      if (addTabWith(base.slice(0, 80) || 'imported', guessLanguage(file.name), text)) {
        showToast('Imported ' + file.name + (text.length > MAX_TAB_CHARS ? ' (trimmed to the tab limit)' : ''));
      }
    } catch {
      showToast('Could not read that file');
    }
  };

  const updateContent = (next) => {
    setTabs((prev) => prev.map((t) => (t.id === activeId ? { ...t, content: next } : t)));
  };

  const newTab = () => {
    if (tabs.length >= MAX_TABS) {
      showToast('Tab limit reached (' + MAX_TABS + ')');
      return;
    }
    const t = blankTab('untitled');
    setTabs((prev) => [...prev, t]);
    setActiveId(t.id);
    setFindQuery('');
    setMatchIndex(0);
  };

  const closeTab = (id) => {
    const idx = tabs.findIndex((t) => t.id === id);
    const next = tabs.filter((t) => t.id !== id);
    if (next.length === 0) {
      const t = blankTab('untitled');
      setTabs([t]);
      setActiveId(t.id);
    } else {
      setTabs(next);
      if (id === activeId) setActiveId(next[Math.min(idx, next.length - 1)].id);
    }
  };

  const changeLanguage = (lang) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === activeId ? { ...t, lang, ext: defaultExtFor(lang) } : t))
    );
  };

  const saveToDevice = () => {
    if (!activeTab) return;
    const filename = sanitizeFilename(activeTab.name, activeTab.ext);
    triggerDownload(filename, activeTab.content);
    showToast('Saved ' + filename + ' to this device');
  };

  const startRename = (id, current) => {
    setRenamingId(id);
    setRenameValue(current);
  };

  const commitRename = () => {
    if (renamingId) {
      const v = renameValue.trim();
      if (v) {
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== renamingId) return t;
            const dot = v.lastIndexOf('.');
            if (dot > 0) {
              const ext = v.slice(dot).toLowerCase();
              return {
                ...t,
                name: v.slice(0, dot).slice(0, 80),
                ext,
                lang: guessLanguage(v),
              };
            }
            return { ...t, name: v.slice(0, 80) };
          })
        );
      }
    }
    setRenamingId(null);
  };

  const onEditorKeyDown = (e) => {
    const ta = taRef.current;
    if (!ta) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      const fn = e.shiftKey ? outdent : insertIndent;
      const r = fn(ta.value, ta.selectionStart, ta.selectionEnd);
      updateContent(r.text);
      requestAnimationFrame(() => {
        const el = taRef.current;
        if (el) el.setSelectionRange(r.start, r.end);
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveToDevice();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setFindOpen(true);
    } else if (e.key === 'Escape' && findOpen) {
      setFindOpen(false);
      ta.focus();
    }
  };

  const matches = useMemo(
    () => findMatches(content, findQuery, { caseSensitive, wholeWord }),
    [content, findQuery, caseSensitive, wholeWord]
  );
  const shownIndex = matches.length === 0 ? 0 : (matchIndex % matches.length) + 1;

  const gotoMatch = (i) => {
    if (matches.length === 0) return;
    const n = ((i % matches.length) + matches.length) % matches.length;
    setMatchIndex(n);
    const m = matches[n];
    const ta = taRef.current;
    if (ta) {
      ta.focus();
      ta.setSelectionRange(m.start, m.end);
    }
  };

  const doReplace = () => {
    if (matches.length === 0) return;
    const m = matches[matchIndex % matches.length];
    updateContent(content.slice(0, m.start) + replaceQuery + content.slice(m.end));
    const ta = taRef.current;
    if (ta) {
      const pos = m.start + replaceQuery.length;
      requestAnimationFrame(() => {
        const el = taRef.current;
        if (el) el.setSelectionRange(pos, pos);
      });
    }
  };

  const doReplaceAll = () => {
    const r = replaceAll(content, findQuery, replaceQuery, { caseSensitive, wholeWord });
    if (r.count > 0) {
      updateContent(r.text);
      showToast('Replaced ' + r.count + (r.count === 1 ? ' match' : ' matches'));
    }
  };

  const highlighted = useMemo(() => {
    const html = highlight(content, activeTab ? activeTab.lang : 'text');
    return html + (content === '' || content.endsWith('\n') ? '\n' : '');
  }, [content, activeTab]);

  const lineCount = content.split('\n').length;
  const stats = countStats(content);
  const selChars = useMemo(() => {
    const ta = taRef.current;
    if (!ta) return 0;
    return Math.abs(ta.selectionEnd - ta.selectionStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, selTick]);

  if (!ready) {
    return (
      <main className="forge-theme relative min-h-dvh bg-[#050508] text-zinc-200 flex items-center justify-center overflow-hidden">
        <style>{CSS}</style>
        <div className="forge-amb" aria-hidden="true"><img src="/images/forge/forge-bg.webp" alt="" /></div>
        <div className="forge-scrim" aria-hidden="true" />
        <p className="relative z-10 flex items-center gap-3 text-sm tracking-[0.3em] uppercase text-orange-200/80 forge-pulse">
          <Glyph size={18}>{IC.flame}</Glyph> Stoking the forge…
        </p>
      </main>
    );
  }

  return (
    <main className="forge-theme relative min-h-dvh bg-[#050508] text-zinc-200">
      <style>{CSS}</style>
      <ForgeBackdrop amb={amb} />

      <div className="relative z-10 flex flex-col min-h-dvh">
      {/* Header */}
      <header className="px-4 sm:px-6 pt-5 pb-3">
        <h1 className="flex items-center gap-3 text-2xl font-black tracking-widest uppercase bg-gradient-to-r from-amber-200 via-orange-400 to-amber-600 bg-clip-text text-transparent">
          <span style={{ color: '#fb923c' }} className="shrink-0"><Glyph size={26}>{IC.flame}</Glyph></span>
          <span>Code Editor</span>
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          A pocket code editor. Everything you type is saved on this device only — nothing
          ever leaves it.
        </p>
      </header>

      {/* Tab bar */}
      <div className="px-4 sm:px-6">
        <div className="flex items-end gap-1 overflow-x-auto" role="tablist" aria-label="Open files">
          {tabs.map((t) => (
            <div
              key={t.id}
              role="tab"
              aria-selected={t.id === activeId}
              className={
                'flex items-center gap-2 px-3 py-2 rounded-t-lg border border-b-0 text-sm whitespace-nowrap cursor-pointer ' +
                (t.id === activeId
                  ? 'bg-[#0a0a10] border-orange-500/40 text-white'
                  : 'bg-black/40 border-white/10 text-zinc-400 hover:text-zinc-200')
              }
              onClick={() => setActiveId(t.id)}
              onDoubleClick={() => startRename(t.id, t.name + t.ext)}
              title="Double-click to rename"
            >
              {renamingId === t.id ? (
                <input
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename();
                    if (e.key === 'Escape') setRenamingId(null);
                    e.stopPropagation();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-black/60 border border-orange-500/40 rounded px-1 py-0.5 text-sm w-32 outline-none"
                  aria-label="Rename file"
                />
              ) : (
                <span className="font-mono">{t.name + t.ext}</span>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(t.id);
                }}
                className="text-zinc-500 hover:text-white px-1"
                aria-label={'Close ' + t.name + t.ext}
              >
                ×
              </button>
            </div>
          ))}
          <span className="ml-2 mb-1">
            <Orb label="New" icon={IC.plus} onClick={newTab} testId="forge-new" ariaLabel="New file" />
          </span>
        </div>
      </div>

      {/* Toolbar — circle orbs, labels beneath */}
      <div className="px-4 sm:px-6 py-2 flex flex-wrap items-start gap-x-4 gap-y-2 border-y border-orange-500/20" style={wrapBackground('toolbar-panel')}>
        <span className="forge-orb-wrap">
          <label className="text-xs text-zinc-500 uppercase tracking-widest" htmlFor="forge-lang">
            Language
          </label>
          <select
            id="forge-lang"
            value={activeTab ? activeTab.lang : 'text'}
            onChange={(e) => changeLanguage(e.target.value)}
            className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-orange-500/50"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </span>
        <Orb
          label={activeTab && activeTab.lang === 'javascript' ? 'Run' : 'Preview'}
          icon={activeTab && activeTab.lang === 'javascript' ? IC.play : IC.eye}
          onClick={runPreview}
          active={Boolean(preview)}
          testId="forge-run"
          ariaLabel="Run or preview this file in a sandboxed frame"
        />
        <Orb label="Templates" icon={IC.template} onClick={() => setTemplatesOpen((o) => !o)} active={templatesOpen} testId="forge-templates" />
        <Orb label="Import file" icon={IC.upload} onClick={() => fileRef.current && fileRef.current.click()} testId="forge-import" />
        <input
          ref={fileRef}
          type="file"
          accept=".js,.mjs,.html,.htm,.css,.json,.md,.markdown,.py,.txt,text/*"
          className="hidden"
          aria-label="Import a file into a new tab"
          onChange={(e) => {
            importFile(e.target.files && e.target.files[0]);
            e.target.value = '';
          }}
        />
        <Orb label={wrap ? 'Wrap on' : 'Wrap off'} icon={IC.wrap} onClick={() => setWrap((w) => !w)} active={wrap} testId="forge-wrap" />
        <Orb label="Find & replace" icon={IC.search} onClick={() => setFindOpen((o) => !o)} active={findOpen} testId="forge-find" />
        <div className="flex-1" />
        <Orb
          label={amb === 'video' ? 'Video' : amb === 'still' ? 'Still' : 'Off'}
          icon={IC.video}
          onClick={cycleAmb}
          ariaLabel="Cycle background ambience: video, still, off"
        />
        <Orb label="Save to device" icon={IC.download} onClick={saveToDevice} active testId="forge-save" />
      </div>

      {/* Templates panel */}
      {templatesOpen && (
        <div key="forge-templates-panel" className="px-4 sm:px-6 py-3 border-b border-orange-500/20" style={wrapBackground('templates-panel')} data-testid="forge-templates-panel">
          <p className="text-sm text-zinc-300 mb-2">Start from a template — it opens in a new tab, nothing is overwritten.</p>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={'forge-template-' + t.id}
                onClick={() => {
                  if (addTabWith(t.name, t.lang, t.content)) setTemplatesOpen(false);
                }}
                className="px-3 py-2 rounded-full border border-white/15 text-sm text-zinc-200 hover:border-orange-500/50"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Find & replace panel */}
      {findOpen && (
        <div key="forge-find-panel" className="px-4 sm:px-6 py-3 border-b border-orange-500/20 flex flex-wrap items-start gap-3" style={wrapBackground('find-panel')}>
          <input
            autoFocus
            value={findQuery}
            onChange={(e) => {
              setFindQuery(e.target.value);
              setMatchIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') gotoMatch(matchIndex + 1);
            }}
            placeholder="Find"
            className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-orange-500/50 w-48"
            aria-label="Find text"
          />
          <input
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace with"
            className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-orange-500/50 w-48"
            aria-label="Replace with"
          />
          <span className="text-xs text-zinc-500 tabular-nums" aria-live="polite">
            {matches.length === 0 ? 'no matches' : shownIndex + ' of ' + matches.length}
          </span>
          <Orb label="Previous" icon={IC.up} onClick={() => gotoMatch(matchIndex - 1)} ariaLabel="Previous match" />
          <Orb label="Next" icon={IC.down} onClick={() => gotoMatch(matchIndex + 1)} ariaLabel="Next match" />
          <Orb label="Replace" icon={IC.swap} onClick={doReplace} />
          <Orb label="Replace all" icon={IC.swapAll} onClick={doReplaceAll} />
          <label className="flex items-center gap-1 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
            />
            Match case
          </label>
          <label className="flex items-center gap-1 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={wholeWord}
              onChange={(e) => setWholeWord(e.target.checked)}
            />
            Whole word
          </label>
          <Orb label="Close" icon={IC.close} onClick={() => setFindOpen(false)} ariaLabel="Close find and replace" />
        </div>
      )}

      {/* Editor — single keyed view per tab+language: switching tab or
          language unmounts the old layers before the new ones paint, so
          text can never ghost-double across a transition. */}
      <div
        key={(activeTab ? activeTab.id : 'none') + '-' + (activeTab ? activeTab.lang : 'text') + '-' + (wrap ? 'wrap' : 'nowrap')}
        className={'forge-bed forge-editor flex-1 min-h-[50vh] ' + (wrap ? 'forge-wrap-on' : '')}
        data-testid="forge-editor"
      >
        <div className="forge-gutter forge-mono" aria-hidden="true" style={wrapBackground('gutter')}>
          <div className="forge-gutter-inner" ref={gutterRef}>
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
        </div>
        <div className="forge-code-wrap">
          <pre
            ref={preRef}
            className="forge-pre forge-mono"
            aria-hidden="true"
            data-testid="forge-highlight"
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
          <textarea
            ref={taRef}
            value={content}
            onChange={(e) => updateContent(e.target.value)}
            onKeyDown={onEditorKeyDown}
            onScroll={syncScroll}
            onSelect={() => setSelTick((t) => t + 1)}
            wrap={wrap ? 'soft' : 'off'}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="forge-ta forge-mono"
            aria-label="Code editor"
          />
        </div>
      </div>

      {/* Run / preview panel — sandboxed iframe, console bridged back */}
      {preview && (
        <section key="forge-preview" className="border-t border-orange-500/30" style={wrapBackground('preview-panel')} aria-label="Run preview" data-testid="forge-preview-panel">
          <div className="px-4 sm:px-6 py-2 flex flex-wrap items-start gap-4">
            <p className="text-sm text-zinc-200 pt-3">
              {preview.lang === 'javascript' ? 'Running' : 'Previewing'} <span className="font-mono">{preview.name}</span>
              <span className="text-zinc-500"> — sandboxed, it cannot touch this page or your files.</span>
            </p>
            <div className="flex-1" />
            <Orb label="Run again" icon={IC.play} onClick={runPreview} testId="forge-run-again" />
            <Orb label="Close preview" icon={IC.close} onClick={() => setPreview(null)} testId="forge-close-preview" />
          </div>
          <iframe
            ref={frameRef}
            title={'Forge preview of ' + preview.name}
            sandbox="allow-scripts"
            srcDoc={preview.doc}
            className="w-full bg-[#0a0a10] border-y border-white/10"
            style={{ height: '38vh', minHeight: 220 }}
            data-testid="forge-preview-frame"
          />
          <div className="px-4 sm:px-6 py-3" style={wrapBackground('console-panel')} data-testid="forge-console">
            <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1">Console</p>
            {consoleLines.length === 0 ? (
              <p className="text-sm text-zinc-500">No console output yet. console.log in your code lands here.</p>
            ) : (
              <div className="font-mono text-sm leading-relaxed max-h-40 overflow-auto">
                {consoleLines.map((line, i) => (
                  <div
                    key={i}
                    className={line.level === 'error' ? 'text-red-300' : line.level === 'warn' ? 'text-amber-300' : 'text-emerald-200'}
                  >
                    {line.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Status bar */}
      <footer className="px-4 sm:px-6 py-2 border-t border-orange-500/20 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500" style={wrapBackground('status-bar')}>
        <span className="tabular-nums">
          {stats.lines} {stats.lines === 1 ? 'line' : 'lines'} · {stats.words}{' '}
          {stats.words === 1 ? 'word' : 'words'} · {stats.chars} characters
        </span>
        {selChars > 0 && <span className="tabular-nums">{selChars} selected</span>}
        <span className="uppercase tracking-widest">
          {(activeTab ? activeTab.lang : 'text')}
        </span>
        <div className="flex-1" />
        <span>Auto-saved on this device</span>
      </footer>

      {/* Toast */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-orange-500/90 text-black text-sm font-semibold shadow-lg"
          style={{ bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
          role="status"
        >
          {toast}
        </div>
      )}
      <div aria-hidden="true" className="player-clear" />
      <MuseEngineChat
        engine="forge"
        title="Code Editor"
        context={{
          tabCount: tabs.length,
          activeFile: activeTab ? activeTab.name + activeTab.ext : null,
          language: activeTab ? activeTab.lang : null,
          lineCount,
        }}
        accent="#f97316"
      />
      </div>
    </main>
  );
}
