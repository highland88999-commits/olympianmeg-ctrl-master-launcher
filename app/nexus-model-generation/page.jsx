'use client';
// Nexus Model Generation — type a thing, get that thing.
// Built from the compiled Dream Lexicon on this device: dictionary, real
// sizes, materials and geometry. No random wireframes, no cloud, no keys.
// Glow (object shines) and Light (a sun lights it) are separate orbs,
// god-planet style. Ask your own Muse for a matching graphic wrap, then
// upload it back here as the model's skin preview.
import { useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { planModel, buildMuseWrapPrompt, modelToObj, COVERAGE } from '@/lib/model-generator/model';
import { wrapBackground } from '@/lib/model-generator/wraps';
import MuseEngineChat from '@/components/muse/MuseEngineChat';

const DreamCanvas = dynamic(() => import('@/components/dream-engine/DreamCanvas'), { ssr: false });

const EXAMPLES = ['crystal spire', 'dump truck', 'cathedral', 'eagle', 'glowing golden dragon', 'three golden keys'];

function Orb({ label, glyph, on, onClick, accent = '#f59e0b' }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={label}
      style={{ background: 'none', border: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: 2 }}>
      <span style={{ width: 58, height: 58, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 22,
        color: on ? '#140b04' : accent, background: on ? accent : 'rgba(20,14,6,.94)',
        border: `2px solid ${accent}`, boxShadow: on ? `0 0 18px ${accent}` : 'none' }}>{glyph}</span>
      <span style={{ fontSize: 11.5, fontWeight: 700, color: '#f5efe6' }}>{label}</span>
    </button>
  );
}

export default function NexusModelGenerationPage() {
  const [prompt, setPrompt] = useState('crystal spire');
  const [made, setMade] = useState(() => planModel('crystal spire'));
  const [glow, setGlow] = useState(false);
  const [light, setLight] = useState(false);
  const [note, setNote] = useState('');
  const [wrapUrl, setWrapUrl] = useState(null);
  const rig = useRef({ mode: 'orbit', joyX: 0, joyY: 0 });
  const fileRef = useRef(null);

  const plan = useMemo(() => planModel(made.prompt, { glow, lightSource: light }), [made, glow, light]);

  const make = (text) => {
    const t = String(text || '').trim();
    if (!t) return;
    setPrompt(t);
    setMade(planModel(t));
    setNote('');
  };

  const copyMusePrompt = async () => {
    const text = buildMuseWrapPrompt(plan);
    try {
      await navigator.clipboard.writeText(text);
      setNote('Copied. Paste it to your Muse, then upload the picture it makes back here.');
    } catch {
      setNote(text);
    }
  };

  const onWrapFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (wrapUrl) URL.revokeObjectURL(wrapUrl);
    setWrapUrl(URL.createObjectURL(f));
    setNote('Wrap loaded. That is your model skin — it stays on this device.');
  };

  const downloadObj = () => {
    const blob = new Blob([modelToObj(plan)], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olympus-model-${(plan.matched[0] || 'model')}.obj`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main style={S.page}>
      <div style={S.inner}>
        <header style={{ ...S.header, ...wrapBackground('header-plate', 0.9) }}>
          <p style={S.kicker}>Nexus Model Generation</p>
          <h1 style={S.h1}>Type a thing.<br />Get that thing.</h1>
          <p style={S.sub}>Built on this device from {COVERAGE.words} known words — real sizes, materials and shapes. Drag to turn it.</p>
        </header>

        <form style={{ ...S.panel, ...wrapBackground('prompt-panel') }}
          onSubmit={(e) => { e.preventDefault(); make(prompt); }}>
          <label style={S.label} htmlFor="mg-prompt">What should I make?</label>
          <input id="mg-prompt" style={S.input} value={prompt} maxLength={140}
            onChange={(e) => setPrompt(e.target.value)} placeholder="e.g. dump truck, eagle, cathedral" />
          <div style={S.orbRow}>
            <Orb label="Make it" glyph="✦" on onClick={() => make(prompt)} accent="#34d399" />
            <Orb label="Glow" glyph="◎" on={glow} onClick={() => setGlow(!glow)} />
            <Orb label="Light" glyph="☀" on={light} onClick={() => setLight(!light)} accent="#ffe9a8" />
            <Orb label="Download" glyph="↓" on={false} onClick={downloadObj} accent="#9fb8c8" />
          </div>
          <p style={S.hint}>Glow makes the object shine. Light adds a small sun above it. They are separate — use either, both, or neither.</p>
          <div style={S.examples}>
            {EXAMPLES.map((x) => (
              <button key={x} type="button" style={S.chip} onClick={() => make(x)}>{x}</button>
            ))}
          </div>
        </form>

        <div style={S.stage}>
          <DreamCanvas scene={plan.scene} rig={rig} showScreen={false} />
        </div>

        <section style={{ ...S.panel, ...wrapBackground('spec-panel') }} aria-label="What was made">
          {plan.fallback
            ? <p style={S.body}>I don&apos;t know {plan.unknown.length ? `“${plan.unknown.join(', ')}”` : 'that'} yet, so here is a crystal. Try naming a thing — a truck, an eagle, a castle.</p>
            : <p style={S.body}>Made: <strong>{plan.matched.join(', ')}</strong>{plan.unknown.length ? ` · I don't know “${plan.unknown.join(', ')}” yet` : ''}</p>}
          {plan.specs.map((s) => (
            <p key={s.word} style={S.spec}>
              <strong>{s.word}</strong> — {s.archetype} shape, about {s.sizeM.join(' × ')} m, {s.material} surface
              {s.geometry ? `, built from ${s.geometry.parts.join(', ')}` : ''}
              {s.fr ? ` · ${s.fr} / ${s.es}` : ''}
            </p>
          ))}
        </section>

        <section style={{ ...S.panel, ...wrapBackground('muse-panel') }} aria-label="Graphic wrap from your Muse">
          <h2 style={S.h2}>Skin it with your Muse</h2>
          <p style={S.body}>Copy one ready-made ask, paste it to your own Muse, and it paints a wrap that matches this model. Upload the picture back here.</p>
          <div style={S.orbRow}>
            <Orb label="Copy ask" glyph="⧉" on={false} onClick={copyMusePrompt} accent="#c084fc" />
            <Orb label="Upload wrap" glyph="↑" on={!!wrapUrl} onClick={() => fileRef.current && fileRef.current.click()} accent="#c084fc" />
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onWrapFile} aria-label="Upload graphic wrap" />
          {wrapUrl && <img src={wrapUrl} alt="Your graphic wrap" style={S.wrapImg} />}
          {note && <p style={S.note} role="status">{note}</p>}
        </section>
      </div>
      <MuseEngineChat engine="nexus-model-generation" title="Model Generator"
        context={{ prompt: plan.prompt, made: plan.matched, unknown: plan.unknown, glow, lightSource: light }} accent="#f59e0b" />
      <div aria-hidden="true" style={{ height: 'calc(4.5rem + env(safe-area-inset-bottom))' }} />
    </main>
  );
}

