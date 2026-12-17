'use client';

// Global referral capture (mounted once in the root layout, renders
// nothing). The old flow captured ?ref= only inside the Auth panel, which
// never mounts for a signed-in visitor and races unmount on the
// email-confirm/Google return — referrals were silently lost. This mount
// captures on any landing page and binds whenever a session exists.
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { captureRefFromUrl, bindPendingReferral } from '@/lib/affiliates/ref-client';

export default function ReferralCapture() {
  useEffect(() => {
    captureRefFromUrl();
    let cancelled = false;
    // Already signed in (session restore / confirm-link return): bind now.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled && session?.access_token) bindPendingReferral(session.access_token);
    }).catch(() => {});
    let subscription = null;
    try {
      const res = supabase.auth.onAuthStateChange((event, session) => {
        if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.access_token) {
          captureRefFromUrl();
          bindPendingReferral(session.access_token);
        }
      });
      subscription = res?.data?.subscription || null;
    } catch { /* auth unavailable — capture still stashed for later */ }
    return () => {
      cancelled = true;
      try { subscription?.unsubscribe(); } catch { /* ignore */ }
    };
  }, []);
  return null;
}
