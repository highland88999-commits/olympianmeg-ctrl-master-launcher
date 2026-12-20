// @ts-nocheck
/* eslint-disable */
'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { mergeHouseBooks } from '@/lib/alexandria/house-books';
import { orbitron, rajdhani } from '@/app/fonts';


/** Escape user-controlled strings before injecting into HTML. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Only allow real hex colors through to inline styles. */
function safeHex(value, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? String(value) : fallback;
}

/* ATHENA interior treatment: inline SVG glyph set for the nav/page/book
   buttons (zero image weight). Calm silver-blue + gold, inherits button color. */
function AxGlyph({ size = 14, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      {children}
    </svg>
  );
}
const GlyphBook = ({ size = 14 }) => (
  <AxGlyph size={size}><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Z" /><path d="M12 6v14" /></AxGlyph>
);
const GlyphStudio = ({ size = 14 }) => (
  <AxGlyph size={size}><path d="M4 8h9 M17 8h3 M4 16h3 M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" /></AxGlyph>
);
const GlyphVault = ({ size = 14 }) => (
  <AxGlyph size={size}><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.2" r="1.4" /></AxGlyph>
);
const GlyphHome = ({ size = 14 }) => (
  <AxGlyph size={size}><path d="M4 11 L12 4 L20 11" /><path d="M6.5 9.5V20H17.5V9.5" /></AxGlyph>
);
const GlyphChevronL = ({ size = 14 }) => (
  <AxGlyph size={size}><path d="M14.5 5.5 L8 12 L14.5 18.5" /></AxGlyph>
);
const GlyphChevronR = ({ size = 14 }) => (
  <AxGlyph size={size}><path d="M9.5 5.5 L16 12 L9.5 18.5" /></AxGlyph>
);
// Same book glyph as a raw string for the innerHTML-rendered book buttons.
const BOOK_GLYPH_HTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Z"/><path d="M12 6v14"/></svg>';
const CHEVRON_L_HTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M14.5 5.5 L8 12 L14.5 18.5"/></svg>';
const CHEVRON_R_HTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M9.5 5.5 L16 12 L9.5 18.5"/></svg>';

