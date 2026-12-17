// Miles' vault — the planet on ring 1, first orbit, straight ahead.
//
// Re-homed from app/babel/vault/page.jsx (Nov 28, 2026): the vault
// lives on Miles' planet now, not in the Babel tower. Same flow, same
// security — only the home moved. This is the vault's foundation, not
// the 15-year finish: planet + gate + surface + moved contents. The
// surface DESIGN (layout/details) comes later.
//
// The gate: the same PIN as ARES first (a privacy screen — the shared
// /api/molly/gate route; the PIN value is never written anywhere
// here), then the keeper gate, then per-item AES passphrases. The
// keeper gate + per-item passphrases are the real security.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  LIMITS,
  createVaultItem,
  deleteVaultItem,
  describeItemType,
  listVaultItems,
  openVaultItem,
  validateItem,
} from '@/lib/miles-vault/vault';

import { isOwnerEmail } from '@/lib/owner';
import { ownerPinToken, ownerPinHeaders } from '@/components/owner/OwnerPinBar';

/** Session key for the PIN screen (mirrors ARES' 'ares-unlocked'). */
const PIN_SESSION_KEY = 'miles-vault-unlocked';

export default function MilesVaultPage() {
  const router = useRouter();
  const [pinChecked, setPinChecked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState('');
  const [status, setStatus] = useState('checking'); // checking | need-auth | need-keeper | ready | error
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    itemType: 'photo',
    name: '',
    passphrase: '',
    confirmPassphrase: '',
    textContent: '',
    file: null,
  });
  const [formErrors, setFormErrors] = useState([]);
  const [openItem, setOpenItem] = useState(null); // { id, name, itemType }
  const [openPassphrase, setOpenPassphrase] = useState('');
  const [openResult, setOpenResult] = useState(null); // { kind, text } | { kind, blobUrl }
  const [openError, setOpenError] = useState('');
  const [openBusy, setOpenBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const formNameRef = useRef(null);

  // The PIN screen comes first. An unlocked tab stays unlocked until it closes.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(PIN_SESSION_KEY) === '1') setPinChecked(true);
    } catch {}
  }, []);

  const submitPin = useCallback(async (e) => {
    if (e) e.preventDefault();
    const value = pin.trim();
    if (!value) {
      setPinError('Enter the passcode first.');
      return;
    }
    setPinBusy(true);
    setPinError('');
    try {
      const res = await fetch('/api/molly/gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setPinError("That passcode didn't open the vault.");
        setPin('');
        return;
      }
      try { sessionStorage.setItem(PIN_SESSION_KEY, '1'); } catch {}
      // Mint the server PIN token the keeper gate verifies (owner session).
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          const r2 = await fetch('/api/owner/pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ passcode: value }),
          });
          const d2 = await r2.json().catch(() => ({}));
          if (r2.ok && d2.pinToken) sessionStorage.setItem('owner-pin-token', d2.pinToken);
        }
      } catch {}
      setPinChecked(true);
    } catch {
      setPinError('Could not reach the gate. Check your connection and try again.');
    } finally {
      setPinBusy(false);
    }
  }, [pin]);

  const refreshItems = useCallback(async (u) => {
    const rows = await listVaultItems({ supabase, userId: u.id });
    setItems(rows);
  }, []);

  useEffect(() => {
    if (!pinChecked) return;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || !session.user) {
          setStatus('need-auth');
          return;
        }
        if (!isOwnerEmail(session.user.email)) {
          setStatus('need-keeper');
          return;
        }
        // Keeper gate: server-side proof this account may open the vault.
        const res = await fetch('/api/miles-vault/gate', {
          headers: { Authorization: `Bearer ${session.access_token}`, ...ownerPinHeaders() },
        });
        if (res.status === 401) {
          setStatus('need-auth');
          return;
        }
        if (res.status === 403) {
          setStatus('need-keeper');
          return;
        }
        if (res.status === 401 && !ownerPinToken()) {
          try { sessionStorage.removeItem(PIN_SESSION_KEY); } catch {}
          setPinChecked(false); // knock again — this time it mints the token
          return;
        }
        if (!res.ok) throw new Error('keeper gate failed');
        setUser(session.user);
        await refreshItems(session.user);
        setStatus('ready');
      } catch (e) {
        console.error(e);
        setError('The vault could not be opened right now. Please try again.');
        setStatus('error');
      }
    })();
  }, [pinChecked, refreshItems]);

  const openAddForm = () => {
    setForm({
      itemType: 'photo',
      name: '',
      passphrase: '',
      confirmPassphrase: '',
      textContent: '',
      file: null,
    });
    setFormErrors([]);
    setShowForm(true);
    setTimeout(() => formNameRef.current?.focus(), 50);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    const fileInfo = form.file ? { type: form.file.type, size: form.file.size } : null;
    const errors = validateItem({
      itemType: form.itemType,
      name: form.name,
      passphrase: form.passphrase,
      confirmPassphrase: form.confirmPassphrase,
      textContent: form.textContent,
      fileInfo,
    });
    setFormErrors(errors);
    if (errors.length) return;
    setBusy(true);
    try {
      let fileBytes = null;
      if (form.itemType === 'photo' && form.file) {
        fileBytes = new Uint8Array(await form.file.arrayBuffer());
      }
      await createVaultItem({
        supabase,
        userId: user.id,
        itemType: form.itemType,
        name: form.name,
        passphrase: form.passphrase,
        textContent: form.textContent,
        fileBytes,
        mimeType: form.file ? form.file.type : 'text/plain',
      });
      await refreshItems(user);
      setShowForm(false);
      setNotice('Saved to the vault.');
    } catch (err) {
      setError(err.message || 'Could not save that item.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpen = async (item) => {
    setOpenItem(item);
    setOpenPassphrase('');
    setOpenResult(null);
    setOpenError('');
    setOpenBusy(false);
  };

  const submitOpen = async (e) => {
    e.preventDefault();
    if (!openItem) return;
    setOpenBusy(true);
    setOpenError('');
    try {
      const result = await openVaultItem({ supabase, itemId: openItem.id, passphrase: openPassphrase });
      if (result.kind === 'photo') {
        const url = URL.createObjectURL(result.blob);
        setOpenResult({ kind: 'photo', blobUrl: url, mimeType: result.mimeType });
      } else {
        setOpenResult({ kind: 'text', text: result.text });
      }
    } catch (err) {
      setOpenError(err.message || 'Could not open that item.');
    } finally {
      setOpenBusy(false);
    }
  };

  const closeOpen = () => {
    if (openResult?.blobUrl) URL.revokeObjectURL(openResult.blobUrl);
    setOpenItem(null);
    setOpenResult(null);
    setOpenPassphrase('');
    setOpenError('');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteVaultItem({ supabase, itemId: deleteTarget.id });
      await refreshItems(user);
      setDeleteTarget(null);
      setNotice('Deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete that item.');
    } finally {
      setBusy(false);
    }
  };

  // --- PIN screen (the same PIN as ARES). -----------------------------
  if (!pinChecked) {
    return (
      <main className="min-h-screen bg-black text-amber-100 px-4 py-10">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-full border border-amber-800/60 bg-amber-950/40 px-4 py-2 text-sm text-amber-200 hover:bg-amber-900/40"
          >
            ← Back to the hub
          </button>
          <div className="mt-10 rounded-3xl border border-amber-900/40 bg-amber-950/30 p-6 sm:p-8 text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Miles&apos; Vault</p>
            <h1 className="mt-2 text-3xl font-bold text-amber-200">🔒 Miles&apos; vault</h1>
            <p className="mt-3 text-sm text-amber-100/80">
              On Miles&apos; planet, first ring — his favourites, kept for him.
              Enter the passcode to open it.
            </p>
            <form onSubmit={submitPin} className="mt-6 space-y-3">
              <label className="block text-left text-sm font-medium text-amber-200">
                Passcode
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••••"
                  className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-4 py-3 text-center text-xl tracking-[0.4em] text-amber-100 placeholder:text-amber-800 focus:border-amber-400 focus:outline-none"
                />
              </label>
              {pinError && <p className="text-sm text-red-300">{pinError}</p>}
              <button
                type="submit"
                disabled={pinBusy}
                className="w-full rounded-full bg-amber-400 px-6 py-3 font-semibold text-black hover:bg-amber-300 disabled:opacity-50"
              >
                {pinBusy ? 'Checking…' : 'Open the vault'}
              </button>
            </form>
            <p className="mt-4 text-xs text-amber-100/50">
              Same passcode as ARES. The tab locks again when it closes.
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'checking') {
    return (
      <main className="min-h-screen bg-black text-amber-100 px-4 py-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-amber-200">Opening the vault…</p>
        </div>
      </main>
    );
  }

  if (status === 'need-auth') {
    return (
      <main className="min-h-screen bg-black text-amber-100 px-4 py-10">
        <div className="mx-auto max-w-2xl rounded-3xl border border-amber-900/40 bg-amber-950/30 p-6 text-center">
          <h1 className="text-2xl font-bold text-amber-200">🔒 Miles&apos; vault</h1>
          <p className="mt-3 text-amber-100/80">
            Sign in to open the vault. Only the owner&apos;s account can get in.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
            >
              Back to the hub
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'need-keeper') {
    return (
      <main className="min-h-screen bg-black text-amber-100 px-4 py-10">
        <div className="mx-auto max-w-2xl rounded-3xl border border-amber-900/40 bg-amber-950/30 p-6 text-center">
          <h1 className="text-2xl font-bold text-amber-200">🔒 Miles&apos; vault</h1>
          <p className="mt-3 text-amber-100/80">
            This vault belongs to Miles. The keeper only opens it for the owner.
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="mt-6 rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
          >
            Back to the hub
          </button>
        </div>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="min-h-screen bg-black text-amber-100 px-4 py-10">
        <div className="mx-auto max-w-2xl rounded-3xl border border-red-900/50 bg-red-950/30 p-6 text-center">
          <h1 className="text-2xl font-bold text-red-200">The vault would not open</h1>
          <p className="mt-3 text-red-100/80">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-black hover:bg-amber-300"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-amber-100 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Miles&apos; Vault</p>
            <h1 className="mt-1 text-3xl font-bold text-amber-200">🔒 Miles&apos; vault</h1>
            <p className="mt-2 max-w-xl text-sm text-amber-100/70">
              On Miles&apos; planet, first ring — his favourites, kept for him.
              Each item is locked with its own passphrase; only Miles will know them.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-full border border-amber-800/60 bg-amber-950/40 px-4 py-2 text-sm text-amber-200 hover:bg-amber-900/40"
          >
            ← Back to the hub
          </button>
        </header>

        {notice && (
          <p className="mt-6 rounded-xl border border-emerald-800/50 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className="mt-6 rounded-xl border border-red-800/50 bg-red-950/40 px-4 py-3 text-sm text-red-200" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openAddForm}
            className="rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-black hover:bg-amber-300"
          >
            + Add to the vault
          </button>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
          >
            Back to the hub
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSave} className="mt-6 rounded-3xl border border-amber-900/40 bg-amber-950/30 p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-amber-200">Add something for Miles</h2>
            {formErrors.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl border border-red-800/50 bg-red-950/40 px-4 py-3 text-sm text-red-200" role="alert">
                {formErrors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-amber-200">
                What kind of item?
                <select
                  value={form.itemType}
                  onChange={(e) => setForm({ ...form, itemType: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-3 py-2.5 text-amber-100"
                >
                  <option value="photo">Photo</option>
                  <option value="note">Note</option>
                  <option value="credential">Account credential</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-amber-200">
                Name
                <input
                  ref={formNameRef}
                  type="text"
                  value={form.name}
                  maxLength={LIMITS.nameMax}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Miles at the lake"
                  className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-3 py-2.5 text-amber-100 placeholder:text-amber-800"
                />
              </label>
            </div>

            {form.itemType === 'photo' ? (
              <label className="mt-4 block text-sm font-medium text-amber-200">
                Photo (JPEG, PNG, WebP, GIF, or HEIC — up to 25 MB)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
                  onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
                  className="mt-1 block w-full text-sm text-amber-100/80 file:mr-3 file:rounded-full file:border-0 file:bg-amber-400 file:px-4 file:py-2 file:font-semibold file:text-black"
                />
              </label>
            ) : (
              <label className="mt-4 block text-sm font-medium text-amber-200">
                {form.itemType === 'credential' ? 'Credential details' : 'Note'}
                <textarea
                  value={form.textContent}
                  maxLength={LIMITS.noteMaxChars}
                  onChange={(e) => setForm({ ...form, textContent: e.target.value })}
                  rows={6}
                  placeholder={form.itemType === 'credential' ? 'Service, username, and anything Miles will need…' : 'Write it for Miles…'}
                  className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-3 py-2.5 text-amber-100 placeholder:text-amber-800"
                />
              </label>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-amber-200">
                Item passphrase
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.passphrase}
                  onChange={(e) => setForm({ ...form, passphrase: e.target.value })}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-3 py-2.5 text-amber-100 placeholder:text-amber-800"
                />
              </label>
              <label className="block text-sm font-medium text-amber-200">
                Repeat passphrase
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.confirmPassphrase}
                  onChange={(e) => setForm({ ...form, confirmPassphrase: e.target.value })}
                  placeholder="Same passphrase again"
                  className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-3 py-2.5 text-amber-100 placeholder:text-amber-800"
                />
              </label>
            </div>
            <p className="mt-3 text-xs text-amber-100/50">
              The passphrase is never stored — if it is forgotten, the item cannot be opened.
              The photo or text is encrypted on this device before it leaves it.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-black hover:bg-amber-300 disabled:opacity-50"
              >
                {busy ? 'Saving…' : 'Save to the vault'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-amber-200">Saved for Miles</h2>
          {items.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-amber-900/40 bg-amber-950/20 px-4 py-5 text-sm text-amber-100/70">
              Nothing saved yet — add a photo, note, or account credential for Miles.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-900/40 bg-amber-950/20 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-amber-100">{item.name}</p>
                    <p className="text-xs text-amber-100/50">
                      {describeItemType(item.item_type)} · {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpen(item)}
                      className="rounded-full bg-amber-400 px-4 py-1.5 text-sm font-semibold text-black hover:bg-amber-300"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-full border border-red-800/60 bg-red-950/40 px-4 py-1.5 text-sm text-red-200 hover:bg-red-900/40"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {openItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-lg rounded-3xl border border-amber-900/40 bg-neutral-950 p-6">
              <h2 className="text-lg font-semibold text-amber-200">{openItem.name}</h2>
              <p className="text-sm text-amber-100/60">{describeItemType(openItem.item_type)}</p>
              {!openResult ? (
                <form onSubmit={submitOpen} className="mt-4 space-y-3">
                  <label className="block text-sm font-medium text-amber-200">
                    Item passphrase
                    <input
                      type="password"
                      autoComplete="off"
                      value={openPassphrase}
                      onChange={(e) => setOpenPassphrase(e.target.value)}
                      placeholder="The passphrase for this item"
                      className="mt-1 w-full rounded-xl border border-amber-800/60 bg-black/60 px-3 py-2.5 text-amber-100 placeholder:text-amber-800"
                    />
                  </label>
                  {openError && <p className="text-sm text-red-300">{openError}</p>}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={openBusy}
                      className="rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-black hover:bg-amber-300 disabled:opacity-50"
                    >
                      {openBusy ? 'Opening…' : 'Open'}
                    </button>
                    <button
                      type="button"
                      onClick={closeOpen}
                      className="rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
                    >
                      Close
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-4">
                  {openResult.kind === 'photo' ? (
                    <img src={openResult.blobUrl} alt={openItem.name} className="max-h-[60vh] w-full rounded-2xl object-contain bg-black" />
                  ) : (
                    <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-amber-900/40 bg-black/60 p-4 text-sm text-amber-100">
                      {openResult.text}
                    </pre>
                  )}
                  <button
                    type="button"
                    onClick={closeOpen}
                    className="mt-4 rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-md rounded-3xl border border-red-900/50 bg-neutral-950 p-6">
              <h2 className="text-lg font-semibold text-red-200">Delete this item?</h2>
              <p className="mt-2 text-sm text-amber-100/70">
                “{deleteTarget.name}” will be gone for good — the encrypted file and its vault entry are both deleted.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={busy}
                  className="rounded-full bg-red-500 px-5 py-2.5 font-semibold text-white hover:bg-red-400 disabled:opacity-50"
                >
                  {busy ? 'Deleting…' : 'Delete it'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-full border border-amber-800/60 bg-amber-950/40 px-5 py-2.5 text-sm text-amber-200 hover:bg-amber-900/40"
                >
                  Keep it
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
