// components/greeting-globes/GreetingGlobeCustomizer.jsx — the
// Greeting Globes customizer: occasion, note, look, video, song,
// spell-check, the condolences storm controls, and the hosting choice.
//
// Shape (plan §3.3 + §5): the globe's menus live inside an orb that
// is minimizable and expandable; sections live inside an orb menu
// inside the orb menu, grouped by function type — the section orbs
// (NOTE / LOOK / VIDEO / SONG / STORM / SHARE) sit at the top of the
// panel and show one section at a time. Plain circles per the house
// orb law. The background behind each menu reflects the season or
// occasion it is associated with (menuBackdropFor).
//
// The parchment starts BLANK by default — the buyer writes their own
// words, nothing pre-filled. The note keeps the buyer's exact
// characters; Gemini spell-check returns SUGGESTIONS the buyer taps
// to accept or ignores — never a silent rewrite. The song is the
// buyer's OWN recording only — no lifted chart songs — and a sympathy
// globe ships silent unless the buyer deliberately adds a gentle one
// (the customizer warns in plain words).
//
// Controlled: the page owns the draft + the file uploads + the save;
// this component renders the panel. `isNew` marks the creation flow
// (occasion picker + hosting choice + the $1.00 line); editing an
// existing globe shows the occasion as fixed text.

import {
  NOTE_ALIGNMENTS, NOTE_FONTS, NOTE_SIZES, PARCHMENT_BGS,
  GLOBE_BG_PRESETS, applySuggestion,
} from '@/lib/krampus/custom';
import {
  CATEGORIES, menuBackdropFor, songWarningFor, isSympathyCategory,
  LIGHTNING_COUNTS, LIGHTNING_INTENSITIES, lightningMeterFor,
} from '@/lib/greeting-globes/categories';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import GlobePreview from '@/components/greeting-globes/GlobePreview';
import { wrapBackground } from '@/lib/greeting-globes/wraps';

const SECTIONS = [
  { key: 'preview', label: 'VIEW', icon: '🔮' },
  { key: 'note', label: 'NOTE', icon: '📜' },
  { key: 'look', label: 'LOOK', icon: '🎨' },
  { key: 'video', label: 'VIDEO', icon: '🎬' },
  { key: 'song', label: 'SONG', icon: '🎵' },
  { key: 'storm', label: 'STORM', icon: '⚡' },
  { key: 'share', label: 'SHARE', icon: '🎁' },
];

