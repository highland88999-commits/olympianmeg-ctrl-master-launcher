// lib/skyscraper/restricted-gate.js — Restricted Sector gate (Dec 28, 2026).
//
// Merlin's ruling: only the olympiannexus@gmail.com account can pass
// through the Restricted Sector portal — that account IS the gate.
// No passcode. The comparison that matters happens server-side in
// app/api/skyscraper/restricted-gate/route.js on a freshly validated
// Supabase session; this module only names the one account and the
// exact-match rule so client copy and server check cannot drift.
//
// Deliberately NOT lib/owner.js isOwnerEmail: that gate admits both
// of Merlin's accounts plus env extensions. This door is the single
// named account only.

export const RESTRICTED_GATE_EMAIL = 'olympiannexus@gmail.com';

export function isRestrictedGateEmail(email) {
  return String(email || '').trim().toLowerCase() === RESTRICTED_GATE_EMAIL;
}
