'use client';

// components/blade-runner/MemoryVaultPanel.jsx — THE MEMORY VAULT panel
// (Merlin, Dec 8, 2026). The DOM side of Ana Stelline's lab: the memory
// maker (creation orb station), the glass cabinets (take a copy),
// the terminal viewport (slot a copy and watch it), and the
// notifications ("who took a copy of my memory"). The 3D room
// (cabinets, orbs, forming orb, terminal glow) lives in
// app/blade-runner/world3d.js VaultRoom; this panel is the hands.
//
// COPY LOGIC (Merlin, Dec 8): taking an orb takes a COPY — the original
// stays in its indent, always. A copy is what the taker carries (it
// lands in the backpack as kind 'memory-orb'), slots, and views.
// Disclaimers show on creation and on taking a copy; each closes with
// a plain circle orb. PIN-protected orbs need the PIN to copy — and
// again on every slot (taking the copy out locks it again).
//
// When the Vault data layer is not live yet (the SQL has not run),
// the panel shows its honest pending state — no fake orbs, no maker.

import { useEffect, useRef, useState } from 'react';
import OrbButton from '@/components/world/OrbButton';
import { addMemoryOrbItem } from '@/lib/backpack/backpack';
import { updateBackpack } from '@/lib/backpack/store';
import {
  COPY_DISCLAIMER_CREATION,
  COPY_DISCLAIMER_TAKE,
  VAULT_MAX_BYTES,
  VAULT_PENDING_MESSAGE,
  copyAllowed,
  formatVaultDate,
  memoryTypeForMime,
  requestVaultUpload,
  confirmVaultUpload,
  deleteVaultOrb,
  moveVaultOrb,
  setVaultPin,
  slotVaultCopy,
  takeVaultCopy,
  uploadVaultFile,
  vaultAddresses,
  vaultAddressKey,
  vaultAddressLabel,
  vaultCapLabel,
  vaultCopyItemFor,
  vaultOrbLabel,
} from '@/lib/blade-runner/memory-vault';

const GOLD = '#d4af37';

function Notice({ text, onClose }) {
  return (
    <div
      className="rounded-xl border p-3 text-sm"
      style={{ borderColor: GOLD, background: 'rgba(212,175,55,0.10)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-amber-100">{text}</p>
        <OrbButton size={34} ariaLabel="Close this notice" title="Close" onClick={onClose} accent={GOLD}>
          ✕
        </OrbButton>
      </div>
    </div>
  );
}

function MediaView({ slotted }) {
  const [text, setText] = useState(null);
  const [textError, setTextError] = useState('');
  useEffect(() => {
    if (!slotted || slotted.memoryType !== 'text') { setText(null); setTextError(''); return undefined; }
    let cancelled = false;
    fetch(slotted.url)
      .then((r) => { if (!r.ok) throw new Error(`Could not open the text (${r.status}).`); return r.text(); })
      .then((t) => { if (!cancelled) setText(t); })
      .catch((e) => { if (!cancelled) setTextError(e.message || 'Could not open the text.'); });
    return () => { cancelled = true; };
  }, [slotted]);
  if (!slotted) return null;
  if (slotted.memoryType === 'video') {
    return <video key={slotted.url} src={slotted.url} controls autoPlay playsInline className="max-h-full w-full rounded-lg bg-black" />;
  }
  if (slotted.memoryType === 'photo') {
    return <img key={slotted.url} src={slotted.url} alt={slotted.title} className="max-h-full w-full rounded-lg object-contain" />;
  }
  if (slotted.memoryType === 'audio') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center">
        <div className="text-4xl">♪</div>
        <p className="text-sm text-stone-200">{slotted.title}</p>
        <audio key={slotted.url} src={slotted.url} controls autoPlay className="w-full" />
      </div>
    );
  }
  if (textError) return <p className="p-4 text-sm text-red-300">{textError}</p>;
  if (text === null) return <p className="p-4 text-sm text-stone-300">Opening the memory…</p>;
  return <pre className="max-h-full overflow-y-auto whitespace-pre-wrap p-4 font-sans text-sm text-stone-100">{text}</pre>;
}

