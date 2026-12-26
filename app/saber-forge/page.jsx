'use client';

// app/saber-forge/page.jsx — THE LIGHTSABER FORGE (Merlin,
// Dec 15, 2026). Build your lightsaber: emitter, body, grip and
// pommel from the parts shelf, a crystal for its heart, blade
// colour and length, an ignition preview, then forge it into
// your backpack — where it rides as a named card, equips like
// any weapon, and shows in your hand in Alien / Predator /
// Crossover. Multiple sabers live in the pack; any forged saber
// can be brought back to the bench and re-forged in place.
//
// Placement: the bench is its own route (/saber-forge), reached
// from the backpack's lightsaber slot in every realm and from
// the profile pack. Forging is FREE for now — any cost is
// Merlin's call, proposed in the round report, never invented
// here. Original design language; no franchise names/assets.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { equippedWeaponEntry, setActiveWeapon } from '@/lib/backpack/backpack';
import { PACK_CARD_SABER, PACK_ICON } from '@/lib/backpack/art';
import {
  SABER_BLADE_COLOURS,
  SABER_BLADE_LENGTHS,
  SABER_BODIES,
  SABER_CRYSTALS,
  SABER_EMITTERS,
  SABER_FORGE_ART,
  SABER_GRIPS,
  SABER_POMMELS,
  DEFAULT_SABER_DESIGN,
  defaultSaberName,
  forgeSaberIntoRecord,
  forgedSabers,
  saberBladeMetres,
  saberBodyById,
  saberCrystalById,
  saberDesignOf,
  saberGripById,
  sanitizeSaberDesign,
  SABER_WRAP_COMPONENTS,
} from '@/lib/saber-forge/saber-forge';

const INK = '#e8f4ff';
const DIM = 'rgba(232,244,255,0.72)';

/** Layered preview: the saber as built, blade lit or dark.
 *  Every part choice changes the drawing — emitter shape, body
 *  finish, grip wrap, pommel, crystal window, blade colour and
 *  length. The glow breathes (light animates, house wrap rule)
 *  and ignition extends the blade from the emitter. */
