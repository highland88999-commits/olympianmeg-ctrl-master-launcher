'use client';
// app/cloud-gaming/CloudGamingClient.jsx — finder, speed test, controller
// guide, platform cards + comparison table. External platforms ONLY:
// every launch orb is a plain top-level link to the service's own site.
import { useMemo, useRef, useState } from 'react';
import {
  PLATFORMS,
  DEVICES,
  SUBSCRIPTIONS,
  PRICE_NOTE,
  CONTROLLER_GUIDES,
  rankPlatforms,
  mbpsFrom,
  median,
  speedVerdict,
  formatMbps,
} from '@/lib/cloud-gaming/platforms';
import { wrapStyle, wrapPath } from '@/lib/cloud-gaming/wraps';

const PANEL = 'rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5';
const H2 = "font-['Orbitron'] text-lg font-bold uppercase tracking-[0.2em] text-white";
const CHIP =
  'min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition';
const CHIP_ON = 'border-cyan-300 bg-cyan-300/20 text-white';
const CHIP_OFF = 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-white/40';

function LaunchOrb({ platform, size = 64 }) {
  return (
    <a
      href={platform.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Launch ${platform.name} on its own site (opens in a new tab)`}
      className="flex flex-none flex-col items-center justify-center rounded-full border-2 text-center transition hover:brightness-125"
      style={{
        width: size,
        height: size,
        borderColor: platform.accent,
        color: platform.accent,
        ...wrapStyle('cg-launch-orb-ring', 'linear-gradient(rgba(5,7,15,0.82), rgba(5,7,15,0.82))'),
      }}
    >
      <span className="text-base font-black leading-none" aria-hidden="true">↗</span>
      <span className="mt-1 text-[10px] font-bold uppercase tracking-wider">Launch</span>
    </a>
  );
}

function ChipRow({ label, options, value, onChange }) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-bold uppercase tracking-wider text-cyan-300">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(value === o.id ? '' : o.id)}
            className={`${CHIP} ${value === o.id ? CHIP_ON : CHIP_OFF}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function CloudGamingClient() {
  const [subscription, setSubscription] = useState('');
  const [device, setDevice] = useState('');
  const [game, setGame] = useState('');
  const [guideId, setGuideId] = useState(CONTROLLER_GUIDES[0].id);
  const [speed, setSpeed] = useState({ state: 'idle' });
  const runningRef = useRef(false);

  const ranked = useMemo(
    () => rankPlatforms({ subscription, device, game }),
    [subscription, device, game],
  );
  const guide = CONTROLLER_GUIDES.find((g) => g.id === guideId) || CONTROLLER_GUIDES[0];
  const verdict = speed.state === 'done' ? speedVerdict(speed.mbps) : null;

  async function runSpeedTest() {
    if (runningRef.current) return;
    runningRef.current = true;
    setSpeed({ state: 'running' });
    try {
      // Latency estimate: three small round-trips to this same site.
      const pings = [];
      for (let i = 0; i < 3; i += 1) {
        const t0 = performance.now();
        await fetch(`/og-image.png?ping=${Date.now()}-${i}`, {
          method: 'HEAD',
          cache: 'no-store',
        });
        pings.push(performance.now() - t0);
      }
      // Download estimate: time a real download of an existing Olympus
      // asset (~0.9 MB) and count the bytes that actually arrived.
      const t0 = performance.now();
      const res = await fetch(`/og-image.png?speed=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      const elapsedMs = performance.now() - t0;
      const mbps = mbpsFrom(buf.byteLength, elapsedMs);
      if (mbps == null) throw new Error('empty download');
      setSpeed({
        state: 'done',
        mbps,
        latencyMs: median(pings),
        bytes: buf.byteLength,
        elapsedMs,
      });
    } catch (err) {
      setSpeed({ state: 'error', message: String((err && err.message) || err) });
    } finally {
      runningRef.current = false;
    }
  }

  return (
    <>
      {/* ── Finder ─────────────────────────────────────────────── */}
      <section className="mt-12" aria-labelledby="cg-finder-h">
        <h2 id="cg-finder-h" className={H2}>🔎 Find your cloud</h2>
        <p className="mt-2 text-base text-slate-300">
          Answer what you like — tap again to clear. The list re-orders itself.
        </p>
        <div className={`${PANEL} mt-4`} style={wrapStyle('cg-finder-panel', 'linear-gradient(rgba(5,7,15,0.88), rgba(5,7,15,0.88))')}>
          <ChipRow label="I already have" options={SUBSCRIPTIONS} value={subscription} onChange={setSubscription} />
          <ChipRow label="I want to play on" options={DEVICES} value={device} onChange={setDevice} />
          <label className="mt-4 block">
            <span className="text-sm font-bold uppercase tracking-wider text-cyan-300">
              A game I want (optional)
            </span>
            <input
              type="search"
              value={game}
              onChange={(e) => setGame(e.target.value)}
              placeholder="e.g. Fortnite"
              className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-base text-white placeholder:text-slate-500"
            />
          </label>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[340px] border-collapse text-left text-sm tabular-nums">
            <caption className="sr-only">Cloud platforms ranked for your answers</caption>
            <thead>
              <tr className="bg-white/[0.06] text-slate-300">
                <th scope="col" className="px-3 py-2 font-bold">#</th>
                <th scope="col" className="px-3 py-2 font-bold">Platform</th>
                <th scope="col" className="px-3 py-2 font-bold">Why</th>
                <th scope="col" className="px-3 py-2 font-bold">Go</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((row, idx) => (
                <tr key={row.platform.id} className="border-t border-white/10 align-middle">
                  <td className="px-3 py-3 font-black text-cyan-300">{idx + 1}</td>
                  <td className="px-3 py-3">
                    <span className="font-bold text-white">{row.platform.name}</span>
                    <span className="block text-xs text-slate-400">{row.platform.model}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    {row.reasons.length ? row.reasons.join(' · ') : 'Pick an answer above'}
                  </td>
                  <td className="px-3 py-3">
                    <LaunchOrb platform={row.platform} size={56} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Platform cards ─────────────────────────────────────── */}
      <section className="mt-14" aria-labelledby="cg-platforms-h">
        <h2 id="cg-platforms-h" className={H2}>☁️ The cloud platforms</h2>
        <div className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4 text-base leading-relaxed text-amber-100">
          🔑 These open on the service&apos;s own site, full-screen. You sign in there with
          your own account — <strong>Olympus never sees that password.</strong> The games run
          on their cloud computers, not ours.
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORMS.map((p) => (
            <article
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] shadow-lg shadow-black/40"
            >
              <div
                className="h-24 flex-none sm:h-28"
                style={{ ...wrapStyle(p.wrap, 'linear-gradient(rgba(5,7,15,0.05), rgba(5,7,15,0.45))'), backgroundImage: `url(${wrapPath(p.wrap)}), ${p.gradient}` }}
                aria-hidden="true"
              />
              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-['Orbitron'] text-lg font-bold text-white">{p.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{p.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.games.map((g) => (
                    <span key={g} className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-semibold text-slate-200">
                      {g}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-400">{PRICE_NOTE}.</p>
                <div className="mt-4 flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: p.accent }}>
                    {p.model}
                  </span>
                  <LaunchOrb platform={p} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── Comparison table ───────────────────────────────────── */}
      <section className="mt-14" aria-labelledby="cg-compare-h">
        <h2 id="cg-compare-h" className={H2}>⚖️ Side by side</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm tabular-nums">
            <caption className="sr-only">Comparison of external cloud gaming platforms</caption>
            <thead style={wrapStyle('cg-compare-band', 'linear-gradient(rgba(5,7,15,0.75), rgba(5,7,15,0.75))')}>
              <tr className="text-slate-200">
                <th scope="col" className="px-3 py-3 font-bold">Platform</th>
                <th scope="col" className="px-3 py-3 font-bold">Library</th>
                <th scope="col" className="px-3 py-3 font-bold">Plays on</th>
                <th scope="col" className="px-3 py-3 font-bold">Free start</th>
                <th scope="col" className="px-3 py-3 font-bold">Price</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORMS.map((p) => (
                <tr key={p.id} className="border-t border-white/10 align-top">
                  <th scope="row" className="px-3 py-3 font-bold text-white">{p.name}</th>
                  <td className="px-3 py-3 text-slate-300">{p.model}</td>
                  <td className="px-3 py-3 text-slate-300">
                    {p.devices.map((d) => (DEVICES.find((x) => x.id === d) || {}).label || d).join(', ')}
                  </td>
                  <td className="px-3 py-3 text-slate-300">{p.freeStart ? 'Yes' : 'Check site'}</td>
                  <td className="px-3 py-3 text-slate-300">Check site</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-slate-400">
          Catalogs, devices and prices change — the service&apos;s own site is the truth.
        </p>
      </section>

      {/* ── Speed test ─────────────────────────────────────────── */}
      <section className="mt-14" aria-labelledby="cg-speed-h">
        <h2 id="cg-speed-h" className={H2}>📶 Is your connection ready?</h2>
        <div className={`${PANEL} mt-4`} style={wrapStyle('cg-speed-panel', 'linear-gradient(rgba(5,7,15,0.88), rgba(5,7,15,0.88))')}>
          <p className="text-base leading-relaxed text-slate-200">
            This times a real download from Olympus (about 0.9&nbsp;MB) plus a few small
            round-trips. It is an <strong>estimate</strong> of your connection — your speed
            to the game service itself may differ.
          </p>
          <button
            type="button"
            onClick={runSpeedTest}
            disabled={speed.state === 'running'}
            className="mt-4 min-h-11 rounded-full border border-cyan-300 bg-cyan-300/15 px-6 py-2 text-base font-bold text-white transition hover:bg-cyan-300/25 disabled:opacity-50"
          >
            {speed.state === 'running' ? 'Measuring…' : speed.state === 'done' ? 'Run it again' : 'Test my connection'}
          </button>
          <div aria-live="polite">
            {speed.state === 'error' && (
              <p className="mt-4 text-base text-rose-300">
                The test could not finish ({speed.message}). Check your connection and try again.
              </p>
            )}
            {speed.state === 'done' && verdict && (
              <div className="mt-5">
                <dl className="grid grid-cols-2 gap-3 tabular-nums">
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Download (est.)</dt>
                    <dd className="mt-1 text-3xl font-black text-white">
                      {formatMbps(speed.mbps)} <span className="text-base font-bold text-slate-300">Mbps</span>
                    </dd>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">Round-trip (est.)</dt>
                    <dd className="mt-1 text-3xl font-black text-white">
                      {speed.latencyMs == null ? '—' : Math.round(speed.latencyMs)}{' '}
                      <span className="text-base font-bold text-slate-300">ms</span>
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-lg font-bold text-cyan-200">{verdict.label}</p>
                <p className="mt-1 text-base text-slate-300">{verdict.detail}</p>
                <p className="mt-2 text-sm text-slate-400 tabular-nums">
                  Measured {(speed.bytes / 1024).toFixed(0)} KB in {(speed.elapsedMs / 1000).toFixed(2)} s
                  from Olympus. Each service sets its own minimum — check theirs too.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Controller guide ───────────────────────────────────── */}
      <section className="mt-14" aria-labelledby="cg-controller-h">
        <h2 id="cg-controller-h" className={H2}>🎮 Pair a controller</h2>
        <p className="mt-2 text-base text-slate-300">
          Bluetooth controllers (Xbox, PlayStation) work with these services — pair one with
          your device and play like a console. Check the service&apos;s own supported-controller
          list if yours will not connect.
        </p>
        <div className={`${PANEL} mt-4`} style={wrapStyle('cg-controller-panel', 'linear-gradient(rgba(5,7,15,0.88), rgba(5,7,15,0.88))')}>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose your device">
            {CONTROLLER_GUIDES.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={guideId === g.id}
                onClick={() => setGuideId(g.id)}
                className={`${CHIP} ${guideId === g.id ? CHIP_ON : CHIP_OFF}`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <ol className="mt-4 list-decimal space-y-3 pl-6 text-base leading-relaxed text-slate-200">
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
