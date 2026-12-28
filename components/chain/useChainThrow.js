// components/chain/useChainThrow.js — THE flaming-chain throw, shared.
// One throw hook any world can mount (Merlin, Dec 4, 2026: the chain
// is usable anywhere, once earned). The Rider's world, Hades, and Hell
// all throw through THIS hook — no world keeps its own copy of the
// throw.
//
// THE EARN GATE (Merlin, Dec 4 ~22:35): the chain is earned ONLY by
// defeating the Rider. This hook NEVER grants the item — it reads the
// backpack record and throws only when the flaming-chain item is
// already there (the victory grant lives in app/ghost-rider/page.jsx,
// the battle-won effect, and nowhere else). No item → no throw.
//
// PERMANENT + ENDLESS (Merlin, Dec 22, 2026 — supersedes the Dec 5
// charges law): firing spends NOTHING. No charge is decremented, no
// cooldown starts, the backpack record is not rewritten on a throw.
// Held is ready, every time. The chain extends whatever distance
// is needed up to 300 m, wraps the target exactly 3 turns,
// compresses tight and holds; on the pull the wrapped end burns
// (sparks + ash), the coil burns away, and the rest of the chain
// retracts back to the player. The pure shape/timing law is
// chainThrowPlan(distanceM) in lib/ghost-rider/chain.js; the payload
// carries { distanceM, plan } so <ChainFx> animates exactly that.
//
// THE FIRE + PULL SPLIT (Merlin, Dec 5 ~19:43): a throw is TWO acts.
//   FIRE (throwChain): the chain extends, wraps 3 turns, compresses
//     and HOLDS — coil only, no flame, no ash, no burn yet. The
//     wrapped enemy stays wrapped until the user pulls; the FIRE
//     orb becomes the PULL orb while wrapped.
//   PULL (pullChain): the wrapped end burns (sparks + ash), the
//     enemy is sent to the Lake of Fire AND turned to ash
//     SIMULTANEOUSLY — the burn's aftermath (onHits: the
//     incineration records, the NPC leaving the field) runs in the
//     SAME tick the burn phase starts — and the chain retracts
//     back to the player and is gone. Never stuck out.
//
// What the hook does on a fire, in order:
//   1. reads the chain item from the backpack record (local truth);
//   2. checks it is held (permanent/endless — that is the whole gate);
//   3. finds the NEAREST target in front of the walker inside the
//      chain's reach (300 m ±30°, lib/ghost-rider/chain.js) — one
//      chain, one enemy, always;
//   4. raises the wrap payload { from, to, targets, distanceM,
//      plan, atMs, phase: 'wrap' } for the shared <ChainFx> and
//      keeps the wrapped state until the pull — no auto-clear
//      while wrapped. Nothing is spent or written to the pack.
//
// What the hook does on a pull, in order:
//   1. refuses when nothing is wrapped ('nothing-wrapped');
//   2. raises the burn payload (the SAME payload, phase: 'burn',
//      fresh atMs) so the burn-tip sparks/ash and the retract
//      start NOW;
//   3. calls onHits(found, payload) IN THE SAME TICK — the send to
//      the Lake of Fire and the turn to ash land together;
//   4. clears the wrapped state, and the effect after the plan's
//      burn-tip + retract durations (plus a small margin).
//
// A world mounts it with three providers:
//   getPlayer() -> { x, z, yaw } (the walker's live position)
//   getFoes()   -> presence peers [{ x, z, id, label }] (may be [])
//   getDamned() -> the realm's NPCs [{ x, z, id, label }] (may be [])
// and an optional onHits(found, payload) for the aftermath.
// Returns { chainFx, wrapped, throwChain, pullChain } — throwChain
// resolves to { ok, reason, hits, distanceM, plan } and pullChain
// to { ok, reason, hits } so the caller can speak plainly about
// why a fire or a pull did not happen ('no-chain' | 'no-target' |
// 'no-player' | 'thrown' | 'nothing-wrapped' | 'pulled'). There is
// no 'cooldown' reason any more.

import { useCallback, useEffect, useRef, useState } from 'react';
import { getBackpackRecord } from '@/lib/backpack/store';
import {
  chainThrowPlan,
  chainUsable,
  findChainTargets,
  freeHandChainOrigin,
} from '@/lib/ghost-rider/chain';

/** Fallback burn-effect lifetime when a payload carries no plan. */
export const CHAIN_FX_MS = 3500;

