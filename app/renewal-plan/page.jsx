'use client';

import { useEffect, useState } from 'react';
import {
  PLAN_TITLE,
  PLAN_SUBTITLE,
  PLAN_CHAIN,
  PLAN_CHAIN_ROLES,
  RENEWAL_PLAN_NODES,
  getNode,
  statusLabel,
} from '@/lib/renewal-plan';
import { RENEWAL_WORLDS, renewalRoute, RENEWAL_COMBINED_ROUTE } from '@/lib/renewal/worlds';

/**
 * /renewal-plan — Merlin's written product roadmap, presented as he wrote it:
 * "RENEWAL PLAN TIMELINE (ZIG-ZAG)".
 *
 * The eight-part chain up top (Atlantis is number seven, Beyond the Gods
 * last; digital-first and backwards, physical forwards, honest statuses),
 * then a vertical zig-zag timeline: one node per entry. Each node opens an
 * inline (never modal) holographic detail view with his verbatim title and
 * description, the original demo video (mounted only when opened —
 * lazy-loaded), a "Launch in Olympus" deep link where a launcher module
 * exists, and the original prototype link, honestly labeled. The final node
 * is marked as future — no module is invented for it.
 *
 * No pop-ups, no clickbait, no payments. Reduced-motion aware.
 */

const CSS = `
.rp-page { background: #050505; }
.rp-holo {
  background: linear-gradient(180deg, rgba(10,14,18,.92), rgba(6,9,12,.94));
  border: 1px solid rgba(94,234,212,.18);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.04);
}
.rp-holo-open { border-color: rgba(94,234,212,.38); }
.rp-scan {
  background-image: repeating-linear-gradient(
    0deg, rgba(148,233,255,.028) 0 1px, transparent 1px 4px
  );
}
.rp-kicker { letter-spacing: .35em; }
@media (prefers-reduced-motion: reduce) {
  .rp-anim { animation: none !important; transition: none !important; }
}
.rp-anim { transition: border-color .25s ease, background .25s ease, transform .25s ease; }
`;

