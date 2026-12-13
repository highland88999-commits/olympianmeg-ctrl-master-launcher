'use client';
// components/solar/TexturePicker.jsx
// THE TEXTURE PICKER (Solar Suite Round 2; plan §7, DECIDED
// Dec 9): a table of texture-filled squares — like a colour hex
// picker, only textures. Tap a square and it expands underneath,
// showing the texture LIVE ON THE ACTUAL COMPONENT it would dress
// (planet surface / building wall / landscape ground / hull),
// with a select button that applies it to that component only.
// The custom-graphics square sits at the end of the table
// (Round 7, plan §6): tap it and the upload expands underneath
// — JPEG/PNG/WebP up to 8 MB, private to your planet, never in
// the catalog, visitors who see it can report it (takedown
// first). It dresses from-scratch planet surfaces; elsewhere
// the square says why plainly.
//
// Wraps are mirrored in every edge and their light animates in
// the scene (lib/solar/render.js); the preview drifts the same
// way so the pick reads alive before it is applied.

import { useEffect, useMemo, useState } from 'react';
import { pickerWraps, CUSTOM_GRAPHICS_HOOK } from '@/lib/solar/wraps';
import {
  uploadCustomGraphic, listMyCustomGraphics, deleteCustomGraphic,
  CUSTOM_GRAPHIC_ACCEPT,
} from '@/lib/solar/custom-graphics-client';

const PAGE = 60;

const chipStyle = (active) => ({
  border: `1px solid ${active ? '#67e8f9' : 'rgba(103,232,249,0.3)'}`,
  background: active ? 'rgba(8,145,178,0.35)' : 'rgba(10,18,36,0.7)',
  color: '#e8f2ff', borderRadius: 999, padding: '6px 12px',
  fontSize: 13, cursor: 'pointer',
});

// The live preview shape per component: a planet is a sphere, a
// wall is a panel, landscape is ground, a hull is rounded.
function previewStyle(component, file) {
  const base = {
    width: 132, height: 132, flex: '0 0 auto',
    backgroundImage: `url(${file})`,
    backgroundSize: '200% 200%',
    animation: 'solarWrapDrift 14s linear infinite alternate',
    border: '1px solid rgba(103,232,249,0.45)',
    boxShadow: 'inset -18px -12px 34px rgba(0,0,0,0.55), inset 10px 10px 24px rgba(255,255,255,0.18)',
  };
  if (component === 'planet-surface') return { ...base, borderRadius: '50%' };
  if (component === 'landscape-ground') {
    return { ...base, height: 84, borderRadius: '50%', transform: 'scaleY(0.82)' };
  }
  if (component === 'vehicle-hull') return { ...base, borderRadius: '46% 54% 52% 48% / 58% 58% 42% 42%' };
  return { ...base, borderRadius: 12 };
}

