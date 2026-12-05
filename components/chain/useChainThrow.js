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
// What the hook does on a throw, in order:
//   1. reads the chain item from the backpack record (local truth);
//   2. checks it is usable (charges left, or the hour's cooldown over);
//   3. finds the nearest targets in front of the walker inside the
//      chain's reach (20 m ±30°, lib/ghost-rider/chain.js);
//   4. spends one charge (the pack entry is replaced with the
//      useChain result — 3 uses, then the one-hour cooldown);
//   5. raises the throw payload { from, to, targets, atMs } for the
//      shared <ChainFx> to render, and clears it after CHAIN_FX_MS;
//   6. calls onHits(found, payload) for the realm's own aftermath
//      (burning NPCs, incineration records, notices) — the hook owns
//      the throw, the realm owns what a burn means there.
//
// A world mounts it with four providers:
//   getPlayer() -> { x, z, yaw } (the walker's live position)
//   getFoes()   -> presence peers [{ x, z, id, label }] (may be [])
//   getDamned() -> the realm's NPCs [{ x, z, id, label }] (may be [])
//   getLevel()  -> the chain's upgrade level (0 = 1 chain per throw)
// and an optional onHits(found, payload) for the aftermath.
// Returns { chainFx, throwChain } — throwChain resolves to
// { ok, reason, hits, cooldownRemainingMs } so the caller can speak
// plainly about why a throw did not happen ('no-chain' | 'cooldown'
// | 'no-target' | 'no-player' | 'thrown').

import { useCallback, useEffect, useRef, useState } from 'react';
import { getBackpackRecord, updateBackpack } from '@/lib/backpack/store';
import {
  chainsPerThrow,
  chainUsable,
  findChainTargets,
  refreshChain,
  useChain,
} from '@/lib/ghost-rider/chain';

/** The chain effect runs ~3.4 s in the scene; the payload clears then. */
export const CHAIN_FX_MS = 3500;

export function useChainThrow({ getPlayer, getFoes, getDamned, getLevel, onHits } = {}) {
  const [chainFx, setChainFx] = useState(null);
  const timerRef = useRef(null);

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
    const level = typeof getLevel === 'function' ? getLevel() : 0;
    const hits = findChainTargets(
      { x: p.x, z: p.z, yaw: p.yaw },
      foes,
      damned,
      chainsPerThrow(level),
    );
    if (hits.length === 0) return { ok: false, reason: 'no-target', hits: [] };
    // Spend the charge: the pack entry is replaced with the useChain
    // result — the same shape as every other backpack update.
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
    };
    setChainFx(payload);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setChainFx(null), CHAIN_FX_MS);
    if (typeof onHits === 'function') {
      try {
        await onHits(hits, payload);
      } catch {
        /* the aftermath is best-effort — the throw already happened */
      }
    }
    return { ok: true, reason: 'thrown', hits };
  }, [getPlayer, getFoes, getDamned, getLevel, onHits]);

  return { chainFx, throwChain };
}
