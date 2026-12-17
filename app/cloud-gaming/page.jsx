// app/cloud-gaming/page.jsx
// MOUNT OLYMPUS · CLOUD GAMING — external platforms ONLY.
// The giant games LAUNCH full-screen on the cloud services' own sites
// (Xbox Cloud, GeForce NOW, Luna, PlayStation Plus, Boosteroid), where
// the player signs in with their own account. Those services block
// framing, so there are deliberately NO iframes here — every launch orb
// is a plain top-level link. No Olympus games are listed on this page.
import { BackButton } from '@/components/ui';
import CloudGamingClient from './CloudGamingClient';
import { wrapStyle } from '@/lib/cloud-gaming/wraps';

export const metadata = {
  title: 'Mount Olympus · Cloud Gaming — Olympus',
  description: 'Your phone is the window. The cloud is the machine. Find the right external cloud-gaming platform — Xbox Cloud, GeForce NOW, Luna, PlayStation Plus, Boosteroid — test your connection, pair a controller, and launch full-screen.',
  alternates: { canonical: `https://olympusverse.com/cloud-gaming` },
  openGraph: {
    title: 'Mount Olympus · Cloud Gaming — Olympus' + ' | NEXUS VORTEX',
    description: 'Your phone is the window. The cloud is the machine. Find the right external cloud-gaming platform, test your connection, pair a controller, and launch full-screen.',
    url: `https://olympusverse.com/cloud-gaming`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/og-image.png', width: 1200, height: 600 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mount Olympus · Cloud Gaming — Olympus' + ' | NEXUS VORTEX',
    description: 'Your phone is the window. The cloud is the machine. Find the right external cloud-gaming platform, test your connection, pair a controller, and launch full-screen.',
    images: ['https://olympusverse.com/og-image.png'],
  },
};

const PAGE_BG =
  'radial-gradient(1200px 600px at 50% -10%, rgba(124,58,237,0.28), transparent 60%),' +
  'radial-gradient(900px 520px at 88% 18%, rgba(14,165,233,0.16), transparent 60%),' +
  'radial-gradient(700px 500px at 8% 55%, rgba(16,124,16,0.12), transparent 60%),' +
  'linear-gradient(#05070f, #0a0f1c)';

export default function CloudGamingPage() {
  return (
    <div className="min-h-dvh text-slate-100" style={{ background: PAGE_BG }}>
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6">
        <BackButton />

        <header
          className="mt-6 rounded-3xl border border-white/10 px-4 py-10 text-center sm:px-6"
          style={wrapStyle('cg-hero-backdrop', 'linear-gradient(rgba(5,7,15,0.72), rgba(5,7,15,0.88))')}
        >
          <p className="font-['Orbitron'] text-xs font-bold uppercase tracking-[0.45em] text-cyan-300">
            ⛰ Mount Olympus
          </p>
          <h1 className="mt-3 font-['Orbitron'] text-4xl font-black uppercase tracking-wide text-white sm:text-6xl">
            Cloud Gaming
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-xl font-semibold text-slate-100 sm:text-2xl">
            Your phone is the window. The cloud is the machine.
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
            Some games are too big for a phone. They run on giant computers far away, and the
            picture streams back to you. Pick a platform below and it launches full-screen on
            that service&apos;s own site.
          </p>
        </header>

        <CloudGamingClient />

        <section className="mt-16" aria-labelledby="cg-how-h">
          <h2
            id="cg-how-h"
            className="font-['Orbitron'] text-lg font-bold uppercase tracking-[0.2em] text-white"
          >
            How it works
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              { n: '1', text: 'Pick a platform that fits you.' },
              { n: '2', text: 'Sign in on their site — your account, your games.' },
              { n: '3', text: 'The game runs on their cloud computer and streams to your screen.' },
            ].map((step) => (
              <div
                key={step.n}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center"
              >
                <p className="font-['Orbitron'] text-4xl font-black text-cyan-300">{step.n}</p>
                <p className="mt-2 text-base font-semibold text-slate-100">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <footer
          className="mt-14 rounded-2xl border border-white/10 px-4 py-6 text-center text-sm text-slate-400"
          style={wrapStyle('cg-footer-band', 'linear-gradient(rgba(5,7,15,0.85), rgba(5,7,15,0.85))')}
        >
          Olympus is not affiliated with Xbox, NVIDIA, Amazon, PlayStation or Boosteroid.
          All games, prices and catalogs belong to those services — check their sites.
        </footer>
      </div>
    </div>
  );
}
