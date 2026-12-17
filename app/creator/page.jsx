// app/creator/page.jsx
// Creator Studio: clear steps, an honest earnings + creations dashboard,
// world pricing, and links out to the forge, profile creations, the
// Auction House sell picker, and the wallet. Earnings arrive as CAD
// CREDIT in the wallet (Dec 11, 2027 unlock). Every number shown comes
// from an API row actually returned — scopes are labelled where a list
// is capped. Creations read through the same combined creations list as
// Profile and the auction sell picker (linked accounts appear together);
// pricing/earnings act on the signed-in account.
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { wrapBackground } from '@/lib/creator/wraps';
import { CREATOR_STEPS, fmtCents, parsePriceInput, summarizeCreations } from '@/lib/creator/dashboard';

const CREATIONS_LIMIT = 100;

async function authed(path, opts = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Sign in to manage your creations.');
  const res = await fetch(path, {
    ...opts,
    headers: { ...(opts.headers || {}), Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function ts(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
    });
  } catch { return iso || ''; }
}

const card = {
  border: '1px solid #2a3352', borderRadius: 14, padding: '1.1rem',
  marginBottom: '1rem', backgroundColor: '#0d1226', minWidth: 0,
};

const inputStyle = {
  flex: '1 1 110px', minWidth: 0, padding: '0.6rem 0.8rem', borderRadius: 8,
  border: '1px solid #2a3352', background: '#0a0f22', color: '#e8eefc', fontSize: '1rem',
  fontVariantNumeric: 'tabular-nums',
};

// Controls are plain circle orbs (label inside, never glowing collectibles).
const orb = {
  width: 60, height: 60, borderRadius: '50%', border: '1px solid #2a3352',
  background: 'linear-gradient(135deg, #38bdf8, #818cf8)', color: '#05070f',
  fontWeight: 700, cursor: 'pointer', fontSize: '0.72rem', lineHeight: 1.15,
  padding: 4, flexShrink: 0, textAlign: 'center',
};

const orbGhost = {
  ...orb, background: 'transparent', color: '#9fb0d8',
};

const num = { fontVariantNumeric: 'tabular-nums' };

function Stat({ label, value, sub }) {
  return (
    <div style={{ flex: '1 1 120px', minWidth: 0 }}>
      <div style={{ fontSize: '0.8rem', color: '#9fb0d8' }}>{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, overflowWrap: 'anywhere', ...num }}>{value}</div>
      {sub ? <div style={{ fontSize: '0.75rem', color: '#9fb0d8' }}>{sub}</div> : null}
    </div>
  );
}

