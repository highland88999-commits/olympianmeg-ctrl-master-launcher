// @ts-nocheck
/* eslint-disable */
'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { mergeHouseBooks } from '@/lib/alexandria/house-books';
import { ALEXANDRIA_PROGRAM_GROUPS } from '@/lib/alexandria/programs';
import { ALEXANDRIA_SECTIONS, ALEXANDRIA_ECONOMICS, paneFromSectionParam, searchProgramGroups, bookMatchesQuery } from '@/lib/alexandria/sections';

// Alexandria is ONE program (Dec 29 2026): Publisher Studio and the
// Reader Vault mount as components in their panes — no iframes
// loading whole other pages. Both load lazily on first visit to
// their pane, so the library never pays for the editor up front.
const PublisherStudio = dynamic(() => import('@/app/publisher-studio/page'), { ssr: false, loading: () => <div className="pane-loading">Opening the Publisher Studio…</div> });
const ReaderVault = dynamic(() => import('@/components/profile/ReaderVault'), { ssr: false, loading: () => <div className="pane-loading">Opening your Reader Vault…</div> });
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
const GlyphBook = () => (
  <AxGlyph><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Z" /><path d="M12 6v14" /></AxGlyph>
);
const GlyphStudio = () => (
  <AxGlyph><path d="M4 8h9 M17 8h3 M4 16h3 M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" /></AxGlyph>
);
const GlyphVault = () => (
  <AxGlyph><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.2" r="1.4" /></AxGlyph>
);
const GlyphHome = () => (
  <AxGlyph><path d="M4 11 L12 4 L20 11" /><path d="M6.5 9.5V20H17.5V9.5" /></AxGlyph>
);
const GlyphChevronL = () => (
  <AxGlyph><path d="M14.5 5.5 L8 12 L14.5 18.5" /></AxGlyph>
);
const GlyphChevronR = () => (
  <AxGlyph><path d="M9.5 5.5 L16 12 L9.5 18.5" /></AxGlyph>
);
// Same book glyph as a raw string for the innerHTML-rendered book buttons.
const BOOK_GLYPH_HTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Z"/><path d="M12 6v14"/></svg>';
const CHEVRON_L_HTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M14.5 5.5 L8 12 L14.5 18.5"/></svg>';
const CHEVRON_R_HTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M9.5 5.5 L16 12 L9.5 18.5"/></svg>';

