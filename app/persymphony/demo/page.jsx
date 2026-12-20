'use client';

// Persymphony DEMO show — what a show looks like, end to end:
// free demo ticket -> stage screen playing the embedded Creative
// Commons concert -> reactions + chat. Honest labels throughout:
// recorded CC concert, not a live artist; chat/reactions are on
// this device only in the demo (real shows use the live room).
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DEMO_SHOW, demoEmbedUrl, demoTicket } from '@/lib/persymphony/demo-show';

const REACTIONS = [
  { id: 'heart', glyph: '♥', label: 'Love' },
  { id: 'clap', glyph: '✦', label: 'Applause' },
  { id: 'fire', glyph: '▲', label: 'Fire' },
  { id: 'wave', glyph: '≈', label: 'Wave' },
];

function Orb({ glyph, label, onClick, href, accent = '#e8b93c' }) {
  const inner = (
    <>
      <span
        className="flex items-center justify-center rounded-full border bg-black/60 text-lg"
        style={{ width: 56, height: 56, borderColor: accent, color: accent }}
      >
        {glyph}
      </span>
      <span className="text-[11px] text-zinc-300 mt-1">{label}</span>
    </>
  );
  const cls = 'flex flex-col items-center shrink-0';
  return href ? (
    <Link href={href} className={cls} aria-label={label}>{inner}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={label}>{inner}</button>
  );
}

