// AddFriendButton — register friend state from any P2P/social surface
// into the one canonical graph (Agora, games, calls).
'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { sendFriendRequest } from '@/lib/friends';
export default function AddFriendButton({ targetId, viewerId }) {
  const [label, setLabel] = useState('Add friend'); const [busy, setBusy] = useState(false);
  if (!viewerId || viewerId === targetId) return null;
  const go = async () => { setBusy(true);
    try { const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setLabel('Sign in first'); return; }
      await sendFriendRequest(session.access_token, targetId);
      setLabel('Request sent');
    } catch (e) { setLabel(e?.message || 'Could not send'); }
    setBusy(false); };
  return <button type="button" disabled={busy || label !== 'Add friend'} onClick={go}
    className="min-h-[44px] rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-black disabled:opacity-60">
    {label}</button>;
}