function SaberPreview({ design, lit }) {
  const body = saberBodyById(design.body);
  const grip = saberGripById(design.grip);
  const crystal = saberCrystalById(design.crystal);
  const bladePx = Math.round(saberBladeMetres(design) * 132);
  const bladeTop = 176 - bladePx;
  const bands = grip ? grip.bands : 0;
  return (
    <svg
      data-testid="saber-forge-preview"
      data-lit={lit ? 'true' : 'false'}
      data-blade-colour={design.bladeColour}
      viewBox="0 0 200 330"
      role="img"
      aria-label={`Lightsaber preview: ${crystal ? crystal.name : 'crystal'}, ${design.bladeLength} blade, ${lit ? 'ignited' : 'dark'}`}
      style={{ display: 'block', height: 300, width: 'auto', maxWidth: '100%', margin: '0 auto' }}
    >
      <defs>
        <filter id="saber-blade-blur" x="-80%" y="-20%" width="260%" height="140%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        {/* Per-component graphic wraps, MIRRORED in every edge: the
            tile is the graphic + its mirror on both axes, so it
            repeats seamlessly (house wrap rule). */}
        {SABER_WRAP_COMPONENTS.map((c) => {
          const w = design.wraps && design.wraps[c];
          if (!w) return null;
          return (
            <pattern key={c} id={`saber-wrap-${c}`} width="44" height="44"
              patternUnits="userSpaceOnUse">
              <image href={w.src} x="0" y="0" width="22" height="22" preserveAspectRatio="xMidYMid slice" />
              <image href={w.src} x="22" y="0" width="22" height="22" preserveAspectRatio="xMidYMid slice"
                transform="translate(66 0) scale(-1 1)" />
              <image href={w.src} x="0" y="22" width="22" height="22" preserveAspectRatio="xMidYMid slice"
                transform="translate(0 66) scale(1 -1)" />
              <image href={w.src} x="22" y="22" width="22" height="22" preserveAspectRatio="xMidYMid slice"
                transform="translate(66 66) scale(-1 -1)" />
            </pattern>
          );
        })}
      </defs>
      <style>{`
        @keyframes saberHumPulse { 0%,100% { opacity: 0.55; } 50% { opacity: 0.95; } }
        .saber-hum { animation: saberHumPulse 1.6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .saber-hum { animation: none; } }
      `}</style>
      {/* Blade: glow sheath + white core, extends on ignition. */}
      <g
        style={{
          transform: `scaleY(${lit ? 1 : 0.02})`,
          transformOrigin: '100px 176px',
          transition: 'transform 300ms cubic-bezier(0.2, 0.9, 0.3, 1)',
        }}
      >
        <rect className="saber-hum" x="91" y={bladeTop} width="18" height={bladePx}
          rx="9" fill={design.bladeColour} filter="url(#saber-blade-blur)" />
        <rect x="95" y={bladeTop} width="10" height={bladePx} rx="5"
          fill={design.bladeColour} opacity="0.85" />
        <rect x="97.5" y={bladeTop} width="5" height={bladePx} rx="2.5" fill="#ffffff" />
        <circle cx="100" cy={bladeTop + 3} r="4" fill="#ffffff" />
      </g>
      {/* Emitter variants. */}
      {design.emitter === 'halo-ring' && (
        <g>
          <rect x="88" y="176" width="24" height="12" rx="3" fill="#3a4150" />
          <ellipse cx="100" cy="176" rx="17" ry="5" fill="none" stroke="#c9a227" strokeWidth="4" />
        </g>
      )}
      {design.emitter === 'flared-bell' && (
        <path d="M84 176 L116 176 L108 194 L92 194 Z" fill="#3a4150" stroke="#c9a227" strokeWidth="2" />
      )}
      {design.emitter === 'crown-teeth' && (
        <g fill="#3a4150" stroke="#c9a227" strokeWidth="1.5">
          <rect x="88" y="184" width="24" height="10" rx="2" />
          <path d="M88 184 L92 168 L96 184 Z" />
          <path d="M96 184 L100 166 L104 184 Z" />
          <path d="M104 184 L108 168 L112 184 Z" />
        </g>
      )}
      {design.emitter === 'needle-guard' && (
        <g>
          <rect x="90" y="176" width="20" height="14" rx="3" fill="#3a4150" />
          <path d="M114 196 L120 158 L124 196 Z" fill="#9aa7b4" />
        </g>
      )}
      {/* Body with the crystal window. */}
      <rect x="89" y="194" width="22" height="40" rx="4" fill={body ? body.colour : '#23262e'}
        stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <circle cx="100" cy="214" r="7" fill={crystal ? crystal.colour : '#67e8f9'}
        stroke="#ffffff" strokeWidth="1.5" />
      {lit && <circle className="saber-hum" cx="100" cy="214" r="12"
        fill={design.bladeColour} opacity="0.35" filter="url(#saber-blade-blur)" />}
      {/* Grip wrap + bands. */}
      <rect x="90" y="234" width="20" height="52" rx="4" fill={grip ? grip.colour : '#15181f'}
        stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      {Array.from({ length: bands }, (_, i) => (
        <rect key={i} x="90" y={240 + i * (44 / Math.max(1, bands))} width="20" height="4"
          fill="rgba(255,255,255,0.4)" />
      ))}
      {/* Pommel variants. */}
      {design.pommel === 'flat-cap' && (
        <rect x="88" y="286" width="24" height="10" rx="3" fill="#3a4150" stroke="#c9a227" strokeWidth="1.5" />
      )}
      {design.pommel === 'spike' && (
        <path d="M90 286 L110 286 L100 312 Z" fill="#9aa7b4" />
      )}
      {design.pommel === 'loop-ring' && (
        <g>
          <rect x="90" y="286" width="20" height="8" rx="3" fill="#3a4150" />
          <circle cx="100" cy="306" r="11" fill="none" stroke="#c9a227" strokeWidth="4" />
        </g>
      )}
      {design.pommel === 'crystal-orb' && (
        <g>
          <rect x="90" y="286" width="20" height="8" rx="3" fill="#3a4150" />
          <circle cx="100" cy="306" r="11" fill={crystal ? crystal.colour : '#67e8f9'}
            stroke="#ffffff" strokeWidth="1.5" />
        </g>
      )}
      {/* Graphic wraps over each component (live preview). */}
      {design.wraps?.emitter && (
        <rect x="84" y="168" width="32" height="26" rx="4" fill="url(#saber-wrap-emitter)"
          opacity="0.92" stroke="rgba(255,255,255,0.4)" />
      )}
      {design.wraps?.body && (
        <rect x="89" y="194" width="22" height="40" rx="4" fill="url(#saber-wrap-body)"
          opacity="0.92" stroke="rgba(255,255,255,0.4)" />
      )}
      {design.wraps?.crystal && (
        <circle cx="100" cy="214" r="7" fill="url(#saber-wrap-crystal)"
          stroke="#ffffff" strokeWidth="1.5" />
      )}
      {design.wraps?.grip && (
        <rect x="90" y="234" width="20" height="52" rx="4" fill="url(#saber-wrap-grip)"
          opacity="0.92" stroke="rgba(255,255,255,0.4)" />
      )}
      {design.wraps?.pommel && (
        <rect x="88" y="286" width="24" height="14" rx="3" fill="url(#saber-wrap-pommel)"
          opacity="0.92" stroke="rgba(255,255,255,0.4)" />
      )}
    </svg>
  );
}

