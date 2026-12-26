'use client';
// Creator Studio — inside the ONE profile (Merlin, Dec 26
// 2026, "tacos" unify). The old /creator page was already a
// redirect, which orphaned its real parts: the four creator
// steps, creator earnings, active world sale listings, and
// pricing a world for sale. All of that lives here now,
// reading the same APIs (/api/creator/earnings, /listings,
// /list) — no second creations list (My Creations above is
// the one list) and no invented money movement: sales settle
// to the wallet exactly as before, this only shows and lists.
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { CREATOR_STEPS, fmtCents, parsePriceInput } from '@/lib/creator/dashboard';

async function authHeader() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session && session.access_token
      ? { Authorization: 'Bearer ' + session.access_token }
      : null;
  } catch {
    return null;
  }
}

export default function CreatorStudio() {
  const [state, setState] = useState('loading'); // loading | signed-out | ready | error
  const [note, setNote] = useState('');
  const [totals, setTotals] = useState(null);
  const [sales, setSales] = useState([]);
  const [listings, setListings] = useState([]);
  const [worlds, setWorlds] = useState([]);
  const [worldId, setWorldId] = useState('');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const auth = await authHeader();
    if (!auth) { setState('signed-out'); return; }
    try {
      const [earnRes, listRes, mineRes] = await Promise.all([
        fetch('/api/creator/earnings?limit=10', { headers: auth, cache: 'no-store' }),
        fetch('/api/creator/listings', { headers: auth, cache: 'no-store' }),
        fetch('/api/auction/my-creations?limit=200', { headers: auth, cache: 'no-store' }),
      ]);
      const earn = await earnRes.json().catch(() => ({}));
      const list = await listRes.json().catch(() => ({}));
      const mine = await mineRes.json().catch(() => ({}));
      if (!earnRes.ok || earn.ok === false) throw new Error(earn.error || 'Earnings could not load.');
      setTotals(earn.totals || null);
      setSales(Array.isArray(earn.sales) ? earn.sales : []);
      setListings(listRes.ok && Array.isArray(list.listings) ? list.listings : []);
      const mineWorlds = mineRes.ok && Array.isArray(mine.creations)
        ? mine.creations.filter((c) => c.category === 'world')
        : [];
      setWorlds(mineWorlds);
      if (mineWorlds.length) {
        setWorldId((prev) => prev || String(mineWorlds[0].id));
      }
      setState('ready');
    } catch (err) {
      setNote(err && err.message ? err.message : 'Creator data could not load.');
      setState('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const listWorld = useCallback(async () => {
    const parsed = parsePriceInput(price);
    if (!worldId) { setNote('Pick one of your worlds first.'); return; }
    if (!parsed.ok) { setNote(parsed.error); return; }
    const auth = await authHeader();
    if (!auth) { setState('signed-out'); return; }
    setBusy(true);
    setNote('');
    try {
      const res = await fetch('/api/creator/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ world_id: worldId, price_cents: parsed.cents }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || 'The listing could not be saved.');
      setNote('World listed for sale ✓');
      setPrice('');
      await load();
    } catch (err) {
      setNote(err && err.message ? err.message : 'The listing could not be saved.');
    } finally {
      setBusy(false);
    }
  }, [price, worldId, load]);

  const unlist = useCallback(async (listing) => {
    const auth = await authHeader();
    if (!auth) { setState('signed-out'); return; }
    setBusy(true);
    setNote('');
    try {
      const res = await fetch('/api/creator/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ world_id: listing.item_id, price_cents: 0 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || 'The listing could not be removed.');
      setNote('Listing removed ✓');
      await load();
    } catch (err) {
      setNote(err && err.message ? err.message : 'The listing could not be removed.');
    } finally {
      setBusy(false);
    }
  }, [load]);

  return (
    <section aria-label="Creator Studio" className="rounded-2xl border border-amber-300/20 p-5" style={{
      background: 'linear-gradient(160deg, rgba(251,191,36,0.07), transparent 55%), rgba(255,255,255,0.03)',
    }}>
      <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">Creator Studio</h2>
      <p className="text-xs text-neutral-500 mb-4">
        Forge it, price it, earn from it — on the same one profile. Your creations
        are listed once, in My Creations above; this is the selling and earnings side.
      </p>

      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        {CREATOR_STEPS.map((step) => (
          <li key={step.n} className="rounded-xl border border-white/10 bg-black/30 p-4">
            <div className="text-[10px] tracking-[0.25em] uppercase text-amber-300/80 mb-1">Step {step.n}</div>
            <h3 className="text-base font-bold text-neutral-100 mb-1">{step.title}</h3>
            <p className="text-xs text-neutral-400 mb-3">{step.body}</p>
            <Link href={step.href}
              className="min-h-[44px] inline-flex items-center px-4 rounded-lg border border-amber-300/50 text-amber-200 text-xs font-bold tracking-widest uppercase">
              {step.linkLabel}
            </Link>
          </li>
        ))}
      </ol>

      {state === 'loading' && <p className="text-sm text-neutral-500">Loading your creator earnings…</p>}
      {state === 'signed-out' && (
        <p className="text-sm text-neutral-400">
          Sign in to see your creator earnings, your world sale listings, and to price a world.
        </p>
      )}
      {state === 'error' && <p className="text-sm text-red-300" role="alert">{note}</p>}

      {state === 'ready' && (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="text-xs font-bold tracking-[0.25em] uppercase text-neutral-300 mb-2">Earnings</h3>
            {totals && totals.count > 0 ? (
              <>
                <p className="text-sm text-neutral-200">
                  {fmtCents(totals.net_cents)} earned net across {totals.count} sale{totals.count === 1 ? '' : 's'}
                  {' '}(gross {fmtCents(totals.gross_cents)}, platform fees {fmtCents(totals.platform_fee_cents)}).
                  Earnings land in your <Link href="/wallet" className="text-amber-200 underline">wallet</Link>.
                </p>
                {sales.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-1.5">
                    {sales.map((sale) => (
                      <li key={sale.id} className="text-xs text-neutral-400 flex justify-between gap-3">
                        <span className="truncate">{sale.item_label || 'Creation sale'}</span>
                        <span className="shrink-0">{fmtCents(sale.net_cents)} net</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-[11px] text-neutral-600 mt-2">
                  Totals cover every sale on your account; the list shows your most recent sales.
                </p>
              </>
            ) : (
              <p className="text-sm text-neutral-400">
                No creator sales yet. Price a world below, or list a creation in My Creations above.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-[0.25em] uppercase text-neutral-300 mb-2">
              Worlds for sale
            </h3>
            {listings.length === 0 ? (
              <p className="text-sm text-neutral-400">No world is listed for direct sale right now.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {listings.map((listing) => (
                  <li key={listing.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-2">
                    <span className="text-sm text-neutral-200 truncate">
                      {listing.item_label || 'Untitled world'} — {fmtCents(listing.price_cents)}
                    </span>
                    <button type="button" disabled={busy} onClick={() => unlist(listing)}
                      className="min-h-[44px] px-4 rounded-lg border border-white/15 text-neutral-300 text-xs font-bold tracking-widest uppercase disabled:opacity-50 shrink-0">
                      Unlist
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {worlds.length > 0 ? (
              <div className="mt-4 flex flex-col gap-3">
                <div>
                  <label htmlFor="creator-world" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 block mb-1.5">
                    Price one of your worlds
                  </label>
                  <select id="creator-world" value={worldId}
                    onChange={(e) => setWorldId(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg bg-white/5 border border-white/15 px-4 py-2.5 text-neutral-100 outline-none">
                    {worlds.map((world) => (
                      <option key={String(world.id)} value={String(world.id)} className="bg-neutral-900">
                        {world.display_name || 'Untitled world'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-3 items-end">
                  <div className="flex-1 min-w-[160px]">
                    <label htmlFor="creator-price" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 block mb-1.5">
                      Price (CAD)
                    </label>
                    <input id="creator-price" type="number" min="1" step="0.01" value={price}
                      onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 25.00"
                      className="w-full min-h-[44px] rounded-lg bg-white/5 border border-white/15 px-4 py-2.5 text-neutral-100 placeholder:text-neutral-600 outline-none focus:border-amber-300/70" />
                  </div>
                  <button type="button" disabled={busy} onClick={listWorld}
                    className="min-h-[44px] px-5 rounded-lg border border-amber-300/60 text-amber-200 text-sm font-bold tracking-widest uppercase hover:bg-amber-300/10 disabled:opacity-50">
                    {busy ? 'Working…' : 'List world'}
                  </button>
                </div>
                <p className="text-[11px] text-neutral-600">
                  Pricing acts on the account you are signed in with now. A sale credits
                  your wallet net of the Stripe fee and the $1.00 platform fee.
                </p>
              </div>
            ) : (
              <p className="text-sm text-neutral-400 mt-3">
                No forged worlds yet — <Link href="/world-engine" className="text-amber-200 underline">open the forge</Link> to build one.
              </p>
            )}
          </div>

          {note && <p className="text-xs text-neutral-300" role="status">{note}</p>}
        </div>
      )}
    </section>
  );
}
