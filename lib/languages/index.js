// lib/languages/index.js — populated language catalog helpers.
// catalog.json is generated from lib/i18n/all-languages.json +
// Intl.DisplayNames/Intl.Locale (native names, script, region,
// direction) + curated greetings and speaking-country flags.
// Honest coverage: native name differs from English for 245 of
// 609, script known for 602, greeting recorded for 102 — the page
// states these instead of faking the rest.

import CATALOG from './catalog.js';

export const LANGUAGE_CATALOG = CATALOG;

export function catalogStats(catalog = CATALOG) {
  return {
    total: catalog.length,
    nativeKnown: catalog.filter((l) => l.nativeKnown).length,
    scriptKnown: catalog.filter((l) => l.script).length,
    rtl: catalog.filter((l) => l.direction === 'rtl').length,
    greetings: catalog.filter((l) => l.greeting).length,
    withFlags: catalog.filter((l) => l.flags && l.flags.length).length,
    collages: [...new Set(catalog.map((l) => l.collage))].length,
  };
}

export function searchLanguages(catalog = CATALOG, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [...catalog];
  return catalog.filter((l) => [
    l.name, l.native, l.code, l.script || '', l.region || '',
    l.greeting || '', ...(l.countries || []),
  ].join(' ').toLowerCase().includes(q));
}

/**
 * Honest translation path for one language:
 * - app locale (34): switches the whole app now (human or AI).
 * - otherwise: greeting/sample is local and real where recorded;
 *   full translation runs through Human-AI in that language where
 *   offered, and app translation is not claimed.
 */
export function translationPath(lang, supportedCodes = new Set(), machineCodes = new Set()) {
  if (!lang) return null;
  if (supportedCodes.has(lang.code)) {
    return {
      kind: machineCodes.has(lang.code) ? 'app-ai' : 'app-human',
      label: machineCodes.has(lang.code)
        ? 'App language — AI machine translation. Tap to switch the whole app.'
        : 'App language — human translation. Tap to switch the whole app.',
      href: null,
    };
  }
  return {
    kind: 'not-in-app',
    label: lang.greeting
      ? 'Not an app language yet. The greeting below is recorded locally; for full translation, ask the Human-AI council in this language.'
      : 'Not an app language yet, and no greeting is recorded locally yet. For translation, ask the Human-AI council in this language.',
    href: '/human-ai',
  };
}

export function scriptLabel(lang) {
  if (!lang || !lang.script) return 'Script not recorded';
  return `${lang.script} script · ${lang.direction === 'rtl' ? 'right-to-left' : 'left-to-right'}`;
}
