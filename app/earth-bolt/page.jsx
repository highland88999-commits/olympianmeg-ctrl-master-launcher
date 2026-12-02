'use client';

// app/earth-bolt/page.jsx — BOLT, the living Earth-bolt (Merlin,
// Nov 30, 2026 ~23:57): a procedural CGI Earth-bolt with a face
// that answers any question through Gemini.
//
// Open to all: the character is visible and walkable for guests —
// the living character is the draw. ASK requires sign-in (the
// route enforces it); a guest who asks gets the sign-in note, not
// a dead button.
//
// Controls are the UNIVERSAL CONTROLS CORE (components/world/
// ControlsCore.jsx): joystick fixed bottom-left, JUMP in the right
// column, fullscreen orb top-right, drag-look in the scene. The
// ask bar rides ABOVE the controls (bottom 150) so it never
// overlaps the stick or the JUMP orb; the answer panel rides above
// the ask bar. The hint pill is the core's wording with wider side
// margins (170 px) so it clears the back orb and the fullscreen
// orb on a 390 px phone.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import BoltScene from '@/components/earth-bolt/BoltScene';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useFullscreen } from '@/lib/use-fullscreen';
import { useVortexTravel } from '@/components/VortexTravel';
import { expressionForState } from '@/lib/earth-bolt/expressions';
import { MAX_QUESTION_CHARS } from '@/lib/earth-bolt/ask';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

const ACCENT = '#35a3e8';

