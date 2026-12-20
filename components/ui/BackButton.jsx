'use client';

// Canonical back button. Re-exports the existing PageBack (a plain
// circle orb with the short label inside, history-aware with hub
// fallback) so new code has one import path: @/components/ui.
export { default } from '../PageBack';
export { default as BackButton } from '../PageBack';
