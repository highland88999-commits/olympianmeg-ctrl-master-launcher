'use client';

import { useEffect, useRef, useState } from 'react';
import { SERVICES, PROCESS, FAQS, PRICING, PRICING_TERMS, SHOWCASE } from './content';
import { b2bWrapStyle, b2bWrapAccent } from '../../lib/olympus-b2b/wraps';
import { validateInquiry, buildInquiry, buildMailto, INQUIRY_EMAIL } from './inquiry';
import { createParticles, stepParticles, particleCountForWidth } from './particles';

const SERVICE_OPTIONS = ['Web Builds', '3D Experiences', 'Automation & Tooling', 'Commerce & Checkout', 'Security Hardening', 'Technical Consulting', 'Something Else'];

// Inline SVG glyph system (zero image weight) — PLUTUS batch.
const PATHS = {
  mail: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
  send: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
  copy: 'M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z',
  check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  chevronDown: 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
  chevronRight: 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z',
};

function Glyph({ d, className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className || 'w-4 h-4 shrink-0'}>
      <path d={d} />
    </svg>
  );
}

// Shared obsidian panel texture under a dark teal wash.
// Fully opaque plates — translucent blur over the fixed art was the
// ghost double-text Merlin saw while scrolling.
const cardTile = {
  backgroundColor: '#040a0d',
  backgroundImage:
    'linear-gradient(rgba(4,10,13,0.97), rgba(4,10,13,0.97)), url(/images/plutus-shared/panel-tile.webp)',
  backgroundSize: 'auto, 200px',
};

function Orb({ label, glyph, accent, onClick, type, href }) {
  const face = (
    <>
      <span
        aria-hidden="true"
        className="w-16 h-16 rounded-full border flex items-center justify-center transition active:scale-95"
        style={{ borderColor: accent, color: accent, background: '#040a0d', boxShadow: `0 0 18px ${accent}55` }}
      >
        <Glyph d={glyph} className="w-7 h-7" />
      </span>
      <span className="text-[11px] font-bold tracking-widest uppercase text-zinc-300">{label}</span>
    </>
  );
  const cls = 'inline-flex flex-col items-center gap-1.5 min-w-[72px]';
  return href ? (
    <a href={href} className={cls}>{face}</a>
  ) : (
    <button type={type || 'button'} onClick={onClick} className={cls}>{face}</button>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className="w-16 h-16 md:w-24 md:h-24 mb-5">
      <circle cx="50" cy="50" r="48" stroke="#00f2ff" strokeWidth="2" />
      <path d="M55 20L35 50H50L45 80L65 50H50L55 20Z" fill="#00f2ff" />
    </svg>
  );
}