function NodeDetail({ node, reduced }) {
  return (
    <div className="rp-holo rp-scan rp-anim rounded-lg mt-3 p-4 sm:p-5" role="region" aria-label={`${node.title} details`}>
      {node.video && (
        <div className="rounded-md overflow-hidden border border-teal-300/10 bg-black/60">
          <video
            src={node.video}
            controls
            preload="none"
            playsInline
            className="w-full aspect-video block"
            aria-label={`${node.title} demo video`}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2 mt-4">
        <a
          href={renewalRoute(RENEWAL_WORLDS[node.index - 1])}
          className="rp-anim px-5 py-3 min-h-[44px] inline-flex items-center rounded border border-emerald-300/50 bg-emerald-950/40 text-emerald-100 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-emerald-900/50 hover:border-emerald-300/80"
        >
          Enter 3D world {node.index} / 8
        </a>
        {node.module && node.status === 'built' && (
          <a
            href={node.module}
            className="rp-anim px-5 py-3 min-h-[44px] inline-flex items-center rounded border border-teal-300/40 bg-teal-950/40 text-teal-100 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-teal-900/50 hover:border-teal-300/70"
          >
            Launch in Olympus
          </a>
        )}
        {node.originalLink && (
          <a
            href={node.originalLink}
            target="_blank"
            rel="noopener noreferrer"
            className="rp-anim px-5 py-3 min-h-[44px] inline-flex items-center rounded border border-zinc-700 bg-zinc-950/60 text-zinc-300 text-[11px] font-bold tracking-[0.2em] uppercase hover:text-white hover:border-zinc-500"
          >
            Original prototype ↗
          </a>
        )}
      </div>

      {node.status === 'built' && (
        <p className="mt-3 text-[12px] text-teal-100/70 leading-relaxed">
          {node.index === PLAN_CHAIN.atlantisIndex
            ? 'Number seven of eight. The digital island is built and walkable in Olympus; the physical island waits on parts 1–6 being built forwards.'
            : 'Digital module built in Olympus. The physical version belongs to the forwards build — it is not built yet.'}
        </p>
      )}
      {node.status === 'prototype' && (
        <p className="mt-3 text-[12px] text-amber-200/70 leading-relaxed">
          Prototype — its 3D factory world is built above; the physical air-car is
          not built yet and its energy numbers still have to close on the bench.
        </p>
      )}
      {node.status === 'future' && (
        <p className="mt-3 text-[12px] text-zinc-400 leading-relaxed">
          Future — its digital mining world is built above as the design space;
          the physical program comes after Atlantis, last in the chain.
        </p>
      )}
    </div>
  );
}

function TimelineNode({ node, open, onToggle, reduced, side }) {
  const future = node.status === 'future';
  return (
    <div id={node.id} className="relative scroll-mt-24">
      {/* marker */}
      <div
        className={`absolute top-6 z-10 w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-black font-mono border rp-anim ${
          future
            ? 'border-dashed border-zinc-600 text-zinc-500 bg-zinc-950'
            : 'border-teal-300/50 text-teal-200 bg-[#0a0f12]'
        } left-4 md:left-1/2 md:-translate-x-1/2`}
        aria-hidden="true"
      >
        {node.index}
      </div>

      {/* card */}
      <div
        className={`md:w-[calc(50%-2.5rem)] ml-16 ${
          side === 'left' ? 'md:ml-0 md:mr-auto' : 'md:ml-auto md:mr-0'
        }`}
      >
        <button
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${node.id}-detail`}
          className={`rp-holo rp-anim w-full text-left rounded-xl p-4 sm:p-5 cursor-pointer ${
            open ? 'rp-holo-open' : 'hover:border-teal-300/30'
          }`}
        >
          <div className="rp-kicker text-[10px] font-mono text-teal-300/60 uppercase">
            Node {String(node.index).padStart(2, '0')} · {statusLabel(node)}
          </div>
          <h2 className="mt-1 text-lg sm:text-xl font-black tracking-wide text-white">
            {node.title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-zinc-300">
            {node.description}
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-teal-100/60">
            {PLAN_CHAIN_ROLES[node.id]}
          </p>
          <div className="mt-3 text-[10px] font-bold tracking-[0.25em] uppercase text-teal-300/70">
            {open ? '− Close' : '+ Open'}
          </div>
        </button>
        {open && (
          <div id={`${node.id}-detail`}>
            <NodeDetail node={node} reduced={reduced} />
          </div>
        )}
      </div>
    </div>
  );
}

function ChainOverview({ onSelect }) {
  return (
    <section aria-label="The eight-part chain" className="mb-12">
      <div className="text-center">
        <h2 className="text-2xl sm:text-3xl font-black tracking-wide">
          {PLAN_CHAIN.heading}
        </h2>
        <p className="mt-2 text-[13px] text-zinc-400 max-w-xl mx-auto leading-relaxed">
          {PLAN_CHAIN.subheading}
        </p>
      </div>

      <ol className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2 list-none p-0">
        {RENEWAL_PLAN_NODES.map((node) => {
          const atlantis = node.index === PLAN_CHAIN.atlantisIndex;
          const pill =
            node.status === 'built'
              ? 'Digital built'
              : node.status === 'prototype'
                ? 'Prototype'
                : 'Future';
          return (
            <li key={node.id}>
              <a
                href={`#${node.id}`}
                onClick={() => onSelect(node.id)}
                aria-label={`Part ${node.index}: ${node.title} — ${statusLabel(node)}`}
                className={`rp-holo rp-anim block h-full rounded-lg p-3 ${
                  atlantis
                    ? 'rp-holo-open border-amber-300/50'
                    : 'hover:border-teal-300/30'
                } ${node.status === 'future' ? 'border-dashed opacity-80' : ''}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black font-mono text-teal-200">
                    {node.index} / 8
                  </span>
                  <span
                    className={`text-[9px] font-bold tracking-[0.15em] uppercase rounded-full border px-2 py-0.5 ${
                      node.status === 'prototype'
                        ? 'border-amber-300/40 text-amber-200'
                        : node.status === 'future'
                          ? 'border-zinc-600 text-zinc-400'
                          : 'border-teal-300/40 text-teal-200'
                    }`}
                  >
                    {pill}
                  </span>
                </span>
                <span className="mt-2 block text-[12px] font-black tracking-wide text-white leading-snug">
                  {node.title}
                </span>
                <span className="mt-1 block text-[11px] leading-relaxed text-zinc-400">
                  {PLAN_CHAIN_ROLES[node.id]}
                </span>
                {atlantis && (
                  <span className="mt-2 block text-[10px] font-bold tracking-[0.2em] uppercase text-amber-200">
                    ← You are here
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid sm:grid-cols-3 gap-2">
        {[
          ['Digital first', PLAN_CHAIN.digitalFirst],
          ['Backwards, on purpose', PLAN_CHAIN.backwards],
          ['Physical forwards', PLAN_CHAIN.physicalForwards],
        ].map(([title, copy]) => (
          <div key={title} className="rp-holo rp-scan rounded-lg p-4">
            <h3 className="text-[11px] font-black tracking-[0.25em] uppercase text-teal-200">
              {title}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-zinc-300">{copy}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 rounded-lg border border-amber-300/25 bg-amber-950/20 px-4 py-3 text-[12px] leading-relaxed text-amber-100/80">
        {PLAN_CHAIN.honestStatus}
      </p>
    </section>
  );
}

export default function RenewalPlanPage() {
  const [openId, setOpenId] = useState(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    document.title = 'Renewal Plan — Olympus';
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const hash = window.location.hash.replace('#', '');
    if (hash && getNode(hash)) {
      setOpenId(hash);
      // Let the node render, then scroll to it.
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 60);
      });
    }
  }, []);

  return (
    <div className="rp-page min-h-dvh text-white">
      <style>{CSS}</style>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-[calc(8rem+env(safe-area-inset-bottom))]">
        <header className="text-center mb-10">
          <div className="rp-kicker text-[10px] font-mono text-teal-300/60 uppercase">
            {PLAN_TITLE}
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-wide">
            Renewal Plan Timeline
          </h1>
          <p className="mt-3 text-[13px] text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Merlin&rsquo;s written product roadmap — eight parts, in his words.
            Built digital-first and backwards, physical forwards. Open a part
            to watch the original demo and launch the build.
          </p>
        </header>

        <div className="mb-10 text-center">
          <a
            href={RENEWAL_COMBINED_ROUTE}
            className="rp-anim inline-flex min-h-[52px] items-center rounded-full border border-teal-300/60 bg-teal-950/50 px-8 py-3 text-[12px] font-black tracking-[0.22em] uppercase text-teal-100 hover:bg-teal-900/60 hover:border-teal-300"
          >
            Enter the Renewal 3D system — all eight parts
          </a>
          <p className="mt-3 text-[12px] text-zinc-400 max-w-xl mx-auto leading-relaxed">
            One combined world with every part together around Atlantis, plus each part
            as its own world. Portals connect them all; Atlantis and the Omega Tower
            elevator (Floor 17) both lead in.
          </p>
        </div>

        <ChainOverview onSelect={setOpenId} />

        <h2 className="text-center text-xl sm:text-2xl font-black tracking-wide mb-8">
          The eight parts, in order
        </h2>

        <div className="relative">
          {/* the zig-zag spine */}
          <div
            className="absolute top-0 bottom-0 w-px bg-gradient-to-b from-teal-300/30 via-teal-300/10 to-transparent left-[calc(1rem+1.125rem)] md:left-1/2"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-8">
            {RENEWAL_PLAN_NODES.map((node, i) => (
              <TimelineNode
                key={node.id}
                node={node}
                side={i % 2 === 0 ? 'left' : 'right'}
                open={openId === node.id}
                onToggle={() => setOpenId(openId === node.id ? null : node.id)}
                reduced={reduced}
              />
            ))}
          </div>
        </div>

        <footer className="mt-14 text-center">
          <p className="text-[11px] text-zinc-500 leading-relaxed max-w-lg mx-auto">
            Titles, descriptions, demo videos, and original prototype links are
            Merlin&rsquo;s own. Digital modules launch inside Olympus; Aura
            Genesis is a prototype, Beyond the Gods is future, and the
            physical chain is labeled honestly as not built yet.
          </p>
          <a
            href="/"
            className="rp-anim inline-block mt-5 px-6 py-3 min-h-[44px] rounded border border-zinc-700 text-zinc-300 text-[11px] font-bold tracking-[0.25em] uppercase hover:text-white hover:border-zinc-500"
          >
            ← Back to the Hub
          </a>
        </footer>
      </div>
    </div>
  );
}