const S = {
  page: { minHeight: '100dvh', background: '#050507', color: '#f5efe6', fontFamily: 'system-ui,-apple-system,sans-serif', padding: '20px 14px 40px', boxSizing: 'border-box', overflowX: 'hidden' },
  inner: { maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 },
  header: { borderRadius: 16, padding: '26px 18px', textAlign: 'center', border: '1px solid rgba(245,158,11,.35)', paddingRight: 104 },
  kicker: { letterSpacing: 4, textTransform: 'uppercase', color: '#ffd700', fontSize: 11, margin: '0 0 8px' },
  h1: { fontSize: 'clamp(1.7rem,6vw,2.6rem)', margin: '0 0 8px', lineHeight: 1.1 },
  sub: { color: '#cfc8bd', fontSize: 14.5, lineHeight: 1.55, margin: 0 },
  panel: { borderRadius: 16, padding: '16px 16px 14px', border: '1px solid rgba(255,215,0,.22)' },
  label: { display: 'block', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#ffd700', marginBottom: 8 },
  input: { width: '100%', minHeight: 52, background: '#000', border: '1px solid #444', color: '#7dd7ff', borderRadius: 12, padding: '12px 14px', fontSize: 17, boxSizing: 'border-box', fontFamily: 'inherit' },
  orbRow: { display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', marginTop: 14 },
  hint: { color: '#b8b0a2', fontSize: 12.5, lineHeight: 1.5, textAlign: 'center', margin: '10px 0 0' },
  examples: { display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 },
  chip: { minHeight: 40, padding: '8px 14px', borderRadius: 999, border: '1px solid rgba(245,158,11,.5)', background: 'rgba(20,14,6,.94)', color: '#fdba74', fontSize: 13.5, cursor: 'pointer' },
  stage: { height: 'min(58dvh,520px)', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(53,196,216,.35)', background: '#0b1026' },
  h2: { fontSize: 19, margin: '0 0 6px', textAlign: 'center' },
  body: { fontSize: 14.5, lineHeight: 1.55, margin: '0 0 8px', textAlign: 'center' },
  spec: { fontSize: 13.5, lineHeight: 1.55, color: '#cfc8bd', margin: '4px 0', overflowWrap: 'anywhere' },
  note: { fontSize: 13, lineHeight: 1.55, color: '#d7ffe2', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 12 },
  wrapImg: { display: 'block', width: 'min(320px,100%)', margin: '14px auto 0', borderRadius: 12, border: '1px solid rgba(192,132,252,.5)' },
};
