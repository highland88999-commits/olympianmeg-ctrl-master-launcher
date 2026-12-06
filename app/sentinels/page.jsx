// Sentinels — the watch of the Blade Runner world.
// The order's program page: the emblem, the mission in plain words, a 3D
// emblem display, and the roster — device-local only (joining the order is
// a promise kept on this device, not an account).
//
// Circle Orb Controls Law: every control under the screen is a plain circle
// orb (OrbButton), never a rectangle. Nothing here blocks movement.
'use client';

import { useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/ui';
import OrbButton from '@/components/world/OrbButton';
import SentinelEmblem from '@/components/sentinels/SentinelEmblem';
import { SENTINELS_PROGRAM, SENTINELS_GOLD, SENTINELS_RED } from '@/lib/sentinels/program';
import { loadRoster, joinOrder, leaveOrder, normalizeMemberName } from '@/lib/sentinels/roster';
import { createSentinelScene } from './world3d';

const PAGE_STYLE = {
  minHeight: '100vh',
  background: 'linear-gradient(180deg, #140404 0%, #0a0a0a 55%, #0a0a0a 100%)',
  color: '#f5f0e6',
  padding: '16px 16px 96px',
  fontFamily: 'system-ui, sans-serif',
};

const PANEL_STYLE = {
  maxWidth: 560,
  margin: '0 auto',
};

export default function SentinelsPage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [roster, setRoster] = useState([]);
  const [name, setName] = useState('');
  const [spinning, setSpinning] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setRoster(loadRoster());
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setSpinning(!reduced);
    if (!canvasRef.current) return undefined;
    const scene = createSentinelScene(canvasRef.current, { reducedMotion: reduced });
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  function handleSpinToggle() {
    const next = !spinning;
    setSpinning(next);
    if (sceneRef.current) sceneRef.current.setSpinning(next);
  }

  function handleJoin() {
    const clean = normalizeMemberName(name);
    if (!clean) {
      setNotice('Write a name first — that is how the order knows you.');
      return;
    }
    const next = joinOrder(clean);
    setRoster(next);
    setName('');
    setNotice(`${clean} stands with the Sentinels.`);
  }

  function handleLeave(memberName) {
    const next = leaveOrder(memberName);
    setRoster(next);
    setNotice(`${memberName} has stepped down from the watch.`);
  }

  return (
    <main style={PAGE_STYLE}>
      <div style={PANEL_STYLE}>
        <BackButton />
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 16 }}>
          <SentinelEmblem size={96} />
          <div>
            <h1 style={{ margin: 0, fontSize: 28, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
              {SENTINELS_PROGRAM.name}
            </h1>
            <p style={{ margin: '6px 0 0', color: SENTINELS_GOLD, fontSize: 15 }}>
              {SENTINELS_PROGRAM.role}
            </p>
          </div>
        </div>

        <p style={{ marginTop: 18, lineHeight: 1.6, fontSize: 16 }}>{SENTINELS_PROGRAM.mission}</p>
        <p style={{ color: SENTINELS_GOLD, fontStyle: 'italic', fontSize: 16 }}>
          &ldquo;{SENTINELS_PROGRAM.oath}&rdquo;
        </p>

        <div style={{ marginTop: 8, borderRadius: 12, overflow: 'hidden', border: `1px solid ${SENTINELS_RED}` }}>
          <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: 300 }} aria-label="The Sentinels emblem turning slowly in a red starfield" />
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
          <OrbButton ariaLabel={spinning ? 'Pause the emblem turn' : 'Turn the emblem'} title={spinning ? 'Pause the turn' : 'Turn the emblem'} active={spinning} accent={SENTINELS_GOLD} onClick={handleSpinToggle}>
            {spinning ? 'Pause' : 'Turn'}
          </OrbButton>
          <OrbButton ariaLabel="Enter the Blade Runner world" title="Enter the Blade Runner world" accent={SENTINELS_GOLD} href="/blade-runner">
            World
          </OrbButton>
        </div>

        <section style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
            Join the watch
          </h2>
          <p style={{ margin: '0 0 12px', lineHeight: 1.5, fontSize: 15, opacity: 0.85 }}>
            The roster lives on this device only. No account, no server — your name
            stays where you wrote it.
          </p>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') handleJoin(); }}
              placeholder="Your name"
              aria-label="Your name"
              maxLength={40}
              style={{
                flex: '1 1 180px',
                minWidth: 0,
                padding: '12px 14px',
                borderRadius: 999,
                border: `1px solid ${SENTINELS_GOLD}`,
                background: '#1a0505',
                color: '#f5f0e6',
                fontSize: 16,
                outline: 'none',
              }}
            />
            <OrbButton ariaLabel="Join the Sentinels" title="Join the Sentinels" accent={SENTINELS_GOLD} onClick={handleJoin}>
              Join
            </OrbButton>
          </div>
          {notice ? <p style={{ marginTop: 12, color: SENTINELS_GOLD, fontSize: 15 }}>{notice}</p> : null}
        </section>

        <section style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 10px' }}>
            The roster ({roster.length})
          </h2>
          {roster.length === 0 ? (
            <p style={{ opacity: 0.7, fontSize: 15, lineHeight: 1.5 }}>
              No one stands the watch on this device yet. Be the first.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
              {roster.map((member) => (
                <li
                  key={member.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(212, 175, 55, 0.35)',
                    background: 'rgba(127, 29, 29, 0.25)',
                  }}
                >
                  <SentinelEmblem size={36} ring={false} label={`${member.name} emblem`} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 16 }}>{member.name}</span>
                    <span style={{ display: 'block', fontSize: 13, opacity: 0.7 }}>
                      Standing since {new Date(member.joinedAt).toLocaleDateString()}
                    </span>
                  </span>
                  <OrbButton ariaLabel={`Step down from the watch, ${member.name}`} title="Step down" size={48} accent="#f5f0e6" onClick={() => handleLeave(member.name)}>
                    Leave
                  </OrbButton>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
