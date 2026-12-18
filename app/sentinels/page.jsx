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
import {
  PATROL_POSTS, REPORT_KINDS, PROPOSED_GOLD_PER_FULL_WATCH,
  loadLog, saveLog, togglePatrol, fileReport, isFullWatch,
  standing, standingRank, todayKey,
} from '@/lib/sentinels/duties';
import { wrapBackground } from '@/lib/sentinels/wraps';
import { ENFORCEMENT_CHAIN, heatStatus } from '@/lib/sentinels/enforcement';
import { HUNT_STAGES, PAGE_MODES, killsByRealm, wallEntries } from '@/lib/sentinels/hunt';
import { loadSoulControlState } from '@/lib/soul-control/population';
import KillCam from '@/components/sentinels/KillCam';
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
  const [log, setLog] = useState({ patrols: {}, reports: [] });
  const [reportKind, setReportKind] = useState('zombie');
  const [reportNote, setReportNote] = useState('');
  const [heat, setHeat] = useState(null);
  const [mode, setMode] = useState('viewer'); // viewer | enforcement
  const [realms, setRealms] = useState([]);
  const [totalKills, setTotalKills] = useState(0);

  useEffect(() => {
    setRoster(loadRoster());
    setLog(loadLog());
    try {
      const soul = loadSoulControlState();
      setHeat(heatStatus(soul));
      setRealms(killsByRealm(soul));
      setTotalKills(soul.totalKills || 0);
    } catch { setHeat(null); }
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

  function handlePatrol(postId) {
    const next = saveLog(togglePatrol(log, postId));
    setLog(next);
    setNotice(isFullWatch(next)
      ? 'Full watch stood today. The lights stay on.'
      : 'Patrol logged on this device.');
  }

  function handleReport() {
    const next = saveLog(fileReport(log, reportKind, reportNote));
    setLog(next);
    setReportNote('');
    const kind = REPORT_KINDS.find((k) => k.id === reportKind);
    setNotice(`Reported: ${kind ? kind.name : reportKind}. Logged on this device.`);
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
        <div style={{ ...wrapBackground('watch-plate', 0.96), borderRadius: 16, padding: '14px 16px', marginTop: 14, border: '1px solid rgba(212,175,55,0.35)' }}>
          <p style={{ margin: 0, lineHeight: 1.6, fontSize: 15 }}>
            Plainly: the Sentinels are the watch of the Blade Runner world —
            gate-keepers and street patrols who report threats and keep the
            lights on. They are the human arm that folds into ARES: they
            watch and report, soul population control counts the kills, and
            ARES enforces. Not the ARES sentinel agent. The roster and duty
            log live on this device only; no account, no server, nobody is
            tracked.
          </p>
        </div>


        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
          {PAGE_MODES.map((m) => (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, maxWidth: 150 }}>
              <OrbButton ariaLabel={`${m.name} version`} title={m.detail}
                active={mode === m.id} accent={SENTINELS_GOLD} onClick={() => setMode(m.id)}>
                {m.name}
              </OrbButton>
              <span style={{ fontSize: 12, textAlign: 'center', opacity: 0.85 }}>{m.detail}</span>
            </div>
          ))}
        </div>

        {mode === 'viewer' && (
          <>
            <section style={{ ...wrapBackground('wall-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(212,175,55,0.35)' }}>
              <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
                The public wall
              </h2>
              <p style={{ margin: '0 0 12px', lineHeight: 1.6, fontSize: 15 }}>
                Anyone can view the watch. This device&rsquo;s real log first;
                simulated entries are labelled until multiplayer is live.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
                {wallEntries(log, heat).map((entry) => (
                  <li key={entry.id} style={{ padding: '10px 12px', borderRadius: 12, background: '#160606', border: `1px solid ${entry.simulated ? 'rgba(255,255,255,0.18)' : 'rgba(212,175,55,0.4)'}`, fontSize: 14, lineHeight: 1.55 }}>
                    {entry.text}
                    {entry.at ? <span style={{ opacity: 0.7 }}> ({new Date(entry.at).toLocaleString()})</span> : null}
                  </li>
                ))}
              </ul>
            </section>

            <section style={{ ...wrapBackground('counter-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(212,175,55,0.35)' }}>
              <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
                Kill counter — all realms
              </h2>
              <p style={{ margin: '0 0 10px', lineHeight: 1.6, fontSize: 15 }}>
                Population control counts per user, rolling timer, every
                realm: {totalKills} counted kills on this device
                {heat ? `, ${heat.windowCount} of ${heat.furyThreshold} in the last 10 minutes` : ''}.
                Trip 40 in 10 and Omega Fury sends the hunt.
              </p>
              {realms.length ? (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                  {realms.map((r) => (
                    <li key={r.realm} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 12, background: '#160606', border: '1px solid rgba(212,175,55,0.3)', fontSize: 14 }}>
                      <span>{r.realm}</span><strong style={{ color: SENTINELS_GOLD }}>{r.kills}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, fontSize: 14, opacity: 0.85 }}>No counted kills in the current star cycle on this device.</p>
              )}
            </section>

            <section style={{ ...wrapBackground('killcam-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(255,42,30,0.45)' }}>
              <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
                The hunt — kill cam
              </h2>
              <ol style={{ margin: '0 0 12px', paddingLeft: 20, lineHeight: 1.6, fontSize: 15 }}>
                {HUNT_STAGES.map((stage) => (
                  <li key={stage.id}><strong style={{ color: SENTINELS_GOLD }}>{stage.name}</strong> — {stage.detail}</li>
                ))}
              </ol>
              <KillCam accent={SENTINELS_GOLD} />
              <p style={{ margin: '12px 0 0', lineHeight: 1.6, fontSize: 14, opacity: 0.85 }}>
                Simulated tape, labelled on the recording itself. The real
                hunt runs in-world at Omega Fury; cross-user dispatch and a
                server wall are staged (SQL written, not run) until Merlin
                green-lights them.
              </p>
            </section>
          </>
        )}

        {mode === 'enforcement' && (
          <>
        <section style={{ ...wrapBackground('patrol-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(212,175,55,0.35)' }}>
          <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
            Today&rsquo;s patrol
          </h2>
          <p style={{ margin: '0 0 12px', lineHeight: 1.5, fontSize: 15, opacity: 0.9 }}>
            Walk the world, then mark each post you stood. All four is a
            full watch.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {PATROL_POSTS.map((post) => (
              <div key={post.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, maxWidth: 110 }}>
                <OrbButton ariaLabel={`Patrol: ${post.name}`} title={post.detail}
                  active={Boolean(log.patrols[todayKey()]?.[post.id])}
                  accent={SENTINELS_GOLD} onClick={() => handlePatrol(post.id)}>
                  {post.name.replace('The ', '')}
                </OrbButton>
                <span style={{ fontSize: 12, textAlign: 'center', opacity: 0.85 }}>{post.detail}</span>
              </div>
            ))}
          </div>
        </section>

        <section style={{ ...wrapBackground('report-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(212,175,55,0.35)' }}>
          <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
            Report a sighting
          </h2>
          <p style={{ margin: '0 0 12px', lineHeight: 1.5, fontSize: 15, opacity: 0.9 }}>
            Zombies, threats, a traveller lost in the rain — or all clear.
            Reports stay on this device until a server watch exists.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            {REPORT_KINDS.map((kind) => (
              <OrbButton key={kind.id} ariaLabel={`Report kind: ${kind.name}`} title={kind.detail}
                active={reportKind === kind.id} accent={SENTINELS_GOLD}
                onClick={() => setReportKind(kind.id)}>
                {kind.name}
              </OrbButton>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <input value={reportNote} onChange={(e) => setReportNote(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleReport(); }}
              placeholder="Where? What did you see? (optional)"
              aria-label="Sighting note" maxLength={240}
              style={{ flex: '1 1 200px', minWidth: 0, padding: '12px 14px', borderRadius: 999,
                border: `1px solid ${SENTINELS_GOLD}`, background: '#1a0505', color: '#f5f0e6', fontSize: 16, outline: 'none' }} />
            <OrbButton ariaLabel="File the sighting report" title="File report" accent={SENTINELS_GOLD} onClick={handleReport}>
              Report
            </OrbButton>
          </div>
          {log.reports.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 0', display: 'grid', gap: 8 }}>
              {log.reports.slice(0, 5).map((r, i) => (
                <li key={`${r.at}-${i}`} style={{ padding: '8px 12px', borderRadius: 12, background: '#160606', border: '1px solid rgba(212,175,55,0.3)', fontSize: 14, lineHeight: 1.5 }}>
                  <strong style={{ color: SENTINELS_GOLD }}>
                    {REPORT_KINDS.find((k) => k.id === r.kind)?.name || r.kind}
                  </strong>
                  {r.note ? ` — ${r.note}` : ''}{' '}
                  <span style={{ opacity: 0.7 }}>({new Date(r.at).toLocaleString()})</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section style={{ ...wrapBackground('roster-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(212,175,55,0.35)' }}>
          <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
            Your standing
          </h2>
          {(() => { const st = standing(log); return (
            <p style={{ margin: 0, lineHeight: 1.6, fontSize: 15 }}>
              <strong style={{ color: SENTINELS_GOLD }}>{standingRank(st.points)}</strong>
              {' '}— {st.points} standing from {st.patrols} patrols, {st.reports} reports
              and {st.fullWatches} full watches, all on this device.
              A gold reward ({PROPOSED_GOLD_PER_FULL_WATCH} gold per full watch) is
              proposed only — Merlin sets the rate, and nothing is credited yet.
            </p> ); })()}
        </section>
          </>
        )}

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

        <section style={{ ...wrapBackground('watch-plate', 0.96), borderRadius: 16, padding: '16px', marginTop: 18, border: '1px solid rgba(212,175,55,0.35)' }}>
          <h2 style={{ fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>
            The heat symbol, and ARES
          </h2>
          <p style={{ margin: '0 0 10px', lineHeight: 1.6, fontSize: 15 }}>
            The gold omega over five stars is the heat symbol. Stars light
            as kills fill them — 500 kills fills all five, and half those
            souls ascend. Kill faster than 40 in 10 minutes and Omega Fury
            trips: the omega turns red and burns, and ARES murder drones
            kill the user, who wakes at the Lake of Fire. There is no kill
            cam — the drones are the consequence.
          </p>
          <ol style={{ margin: '0 0 10px', paddingLeft: 20, lineHeight: 1.6, fontSize: 15 }}>
            {ENFORCEMENT_CHAIN.map((step) => (
              <li key={step.id}><strong style={{ color: SENTINELS_GOLD }}>{step.who}</strong> — {step.does}</li>
            ))}
          </ol>
          {heat ? (
            <p style={{ margin: 0, lineHeight: 1.6, fontSize: 15, color: heat.furyActive ? '#ff8a5c' : undefined }}>
              {heat.plain}
            </p>
          ) : null}
          <p style={{ margin: '10px 0 0', lineHeight: 1.6, fontSize: 14, opacity: 0.85 }}>
            Honest limit: Sentinel reports stay on this device for now.
            Feeding them into ARES server-side is staged until the ARES
            command path is live; the in-world fury kill already runs from
            the Blade Runner world itself.
          </p>
        </section>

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
                    background: '#1d0707',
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
