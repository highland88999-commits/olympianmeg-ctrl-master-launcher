'use client';
// components/combat/useMedusaStatues.js — the shared statue
// path for EVERY realm the gaze can petrify (Merlin, Dec 28
// 2026: stone logic ALL realms, not just Skyscraper).
//
// One hook, keyed by realm:
//   const statues = useMedusaStatues('skyscraper', { getToken });
//   statues.list            standing + crumbling statues to render
//   statues.note            device-only label, or null
//   statues.record(rows)    after a gaze petrifies creatures
//   statues.tryCrumble({ x, z, heading, rangeM, profile })
//                           in the host's onFire BEFORE the
//                           living-foe strike: returns true
//                           only when a player's direct hit
//                           lands on a statue (pieces 3 s,
//                           then gone, server record written)
//
// Persistence is the shared account record
// (/api/medusa/creature-statues) with the honest labelled
// device fallback — see lib/combat/medusa-statues*.js.
// Render with <MedusaStatues statues={statues.list} /> or the
// host's own creature models keyed on creature_kind.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STATUE_CRUMBLE_MS, STATUE_NOTE_MS, directHitCrumblesStatue,
  parseStatueDeviceState,
  pickStatueDirectHit, serializeStatueDeviceState, statueDeviceStorageKey,
} from '@/lib/combat/medusa-statues';
import {
  crumbleCreatureStatue, loadCreatureStatues, recordCreatureStatues,
} from '@/lib/combat/medusa-statues-client';

export function useMedusaStatues(realm, { getToken } = {}) {
  const [list, setList] = useState([]);
  const [note, setNote] = useState(null);
  const listRef = useRef(list);
  listRef.current = list;
  const deviceRef = useRef({ statues: [], crumbledIds: [] });
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;
  const timersRef = useRef([]);
  const noteTimerRef = useRef(null);

  // The device-only label is a notice, not a wall (Merlin,
  // Dec 28 evening: it sat covering the realm): show it,
  // then clear it. A fresh note restarts the clock.
  const showNote = useCallback((next) => {
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    setNote(next || null);
    if (next) {
      noteTimerRef.current = setTimeout(() => setNote(null), STATUE_NOTE_MS);
    }
  }, []);

  const persistDevice = useCallback((device) => {
    deviceRef.current = device;
    try {
      localStorage.setItem(
        statueDeviceStorageKey(realm), serializeStatueDeviceState(device));
    } catch { /* device copy optional */ }
  }, [realm]);

  // Load the realm's standing statues on entry.
  useEffect(() => {
    if (!realm) return undefined; // host-wired statues
    let cancelled = false;
    let device = { statues: [], crumbledIds: [] };
    try {
      device = parseStatueDeviceState(
        localStorage.getItem(statueDeviceStorageKey(realm)));
    } catch { /* device copy optional */ }
    deviceRef.current = device;
    loadCreatureStatues({
      realm, getToken: () => tokenRef.current && tokenRef.current(), device,
    }).then((result) => {
      if (result.device) persistDevice(result.device);
      if (cancelled) return;
      if (result.note && result.statues.length) showNote(result.note);
      setList((prev) => {
        const known = new Set(prev.map((s) => s.id));
        const standing = result.statues.filter((s) => !known.has(s.id));
        return standing.length ? [...prev, ...standing] : prev;
      });
    }).catch(() => { /* statues load next entry */ });
    return () => { cancelled = true; };
  }, [realm, showNote, persistDevice]);

  useEffect(() => () => {
    for (const t of timersRef.current) clearTimeout(t);
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
  }, []);

  // Record one gaze's new statues; they join the render list
  // with their server (or device) ids.
  const record = useCallback(async (rows) => {
    const result = await recordCreatureStatues({
      realm, statues: rows,
      getToken: () => tokenRef.current && tokenRef.current(),
      device: deviceRef.current,
    }).catch(() => null);
    if (!result) return null;
    if (result.device) persistDevice(result.device);
    showNote(result.note);
    if (result.statues.length) {
      setList((prev) => {
        const known = new Set(prev.map((s) => s.id));
        return [...prev, ...result.statues.filter((s) => !known.has(s.id))];
      });
    }
    return result;
  }, [realm, persistDevice, showNote]);

  // The direct-hit crumble. Call in onFire with the attack's
  // own geometry; true means the hit landed on a statue and
  // the host must not also strike a living foe with it.
  // livingDist: distance of the living foe this attack would
  // hit, when the host already picked one — a statue behind
  // that foe is not the direct hit.
  const tryCrumble = useCallback(({
    x, z, heading, rangeM, profile = {}, livingDist = null,
  } = {}) => {
    const pick = pickStatueDirectHit(listRef.current, {
      x, z, heading, rangeM,
    });
    if (!pick) return false;
    if (livingDist != null && pick.dist >= livingDist) return false;
    if (!directHitCrumblesStatue({
      hit: true, direct: true,
      aoe: profile.aoe, splash: profile.splash, attackerKind: 'player',
    })) return false;
    const target = pick.statue;
    const crumblingAtMs = Date.now();
    setList((prev) => prev.map((s) => (s.id === target.id
      ? { ...s, crumblingAtMs } : s)));
    const timer = setTimeout(() => {
      setList((prev) => prev.filter((s) => s.id !== target.id));
    }, STATUE_CRUMBLE_MS);
    timersRef.current.push(timer);
    crumbleCreatureStatue({
      id: target.id,
      getToken: () => tokenRef.current && tokenRef.current(),
      device: deviceRef.current,
    }).then((crumbled) => {
      if (crumbled.device) persistDevice(crumbled.device);
      if (crumbled.note) showNote(crumbled.note);
    }).catch(() => { /* tombstone next entry */ });
    return true;
  }, [persistDevice, showNote]);

  return { list, note, record, tryCrumble };
}
