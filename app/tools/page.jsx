'use client';
/* TOOLS — one workbench. Purpose plain: every work instrument in one
   place, and Holoframe to run several side by side without losing place. */
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import registry from '@/lib/tools/registry.js';
import { wrapPlate } from '@/lib/tools/wraps.js';
const { GROUPS, TOOLS } = registry;
const CSS = `
.tl-root{min-height:100dvh;background:#07070d;color:#f4f4f5;font-family:ui-sans-serif,system-ui,sans-serif}
.tl-wrap{max-width:1120px;margin:0 auto;padding:20px 16px 96px}
.tl-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-right:104px;min-height:64px}
.tl-count{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:#d6d3e0;white-space:nowrap}
.tl-orbwrap{display:inline-flex;flex-direction:column;align-items:center;gap:4px}
.tl-orb{width:56px;height:56px;border-radius:50%;border:2px solid rgba(251,146,60,.65);background:#171226;color:#fdba74;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.tl-orb:active,.tl-orb.on{background:#fb923c;color:#1a0e02;box-shadow:0 0 18px rgba(251,146,60,.8)}
.tl-orblabel{font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;color:#e7e5f0;text-align:center;max-width:76px}
.tl-head{text-align:center;padding:30px 18px;border-radius:18px;border:1px solid rgba(251,146,60,.35);margin-bottom:18px}
.tl-head h1{margin:0;font-size:clamp(2.2rem,8vw,4rem);letter-spacing:.24em;text-indent:.24em}
.tl-head p{margin:12px auto 0;max-width:620px;color:#e7e5f0;line-height:1.6;font-size:1.02rem}
.tl-search{display:block;width:100%;max-width:480px;margin:0 auto 16px;padding:14px 18px;border-radius:999px;border:1px solid rgba(251,146,60,.5);background:#0c0c18;color:#fff;font-size:1rem;box-sizing:border-box}
.tl-sections{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-bottom:26px}
.tl-group{margin-bottom:30px}
.tl-ghead{padding:14px 18px;border-radius:14px;border:1px solid rgba(255,255,255,.14);margin-bottom:14px}
.tl-ghead h2{margin:0;font-size:.95rem;letter-spacing:.24em;text-transform:uppercase;color:#fdba74}
.tl-ghead span{color:#e7e5f0;font-size:.9rem}
.tl-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.tl-card{border-radius:16px;border:1px solid rgba(255,255,255,.16);padding:18px;display:flex;flex-direction:column;gap:8px}
.tl-card h3{margin:0;font-size:1.05rem;letter-spacing:.1em;text-transform:uppercase}
.tl-card p{margin:0;color:#e7e5f0;line-height:1.55;font-size:.94rem}
.tl-card .why{color:#b8b4c8;font-size:.85rem}
.tl-cardfoot{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
.tl-route{font-size:.72rem;letter-spacing:.12em;color:#b8b4c8;text-transform:uppercase}
.tl-empty{text-align:center;color:#e7e5f0;padding:40px 16px}
.tl-foot{text-align:center;color:#b8b4c8;font-size:.85rem;line-height:1.7;padding:18px;border-radius:14px;border:1px solid rgba(255,255,255,.12)}
`;
function Orb({ label, glyph, onClick, on }) {
  return (<span className="tl-orbwrap">
    <button type="button" className={'tl-orb' + (on ? ' on' : '')} onClick={onClick} aria-label={label}>{glyph}</button>
    <span className="tl-orblabel">{label}</span></span>);
}
export default function ToolsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState('');
  const [section, setSection] = useState('all');
  const q = filter.trim().toLowerCase();
  const groups = useMemo(() => GROUPS
    .filter((g) => section === 'all' || section === g.id)
    .map((g) => ({ ...g, tools: TOOLS.filter((t) => t.group === g.id &&
      (!q || (t.name + ' ' + t.purpose + ' ' + t.route).toLowerCase().includes(q))) }))
    .filter((g) => g.tools.length), [q, section]);
  const count = groups.reduce((n, g) => n + g.tools.length, 0);
  return (
    <div className="tl-root"><style>{CSS}</style>
      <div className="tl-wrap">
        <div className="tl-top">
          <Orb label="Home" glyph="⌂" onClick={() => router.push('/')} />
          <span className="tl-count">{count} of 15 tools</span>
        </div>
        <header className="tl-head" style={wrapPlate('hero-plate')}>
          <h1>TOOLS</h1>
          <p>One workbench. Every instrument you work with, in one place —
            and Holoframe runs several side by side, so you can multitask
            without losing your place.</p>
          <div style={{ marginTop: 16 }}>
            <Orb label="Multitask" glyph="▦" onClick={() => router.push('/holoframe')} />
          </div>
        </header>
        <input className="tl-search" style={wrapPlate('search-plate')} type="search" value={filter}
          onChange={(e) => setFilter(e.target.value)} placeholder="Search tools…" aria-label="Search tools" />
        <div className="tl-sections">
          <Orb label="All" glyph="✦" on={section === 'all'} onClick={() => setSection('all')} />
          {GROUPS.map((g) => (
            <Orb key={g.id} label={g.name.split(' ')[0]} glyph="●" on={section === g.id}
              onClick={() => setSection(section === g.id ? 'all' : g.id)} />
          ))}
        </div>
        {groups.length === 0 ? (
          <div className="tl-empty" style={wrapPlate('card-plate')}>No tools match “{filter}”. Try another word.</div>
        ) : groups.map((g) => (
          <section className="tl-group" key={g.id} aria-label={g.name}>
            <div className="tl-ghead" style={wrapPlate(g.id + '-plate')}>
              <h2>{g.name}</h2><span>{g.blurb}</span>
            </div>
            <div className="tl-grid">
              {g.tools.map((t) => (
                <article className="tl-card" key={t.key} style={wrapPlate('card-plate')}>
                  <h3>{t.name}</h3>
                  <p>{t.purpose}</p>
                  <p className="why">{t.distinct}</p>
                  <div className="tl-cardfoot">
                    <span className="tl-route">{t.route}</span>
                    <Orb label="Launch" glyph="→" onClick={() => router.push(t.route)} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        <footer className="tl-foot" style={wrapPlate('foot-plate')}>
          Forge edits code. Terminal is one shell with your files.
          Holoframe is many monitors at once — that is the difference.
        </footer>
      </div>
    </div>
  );
}
