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
// THE FIRE + PULL SPLIT (Merlin, Dec 5 ~19:43): a throw is TWO acts.
//   FIRE (throwChain): the chain flies, wraps around the enemy, and
//     HOLDS — coil only, no flame, no ash, no burn yet. One fire
//     spends ONE charge (10 charges an hour; the 11th fire in the
//     hour is refused). The wrapped enemy stays wrapped until the
//     user pulls; the FIRE orb becomes the PULL orb while wrapped.
//   PULL (pullChain): the wrapped enemy is sent to the Lake of Fire
//     AND turned to ash SIMULTANEOUSLY — the burn's aftermath
//     (onHits: the incineration records, the NPC leaving the field)
//     runs in the SAME tick the flame/ash burn phase starts, never
//     one then the other. The pull itself is free: it finishes the
//     fire that already spent its charge.
//
// What the hook does on a fire, in order:
//   1. reads the chain item from the backpack record (local truth);
//   2. checks it is usable (charges left, or the hour's cooldown over);
//   3. finds the NEAREST target in front of the walker inside the
//      chain's reach (20 m ±30°, lib/ghost-rider/chain.js) — one
//      chain, one enemy, always;
//   4. spends one charge (the pack entry is replaced with the
//      useChain result — 10 charges an hour, then the one-hour
//      cooldown);
//   5. raises the wrap payload { from, to, targets, atMs, phase:
//      'wrap' } for the shared <ChainFx> to render, and keeps the
//      wrapped state until the pull — no auto-clear while wrapped.
//
// What the hook does on a pull, in order:
//   1. refuses when nothing is wrapped ('nothing-wrapped');
//   2. raises the burn payload (the SAME payload, phase: 'burn',
//      fresh atMs) so the flame shell and the ash start NOW;
//   3. calls onHits(found, payload) IN THE SAME TICK — the send to
//      the Lake of Fire and the turn to ash land together;
//   4. clears the wrapped state and the effect after CHAIN_FX_MS.
//
// A world mounts it with three providers:
//   getPlayer() -> { x, z, yaw } (the walker's live position)
//   getFoes()   -> presence peers [{ x, z, id, label }] (may be [])
//   getDamned() -> the realm's NPCs [{ x, z, id, label }] (may be [])
// and an optional onHits(found, payload) for the aftermath.
// Returns { chainFx, wrapped, throwChain, pullChain } — throwChain
// resolves to { ok, reason, hits, cooldownRemainingMs } and
// pullChain to { ok, reason, hits } so the caller can speak plainly
// about why a fire or a pull did not happen ('no-chain' |
// 'cooldown' | 'no-target' | 'no-player' | 'thrown' |
// 'nothing-wrapped' | 'pulled').

import { useCallback, useEffect, useRef, useState } from 'react';
import { getBackpackRecord, updateBackpack } from '@/lib/backpack/store';
import {
  chainUsable,
  findChainTargets,
  refreshChain,
  useChain,
} from '@/lib/ghost-rider/chain';

/** The burn effect runs ~3.4 s in the scene; the payload clears then. */
export const CHAIN_FX_MS = 3500;

export function useChainThrow({ getPlayer, getFoes, getDamned, onHits } = {}) {
  const [chainFx, setChainFx] = useState(null);
  const [wrapped, setWrapped] = useState(null);
  const timerRef = useRef(null);
  const wrappedRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const throwChain = useCallback(async () => {
    // The earn gate: the item must already be in the pack (won from
    // the Rider). This hook never grants — no item, no throw.
    let item = null;
    try {
      item = (getBackpackRecord().items || []).find((e) => e.kind === 'flaming-chain') || null;
    } catch {
      item = null;
    }
    if (!item) return { ok: false, reason: 'no-chain', hits: [] };
    const now = Date.now();
    const check = chainUsable(refreshChain(item, now), now);
    if (!check.ok) {
      return {
        ok: false,
        reason: check.reason,
        hits: [],
        cooldownRemainingMs: check.cooldownRemainingMs || 0,
      };
    }
    const p = typeof getPlayer === 'function' ? getPlayer() : null;
    if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') {
      return { ok: false, reason: 'no-player', hits: [] };
    }
    const foes = typeof getFoes === 'function' ? getFoes() : [];
    const damned = typeof getDamned === 'function' ? getDamned() : [];
    // One chain, one enemy: the nearest target in reach.
    const hits = findChainTargets(
      { x: p.x, z: p.z, yaw: p.yaw },
      foes,
      damned,
      1,
    );
    if (hits.length === 0) return { ok: false, reason: 'no-target', hits: [] };
    // Spend the charge: the pack entry is replaced with the useChain
    // result — the same shape as every other backpack update. The
    // pull that follows is free; it finishes this fire.
    const spent = useChain(item, now);
    try {
      updateBackpack((r) => ({
        ...r,
        items: (r.items || []).map((e) => (e.uid === item.uid ? spent : e)),
      }));
    } catch {
      /* pack unavailable — the throw still happens */
    }
    const first = hits[0];
    const payload = {
      from: { x: p.x, z: p.z },
      to: { x: first.target.x, z: first.target.z },
      targets: hits.map((h) => ({ x: h.target.x, z: h.target.z })),
      atMs: now,
      phase: 'wrap',
    };
    // FIRE wraps and HOLDS: the coil shows, nothing burns yet, and
    // the payload does NOT auto-clear — the pull ends the wrap.
    if (timerRef.current) clearTimeout(timerRef.current);
    const wrap = { hits, payload };
    wrappedRef.current = wrap;
    setWrapped(wrap);
    setChainFx(payload);
    return { ok: true, reason: 'thrown', hits, wrapped: true };
  }, [getPlayer, getFoes, getDamned]);

  const pullChain = useCallback(async () => {
    const wrap = wrappedRef.current;
    if (!wrap) return { ok: false, reason: 'nothing-wrapped', hits: [] };
    const now = Date.now();
    const burn = { ...wrap.payload, phase: 'burn', atMs: now };
    // SIMULTANEOUS: the burn phase starts and the aftermath runs in
    // the same tick — the send to the Lake of Fire and the turn to
    // ash land together, never one then the other.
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
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setChainFx(null), CHAIN_FX_MS);
    return { ok: true, reason: 'pulled', hits: wrap.hits };
  }, [onHits]);

  return { chainFx, wrapped, throwChain, pullChain };
}
