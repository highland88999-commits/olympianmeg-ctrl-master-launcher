'use client';
// Shared PIN bar for sensitive owner surfaces. Token lives in
// sessionStorage (tab-scoped, 4 h server expiry); pages send it as
// x-owner-pin-token via ownerPinHeaders(). One PIN everywhere.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
const KEY = 'owner-pin-token';
export function ownerPinToken() {
  try { return sessionStorage.getItem(KEY) || sessionStorage.getItem('ad-pin-token') || ''; } catch { return ''; }
}
export function clearOwnerPinToken() {
  try { sessionStorage.removeItem(KEY); sessionStorage.removeItem('ad-pin-token'); } catch {}
}
export function ownerPinHeaders() {
  const t = ownerPinToken();
  return t ? { 'x-owner-pin-token': t } : {};
}
export default function OwnerPinBar({ label = 'PIN lock', onUnlock = null }) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setUnlocked(Boolean(ownerPinToken())); }, []);
  async function unlock(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/owner/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` },
        body: JSON.stringify({ passcode: pin.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { setError(data.error || 'That PIN did not open it.'); setPin(''); return; }
      try { sessionStorage.setItem(KEY, data.pinToken); } catch {}
      setUnlocked(true); setPin(''); if (onUnlock) onUnlock();
    } catch { setError('Could not reach the PIN gate.'); }
    finally { setBusy(false); }
  }
  if (unlocked) return <p style={{ fontSize: 13, opacity: 0.75 }}>🔓 {label} open for this sitting.</p>;
  return (
    <form onSubmit={unlock} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', margin: '0.8rem 0' }}>
      <span style={{ fontSize: 13 }}>🔒 {label}:</span>
      <input type="password" inputMode="numeric" autoComplete="off" value={pin}
        onChange={(e) => setPin(e.target.value)} placeholder="PIN" aria-label="Owner PIN"
        style={{ minHeight: 44, borderRadius: 10, padding: '0 12px', background: '#0a1230', color: '#fff', border: '1px solid rgba(255,255,255,.2)' }} />
      <button type="submit" disabled={busy || !pin.trim()}
        style={{ width: 64, height: 64, borderRadius: '50%', border: '1px solid rgba(255,215,130,.6)', background: 'radial-gradient(circle at 35% 30%, #3a2c10, #14100a)', color: '#ffd782', fontWeight: 700, fontSize: 12 }}>
        {busy ? '…' : 'OPEN'}
      </button>
      {error && <span style={{ color: '#f87171', fontSize: 13 }}>{error}</span>}
    </form>
  );
}