export default function GreetingGlobeCustomizer(props) {
  const {
    open, minimized, onMinimize, onExpand, onClose,
    draft, onDraftChange, busy, msg,
    spellSuggestions, spellBusy, spellMsg,
    onCheckSpelling, onAcceptSuggestion, onIgnoreSuggestion,
    isNew, section, onSectionChange,
    videoFileRef, songFileRef, noteBgImageFileRef, globeBgImageFileRef, photoFileRef,
    onSave,
  } = props;
  if (!open || !draft) return null;
  const category = draft.category || 'birthday';
  const isSympathy = isSympathyCategory(category);
  const warning = songWarningFor(category);
  const backdrop = menuBackdropFor(category);
  const visibleSections = isSympathy ? SECTIONS : SECTIONS.filter((s) => s.key !== 'storm');
  const activeSection = visibleSections.some((s) => s.key === section) ? section : 'note';

  // Minimized to one orb: tap it to open the full customizer.
  if (minimized) {
    return (
      <OrbButton
        accent="#b8860b"
        size={56}
        ariaLabel="Open the globe customizer"
        onClick={onExpand}
        style={{ position: 'absolute', right: 14, bottom: 'calc(312px + env(safe-area-inset-bottom))', zIndex: 22, pointerEvents: 'auto' }}
      >
        <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>✏️</span>
        <OrbLabel>EDIT</OrbLabel>
      </OrbButton>
    );
  }

  const set = (patch) => onDraftChange({ ...draft, ...patch });
  const pill = (active) => ({
    flex: 1, padding: '8px 0', borderRadius: 999,
    border: active ? '2px solid #ffd97a' : '2px solid #33415e',
    background: active ? '#b8860b' : 'transparent',
    color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer',
  });

  return (
    <div role="dialog" aria-label="Customize this globe" style={{ position: 'absolute', inset: 0, zIndex: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2,4,10,0.72)', padding: 16 }}>
      <div style={{ width: 'min(440px, 100%)', maxHeight: '86dvh', overflow: 'auto', background: backdrop, backgroundColor: '#10182e', border: '1px solid #b8860b', userSelect: 'none', WebkitUserSelect: 'none', borderRadius: 16, padding: 20, color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>{isNew ? 'Make a greeting globe' : 'Customize your globe'}</h2>
          <span style={{ display: 'flex', gap: 4 }}>
            <button type="button" aria-label="Minimize the customizer" onClick={onMinimize} style={{ border: '1px solid #33415e', background: 'rgba(0,0,0,0.4)', color: '#fff', borderRadius: 999, width: 30, height: 30, fontSize: 16, cursor: 'pointer', lineHeight: 1 }}>—</button>
            <button type="button" aria-label="Close the customizer" onClick={onClose} style={{ border: '1px solid #33415e', background: 'rgba(0,0,0,0.4)', color: '#fff', borderRadius: 999, width: 30, height: 30, fontSize: 16, cursor: 'pointer', lineHeight: 1 }}>×</button>
          </span>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
          {isNew ? '$1.00 — pay once, share it with a friend. Your globe, your words.' : 'Your globe, your words.'}
        </p>

        {/* The inner orb menu: sections grouped by function type. */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }} role="tablist" aria-label="Customizer sections">
          {visibleSections.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={activeSection === s.key}
              onClick={() => onSectionChange(s.key)}
              style={{
                flex: 1, aspectRatio: '1', borderRadius: '50%',
                border: activeSection === s.key ? '2px solid #ffd97a' : '2px solid rgba(255,255,255,0.5)',
                background: activeSection === s.key ? '#b8860b' : 'rgba(0,0,0,0.45)',
                color: '#fff', fontSize: 10, fontWeight: 700, cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
              }}
            >
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>{s.icon}</span>
              {s.label}
            </button>
          ))}
        </div>

        {activeSection === 'preview' && (
          <div key="preview">
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>PREVIEW — THE ACTUAL GLOBE</h3>
            <GlobePreview draft={draft} />
          </div>
        )}

        {activeSection === 'note' && (
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>NOTE</h3>
            <textarea
              value={draft.noteText}
              onChange={(e) => set({ noteText: e.target.value })}
              placeholder="Write your note here — it drops down as ink on parchment."
              rows={4}
              style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 12, border: '1px solid #33415e', background: '#050914', color: '#fff', fontSize: 14, marginBottom: 8, resize: 'vertical' }}
            />
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {NOTE_ALIGNMENTS.map((a) => (
                <button key={a} type="button" onClick={() => set({ noteAlign: a })} style={pill(draft.noteAlign === a)}>
                  {a}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {Object.entries(NOTE_FONTS).map(([key, f]) => (
                <button key={key} type="button" onClick={() => set({ noteFont: key })} style={pill(draft.noteFont === key)}>
                  {f.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
              {Object.entries(NOTE_SIZES).map(([key]) => (
                <button key={key} type="button" onClick={() => set({ noteSize: key })} style={pill(draft.noteSize === key)}>
                  {key === 's' ? 'Small' : key === 'm' ? 'Medium' : 'Large'}
                </button>
              ))}
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Parchment: {Object.keys(PARCHMENT_BGS).map((key) => (
              <button key={key} type="button" aria-label={`Parchment ${key}`} onClick={() => set({ noteBg: key })}
                style={{ width: 26, height: 26, borderRadius: '50%', border: draft.noteBg === key ? '2px solid #ffd97a' : '2px solid #33415e', background: PARCHMENT_BGS[key], cursor: 'pointer', marginRight: 6, verticalAlign: 'middle' }} />
            ))}
              <input type="color" aria-label="Pick your own parchment colour" value={/^#[0-9a-fA-F]{6}$/.test(draft.noteBg) ? draft.noteBg : '#f7ecd2'} onChange={(e) => set({ noteBg: e.target.value })} style={{ width: 26, height: 26, border: 'none', background: 'transparent', cursor: 'pointer', verticalAlign: 'middle', padding: 0 }} />
            </p>
            <input ref={noteBgImageFileRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
              onChange={(e) => set({ noteBgImageFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeNoteBgImage: false })} />
            <button type="button" onClick={() => noteBgImageFileRef.current && noteBgImageFileRef.current.click()}
              style={{ width: '100%', padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'rgba(0,0,0,0.45)', color: '#ffd97a', fontSize: 12, cursor: 'pointer', marginBottom: 14 }}>
              {draft.noteBgImageFile ? draft.noteBgImageFile.name : draft.noteBgImageUrl ? 'Parchment image set — replace' : 'Parchment image (faint, behind the words)'}
            </button>

            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>SPELL-CHECK</h3>
            <button type="button" onClick={onCheckSpelling} disabled={spellBusy || !draft.noteText.trim()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'rgba(0,0,0,0.45)', color: '#ffd97a', fontSize: 14, cursor: spellBusy ? 'wait' : 'pointer', marginBottom: 8 }}>
              {spellBusy ? 'CHECKING…' : 'Check spelling'}
            </button>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Suggestions only — nothing is rewritten unless you tap Accept. Your words stay yours.</p>
            {spellMsg && <p role="status" style={{ margin: '0 0 8px', fontSize: 13, color: '#ffd97a' }}>{spellMsg}</p>}
            {spellSuggestions.map((sug, i) => (
              <div key={`${sug.original}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 13 }}>
                <span style={{ flex: 1 }}><s style={{ color: '#ff9a9a' }}>{sug.original}</s> → <b>{sug.suggestion}</b></span>
                <button type="button" onClick={() => onAcceptSuggestion(sug, i)}
                  style={{ padding: '6px 12px', borderRadius: 999, border: 'none', background: '#b8860b', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Accept</button>
                <button type="button" onClick={() => onIgnoreSuggestion(i)}
                  style={{ padding: '6px 12px', borderRadius: 999, border: '1px solid #33415e', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer' }}>Ignore</button>
              </div>
            ))}
          </div>
        )}

        {activeSection === 'look' && (
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>LOOK</h3>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Backdrop behind your scene: {GLOBE_BG_PRESETS.map((hex) => (
              <button key={hex} type="button" aria-label={`Globe background ${hex}`} onClick={() => set({ globeBg: hex })}
                style={{ width: 26, height: 26, borderRadius: '50%', border: draft.globeBg === hex ? '2px solid #ffd97a' : '2px solid #33415e', background: hex, cursor: 'pointer', marginRight: 6, verticalAlign: 'middle' }} />
            ))}
              <input type="color" aria-label="Pick your own globe background colour" value={/^#[0-9a-fA-F]{6}$/.test(draft.globeBg) ? draft.globeBg : '#0a1226'} onChange={(e) => set({ globeBg: e.target.value })} style={{ width: 26, height: 26, border: 'none', background: 'transparent', cursor: 'pointer', verticalAlign: 'middle', padding: 0 }} />
              <button type="button" onClick={() => set({ globeBg: '' })} style={{ border: 'none', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', marginLeft: 6 }}>None</button>
            </p>
            <input ref={globeBgImageFileRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
              onChange={(e) => set({ globeBgImageFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeGlobeBgImage: false })} />
            <input ref={photoFileRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
              onChange={(e) => set({ photoFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removePhoto: false })} />
            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <button type="button" onClick={() => globeBgImageFileRef.current && globeBgImageFileRef.current.click()}
                style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'rgba(0,0,0,0.45)', color: '#ffd97a', fontSize: 12, cursor: 'pointer' }}>
                {draft.globeBgImageFile ? draft.globeBgImageFile.name : draft.globeBgImageUrl ? 'Backdrop image set — replace' : 'Backdrop image'}
              </button>
              <button type="button" onClick={() => photoFileRef.current && photoFileRef.current.click()}
                style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'rgba(0,0,0,0.45)', color: '#ffd97a', fontSize: 12, cursor: 'pointer' }}>
                {draft.photoFile ? draft.photoFile.name : draft.photoUrl ? 'Photo set — replace' : 'Your photo'}
              </button>
            </div>
            {(draft.globeBgImageUrl || draft.photoUrl) && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                {draft.globeBgImageUrl && (
                  <button type="button" onClick={() => set({ removeGlobeBgImage: true, globeBgImageFile: null })}
                    style={{ flex: 1, padding: '6px 0', border: 'none', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>
                    {draft.removeGlobeBgImage ? 'Backdrop image will be removed ✓' : 'Remove backdrop image'}
                  </button>
                )}
                {draft.photoUrl && (
                  <button type="button" onClick={() => set({ removePhoto: true, photoFile: null })}
                    style={{ flex: 1, padding: '6px 0', border: 'none', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>
                    {draft.removePhoto ? 'Photo will be removed ✓' : 'Remove the photo'}
                  </button>
                )}
              </div>
            )}
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              The scene inside your globe follows the occasion. Swap the occasion in SHARE to change the scene.
            </p>
          </div>
        )}

        {activeSection === 'video' && (
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>VIDEO</h3>
            <input ref={videoFileRef} type="file" accept="video/mp4" style={{ display: 'none' }}
              onChange={(e) => set({ videoFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeVideo: false })} />
            <button type="button" onClick={() => videoFileRef.current && videoFileRef.current.click()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'rgba(0,0,0,0.45)', color: '#ffd97a', fontSize: 14, cursor: 'pointer', marginBottom: 6 }}>
              {draft.videoFile ? draft.videoFile.name : draft.videoUrl ? 'Video set — replace it' : 'Add a video'}
            </button>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>One video, under 30 seconds and 720×720, MP4. It plays on the disc inside your globe.</p>
            {draft.videoUrl && (
              <button type="button" onClick={() => set({ removeVideo: true, videoFile: null })}
                style={{ border: 'none', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', marginBottom: 14 }}>
                {draft.removeVideo ? 'Video will be removed ✓' : 'Remove the video'}
              </button>
            )}
          </div>
        )}

        {activeSection === 'song' && (
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>SONG</h3>
            <input ref={songFileRef} type="file" accept="audio/mpeg,audio/aac,audio/mp4" style={{ display: 'none' }}
              onChange={(e) => set({ songFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeSong: false })} />
            <button type="button" onClick={() => songFileRef.current && songFileRef.current.click()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'rgba(0,0,0,0.45)', color: '#ffd97a', fontSize: 14, cursor: 'pointer', marginBottom: 6 }}>
              {draft.songFile ? draft.songFile.name : draft.songUrl ? 'Song set — replace it' : 'Add a song'}
            </button>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Your own recording — your voice, singing, playing an instrument. Under 5 MB and 3 minutes. No lifted chart songs. It plays once when someone opens your globe, then ends; they can replay it.</p>
            {warning && (
              <p role="status" style={{ margin: '0 0 6px', fontSize: 13, color: '#ffd97a', background: 'rgba(0,0,0,0.45)', borderRadius: 8, padding: '8px 10px' }}>{warning}</p>
            )}
            {draft.songUrl && (
              <button type="button" onClick={() => set({ removeSong: true, songFile: null })}
                style={{ border: 'none', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', marginBottom: 14 }}>
                {draft.removeSong ? 'Song will be removed ✓' : 'Remove the song'}
              </button>
            )}
          </div>
        )}

        {activeSection === 'storm' && isSympathy && (
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>LIGHTNING</h3>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              The clouds rain over the lady with the umbrella. Choose how the lightning strikes — not at all, once, twice, or three times — and how hard it hits.
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }} role="group" aria-label="How many lightning strikes">
              {LIGHTNING_COUNTS.map((n) => (
                <button key={n} type="button" aria-label={`${n === 0 ? 'No lightning' : `${n} lightning strike${n > 1 ? 's' : ''}`}`} onClick={() => set({ lightningCount: n })}
                  style={{
                    width: 52, height: 52, borderRadius: '50%',
                    border: draft.lightningCount === n ? '2px solid #ffd97a' : '2px solid rgba(255,255,255,0.5)',
                    background: draft.lightningCount === n ? '#3d4f63' : 'rgba(0,0,0,0.45)',
                    color: '#fff', fontSize: 18, fontWeight: 800, cursor: 'pointer',
                  }}>
                  {n}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }} role="group" aria-label="Lightning intensity">
              {Object.entries(LIGHTNING_INTENSITIES).map(([key, entry]) => (
                <button key={key} type="button" onClick={() => set({ lightningIntensity: key })} style={pill(draft.lightningIntensity === key)}>
                  {entry.label}
                </button>
              ))}
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              Intensity meter: {lightningMeterFor(draft.lightningIntensity)} / 100
              <span style={{ display: 'block', height: 8, borderRadius: 999, background: 'rgba(0,0,0,0.45)', marginTop: 4, overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: `${lightningMeterFor(draft.lightningIntensity)}%`, background: '#ffd97a', borderRadius: 999 }} />
              </span>
            </p>
          </div>
        )}

        {activeSection === 'share' && (
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>SHARE</h3>
            <label style={{ display: 'block', fontSize: 12, color: '#fff', marginBottom: 4, textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Who is this globe for?</label>
            <input
              type="text"
              value={draft.recipientName}
              onChange={(e) => set({ recipientName: e.target.value })}
              placeholder="Your friend's name"
              maxLength={80}
              style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 12, border: '1px solid #33415e', background: '#050914', color: '#fff', fontSize: 14, marginBottom: 12 }}
            />
            {isNew ? (
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#fff', marginBottom: 4, textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Occasion</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                  {CATEGORIES.map((c) => (
                    <button key={c.key} type="button" onClick={() => set({ category: c.key })}
                      style={{
                        padding: '6px 12px', borderRadius: 999,
                        border: draft.category === c.key ? '2px solid #ffd97a' : '2px solid rgba(255,255,255,0.5)',
                        background: draft.category === c.key ? '#b8860b' : 'rgba(0,0,0,0.45)',
                        color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      }}>
                      {c.label}
                    </button>
                  ))}
                </div>
                <label style={{ display: 'block', fontSize: 12, color: '#fff', marginBottom: 4, textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>Design</label>
                <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                  {[0, 1].map((v) => (
                    <button key={v} type="button" onClick={() => set({ variant: v })} style={pill(draft.variant === v)}>
                      Design {v + 1}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
                Occasion: <b>{(CATEGORIES.find((c) => c.key === category) || {}).label || category}</b> — the scene follows the occasion.
              </p>
            )}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#fff', marginBottom: 14, cursor: 'pointer', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              <input type="checkbox" checked={!!draft.hosted} onChange={(e) => set({ hosted: e.target.checked })} style={{ marginTop: 2 }} />
              <span>Host this globe in its occasion hall, so others can walk past and open it. If not, it lives on your shelf and by its share link only.</span>
            </label>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              One purchase, one globe, one share link — your friend opens it free with just the link, no sign-in.
            </p>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: 26, marginTop: 16 }}>
          <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <button type="button" onClick={onSave} disabled={busy} aria-label={isNew ? 'Save, then pay $1.00' : 'Save my globe'}
              style={{ ...wrapBackground('save-orb'), width: 62, height: 62, borderRadius: '50%', border: '2px solid #ffd97a', color: '#fff', fontSize: 22, cursor: busy ? 'wait' : 'pointer' }}>
              <span aria-hidden="true">{busy ? '…' : '⬇'}</span>
            </button>
            <span style={{ fontSize: 9, letterSpacing: 1.2, color: '#ffe9b0', fontWeight: 700 }}>{busy ? 'SAVING' : isNew ? 'SAVE · $1.00' : 'SAVE'}</span>
          </span>
          <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <button type="button" onClick={onClose} aria-label="Close the customizer"
              style={{ width: 62, height: 62, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.55)', background: 'rgba(5,9,20,0.92)', color: '#fff', fontSize: 22, cursor: 'pointer' }}>
              <span aria-hidden="true">×</span>
            </button>
            <span style={{ fontSize: 9, letterSpacing: 1.2, color: '#ffe9b0', fontWeight: 700 }}>CLOSE</span>
          </span>
        </div>
        {msg && (
          <p role="status" style={{ margin: '12px 0 0', fontSize: 13, color: '#ffd97a', textAlign: 'center' }}>{msg}</p>
        )}
      </div>
    </div>
  );
}

// Re-exported for the page's suggestion handling (the buyer taps
// Accept on one suggestion; the rest of the note is untouched).
export { applySuggestion };