export default function Alexandria() {
  const router = useRouter();
  const canvasRef = useRef(null);
  const gridRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);

  // Auth gate: runs on mount, before any library DOM exists.
  useEffect(() => {
    let sessionPromise;
    try {
      sessionPromise = supabase.auth.getSession(); // throws when Supabase env vars are missing
    } catch {
      setCloudOffline(true);
      return;
    }
    sessionPromise.then(({ data: { session } }) => {
      if (!session) {
        if (window.top === window.self) router.push('/');
        else document.body.innerHTML = '<div style="color:#00f2ff; text-align:center; padding:50px; font-family:monospace;">Please log in at the Master Hub to continue.</div>';
        return;
      }
      setMounted(true);
    });
  }, [router]);

  // Main setup: runs once the authenticated library DOM is committed,
  // so every getElementById / ref lookup below is guaranteed to exist.
  useEffect(() => {
    if (!mounted) return;
    let reqId;
    let renderer = null;
    let contextGuard = null;
    const renderViews = [];
    const disposables = [];
    let masterLibrary = [];
    let filteredLibrary = [];
    let currentPage = 1;
    const booksPerPage = 100;
    const cleanups = [];
    const on = (el, evt, fn, opts) => {
      if (!el) return;
      el.addEventListener(evt, fn, opts);
      cleanups.push(() => el.removeEventListener(evt, fn, opts));
    };

    const carousel = document.getElementById('mainCarousel');
    const swipeHint = document.getElementById('swipeHint');
    let hintDismissed = false;

    window.scrollToPage = function(pageName) {
      if (!carousel) return;
      const vw = window.innerWidth;
      if (pageName === 'studio') carousel.scrollTo({ left: 0, behavior: 'smooth' });
      else if (pageName === 'library') carousel.scrollTo({ left: vw, behavior: 'smooth' });
      else if (pageName === 'vault' || pageName === 'shelf') window.location.href = '/profile#reader-shelf';
    };

    // Start on the library pane.
    const jumpTimer = setTimeout(() => { if (carousel) carousel.scrollLeft = window.innerWidth; }, 100);

    // Dismiss the swipe hint once the user navigates away from the library.
    on(carousel, 'scroll', () => {
      if (hintDismissed || !carousel || !swipeHint) return;
      if (Math.abs(carousel.scrollLeft - window.innerWidth) > 48) {
        hintDismissed = true;
        swipeHint.classList.add('dismissed');
      }
    }, { passive: true });

    // Exposed for the error state's retry button.
    window.alexandriaRetryLibrary = fetchBooks;
    async function fetchBooks() {
      const { data, error } = await supabase.from('manuscripts').select('*');
      if (error || !data) {
        // House books (free, finished Olympus artifacts) still shelve
        // even if the manuscript query fails — the shelf is never empty
        // of The Survivors Playbook.
        masterLibrary = mergeHouseBooks([]);
        if (masterLibrary.length) { applyFiltersAndRender(); return; }
        // Honest failure, not a silent blank shelf: the query can fail
        // when the table is missing, the connection is down, or the
        // reader is not allowed to see it.
        if (gridRef.current) {
          gridRef.current.innerHTML = `<div class="no-results ${orbitron.className}">The library could not load.<br><span style="color:#ccc;font-family:monospace;font-size:0.85rem;letter-spacing:0;">Check your connection, then try again.</span><br><br><button class="page-btn ${orbitron.className}" onclick="window.alexandriaRetryLibrary()" style="margin-top:0.5rem;">Try again</button></div>`;
        }
        return;
      }
      masterLibrary = mergeHouseBooks(data);
      applyFiltersAndRender();
    }

    function applyFiltersAndRender() {
      const query = document.getElementById('searchInput')?.value.toLowerCase() || '';
      const sortMethod = document.getElementById('sortDropdown')?.value || 'newest';

      filteredLibrary = masterLibrary.filter(b =>
        b.title?.toLowerCase().includes(query) || b.author?.toLowerCase().includes(query) || String(b.category || '').toLowerCase().includes(query)
      );
      filteredLibrary.sort((a, b) => {
        if (sortMethod === 'newest') return new Date(b.created_at) - new Date(a.created_at);
        if (sortMethod === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
        if (sortMethod === 'alpha') return String(a.title).localeCompare(String(b.title));
        if (sortMethod === 'author') return String(a.author).localeCompare(String(b.author));
        return 0;
      });

      currentPage = 1;
      renderCurrentPage();
    }

    function renderCurrentPage() {
      const startIndex = (currentPage - 1) * booksPerPage;
      const booksToShow = filteredLibrary.slice(startIndex, startIndex + booksPerPage);
      renderLibrary(booksToShow);

      const totalPages = Math.ceil(filteredLibrary.length / booksPerPage) || 1;
      const pageInfo = document.getElementById('pageInfo');
      const prevBtn = document.getElementById('prevPage');
      const nextBtn = document.getElementById('nextPage');
      const controls = document.getElementById('pagination-controls');
      if (pageInfo) pageInfo.innerText = `Page ${currentPage} of ${totalPages}`;
      if (prevBtn) prevBtn.disabled = currentPage === 1;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
      if (controls) controls.style.display = totalPages > 1 ? 'flex' : 'none';
    }

    on(document.getElementById('prevPage'), 'click', () => { if (currentPage > 1) { currentPage--; renderCurrentPage(); } });
    on(document.getElementById('nextPage'), 'click', () => {
      const maxP = Math.ceil(filteredLibrary.length / booksPerPage);
      if (currentPage < maxP) { currentPage++; renderCurrentPage(); }
    });
    on(document.getElementById('searchInput'), 'input', applyFiltersAndRender);
    on(document.getElementById('sortDropdown'), 'change', applyFiltersAndRender);

    // Save a book to Your reading shelf in the one profile. Writes the
    // same device keys the shelf reads, so it shows under Saved at once.
    const saveToShelf = (btn) => {
      const id = btn.getAttribute('data-save-id');
      const title = btn.getAttribute('data-save-title') || 'Untitled';
      const author = btn.getAttribute('data-save-author') || 'Unknown';
      try {
        let marks = [];
        try { marks = JSON.parse(localStorage.getItem('reader_vault_bookmarks_v1') || '[]'); } catch { marks = []; }
        if (!marks.some((b) => String(b.id) === String(id))) marks.push({ id, title, author });
        localStorage.setItem('reader_vault_bookmarks_v1', JSON.stringify(marks));
        let vault = null;
        try { vault = JSON.parse(localStorage.getItem('reader-vault') || 'null'); } catch { vault = null; }
        if (vault && vault.vault && Array.isArray(vault.vault.saved)
            && !vault.vault.saved.some((b) => String(b.id) === String(id))) {
          vault.vault.saved.push({ id, title, author });
          localStorage.setItem('reader-vault', JSON.stringify(vault));
        }
        const lbl = btn.parentElement && btn.parentElement.querySelector('.book-orb-label span'); if (lbl) lbl.textContent = 'Saved';
        btn.setAttribute('aria-pressed', 'true');
      } catch { const lbl2 = btn.parentElement && btn.parentElement.querySelector('.book-orb-label span'); if (lbl2) lbl2.textContent = 'Save failed'; }
    };
    on(gridRef.current, 'click', (e) => {
      const saveBtn = e.target.closest('[data-save-id]');
      if (saveBtn) { e.stopPropagation(); saveToShelf(saveBtn); }
    });

    // Open a book when its cover or button is activated (click or keyboard).
    const openBook = (el) => {
      const url = el && el.getAttribute('data-url');
      if (url) window.open(url, '_blank', 'noopener');
    };
    on(gridRef.current, 'click', (e) => openBook(e.target.closest('[data-url]')));
    on(gridRef.current, 'keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target.closest('[data-url]');
      if (target) { e.preventDefault(); openBook(target); }
    });

    function disposeLibrary() {
      disposables.forEach(d => {
        try { d.geometry && d.geometry.dispose(); } catch (e) {}
        try { d.edges && d.edges.dispose(); } catch (e) {}
        try { d.material && d.material.dispose(); } catch (e) {}
      });
      disposables.length = 0;
      renderViews.length = 0;
    }

    // Lightweight geometries: 100 books per page must stay smooth on phones.
    function getGeometry(type) {
      switch (type) {
        case 'torus': return new THREE.TorusGeometry(1.0, 0.4, 20, 40);
        case 'cylinder': return new THREE.CylinderGeometry(0.9, 0.9, 2.0, 20, 1);
        case 'cone': return new THREE.ConeGeometry(1.1, 2.0, 20, 1);
        case 'cube': return new THREE.BoxGeometry(1.4, 1.4, 1.4, 4, 4, 4);
        case 'icosahedron': return new THREE.IcosahedronGeometry(1.2, 1);
        case 'plane': return new THREE.PlaneGeometry(2.0, 3.0, 8, 8);
        case 'knot': return new THREE.TorusKnotGeometry(0.7, 0.25, 48, 10);
        default: return new THREE.SphereGeometry(1.2, 24, 18);
      }
    }

    function renderLibrary(books) {
      if (!gridRef.current) return;
      disposeLibrary();
      gridRef.current.innerHTML = '';
      if (books.length === 0) {
        const query = document.getElementById('searchInput')?.value.trim() || '';
        if (masterLibrary.length === 0) {
          // Empty shelf, not a failed search: say so, and point at the
          // one thing a new user can do about it — publish a book.
          gridRef.current.innerHTML = `<div class="no-results ${orbitron.className}">The shelves are empty for now.<br><span style="color:#ccc;font-family:monospace;font-size:0.85rem;letter-spacing:0;">No books have been published yet. Be the first — open the Studio and mint yours.</span><br><br><button class="page-btn ${orbitron.className}" onclick="window.scrollToPage('studio')" style="margin-top:0.5rem;">Open the Publisher Studio</button></div>`;
        } else {
          gridRef.current.innerHTML = `<div class="no-results ${orbitron.className}">No books match &ldquo;${escapeHtml(query)}&rdquo;.<br><span style="color:#ccc;font-family:monospace;font-size:0.85rem;letter-spacing:0;">Try a different title or author, or clear the search to see everything.</span></div>`;
        }
        return;
      }

      books.forEach(book => {
        const safeId = encodeURIComponent(String(book.id ?? ''));
        const coverId = `cover-${safeId}`;
        const title = escapeHtml(book.title || 'Untitled');
        const author = escapeHtml(book.author || 'Unknown author');
        const hex = safeHex(book.hex_color, '#00f2ff');
        const glowClass = escapeHtml(/^[a-z0-9-]+$/i.test(book.glow_class || '') ? book.glow_class : 'glow-blue');
        const priceRaw = String(book.price_btc ?? '');
        const isFree = !priceRaw || priceRaw === '0' || priceRaw.toLowerCase().includes('free');
        // Settled Alexandria pricing is wallet USD (97% author / 3%
        // Olympus + $1 transaction fee). Legacy rows may carry a BTC
        // string in price_btc; show those as-is, plain numbers as USD.
        const displayPrice = escapeHtml(isFree ? 'Free'
          : /^\d+(\.\d{1,2})?$/.test(priceRaw.trim()) ? `$${Number(priceRaw).toFixed(2)}` : priceRaw);
        const targetUrl = book.reader_url || `/alexandria/artifact?id=${safeId}`;
        // Cover wrap chosen in Manuscript Forge / Publisher Studio: show it
        // on the shelf card (the reader already used cover_url; the library
        // ignored it, so chosen covers never appeared where books are picked).
        const coverRaw = String(book.cover_url || '');
        const coverUrl = /^(https:\/\/|\/)/.test(coverRaw) ? coverRaw.replace(/["'()\\\s]/g, '') : '';

        const article = document.createElement('article');
        article.className = 'book-card';
        article.innerHTML = `
          <div class="book-cover ${glowClass}" id="${coverId}" data-url="${targetUrl}" role="button" tabindex="0" aria-label="Open ${title} by ${author}" style="--cover-hex:${hex}${coverUrl ? `;background-image:linear-gradient(rgba(5,5,8,0.18),rgba(5,5,8,0.5)),url(${coverUrl});background-size:cover;background-position:center` : ''}"><span class="cover-fallback"><span class="cover-fallback-title">${title}</span><span class="cover-fallback-author">${author}</span></span></div>
          <div class="book-body">
            <h2 class="book-title ${orbitron.className}">${title}</h2>
            <div class="book-author">${author}${book.category ? ` · ${escapeHtml(book.category)}` : ''}</div>
            <div class="book-foot">
              <span class="book-price">${displayPrice}</span>
              <span class="book-actions">
                <button class="book-orb read ${orbitron.className}" data-url="${targetUrl}" style="border-color:${hex};color:${hex};" aria-label="Read ${title}">${BOOK_GLYPH_HTML}</button>
                <span class="book-orb-label">Read</span>
              </span>
              <span class="book-actions">
                <button class="book-orb save ${orbitron.className}" data-save-id="${safeId}" data-save-title="${title}" data-save-author="${author}" aria-label="Save ${title} to your reading shelf" aria-pressed="false">⚑</button>
                <span class="book-orb-label"><span>Save</span></span>
              </span>
            </div>
          </div>
        `;
        gridRef.current.appendChild(article);

        const scene = new THREE.Scene();
        scene.add(new THREE.AmbientLight(0xffffff, 0.5));
        const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
        dirLight.position.set(2, 3, 4);
        scene.add(dirLight);

        const material = new THREE.MeshStandardMaterial({ color: hex, metalness: 0.85, roughness: 0.2, side: THREE.DoubleSide });
        const geom = getGeometry(book.shape);
        const mesh = new THREE.Mesh(geom, material);
        const edges = new THREE.EdgesGeometry(geom);
        mesh.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })));
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        scene.add(mesh);
        disposables.push({ geometry: geom, edges, material });

        const targetElement = document.getElementById(coverId);
        const view = { scene, mesh, targetElement, isHovered: false, baseScale: 1.0, targetScale: 1.0 };
        if (targetElement) {
          on(targetElement, 'mouseenter', () => { view.isHovered = true; });
          on(targetElement, 'mouseleave', () => { view.isHovered = false; });
        }
        renderViews.push(view);
      });
    }

    if (canvasRef.current) {
      renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true, alpha: true });
      // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
      // in place; a loss that stays gone surfaces the FEED LOST fallback,
      // and the loop below freezes while the context is lost.
      contextGuard = guardCanvasContext(canvasRef.current, { label: 'ALEXANDRIA' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setClearColor(0x000000, 0);
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.z = 4.5;

      function animate() {
        reqId = requestAnimationFrame(animate);
        if (contextGuard && contextGuard.isLost()) return; // frozen while the context is gone
        const width = window.innerWidth, height = window.innerHeight;
        if (canvasRef.current.width !== width || canvasRef.current.height !== height) renderer.setSize(width, height, false);
        renderer.setClearColor(0x000000, 0);
        renderer.setScissorTest(false);
        renderer.clear();
        renderer.setScissorTest(true);

        const pr = renderer.getPixelRatio();
        renderViews.forEach(view => {
          if (!view.targetElement) return;
          const rect = view.targetElement.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) return;
          const rw = rect.width * pr, rh = rect.height * pr, rl = rect.left * pr, rb = (height - rect.bottom) * pr;
          renderer.setViewport(rl, rb, rw, rh);
          renderer.setScissor(rl, rb, rw, rh);
          camera.aspect = rw / rh;
          camera.updateProjectionMatrix();

          if (view.isHovered) { view.mesh.rotation.y += 0.04; view.mesh.rotation.x += 0.02; view.targetScale = 1.15; }
          else { view.mesh.rotation.y += 0.005; view.mesh.rotation.x += 0.002; view.targetScale = 1.0; }
          view.baseScale += (view.targetScale - view.baseScale) * 0.1;
          view.mesh.scale.setScalar(view.baseScale);
          renderer.render(view.scene, camera);
        });
      }
      animate();
    }
    fetchBooks();

    return () => {
      clearTimeout(jumpTimer);
      cancelAnimationFrame(reqId);
      cleanups.forEach(fn => { try { fn(); } catch (e) {} });
      disposeLibrary();
      if (contextGuard) { try { contextGuard.dispose(); } catch (e) {} }
      if (renderer) { try { renderer.dispose(); } catch (e) {} }
      delete window.scrollToPage;
      delete window.alexandriaRetryLibrary;
    };
  }, [mounted, router]);

  if (!mounted) {
    if (cloudOffline) {
      return (
        <div style={{ background: '#050508', width: '100vw', height: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
          <p style={{ color: '#00f2ff', fontFamily: 'monospace', lineHeight: 1.8 }}>
            Cloud features are offline — the library needs the database connection.
          </p>
        </div>
      );
    }
    return <div style={{ background: '#050508', width: '100vw', height: '100dvh' }}></div>;
  }

  return (
    <>
      <style>{`
        .alexandria-wrapper { --bg-obsidian: #050508; --neon-cyan: #00f2ff; --neon-magenta: #fe53bb; --neon-gold: #FFD700; background: linear-gradient(rgba(5,5,8,0.74), rgba(5,5,8,0.82)), url('/images/alexandria/bg.webp') center / cover no-repeat, var(--bg-obsidian); color: #f2f2f2; width: 100vw; height: 100vh; height: 100dvh; overflow: hidden; display: flex; flex-direction: column; }
        .alexandria-wrapper::before { content: ""; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-image: linear-gradient(rgba(8, 247, 254, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(8, 247, 254, 0.05) 1px, transparent 1px); background-size: 30px 30px; z-index: 0; pointer-events: none; }
        #webgl-canvas { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; height: 100dvh; z-index: 1; pointer-events: none; }

        .carousel-container { display: flex; width: 100vw; flex: 1 1 auto; min-height: 0; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scroll-behavior: smooth; scrollbar-width: none; position: relative; z-index: 10; overscroll-behavior-x: contain; touch-action: pan-x pan-y; }
        .carousel-container::-webkit-scrollbar { display: none; }
        .carousel-page { min-width: 100vw; width: 100vw; height: 100%; scroll-snap-align: start; scroll-snap-stop: always; display: flex; flex-direction: column; align-items: center; overflow-y: auto; overflow-x: hidden; position: relative; -webkit-overflow-scrolling: touch; box-sizing: border-box; padding-bottom: calc(2rem + env(safe-area-inset-bottom)); }
        #page-studio { background: rgba(5, 5, 8, 0.95); border-right: 2px solid var(--neon-magenta); }

        .hologram-wrapper { width: 100%; height: 100%; min-height: 0; display: flex; flex-direction: column; position: relative; background: var(--bg-obsidian); }
        .hologram-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 15px 5%; padding-top: calc(15px + env(safe-area-inset-top)); background: rgba(12, 12, 18, 0.9); border-bottom: 1px solid rgba(8, 247, 254, 0.2); font-size: clamp(0.7rem, 2vw, 0.9rem); letter-spacing: 2px; z-index: 20; }
        .hologram-frame { flex: 1 1 auto; min-height: 0; width: 100%; border: none; background: var(--bg-obsidian); position: relative; z-index: 2; }

        header { position: relative; z-index: 20; background-image: linear-gradient(rgba(5,5,8,0.88),rgba(5,5,8,0.92)), url('/textures/alexandria/header-panel.jpg'); background-size: cover; width: 100%; background: rgba(5, 5, 8, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid rgba(8, 247, 254, 0.1); padding: 1rem 5%; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 5px 25px rgba(8, 247, 254, 0.05); gap: 12px; flex-wrap: wrap; row-gap: 12px; }
        .logo { background-image: linear-gradient(180deg,#bffcff,#00f2ff 55%,#0a7d8c), url('/textures/alexandria/letter-wrap.jpg'); background-size: cover; -webkit-background-clip: text; background-clip: text; color: transparent; font-size: clamp(1.4rem, 4vw, 1.8rem); font-weight: bold; letter-spacing: 0.1em; text-transform: uppercase; }
        .search-wrap { display: flex; gap: 10px; flex: 1 1 280px; max-width: 700px; flex-wrap: wrap; }
        .search-input { flex: 1 1 160px; text-overflow: ellipsis; min-width: 0; min-height: 44px; padding: 0.65rem 1rem; background: #0a0a0c; border: 1px solid #333; border-radius: 6px; color: var(--neon-cyan); font-family: monospace; font-size: 16px; }
        .search-input::placeholder { color: #5a6a70; }
        .sort-select { min-height: 44px; background: #0a0a0c; border: 1px solid #333; color: var(--neon-cyan); padding: 0.65rem 0.75rem; border-radius: 6px; font-size: 0.8rem; }
        .nav-group { display: flex; gap: 12px; flex-wrap: wrap; padding-right: 84px; }
        .nav-orb-wrap { display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .nav-orb { width: 52px; height: 52px; border-radius: 50%; border: 1.5px solid var(--neon-cyan); color: var(--neon-cyan); background-image: linear-gradient(rgba(5,5,8,0.78),rgba(5,5,8,0.86)), url('/textures/alexandria/button-wrap.jpg'); background-size: cover; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; }
        .nav-orb:active { box-shadow: 0 0 16px rgba(8,247,254,0.6); }
        .nav-orb-label { font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: #cfe8ec; }
        .book-actions { display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .book-orb { width: 52px; height: 52px; border-radius: 50%; border: 1.5px solid var(--neon-cyan); color: var(--neon-cyan); background-image: linear-gradient(rgba(5,5,8,0.78),rgba(5,5,8,0.86)), url('/textures/alexandria/button-wrap.jpg'); background-size: cover; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; font-size: 17px; }
        .book-orb:active { box-shadow: 0 0 16px rgba(8,247,254,0.6); }
        .book-orb-label { font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: #cfe8ec; }
        .nav-orb.studio { background-image: linear-gradient(rgba(5,5,8,0.72),rgba(5,5,8,0.84)), url('/textures/alexandria/orb-studio.jpg'); }
        .nav-orb.write { background-image: linear-gradient(rgba(5,5,8,0.72),rgba(5,5,8,0.84)), url('/textures/alexandria/orb-write.jpg'); }
        .nav-orb.shelf { background-image: linear-gradient(rgba(5,5,8,0.72),rgba(5,5,8,0.84)), url('/textures/alexandria/orb-my-shelf.jpg'); }
        .nav-orb.home { background-image: linear-gradient(rgba(5,5,8,0.72),rgba(5,5,8,0.84)), url('/textures/alexandria/orb-home.jpg'); }
        .book-orb.read { background-image: linear-gradient(rgba(5,5,8,0.72),rgba(5,5,8,0.84)), url('/textures/alexandria/orb-read.jpg'); }
        .book-orb.save { background-image: linear-gradient(rgba(5,5,8,0.72),rgba(5,5,8,0.84)), url('/textures/alexandria/orb-save-shelf.jpg'); }
        .nav-btn { background-image: linear-gradient(rgba(5,5,8,0.82),rgba(5,5,8,0.88)), url('/textures/alexandria/button-wrap.jpg'); background-size: cover; border: 1px solid var(--neon-cyan); color: var(--neon-cyan); min-height: 44px; padding: 0.65rem 1.1rem; border-radius: 6px; font-weight: bold; cursor: pointer; transition: background 0.25s, color 0.25s, box-shadow 0.25s; font-size: 0.8rem; letter-spacing: 1px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        .nav-btn:hover { background: var(--neon-cyan); color: #000; box-shadow: 0 0 15px rgba(8, 247, 254, 0.4); }
        .nav-btn:focus-visible, .page-btn:focus-visible, .book-btn:focus-visible, .search-input:focus-visible, .sort-select:focus-visible, .book-cover:focus-visible { outline: 2px solid var(--neon-cyan); outline-offset: 2px; }

        .video-hero-section { position: relative; width: 100%; padding: clamp(1.5rem, 5vw, 3rem) 5% 1rem 5%; display: flex; justify-content: center; align-items: center; z-index: 10; }
        .hero-video { position: relative; z-index: 2; width: 100%; max-width: 700px; aspect-ratio: 16/9; border: 1px solid rgba(255, 140, 0, 0.3); border-radius: 10px; box-shadow: 0 0 40px rgba(255, 69, 0, 0.25); background: #000; object-fit: cover; }
        .hero-text-section { text-align: center; padding: clamp(1.25rem, 4vw, 2rem) 6% clamp(1.5rem, 5vw, 3rem) 6%; z-index: 10; position: relative; max-width: 800px; }
        .hero-text-section h1 { font-size: clamp(1.8rem, 6vw, 3.2rem); background-image: linear-gradient(180deg,#fff3b0,#ffd700 55%,#9a6a1e), url('/textures/alexandria/letter-wrap.jpg'); background-size: cover; -webkit-background-clip: text; background-clip: text; color: transparent; text-transform: uppercase; margin: 0 0 1rem 0; letter-spacing: 2px; line-height: 1.15; }
        .hero-text-section p { font-family: monospace; color: #ccc; font-size: clamp(0.9rem, 2.5vw, 1rem); line-height: 1.7; margin: 0; }

        .library-container { position: relative; z-index: 10; padding: clamp(1.5rem, 4vw, 2.5rem) 5% 8rem 5%; max-width: 1400px; width: 100%; flex-grow: 1; display: flex; flex-direction: column; align-items: center; border-top: 1px solid rgba(8, 247, 254, 0.2); background: rgba(5,5,8,0.6); backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px); }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 2rem; width: 100%; padding-top: 1.5rem; }
        .no-results { grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: var(--neon-magenta); letter-spacing: 2px; font-size: 1rem; line-height: 1.8; }

        .book-card { background-image: linear-gradient(rgba(12,12,18,0.9),rgba(12,12,18,0.94)), url('/textures/alexandria/book-card.jpg'); background-size: cover; border: 1px solid rgba(8,247,254,0.15); border-radius: 10px; padding: 1.25rem; display: flex; flex-direction: column; backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px); transition: border-color 0.3s, transform 0.3s; }
        .book-card:hover { border-color: rgba(8,247,254,0.45); transform: translateY(-3px); }
        .book-cover { width: 100%; aspect-ratio: 2/3; background: radial-gradient(120% 90% at 50% 0%, var(--cover-hex,#00f2ff) 0%, #101827 55%, #050508 100%), url('/textures/alexandria/cover-fallback.jpg') center/cover; overflow: hidden; border-radius: 6px; margin-bottom: 1.25rem; cursor: pointer; position: relative; }
        .book-cover.glow-blue { box-shadow: 0 0 24px rgba(8, 247, 254, 0.25); }
        .book-cover.glow-pink { box-shadow: 0 0 24px rgba(254, 83, 187, 0.25); }
        .book-cover.glow-gold { box-shadow: 0 0 24px rgba(255, 215, 0, 0.25); }
        .cover-fallback { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.6rem; padding:1rem; text-align:center; pointer-events:none; } .cover-fallback-title { font-weight:bold; letter-spacing:2px; text-transform:uppercase; color:#fff; text-shadow:0 2px 12px rgba(0,0,0,.8); overflow-wrap:anywhere; } .cover-fallback-author { font-family:monospace; font-size:.8rem; color:#d8e6ea; text-shadow:0 1px 8px rgba(0,0,0,.9); overflow-wrap:anywhere; } .book-body { flex: 1; display: flex; flex-direction: column; text-align: center; }
        .book-title { font-size: 1.05rem; color: #f2f2f2; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 0.5rem 0; line-height: 1.4; }
        .book-author { font-family: monospace; font-size: 0.95rem; color: #999; margin-bottom: 1.25rem; line-height: 1.5; }
        .book-foot { margin-top: auto; display: flex; justify-content: space-between; align-items: center; gap: 10px; border-top: 1px solid #333; padding-top: 1rem; }
        .book-price { font-family: monospace; color: #f7931a; font-weight: bold; font-size: 0.95rem; }
        .book-btn { background-image: linear-gradient(rgba(5,5,8,0.82),rgba(5,5,8,0.88)), url('/textures/alexandria/button-wrap.jpg'); background-size: cover; border: 1px solid; min-height: 44px; padding: 0.6rem 1.25rem; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 0.8rem; letter-spacing: 1px; transition: transform 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        .book-btn:hover { transform: scale(1.05); }

        .global-footer { position: relative; flex: none; width: 100vw; background-image: linear-gradient(rgba(5,5,8,0.92),rgba(5,5,8,0.96)), url('/textures/alexandria/footer-panel.jpg'); background-size: cover; background: rgba(5, 5, 8, 0.95); border-top: 1px solid rgba(8, 247, 254, 0.2); padding: 12px 5% calc(12px + env(safe-area-inset-bottom)) 5%; display: flex; justify-content: center; align-items: center; gap: 20px; font-size: 0.8rem; color: #888; z-index: 40000; font-family: monospace; text-align: center; }
        .swipe-hint { position: fixed; bottom: calc(64px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); font-family: monospace; font-size: 0.75rem; color: #aaa; pointer-events: none; z-index: 30000; background: rgba(0,0,0,0.85); padding: 8px 20px; border-radius: 20px; border: 1px solid #333; white-space: nowrap; transition: opacity 0.5s; }
        .swipe-hint.dismissed { opacity: 0; }
        .pagination { display: flex; gap: 15px; padding: 2.5rem 0 1rem 0; align-items: center; flex-wrap: wrap; justify-content: center; }
        .page-btn { background-image: linear-gradient(rgba(5,5,8,0.82),rgba(5,5,8,0.88)), url('/textures/alexandria/button-wrap.jpg'); background-size: cover; border: 1px solid var(--neon-cyan); color: var(--neon-cyan); min-height: 44px; padding: 0.65rem 1.4rem; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 0.85rem; letter-spacing: 1px; display: inline-flex; align-items: center; gap: 8px; }
        .nav-btn svg, .page-btn svg { flex: none; }
        .page-btn:hover:not(:disabled) { background: var(--neon-cyan); color: #000; }
        .page-btn:disabled { border-color: #333; color: #555; cursor: not-allowed; }

        @media (max-width: 640px) {
          header { padding: 0.75rem 4%; }
          .grid { grid-template-columns: repeat(2, 1fr); gap: 1rem; }
          .book-card { padding: 0.9rem; }
          .book-title { font-size: 0.85rem; }
          .book-author { font-size: 0.8rem; margin-bottom: 0.9rem; }
          .book-foot { flex-direction: column; align-items: stretch; text-align: center; }
          .book-btn { width: 100%; }
          .hologram-header { font-size: 0.7rem; }
        }
        @media (prefers-reduced-motion: reduce) {
          .carousel-container { scroll-behavior: auto; }
          .book-card, .book-btn, .nav-btn { transition: none; }
        }
      `}</style>

      <div className={`alexandria-wrapper ${rajdhani.className}`}>
        <canvas id="webgl-canvas" ref={canvasRef} aria-hidden="true"></canvas>
        <div className="carousel-container" id="mainCarousel">

          <div className="carousel-page" id="page-studio" aria-label="Publisher studio">
            <div className="hologram-wrapper">
              <div className={`hologram-header ${orbitron.className}`} style={{ color: 'var(--neon-magenta)' }}>
                <span>Publisher Studio</span>
                <button className={`nav-btn ${orbitron.className}`} onClick={() => window.scrollToPage('library')} style={{ borderColor: 'var(--neon-magenta)', color: 'var(--neon-magenta)' }}><GlyphBook />Back to Library</button>
              </div>
              <iframe id="iframe-studio" className="hologram-frame" src="/publisher-studio" title="Publisher Studio"></iframe>
            </div>
          </div>

          <div className="carousel-page" id="page-library" aria-label="Library">
            <header>
              <div className={`logo ${orbitron.className}`}>Alexandria</div>
              <div className="search-wrap">
                <input type="search" id="searchInput" className="search-input" placeholder="Search title or author" aria-label="Search books" />
                <select id="sortDropdown" className={`sort-select ${orbitron.className}`} aria-label="Sort books">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="alpha">Title A–Z</option>
                  <option value="author">Author A–Z</option>
                </select>
              </div>
              <nav className="nav-group" aria-label="Alexandria sections">
                <span className="nav-orb-wrap"><button className="nav-orb studio" style={{ borderColor: 'var(--neon-magenta)', color: 'var(--neon-magenta)' }} onClick={() => window.scrollToPage('studio')} aria-label="Publisher studio"><GlyphStudio size={20} /></button><span className="nav-orb-label">Studio</span></span>
                <span className="nav-orb-wrap"><button className="nav-orb write" style={{ borderColor: 'var(--neon-gold)', color: 'var(--neon-gold)' }} onClick={() => router.push('/manuscript-forge')} aria-label="Write a book in Manuscript Forge"><GlyphBook size={20} /></button><span className="nav-orb-label">Write</span></span>
                <span className="nav-orb-wrap"><button className="nav-orb shelf" onClick={() => router.push('/profile#reader-shelf')} aria-label="Your reading shelf in your profile"><GlyphVault size={20} /></button><span className="nav-orb-label">My Shelf</span></span>
                <span className="nav-orb-wrap"><button className="nav-orb home" onClick={() => router.push('/')} style={{ borderColor: '#ff3366', color: '#ff3366' }} aria-label="Home"><GlyphHome size={20} /></button><span className="nav-orb-label">Home</span></span>
              </nav>
            </header>

            <div className="video-hero-section">
              <video className="hero-video" autoPlay loop muted playsInline preload="metadata" aria-label="Alexandria archive ambience">
                <source src="/assets/alexandria/neon-tower.mp4" type="video/mp4" />
              </video>
            </div>

            <section className="hero-text-section">
              <h1 className={orbitron.className}>Alexandria<br />Library</h1>
              <p>Find a book, read it here, and save it to your reading shelf in your profile. Authors keep 97% of every sale.</p>
            </section>

            <main className="library-container">
              <div className="grid" id="libraryGrid" ref={gridRef}></div>
              <div className="pagination" id="pagination-controls" style={{ display: 'none' }}>
                <button id="prevPage" className={`page-btn ${orbitron.className}`}><GlyphChevronL /> Previous</button>
                <span id="pageInfo" style={{ fontFamily: 'monospace', color: 'var(--neon-gold)' }}>Page 1 of 1</span>
                <button id="nextPage" className={`page-btn ${orbitron.className}`}>Next <GlyphChevronR /></button>
              </div>
            </main>
          </div>

        </div>

        <div className="global-footer">
          <span>Authors keep 97% · Olympus 3% + $1 per sale · Saved books live on your reading shelf</span>
        </div>
        <div className="swipe-hint" id="swipeHint">← Swipe for the Publisher Studio · My Shelf is in your profile</div>
      </div>
    </>
  );
}
