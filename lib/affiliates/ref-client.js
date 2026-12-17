// lib/affiliates/ref-client.js
// Client-side referral capture/bind, shared by Auth.jsx and the global
// ReferralCapture mount. Capture happens on ANY page (a ?ref= link can land
// anywhere, and a signed-in visitor never sees the Auth panel), and binding
// is attempted whenever a session appears — SIGNED_IN, INITIAL_SESSION, or
// an already-live session — because the email-confirm/Google return path
// often restores a session without a fresh SIGNED_IN event.
import { bindOutcome, isWellFormedAffiliateCode, normalizeAffiliateCode } from '../affiliates.js';

export const PENDING_REF_KEY = 'pending_aff_ref';

export function captureRefFromUrl() {
  try {
    const ref = (new URLSearchParams(window.location.search).get('ref') || '').trim();
    // Only stash well-formed codes — junk params never reach the bind API.
    if (ref && isWellFormedAffiliateCode(ref)) {
      localStorage.setItem(PENDING_REF_KEY, normalizeAffiliateCode(ref));
      return true;
    }
  } catch { /* storage unavailable — nothing to capture */ }
  return false;
}

let binding = false;
export async function bindPendingReferral(accessToken) {
  if (!accessToken || binding) return;
  let code = '';
  try {
    code = localStorage.getItem(PENDING_REF_KEY) || '';
  } catch { return; }
  if (!code) return;
  binding = true;
  try {
    const r = await fetch('/api/affiliates/bind', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ code }),
    });
    const d = await r.json().catch(() => ({}));
    if (bindOutcome(r.status, d) === 'clear') {
      try { localStorage.removeItem(PENDING_REF_KEY); } catch { /* ignore */ }
    }
    // 'keep': transient failure (offline / not provisioned yet) — the code
    // stays stashed and the next session appearance retries the bind.
  } catch { /* offline — keep the stash, retry next session */ } finally {
    binding = false;
  }
}
