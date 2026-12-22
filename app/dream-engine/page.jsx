// app/dream-engine/page.jsx — THE DREAM ENGINE, fully local.
// Describe a dream; the compiled lexicon on this device (dictionary +
// translator + geometry + materials + sounds + sizes) builds it in 3D
// instantly. No web search, no API key, no waiting. Unknown words are
// named honestly so the dictionary can grow.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { normalizeScene, DEFAULT_SCENE } from '@/lib/dream-engine/schema';
import { EXAMPLE_DREAMS, randomSurprise } from '@/lib/dream-engine/examples';
import { parseDream, directDream } from '@/lib/dream-engine/parser';
import { COVERAGE, searchLexicon } from '@/lib/dream-engine/lexicon/index';
import { playSceneSounds } from '@/lib/dream-engine/sound';
import MuseEngineChat from '@/components/muse/MuseEngineChat';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { USER_WORLD_INFO_FADE_MS } from '@/lib/world/user-world-controls';

const DreamCanvas = dynamic(() => import('@/components/dream-engine/DreamCanvas'), {
  ssr: false,
  loading: () => <div className="de-loading">Opening the dream…</div>,
});

function Orb({ label, glyph, onClick, active, disabled }) {
  return (
    <span className="de-orb-wrap">
      <button type="button" className={`de-orb ${active ? 'active' : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
        {glyph}
      </button>
      <span className="de-orb-label">{label}</span>
    </span>
  );
}

export default function DreamEnginePage() {
  const [scene, setScene] = useState(() => normalizeScene(DEFAULT_SCENE));
  const [phase, setPhase] = useState('intro');
  const [dreamText, setDreamText] = useState('');
  const [command, setCommand] = useState('');
  const [mode, setMode] = useState('walk');
  const [note, setNote] = useState('');
  const [unknown, setUnknown] = useState([]);
  const [matched, setMatched] = useState([]);
  const [showInfo, setShowInfo] = useState(false);
  const [lexQuery, setLexQuery] = useState('');
  const [fullscreen, setFullscreen] = useState(true) // fullscreen default (Dec 21 2026), no FULL/minimize button;
  const [wrapCycle, setWrapCycle] = useState(true);
  const rig = useRef({ mode: 'walk', joyX: 0, joyY: 0 });
  const joyBase = useRef(null);
  const joyKnob = useRef(null);
  const draggingJoy = useRef(false);

  useEffect(() => { rig.current.mode = mode; }, [mode]);
  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const beginDream = useCallback((text) => {
    const prompt = (text || '').trim();
    if (!prompt) return;
    const result = parseDream(prompt);
    setScene(result.scene);
    setMatched(result.matched);
    setUnknown(result.unknown);
    setNote(result.matched.length
      ? `Built here, instantly, from ${result.matched.length} known word(s): ${result.matched.join(', ')}.`
      : 'No known words in that yet. Name things — a castle, a red dragon, three golden keys.');
    setPhase('dreaming');
  }, []);

  const direct = useCallback(() => {
    const instruction = command.trim();
    if (!instruction) return;
    const result = directDream(instruction, scene);
    setScene(result.scene);
    setUnknown(result.unknown || []);
    setNote(result.note || '');
    setCommand('');
  }, [command, scene]);

  const surprise = useCallback(() => {
    const text = randomSurprise(dreamText);
    setDreamText(text);
    beginDream(text);
  }, [dreamText, beginDream]);

  const newDream = useCallback(() => {
    setPhase('intro'); setDreamText(''); setCommand(''); setNote(''); setUnknown([]); setMatched([]);
    setScene(normalizeScene(DEFAULT_SCENE));
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  const joyMove = (e) => {
    const base = joyBase.current;
    if (!base || !draggingJoy.current) return;
    const rect = base.getBoundingClientRect();
    let dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    let dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    rig.current.joyX = dx; rig.current.joyY = dy;
    if (joyKnob.current) joyKnob.current.style.transform = `translate(${dx * 26}px, ${dy * 26}px)`;
  };
  const joyEnd = () => {
    draggingJoy.current = false; rig.current.joyX = 0; rig.current.joyY = 0;
    if (joyKnob.current) joyKnob.current.style.transform = 'translate(0px, 0px)';
  };

  const lexResults = searchLexicon(lexQuery, 18);

  return (
    <main className="de-root">
      <div className="de-canvas"><DreamCanvas scene={scene} rig={rig} wrapCycle={wrapCycle} /></div>

      <header className="de-topbar">
        <Link href="/" className="de-back" aria-label="Back to the hub">‹</Link>
        <div className="de-title">DREAM ENGINE</div>
        <div className="de-orbs">
          {phase === 'dreaming' && <>
            <Orb label="SOUND" glyph="♪" onClick={() => { const n = playSceneSounds(scene); setNote(n.length ? `Dream sounds: ${n.join(', ')}.` : 'No sounds in this dream yet.'); }} />
          </>}
          <Orb label="INFO" glyph="i" active={showInfo} onClick={() => { setShowInfo((v) => !v); if (!showInfo) setTimeout(() => setShowInfo(false), USER_WORLD_INFO_FADE_MS); }} />
          
        </div>
      </header>

      {phase === 'dreaming' && (
        <div className="de-mood">
          <div className="de-mood-label">{scene.mood.label}</div>
          <div className="de-mood-reading">{scene.mood.reading}</div>
          <div className="de-mood-meta">{scene.objects.length} forms · {scene.environment.timeOfDay} · ground of {scene.environment.groundType}</div>
          {unknown.length > 0 && <div className="de-unknown">Not in the dictionary yet: {unknown.join(', ')}</div>}
        </div>
      )}
      {note && phase === 'dreaming' && <div className="de-note">{note}</div>}

      {showInfo && (
        <aside className="de-info">
          <h2>The dream dictionary, on this device</h2>
          <p>Plain and simple: your words are looked up in a book compiled into Olympus itself.
            No web search, no waiting, no key needed. Each word knows its shape, size,
            material, sound, and — for {COVERAGE.translated} of them — its French and Spanish names.</p>
          <ul>
            <li>{COVERAGE.words} words ({COVERAGE.forms} forms with plurals and translations)</li>
            <li>{COVERAGE.archetypes} 3D shapes · {COVERAGE.materials} materials/textures · {COVERAGE.colors} colours</li>
            <li>{COVERAGE.sounds} synth sounds · {COVERAGE.sizeWords} size words</li>
            <li>Every object part carries 4 wraps that blend into each other on a 9-second dream-flow breath — WRAPS orb turns it off</li>
          </ul>
          <p>Try: “a giant red dragon over a crystal castle, three golden keys, violet sky” —
            then direct it: “add a waterfall”, “remove the dragon”, “make the sky gold”, “bigger”.</p>
          <input className="de-lex-search" placeholder="Search the dictionary…" value={lexQuery}
            onChange={(e) => setLexQuery(e.target.value)} />
          <div className="de-lex-list">
            {lexResults.map((e) => (
              <button key={e.word} type="button" className="de-lex-row"
                onClick={() => { setDreamText((t) => `${t} ${e.word}`.trim()); setShowInfo(false); }}>
                <b>{e.word}</b>
                <span>{e.archetype} · {e.size.join('×')} m · {e.material} · {e.sound}
                  {e.fr ? ` · fr ${e.fr}` : ''}{e.es ? ` · es ${e.es}` : ''}</span>
              </button>
            ))}
          </div>
          <p className="de-info-foot">Tap a word to add it to your dream. Words we don’t know are named, never faked.</p>
        </aside>
      )}

      {phase === 'intro' && (
        <div className="de-intro-wrap">
          <section className="de-intro">
            <div className="de-kicker">WORKS ON THIS DEVICE · NO WAITING</div>
            <h1>Describe your dream.<br />Step inside it.</h1>
            <p className="de-sub">Name things and they appear: colours, sizes, materials, counts and places all count.
              The dictionary lives inside Olympus — {COVERAGE.words} words and growing.</p>
            <textarea className="de-textarea" rows={4} maxLength={1200}
              placeholder="A giant red dragon over a crystal castle, three golden keys floating, violet sky…"
              value={dreamText} onChange={(e) => setDreamText(e.target.value)} />
            <div className="de-chips">
              {EXAMPLE_DREAMS.slice(0, 4).map((d) => (
                <button key={d} type="button" className="de-chip" onClick={() => setDreamText(d)}>
                  {d.length > 64 ? `${d.slice(0, 64)}…` : d}
                </button>
              ))}
            </div>
            <div className="de-intro-orbs">
              <Orb label="ENTER" glyph="☾" disabled={!dreamText.trim()} onClick={() => beginDream(dreamText)} />
              <Orb label="SURPRISE" glyph="✦" onClick={surprise} />
              <Orb label="WORDS" glyph="Aa" onClick={() => setShowInfo(true)} />
            </div>
            <p className="de-foot">Walk: WASD / arrows or joystick · drag to look · Shift to hurry</p>
          </section>
        </div>
      )}

      {phase === 'dreaming' && (
        <div className="de-direct-wrap">
          <div className="de-direct">
            <input className="de-command" maxLength={600}
              placeholder="Direct it… “add a waterfall”, “make the sky gold”, “remove the dragon”"
              value={command} onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') direct(); }} />
            <Orb label="DIRECT" glyph="➤" disabled={!command.trim()} onClick={direct} />
          </div>
        </div>
      )}

      {/* WALK / ORBIT / NEW / WRAPS live inside the REALM orb panel
          (Merlin, Dec 21 2026). The core stays mounted while dreaming
          so WALK stays reachable from orbit; the joystick itself only
          shows in walk mode (onMove off in orbit), as before. */}
      {phase === 'dreaming' && (
        <ControlsCore world="dream-engine" topOffsetPx={64}
          onMove={mode === 'walk' ? (x, y) => { rig.current.joyX = x; rig.current.joyY = -y; } : undefined}>
          <Orb label="WALK" glyph="👣" active={mode === 'walk'} onClick={() => setMode('walk')} />
          <Orb label="ORBIT" glyph="◉" active={mode === 'orbit'} onClick={() => setMode('orbit')} />
          <Orb label="NEW" glyph="↺" onClick={newDream} />
          <Orb label="WRAPS" glyph="◐" active={wrapCycle} onClick={() => { setWrapCycle((w) => !w); setNote(wrapCycle ? 'Wrap cycling off — every part keeps its first wrap.' : 'Wrap cycling on — each part blends to its next wrap on the dream-flow breath.'); }} />
        </ControlsCore>
      )}

      <style jsx>{`
        .de-root{position:fixed;inset:0;overflow:hidden;background:#07050f;color:#ece7ff;font-family:'Segoe UI',system-ui,sans-serif;user-select:none;-webkit-user-select:none}
        .de-canvas{position:absolute;inset:0}
        .de-loading{height:100%;display:flex;align-items:center;justify-content:center;color:#b7a8ff;background:radial-gradient(ellipse at 50% 40%,#1b1440,#07050f 70%)}
        .de-topbar{position:absolute;top:0;left:0;right:0;z-index:12;display:flex;align-items:flex-start;gap:10px;padding:10px 12px;background:rgba(7,5,15,.92)}
        .de-back{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#cfc4ff;background:rgba(38,28,84,.7);border:1px solid rgba(150,130,255,.45);font-size:26px;text-decoration:none;flex-shrink:0}
        .de-title{font-family:Orbitron,'Segoe UI',sans-serif;font-weight:700;letter-spacing:.18em;font-size:15px;padding-top:12px;color:#f3efff;text-shadow:0 0 18px rgba(150,120,255,.8);white-space:nowrap}
        .de-orbs{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
        .de-orb-wrap{display:flex;flex-direction:column;align-items:center;gap:2px;width:52px}
        .de-orb{width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,217,138,.55);background:radial-gradient(circle at 35% 30%,#4a3a8f,#1c1444);color:#ffe9b0;font-size:17px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
        .de-orb:active,.de-orb.active{background:radial-gradient(circle at 35% 30%,#ffd98a,#b97e2e);color:#1a1030}
        .de-orb:disabled{opacity:.45;cursor:default}
        .de-orb-label{font-size:8.5px;letter-spacing:.12em;color:#cfc4ff;text-align:center}
        .de-mood{position:absolute;top:86px;left:12px;z-index:9;max-width:min(340px,72vw);padding:11px 13px;border-radius:16px;background:rgba(16,10,38,.82);border:1px solid rgba(150,130,255,.35)}
        .de-mood-label{font-family:Orbitron,sans-serif;font-size:13px;letter-spacing:.12em;color:#ffd98a;text-transform:uppercase}
        .de-mood-reading{margin-top:4px;font-size:13px;line-height:1.45;color:#e6defc}
        .de-mood-meta{margin-top:6px;font-size:10.5px;letter-spacing:.08em;color:#9789c9;text-transform:uppercase}
        .de-unknown{margin-top:6px;font-size:12px;color:#ffb3c8;line-height:1.4}
        .de-note{position:absolute;top:86px;right:12px;z-index:9;max-width:min(300px,62vw);padding:9px 11px;border-radius:12px;font-size:12.5px;line-height:1.4;background:rgba(20,34,24,.88);border:1px solid rgba(140,255,190,.45);color:#d7ffe2}
        .de-info{position:absolute;top:86px;right:12px;z-index:14;width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 190px);overflow-y:auto;padding:16px;border-radius:18px;background:rgba(14,9,34,.97);border:1px solid rgba(255,217,138,.45);box-shadow:0 18px 60px rgba(0,0,0,.6)}
        .de-info h2{margin:0 0 8px;font-size:16px;color:#ffd98a}
        .de-info p,.de-info li{font-size:13px;line-height:1.5;color:#ddd4fb}
        .de-info ul{margin:8px 0;padding-left:18px}
        .de-lex-search{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:12px;border:1px solid rgba(150,130,255,.5);background:rgba(7,5,20,.85);color:#f2edff;font-size:14px;outline:none}
        .de-lex-list{display:flex;flex-direction:column;gap:6px;margin-top:10px}
        .de-lex-row{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;padding:8px 10px;border-radius:10px;border:1px solid rgba(150,130,255,.3);background:rgba(38,28,84,.45);color:#ece7ff;cursor:pointer}
        .de-lex-row span{font-size:11.5px;color:#a99ae0}
        .de-info-foot{font-size:12px;color:#8d7fc0}
        .de-intro-wrap{position:absolute;inset:0;z-index:8;display:flex;align-items:flex-start;justify-content:center;padding:92px 16px 16px;overflow-y:auto;background:radial-gradient(ellipse at 50% 120%,rgba(30,20,80,.25),rgba(4,2,10,.5) 75%)}
        .de-intro{width:min(620px,100%);padding:26px 24px 20px;border-radius:26px;background:linear-gradient(160deg,rgba(26,18,64,.94),rgba(10,7,28,.96));border:1px solid rgba(160,140,255,.45);box-shadow:0 24px 80px rgba(0,0,0,.65)}
        .de-kicker{font-family:Orbitron,sans-serif;font-size:10.5px;letter-spacing:.26em;color:#ffd98a}
        .de-intro h1{margin:10px 0 8px;font-family:Orbitron,sans-serif;font-size:clamp(25px,5vw,37px);line-height:1.15;color:#f6f2ff}
        .de-sub{margin:0 0 14px;font-size:14.5px;line-height:1.55;color:#c9bdf2}
        .de-textarea{width:100%;box-sizing:border-box;resize:vertical;min-height:92px;padding:13px;border-radius:16px;font-size:15px;line-height:1.5;color:#f2edff;background:rgba(7,5,20,.8);border:1px solid rgba(150,130,255,.45);outline:none;user-select:text;-webkit-user-select:text}
        .de-textarea:focus{border-color:#ffd98a}
        .de-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:11px}
        .de-chip{padding:7px 11px;border-radius:999px;font-size:12px;text-align:left;color:#cfc4ff;background:rgba(52,38,110,.55);border:1px solid rgba(150,130,255,.35);cursor:pointer}
        .de-intro-orbs{display:flex;gap:14px;margin-top:18px}
        .de-intro-orbs .de-orb{width:58px;height:58px;font-size:21px}
        .de-foot{margin:14px 0 0;font-size:12px;color:#8d7fc0}
        .de-direct-wrap{position:absolute;left:0;right:0;bottom:0;z-index:11;display:flex;justify-content:center;padding:8px 12px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(7,5,15,.92),rgba(7,5,15,0))}
        .de-direct{width:min(680px,100%);display:flex;align-items:center;gap:10px;padding:7px 10px 7px 14px;border-radius:20px;background:rgba(16,10,38,.9);border:1px solid rgba(150,130,255,.45)}
        .de-command{flex:1;min-width:0;background:transparent;border:none;outline:none;color:#f2edff;font-size:14.5px;user-select:text;-webkit-user-select:text}
        .de-command::placeholder{color:#7d6fb3}
        .de-joy{position:absolute;left:16px;bottom:104px;z-index:10;width:104px;height:104px;border-radius:50%;background:rgba(30,22,70,.45);border:1px solid rgba(150,130,255,.5);display:none;align-items:center;justify-content:center;touch-action:none}
        .de-joy-knob{width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#cfc0ff,#6a54c9);pointer-events:none}
        @media (pointer:coarse){.de-joy{display:flex}}
        @media (max-width:640px){.de-title{font-size:12.5px;letter-spacing:.1em}.de-mood{top:150px}.de-note{display:none}.de-info{top:150px}}
      `}</style>
      <MuseEngineChat engine="dream-engine" title="Dream Engine"
        context={{ dreamText, mode, matched }} accent="#a855f7" />
    </main>
  );
}
