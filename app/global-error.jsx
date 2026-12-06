'use client';
// app/global-error.jsx — Last-resort error page for the whole app.
// Next.js renders this INSTEAD of the root layout when a client-side
// exception escapes every boundary (the "Application error: a client-side
// exception has occurred" screen).
//
// Three jobs:
//   1. REPORT the real error: on mount, fire-and-forget POST the message +
//      stack to /api/client-error (persisted to the client_errors
//      Supabase table) so the actual crash can be diagnosed.
//   2. SHOW the real error on screen: message + collapsible stack + a copy
//      button, so a screenshot or paste captures the exact crash even if
//      the automatic report never lands.
//   3. Offer a reload button — no dead end.
//
// Dec 5 2026 (Merlin, iPhone): two fixes ride here. (1) The reload
// button does a FULL page reload instead of calling reset: Next
// 14.2.35's global-error reset prop is broken — it rebuilds the
// router state via
// fillLazyItemsTillLeafWithHead on a null tree and throws "null is
// not an object (evaluating 't.parallelRoutes.get')" (Next.js issue
// #55462). Merlin hit exactly that one minute after the removeChild
// crash, by tapping "Reload the hub". A full reload rebuilds the
// router state from the server. (2) The words are route-aware
// (lib/global-error-copy.js): on /music it talks about Music, because
// the installed standalone Music app has no hub in it.
//
// The reporter never throws and never blocks rendering: if the POST fails,
// the page still works.

import { useEffect, useState } from 'react';
import { getGlobalErrorCopy } from '@/lib/global-error-copy';

export default function GlobalError({ error }) {
  // The words for the place the user is actually in (Music on /music,
  // the hub everywhere else) — computed once on mount; this component
  // only ever renders in the browser, after an error, so reading
  // window here is safe. reset is deliberately NOT used (see header).
  const [copy] = useState(() =>
    getGlobalErrorCopy(typeof window !== 'undefined' ? window.location.pathname : '')
  );
  const message = String((error && error.message) || 'unknown error').slice(0, 500);
  const stack = String((error && error.stack) || '').slice(0, 4000);
  const digest = (error && error.digest) || null;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const payload = JSON.stringify({
        kind: 'global-error-boundary',
        message,
        stack: stack.slice(0, 2500),
        digest,
        url: typeof window !== 'undefined' ? window.location.href.slice(0, 300) : '',
        ua: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : '',
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          '/api/client-error',
          new Blob([payload], { type: 'application/json' })
        );
      } else {
        fetch('/api/client-error', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* reporter never throws */
    }
  }, [error, message, stack, digest]);

  const copyDetails = async () => {
    const text =
      `URL: ${typeof window !== 'undefined' ? window.location.href : ''}\n` +
      `UA: ${typeof navigator !== 'undefined' ? navigator.userAgent : ''}\n` +
      `Digest: ${digest || '-'}\n` +
      `Message: ${message}\n` +
      `Stack:\n${stack}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard is best-effort */
    }
  };

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: '#050505',
          color: '#e4e4e7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: '30rem', width: '100%' }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.3em', color: '#67e8f9', marginBottom: '1rem' }}>
            NEXUS VORTEX
          </div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.75rem' }}>
            {copy.title}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#a1a1aa', lineHeight: 1.6, margin: '0 0 1rem' }}>
            {copy.body}
          </p>

          {/* The actual error, so a screenshot captures the exact crash. */}
          <div
            style={{
              textAlign: 'left',
              background: '#0c0c0e',
              border: '1px solid #27272a',
              borderRadius: '0.5rem',
              padding: '0.75rem 1rem',
              margin: '0 0 1rem',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: '0.72rem',
              lineHeight: 1.5,
              color: '#fca5a5',
              wordBreak: 'break-word',
            }}
          >
            <div style={{ color: '#71717a', fontSize: '0.62rem', letterSpacing: '0.15em', marginBottom: '0.35rem' }}>
              ERROR
            </div>
            {message}
            {digest ? (
              <div style={{ color: '#71717a', marginTop: '0.35rem' }}>digest: {digest}</div>
            ) : null}
          </div>

          {stack ? (
            <details
              style={{
                textAlign: 'left',
                margin: '0 0 1.25rem',
                fontSize: '0.75rem',
                color: '#a1a1aa',
              }}
            >
              <summary style={{ cursor: 'pointer', color: '#67e8f9' }}>
                Technical details
              </summary>
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  background: '#0c0c0e',
                  border: '1px solid #27272a',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  marginTop: '0.5rem',
                  fontSize: '0.65rem',
                  lineHeight: 1.5,
                  color: '#a1a1aa',
                  maxHeight: '12rem',
                  overflow: 'auto',
                }}
              >
                {stack}
              </pre>
            </details>
          ) : null}

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              // Full reload, NOT the reset prop — see the header note.
              // crashes on this page (parallelRoutes on a null tree).
              onClick={() => window.location.reload()}
              style={{
                padding: '0.75rem 2rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: '#050505',
                background: '#67e8f9',
                border: 'none',
                borderRadius: '9999px',
                cursor: 'pointer',
              }}
            >
              {copy.button}
            </button>
            <button
              onClick={copyDetails}
              style={{
                padding: '0.75rem 1.5rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: '#67e8f9',
                background: 'transparent',
                border: '1px solid #67e8f9',
                borderRadius: '9999px',
                cursor: 'pointer',
              }}
            >
              {copied ? 'Copied ✓' : 'Copy error details'}
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