export default function OlympusB2BPage() {
  const canvasRef = useRef(null);
  const [openFaq, setOpenFaq] = useState(-1);
  const [form, setForm] = useState({ name: '', contact: '', service: '', details: '' });
  const [formErrors, setFormErrors] = useState([]);
  const [inquiry, setInquiry] = useState('');
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false); // first canvas frame painted
  const paintedRef = useRef(false);

  // Particle background.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let pts = [];
    let mx = 0;
    let my = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      pts = createParticles(particleCountForWidth(canvas.width), canvas.width, canvas.height);
    };
    const onMove = (x, y) => {
      mx = (x / window.innerWidth - 0.5) * 0.6;
      my = (y / window.innerHeight - 0.5) * 0.6;
    };
    const mm = (e) => onMove(e.clientX, e.clientY);
    const tm = (e) => { if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY); };

    const draw = () => {
      if (!paintedRef.current) { paintedRef.current = true; setReady(true); }
      // Transparent bed: the B2B art behind the canvas glows through.
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${p.a})`;
        ctx.fill();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', mm);
    window.addEventListener('touchmove', tm, { passive: true });

    if (reduced) {
      draw(); // single static frame
    } else {
      const tick = () => {
        stepParticles(pts, canvas.width, canvas.height, mx, my);
        draw();
        raf = requestAnimationFrame(tick);
      };
      tick();
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('touchmove', tm);
    };
  }, []);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setInquiry('');
    setCopied(false);
  };

  const compose = (e) => {
    e.preventDefault();
    const { valid, errors } = validateInquiry(form);
    setFormErrors(errors);
    if (!valid) return;
    setInquiry(buildInquiry(form));
  };

  const copyInquiry = async () => {
    if (!inquiry) return;
    try {
      await navigator.clipboard.writeText(inquiry);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const fieldCls = (bad) =>
    `w-full bg-black border rounded-lg px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-400 ${bad ? 'border-red-500' : 'border-zinc-800'}`;

  return (
    <main className="relative min-h-dvh bg-[#050507] text-white overflow-x-hidden">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 -z-10"
        style={{ background: '#050507 url(/images/olympus-b2b/bg.webp) center/cover' }}
      />
      {!ready && (
        <div
          role="status"
          aria-label="Loading background"
          className="fixed inset-0 z-0 flex items-center justify-center pointer-events-none"
          style={{ background: '#050507 url(/images/olympus-b2b/bg.webp) center/cover' }}
        >
          <div className="text-cyan-300/80 text-xs font-bold tracking-[0.35em] uppercase">Scoping the foundry…</div>
        </div>
      )}

      <div className="relative z-10 w-[92%] max-w-5xl mx-auto py-12 md:py-20" style={{ paddingRight: 8 }}>
        {/* Header */}
        <header className="text-center mb-16 md:mb-24 rounded-3xl border border-cyan-500/20 px-5 py-10" style={b2bWrapStyle('hero-plate')}>
          <div className="flex justify-center">
            <Seal />
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-[0.15em] uppercase" style={{ color: b2bWrapAccent('letter-wrap') }}>Business Services</h1>
          <p className="mt-3 text-cyan-300 tracking-[0.35em] text-xs md:text-sm font-bold">WEB BUILDS · 3D · AUTOMATION</p>
          <p className="mt-6 text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Software built for businesses, by one developer, with no agency overhead. Hand-built websites,
            interactive 3D, automation, and commerce — scoped in writing, tested on real devices, and handed
            over with the code.
          </p>
        </header>

        {/* Services */}
        <section aria-label="Services" className="mb-16 md:mb-24">
          <h2 className="text-center text-xl md:text-2xl font-black tracking-[0.25em] uppercase text-cyan-300 mb-8">What I build</h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <article key={s.id} className="border border-cyan-500/20 rounded-2xl p-6" style={{ ...cardTile, ...b2bWrapStyle('service-card') }}>
                <p className="font-mono text-xs text-fuchsia-400 mb-2">{s.label.toUpperCase()}</p>
                <h3 className="text-lg font-bold mb-2">{s.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Pricing — plain CAD numbers, no checkout, quote first */}
        <section aria-label="Pricing" className="mb-16 md:mb-24">
          <h2 className="text-center text-xl md:text-2xl font-black tracking-[0.25em] uppercase text-amber-300 mb-3">Plain pricing</h2>
          <p className="text-center text-zinc-400 text-sm mb-8 max-w-xl mx-auto">
            Canadian dollars. No agency overhead, no hourly meter in the dark — a fixed written quote before any work begins.
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            {PRICING.map((t) => (
              <article key={t.id} className="border border-amber-500/25 rounded-2xl p-6" style={{ ...cardTile, ...b2bWrapStyle('pricing-card') }}>
                <div className="flex items-start gap-4">
                  <span aria-hidden="true" className="w-12 h-12 shrink-0 rounded-full border flex items-center justify-center font-black" style={{ borderColor: b2bWrapAccent(t.orb), color: b2bWrapAccent(t.orb), background: '#040a0d' }}>Ω</span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-lg">{t.label}</h3>
                    <p className="text-2xl font-black text-amber-300" style={{ fontVariantNumeric: 'tabular-nums' }}>{t.price}</p>
                    <p className="text-xs tracking-widest text-zinc-500 uppercase">{t.unit}</p>
                  </div>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed mt-3">{t.body}</p>
              </article>
            ))}
          </div>
          <ul className="mt-6 space-y-2 max-w-2xl mx-auto">
            {PRICING_TERMS.map((t) => (
              <li key={t} className="flex gap-2.5 text-sm text-zinc-300">
                <Glyph d={PATHS.check} className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Process */}
        <section aria-label="Process" className="mb-16 md:mb-24">
          <h2 className="text-center text-xl md:text-2xl font-black tracking-[0.25em] uppercase text-cyan-300 mb-8">How it works</h2>
          <ol className="space-y-0 max-w-2xl mx-auto">
            {PROCESS.map((p, i) => (
              <li key={p.step} className="relative pl-14 pb-8 last:pb-0">
                {i < PROCESS.length - 1 && <span aria-hidden="true" className="absolute left-5 top-10 bottom-0 w-px bg-cyan-500/30" />}
                <span aria-hidden="true" className="absolute left-0 top-0 w-10 h-10 rounded-full border border-cyan-400/60 bg-black flex items-center justify-center font-mono font-bold text-cyan-300">{p.step}</span>
                <h3 className="font-bold text-lg pt-1.5">{p.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed mt-1">{p.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section aria-label="FAQ" className="mb-16 md:mb-24 max-w-3xl mx-auto">
          <h2 className="text-center text-xl md:text-2xl font-black tracking-[0.25em] uppercase text-cyan-300 mb-8">Questions, answered</h2>
          <div className="space-y-3">
            {FAQS.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={i} className="border border-zinc-800 rounded-xl overflow-hidden" style={cardTile}>
                  <button
                    onClick={() => setOpenFaq(open ? -1 : i)}
                    aria-expanded={open}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 min-h-[56px]"
                  >
                    <span className="font-bold">{f.q}</span>
                    <span aria-hidden="true" className="w-9 h-9 shrink-0 rounded-full border border-cyan-400/60 bg-black flex items-center justify-center">
                      <Glyph d={open ? PATHS.chevronDown : PATHS.chevronRight} className="w-5 h-5 text-cyan-300" />
                    </span>
                  </button>
                  {open && <p className="px-5 pb-5 text-zinc-400 text-sm leading-relaxed">{f.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        {/* Inquiry form */}
        <section aria-label="Start a project" className="mb-16 md:mb-24 max-w-2xl mx-auto">
          <h2 className="text-center text-xl md:text-2xl font-black tracking-[0.25em] uppercase text-cyan-300 mb-3">Start a project</h2>
          <p className="text-center text-zinc-500 text-sm mb-8">
            This form composes your inquiry on your device. Send opens your mail app addressed to {INQUIRY_EMAIL} — nothing goes anywhere until you press send there.
          </p>
          <form onSubmit={compose} className="border border-fuchsia-500/20 rounded-2xl p-6 md:p-8 space-y-4" style={{ ...cardTile, ...b2bWrapStyle('inquiry-plate') }}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="b2b-name" className="block text-xs font-bold tracking-widest text-zinc-400 mb-2">YOUR NAME / COMPANY</label>
                <input id="b2b-name" value={form.name} onChange={set('name')} placeholder="Jane Doe, Acme Ltd" className={fieldCls(formErrors.includes('name'))} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="b2b-contact" className="block text-xs font-bold tracking-widest text-zinc-400 mb-2">HOW TO REACH YOU</label>
                <input id="b2b-contact" value={form.contact} onChange={set('contact')} placeholder="Email or phone" className={fieldCls(formErrors.includes('contact'))} autoComplete="email" />
              </div>
            </div>
            <div>
              <label htmlFor="b2b-service" className="block text-xs font-bold tracking-widest text-zinc-400 mb-2">SERVICE NEEDED</label>
              <select id="b2b-service" value={form.service} onChange={set('service')} className={`${fieldCls(formErrors.includes('service'))} ${form.service ? '' : 'text-zinc-600'}`}>
                <option value="">Select a service…</option>
                {SERVICE_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="b2b-details" className="block text-xs font-bold tracking-widest text-zinc-400 mb-2">PROJECT DETAILS</label>
              <textarea id="b2b-details" value={form.details} onChange={set('details')} rows={5} placeholder="What are you trying to build, and by when?" className={fieldCls(formErrors.includes('details'))} />
            </div>
            {formErrors.length > 0 && (
              <p role="alert" className="text-red-400 text-sm">Please fill in every field before composing your inquiry.</p>
            )}
            <div className="flex justify-center pt-1">
              <Orb type="submit" label="Compose" glyph={PATHS.mail} accent={b2bWrapAccent('compose-orb')} />
            </div>
          </form>

          {inquiry && (
            <div className="mt-6 bg-black border border-cyan-500/40 rounded-2xl p-6">
              <h3 className="font-bold mb-2">Your inquiry — ready when you are</h3>
              <p className="text-zinc-500 text-sm mb-4">Send opens your mail app addressed to {INQUIRY_EMAIL}. Or copy it and send it however you like. Nothing has been transmitted yet.</p>
              <pre className="whitespace-pre-wrap font-mono text-xs md:text-sm text-zinc-300 bg-black border border-zinc-800 rounded-lg p-4 max-h-72 overflow-y-auto">{inquiry}</pre>
              <div className="mt-4 flex justify-center gap-6">
                <Orb href={buildMailto(form)} label="Send" glyph={PATHS.send} accent={b2bWrapAccent('compose-orb')} />
                <Orb onClick={copyInquiry} label={copied ? 'Copied' : 'Copy'} glyph={copied ? PATHS.check : PATHS.copy} accent={b2bWrapAccent('copy-orb')} />
              </div>
            </div>
          )}
        </section>

        {/* Proof is Olympus itself — no outside websites listed */}
        <section aria-label="Olympus itself is the proof" className="mb-16 rounded-3xl border border-amber-500/20 px-5 py-10" style={b2bWrapStyle('showcase-plate')}>
          <h2 className="text-center text-xl md:text-2xl font-black tracking-[0.25em] uppercase text-amber-300 mb-3">This site is the proof</h2>
          <p className="text-center text-zinc-400 text-sm mb-8 max-w-xl mx-auto">
            No client logos, no borrowed screenshots. Olympus itself — hundreds of programs, walkable cities,
            commerce, publishing, agents — is what one developer built. Tap in and look around.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {SHOWCASE.map((p) => (
              <a key={p.id} href={p.href} className="flex items-center gap-4 border border-cyan-500/20 rounded-2xl p-4" style={cardTile}>
                <span aria-hidden="true" className="w-12 h-12 shrink-0 rounded-full border border-amber-400/70 bg-black flex items-center justify-center font-black text-amber-300">Ω</span>
                <span className="min-w-0">
                  <span className="block font-bold">{p.label}</span>
                  <span className="block text-zinc-400 text-sm leading-snug">{p.body}</span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <footer className="text-center pb-10 text-zinc-600 text-xs tracking-widest">
          © 2026 OLYMPUS B2B · EDMONTON
        </footer>

        {/* Safari bottom-bar clearance */}
        <div aria-hidden="true" className="player-clear" />
      </div>
    </main>
  );
}
