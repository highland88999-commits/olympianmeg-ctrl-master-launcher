'use client';

// components/games/EndScreen.jsx — THE universal victory/defeat end
// screen. One component every game ends on: outcome title, the run's
// real stats, flagged derived-reward previews, and next actions as
// plain circle orbs (house law: circle orbs, press-glow, zero
// overlaps at 390px, honest coming-soon).
//
// Usage:
//   const end = buildEndScreen({ outcome, title, subtitle, stats,
//     score, actions: [{ id:'again', label:'Play again', primary:true }] });
//   <EndScreen end={end} onAction={(id) => ...} />
// Actions with an href render as links; actions with neither handler
// nor href were already flagged comingSoon by buildEndScreen and
// render disabled with a "coming soon" tag — never a lying button.
//
// Wrap art comes from lib/games/end-wraps.js; missing art wears its
// procedural fallback colour (the <img> hides itself on error), so
// the screen is finished-looking before and after delivery.

import { endWrapFor, endSurfacesFor, endActionFace } from '@/lib/games/end-wraps';

function WrapImg({ surfaceId, className, style, opacity = 1 }) {
  const wrap = endWrapFor(surfaceId);
  if (!wrap.path) return null;
  return (
    <img
      src={wrap.path}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className}
      style={{ opacity, ...style }}
      onError={(e) => { e.currentTarget.style.display = 'none'; }}
    />
  );
}