function Section({ title, children }) {
  return (
    <section style={{ marginTop: 18 }}>
      <h2 style={{ fontSize: 12, letterSpacing: '0.22em', color: DIM, margin: '0 0 8px' }}>
        {title.toUpperCase()}
      </h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{children}</div>
    </section>
  );
}

function Chip({ selected, accent, onClick, label, sub, testId }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={selected}
      onClick={onClick}
      style={{
        minHeight: 44, padding: '7px 13px', borderRadius: 999, cursor: 'pointer',
        border: `2px solid ${selected ? accent : 'rgba(232,244,255,0.28)'}`,
        background: selected ? 'rgba(103,232,249,0.16)' : 'rgba(10,16,24,0.72)',
        color: INK, fontSize: 13, fontWeight: selected ? 800 : 600, lineHeight: 1.25,
        boxShadow: selected ? `0 0 14px ${accent}66` : 'none',
      }}
    >
      {label}
      {sub ? <span style={{ display: 'block', fontSize: 10.5, fontWeight: 500, color: DIM }}>{sub}</span> : null}
    </button>
  );
}

function Swatch({ selected, colour, onClick, label, testId }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onClick}
      style={{
        width: 46, height: 46, minWidth: 46, borderRadius: '50%', cursor: 'pointer',
        border: `3px solid ${selected ? '#ffffff' : 'rgba(232,244,255,0.3)'}`,
        background: `radial-gradient(circle at 35% 35%, #ffffff, ${colour} 55%, rgba(0,0,0,0.55))`,
        boxShadow: selected ? `0 0 18px ${colour}` : `0 0 8px ${colour}55`,
        padding: 0,
      }}
    />
  );
}

const WRAP_LABELS = {
  emitter: 'Emitter', body: 'Body', grip: 'Grip',
  pommel: 'Pommel', crystal: 'Crystal window',
};

/** Per-component graphic picker: ANY Olympus graphic (the full
 *  texture catalog, paged from /api/museum/graphics — the museum
 *  pattern) on ANY hilt component, mirrored, previewed live. */
