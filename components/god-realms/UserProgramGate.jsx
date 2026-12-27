'use client';

// components/god-realms/UserProgramGate.jsx — the claim gate on
// a User Programs planet (Hades / Mictlan / Naraka / Plutus,
// Merlin Dec 26 2026). Tapping an unclaimed "Add your link"
// portal opens this panel: name + link + a video or still for
// the doorway face, with copy-ready Muse prompt examples for
// making that portal video. Honest locked state: until Merlin
// runs supabase/user-programs.sql the API answers offline and
// this panel says so — nothing is saved, nothing is faked.

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  PORTAL_VIDEO_PROMPT_EXAMPLES, USER_PROGRAMS_LOCKED_MESSAGE,
  mediaKindFor,
} from '@/lib/user-programs/programs';

export default function UserProgramGate({ god, slot, offline, onClose, onClaimed }) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(-1);
  const mediaKind = mediaKindFor(mediaUrl);

  const claim = async () => {
    setBusy(true); setMsg('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setMsg('Sign in first — a portal needs an owner.');
        return;
      }
      const res = await fetch('/api/user-programs', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ god, slot, title, url, mediaUrl }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(d.error || 'Could not claim that portal. Please try again.');
        return;
      }
      setMsg(`Portal ${slot} on ${god} is yours — ${d.portal.title} stands here now.`);
      if (onClaimed) onClaimed(d.portal);
    } catch {
      setMsg('Could not reach the gate. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const copyPrompt = async (text, i) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(i);
    } catch { /* clipboard can refuse; the text stays readable */ }
  };

  const field = {
    width: '100%', borderRadius: 12, padding: '10px 12px',
    background: 'rgba(255,255,255,0.08)', color: '#fff',
    border: '1px solid rgba(255,255,255,0.25)', fontSize: 14,
  };

  return (
    <div
      role="dialog"
      aria-label={`Add your link — portal ${slot} on ${god}`}
      style={{
        position: 'fixed', inset: 0, zIndex: 96, display: 'flex',
        alignItems: 'center', justifyContent: 'center', padding: 16,
        background: 'rgba(5,3,10,0.72)',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 440, maxHeight: 'calc(100dvh - 32px)',
          overflowY: 'auto', borderRadius: 20, padding: 20,
          background: 'rgba(20,11,2,0.94)', color: '#fff',
          border: '1px solid rgba(255,255,255,0.2)',
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 800 }}>
          Add your link — {god} portal {slot} of 14
        </div>
        <p style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>
          One portal, one link, no duplicates. Add a video or a
          still and it becomes your doorway face.
        </p>
        {offline && (
          <p style={{
            fontSize: 13, marginTop: 10, padding: '10px 12px',
            borderRadius: 12, background: 'rgba(255,180,60,0.16)',
            border: '1px solid rgba(255,180,60,0.45)',
          }}>
            🔒 {USER_PROGRAMS_LOCKED_MESSAGE}
          </p>
        )}
        <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
          <input style={field} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="Program name" maxLength={60} aria-label="Program name" />
          <input style={field} value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-program-link" inputMode="url" aria-label="Your link" />
          <input style={field} value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="https://…/portal-video.mp4 or picture.jpg" inputMode="url"
            aria-label="Video or picture link for the doorway face" />
          {mediaUrl && (
            mediaKind === 'video' ? (
              <video src={mediaUrl} muted loop autoPlay playsInline
                style={{ width: '100%', borderRadius: 12, aspectRatio: '3/4', objectFit: 'cover' }} />
            ) : mediaKind === 'still' ? (
              <img src={mediaUrl} alt="Your doorway face preview"
                style={{ width: '100%', borderRadius: 12, aspectRatio: '3/4', objectFit: 'cover' }} />
            ) : (
              <p style={{ fontSize: 12, opacity: 0.8 }}>
                That face link needs to end in .mp4/.webm (video) or .png/.jpg/.webp (picture).
              </p>
            )
          )}
        </div>
        {msg && <p style={{ fontSize: 13, marginTop: 10 }}>{msg}</p>}
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <button type="button" onClick={claim} disabled={busy || offline}
            style={{
              flex: 1, borderRadius: 999, padding: '12px 16px', fontWeight: 800,
              background: offline ? 'rgba(255,255,255,0.14)' : '#e8b64c',
              color: offline ? '#fff' : '#1a1206', border: 'none',
              cursor: busy || offline ? 'default' : 'pointer',
            }}>
            {offline ? '🔒 Locked' : busy ? 'Claiming…' : `Claim portal ${slot}`}
          </button>
          <button type="button" onClick={onClose}
            style={{
              borderRadius: 999, padding: '12px 18px', fontWeight: 700,
              background: 'rgba(255,255,255,0.1)', color: '#fff',
              border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer',
            }}>
            Close
          </button>
        </div>
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 14, fontWeight: 800 }}>
            Need a portal video? Ask Muse — copy one:
          </div>
          {PORTAL_VIDEO_PROMPT_EXAMPLES.map((prompt, i) => (
            <div key={i} style={{
              marginTop: 8, padding: '10px 12px', borderRadius: 12,
              background: 'rgba(255,255,255,0.06)', fontSize: 12.5, lineHeight: 1.5,
            }}>
              {prompt}
              <button type="button" onClick={() => copyPrompt(prompt, i)}
                style={{
                  display: 'block', marginTop: 6, borderRadius: 999,
                  padding: '5px 12px', fontSize: 12, fontWeight: 700,
                  background: 'rgba(255,255,255,0.12)', color: '#fff',
                  border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer',
                }}>
                {copied === i ? 'Copied ✓' : 'Copy prompt'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
