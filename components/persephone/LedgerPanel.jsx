// components/persephone/LedgerPanel.jsx
// The PERSEPHONE house-cut explainer + estimator.
//
// The ARTIST picks the ticket price (Merlin, Dec 19 2026) — the
// estimator starts from the price the artist types, never a house tier.
// Merlin's rule, in plain English, on screen:
//   the house takes 10% of NET profit (revenue − card fees − costs)
//   PLUS the $1.00 platform fee per order; the card fee is separate
//   (Dec 11, 2026). Not 10% of the total. No profit, no 10% cut.
//   A free show ($0 ticket) has no card fee and no platform fee.
//
// The estimator uses Stripe-fee ESTIMATES (labeled as such). Settled
// numbers come from Stripe at payout. Estimates are never settled.

'use client';

import { useMemo, useState } from 'react';
import { splitLedger, estimateStripeFeeCents, formatCents } from '@/lib/persephone/ledger';
import { parseArtistPriceCents } from '@/lib/persephone/tickets';

function parseDollars(str) {
  const n = Number(String(str).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

function parseCount(str) {
  const n = Math.floor(Number(String(str).replace(/[^0-9]/g, '')));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const inputCls =
  'w-full rounded-xl border border-[#3a2f1a] bg-[#0e0b07] px-4 py-3 text-sm text-[#e8d9b0] placeholder-[#5a5348]';

export default function LedgerPanel() {
  const [price, setPrice] = useState(''); // the artist's own price — no preset
  const [tickets, setTickets] = useState('');
  const [orders, setOrders] = useState('');
  const [costs, setCosts] = useState('');

  const split = useMemo(() => {
    const priceCents = parseArtistPriceCents(price) ?? 0;
    const ticketCount = parseCount(tickets);
    const grossCents = priceCents * ticketCount;
    // Orders default to one ticket per order unless the artist says else.
    const orderCount = orders.trim() === '' ? ticketCount : parseCount(orders);
    // Card fee estimate: one charge per order at the average order size.
    const avgOrderCents = orderCount > 0 ? Math.round(grossCents / orderCount) : 0;
    const feeCents = priceCents > 0 ? estimateStripeFeeCents(avgOrderCents) * orderCount : 0;
    return {
      priceCents,
      ticketCount,
      ...splitLedger({
        grossCents,
        stripeFeesCents: feeCents,
        costsCents: parseDollars(costs),
        transactions: orderCount,
      }),
      feeCents,
    };
  }, [price, tickets, orders, costs]);

  const rows = [
    [`Ticket revenue — your price × ${split.ticketCount} tickets`, split.revenueCents, ''],
    ['Card fees (estimate)', split.feeCents, '−'],
    ['Costs — venue, sound, staff', split.costsCents, '−'],
    ['Net profit', split.netCents, '='],
    ['House cut — 10% of net', split.houseCutCents, ''],
    [`Platform fee — $1 x ${split.transactions} orders`, split.platformFeeCents, ''],
    ['Artist payout', split.artistPayoutCents, ''],
  ];

  return (
    <section aria-label="The house cut" className="w-full">
      <h2 className="text-2xl font-light tracking-[0.2em] text-[#ffd700]">THE HOUSE CUT</h2>
      <p className="mt-2 text-sm text-[#a89a78] leading-relaxed">
        You pick your ticket price — free is allowed. Merlin&apos;s rule, plain and simple: the house takes <span className="text-[#e8d9b0] font-bold">10% of net profit plus $1 per order</span> —
        what&apos;s left after card fees and costs. Not 10% of the total. If a night loses money, the house takes no 10% cut.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs tracking-[0.25em] uppercase text-[#8a7f66]">Your ticket price ($)</span>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Your price — 0 = free" className={`${inputCls} mt-1`} aria-label="Your ticket price in dollars" />
        </label>
        <label className="block">
          <span className="text-xs tracking-[0.25em] uppercase text-[#8a7f66]">Tickets sold</span>
          <input value={tickets} onChange={(e) => setTickets(e.target.value)} inputMode="numeric" placeholder="How many" className={`${inputCls} mt-1`} aria-label="Tickets sold" />
        </label>
        <label className="block">
          <span className="text-xs tracking-[0.25em] uppercase text-[#8a7f66]">Orders (optional)</span>
          <input value={orders} onChange={(e) => setOrders(e.target.value)} inputMode="numeric" placeholder="Blank = 1 ticket per order" className={`${inputCls} mt-1`} aria-label="Number of orders" />
        </label>
        <label className="block">
          <span className="text-xs tracking-[0.25em] uppercase text-[#8a7f66]">Costs ($)</span>
          <input value={costs} onChange={(e) => setCosts(e.target.value)} inputMode="decimal" placeholder="Venue, sound, staff" className={`${inputCls} mt-1`} aria-label="Costs in dollars" />
        </label>
      </div>

      <div className="mt-4 rounded-2xl border border-[#3a2f1a] bg-[#0e0b07] overflow-hidden">
        {rows.map(([label, cents, op], i) => {
          const highlight = i >= 4;
          return (
            <div
              key={label}
              className={`flex items-center justify-between px-5 py-3 ${i > 0 ? 'border-t border-[#241e12]' : ''} ${highlight ? 'bg-[#151007]' : ''}`}
            >
              <span className={`text-sm ${highlight ? 'text-[#e8d9b0] font-bold' : 'text-[#a89a78]'}`}>
                {op && <span className="text-[#5a5348] mr-2">{op}</span>}{label}
              </span>
              <span className={`tabular-nums ${i === rows.length - 1 ? 'text-[#ffd700] text-lg font-bold' : highlight ? 'text-[#e8d9b0]' : 'text-[#8a7f66]'}`}>
                {formatCents(cents)}
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-[#6a6050] leading-relaxed">
        This is an estimator built on the price you typed. Settled numbers — real card fees
        from Stripe and the final payout — arrive once the payment records are live.
        Estimates are never shown as settled.
      </p>
    </section>
  );
}