export default function CreatorPage() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [errors, setErrors] = useState({});
  const [worlds, setWorlds] = useState([]);
  const [listings, setListings] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [creations, setCreations] = useState(null);
  const [prices, setPrices] = useState({});
  const [saving, setSaving] = useState({});
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrors({});
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      setSignedIn(false);
      setLoading(false);
      return;
    }
    setSignedIn(true);
    const headers = { Authorization: `Bearer ${session.access_token}` };
    const nextErrors = {};

    // Each section loads on its own: one failure never hides the rest.
    const jobs = [
      (async () => {
        const res = await fetch('/api/communiverse', { headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load your worlds.');
        setWorlds((data.worlds || []).filter((w) => w.is_owner));
      })().catch((e) => { nextErrors.worlds = e.message; }),
      authed('/api/creator/listings')
        .then((l) => setListings(l.listings || []))
        .catch((e) => { nextErrors.listings = e.message; }),
      authed('/api/creator/earnings')
        .then((e) => setEarnings(e))
        .catch((e) => { nextErrors.earnings = e.message; }),
      (async () => {
        const myId = session.user && session.user.id;
        if (!myId) throw new Error('Could not tell which account is signed in.');
        const res = await fetch(`/api/profiles/${encodeURIComponent(myId)}/creations?limit=${CREATIONS_LIMIT}`, { headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Could not load your creations.');
        setCreations(data.creations || []);
      })().catch((e) => { nextErrors.creations = e.message; }),
    ];
    await Promise.all(jobs);
    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const listingFor = (worldId) => listings.find((l) => l.item_id === worldId);

  const refreshListings = async () => {
    const l = await authed('/api/creator/listings');
    setListings(l.listings || []);
  };

  const savePrice = async (world) => {
    const parsed = parsePriceInput(prices[world.id]);
    if (!parsed.ok) { setNotice(parsed.error); return; }
    setSaving((s) => ({ ...s, [world.id]: true }));
    setNotice('');
    try {
      await authed('/api/creator/list', {
        method: 'POST',
        body: JSON.stringify({ world_id: world.id, price_cents: parsed.cents }),
      });
      setNotice(`"${world.display_name || 'Untitled world'}" listed at ${fmtCents(parsed.cents)}.`);
      setPrices((p) => ({ ...p, [world.id]: '' }));
      await refreshListings();
    } catch (err) {
      setNotice(`Error: ${err.message}`);
    } finally {
      setSaving((s) => ({ ...s, [world.id]: false }));
    }
  };

  const unlist = async (world) => {
    setSaving((s) => ({ ...s, [world.id]: true }));
    setNotice('');
    try {
      await authed('/api/creator/list', {
        method: 'POST',
        body: JSON.stringify({ world_id: world.id, price_cents: 0 }),
      });
      setNotice(`"${world.display_name || 'Untitled world'}" unlisted.`);
      setPrices((p) => ({ ...p, [world.id]: '' }));
      await refreshListings();
    } catch (err) {
      setNotice(`Error: ${err.message}`);
    } finally {
      setSaving((s) => ({ ...s, [world.id]: false }));
    }
  };

  const summary = creations ? summarizeCreations(creations, CREATIONS_LIMIT) : null;
  const listedWorlds = worlds.filter((w) => listingFor(w.id)).length;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '1.5rem 1rem', color: '#e8eefc', boxSizing: 'border-box' }}>
      <div style={{ ...card, ...wrapBackground('studio-hero') }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: '1.8rem', margin: '0 0 0.3rem' }}>Creator Studio</h1>
            <p style={{ color: '#c3d2f2', margin: 0 }}>
              Forge a creation, put a price on it, and when it sells the earnings land in your{' '}
              <Link href="/wallet" style={{ color: '#38bdf8' }}>wallet</Link> as CAD credit —{' '}
              net of the Stripe fee and a $1.00 platform fee.
            </p>
          </div>
          <button type="button" onClick={load} disabled={loading} style={orbGhost} aria-label="Refresh creator studio">
            {loading ? '…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Clear steps */}
      <div style={{ ...card, ...wrapBackground('steps-panel') }}>
        <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.8rem' }}>How it works</h2>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '1rem' }}>
          {CREATOR_STEPS.map((step) => (
            <li key={step.n} style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start', minWidth: 0 }}>
              <span
                aria-hidden="true"
                style={{
                  ...wrapBackground('step-orb'), width: 44, height: 44, borderRadius: '50%',
                  border: '1px solid #2a3352', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontWeight: 800, flexShrink: 0, ...num,
                }}
              >
                {step.n}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{step.title}</div>
                <p style={{ color: '#9fb0d8', margin: '0.2rem 0 0.35rem' }}>{step.body}</p>
                <Link href={step.href} style={{ color: '#38bdf8' }}>{step.linkLabel} →</Link>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {notice && (
        <div style={{ ...card, borderColor: notice.startsWith('Error') ? '#f43f5e' : '#34d399' }} role="status">
          <p style={{ color: notice.startsWith('Error') ? '#fda4af' : '#34d399', margin: 0 }}>{notice}</p>
        </div>
      )}

      {!signedIn && !loading ? (
        <div style={card}>
          <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.5rem' }}>Sign in to see your dashboard</h2>
          <p style={{ color: '#9fb0d8', margin: 0 }}>
            Your earnings, creations, and world prices appear here once you are signed in.{' '}
            <Link href="/profile" style={{ color: '#38bdf8' }}>Go to your profile to sign in →</Link>
          </p>
        </div>
      ) : null}

      {signedIn ? (
        <>
          {/* Earnings dashboard — totals cover every sale; the list is recent. */}
          <div style={{ ...card, ...wrapBackground('earnings-panel') }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.8rem' }}>Earnings</h2>
            {errors.earnings ? (
              <p style={{ color: '#fda4af', margin: 0 }}>Could not load earnings: {errors.earnings}</p>
            ) : earnings ? (
              <>
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  <Stat label="Total earned (net, all sales)" value={fmtCents(earnings.totals.net_cents)} />
                  <Stat label="Sales (all time)" value={earnings.totals.count} />
                  <Stat label="Gross (all sales)" value={fmtCents(earnings.totals.gross_cents)} />
                  <Stat
                    label="Fees taken (all sales)"
                    value={fmtCents((earnings.totals.stripe_fee_cents || 0) + (earnings.totals.platform_fee_cents || 0))}
                    sub="Stripe fee + $1.00 platform fee per sale"
                  />
                </div>
                {earnings.sales.length > 0 ? (
                  <>
                    <div style={{ fontSize: '0.85rem', color: '#9fb0d8', marginBottom: '0.4rem' }}>
                      Most recent {earnings.sales.length} sale{earnings.sales.length === 1 ? '' : 's'}
                    </div>
                    <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                      {earnings.sales.map((s) => (
                        <div
                          key={s.id}
                          style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            gap: '1rem', padding: '0.6rem 0', borderTop: '1px solid #1a2340', flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{s.item_label || 'World sale'}</div>
                            <div style={{ fontSize: '0.8rem', color: '#9fb0d8' }}>{ts(s.created_at)}</div>
                          </div>
                          <div style={{ textAlign: 'right', ...num }}>
                            <div style={{ color: '#34d399', fontWeight: 700 }}>+{fmtCents(s.net_cents)}</div>
                            <div style={{ fontSize: '0.75rem', color: '#9fb0d8' }}>
                              {fmtCents(s.gross_cents)} − {fmtCents(s.stripe_fee_cents)} fee − {fmtCents(s.platform_fee_cents)} platform
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p style={{ color: '#9fb0d8', margin: 0 }}>No sales yet — price a world below, or list a creation at auction, to start earning.</p>
                )}
              </>
            ) : (
              <p style={{ color: '#9fb0d8', margin: 0 }}>Loading earnings…</p>
            )}
          </div>

          {/* Creations dashboard — same combined list as profile + auction. */}
          <div style={{ ...card, ...wrapBackground('creations-panel') }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.8rem' }}>Your creations</h2>
            {errors.creations ? (
              <p style={{ color: '#fda4af', margin: 0 }}>Could not load creations: {errors.creations}</p>
            ) : summary ? (
              <>
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '0.8rem' }}>
                  <Stat
                    label={summary.capped ? `Creations (latest ${summary.limit} shown)` : 'Creations'}
                    value={summary.shown}
                    sub={summary.capped ? 'Older creations exist beyond this list' : undefined}
                  />
                  <Stat label="Worlds among them" value={summary.worlds} />
                  <Stat label="Listed at auction" value={summary.inAuction} sub="Among the creations shown" />
                  <Stat label="Worlds priced here" value={listedWorlds} sub={`of ${worlds.length} world${worlds.length === 1 ? '' : 's'} you own`} />
                </div>
                {summary.categories.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse', ...num }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', color: '#9fb0d8', fontSize: '0.8rem', padding: '0.3rem 0' }}>Category</th>
                        <th style={{ textAlign: 'right', color: '#9fb0d8', fontSize: '0.8rem', padding: '0.3rem 0' }}>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.categories.map((row) => (
                        <tr key={row.category} style={{ borderTop: '1px solid #1a2340' }}>
                          <td style={{ padding: '0.35rem 0', textTransform: 'capitalize', overflowWrap: 'anywhere' }}>{row.category}</td>
                          <td style={{ padding: '0.35rem 0', textAlign: 'right' }}>{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ color: '#9fb0d8', margin: 0 }}>
                    No creations yet. <Link href="/world-engine" style={{ color: '#38bdf8' }}>Forge your first one →</Link>
                  </p>
                )}
                <p style={{ fontSize: '0.85rem', color: '#9fb0d8', margin: '0.8rem 0 0' }}>
                  This is the same combined creations list as your{' '}
                  <Link href="/profile" style={{ color: '#38bdf8' }}>profile</Link> and the{' '}
                  <Link href="/auction-house" style={{ color: '#38bdf8' }}>Auction House sell picker</Link> —
                  for linked accounts, creations from both accounts appear together in all three places.
                </p>
              </>
            ) : (
              <p style={{ color: '#9fb0d8', margin: 0 }}>Loading creations…</p>
            )}
          </div>

          {/* World pricing */}
          <div style={{ ...card, ...wrapBackground('worlds-panel') }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.8rem' }}>Price your worlds</h2>
            {errors.worlds || errors.listings ? (
              <p style={{ color: '#fda4af', margin: 0 }}>
                Could not load your worlds{errors.worlds ? `: ${errors.worlds}` : ''}{errors.listings ? ` (listings: ${errors.listings})` : ''}
              </p>
            ) : worlds.length === 0 ? (
              <p style={{ color: '#9fb0d8', margin: 0 }}>
                You have no published worlds yet.{' '}
                <Link href="/world-engine" style={{ color: '#38bdf8' }}>Forge one</Link> to start earning,
                or sell another creation through the{' '}
                <Link href="/auction-house" style={{ color: '#38bdf8' }}>auction sell picker</Link>.
              </p>
            ) : (
              worlds.map((w) => {
                const listing = listingFor(w.id);
                return (
                  <div
                    key={w.id}
                    style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      gap: '1rem', padding: '0.8rem 0', borderTop: '1px solid #1a2340', flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                      <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{w.display_name || 'Untitled world'}</div>
                      {listing ? (
                        <div style={{ fontSize: '0.85rem', color: '#34d399', ...num }}>
                          Listed at {fmtCents(listing.price_cents)}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.85rem', color: '#9fb0d8' }}>Not listed</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: '1 1 220px', minWidth: 0 }}>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        placeholder="Price (CAD)"
                        value={prices[w.id] ?? ''}
                        onChange={(e) => setPrices((p) => ({ ...p, [w.id]: e.target.value }))}
                        style={inputStyle}
                        aria-label={`Price for ${w.display_name || 'untitled world'}`}
                      />
                      <button type="button" onClick={() => savePrice(w)} disabled={!!saving[w.id]} style={orb}>
                        {saving[w.id] ? 'Saving…' : listing ? 'Update' : 'List'}
                      </button>
                      {listing && (
                        <button type="button" onClick={() => unlist(w)} disabled={!!saving[w.id]} style={orbGhost}>
                          Unlist
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <p style={{ fontSize: '0.8rem', color: '#9fb0d8', margin: '0.8rem 0 0' }}>
              Minimum $1.00. Unlist removes the listing right away. Other creations sell through the{' '}
              <Link href="/auction-house" style={{ color: '#38bdf8' }}>Auction House</Link> (tap “Sell an item” there).
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '1rem' }}>
            <Link href="/world-engine" style={{ color: '#38bdf8' }}>Forge →</Link>
            <Link href="/profile" style={{ color: '#38bdf8' }}>Profile creations →</Link>
            <Link href="/auction-house" style={{ color: '#38bdf8' }}>Auction sell picker →</Link>
            <Link href="/wallet" style={{ color: '#38bdf8' }}>Wallet →</Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