export default function PersymphonyDemoPage() {
  const ticket = demoTicket();
  const [entered, setEntered] = useState(false);
  const [counts, setCounts] = useState({});
  const [floaters, setFloaters] = useState([]);
  const [chat, setChat] = useState([]);
  const [draft, setDraft] = useState('');
  const [info, setInfo] = useState(true);
  const idRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setInfo(false), 7000);
    return () => clearTimeout(t);
  }, []);

  const react = (r) => {
    setCounts((c) => ({ ...c, [r.id]: (c[r.id] || 0) + 1 }));
    const id = ++idRef.current;
    setFloaters((f) => [...f.slice(-11), { id, glyph: r.glyph, x: 8 + Math.random() * 84 }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 2600);
  };

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setChat((c) => [...c.slice(-29), { id: ++idRef.current, text }]);
    setDraft('');
  };

  return (
    <div className="min-h-screen bg-[#070d1d] text-[#f4f6ff]">
      <div className="max-w-3xl mx-auto px-4 pt-20 pb-28">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black tracking-[0.2em] px-2.5 py-1 rounded-full bg-amber-400 text-black">
            DEMO
          </span>
          <p className="text-xs text-zinc-400">{DEMO_SHOW.label}</p>
        </div>
        <h1 className="text-2xl font-black mt-2">{DEMO_SHOW.title}</h1>
        <p className="text-sm text-zinc-400 mt-1">
          {DEMO_SHOW.artist} · directed by {DEMO_SHOW.director}
          <br />
          {DEMO_SHOW.venue}
        </p>

        {/* Stage screen */}
        <div className="relative mt-5 rounded-2xl border border-amber-400/40 bg-black overflow-hidden shadow-[0_0_48px_rgba(232,185,60,0.15)]">
          <div className="relative w-full" style={{ aspectRatio: '16 / 9' }}>
            {entered ? (
              <iframe
                title={`${DEMO_SHOW.title} (demo)`}
                src={demoEmbedUrl({ autoplay: true })}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_center,#2a1c05_0%,#000_75%)] px-6 text-center">
                <p className="text-amber-200 font-bold tracking-widest uppercase text-sm">
                  The stage is set
                </p>
                <p className="text-zinc-400 text-sm max-w-sm">
                  Your free demo ticket is below. Tap Enter and the show plays
                  on this screen, the way a real Persymphony show would.
                </p>
                <p className="font-mono text-zinc-500 text-xs tracking-widest">{ticket.number}</p>
              </div>
            )}
            {/* floating reactions */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {floaters.map((f) => (
                <span
                  key={f.id}
                  className="absolute bottom-2 text-amber-300 text-2xl demo-float"
                  style={{ left: `${f.x}%` }}
                >
                  {f.glyph}
                </span>
              ))}
            </div>
          </div>
        </div>

        {info && (
          <p className="mt-3 text-xs text-zinc-400">
            Demo only: this is a recorded concert under a {DEMO_SHOW.licence}{' '}
            licence, streamed from YouTube — never copied here. Real shows are
            live, ticketed by the artist at the artist&apos;s own price.
          </p>
        )}

        {/* Viewer controls — circle orbs, labels beneath */}
        <div className="mt-5 flex items-start gap-4 overflow-x-auto pb-1">
          {!entered ? (
            <Orb glyph="▶" label="Enter show" onClick={() => setEntered(true)} />
          ) : (
            <Orb glyph="■" label="Leave stage" onClick={() => setEntered(false)} />
          )}
          {REACTIONS.map((r) => (
            <span key={r.id} className="relative">
              <Orb glyph={r.glyph} label={r.label} onClick={() => react(r)} accent="#f472b6" />
              {counts[r.id] ? (
                <span className="absolute -top-1 -right-1 text-[10px] font-bold bg-pink-500 text-white rounded-full px-1.5 py-0.5">
                  {counts[r.id]}
                </span>
              ) : null}
            </span>
          ))}
          <Orb glyph="⛶" label="Full screen" accent="#7dd3fc"
            onClick={() => document.querySelector('iframe')?.requestFullscreen?.()} />
          <Orb glyph="↗" label="Source" accent="#7dd3fc" href={DEMO_SHOW.sourceUrl} />
        </div>

        {/* Chat — honest: device-only in the demo */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h2 className="font-bold text-sm tracking-wide">Audience chat</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            In this demo your messages stay on this device. A real show&apos;s
            chat is shared with everyone in the room.
          </p>
          <div className="mt-3 space-y-2 min-h-[3rem]">
            {chat.length === 0 && (
              <p className="text-zinc-600 text-sm">No messages yet — say hello to the hall.</p>
            )}
            {chat.map((m) => (
              <p key={m.id} className="text-sm">
                <span className="text-amber-300 font-semibold">You · </span>
                {m.text}
              </p>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Message the hall…"
              className="flex-1 min-h-[48px] rounded-full bg-black/40 border border-white/15 px-4 text-sm"
              aria-label="Chat message"
            />
            <Orb glyph="➤" label="Send" onClick={send} />
          </div>
        </section>

        {/* Credit + licence */}
        <p className="mt-6 text-xs text-zinc-500 leading-relaxed">
          Video: “{DEMO_SHOW.title}” by {DEMO_SHOW.author}, via{' '}
          <a className="underline" href={DEMO_SHOW.sourceUrl} target="_blank" rel="noopener noreferrer">
            YouTube
          </a>{' '}
          ·{' '}
          <a className="underline" href={DEMO_SHOW.licenceUrl} target="_blank" rel="noopener noreferrer">
            {DEMO_SHOW.licence}
          </a>{' '}
          · licence record on{' '}
          <a className="underline" href={DEMO_SHOW.commonsUrl} target="_blank" rel="noopener noreferrer">
            Wikimedia Commons
          </a>
          . Embedded, not rehosted. Free demo ticket {ticket.number} — no charge, ever.
        </p>

        <div className="mt-6 flex gap-4">
          <Orb glyph="🎟" label="Real shows" href="/persymphony/tickets" />
          <Orb glyph="♪" label="Music Arena" href="/persymphony" />
        </div>
      </div>
      <style>{`@keyframes demoFloat { 0%{transform:translateY(0);opacity:0} 12%{opacity:1} 100%{transform:translateY(-46vh);opacity:0} } .demo-float{animation:demoFloat 2.6s ease-out forwards}`}</style>
    </div>
  );
}