export default function Alexandria() {
  const router = useRouter();
  // Every Alexandria-related program opens from here: the library
  // is this page, Publisher Studio is its pane, the rest are
  // their own routes (lib/alexandria/programs.js).
  const openAlexandriaProgram = (program) => {
    if (program.action === 'here') {
      document.querySelector('.library-container')?.scrollIntoView({ behavior: 'smooth' });
    } else if (program.action === 'studio') {
      window.scrollToPage('studio');
    } else {
      router.push(program.route);
    }
  };
  // One program shell: which pane is showing, which panes have been
  // visited (their components mount on first visit and stay mounted,
  // so a half-written draft survives a swipe back to the library),
  // and the one search query shared by shelves + programs directory.
  const [activePane, setActivePane] = useState('library');
  const [visitedPanes, setVisitedPanes] = useState({ library: true });
  const [searchQuery, setSearchQuery] = useState('');
  const goToPane = (pane) => {
    setVisitedPanes((v) => (v[pane] ? v : { ...v, [pane]: true }));
    setActivePane(pane);
    if (typeof window !== 'undefined' && window.scrollToPage) window.scrollToPage(pane);
  };
  const openSection = (section) => {
    if (section.kind === 'route') { router.push(section.route); return; }
    goToPane(section.pane);
    if (section.kind === 'anchor') {
      setTimeout(() => document.getElementById(section.anchor)?.scrollIntoView({ behavior: 'smooth' }), 450);
    }
  };
  const canvasRef = useRef(null);
  const gridRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);
  // Photocopier library shelf (Merlin, Dec 25 2026): listings shared
  // to Alexandria from the Hitchhiker's Guide hole. Empty/offline
  // renders nothing — the shelf never fakes stock.
  const [photoShelf, setPhotoShelf] = useState([]);
  useEffect(() => {
    let alive = true;
    fetch('/api/hitchhikers-guide/library?destination=alexandria', { cache: 'no-store' })
      .then((r) => r.json().catch(() => ({})))
      .then((data) => { if (alive && data.ok) setPhotoShelf(data.listings || []); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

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

    const paneIndex = { studio: 0, library: 1, vault: 2 };
    window.scrollToPage = function(pageName) {
      if (!carousel || !(pageName in paneIndex)) return;
      setVisitedPanes((v) => (v[pageName] ? v : { ...v, [pageName]: true }));
      setActivePane(pageName);
      // Deep-linkable sections: /alexandria?section=studio|vault.
      try {
        const url = pageName === 'library' ? '/alexandria' : `/alexandria?section=${pageName}`;
        window.history.replaceState(null, '', url);
      } catch (e) {}
      carousel.scrollTo({ left: window.innerWidth * paneIndex[pageName], behavior: 'smooth' });
    };

    // Start on the library pane, or the deep-linked section pane.
    const startPane = paneFromSectionParam(new URLSearchParams(window.location.search).get('section'));
    if (startPane !== 'library') {
      setVisitedPanes((v) => ({ ...v, [startPane]: true }));
      setActivePane(startPane);
    }
    const jumpTimer = setTimeout(() => { if (carousel) carousel.scrollLeft = window.innerWidth * paneIndex[startPane]; }, 100);

    // Dismiss the swipe hint once the user navigates away from the library.
    on(carousel, 'scroll', () => {
      if (!carousel) return;
      // A swipe is navigation too: mount the pane being swiped to and
      // keep the shell nav's active section honest.
      const idx = Math.round(carousel.scrollLeft / Math.max(1, window.innerWidth));
      const pane = ['studio', 'library', 'vault'][Math.min(2, Math.max(0, idx))];
      setVisitedPanes((v) => (v[pane] ? v : { ...v, [pane]: true }));
      setActivePane((cur) => (cur === pane ? cur : pane));
      if (hintDismissed || !swipeHint) return;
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

      filteredLibrary = masterLibrary.filter((b) => bookMatchesQuery(b, query));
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
              <span class="book-price">${displayPrice}${isFree ? '' : '<span class="book-checkout-note">Checkout not built yet</span>'}</span>
              <button class="book-btn ${orbitron.className}" data-url="${targetUrl}" style="border-color:${hex};color:${hex};">${BOOK_GLYPH_HTML}<span>Read</span></button>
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
        #page-vault { background: rgba(5, 5, 8, 0.95); border-left: 2px solid var(--neon-cyan); }

        .hologram-wrapper { width: 100%; height: 100%; min-height: 0; display: flex; flex-direction: column; position: relative; background: var(--bg-obsidian); }
        .hologram-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 15px 5%; padding-top: calc(15px + env(safe-area-inset-top)); background: rgba(12, 12, 18, 0.9); border-bottom: 1px solid rgba(8, 247, 254, 0.2); font-size: clamp(0.7rem, 2vw, 0.9rem); letter-spacing: 2px; z-index: 20; }
        .hologram-frame { flex: 1 1 auto; min-height: 0; width: 100%; border: none; background: var(--bg-obsidian); position: relative; z-index: 2; }
        .shell-nav { position: relative; z-index: 30; flex: none; display: flex; gap: 8px; align-items: center; overflow-x: auto; scrollbar-width: none; padding: calc(8px + env(safe-area-inset-top)) 4% 8px 4%; background: rgba(5,5,8,0.92); border-bottom: 1px solid rgba(8,247,254,0.25); }
        .shell-nav::-webkit-scrollbar { display: none; }
        .shell-brand { font-size: 0.95rem; letter-spacing: 2px; text-transform: uppercase; color: var(--neon-gold); white-space: nowrap; margin-right: 4px; }
        .shell-btn { flex: none; min-height: 44px; padding: 0.5rem 1rem; border-radius: 999px; border: 1px solid rgba(8,247,254,0.4); background: rgba(12,12,18,0.9); color: #cfe8ec; font-size: 0.8rem; letter-spacing: 1px; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; }
        .shell-btn[aria-current="true"] { background: var(--neon-cyan); color: #000; border-color: var(--neon-cyan); font-weight: bold; }
        .shell-btn:focus-visible { outline: 2px solid var(--neon-cyan); outline-offset: 2px; }
        .pane-mount { flex: 1 1 auto; min-height: 0; width: 100%; overflow-y: auto; overflow-x: hidden; position: relative; z-index: 2; background: var(--bg-obsidian); -webkit-overflow-scrolling: touch; }
        .pane-mount .forge-wrapper { min-height: 0 !important; height: 100%; }
        .pane-loading { padding: 3rem 1.5rem; text-align: center; font-family: monospace; color: var(--neon-cyan); line-height: 1.7; }
        .vault-mount { max-width: 900px; margin: 0 auto; padding: 1.25rem 5% 3rem 5%; box-sizing: border-box; width: 100%; }
        .book-checkout-note { display: block; font-size: 0.68rem; color: #9fb7bd; font-weight: normal; letter-spacing: 0.5px; margin-top: 2px; }
        /* The Studio's fixed controls belong to the Studio pane only —
           never floating over the library or vault. */
        #page-studio:not(.pane-active) .floating-action-btn, #page-studio:not(.pane-active) .app-modal { display: none !important; }

        #page-library > header { position: relative; z-index: 20; background-image: linear-gradient(rgba(5,5,8,0.88),rgba(5,5,8,0.92)), url('/textures/alexandria/header-panel.jpg'); background-size: cover; width: 100%; background: rgba(5, 5, 8, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid rgba(8, 247, 254, 0.1); padding: 1rem 5%; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 5px 25px rgba(8, 247, 254, 0.05); gap: 12px; flex-wrap: wrap; row-gap: 12px; }
        .logo { background-image: linear-gradient(180deg,#bffcff,#00f2ff 55%,#0a7d8c), url('/textures/alexandria/letter-wrap.jpg'); background-size: cover; -webkit-background-clip: text; background-clip: text; color: transparent; font-size: clamp(1.4rem, 4vw, 1.8rem); font-weight: bold; letter-spacing: 0.1em; text-transform: uppercase; }
        .search-wrap { display: flex; gap: 10px; flex: 1 1 280px; max-width: 700px; flex-wrap: wrap; }
        .search-input { flex: 1 1 160px; text-overflow: ellipsis; min-width: 0; min-height: 44px; padding: 0.65rem 1rem; background: #0a0a0c; border: 1px solid #333; border-radius: 6px; color: var(--neon-cyan); font-family: monospace; font-size: 16px; }
        .search-input::placeholder { color: #5a6a70; }
        .sort-select { min-height: 44px; background: #0a0a0c; border: 1px solid #333; color: var(--neon-cyan); padding: 0.65rem 0.75rem; border-radius: 6px; font-size: 0.8rem; }
        .nav-group { display: flex; gap: 10px; flex-wrap: wrap; }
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
          #page-library > header { padding: 0.75rem 4%; }
          .grid { grid-template-columns: repeat(2, 1fr); gap: 1rem; }
          .book-card { padding: 0.9rem; }
          .book-title { font-size: 0.85rem; }
          .book-author { font-size: 0.8rem; margin-bottom: 0.9rem; }
          .book-foot { flex-direction: column; align-items: stretch; text-align: center; }
          .book-btn { width: 100%; }
          .hologram-header { font-size: 0.7rem; }
        }
        .programs-directory { position: relative; z-index: 10; width: 100%; max-width: 1400px; padding: 0 5% clamp(1.5rem, 4vw, 2.5rem) 5%; box-sizing: border-box; }
        .programs-heading { text-align: center; font-size: clamp(1.2rem, 4vw, 1.7rem); letter-spacing: 2px; text-transform: uppercase; margin: 0 0 0.5rem 0; background-image: linear-gradient(180deg,#bffcff,#00f2ff 55%,#0a7d8c), url('/textures/alexandria/letter-wrap.jpg'); background-size: cover; -webkit-background-clip: text; background-clip: text; color: transparent; }
        .programs-intro { text-align: center; font-family: monospace; color: #ccc; line-height: 1.7; margin: 0 auto 1.5rem auto; max-width: 720px; }
        .programs-group-title { font-size: 1rem; letter-spacing: 2px; text-transform: uppercase; color: var(--neon-gold); margin: 1.5rem 0 0.9rem 0; }
        .programs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 1rem; }
        .program-card { background-image: linear-gradient(rgba(12,12,18,0.88),rgba(12,12,18,0.94)), url('/textures/alexandria/section-panel.jpg'); background-size: cover; border: 1px solid rgba(8,247,254,0.2); border-radius: 10px; padding: 1rem; text-align: left; color: #f2f2f2; cursor: pointer; min-height: 44px; display: flex; flex-direction: column; gap: 0.45rem; transition: border-color 0.25s, transform 0.25s; }
        .program-card:hover { border-color: rgba(8,247,254,0.55); transform: translateY(-2px); }
        .program-card:focus-visible { outline: 2px solid var(--neon-cyan); outline-offset: 2px; }
        .program-name { font-size: 0.95rem; letter-spacing: 1px; text-transform: uppercase; color: var(--neon-cyan); }
        .program-blurb { font-family: monospace; font-size: 0.85rem; color: #bbb; line-height: 1.55; }
        .program-open { font-family: monospace; font-size: 0.8rem; color: var(--neon-gold); margin-top: auto; }
        @media (max-width: 640px) { .programs-grid { grid-template-columns: repeat(2, 1fr); gap: 0.75rem; } .program-card { padding: 0.8rem; } .program-name { font-size: 0.8rem; } }
        @media (prefers-reduced-motion: reduce) {
          .carousel-container { scroll-behavior: auto; }
          .book-card, .book-btn, .nav-btn, .program-card { transition: none; }
        }
      `}</style>

      <div className={`alexandria-wrapper ${rajdhani.className}`}>
        <canvas id="webgl-canvas" ref={canvasRef} aria-hidden="true"></canvas>
        <nav className="shell-nav" aria-label="Alexandria sections">
          <span className={`shell-brand ${orbitron.className}`}>Alexandria</span>
          {ALEXANDRIA_SECTIONS.map((section) => (
            <button key={section.id} type="button" className={`shell-btn ${orbitron.className}`}
              aria-current={section.kind === 'pane' && activePane === section.pane ? 'true' : undefined}
              title={section.blurb} onClick={() => openSection(section)}>
              {section.id === 'vault' ? <GlyphVault /> : section.id === 'studio' || section.id === 'forge' ? <GlyphStudio /> : <GlyphBook />}
              {section.name}
            </button>
          ))}
          <button type="button" className={`shell-btn ${orbitron.className}`} onClick={() => router.push('/')} style={{ borderColor: '#ff3366', color: '#ff3366' }}><GlyphHome />Home</button>
        </nav>
        <div className="carousel-container" id="mainCarousel">

          <div className={`carousel-page${activePane === 'studio' ? ' pane-active' : ''}`} id="page-studio" aria-label="Publisher studio">
            <div className="hologram-wrapper">
              <div className={`hologram-header ${orbitron.className}`} style={{ color: 'var(--neon-magenta)' }}>
                <span>Publisher Studio — the author side of Alexandria</span>
                <button className={`nav-btn ${orbitron.className}`} onClick={() => goToPane('library')} style={{ borderColor: 'var(--neon-magenta)', color: 'var(--neon-magenta)' }}><GlyphBook />Back to Library</button>
              </div>
              <div className="pane-mount">
                {visitedPanes.studio
                  ? <PublisherStudio />
                  : <div className="pane-loading">Swipe here or tap Studio above to open the Publisher Studio.</div>}
              </div>
            </div>
          </div>

          <div className="carousel-page" id="page-library" aria-label="Library">
            <header>
              <div className={`logo ${orbitron.className}`}>Alexandria</div>
              <div className="search-wrap">
                <input type="search" id="searchInput" className="search-input" placeholder="Search books, authors, programs" aria-label="Search Alexandria — books, authors, and programs" onInput={(e) => setSearchQuery(e.target.value)} />
                <select id="sortDropdown" className={`sort-select ${orbitron.className}`} aria-label="Sort books">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="alpha">Title A–Z</option>
                  <option value="author">Author A–Z</option>
                </select>
              </div>
              {/* Section navigation lives in the one shell nav above
                  the carousel — no second set of doors here. */}
            </header>

            <div className="video-hero-section">
              <video className="hero-video" autoPlay loop muted playsInline preload="metadata" aria-label="Alexandria archive ambience">
                <source src="/assets/alexandria/neon-tower.mp4" type="video/mp4" />
              </video>
            </div>

            <section className="hero-text-section">
              <h1 className={orbitron.className}>The Indestructible<br />Archive</h1>
              <p>Bound geometries generated from the Nexus Codex. Direct, decentralized distribution — every book a world of its own.</p>
            </section>

            <section className="programs-directory" id="alexandria-programs" aria-label="Alexandria programs">
              <h2 className={`programs-heading ${orbitron.className}`}>Alexandria programs</h2>
              <p className="programs-intro">Everything related to Alexandria lives here, in this one program. Pick a program and it opens — books, writing, publishing, learning, and knowledge, all from this one place. The search above searches these programs and the book shelves together.</p>
              <p className="programs-intro">{ALEXANDRIA_ECONOMICS.checkoutNote}</p>
              {searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, searchQuery).length === 0 && (
                <p className="programs-intro">No programs match &ldquo;{searchQuery}&rdquo;. Clear the search to see them all.</p>
              )}
              {searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, searchQuery).map((group) => (
                <div key={group.id}>
                  <h3 className={`programs-group-title ${orbitron.className}`}>{group.title}</h3>
                  <div className="programs-grid">
                    {group.programs.map((program) => (
                      <button key={program.route} type="button" className="program-card" onClick={() => openAlexandriaProgram(program)}>
                        <span className={`program-name ${orbitron.className}`}>{program.name}</span>
                        <span className="program-blurb">{program.blurb}</span>
                        <span className="program-open">{program.action === 'here' ? 'You are here — shelves below' : 'Open →'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            {photoShelf.length > 0 && (
              <section className="programs-directory" aria-label="Photocopier library shelf">
                <h2 className={`programs-heading ${orbitron.className}`}>Photocopier shelf</h2>
                <p className="programs-intro">Shared here from the Hitchhiker&rsquo;s Guide black hole. Each copy carries its own SKU; buying spits one out of the hole and notifies the seller.</p>
                <div className="programs-grid">
                  {photoShelf.map((listing) => (
                    <button key={listing.id} type="button" className="program-card" onClick={() => router.push('/hitchhikers-guide')}>
                      <span className={`program-name ${orbitron.className}`}>{listing.title}</span>
                      <span className="program-blurb">{listing.sku} · {listing.price_gold > 0 ? `${listing.price_gold} gold` : 'free'} · {listing.inventory_label}</span>
                      <span className="program-open">{listing.sold_out ? 'Sold out' : 'Get a copy at the Guide →'}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <main className="library-container">
              <div className="grid" id="libraryGrid" ref={gridRef}></div>
              <div className="pagination" id="pagination-controls" style={{ display: 'none' }}>
                <button id="prevPage" className={`page-btn ${orbitron.className}`}><GlyphChevronL /> Previous</button>
                <span id="pageInfo" style={{ fontFamily: 'monospace', color: 'var(--neon-gold)' }}>Page 1 of 1</span>
                <button id="nextPage" className={`page-btn ${orbitron.className}`}>Next <GlyphChevronR /></button>
              </div>
            </main>
          </div>

          <div className={`carousel-page${activePane === 'vault' ? ' pane-active' : ''}`} id="page-vault" aria-label="Reader vault">
            <div className="hologram-wrapper">
              <div className={`hologram-header ${orbitron.className}`} style={{ color: 'var(--neon-cyan)' }}>
                <button className={`nav-btn ${orbitron.className}`} onClick={() => goToPane('library')}><GlyphBook />Back to Library</button>
                <span>Reader Vault — your shelf inside Alexandria</span>
              </div>
              <div className="pane-mount">
                {visitedPanes.vault ? (
                  <div className="vault-mount">
                    <ReaderVault />
                    <p style={{ fontFamily: 'monospace', color: '#9fb7bd', fontSize: '0.85rem', lineHeight: 1.7, marginTop: '1.5rem' }}>
                      This is the same Reader Vault as in your one profile —{' '}
                      <a href="/profile#vault" style={{ color: 'var(--neon-cyan)' }}>open it in your profile</a>.
                    </p>
                  </div>
                ) : <div className="pane-loading">Swipe here or tap Vault above to open your Reader Vault.</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="global-footer">
          <span>Hardcopy publisher contracts welcome · Authors set their price and keep 97% · Olympus 3% + $1 per sale · Checkout not built yet (waits on ID + Stripe)</span>
        </div>
        <div className="swipe-hint" id="swipeHint">← Swipe to explore Studio and Vault →</div>
      </div>
    </>
  );
}
