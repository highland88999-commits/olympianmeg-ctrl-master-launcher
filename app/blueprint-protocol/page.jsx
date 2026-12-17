'use client';

/*
 * Olympus | Blueprint Protocol — interactive blueprint reader.
 * Staged proposal update (Dec 2026 audit): current plan first, the
 * original vision preserved at the end in a clearly marked superseded
 * section — nothing silently erased. Current facts: olympusverse.com,
 * 50/50 profit pot (users / Olympus), aether gated behind FINTRAC MSB
 * registration and Bank of Canada RPAA registration, no presale or
 * token sale, never public money before the flip, the anti-homeless
 * foundation as a separate legal entity, launch December 11, 2027.
 * No telemetry: the particle field is canvas 2D, nothing leaves the
 * device, sections and progress are local only.
 * Wrap art: see WRAPS below; package relayed via
 * your_files/blueprint-graphics (map CSV + relay message). Every wrap
 * sits under a dark gradient, so the page reads fine before art lands.
 */

import { useEffect, useRef, useState } from 'react';

const TITLE = 'Olympus | Blueprint Protocol';
const STORAGE_KEY = 'blueprint-protocol.progress.v2';

// Wrap registry — planned paths, mirrored 1:1 in the graphics package
// map CSV (blueprint-graphics-map.csv). Art drops in on return.
const WRAPS = {
  backdrop: '/textures/blueprint-protocol/backdrop.jpg',
  headerPanel: '/textures/blueprint-protocol/header-panel.jpg',
  letterWrap: '/textures/blueprint-protocol/letter-wrap.jpg',
  navButton: '/textures/blueprint-protocol/nav-button.jpg',
  sectionPanel: '/textures/blueprint-protocol/section-panel.jpg',
  calloutPanel: '/textures/blueprint-protocol/callout-panel.jpg',
  tablePanel: '/textures/blueprint-protocol/table-panel.jpg',
  epochButton: '/textures/blueprint-protocol/epoch-button.jpg',
  topButton: '/textures/blueprint-protocol/top-button.jpg',
  supersededPanel: '/textures/blueprint-protocol/superseded-panel.jpg',
};

function Glyph({ size = 13, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ flexShrink: 0 }}>{children}</svg>
  );
}

const IC = {
  doc: <><path d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" /><path d="M14 2v6h6" /></>,
  layers: <><path d="M12 2l10 5-10 5L2 7z" /><path d="M2 12l10 5 10-5" /><path d="M2 17l10 5 10-5" /></>,
  up: <path d="M12 19V5m0 0l-6 6m6-6l6 6" />,
};

const SECTIONS = [
  { id: 'economics', num: '01', label: 'Economics of Transformation' },
  { id: 'coop', num: '02', label: 'The 50/50 Profit Pot' },
  { id: 'aether', num: '03', label: 'Aether, Gated Properly' },
  { id: 'legal', num: '04', label: 'The Olympus Foundation' },
  { id: 'roadmap', num: '05', label: 'The Execution Roadmap' },
  { id: 'midas', num: '06', label: 'The Midas Philosophy' },
  { id: 'original', num: '07', label: 'Original Vision (Superseded)' },
];

// Original allocation matrix — preserved verbatim in the superseded
// section only. It is NOT the current plan (it assumed a presale).
const ORIGINAL_ALLOCATIONS = [
  { pillar: 'The Genesis Presale', pct: '15%', purpose: 'Jumpstarts initial liquidity. Distributed to early adopters to establish market velocity.' },
  { pillar: 'The Foundation Treasury', pct: '15%', purpose: 'Dedicated exclusively to physical real estate acquisition (The Pilot House).' },
  { pillar: 'The Aetheris R&D Pool', pct: '15%', purpose: 'Locked and vested specifically for the global air filtration engineering infrastructure.' },
  { pillar: 'The Ecosystem Forge', pct: '15%', purpose: 'Feeds the 50-part digital ecosystem (hosting, node security, 3D world expansion).' },
  { pillar: 'The Philanthropy Pool', pct: '15%', purpose: 'Fuels localized charitable operations, clothing distributions, and food bank support.' },
  { pillar: 'The Valkyrie Rewards', pct: '15%', purpose: 'Reserves for the grassroots referral system and maintenance-for-tokens labor rewards.' },
  { pillar: 'Governance Buffer', pct: '10%', purpose: 'Algorithmic stabilization pool for market depth and regulatory compliance.' },
];