function WrapPicker({ design, pick, accent }) {
  const [component, setComponent] = useState('body');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (q, off, append) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(
        `/api/museum/graphics?offset=${off}&limit=60&q=${encodeURIComponent(q.trim())}`,
      );
      if (!res.ok) throw new Error(`graphics ${res.status}`);
      const data = await res.json();
      setTotal(data.total || 0);
      setOffset(off + (data.items || []).length);
      setItems((prev) => (append ? [...prev, ...(data.items || [])] : (data.items || [])));
    } catch {
      setError('The graphics catalog could not be reached — try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load('', 0, false); }, [load]);

  const current = design.wraps ? design.wraps[component] : null;
  const setWrap = (wrap) => pick({ wraps: { ...design.wraps, [component]: wrap } });

  return (
    <div data-testid="saber-wrap-picker">
      <p style={{ margin: '0 0 10px', fontSize: 13.5, color: DIM, lineHeight: 1.55 }}>
        Every hilt component can wear any of Olympus&apos;s graphics
        {total ? ` (${total.toLocaleString()} in the catalog)` : ''} — mirrored
        seamlessly, previewed live above, saved with the saber in your backpack.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Hilt component to wrap">
        {SABER_WRAP_COMPONENTS.map((c) => (
          <button key={c} type="button" data-testid={`wrap-component-${c}`}
            aria-pressed={component === c} onClick={() => setComponent(c)}
            style={{ width: 64, height: 64, borderRadius: '50%', cursor: 'pointer',
              border: `2.5px solid ${component === c ? accent : 'rgba(232,244,255,0.35)'}`,
              color: INK, fontSize: 10, fontWeight: 800, lineHeight: 1.2,
              background: design.wraps?.[c]
                ? `linear-gradient(rgba(6,10,16,0.45), rgba(6,10,16,0.45)), url(${design.wraps[c].src}) center/cover`
                : 'rgba(10,16,24,0.85)' }}>
            {WRAP_LABELS[c].toUpperCase()}
          </button>
        ))}
      </div>
      <p style={{ margin: '10px 0 0', fontSize: 13, color: DIM }}>
        {WRAP_LABELS[component]}: {current ? current.title || current.id : 'no graphic wrap yet'}
        {current && (
          <button type="button" onClick={() => setWrap(null)}
            style={{ marginLeft: 10, minHeight: 44, padding: '4px 14px', borderRadius: 999,
              cursor: 'pointer', border: '1.5px solid rgba(232,244,255,0.4)',
              background: 'rgba(10,16,24,0.8)', color: INK, fontWeight: 700 }}>
            Remove wrap
          </button>
        )}
      </p>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') load(query, 0, false); }}
          placeholder="Search all Olympus graphics…" aria-label="Search graphics"
          style={{ flex: 1, minWidth: 0, minHeight: 48, borderRadius: 999, padding: '0 16px',
            fontSize: 15, border: `1.5px solid ${accent}66`,
            background: 'rgba(6,10,16,0.9)', color: INK }} />
        <button type="button" onClick={() => load(query, 0, false)}
          style={{ width: 64, height: 64, borderRadius: '50%', cursor: 'pointer', flexShrink: 0,
            border: `2px solid ${accent}`, background: 'rgba(10,16,24,0.85)',
            color: INK, fontWeight: 800, fontSize: 11 }}>
          SEARCH
        </button>
      </div>
      {error && <p role="alert" style={{ color: '#fca5a5', fontSize: 13 }}>{error}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))',
        gap: 8, marginTop: 12 }} role="listbox" aria-label={`Graphics for the ${WRAP_LABELS[component]}`}>
        {items.map((g) => (
          <button key={g.id} type="button" role="option"
            aria-selected={!!current && current.id === g.id}
            aria-label={`Wrap the ${WRAP_LABELS[component]} in ${g.title}`}
            title={g.title}
            onClick={() => setWrap({ id: g.id, src: g.src, title: g.title })}
            style={{ padding: 0, borderRadius: 14, overflow: 'hidden', cursor: 'pointer',
              border: `3px solid ${current && current.id === g.id ? accent : 'rgba(232,244,255,0.18)'}`,
              background: 'rgba(10,16,24,0.85)', minHeight: 72 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.src} alt="" loading="lazy"
              style={{ display: 'block', width: '100%', height: 72, objectFit: 'cover' }} />
          </button>
        ))}
      </div>
      {items.length === 0 && !loading && !error && (
        <p style={{ color: DIM, fontSize: 13.5 }}>No graphics match that search.</p>
      )}
      {offset < total && (
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button type="button" disabled={loading} onClick={() => load(query, offset, true)}
            style={{ width: 84, height: 84, borderRadius: '50%', cursor: 'pointer',
              border: `2px solid ${accent}`, background: 'rgba(10,16,24,0.85)',
              color: INK, fontWeight: 800, fontSize: 11 }}>
            {loading ? 'LOADING' : 'MORE'}
          </button>
          <p style={{ color: DIM, fontSize: 12, margin: '6px 0 0' }}>
            {items.length.toLocaleString()} of {total.toLocaleString()} graphics
          </p>
        </div>
      )}
    </div>
  );
}