export default function EndScreen({ end, onAction }) {
  if (!end) return null;
  const surfaces = endSurfacesFor(end.outcome);
  const backdrop = endWrapFor(surfaces.backdrop);
  const panel = endWrapFor(surfaces.panel);
  const victory = end.outcome !== 'defeat';

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto px-4 py-6"
      style={{ background: 'rgba(5,6,12,0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`${end.title}. ${end.subtitle}`}
    >
      {/* Backdrop wrap (fallback colour underneath, art over it) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: backdrop.fallback }}>
        <WrapImg surfaceId={surfaces.backdrop} className="h-full w-full object-cover" opacity={0.55} />
        <WrapImg surfaceId={surfaces.overlay} className="absolute inset-0 h-full w-full object-cover" opacity={0.35} />
        {victory && (
          <WrapImg surfaceId="end-victory-stars" className="absolute inset-x-0 top-0 h-28 w-full object-cover" opacity={0.5} />
        )}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(5,6,12,0.25), rgba(5,6,12,0.88))' }} />
      </div>

      <div
        className="relative w-full max-w-[358px] overflow-hidden rounded-3xl border px-5 py-6 text-center"
        style={{
          background: panel.fallback,
          borderColor: victory ? 'rgba(255,205,90,0.45)' : 'rgba(150,170,220,0.35)',
          boxShadow: '0 18px 50px rgba(0,0,0,0.55)',
        }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <WrapImg surfaceId={surfaces.panel} className="h-full w-full object-cover" opacity={0.4} />
          <div className="absolute inset-0" style={{ background: 'rgba(5,6,12,0.45)' }} />
        </div>

        <div className="relative">
          {/* Emblem */}
          <div
            aria-hidden="true"
            className="relative mx-auto mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border"
            style={{
              background: endWrapFor(surfaces.emblem).fallback,
              borderColor: victory ? 'rgba(255,205,90,0.6)' : 'rgba(150,170,220,0.4)',
            }}
          >
            <WrapImg surfaceId={surfaces.emblem} className="h-full w-full object-cover" />
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={victory ? '#ffd76a' : '#aebfe0'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="absolute">
              {victory
                ? <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a1 1 0 0 0 1 4h2M17 6h3a1 1 0 0 1-1 4h-2" />
                : <path d="M5 21V4m0 1h11l-2.5 3.5L16 12H5" />}
            </svg>
          </div>

          <h2
            className="text-[26px] font-black uppercase leading-tight tracking-[0.18em]"
            style={victory
              ? { backgroundImage: `url(${endWrapFor('end-letter-wrap').path}), linear-gradient(180deg,#fff3c4,#f5b93f 60%,#c99636)`, backgroundSize: 'cover, 100% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
              : { color: '#dbe4f5', textShadow: '0 0 14px rgba(120,150,220,0.4)' }}
          >
            {end.title}
          </h2>
          <p className="mx-auto mt-2 max-w-[300px] text-sm leading-relaxed text-zinc-200">{end.subtitle}</p>

          {/* Stats — the run's real numbers only */}
          {end.stats.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              {end.stats.map((s) => (
                <div key={s.label} className="relative min-w-0 overflow-hidden rounded-2xl px-3 py-2.5" style={{ background: endWrapFor('end-stat-card').fallback }}>
                  <WrapImg surfaceId="end-stat-card" className="absolute inset-0 h-full w-full object-cover" opacity={0.5} />
                  <div className="relative text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-300">{s.label}</div>
                  <div className="relative mt-0.5 break-words text-lg font-black leading-tight text-white" style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: 0 }}>{s.value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Rewards — derived previews are labelled, never faked */}
          {end.rewards.length > 0 && (
            <div className="relative mt-4 overflow-hidden rounded-2xl px-4 py-3" style={{ background: endWrapFor('end-reward-card').fallback }}>
              <WrapImg surfaceId="end-reward-card" className="absolute inset-0 h-full w-full object-cover" opacity={0.5} />
              <div className="relative">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                {end.hasPreviewRewards ? 'Rewards preview' : 'Rewards'}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                {end.rewards.map((r) => (
                  <span key={r.id} className="inline-flex items-center gap-2 text-base font-black text-amber-200">
                    <span aria-hidden="true" className="relative inline-flex h-7 w-7 overflow-hidden rounded-full" style={{ background: endWrapFor(r.iconSurface).fallback }}>
                      <WrapImg surfaceId={r.iconSurface} className="h-full w-full object-cover" />
                    </span>
                    <span style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: 0 }}>+{r.amount.toLocaleString('en-US')}</span> {r.label}
                  </span>
                ))}
              </div>
              {end.rewards.some((r) => r.granted) && (
                <p className="mt-2 text-[11px] font-bold leading-snug text-amber-200">
                  Credited to your wallet.
                </p>
              )}
              {end.hasPreviewRewards && (
                <p className="mt-2 text-[11px] leading-snug text-zinc-300">
                  {(end.rewards.find((r) => !r.granted && r.note) || {}).note
                    || 'Derived from this run — not credited for this run.'}
                </p>
              )}
              </div>
            </div>
          )}

          {/* Next actions — plain circle orbs, press-glow */}
          {end.actions.length > 0 && (
            <div className="mt-6 flex flex-wrap items-start justify-center gap-x-5 gap-y-3">
              {end.actions.map((a) => {
                const face = endWrapFor(endActionFace(a.id));
                const orb = (
                  <>
                    <span
                      aria-hidden="true"
                      className="relative flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full border-2 transition-transform duration-100"
                      style={{
                        background: face.fallback,
                        borderColor: a.primary ? 'rgba(255,215,106,0.9)' : 'rgba(255,255,255,0.35)',
                        boxShadow: a.primary ? '0 0 18px rgba(255,200,80,0.45)' : '0 6px 16px rgba(0,0,0,0.45)',
                        opacity: a.comingSoon ? 0.55 : 1,
                      }}
                    >
                      <WrapImg surfaceId={endActionFace(a.id)} className="absolute inset-0 h-full w-full object-cover" opacity={0.85} />
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="relative">
                        {a.id === 'share'
                          ? <path d="M12 3v12M7 8l5-5 5 5M5 15v6h14v-6" />
                          : a.id === 'next' || a.id === 'continue'
                          ? <path d="M5 12h14M13 6l6 6-6 6" />
                          : a.id === 'home' || a.id === 'worlds' || a.id === 'exit'
                            ? <path d="M4 11l8-7 8 7M6 10v10h12V10" />
                            : <path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5" />}
                      </svg>
                    </span>
                    <span className="mt-1.5 block max-w-[84px] text-[11px] font-bold uppercase leading-tight tracking-wider text-zinc-100">
                      {a.label}
                    </span>
                    {a.comingSoon && (
                      <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-widest text-zinc-400">coming soon</span>
                    )}
                  </>
                );
                const cls = 'group flex w-[84px] flex-col items-center select-none touch-manipulation active:scale-95 [&:active_span:first-child]:shadow-[0_0_26px_rgba(255,220,130,0.85)]';
                if (a.comingSoon) {
                  return (
                    <button key={a.id} type="button" disabled aria-disabled="true" className={`${cls} cursor-not-allowed`} aria-label={`${a.label} — coming soon`}>
                      {orb}
                    </button>
                  );
                }
                if (a.href) {
                  return (
                    <a key={a.id} href={a.href} className={cls} aria-label={a.label}>
                      {orb}
                    </a>
                  );
                }
                return (
                  <button key={a.id} type="button" onClick={() => onAction && onAction(a.id)} className={cls} aria-label={a.label}>
                    {orb}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