export default function MemoryVaultPanel({
  orbs,
  copies,
  notifications,
  pending,
  forming,
  slotted,
  getToken,
  onFormingChange,
  onSlotChange,
  onRefresh,
  onOpenChange = null,
}) {
  const [open, setOpen] = useState(true);
  // The page stands its mode/FIRE orbs down while the panel owns
  // the screen (Dec 15, 2026 — the panel covered them).
  useEffect(() => {
    if (typeof onOpenChange === 'function') onOpenChange(open);
  }, [open, onOpenChange]);
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [file, setFile] = useState(null);
  const [isPublic, setIsPublic] = useState(true);
  const [pin, setPin] = useState('');
  const [address, setAddress] = useState(null);
  const [making, setMaking] = useState(false);
  const [makerError, setMakerError] = useState('');
  const [creationNotice, setCreationNotice] = useState(false);
  const [copyNotice, setCopyNotice] = useState(false);
  const [copyingId, setCopyingId] = useState(null);
  const [copyPin, setCopyPin] = useState('');
  const [copyError, setCopyError] = useState('');
  const [slottingId, setSlottingId] = useState(null);
  const [slotPin, setSlotPin] = useState('');
  const [slotError, setSlotError] = useState('');
  const [moveFor, setMoveFor] = useState(null);
  const [moveTarget, setMoveTarget] = useState('');
  const [pinFor, setPinFor] = useState(null);
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState('');
  const [deleteArmed, setDeleteArmed] = useState(null);
  const [busy, setBusy] = useState('');
  const viewportRef = useRef(null);

  const occupied = new Map();
  for (const orb of orbs || []) {
    if (orb && orb.status === 'ready') occupied.set(vaultAddressKey(orb.cabinet, orb.shelf, orb.indent), orb);
  }
  const freeAddresses = vaultAddresses().filter((a) => !occupied.has(vaultAddressKey(a.cabinet, a.shelf, a.indent)));
  const picked = address || freeAddresses[0] || null;

  async function tokenOrNull() {
    try {
      return await getToken();
    } catch {
      return null;
    }
  }

  async function makeMemory() {
    setMakerError('');
    setCreationNotice(false);
    if (!title.trim()) { setMakerError('Give the memory a name first.'); return; }
    if (!creator.trim()) { setMakerError('Give the creator name first.'); return; }
    if (!file) { setMakerError('Pick a memory file first.'); return; }
    const type = memoryTypeForMime(file.type);
    if (!type) { setMakerError('That file is not a video, photo, text, or audio memory.'); return; }
    if (file.size > VAULT_MAX_BYTES[type]) { setMakerError(`That file is over the ${vaultCapLabel(VAULT_MAX_BYTES[type])} limit for ${type}.`); return; }
    if (!isPublic && !/^[0-9]{4,8}$/.test(pin)) { setMakerError('A private orb needs a 4–8 digit PIN.'); return; }
    if (!picked) { setMakerError('No indent is free — every cabinet is full.'); return; }
    const token = await tokenOrNull();
    if (!token) { setMakerError('Sign in to make a memory.'); return; }
    setMaking(true);
    try {
      onFormingChange({ progress: 0, title: title.trim() });
      const started = await requestVaultUpload(token, {
        title: title.trim(),
        creatorName: creator.trim(),
        memoryType: type,
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
        isPublic,
        pin: isPublic ? undefined : pin,
        cabinet: picked.cabinet,
        shelf: picked.shelf,
        indent: picked.indent,
      });
      if (!started.ok) {
        if (started.unavailable) setMakerError(VAULT_PENDING_MESSAGE);
        else setMakerError(started.error || 'Could not start the memory.');
        onFormingChange(null);
        return;
      }
      let lastTick = 0;
      await uploadVaultFile(started.uploadUrl, file, (p) => {
        const now = Date.now();
        if (now - lastTick < 250 && p < 1) return;
        lastTick = now;
        onFormingChange({ progress: p, title: title.trim() });
      });
      const confirmed = await confirmVaultUpload(token, started.orb.id);
      onFormingChange(null);
      if (!confirmed.ok) {
        setMakerError(confirmed.error || 'The upload finished but the orb could not be confirmed — try again.');
        return;
      }
      setTitle('');
      setCreator('');
      setFile(null);
      setPin('');
      setAddress(null);
      setCreationNotice(true);
      onRefresh();
    } catch (e) {
      onFormingChange(null);
      setMakerError(e.message || 'The upload failed — check the connection and try again.');
    } finally {
      setMaking(false);
    }
  }

  async function takeCopy(orb) {
    setCopyError('');
    setCopyNotice(false);
    const token = await tokenOrNull();
    if (!token) { setCopyError('Sign in to take a copy.'); return; }
    setCopyingId(orb.id);
    try {
      const res = await takeVaultCopy(token, orb.id, copyPin || undefined);
      if (!res.ok) { setCopyError(res.error || 'Could not take a copy.'); return; }
      const item = vaultCopyItemFor(res.orb || orb);
      if (item) updateBackpack((r) => addMemoryOrbItem(r, item));
      setCopyPin('');
      setCopyNotice(true);
      onRefresh();
    } finally {
      setCopyingId(null);
    }
  }

  async function slotCopy(copy) {
    setSlotError('');
    const token = await tokenOrNull();
    if (!token) { setSlotError('Sign in to view a memory.'); return; }
    const orb = copy.orb;
    if (!orb) { setSlotError('That copy has no memory attached.'); return; }
    setSlottingId(copy.id);
    try {
      const res = await slotVaultCopy(token, orb.id, slotPin || undefined);
      if (!res.ok) { setSlotError(res.error || 'Could not open the memory.'); return; }
      setSlotPin('');
      onSlotChange({ url: res.url, memoryType: res.memoryType, title: res.title, orbId: orb.id });
    } finally {
      setSlottingId(null);
    }
  }

  function takeOut() {
    onSlotChange(null);
  }

  function fullscreenViewport() {
    const el = viewportRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else el.requestFullscreen().catch(() => {});
  }

  async function moveOrb(orb) {
    if (!moveTarget) return;
    const [cabinet, shelf, indent] = moveTarget.split(':').map(Number);
    const token = await tokenOrNull();
    if (!token) return;
    setBusy(`move-${orb.id}`);
    try {
      const res = await moveVaultOrb(token, orb.id, cabinet, shelf, indent);
      if (!res.ok) { setCopyError(res.error || 'Could not move the orb.'); return; }
      setMoveFor(null);
      setMoveTarget('');
      onRefresh();
    } finally {
      setBusy('');
    }
  }

  async function savePin(orb, remove) {
    setPinError('');
    if (!remove && !/^[0-9]{4,8}$/.test(pinValue)) { setPinError('A PIN is 4–8 digits.'); return; }
    const token = await tokenOrNull();
    if (!token) return;
    setBusy(`pin-${orb.id}`);
    try {
      const res = await setVaultPin(token, orb.id, remove ? null : pinValue);
      if (!res.ok) { setPinError(res.error || 'Could not change the PIN.'); return; }
      setPinFor(null);
      setPinValue('');
      onRefresh();
    } finally {
      setBusy('');
    }
  }

  async function deleteOrb(orb) {
    const token = await tokenOrNull();
    if (!token) return;
    setBusy(`delete-${orb.id}`);
    try {
      const res = await deleteVaultOrb(token, orb.id);
      if (!res.ok) { setCopyError(res.error || 'Could not delete the orb.'); return; }
      setDeleteArmed(null);
      onRefresh();
    } finally {
      setBusy('');
    }
  }

  if (!open) {
    return (
      <div className="pointer-events-auto absolute bottom-24 right-3 z-40">
        <OrbButton size={64} ariaLabel="Open the Memory Vault" title="Memory Vault" onClick={() => setOpen(true)} accent={GOLD}>
          VAULT
        </OrbButton>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto absolute bottom-3 right-3 top-16 z-40 w-[min(430px,92vw)] overflow-y-auto rounded-2xl border p-4"
      style={{ borderColor: 'rgba(212,175,55,0.5)', background: 'rgba(8,10,18,0.96)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold tracking-[0.2em] text-amber-100">ANA STELLINE&rsquo;S LAB</h2>
          <p className="text-xs text-stone-300">The Memory Vault — maker, cabinets, terminal.</p>
        </div>
        <OrbButton size={40} ariaLabel="Close the Memory Vault panel" title="Close" onClick={() => setOpen(false)} accent={GOLD}>
          ✕
        </OrbButton>
      </div>

      {pending ? (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
          {VAULT_PENDING_MESSAGE}
        </div>
      ) : (
        <>
          {creationNotice && (
            <div className="mt-4"><Notice text={COPY_DISCLAIMER_CREATION} onClose={() => setCreationNotice(false)} /></div>
          )}
          {copyNotice && (
            <div className="mt-4"><Notice text={COPY_DISCLAIMER_TAKE} onClose={() => setCopyNotice(false)} /></div>
          )}

          {/* THE MEMORY MAKER */}
          <section className="mt-4">
            <h3 className="text-sm font-bold text-amber-100">The memory maker</h3>
            <p className="mt-1 text-xs text-stone-300">Upload a memory and a new orb is made. While it uploads the orb forms — it cannot be picked up until it is fully rendered.</p>
            <label className="mt-3 block text-xs text-stone-300">
              Memory name
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder="e.g. First rain on the plaza" className="mt-1 w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white" />
            </label>
            <label className="mt-2 block text-xs text-stone-300">
              Creator name
              <input value={creator} onChange={(e) => setCreator(e.target.value)} maxLength={60} placeholder="Who made this memory?" className="mt-1 w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white" />
            </label>
            <label className="mt-2 block text-xs text-stone-300">
              Memory file (video, photo, text, or audio)
              <input type="file" accept="video/*,image/*,audio/*,.txt,.md,.pdf" onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} className="mt-1 w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white" />
            </label>
            {file && (
              <p className="mt-1 text-xs text-stone-300">{file.name} — {memoryTypeForMime(file.type) || 'unsupported type'}{memoryTypeForMime(file.type) ? ` (limit ${vaultCapLabel(VAULT_MAX_BYTES[memoryTypeForMime(file.type)])})` : ''}</p>
            )}
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setIsPublic(true)} className="rounded-full border px-3 py-1 text-xs font-bold" style={isPublic ? { borderColor: GOLD, color: GOLD, background: 'rgba(212,175,55,0.12)' } : { borderColor: 'rgba(255,255,255,0.25)', color: '#d6d3d1' }}>Public — anyone can copy</button>
              <button type="button" onClick={() => setIsPublic(false)} className="rounded-full border px-3 py-1 text-xs font-bold" style={!isPublic ? { borderColor: GOLD, color: GOLD, background: 'rgba(212,175,55,0.12)' } : { borderColor: 'rgba(255,255,255,0.25)', color: '#d6d3d1' }}>Private — PIN to copy</button>
            </div>
            {!isPublic && (
              <label className="mt-2 block text-xs text-stone-300">
                PIN (4–8 digits, set at add time)
                <input value={pin} onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))} inputMode="numeric" placeholder="e.g. 4821" className="mt-1 w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white" />
              </label>
            )}
            <label className="mt-2 block text-xs text-stone-300">
              Store it in
              <select value={picked ? vaultAddressKey(picked.cabinet, picked.shelf, picked.indent) : ''} onChange={(e) => { const [c, s, i] = e.target.value.split(':').map(Number); setAddress({ cabinet: c, shelf: s, indent: i }); }} className="mt-1 w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white">
                {freeAddresses.map((a) => (
                  <option key={vaultAddressKey(a.cabinet, a.shelf, a.indent)} value={vaultAddressKey(a.cabinet, a.shelf, a.indent)}>{vaultAddressLabel(a.cabinet, a.shelf, a.indent)}</option>
                ))}
                {freeAddresses.length === 0 && <option value="">No indent is free</option>}
              </select>
            </label>
            {forming && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-amber-500/40 bg-black/40 p-3">
                <div
                  className="shrink-0 rounded-full border-2"
                  style={{
                    width: 44, height: 44, borderColor: GOLD,
                    opacity: 0.25 + 0.75 * forming.progress,
                    background: 'radial-gradient(circle, rgba(212,175,55,0.85) 0%, rgba(147,51,234,0.5) 45%, transparent 70%)',
                    transform: `scale(${0.6 + 0.4 * forming.progress})`,
                  }}
                />
                <p className="text-xs text-amber-100">Forming “{forming.title}”… {Math.round(forming.progress * 100)}% — it cannot be picked up until it is fully rendered.</p>
              </div>
            )}
            {makerError && <p className="mt-2 text-xs text-red-300">{makerError}</p>}
            <button type="button" onClick={makeMemory} disabled={making} className="mt-3 w-full rounded-full border px-4 py-2 text-sm font-bold disabled:opacity-50" style={{ borderColor: GOLD, color: GOLD, background: 'rgba(212,175,55,0.08)' }}>
              {making ? 'Forming the orb…' : 'Make this memory'}
            </button>
          </section>

          {/* THE GLASS CABINETS */}
          <section className="mt-5">
            <h3 className="text-sm font-bold text-amber-100">The glass cabinets</h3>
            <p className="mt-1 text-xs text-stone-300">Taking an orb takes a copy — the original stays in its indent, always. {(orbs || []).filter((o) => o.status === 'ready').length} of 24 indents hold a memory.</p>
            {copyError && <p className="mt-2 text-xs text-red-300">{copyError}</p>}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {vaultAddresses().map((a) => {
                const orb = occupied.get(vaultAddressKey(a.cabinet, a.shelf, a.indent));
                if (!orb) {
                  return (
                    <div key={vaultAddressKey(a.cabinet, a.shelf, a.indent)} className="rounded-xl border border-white/10 bg-black/30 p-2">
                      <p className="text-[11px] font-bold text-stone-400">{vaultAddressLabel(a.cabinet, a.shelf, a.indent)}</p>
                      <p className="text-xs text-stone-500">Empty indent</p>
                    </div>
                  );
                }
                const label = vaultOrbLabel(orb);
                const allowed = copyAllowed(orb, { isOwner: orb.mine, pinVerified: false });
                const needsPin = !allowed.ok && allowed.error === 'pin-required';
                return (
                  <div key={orb.id} className="rounded-xl border border-white/10 bg-black/30 p-2">
                    <p className="text-xs font-bold text-amber-100">{label.title}</p>
                    {label.byline && <p className="text-[11px] text-stone-300">{label.byline}</p>}
                    <p className="text-[11px] text-stone-400">{vaultAddressLabel(orb.cabinet, orb.shelf, orb.indent)}{orb.pinProtected ? ' · PIN protected' : ''}{orb.mine ? ' · yours' : ''}</p>
                    {needsPin ? (
                      <div className="mt-2 flex gap-1">
                        <input value={copyingId === orb.id ? copyPin : ''} onChange={(e) => { setCopyingId(orb.id); setCopyPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 8)); }} inputMode="numeric" placeholder="PIN" className="w-16 rounded-lg border border-white/20 bg-black/40 px-2 py-1 text-xs text-white" />
                        <button type="button" onClick={() => takeCopy(orb)} className="rounded-full border px-2 py-1 text-[11px] font-bold" style={{ borderColor: GOLD, color: GOLD }}>Copy with PIN</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => takeCopy(orb)} disabled={copyingId === orb.id} className="mt-2 rounded-full border px-3 py-1 text-[11px] font-bold disabled:opacity-50" style={{ borderColor: GOLD, color: GOLD }}>
                        {copyingId === orb.id ? 'Copying…' : 'Take a copy'}
                      </button>
                    )}
                    {orb.mine && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        <button type="button" onClick={() => { setMoveFor(moveFor === orb.id ? null : orb.id); setMoveTarget(''); }} className="rounded-full border border-white/20 px-2 py-1 text-[11px] text-stone-300">Move</button>
                        <button type="button" onClick={() => { setPinFor(pinFor === orb.id ? null : orb.id); setPinValue(''); setPinError(''); }} className="rounded-full border border-white/20 px-2 py-1 text-[11px] text-stone-300">{orb.pinProtected ? 'Change PIN' : 'Set PIN'}</button>
                        <button type="button" onClick={() => { if (deleteArmed === orb.id) deleteOrb(orb); else setDeleteArmed(orb.id); }} disabled={busy === `delete-${orb.id}`} className="rounded-full border border-red-400/50 px-2 py-1 text-[11px] text-red-300 disabled:opacity-50">{deleteArmed === orb.id ? 'Sure? Tap again' : 'Delete'}</button>
                      </div>
                    )}
                    {moveFor === orb.id && (
                      <div className="mt-2">
                        <select value={moveTarget} onChange={(e) => setMoveTarget(e.target.value)} className="w-full rounded-lg border border-white/20 bg-black/40 px-2 py-1 text-xs text-white">
                          <option value="">Pick a new indent…</option>
                          {freeAddresses.map((a) => (
                            <option key={vaultAddressKey(a.cabinet, a.shelf, a.indent)} value={vaultAddressKey(a.cabinet, a.shelf, a.indent)}>{vaultAddressLabel(a.cabinet, a.shelf, a.indent)}</option>
                          ))}
                        </select>
                        <button type="button" onClick={() => moveOrb(orb)} disabled={!moveTarget || busy === `move-${orb.id}`} className="mt-1 w-full rounded-full border px-2 py-1 text-[11px] font-bold disabled:opacity-50" style={{ borderColor: GOLD, color: GOLD }}>Move it here</button>
                      </div>
                    )}
                    {pinFor === orb.id && (
                      <div className="mt-2">
                        <div className="flex gap-1">
                          <input value={pinValue} onChange={(e) => setPinValue(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))} inputMode="numeric" placeholder="4–8 digits" className="w-24 rounded-lg border border-white/20 bg-black/40 px-2 py-1 text-xs text-white" />
                          <button type="button" onClick={() => savePin(orb, false)} disabled={busy === `pin-${orb.id}`} className="rounded-full border px-2 py-1 text-[11px] font-bold disabled:opacity-50" style={{ borderColor: GOLD, color: GOLD }}>Save PIN</button>
                        </div>
                        {orb.pinProtected && (
                          <button type="button" onClick={() => savePin(orb, true)} disabled={busy === `pin-${orb.id}`} className="mt-1 rounded-full border border-white/20 px-2 py-1 text-[11px] text-stone-300 disabled:opacity-50">Remove PIN (becomes public)</button>
                        )}
                        {pinError && <p className="mt-1 text-[11px] text-red-300">{pinError}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* THE TERMINAL */}
          <section className="mt-5">
            <h3 className="text-sm font-bold text-amber-100">The terminal</h3>
            <p className="mt-1 text-xs text-stone-300">Slot a copy you carry and the memory plays on the viewport. Take it out to stop — a private copy locks again.</p>
            {slotError && <p className="mt-2 text-xs text-red-300">{slotError}</p>}
            {(copies || []).length === 0 && (
              <p className="mt-2 text-xs text-stone-400">You hold no copies yet — take a copy from a cabinet first.</p>
            )}
            <div className="mt-2 flex flex-col gap-2">
              {(copies || []).map((copy) => {
                const orb = copy.orb;
                if (!orb) return null;
                const label = vaultOrbLabel(orb);
                const needsPin = orb.pinProtected && !orb.mine;
                const isSlotted = slotted && slotted.orbId === orb.id;
                return (
                  <div key={copy.id} className="rounded-xl border border-white/10 bg-black/30 p-2">
                    <p className="text-xs font-bold text-amber-100">{label.title}</p>
                    {label.byline && <p className="text-[11px] text-stone-300">{label.byline}</p>}
                    {isSlotted ? (
                      <button type="button" onClick={takeOut} className="mt-2 rounded-full border px-3 py-1 text-[11px] font-bold" style={{ borderColor: GOLD, color: GOLD }}>Take it out of the slot</button>
                    ) : needsPin ? (
                      <div className="mt-2 flex gap-1">
                        <input value={slottingId === copy.id ? slotPin : ''} onChange={(e) => { setSlottingId(copy.id); setSlotPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 8)); }} inputMode="numeric" placeholder="PIN" className="w-16 rounded-lg border border-white/20 bg-black/40 px-2 py-1 text-xs text-white" />
                        <button type="button" onClick={() => slotCopy(copy)} disabled={slottingId === copy.id} className="rounded-full border px-2 py-1 text-[11px] font-bold disabled:opacity-50" style={{ borderColor: GOLD, color: GOLD }}>Slot with PIN</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => slotCopy(copy)} disabled={slottingId === copy.id} className="mt-2 rounded-full border px-3 py-1 text-[11px] font-bold disabled:opacity-50" style={{ borderColor: GOLD, color: GOLD }}>
                        {slottingId === copy.id ? 'Slotting…' : 'Slot at the terminal'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {slotted && (
              <div ref={viewportRef} className="relative mt-3 overflow-hidden rounded-xl border bg-black" style={{ borderColor: GOLD, height: 320 }}>
                <div className="flex h-full w-full items-center justify-center">
                  <MediaView slotted={slotted} />
                </div>
                <div className="absolute right-2 top-2">
                  <OrbButton size={44} ariaLabel="View fullscreen" title="Fullscreen" onClick={fullscreenViewport} accent={GOLD}>
                    ⛶
                  </OrbButton>
                </div>
                <p className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-1 text-[11px] text-amber-100">{slotted.title}</p>
              </div>
            )}
          </section>

          {/* NOTIFICATIONS */}
          <section className="mt-5">
            <h3 className="text-sm font-bold text-amber-100">Who took a copy of my memories</h3>
            {(notifications || []).length === 0 ? (
              <p className="mt-1 text-xs text-stone-400">No copies taken yet. Every time someone takes a copy of a memory you uploaded, it shows here with their email address.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1">
                {(notifications || []).map((n) => (
                  <li key={n.id} className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-xs text-stone-200">
                    <span className="font-bold text-amber-100">{n.takerEmail || 'Someone'}</span> took a copy of “{n.orbTitle}”{n.takenAt ? ` · ${formatVaultDate(n.takenAt)}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