export default function SaberForgePage() {
  const record = useBackpack();
  const [design, setDesign] = useState({ ...DEFAULT_SABER_DESIGN });
  const [name, setName] = useState('');
  const [lit, setLit] = useState(true);
  const [editingUid, setEditingUid] = useState(null);
  const [message, setMessage] = useState('');
  const mine = useMemo(() => forgedSabers(record), [record]);
  const equipped = equippedWeaponEntry(record);
  const accent = design.bladeColour;

  const pick = (patch) => setDesign((d) => sanitizeSaberDesign({ ...d, ...patch }));
  const pickCrystal = (crystal) => pick({ crystal: crystal.id, bladeColour: crystal.colour });

  const forge = () => {
    const result = forgeSaberIntoRecord(record, {
      design, name: name || defaultSaberName(design), uid: editingUid,
    });
    if (!result.ok || !result.item) {
      setMessage('The forge sputtered — try again.');
      return;
    }
    updateBackpack(() => result.record);
    setEditingUid(result.item.uid);
    setName(result.item.name);
    setLit(true);
    setMessage(result.reforged
      ? `${result.item.name} re-forged. It is in your backpack, ready in your hand.`
      : `${result.item.name} forged and equipped. It lives in your backpack now.`);
  };

  const loadForReforge = (entry) => {
    const d = saberDesignOf(entry);
    if (!d) return;
    setDesign(d);
    setName(entry.name);
    setEditingUid(entry.uid);
    setLit(true);
    setMessage(`${entry.name} is on the bench. Change any part, then re-forge.`);
  };

  const startNew = () => {
    setDesign({ ...DEFAULT_SABER_DESIGN });
    setName('');
    setEditingUid(null);
    setMessage('A fresh hilt on the bench.');
  };

  return (
    <main
      style={{
        // Sticky preview (Merlin, Dec 15, 2026 forge footage): the
        // page is a fixed-height column — header + preview bench
        // pinned at the top, the parts menu below scrolls on its
        // own, so the preview never scrolls away while choosing.
        height: '100dvh', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', boxSizing: 'border-box',
        color: INK, padding: '18px 16px 0',
        background: `linear-gradient(180deg, rgba(4,8,14,0.88), rgba(4,8,14,0.96)), url(${SABER_FORGE_ART.backdrop}), url(${PACK_CARD_SABER})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
      }}
    >
      <div style={{
        maxWidth: 560, margin: '0 auto', width: '100%', flex: 1, minHeight: 0,
        display: 'flex', flexDirection: 'column',
      }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <Link
            href="/"
            aria-label="Leave the lightsaber forge"
            style={{
              width: 52, height: 52, minWidth: 52, borderRadius: '50%',
              border: `2px solid ${accent}`, color: INK, textDecoration: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 10, fontWeight: 800, letterSpacing: '0.08em',
              background: 'rgba(10,16,24,0.8)',
            }}
          >
            LEAVE
          </Link>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 24, letterSpacing: '0.14em' }}>LIGHTSABER FORGE</h1>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: DIM, lineHeight: 1.45 }}>
              Build your lightsaber — hilt, crystal, blade — then carry it in your backpack
              into every realm. Forging is free for now.
            </p>
          </div>
        </header>

        {/* Preview bench — pinned: never scrolls away. */}
        <div
          data-testid="saber-forge-preview-bench"
          style={{
            marginTop: 16, borderRadius: 20, padding: '10px 12px 4px', flexShrink: 0,
            border: `1px solid ${accent}66`,
            background: `radial-gradient(circle at 50% 30%, ${accent}26, rgba(6,10,16,0.92) 68%), url(${SABER_FORGE_ART.bench})`,
            backgroundSize: 'cover', backgroundPosition: 'center',
            boxShadow: `0 0 34px ${accent}33 inset`,
          }}
        >
          <SaberPreview design={design} lit={lit} />
          <p style={{ textAlign: 'center', margin: '2px 0 10px', fontSize: 13, color: DIM }}>
            {name || defaultSaberName(design)} · {saberCrystalById(design.crystal)?.name} ·{' '}
            {design.bladeLength} blade
          </p>
        </div>

        {/* Parts menu — scrolls independently under the preview. */}
        <div
          data-testid="saber-forge-menu"
          style={{
            flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain',
            paddingBottom: 110, scrollbarWidth: 'thin',
          }}
        >
        <label style={{ display: 'block', marginTop: 16, fontSize: 12, letterSpacing: '0.22em', color: DIM }}>
          NAME YOUR SABER
          <input
            data-testid="saber-name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 60))}
            placeholder={defaultSaberName(design)}
            style={{
              display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 8,
              minHeight: 48, borderRadius: 14, padding: '10px 14px', fontSize: 16,
              border: `1.5px solid ${accent}88`, background: 'rgba(6,10,16,0.9)', color: INK,
            }}
          />
        </label>

        <Section title="Emitter">
          {SABER_EMITTERS.map((p) => (
            <Chip key={p.id} testId={`emitter-${p.id}`} label={p.name} sub={p.blurb}
              selected={design.emitter === p.id} accent={accent}
              onClick={() => pick({ emitter: p.id })} />
          ))}
        </Section>
        <Section title="Body">
          {SABER_BODIES.map((p) => (
            <Chip key={p.id} testId={`body-${p.id}`} label={p.name} sub={p.blurb}
              selected={design.body === p.id} accent={accent}
              onClick={() => pick({ body: p.id })} />
          ))}
        </Section>
        <Section title="Grip">
          {SABER_GRIPS.map((p) => (
            <Chip key={p.id} testId={`grip-${p.id}`} label={p.name} sub={p.blurb}
              selected={design.grip === p.id} accent={accent}
              onClick={() => pick({ grip: p.id })} />
          ))}
        </Section>
        <Section title="Pommel">
          {SABER_POMMELS.map((p) => (
            <Chip key={p.id} testId={`pommel-${p.id}`} label={p.name} sub={p.blurb}
              selected={design.pommel === p.id} accent={accent}
              onClick={() => pick({ pommel: p.id })} />
          ))}
        </Section>
        <Section title="Crystal — the heart">
          {SABER_CRYSTALS.map((c) => (
            <span key={c.id} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 64 }}>
              <Swatch testId={`crystal-${c.id}`} colour={c.colour} label={`${c.name} — ${c.blurb}`}
                selected={design.crystal === c.id} onClick={() => pickCrystal(c)} />
              <span style={{ fontSize: 10.5, color: DIM, textAlign: 'center', lineHeight: 1.2 }}>
                {c.name.replace(' Crystal', '')}
              </span>
            </span>
          ))}
        </Section>
        <Section title="Blade colour">
          {SABER_BLADE_COLOURS.map((c) => (
            <Swatch key={c.id} testId={`blade-colour-${c.id}`} colour={c.colour}
              label={`Blade colour ${c.name}`}
              selected={design.bladeColour === c.colour}
              onClick={() => pick({ bladeColour: c.colour })} />
          ))}
        </Section>
        <Section title="Blade length">
          {SABER_BLADE_LENGTHS.map((l) => (
            <Chip key={l.id} testId={`length-${l.id}`} label={`${l.name} · ${l.metres.toFixed(2)} m`} sub={l.blurb}
              selected={design.bladeLength === l.id} accent={accent}
              onClick={() => pick({ bladeLength: l.id })} />
          ))}
        </Section>

        <Section title="Graphic wraps — every component">
          <WrapPicker design={design} pick={pick} accent={accent} />
        </Section>

        {/* Bench actions — plain circles, lit while pressed by the
            house press-glow. */}
        <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 26, flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="ignite-button"
            aria-pressed={lit}
            onClick={() => setLit((v) => !v)}
            style={{
              width: 84, height: 84, borderRadius: '50%', cursor: 'pointer',
              border: `2.5px solid ${accent}`, color: INK, fontWeight: 800, fontSize: 12,
              background: lit ? `${accent}38` : 'rgba(10,16,24,0.85)',
              boxShadow: lit ? `0 0 24px ${accent}88` : 'none',
            }}
          >
            {lit ? 'DOUSE' : 'IGNITE'}
          </button>
          <button
            type="button"
            data-testid="forge-button"
            onClick={forge}
            style={{
              width: 104, height: 104, borderRadius: '50%', cursor: 'pointer',
              border: '2.5px solid #ffd98a', color: '#14100a', fontWeight: 900, fontSize: 14,
              background: 'radial-gradient(circle at 35% 30%, #fff3cf, #ffd98a 55%, #b8862e)',
              boxShadow: '0 0 28px rgba(255,217,138,0.45)',
            }}
          >
            {editingUid ? 'RE-FORGE' : 'FORGE IT'}
          </button>
          {editingUid && (
            <button
              type="button"
              data-testid="new-saber-button"
              onClick={startNew}
              style={{
                width: 84, height: 84, borderRadius: '50%', cursor: 'pointer',
                border: '2px solid rgba(232,244,255,0.45)', color: INK, fontWeight: 800, fontSize: 11,
                background: 'rgba(10,16,24,0.85)',
              }}
            >
              NEW SABER
            </button>
          )}
        </div>
        <p aria-live="polite" data-testid="forge-message"
          style={{ textAlign: 'center', minHeight: 22, marginTop: 14, fontSize: 14, color: '#ffe9b8' }}>
          {message}
        </p>

        {/* Your sabers — every forged saber in the pack. */}
        <Section title={mine.length ? 'Your sabers' : 'Your sabers — none yet'}>
          {mine.length === 0 && (
            <p style={{ margin: 0, fontSize: 13.5, color: DIM, lineHeight: 1.5 }}>
              Forge your first saber above and it will live here and in your backpack,
              ready to equip in any realm.
            </p>
          )}
          {mine.map((entry) => {
            const d = saberDesignOf(entry);
            const isEq = equipped && equipped.uid === entry.uid;
            return (
              <div
                key={entry.uid}
                data-testid={`my-saber-${entry.uid}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                  boxSizing: 'border-box', padding: '9px 12px', borderRadius: 16,
                  border: `1.5px solid ${d ? d.bladeColour : accent}77`,
                  background: `linear-gradient(135deg, rgba(6,12,20,0.78), rgba(6,12,20,0.9)), url(${PACK_CARD_SABER})`,
                  backgroundSize: 'cover', backgroundPosition: 'center',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PACK_ICON.saberHilt} alt="" aria-hidden="true" width={34} height={34}
                  style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0,
                    boxShadow: d ? `0 0 12px ${d.bladeColour}` : 'none' }} />
                <span style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.35 }}>
                  <strong>{entry.name}</strong>
                  <span style={{ display: 'block', fontSize: 12, color: DIM }}>
                    {d ? `${saberCrystalById(d.crystal)?.name} · ${d.bladeLength} blade` : 'saber'}
                    {isEq ? ' · equipped' : ''}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={isEq ? `Unequip ${entry.name}` : `Equip ${entry.name}`}
                  onClick={() => updateBackpack((rec) => setActiveWeapon(rec, isEq ? null : entry.uid, 'saber-forge'))}
                  style={{
                    minHeight: 44, padding: '7px 14px', borderRadius: 999, cursor: 'pointer',
                    border: `2px solid ${d ? d.bladeColour : accent}`, color: INK,
                    background: isEq ? 'rgba(103,232,249,0.2)' : 'rgba(10,16,24,0.8)',
                    fontWeight: 800, fontSize: 12.5,
                  }}
                >
                  {isEq ? 'EQUIPPED' : 'EQUIP'}
                </button>
                <button
                  type="button"
                  aria-label={`Re-forge ${entry.name}`}
                  onClick={() => loadForReforge(entry)}
                  style={{
                    minHeight: 44, padding: '7px 14px', borderRadius: 999, cursor: 'pointer',
                    border: '2px solid rgba(255,217,138,0.75)', color: '#ffd98a',
                    background: 'rgba(10,16,24,0.8)', fontWeight: 800, fontSize: 12.5,
                  }}
                >
                  RE-FORGE
                </button>
              </div>
            );
          })}
        </Section>

        <div style={{ marginTop: 26, fontSize: 13.5, color: DIM, lineHeight: 1.6 }}>
          <p style={{ margin: 0 }}>
            Take it hunting: <Link href="/alien" style={{ color: accent, fontWeight: 700 }}>Alien</Link>
            {' · '}<Link href="/predator" style={{ color: accent, fontWeight: 700 }}>Predator</Link>
            {' · '}<Link href="/alien-predator" style={{ color: accent, fontWeight: 700 }}>Crossover</Link>
            {' '}— swing to strike, and a swing timed against an incoming bolt turns it aside.
          </p>
          <p style={{ margin: '8px 0 0' }}>
            Prefer a smith&apos;s surprise? The{' '}
            <Link href="/world-engine/weapons?patron=kyber" style={{ color: accent, fontWeight: 700 }}>
              crystal smith&apos;s commissions
            </Link>{' '}
            still forge at the Weapons Forge.
          </p>
        </div>
        </div>
      </div>
    </main>
  );
}