export default function TexturePicker({
  element = null,
  component = 'planet-surface',
  componentLabel = 'planet surface',
  currentWrapId = null,
  onSelect,
  // Round 7: { enabled, reason, currentGraphicId, onApply,
  // onRemove } — enabled only on a from-scratch planet surface
  // (the decided scope); reason says why not, in plain words.
  customGraphic = null,
}) {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const [customOpen, setCustomOpen] = useState(false);
  const [customFile, setCustomFile] = useState(null);
  const [customStatus, setCustomStatus] = useState('');
  const [customBusy, setCustomBusy] = useState(false);
  const [myGraphics, setMyGraphics] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const customEnabled = !!(customGraphic && customGraphic.enabled);

  useEffect(() => {
    if (!customOpen || !customEnabled) return undefined;
    let cancelled = false;
    listMyCustomGraphics().then((result) => {
      if (cancelled) return;
      if (result.status === 'ok') setMyGraphics(result.graphics);
      else setCustomStatus(result.message || 'Your graphics could not be loaded.');
    });
    return () => { cancelled = true; };
  }, [customOpen, customEnabled]);

  async function handleUpload() {
    if (!customFile || customBusy) return;
    setCustomBusy(true);
    setCustomStatus('Uploading your picture…');
    const result = await uploadCustomGraphic(customFile);
    setCustomBusy(false);
    if (result.status !== 'ok') {
      setCustomStatus(result.message || 'That upload did not work.');
      return;
    }
    setCustomFile(null);
    setMyGraphics((prev) => [result.graphic, ...(prev || [])]);
    setCustomStatus('Your picture is in — it now dresses this surface.');
    if (customGraphic.onApply) customGraphic.onApply(result.graphic);
  }

  async function handleDelete(graphic) {
    if (customBusy) return;
    setCustomBusy(true);
    const result = await deleteCustomGraphic(graphic.id);
    setCustomBusy(false);
    setConfirmDeleteId(null);
    if (result.status !== 'ok') {
      setCustomStatus(result.message || 'That graphic could not be deleted.');
      return;
    }
    setMyGraphics((prev) => (prev || []).filter((g) => g.id !== graphic.id));
    setCustomStatus('Deleted for good. Any planet wearing it shows the wrap underneath.');
    if (customGraphic.currentGraphicId === graphic.id && customGraphic.onRemove) {
      customGraphic.onRemove();
    }
  }

  const wraps = useMemo(
    () => pickerWraps({ element, search }),
    [element, search],
  );
  const visible = wraps.slice(0, shown);
  const expanded = wraps.find((t) => t.id === expandedId) || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{'@keyframes solarWrapDrift { from { background-position: 0% 0%; } to { background-position: 60% 40%; } }'}</style>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, opacity: 0.9 }}>
          Dressing the <strong>{componentLabel}</strong> — tap a square, see it live, select applies it.
        </span>
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }}
          placeholder="Search textures…"
          aria-label="Search textures"
          style={{
            flex: 1, minWidth: 140, background: '#0a1224', color: '#e8f2ff',
            border: '1px solid rgba(103,232,249,0.3)', borderRadius: 999,
            padding: '7px 12px', fontSize: 13,
          }}
        />
      </div>

      <div
        role="listbox"
        aria-label={`Texture table for the ${componentLabel}`}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(52px, 1fr))',
          gap: 6,
        }}
      >
        {visible.map((t) => {
          const active = expandedId === t.id;
          const current = currentWrapId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="option"
              aria-selected={active}
              aria-label={`${t.name}${current ? ' (worn now)' : ''}`}
              title={t.name}
              onClick={() => setExpandedId(active ? null : t.id)}
              style={{
                aspectRatio: '1 / 1', padding: 0, cursor: 'pointer',
                borderRadius: 8, overflow: 'hidden', position: 'relative',
                border: `2px solid ${active ? '#67e8f9' : current ? '#fbbf24' : 'rgba(103,232,249,0.22)'}`,
                backgroundImage: `url(${t.file})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
                backgroundColor: '#16213c',
              }}
            >
              {current && (
                <span aria-hidden="true" style={{
                  position: 'absolute', right: 2, top: 2, fontSize: 11,
                  color: '#fbbf24', textShadow: '0 1px 3px #000',
                }}>✓</span>
              )}
            </button>
          );
        })}
        {/* Your own graphic (Round 7): tap to expand the upload. */}
        <button
          type="button"
          aria-expanded={customOpen}
          aria-label={`${CUSTOM_GRAPHICS_HOOK.label} — ${customEnabled
            ? CUSTOM_GRAPHICS_HOOK.note
            : (customGraphic && customGraphic.reason) || CUSTOM_GRAPHICS_HOOK.note}`}
          title={customEnabled
            ? CUSTOM_GRAPHICS_HOOK.note
            : (customGraphic && customGraphic.reason) || CUSTOM_GRAPHICS_HOOK.note}
          onClick={() => { setCustomOpen((o) => !o); setExpandedId(null); }}
          style={{
            aspectRatio: '1 / 1', padding: 4, cursor: 'pointer',
            borderRadius: 8,
            border: `2px dashed ${customOpen ? '#e879f9' : 'rgba(232,121,249,0.55)'}`,
            background: 'rgba(40,10,48,0.6)', color: '#f0abfc',
            fontSize: 10, lineHeight: 1.25,
          }}
        >
          Your own graphic{customGraphic && customGraphic.currentGraphicId ? ' ✓' : ''}
        </button>
      </div>

      {expanded && (
        <div
          aria-live="polite"
          style={{
            border: '1px solid rgba(103,232,249,0.4)', borderRadius: 14,
            background: 'rgba(10,18,36,0.9)', padding: 12,
            display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap',
          }}
        >
          <div aria-hidden="true" style={previewStyle(component, expanded.file)} />
          <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{expanded.name}</div>
            <div style={{ fontSize: 13, opacity: 0.9 }}>
              Live on the {componentLabel} — mirrored in every edge, light animated.
              {currentWrapId === expanded.id ? ' This is the one it wears now.' : ''}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                style={chipStyle(true)}
                onClick={() => { if (onSelect) onSelect(expanded.id); }}
              >
                Select for the {componentLabel}
              </button>
              <button type="button" style={chipStyle(false)} onClick={() => setExpandedId(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {customOpen && (
        <div
          aria-live="polite"
          style={{
            border: '1px solid rgba(232,121,249,0.45)', borderRadius: 14,
            background: 'rgba(24,8,32,0.92)', padding: 12,
            display: 'flex', flexDirection: 'column', gap: 8,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 15 }}>Your own graphic</div>
          {customEnabled ? (
            <>
              <div style={{ fontSize: 13, opacity: 0.92, lineHeight: 1.5 }}>
                Bring your own picture for the {componentLabel} — JPEG, PNG or
                WebP, up to 8 MB. It stays private to your planet: never in the
                house catalog, never in any public list, only seen by people who
                visit your system. Anyone who sees it can report it, and a report
                hides it at once while the house reviews it.
              </div>
              {customGraphic.currentGraphicId && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: 13 }}>This surface wears your own graphic now.</span>
                  <button
                    type="button"
                    style={chipStyle(false)}
                    onClick={() => { if (customGraphic.onRemove) customGraphic.onRemove(); }}
                  >
                    Take my graphic off
                  </button>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="file"
                  accept={CUSTOM_GRAPHIC_ACCEPT}
                  aria-label="Pick your picture"
                  onChange={(e) => setCustomFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
                  style={{ fontSize: 13, maxWidth: '100%' }}
                />
                <button
                  type="button"
                  style={chipStyle(!!customFile && !customBusy)}
                  disabled={!customFile || customBusy}
                  onClick={handleUpload}
                >
                  {customBusy ? 'Working…' : 'Upload and wear it'}
                </button>
              </div>
              {myGraphics && myGraphics.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>Your graphics</div>
                  {myGraphics.map((g) => (
                    <div key={g.id} style={{
                      display: 'flex', gap: 8, flexWrap: 'wrap',
                      alignItems: 'center', fontSize: 13,
                    }}>
                      <span style={{ flex: 1, minWidth: 140 }}>
                        {g.name}
                        {g.status === 'hidden' ? ' — hidden while the house reviews a report' : ''}
                        {g.status === 'removed' ? ' — removed by the house' : ''}
                        {g.status === 'uploading' ? ' — still uploading' : ''}
                        {customGraphic.currentGraphicId === g.id ? ' — worn here now' : ''}
                      </span>
                      {g.status === 'ready' && customGraphic.currentGraphicId !== g.id && (
                        <button
                          type="button"
                          style={chipStyle(false)}
                          onClick={() => { if (customGraphic.onApply) customGraphic.onApply(g); }}
                        >
                          Wear this one
                        </button>
                      )}
                      {confirmDeleteId === g.id ? (
                        <>
                          <span>Delete for good?</span>
                          <button type="button" style={chipStyle(true)} onClick={() => handleDelete(g)}>
                            Yes, delete it
                          </button>
                          <button type="button" style={chipStyle(false)} onClick={() => setConfirmDeleteId(null)}>
                            Keep it
                          </button>
                        </>
                      ) : (
                        <button type="button" style={chipStyle(false)} onClick={() => setConfirmDeleteId(g.id)}>
                          Delete
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: 13, opacity: 0.92, lineHeight: 1.5 }}>
              {(customGraphic && customGraphic.reason)
                || 'Your own graphic dresses a from-scratch planet surface.'}
            </div>
          )}
          {customStatus && (
            <div role="status" style={{ fontSize: 13 }}>{customStatus}</div>
          )}
          <div>
            <button type="button" style={chipStyle(false)} onClick={() => setCustomOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {wraps.length > shown && (
        <div>
          <button type="button" style={chipStyle(false)} onClick={() => setShown((n) => n + PAGE)}>
            Show more textures ({wraps.length - shown} more)
          </button>
        </div>
      )}
      {wraps.length === 0 && (
        <div style={{ fontSize: 13, opacity: 0.9 }}>No textures match that search.</div>
      )}
    </div>
  );
}