const EPOCHS = [
  {
    id: 1,
    title: 'Epoch 1: Build the Worlds, Earn the Right',
    lede: 'Olympus is live at olympusverse.com and growing realm by realm toward its full launch on December 11, 2027. This epoch is about real worlds, real users, and real revenue — nothing sold on a promise.',
    items: [
      'Grow the worlds and programs people actually use, and wire every monetized touchpoint into the 50/50 profit pot: half to the users who create the value, half to Olympus to keep building.',
      'No presale and no token sale. Aether is never offered to the public as money before the regulated flip described in Epoch 3.',
      'Stand up the Olympus Foundation as its own separate legal entity, so the anti-homeless work is governed and funded cleanly, apart from the platform.',
    ],
  },
  {
    id: 2,
    title: 'Epoch 2: Anchor Ground (The Pilot House)',
    lede: 'Materializing real revenue into physical, secure housing — run by the Foundation, for people the current system leaves outside.',
    items: [
      'The Foundation acquires and runs the Pilot House: supportive housing for people who are unhoused or unbanked, funded from real platform revenue and donations, not token sales.',
      'Residents get privacy and dignity first. No surveillance net, no ledger watching their corridors — the original draft proposed both, and both are superseded (see section 07).',
      'Residents can take part in the Olympus economy like any other user — creating, earning their share of the profit pot, and building a record that belongs to them.',
    ],
  },
  {
    id: 3,
    title: 'Epoch 3: Scaled Infrastructure & Aetheris',
    lede: 'Starting from anchor ground in Alberta, housing nodes branch province by province. Aether only becomes real, redeemable currency when the law says it can.',
    items: [
      'Aether flips to real money only after the regulatory gates are cleared: FINTRAC money services business (MSB) registration and Bank of Canada registration under the Retail Payment Activities Act (RPAA), with a funded reserve behind it. Until then it is never public money.',
      'There is no annual "super burn" and no supply-shock engineering — that was in the original draft and is superseded. Value comes from use, not scarcity tricks.',
      'Use the Pilot House as proof, not collateral tricks: a working house, honestly run, is what earns the next house.',
      'Aetheris air filtration stays a long-horizon engineering goal, funded only when the housing and the economy underneath it are real.',
    ],
  },
];

