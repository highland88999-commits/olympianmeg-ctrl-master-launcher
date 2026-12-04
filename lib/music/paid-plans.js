// lib/music/paid-plans.js
// /music — what the paid upgrades cost, verified live, in one place.
//
// Prices were checked Dec 4, 2026 on the vendors' own Canadian pages
// (spotify.com/ca-en/premium, apple.com/ca/apple-music) and corroborated
// by independent price trackers the same week. Prices move — the
// onboarding note says the vendor's page is the bill, and these
// constants are the single source so a price change is one edit.
// Nothing here is bought or subscribed to by the app: these are the
// costs the USER pays the vendor, shown so they can decide.
//
// - Spotify Premium Individual (Canada): $13.99 CAD/month after trial
//   ($0 for 1–3 months for new users). Student $6.39, Duo $19.99,
//   Family $23.99. Full in-app playback via the Web Playback SDK.
// - Apple Music Individual (Canada): $11.99 CAD/month after trial.
//   Student $5.99, Family $19.99. Full in-app playback via MusicKit.
// - Apple Developer Program: $99 USD/year. This is the APP's cost, not
//   the listener's: MusicKit keys only exist for program members, so
//   full Apple Music playback in Olympus needs this membership before
//   any user can sign in with Apple Music here.

export const PRICE_VERIFIED = '2026-12-04';

export const SPOTIFY_PREMIUM = Object.freeze({
  service: 'spotify',
  plan: 'Premium Individual',
  amount: 13.99,
  currency: 'CAD',
  period: 'month',
  trial: '$0 for 1–3 months for new users',
  source: 'spotify.com/ca-en/premium',
  buys: 'Full songs in the app through the Web Playback SDK, plus ad-free listening in Spotify itself.',
});

export const APPLE_MUSIC = Object.freeze({
  service: 'apple',
  plan: 'Individual',
  amount: 11.99,
  currency: 'CAD',
  period: 'month',
  trial: 'First month free for new subscribers',
  source: 'apple.com/ca/apple-music',
  buys: 'Full songs in the app through MusicKit, plus ad-free listening in Apple Music itself.',
});

export const APPLE_DEVELOPER_PROGRAM = Object.freeze({
  service: 'apple-developer',
  plan: 'Apple Developer Program',
  amount: 99,
  currency: 'USD',
  period: 'year',
  trial: null,
  source: 'developer.apple.com/programs',
  buys: 'The membership that lets Olympus create a MusicKit key — without it, Apple Music full playback cannot be switched on for anyone.',
});

// Plain-English price line for the onboarding row, e.g.
// "Full playback needs Spotify Premium — $13.99 CAD/month (prices change; Spotify's page is the bill)."
export function priceLine(plan) {
  if (!plan || typeof plan.amount !== 'number') return '';
  const amount = plan.amount.toFixed(2);
  return `$${amount} ${plan.currency}/${plan.period}`;
}

export function spotifyUpgradeNote() {
  return `Full playback needs Spotify Premium — ${priceLine(SPOTIFY_PREMIUM)} (checked ${PRICE_VERIFIED}; Spotify's page is the bill). 30-second previews play without it.`;
}

export function appleUpgradeNote() {
  return `Full playback needs Apple Music — ${priceLine(APPLE_MUSIC)} — and the app needs an Apple Developer key (${priceLine(APPLE_DEVELOPER_PROGRAM)}, Apple Developer Program). 30-second previews play without them.`;
}

// Whether a paid service can serve full in-app playback right now.
// Spotify: yes, once the listener is Premium (the SDK is built in).
// Apple: only once the developer key exists (the token route says so).
export function spotifyFullPlaybackAvailable() {
  return true;
}

export function appleFullPlaybackAvailable(appleConfigured) {
  return appleConfigured === true;
}
