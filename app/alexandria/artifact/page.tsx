// @ts-nocheck
/* eslint-disable */
'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { orbitron, rajdhani } from '@/app/fonts';
import { BackButton } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { paginateHtml } from '@/lib/alexandria/reader';
import { houseBookById, playbookReaderPages } from '@/lib/alexandria/house-books';
import { playbookWrapStyle } from '@/lib/playbook/wraps';

const FONT_SCALES = [0.92, 1.05, 1.22];

export default function ArtifactReader() {
  const router = useRouter();
  const carouselRef = useRef(null);
  const [loadingMsg, setLoadingMsg] = useState('Opening your book…');
  const [meta, setMeta] = useState({ title: '…', author: '…' });
  const [coverUrl, setCoverUrl] = useState('');
  const [chapters, setChapters] = useState([]);
  const [labels, setLabels] = useState([]);
  const [noContent, setNoContent] = useState(false);
  const [house, setHouse] = useState(false);
  const [page, setPage] = useState(0);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [fontIx, setFontIx] = useState(1);
  const [shelfSaved, setShelfSaved] = useState(false);
  const [bookId, setBookId] = useState('');
  const pageRef = useRef(0);

  // Reader pages: house book = its 23 pages exactly (cover is page 1).
  // Manuscript = cover + title + chapter pages.
  const totalPages = house ? chapters.length : chapters.length + 2;

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codexId = urlParams.get('id');
    if (codexId) {
      setBookId(codexId);
      try {
        const marks = JSON.parse(localStorage.getItem('reader_vault_bookmarks_v1') || '[]');
        if (marks.some((b) => String(b.id) === String(codexId))) setShelfSaved(true);
      } catch (e) {}
    }
    const houseBook = codexId ? houseBookById(codexId) : null;
    if (houseBook) {
      // Free house artifact: loads AS the Alexandria reader, no sign-in,
      // no checkout. Full verbatim content from the finished book.
      const pages = playbookReaderPages();
      setHouse(true);
      setMeta({ title: houseBook.title, author: houseBook.author });
      setCoverUrl(houseBook.cover_url || '');
      setChapters(pages.map((pg) => pg.html));
      setLabels(pages.map((pg) => ({ kicker: pg.kicker, title: pg.title })));
      setLoadingMsg('');
      try {
        const saved = Number(localStorage.getItem('sp-page') || 0);
        if (saved > 0 && saved < pages.length) {
          setPage(saved); pageRef.current = saved;
          requestAnimationFrame(() => {
            const el = carouselRef.current;
            if (el) el.scrollLeft = saved * el.clientWidth;
          });
        }
        const fs = Number(localStorage.getItem('sp-font') || 1);
        if (fs >= 0 && fs < FONT_SCALES.length) setFontIx(fs);
      } catch (e) {}
      return;
    }

    let sessionPromise;
    try {
      sessionPromise = supabase.auth.getSession();
    } catch {
      setLoadingMsg('Cloud features are offline — this reader needs the database connection.');
      return;
    }
    sessionPromise.then(({ data: { session } }) => {
      if (!session) {
        if (window.top === window.self) router.push('/');
        else document.body.innerHTML = '<div style="color:#00f2ff; text-align:center; padding:50px; font-family:monospace;">Please log in at the Master Hub to continue.</div>';
        return;
      }
      if (!codexId) {
        setLoadingMsg('Please pick a book from the library first.');
        return;
      }
      supabase.from('manuscripts').select('*').eq('id', codexId).single()
        .then(({ data, error }) => {
          if (error || !data) {
            setLoadingMsg('Something went wrong — that book could not be found.');
            return;
          }
          setMeta({ title: data.title || 'Untitled', author: data.author || 'Unknown author' });
          if (data.cover_url) setCoverUrl(data.cover_url);
          const pages = paginateHtml(data.content || '');
          if (pages.length === 0) setNoContent(true);
          setChapters(pages);
          setLabels(pages.map((_, i) => ({ kicker: '', title: `Chapter ${i + 1}` })));
          setLoadingMsg('');
        });
    });
  }, [router]);

  const goTo = (i) => {
    const el = carouselRef.current;
    const max = Math.max(0, totalPages - 1);
    const p = Math.min(max, Math.max(0, i));
    pageRef.current = p;
    setPage(p);
    setSelectorOpen(false);
    if (house) { try { localStorage.setItem('sp-page', String(p)); } catch (e) {} }
    if (el) el.scrollTo({ left: p * el.clientWidth, behavior: Math.abs(p - page) > 1 ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!el.clientWidth) return;
        const p = Math.round(el.scrollLeft / el.clientWidth);
        if (p !== pageRef.current) {
          pageRef.current = p;
          setPage(p);
          if (house) { try { localStorage.setItem('sp-page', String(p)); } catch (e) {} }
        }
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [house, totalPages]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') goTo(pageRef.current + 1);
      if (e.key === 'ArrowLeft') goTo(pageRef.current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Save this book to Your reading shelf in the one profile.
  const saveToShelf = () => {
    if (!bookId) return;
    const entry = { id: String(bookId), title: meta.title || 'Untitled', author: meta.author || 'Unknown' };
    try {
      let marks = [];
      try { marks = JSON.parse(localStorage.getItem('reader_vault_bookmarks_v1') || '[]'); } catch (e) { marks = []; }
      if (!marks.some((b) => String(b.id) === entry.id)) marks.push(entry);
      localStorage.setItem('reader_vault_bookmarks_v1', JSON.stringify(marks));
      let vault = null;
      try { vault = JSON.parse(localStorage.getItem('reader-vault') || 'null'); } catch (e) { vault = null; }
      if (vault && vault.vault && Array.isArray(vault.vault.saved)
          && !vault.vault.saved.some((b) => String(b.id) === entry.id)) {
        vault.vault.saved.push(entry);
        localStorage.setItem('reader-vault', JSON.stringify(vault));
      }
      setShelfSaved(true);
    } catch (e) {}
  };

  const cycleFont = () => {
    const n = (fontIx + 1) % FONT_SCALES.length;
    setFontIx(n);
    try { localStorage.setItem('sp-font', String(n)); } catch (e) {}
  };

  const selectorItems = house
    ? labels.map((l, i) => ({ i, label: l.kicker ? `${l.kicker} — ${l.title}` : l.title }))
    : [
        { i: 0, label: 'Cover' },
        { i: 1, label: 'Title page' },
        ...labels.map((l, i) => ({ i: i + 2, label: l.title })),
      ];

  return (
    <>
      <style>{`
        .artifact-wrapper { --obsidian: #050507; --neon-gold: #FFD700; --neon-cyan: #00f2ff; background-color: var(--obsidian); color: #E0E0E0; width: 100vw; height: 100dvh; overflow: hidden; margin: 0; }
        .carousel { display: flex; width: 100vw; height: 100dvh; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; position: relative; z-index: 10; overscroll-behavior-x: contain; touch-action: pan-x pan-y; }
        .carousel::-webkit-scrollbar { display: none; }
        .page { flex: 0 0 100vw; min-width: 100vw; width: 100vw; background: #050507; height: 100dvh; scroll-snap-align: start; scroll-snap-stop: always; display: flex; justify-content: center; overflow-y: auto; overflow-x: hidden; padding: calc(64px + env(safe-area-inset-top)) 14px calc(132px + env(safe-area-inset-bottom)); box-sizing: border-box; -webkit-overflow-scrolling: touch; }
        .content { max-width: 900px; width: 100%; background: #121215; border: 1px solid rgba(0, 243, 255, 0.25); border-radius: 12px; padding: clamp(1.25rem, 5vw, 50px); display: flex; flex-direction: column; margin: 0 auto; height: fit-content; overflow-wrap: anywhere; position: relative; z-index: 2; box-sizing: border-box; }
        h1, h2 { text-transform: uppercase; text-align: center; letter-spacing: 2px; }
        h1 { color: var(--neon-gold); text-shadow: 0 0 12px rgba(255, 215, 0, 0.5); font-size: clamp(1.7rem, 7vw, 3.5rem); line-height: 1.2; margin: 0 0 1rem 0; }
        h2 { color: var(--neon-cyan); border-bottom: 1px solid rgba(0, 243, 255, 0.3); padding-bottom: 15px; margin: 0 0 1.75rem 0; font-size: clamp(1rem, 3.5vw, 1.4rem); line-height: 1.45; }
        .kicker { text-align: center; color: var(--neon-gold); letter-spacing: 4px; text-transform: uppercase; font-size: 0.8rem; margin-bottom: 10px; font-family: monospace; }
        .author { text-align: center; color: var(--neon-cyan); font-size: clamp(1rem, 3vw, 1.2rem); letter-spacing: 2px; text-transform: uppercase; line-height: 1.6; }
        .free-badge { align-self: center; margin-top: 18px; color: #34d399; border: 1px solid #34d399; border-radius: 999px; padding: 6px 16px; font-family: monospace; letter-spacing: 3px; font-size: 0.8rem; text-transform: uppercase; background: #06120c; }
        .chapter-body { flex-grow: 1; }
        .chapter-body p { margin: 0 0 1.25rem 0; line-height: 1.85; color: #d8d8d8; }
        .chapter-body h3 { color: var(--neon-cyan); margin: 1.5rem 0 1rem 0; letter-spacing: 1px; }
        .chapter-body blockquote { border-left: 2px solid var(--neon-cyan); margin: 0 0 1.25rem 0; padding-left: 1rem; color: #b8b8b8; font-style: italic; line-height: 1.8; }
        .chapter-body ul, .chapter-body ol { margin: 0 0 1.25rem 0; padding-left: 1.5rem; line-height: 1.85; }
        .chapter-body li { margin-bottom: 0.75rem; }
        .footer { text-align: center; color: rgba(255, 215, 0, 0.65); font-size: 0.8rem; letter-spacing: 3px; text-transform: uppercase; margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid rgba(0, 243, 255, 0.15); line-height: 1.8; }
        .cover-page { background: radial-gradient(120% 90% at 50% 0%, #1b3a4a 0%, #0a1420 55%, #050508 100%); background-size: cover; background-position: center; }
        .cover-page .content { background: rgba(5,5,8,0.88); }
        .loading-screen { position: fixed; inset: 0; background: #050507; display: flex; justify-content: center; align-items: center; text-align: center; padding: 2rem; color: #fe53bb; font-size: clamp(1.1rem, 4.5vw, 2rem); letter-spacing: 2px; line-height: 1.8; z-index: 9999; }
        .reader-tools { position: fixed; top: calc(12px + env(safe-area-inset-top)); right: 14px; z-index: 50000; display: flex; gap: 14px; }
        .orb-wrap { display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .orb { width: 52px; height: 52px; border-radius: 50%; border: 1.5px solid var(--neon-cyan); color: var(--neon-cyan); background: #0a0f14; cursor: pointer; font-size: 17px; display: flex; align-items: center; justify-content: center; padding: 0; flex: none; }
        .orb:active { box-shadow: 0 0 16px rgba(0,243,255,0.65); }
        .orb:disabled { opacity: 0.32; }
        .orb.gold { border-color: var(--neon-gold); color: var(--neon-gold); }
        .orb-label { font-family: monospace; font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: #cfe8ec; text-shadow: 0 1px 4px #000; }
        .reader-nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 50000; display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 10px 104px calc(10px + env(safe-area-inset-bottom)) 14px; background: #050507; border-top: 1px solid rgba(0,243,255,0.22); box-sizing: border-box; }
        .page-count { align-self: center; font-family: monospace; color: var(--neon-gold); font-size: 15px; letter-spacing: 2px; white-space: nowrap; }
        .selector { position: fixed; inset: 0; z-index: 60000; background: #050507; overflow-y: auto; padding: calc(20px + env(safe-area-inset-top)) 16px calc(110px + env(safe-area-inset-bottom)); box-sizing: border-box; }
        .selector h2 { border: none; }
        .selector-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; max-width: 900px; margin: 0 auto; }
        .selector-item { background: #101216; border: 1px solid rgba(0,243,255,0.3); border-radius: 12px; color: #e0e0e0; padding: 14px 12px; cursor: pointer; text-align: left; font-size: 13px; line-height: 1.5; min-height: 64px; }
        .selector-item.on { border-color: var(--neon-gold); color: var(--neon-gold); }
        .selector-num { display: block; font-family: monospace; color: var(--neon-cyan); font-size: 11px; letter-spacing: 2px; margin-bottom: 6px; }
        .selector-close { position: fixed; right: 16px; bottom: calc(18px + env(safe-area-inset-bottom)); z-index: 60001; }
        @media (prefers-reduced-motion: reduce) { .carousel { scroll-behavior: auto; } }
      `}</style>

      <div className={`artifact-wrapper ${rajdhani.className}`} style={{ fontSize: 16 * FONT_SCALES[fontIx] + 'px' }}>
        <BackButton label="Library" href="/alexandria" />
        {!loadingMsg && (
          <div className="reader-tools">
            <div className="orb-wrap">
              <button className="orb" onClick={cycleFont} aria-label="Change text size" style={playbookWrapStyle('text-orb')}>A{fontIx === 0 ? '−' : fontIx === 2 ? '+' : '±'}</button>
              <span className="orb-label">Text</span>
            </div>
            <div className="orb-wrap">
              <button className="orb gold" onClick={() => goTo(0)} aria-label="Back to start" style={playbookWrapStyle('cover-plate')}>|◀</button>
              <span className="orb-label">Start</span>
            </div>
            <div className="orb-wrap">
              <button className="orb" onClick={saveToShelf} aria-label="Save this book to your reading shelf" aria-pressed={shelfSaved}>⚑</button>
              <span className="orb-label">{shelfSaved ? 'Saved' : 'Save'}</span>
            </div>
            <div className="orb-wrap">
              <a className="orb" href="/alexandria?section=vault" aria-label="Your reading shelf" style={{ textDecoration: 'none' }}>▤</a>
              <span className="orb-label">My Shelf</span>
            </div>
          </div>
        )}
        {loadingMsg && <div className={`loading-screen ${orbitron.className}`} role="status">{loadingMsg}</div>}

        <div className="carousel" id="book-carousel" ref={carouselRef}>
          {house ? (
            chapters.map((pageHtml, idx) => (
              <div className={`page${idx === 0 ? ' cover-page' : ''}`} key={idx}
                style={idx === 0 && coverUrl ? { backgroundImage: `linear-gradient(rgba(5,5,8,0.45),rgba(5,5,8,0.82)), url('${coverUrl}')` } : undefined}
                aria-label={`Page ${idx + 1} of ${chapters.length}: ${labels[idx]?.title || ''}`}>
                <div className="content" style={idx === 0 ? { justifyContent: 'center', textAlign: 'center', minHeight: '55dvh' } : playbookWrapStyle('reader-plate')}>
                  {labels[idx]?.kicker && <div className="kicker">{labels[idx].kicker}</div>}
                  {idx === 0
                    ? <h1 className={orbitron.className}>{labels[idx].title}</h1>
                    : <h2 className={orbitron.className}>{labels[idx]?.title}</h2>}
                  <div className="chapter-body" dangerouslySetInnerHTML={{ __html: pageHtml }} />
                  {idx === 0 && <div className="free-badge">Free · Alexandria house book</div>}
                  <div className={`footer ${orbitron.className}`}>Powered by Olympus · {idx + 1} / {chapters.length}</div>
                </div>
              </div>
            ))
          ) : (
            <>
              <div className="page cover-page" style={{ backgroundImage: coverUrl ? `url('${coverUrl}')` : "linear-gradient(rgba(5,5,8,0.35),rgba(5,5,8,0.72)), url('/textures/alexandria/cover-fallback.jpg')" }} aria-label="Book cover">
                {!coverUrl && <div className="content" style={{ justifyContent: 'center', textAlign: 'center' }}><h1 className={orbitron.className}>{meta.title}</h1><div className="author">Written by {meta.author}</div></div>}
              </div>
              <div className="page">
                <div className="content" style={{ justifyContent: 'center', textAlign: 'center', minHeight: '55dvh' }}>
                  <h1 className={orbitron.className}>{meta.title}</h1>
                  <div className="author">Written by {meta.author}</div>
                  <div className={`footer ${orbitron.className}`}>Powered by Olympus</div>
                </div>
              </div>
              {chapters.map((pageHtml, idx) => (
                <div className="page" key={idx} aria-label={`Chapter ${idx + 1} of ${chapters.length}`}>
                  <div className="content">
                    {!/^\s*<h[1-6][\s>]/i.test(pageHtml) && <h2 className={orbitron.className}>{`Chapter ${idx + 1} of ${chapters.length}`}</h2>}
                    <div className="chapter-body" dangerouslySetInnerHTML={{ __html: pageHtml }} />
                    <div className={`footer ${orbitron.className}`}>Hardcopy publisher contracts welcome</div>
                  </div>
                </div>
              ))}
              {noContent && (
                <div className="page" aria-label="No content">
                  <div className="content">
                    <h2 className={orbitron.className}>Nothing to read yet</h2>
                    <div className="chapter-body">
                      <p>This book has no readable content yet. The author may still be writing it — check back later, or open the Publisher Studio to finish it.</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {!loadingMsg && totalPages > 0 && (
          <nav className="reader-nav" aria-label="Reader pages">
            <div className="orb-wrap">
              <button className="orb" onClick={() => goTo(page - 1)} disabled={page === 0} aria-label="Previous page" style={playbookWrapStyle('prev-orb')}>◀</button>
              <span className="orb-label">Prev</span>
            </div>
            <div className="orb-wrap">
              <button className="orb gold" onClick={() => setSelectorOpen(true)} aria-label="Choose a page" style={playbookWrapStyle('pages-orb')}>▦</button>
              <span className="orb-label">Pages</span>
            </div>
            <div className="page-count" aria-live="polite">{page + 1} / {totalPages}</div>
            <div className="orb-wrap">
              <button className="orb" onClick={() => goTo(page + 1)} disabled={page >= totalPages - 1} aria-label="Next page" style={playbookWrapStyle('next-orb')}>▶</button>
              <span className="orb-label">Next</span>
            </div>
          </nav>
        )}

        {selectorOpen && (
          <div className="selector" role="dialog" aria-label="Choose a page" style={playbookWrapStyle('selector-plate')}>
            <h2 className={orbitron.className}>{meta.title} — Pages</h2>
            <div className="selector-grid">
              {selectorItems.map((item) => (
                <button key={item.i} className={`selector-item${item.i === page ? ' on' : ''}`} onClick={() => goTo(item.i)}>
                  <span className="selector-num">Page {item.i + 1} / {totalPages}</span>
                  {item.label}
                </button>
              ))}
            </div>
            <div className="orb-wrap selector-close">
              <button className="orb gold" onClick={() => setSelectorOpen(false)} aria-label="Close page selector">✕</button>
              <span className="orb-label">Close</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