const CSS = `
.bp-wrap { min-height: 100dvh; background: #000; color: #fff; font-family: 'Courier New', Courier, monospace; overflow-x: hidden; box-sizing: border-box;
  --bp-noise: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 0.72 0 0 0 0 0.42 0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E"); }
.bp-wrap *, .bp-wrap *::before, .bp-wrap *::after { box-sizing: border-box; }
.bp-still { position: fixed; inset: 0; z-index: 0; pointer-events: none; background: linear-gradient(rgba(0,0,0,0.82), rgba(0,0,0,0.9)), url('${WRAPS.backdrop}') center / cover no-repeat, #000; }
.bp-still img { width: 100%; height: 100%; object-fit: cover; opacity: 0.16; display: block; }
/* Particle field sits BEHIND the reading panels and is dimmed, so no
   bright band ever crosses the text. */
.bp-canvas { position: fixed; inset: 0; width: 100vw; height: 100dvh; z-index: 1; pointer-events: none; opacity: 0.32; }
.bp-content { position: relative; z-index: 2; width: 100%; max-width: 1000px; margin: 0 auto; padding: 3rem clamp(14px, 6vw, 10%) 2rem; }
.bp-progress { position: fixed; top: 0; left: 0; height: 3px; width: 0%; z-index: 30; background: linear-gradient(90deg, #00ffcc, #f97316); transition: width 0.1s linear; }
.bp-header { background-color: rgba(0,0,0,0.86); background-image: linear-gradient(rgba(0,0,0,0.84), rgba(0,0,0,0.9)), url('${WRAPS.headerPanel}'); background-size: cover; border: 1px solid rgba(0,255,204,0.3); border-radius: 8px; padding: clamp(16px, 4vw, 32px); margin-bottom: 1.5rem; }
.bp-nav { position: sticky; top: 8px; z-index: 20; display: flex; gap: 8px; flex-wrap: wrap; padding: 12px; background-color: rgba(0,0,0,0.94); background-image: var(--bp-noise); background-size: 140px 140px; border: 1px solid rgba(0,255,204,0.3); border-radius: 8px; }
.bp-nav button { background-color: rgba(0,0,0,0.92); background-image: linear-gradient(rgba(0,0,0,0.86), rgba(0,0,0,0.92)), url('${WRAPS.navButton}'); background-size: cover; border: 1px solid rgba(0,255,204,0.4); color: #00ffcc; font-family: inherit; font-size: 0.75rem; padding: 8px 12px; cursor: pointer; border-radius: 3px; min-height: 44px; display: inline-flex; align-items: center; gap: 8px; text-shadow: none; max-width: 100%; }
.bp-nav button.active { background: #00ffcc; color: #000; font-weight: bold; }
.bp-h1 { font-size: clamp(1.9rem, 8vw, 3.5rem); color: transparent; -webkit-text-fill-color: transparent; background-image: linear-gradient(180deg, #bffcff, #00ffcc 55%, #0a7d6c), url('${WRAPS.letterWrap}'); background-size: cover; -webkit-background-clip: text; background-clip: text; margin: 0 0 1rem; text-transform: uppercase; border-bottom: 1px solid rgba(0,255,204,0.5); padding-bottom: 10px; line-height: 1.1; overflow-wrap: anywhere; }
.bp-docheader { text-align: right; font-size: 0.85rem; color: #00ffcc; margin-bottom: 1.5rem; text-transform: uppercase; border-bottom: 1px solid rgba(0,255,204,0.3); padding-bottom: 5px; overflow-wrap: anywhere; }
.bp-section { background-color: rgba(0,0,0,0.86); background-image: linear-gradient(rgba(0,0,0,0.86), rgba(0,0,0,0.92)), url('${WRAPS.sectionPanel}'); background-size: cover; border: 1px solid rgba(0,255,204,0.18); border-radius: 8px; padding: clamp(16px, 4vw, 32px); margin-top: 1.5rem; scroll-margin-top: 120px; }
.bp-section-superseded { background-image: linear-gradient(rgba(10,6,0,0.9), rgba(10,6,0,0.94)), url('${WRAPS.supersededPanel}'); border-color: rgba(249,115,22,0.35); }
.bp-h2 { font-size: clamp(1.4rem, 5.5vw, 2rem); color: #fb923c; border-left: 4px solid #f97316; padding-left: 15px; margin: 0 0 1rem; line-height: 1.25; overflow-wrap: anywhere; }
.bp-h3 { font-size: clamp(1.15rem, 4.5vw, 1.5rem); color: #fff; margin: 1.5rem 0 0.75rem; line-height: 1.3; overflow-wrap: anywhere; }
.bp-p { font-size: 1.05rem; margin: 0 0 1.2rem; line-height: 1.6; overflow-wrap: anywhere; }
.bp-ul { padding-left: 22px; margin: 0 0 1rem; }
.bp-li { font-size: 1.05rem; margin-bottom: 1rem; line-height: 1.6; overflow-wrap: anywhere; }
.bp-hl { color: #00ffcc; font-weight: bold; }
.bp-badge { display: inline-block; border: 1px solid #f97316; color: #fb923c; border-radius: 3px; padding: 4px 10px; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 1rem; background: rgba(0,0,0,0.9); }
.bp-callout { border-left: 4px solid #00ffcc; border-right: 1px solid rgba(0,255,204,0.3); border-top: 1px solid rgba(0,255,204,0.3); border-bottom: 1px solid rgba(0,255,204,0.3); padding: 20px; margin: 24px 0; border-radius: 4px; background-color: rgba(0,0,0,0.88); background-image: linear-gradient(rgba(0,0,0,0.86), rgba(0,0,0,0.92)), url('${WRAPS.calloutPanel}'); background-size: cover; }
.bp-callout-title { color: #00ffcc; font-weight: bold; margin-bottom: 10px; display: block; text-transform: uppercase; font-size: 1.1rem; }
.bp-tablewrap { max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; margin: 24px 0; border: 1px solid rgba(0,255,204,0.3); border-radius: 4px; background-color: rgba(0,0,0,0.9); background-image: linear-gradient(rgba(0,0,0,0.88), rgba(0,0,0,0.93)), url('${WRAPS.tablePanel}'); background-size: cover; }
.bp-table { width: 100%; border-collapse: collapse; min-width: 560px; }
.bp-th, .bp-td { border: 1px solid rgba(0,255,204,0.2); padding: 14px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.bp-th { color: #00ffcc; font-weight: bold; font-size: 1rem; }
.bp-epoch-tabs { display: flex; gap: 10px; flex-wrap: wrap; margin: 20px 0; position: relative; z-index: 2; }
.bp-epoch-tab { flex: 1 1 96px; justify-content: center; background-color: rgba(0,0,0,0.94); background-image: linear-gradient(rgba(0,0,0,0.88), rgba(0,0,0,0.94)), url('${WRAPS.epochButton}'); background-size: cover; border: 1px solid #f97316; color: #fb923c; font-family: inherit; padding: 10px 14px; cursor: pointer; border-radius: 3px; min-height: 44px; font-size: 0.9rem; display: inline-flex; align-items: center; gap: 8px; text-shadow: none; }
.bp-epoch-tab.active { background: #f97316; color: #000; font-weight: bold; }
/* Top lives bottom-LEFT, clear of the master portal orb (bottom-right)
   and above the fixed player bar. */
.bp-top { position: fixed; left: 16px; right: auto; bottom: calc(6rem + env(safe-area-inset-bottom, 0px)); z-index: 20; min-height: 44px; background-color: rgba(0,0,0,0.92); background-image: linear-gradient(rgba(0,0,0,0.84), rgba(0,0,0,0.9)), url('${WRAPS.topButton}'); background-size: cover; border: 1px solid #00ffcc; color: #00ffcc; font-family: inherit; font-size: 0.85rem; padding: 10px 16px; cursor: pointer; border-radius: 999px; display: inline-flex; align-items: center; gap: 8px; text-shadow: none; }
@media (max-width: 700px) {
  .bp-content { padding-top: 1.25rem; }
  .bp-nav { top: 4px; padding: 8px; }
  .bp-nav button { flex: 1 1 42%; justify-content: flex-start; font-size: 0.7rem; }
  .bp-p, .bp-li { font-size: 1rem; }
  /* Allocation table stacks into labelled rows — no sideways scroll,
     no clipped columns on a phone. */
  .bp-tablewrap { overflow-x: visible; }
  .bp-table { min-width: 0; }
  .bp-table thead { display: none; }
  .bp-table, .bp-table tbody, .bp-table tr, .bp-table td { display: block; width: 100%; }
  .bp-table tr { border-bottom: 1px solid rgba(0,255,204,0.35); padding: 6px 0; }
  .bp-td { border: none; padding: 6px 14px; }
  .bp-td::before { content: attr(data-label); display: block; color: #00ffcc; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 2px; }
}
`;