export function useChainThrow({ getPlayer, getFoes, getDamned, onHits, getChainOrigin } = {}) {
  const [chainFx, setChainFx] = useState(null);
  const [wrapped, setWrapped] = useState(null);
  const timerRef = useRef(null);
  const wrappedRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const throwChain = useCallback(async () => {
    if (wrappedRef.current) return { ok: false, reason: 'already-wrapped', hits: wrappedRef.current.hits };
    // The earn gate: the item must already be in the pack (won from
    // the Rider). This hook never grants — no item, no throw.
    let item = null;
    try {
      item = (getBackpackRecord().items || []).find((e) => e.kind === 'flaming-chain') || null;
    } catch {
      item = null;
    }
    if (!item) return { ok: false, reason: 'no-chain', hits: [] };
    // Permanent + endless: held is ready. No charges, no cooldown.
    const check = chainUsable(item);
    if (!check.ok) return { ok: false, reason: check.reason, hits: [] };
    const p = typeof getPlayer === 'function' ? getPlayer() : null;
    if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') {
      return { ok: false, reason: 'no-player', hits: [] };
    }
    const foes = typeof getFoes === 'function' ? getFoes() : [];
    const damned = typeof getDamned === 'function' ? getDamned() : [];
    // One chain, one enemy: the nearest target in reach (300 m).
    const hits = findChainTargets(
      { x: p.x, z: p.z, yaw: p.yaw },
      foes,
      damned,
      1,
    );
    if (hits.length === 0) return { ok: false, reason: 'no-target', hits: [] };
    // NOTHING IS SPENT: no charge, no cooldown, no pack rewrite —
    // the chain is permanent and endless (Merlin, Dec 22).
    const now = Date.now();
    const first = hits[0];
    const distanceM = first.distanceM;
    const plan = chainThrowPlan(distanceM);
    // DEPLOY FROM THE FREE HAND (Merlin, Dec 28): primary stays
    // in the main (right) hand; the chain leaves the attached
    // free (left) hand/arm — never the chest/centre. A host
    // with the character model passes getChainOrigin (live
    // left-hand bone); otherwise the free-hand offset from the
    // walker stands. ChainFx re-reads its live getOrigin every
    // frame, so the line stays attached while wrapped.
    let origin = null;
    if (typeof getChainOrigin === 'function') {
      try { origin = getChainOrigin(); } catch { origin = null; }
    }
    if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z)) {
      origin = freeHandChainOrigin(p);
    }
    const payload = {
      from: {
        x: origin.x,
        y: Number.isFinite(origin.y) ? origin.y : 1.05,
        z: origin.z,
        side: 'L',
        originKind: 'free-hand',
      },
      to: { x: first.target.x, z: first.target.z },
      targets: hits.map((h) => ({ x: h.target.x, z: h.target.z })),
      distanceM,
      plan,
      atMs: now,
      phase: 'wrap',
    };
    // FIRE extends, wraps 3 turns, compresses and HOLDS: the coil
    // shows, nothing burns yet, and the payload does NOT auto-clear
    // — the pull ends the wrap.
    if (timerRef.current) clearTimeout(timerRef.current);
    const wrap = { hits, payload };
    wrappedRef.current = wrap;
    setWrapped(wrap);
    setChainFx(payload);
    return { ok: true, reason: 'thrown', hits, wrapped: true, distanceM, plan };
  }, [getPlayer, getFoes, getDamned, getChainOrigin]);

  const pullChain = useCallback(async () => {
    const wrap = wrappedRef.current;
    if (!wrap) return { ok: false, reason: 'nothing-wrapped', hits: [] };
    const now = Date.now();
    const burn = { ...wrap.payload, phase: 'burn', atMs: now };
    // SIMULTANEOUS: the burn phase starts and the aftermath runs in
    // the same tick — the send to the Lake of Fire and the turn to
    // ash land together, never one then the other. The wrapped end
    // burns (sparks + ash), the coil burns away, and the chain
    // retracts back to the player.
    wrappedRef.current = null;
    setWrapped(null);
    setChainFx(burn);
    if (typeof onHits === 'function') {
      try {
        await onHits(wrap.hits, burn);
      } catch {
        /* the aftermath is best-effort — the burn already happened */
      }
    }
    const plan = burn.plan;
    const fxMs = plan
      ? plan.burnTipMs + plan.retractMs + 400
      : CHAIN_FX_MS;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setChainFx(null), fxMs);
    return { ok: true, reason: 'pulled', hits: wrap.hits };
  }, [onHits]);

  return { chainFx, wrapped, throwChain, pullChain };
}
