'use client';

import React, { useMemo, useState } from 'react';
import { useI18n, LANGUAGES } from '../../lib/i18n';
import ALL_LANGUAGES from '../../lib/languages/catalog.js';
import { catalogStats, searchLanguages, translationPath, scriptLabel } from '../../lib/languages/index.js';
import { wrapBackground, collageWrap } from '../../lib/languages/wraps.js';
import {
  WORD_LIBRARY_CODES, wordsFor, libraryCoverage,
  translateFromLibrary, searchWords,
} from '../../lib/languages/word-library.js';

// ---------------------------------------------------------------------------
// LANGUAGES — every language on Earth, shown in its own script.
// Tapping one of the 34 supported app locales (7 human + 27 AI translations)
// switches the whole app to that language. The other 575 are populated
// with native name (245 recorded), script + direction (602), greeting
// (102 recorded), speaking-country flags and a family/region flag
// collage — coverage stated honestly, never faked. Translation path:
// app switch for the 34, Human-AI council for the rest.
// Ghost fix: sticky search and rows are fully opaque (no backdrop
// blur bleed / double text); header + search keep a right gutter
// clear of the master portal.
// ---------------------------------------------------------------------------

const SUPPORTED = new Set(LANGUAGES.map((l) => l.code));
const MACHINE = new Set(LANGUAGES.filter((l) => l.machine).map((l) => l.code));
const SUPPORTED_COUNT = SUPPORTED.size;

// Most-spoken world languages NOT yet machine-translated, shown under supported.
// (Javanese, Telugu and Marathi graduated to full support 2026-10-30.)
const POPULAR_CODES = [];

const byCode = new Map(ALL_LANGUAGES.map((l) => [l.code, l]));
const langByCode = new Map(LANGUAGES.map((l) => [l.code, l]));

// Supported first (human translations, then AI machine translations),
// then the most-spoken not-yet-translated languages.
const POPULAR_EXTRA = POPULAR_CODES.map((c) => byCode.get(c)).filter(Boolean);