export default function EarthBoltPage() {
  const { travel, overlay } = useVortexTravel();
  const stageRef = useRef(null);
  const moveRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const { isFullscreen, fsMsg, toggleFullscreen } = useFullscreen(stageRef);

  const [auth, setAuth] = useState('checking'); // checking | signed-in | guest
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState(null);
  const [answeredAtMs, setAnsweredAtMs] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setAuth(data?.session ? 'signed-in' : 'guest');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // The happy window after an answer (6 s) needs a ticking clock.
  useEffect(() => {
    if (!answer) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [answer]);

  // Hint pill: on screen for 5 s, fading over the last 500 ms.
  const [hintShown, setHintShown] = useState(true);
  const [hintFading, setHintFading] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setHintFading(true), 4500);
    const t2 = setTimeout(() => setHintShown(false), 5000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const goBack = useCallback(() => travel('/', 'Hub'), [travel]);

  const expression = expressionForState({
    asking,
    speaking: !!answer,
    error: !!askError,
    answeredAtMs,
    nowMs,
  });

  const ask = useCallback(async () => {
    const q = question.trim();
    if (!q || asking) return;
    setAskError(null);
    setAnswer(null);
    setAnsweredAtMs(null);
    if (auth !== 'signed-in') {
      setAskError('Bolt answers signed-in friends — head to the hub and sign in, then ask away.');
      return;
    }
    setAsking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session && session.access_token ? session.access_token : null;
      if (!token) {
        setAskError('Your session ran out — sign in again to ask Bolt.');
        return;
      }
      const res = await fetch('/api/earth-bolt/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAskError((data && data.error) || 'Bolt could not answer that.');
        return;
      }
      setAnswer(data.answer);
      setAnsweredAtMs(Date.now());
      setNowMs(Date.now());
    } catch {
      setAskError('Bolt could not be reached — check your connection and try again.');
    } finally {
      setAsking(false);
    }
  }, [question, asking, auth]);

  const clearPanel = useCallback(() => {
    setAnswer(null);
    setAskError(null);
    setAnsweredAtMs(null);
  }, []);

  if (auth === 'checking') {
    return (
      <div style={{ minHeight: '100dvh', background: '#050510', color: '#fff', display: 'grid', placeItems: 'center' }}>
        <div>Waking Bolt…</div>
      </div>
    );
  }

  const panelOpen = asking || !!answer || !!askError;

  return (
    <div ref={stageRef} style={{ position: 'fixed', inset: 0, background: '#050510', overflow: 'hidden' }}>
      <BoltScene
        expression={expression}
        moveRef={moveRef}
        jumpRef={jumpRef}
        fallback={(
          <div style={{
            position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
            background: '#050510', padding: 24,
          }}>
            <div style={{ textAlign: 'center', maxWidth: 340 }}>
              <img src="/images/menu/programs/earth-bolt.webp" alt="Bolt, the living Earth-bolt"
                style={{ width: '100%', borderRadius: 16 }} />
              <p style={{ color: '#cfe8ff', fontSize: 13, marginTop: 12 }}>
                Bolt&rsquo;s 3D is unavailable on this device — you can still ask below.
              </p>
            </div>
          </div>
        )}
      />

      {/* Back to hub — a plain circle orb, top-left. */}
      <div style={{ position: 'absolute', left: 14, top: 14, zIndex: 7, pointerEvents: 'auto' }}>
        <OrbButton accent={ACCENT} size={56} ariaLabel="Back to hub" onClick={goBack}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
        </OrbButton>
      </div>

      {/* Hint pill — the core's wording, wider side margins so it
          clears both top-corner orbs on a 390 px phone. */}
      {hintShown && (
        <div role="status"
          style={{
            position: 'absolute', left: '50%', top: 12, transform: 'translateX(-50%)',
            zIndex: 7, maxWidth: 'calc(100% - 170px)', textAlign: 'center',
            background: 'rgba(0,0,0,0.65)', border: `1px solid ${ACCENT}`,
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5,
            color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            opacity: hintFading ? 0 : 1, transition: 'opacity 500ms ease',
            pointerEvents: 'none',
          }}>
          Drag to look · Stick to walk · Ask Bolt anything
        </div>
      )}

      {/* iOS focus-mode note from the fullscreen hook. */}
      {fsMsg && (
        <div role="status"
          style={{
            position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)',
            zIndex: 7, maxWidth: 'calc(100% - 32px)', textAlign: 'center',
            background: 'rgba(0,0,0,0.75)', border: `1px solid ${ACCENT}`,
            borderRadius: 999, padding: '7px 14px', fontSize: 12, color: '#fff',
            pointerEvents: 'none',
          }}>
          {fsMsg}
        </div>
      )}

      {/* Bolt's answer — above the ask bar, dismissible. */}
      {panelOpen && (
        <div style={{
          position: 'absolute', left: 16, right: 16, bottom: 218, zIndex: 7,
          maxHeight: '34vh', overflowY: 'auto',
          background: 'rgba(5,8,20,0.82)', border: '1px solid rgba(127,212,255,0.45)',
          borderRadius: 16, padding: '14px 16px', pointerEvents: 'auto', color: '#fff',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <strong style={{ fontSize: 13, letterSpacing: 1, color: ACCENT }}>⚡ BOLT</strong>
            {!asking && (
              <button type="button" onClick={clearPanel} aria-label="Hide Bolt's answer"
                style={{
                  background: 'transparent', border: 'none', color: '#cfe8ff',
                  fontSize: 16, cursor: 'pointer', padding: 4, lineHeight: 1,
                }}>
                ✕
              </button>
            )}
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
            {asking ? 'Bolt is thinking…' : (askError || answer)}
          </p>
        </div>
      )}

      {/* Ask bar — above the controls, never overlapping them. */}
      <div style={{
        position: 'absolute', left: 16, right: 16, bottom: 150, zIndex: 7,
        display: 'flex', gap: 10, alignItems: 'center',
        background: 'rgba(5,8,20,0.72)', border: '1px solid rgba(127,212,255,0.45)',
        borderRadius: 999, padding: '6px 6px 6px 18px', pointerEvents: 'auto',
      }}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') ask(); }}
          maxLength={MAX_QUESTION_CHARS}
          disabled={asking}
          placeholder={auth === 'signed-in' ? 'Ask Bolt anything…' : 'Sign in to ask Bolt anything'}
          aria-label="Ask Bolt a question"
          style={{
            flex: 1, minWidth: 0, background: 'transparent', border: 'none',
            outline: 'none', color: '#fff', fontSize: 15, padding: 0,
          }}
        />
        <OrbButton accent={ACCENT} size={56} ariaLabel="Ask Bolt" onClick={ask}>
          <OrbLabel>ASK</OrbLabel>
        </OrbButton>
      </div>

      <ControlsCore
        world="earth-bolt"
        accent={ACCENT}
        onMove={(x, y) => { moveRef.current = { x, y }; }}
        onJump={() => { jumpRef.current = true; }}
        fullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        hint={null}
      />
      {overlay}
    </div>
  );
}