export default function BlueprintProtocolPage() {
  const canvasRef = useRef(null);
  const [activeSection, setActiveSection] = useState('economics');
  const [activeEpoch, setActiveEpoch] = useState(0);
  const [progress, setProgress] = useState(0);

  // Particle vortex background (canvas 2D — no external libraries).
  // Dim, sparse on phones, and spread over the full height so no
  // bright band sits across the reading text.
  useEffect(() => {
    document.title = TITLE;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let mx = 0;
    let my = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const onMove = (e) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    document.addEventListener('mousemove', onMove);

    const palette = ['#00ffcc', '#f97316', '#ffd700', '#2dd4bf'];
    const COUNT = window.innerWidth < 700 ? 240 : 520;
    const parts = [];
    for (let i = 0; i < COUNT; i++) {
      parts.push({
        angle: Math.random() * Math.PI * 2,
        radius: Math.random() * 45,
        speed: Math.random() * 0.008 + 0.002,
        yFrac: Math.random(),
        weave: Math.random() * 100,
        color: palette[(Math.random() * palette.length) | 0],
      });
    }

    let t = 0;
    const draw = () => {
      t += 0.016;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2 + mx * 24;
      const cy = h / 2 - my * 24;
      const scale = Math.min(w, h) / 50;
      for (const p of parts) {
        p.angle += p.speed;
        p.radius += p.speed * 2.5;
        if (p.radius > 45) {
          p.radius = Math.random() * 2;
          p.yFrac = Math.random();
        }
        const r = p.radius * scale;
        const x = cx + Math.cos(p.angle) * r;
        const yy = p.yFrac * h + Math.sin(t + p.weave) * 6;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, yy, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove', onMove);
    };
  }, []);

  // Reading progress + section tracking.
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
      const ids = SECTIONS.map((s) => s.id);
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById('bp-' + id);
        if (el && el.getBoundingClientRect().top < 160) current = id;
      }
      setActiveSection(current);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ section: current }));
      } catch { /* private mode — progress simply isn't saved */ }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jump = (id) => {
    const el = document.getElementById('bp-' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bp-wrap">
      <style>{CSS}</style>
      <div className="bp-still" aria-hidden="true"><img src="/images/blueprint-protocol/blueprint-bg.webp" alt="" /></div>
      <canvas ref={canvasRef} className="bp-canvas" aria-hidden="true" />
      <div className="bp-progress" style={{ width: progress + '%' }} />

      <div className="bp-content">
        <header className="bp-header">
          <div className="bp-docheader">Olympus Blueprint Protocol // olympusverse.com</div>
          <h1 className="bp-h1">Olympus Blueprint Reader</h1>
          <p className="bp-p">This is the current blueprint for Olympus: a living multiverse of worlds and programs at <span className="bp-hl">olympusverse.com</span>, built to turn digital creation into real livelihoods and, through a separate foundation, real housing. Full launch: <span className="bp-hl">December 11, 2027</span>. The original vision is preserved at the end of this page, marked superseded where the plan has changed — read the current plan first.</p>
        </header>

        <nav className="bp-nav" aria-label="Blueprint sections">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={activeSection === s.id ? 'active' : ''}
              onClick={() => jump(s.id)}
            >
              <Glyph>{IC.doc}</Glyph>{s.num} // {s.label}
            </button>
          ))}
        </nav>

        <section id="bp-economics" className="bp-section">
          <h2 className="bp-h2">1. The Economics of Transformation</h2>
          <p className="bp-p">The foundation of this ecosystem rests on the economic principle of transforming raw materials into capital assets. A raw penny holds a static, baseline value — often less than the cost to mint it. However, if one million pennies are melted down and forged into a factory component that mass-produces plastic containers, the value of that copper is no longer based on the metal itself; it is based entirely on the future productive output of the goods it generates.</p>
          <p className="bp-p">This exact logic is applied to computer-generated light particles, pixels, and code within <span className="bp-hl">olympusverse.com</span>. By forging interactive 3D spatial environments, virtual commerce hubs, and digital architecture, we transform infinite digital resources into high-value capital assets. The value is not backed by fiat debt or by a token sale; it is backed by the tangible, functional output of the digital multiverse and the revenue that output earns.</p>
        </section>

        <section id="bp-coop" className="bp-section">
          <h2 className="bp-h2">2. The Cooperative Economy (50/50 Profit Pot)</h2>
          <p className="bp-p">To eliminate the friction of traditional corporate structures and build a massive participation moat, Olympus runs a <strong>50/50 profit pot</strong>: when the platform makes money, the profit is split down the middle between the users who created the value and Olympus itself.</p>
          <div className="bp-callout">
            <span className="bp-callout-title">Half to the People, Half to the Build</span>
            <p className="bp-p">Every monetized touchpoint — digital creations, shows, books, merchandise, services — feeds the same pot, and the pot splits the same way every time.</p>
            <ul className="bp-ul">
              <li className="bp-li"><strong>50% to users:</strong> the creators, developers, performers, and referrers whose work and audience made the sale happen. Account money stays locked to that account and moves only when its owner moves, uses, or accumulates it.</li>
              <li className="bp-li"><strong>50% to Olympus:</strong> hosting, world-building, and the long road to the Foundation&apos;s housing work — reinvested in the thing that pays everyone.</li>
            </ul>
            <p className="bp-p">No invented rates live on this page: where a surface has its own published split or fee, that surface states it plainly before anyone pays.</p>
          </div>
        </section>

        <section id="bp-aether" className="bp-section">
          <h2 className="bp-h2">3. Aether, Gated Properly</h2>
          <p className="bp-p">Aether is the endgame currency of Olympus — real and redeemable one day, and deliberately <strong>not</strong> public money until that day is legal. The gates are not optional and they are not marketing:</p>
          <ul className="bp-ul">
            <li className="bp-li"><strong>FINTRAC:</strong> registration as a money services business (MSB) in Canada.</li>
            <li className="bp-li"><strong>Bank of Canada:</strong> registration under the Retail Payment Activities Act (RPAA).</li>
            <li className="bp-li"><strong>A mature economy and a funded reserve</strong> behind every unit, plus housing for the Foundation kept separate from the currency.</li>
          </ul>
          <p className="bp-p">Until those gates clear there is <span className="bp-hl">no presale, no token sale, and no public money</span> — aether earned in-world stays in-world. Anyone selling you &quot;Olympus tokens&quot; before the flip is not selling you Olympus.</p>
        </section>

        <section id="bp-legal" className="bp-section">
          <h2 className="bp-h2">4. The Legal Bridge: The Olympus Foundation</h2>
          <p className="bp-p">To materialize digital wealth into physical reality in Canada, the anti-homeless work lives in a <strong>separate legal entity</strong> — the Olympus Foundation — governed and funded apart from the platform, so housing money is never platform money and platform risk never lands on residents.</p>
          <ul className="bp-ul">
            <li className="bp-li"><strong>Relief of poverty, plainly:</strong> supportive housing and basic necessities for vulnerable people, starting with the Pilot House.</li>
            <li className="bp-li"><strong>Funded by real revenue and honest donations.</strong> The original draft described a CRA tax-receipt loop that recycled refunds back into the ecosystem; that claim is superseded and withdrawn (see section 07). No tax loop is promised here.</li>
          </ul>
        </section>

        <section id="bp-roadmap" className="bp-section">
          <h2 className="bp-h2">5. The Execution Roadmap (The Epochs)</h2>
          <div className="bp-epoch-tabs" role="tablist" aria-label="Epochs">
            {EPOCHS.map((e, i) => (
              <button
                key={e.id}
                type="button"
                role="tab"
                aria-selected={activeEpoch === i}
                className={'bp-epoch-tab' + (activeEpoch === i ? ' active' : '')}
                onClick={() => setActiveEpoch(i)}
              >
                <Glyph>{IC.layers}</Glyph>Epoch {e.id}
              </button>
            ))}
          </div>
          <h3 className="bp-h3">{EPOCHS[activeEpoch].title}</h3>
          <p className="bp-p">{EPOCHS[activeEpoch].lede}</p>
          <ul className="bp-ul">
            {EPOCHS[activeEpoch].items.map((item, i) => (
              <li className="bp-li" key={i}>{item}</li>
            ))}
          </ul>
        </section>

        <section id="bp-midas" className="bp-section">
          <h2 className="bp-h2">6. The Midas Philosophy</h2>
          <p className="bp-p">The Olympus ecosystem is built on a specific aesthetic and operational philosophy: the high-tech, hooded explorer. Like Midas, the objective is not to hoard wealth in a vault, but to ensure that everything the ecosystem touches — from an incomplete piece of code, to an abandoned building, to a localized community — is transformed into high-value, functional capital. By distributing the wealth immediately back into the hands of the creators and the infrastructure, the system becomes an unstoppable, self-reliant engine.</p>
        </section>

        <section id="bp-original" className="bp-section bp-section-superseded">
          <span className="bp-badge">Superseded — original vision, preserved</span>
          <h2 className="bp-h2">7. The Original Vision (Superseded)</h2>
          <p className="bp-p">What follows is the original blueprint, kept on the record rather than silently erased. Where it conflicts with sections 01–06, sections 01–06 win. In particular, these original claims are <strong>withdrawn</strong>: the old domain (the site is olympusverse.com), a genesis presale and token allocation, a CRA tax-receipt recycling loop, a surveillance net in residents&apos; housing, maintenance-for-tokens labour, and an annual 25% &quot;super burn.&quot; None of those are the plan.</p>
          <h3 className="bp-h3">Original 15% Allocation Matrix (superseded)</h3>
          <div className="bp-tablewrap">
            <table className="bp-table">
              <thead>
                <tr>
                  <th className="bp-th">Pillar</th>
                  <th className="bp-th">Allocation</th>
                  <th className="bp-th">Direct Systemic Purpose</th>
                </tr>
              </thead>
              <tbody>
                {ORIGINAL_ALLOCATIONS.map((row) => (
                  <tr key={row.pillar}>
                    <td className="bp-td" data-label="Pillar">{row.pillar}</td>
                    <td className="bp-td bp-hl" data-label="Allocation">{row.pct}</td>
                    <td className="bp-td" data-label="Direct Systemic Purpose">{row.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="bp-h3">Original Epochs (superseded)</h3>
          <ul className="bp-ul">
            <li className="bp-li"><strong>Epoch 1 (original):</strong> deploy 50/50 smart contracts, launch a retail engine on the community split, and incorporate the Foundation for charitable status as a self-funded infrastructure that reduces the public tax burden.</li>
            <li className="bp-li"><strong>Epoch 2 (original):</strong> liquidate the treasury allocation to acquire the Pilot House, retrofit corridors with a high-definition surveillance net on an immutable ledger, install QR portals in every unit for decentralized identity and wallets, and pay residents in tokens for maintenance.</li>
            <li className="bp-li"><strong>Epoch 3 (original):</strong> execute an annual 25% super burn to create a supply shock, finance expansion against the Pilot House, and activate the Aetheris air-filtration network with a tokenized labour pool.</li>
          </ul>
          <p className="bp-p">The heart of the original — transform what the world discards into capital, split the profit with the people who make it, and house people with the proceeds — is still the heart of Olympus. The machinery above is not.</p>
        </section>
      </div>

      <button type="button" className="bp-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <Glyph>{IC.up}</Glyph>Top
      </button>
      <div aria-hidden="true" className="player-clear" />
    </div>
  );
}