function LanguageRow({ lang, supported, machine, active, onPick, note }) {
  return (
    <div>
      <button
        type="button"
        onClick={() => onPick(lang)}
        aria-label={lang.name}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '14px 16px',
          minHeight: 64,
          background: active ? '#232046' : '#111827',
          border: active ? '1px solid rgba(129,140,248,0.7)' : '1px solid rgba(255,255,255,0.08)',
          borderRadius: 14,
          color: '#f1f5f9',
          cursor: 'pointer',
          textAlign: 'left',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <span style={{ flex: 1, minWidth: 0 }}>
          <span
            dir="auto"
            style={{
              display: 'block',
              fontSize: 20,
              fontWeight: 600,
              lineHeight: 1.35,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {lang.native}
          </span>
          <span
            style={{
              display: 'block',
              fontSize: 13,
              color: '#94a3b8',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {lang.name}{lang.flags && lang.flags.length ? ` · ${lang.flags.join(' ')}` : ''}
          </span>
          <span style={{ display: 'block', fontSize: 12, color: '#64748b', marginTop: 2 }}>
            {scriptLabel(lang)}{lang.greeting ? ` · “${lang.greeting}”` : ''}
          </span>
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 1,
            color: '#64748b',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 6,
            padding: '3px 7px',
            textTransform: 'uppercase',
            flexShrink: 0,
          }}
        >
          {lang.code}
        </span>
        {supported && (
          <span style={{ fontSize: 12, color: '#34d399', flexShrink: 0 }}>
            {active ? '●' : '○'}
          </span>
        )}
        {machine && (
          <span
            title="AI machine translation"
            style={{
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1,
              color: '#a78bfa',
              border: '1px solid rgba(167,139,250,0.4)',
              borderRadius: 6,
              padding: '3px 7px',
              flexShrink: 0,
            }}
          >
            AI
          </span>
        )}
      </button>
      {note && (
        <div
          role="status"
          data-testid={`language-detail-${lang.code}`}
          style={{
            marginTop: 8,
            padding: '12px 14px',
            borderRadius: 10,
            ...wrapBackground('language-detail'),
            border: '1px solid rgba(167,139,250,0.45)',
            color: '#e2e8f0',
            fontSize: 14,
            lineHeight: 1.55,
          }}
        >
          <div dir={lang.direction || 'ltr'} style={{ fontSize: 18, fontWeight: 700 }}>
            {lang.native}{lang.greeting ? ` — “${lang.greeting}”` : ''}
          </div>
          <div>
            {lang.name} · {scriptLabel(lang)}
            {lang.countries && lang.countries.length
              ? ` · Spoken in ${lang.countries.join(', ')} ${lang.flags.join(' ')}`
              : ''}
          </div>
          <div>{translationPath(lang, SUPPORTED, MACHINE).label}</div>
          {(() => {
            const words = wordsFor(lang.code);
            if (!words.length) {
              return <div style={{ marginTop: 8, color: '#94a3b8' }}>
                No words recorded in the library for {lang.name} yet — honest gap, not a guess.
              </div>;
            }
            return (
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: '#94a3b8' }}>
                  Words that live in {lang.name} · {words.length}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {words.map((w) => (
                    <span key={w.concept} title={`${w.concept} (${w.source})`}
                      style={{ padding: '5px 10px', borderRadius: 999, background: 'rgba(167,139,250,0.14)',
                        border: '1px solid rgba(167,139,250,0.35)', fontSize: 13 }}>
                      <span dir="auto" style={{ fontWeight: 700 }}>{w.word}</span>
                      <span style={{ color: '#94a3b8' }}> · {w.concept}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}
          <div style={{ marginTop: 8, display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>
              Flag collage: {collageWrap(lang.collage).surface} (art packaged, procedural until it returns)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LanguagesPage() {
  const { lang, setLang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [notedCode, setNotedCode] = useState(null);
  const [fromCode, setFromCode] = useState('en');
  const [toCode, setToCode] = useState('es');
  const [translateText, setTranslateText] = useState('');
  const coverage = useMemo(() => libraryCoverage(), []);
  const translation = useMemo(
    () => translateFromLibrary(translateText, fromCode, toCode),
    [translateText, fromCode, toCode],
  );
  const wordHits = useMemo(
    () => (translateText.trim().length >= 2 ? searchWords(translateText.trim()) : []),
    [translateText],
  );
  const coreLangs = WORD_LIBRARY_CODES
    .map((c) => byCode.get(c) || { code: c, name: c === 'en' ? 'English' : c })
    .filter(Boolean);

  const q = query.trim().toLowerCase();
  const matchedCodes = useMemo(
    () => new Set(searchLanguages(ALL_LANGUAGES, q).map((l) => l.code)),
    [q]
  );
  const matches = (l) => matchedCodes.has(l.code);
  const stats = useMemo(() => catalogStats(ALL_LANGUAGES), []);

  // All 34 app languages first: 7 human translations, then 27 AI translations.
  const supportedRows = useMemo(
    () =>
      LANGUAGES.map((l) => byCode.get(l.code))
        .filter(Boolean)
        .filter(matches),
    [q]
  );
  const popularExtra = useMemo(() => POPULAR_EXTRA.filter(matches), [q]);
  const rest = useMemo(
    () =>
      ALL_LANGUAGES.filter(
        (l) => !SUPPORTED.has(l.code) && !POPULAR_CODES.includes(l.code) && matches(l)
      ),
    [q]
  );

  const pick = (l) => {
    if (SUPPORTED.has(l.code)) setLang(l.code);
    setNotedCode(notedCode === l.code ? null : l.code);
  };

  const sectionLabel = (text) => (
    <h2
      style={{
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: 2,
        textTransform: 'uppercase',
        color: '#64748b',
        margin: '26px 0 12px',
      }}
    >
      {text}
    </h2>
  );

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #0b1026 0%, #060913 100%)',
        color: '#f1f5f9',
        paddingBottom: 'calc(120px + env(safe-area-inset-bottom))',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans', 'Noto Sans Arabic', 'Noto Sans Devanagari', 'Noto Sans CJK SC', 'Noto Sans CJK JP', 'Noto Sans CJK KR', sans-serif",
      }}
    >
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '0 16px' }}>
        <header
          style={{
            ...wrapBackground('languages-hero'),
            padding: '28px 104px 18px 18px',
            marginTop: 16,
            borderRadius: 18,
            border: '1px solid rgba(232,193,90,0.4)',
          }}
          data-testid="languages-hero"
        >
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>
            {t('sat.languages.title')}
          </h1>
          <p style={{ color: '#cbd5e1', fontSize: 15, margin: '6px 0 0', lineHeight: 1.55 }}>
            {t('sat.languages.subtitle')}
          </p>
          <p style={{ color: '#94a3b8', fontSize: 13, margin: '8px 0 0', lineHeight: 1.55 }}>
            {stats.total} languages listed · {SUPPORTED_COUNT} app languages ·{' '}
            {stats.nativeKnown} native names recorded · {stats.scriptKnown} with script
            and direction · {stats.greetings} greetings recorded · {stats.collages}{' '}
            family/region flag collages. Tap any language for its details and
            translation path.
          </p>
        </header>

        <section aria-label="Word library translator" data-testid="word-library"
          style={{ marginTop: 16, padding: 16, borderRadius: 18,
            ...wrapBackground('language-detail'),
            border: '1px solid rgba(232,193,90,0.4)' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Word library &amp; translator</h2>
          <p style={{ color: '#cbd5e1', fontSize: 13.5, lineHeight: 1.55, margin: '6px 0 0' }}>
            {coverage.coreEntries.toLocaleString()} real words: {coverage.concepts} everyday
            concepts in {coverage.coreLanguages} languages, plus a recorded greeting in{' '}
            {coverage.greetingLanguages} of {coverage.catalogLanguages} languages
            ({coverage.languagesWithAnyWord} languages have at least one word here).
            This translates words and short phrases from the library. Full-sentence
            translation needs an external translation service, which Olympus does not
            call — unknown words are marked, never invented.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
            <select aria-label="Translate from" value={fromCode}
              onChange={(e) => setFromCode(e.target.value)}
              style={{ minHeight: 48, borderRadius: 999, padding: '0 14px', background: '#111827',
                color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.2)', fontSize: 15 }}>
              {coreLangs.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
            <button type="button" aria-label="Swap languages"
              onClick={() => { setFromCode(toCode); setToCode(fromCode); }}
              style={{ width: 48, height: 48, borderRadius: '50%', cursor: 'pointer',
                background: 'rgba(167,139,250,0.2)', color: '#e9d5ff',
                border: '2px solid rgba(167,139,250,0.6)', fontSize: 18 }}>⇄</button>
            <select aria-label="Translate to" value={toCode}
              onChange={(e) => setToCode(e.target.value)}
              style={{ minHeight: 48, borderRadius: 999, padding: '0 14px', background: '#111827',
                color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.2)', fontSize: 15 }}>
              {coreLangs.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>
          <input value={translateText} onChange={(e) => setTranslateText(e.target.value)}
            placeholder="Type a word or short phrase — try “thank you, friend”"
            aria-label="Word or phrase to translate"
            style={{ width: '100%', boxSizing: 'border-box', marginTop: 10, fontSize: 17,
              padding: '14px 16px', borderRadius: 14, border: '1px solid rgba(255,255,255,0.14)',
              background: '#111827', color: '#f1f5f9', outline: 'none' }} />
          {translateText.trim() && (
            <div role="status" style={{ marginTop: 12 }}>
              <div dir="auto" style={{ fontSize: 22, fontWeight: 800 }}>{translation.text}</div>
              <div style={{ color: '#94a3b8', fontSize: 13, marginTop: 4 }}>
                {translation.known} of {translation.total} word{translation.total === 1 ? '' : 's'} found
                in the library{translation.known < translation.total
                  ? ' — bracketed words are not in the library yet' : ''}.
              </div>
              {wordHits.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {wordHits.slice(0, 24).map((h, i) => (
                    <span key={`${h.code}-${h.concept}-${i}`}
                      style={{ padding: '4px 9px', borderRadius: 999, fontSize: 12.5,
                        background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)' }}>
                      <span dir="auto" style={{ fontWeight: 700 }}>{h.word}</span>
                      <span style={{ color: '#94a3b8' }}> · {(byCode.get(h.code) || {}).name || h.code} · {h.concept}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
            {coreLangs.map((l) => (
              <button key={l.code} type="button"
                onClick={() => { setToCode(l.code); setNotedCode(l.code); }}
                aria-pressed={toCode === l.code}
                style={{ minHeight: 44, padding: '6px 13px', borderRadius: 999, cursor: 'pointer',
                  background: toCode === l.code ? 'rgba(232,193,90,0.25)' : 'rgba(255,255,255,0.06)',
                  color: '#f1f5f9', fontSize: 13,
                  border: `1px solid ${toCode === l.code ? 'rgba(232,193,90,0.7)' : 'rgba(255,255,255,0.16)'}` }}>
                {l.name} · {wordsFor(l.code).length} words
              </button>
            ))}
          </div>
        </section>

        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            padding: '12px 104px 12px 0',
            background: '#060913',
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search languages…"
            aria-label="Search languages"
            enterKeyHint="search"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              fontSize: 17,
              padding: '14px 16px',
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.14)',
              background: '#111827',
              color: '#f1f5f9',
              outline: 'none',
            }}
          />
        </div>

        {supportedRows.length > 0 && (
          <section aria-label="App languages">
            {sectionLabel(`App languages · ${supportedRows.length}`)}
            <div style={{ display: 'grid', gap: 10 }}>
              {supportedRows.map((l) => (
                <LanguageRow
                  key={l.code}
                  lang={l}
                  supported
                  machine={MACHINE.has(l.code)}
                  active={lang === l.code}
                  onPick={pick}
                  note={notedCode === l.code}
                />
              ))}
            </div>
          </section>
        )}

        {popularExtra.length > 0 && (
          <section aria-label="Popular languages">
            {sectionLabel(`Popular · ${popularExtra.length}`)}
            <div style={{ display: 'grid', gap: 10 }}>
              {popularExtra.map((l) => (
                <LanguageRow
                  key={l.code}
                  lang={l}
                  supported={false}
                  machine={false}
                  active={false}
                  onPick={pick}
                  note={notedCode === l.code}
                />
              ))}
            </div>
          </section>
        )}

        <section aria-label="All languages">
          {sectionLabel(`All languages · ${rest.length}`)}
          <div style={{ display: 'grid', gap: 10 }}>
            {rest.map((l) => (
              <LanguageRow
                key={l.code}
                lang={l}
                supported={false}
                machine={false}
                active={false}
                onPick={pick}
                note={notedCode === l.code}
              />
            ))}
          </div>
          {rest.length === 0 && popularExtra.length === 0 && supportedRows.length === 0 && (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>
              No languages match “{query}”.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
