'use client';
// HubArQr — scan-to-sky QR, drawn in-app from lib/qr.js (no external
// service). Scan with a phone camera -> /hub/ar -> look at the sky.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { qrMatrix } from '@/lib/qr';
import { AR_HUB_URL } from '@/lib/hub/ar-sky';

export default function HubArQr({ compact = false }) {
  const ref = useRef(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const q = qrMatrix(AR_HUB_URL); if (!q) return;
    const quiet = 2; const n = q.size + quiet * 2; const px = 232;
    cv.width = px; cv.height = px;
    const ctx = cv.getContext('2d'); const cell = px / n;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#0b1026';
    q.modules.forEach((row, y) => row.forEach((on, x) => {
      if (on) ctx.fillRect((x + quiet) * cell, (y + quiet) * cell, Math.ceil(cell), Math.ceil(cell));
    }));
  }, []);
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'Olympus AR Hub', url: AR_HUB_URL }); return; }
      await navigator.clipboard.writeText(AR_HUB_URL); setCopied(true);
    } catch { /* user closed share sheet */ }
  };
  return (
    <section aria-label="AR hub in the sky" style={{
      border: '1px solid rgba(201,162,39,.45)', borderRadius: 18, padding: 18,
      background: 'linear-gradient(160deg,#0a0a1c,#1d1440)', color: '#fff', textAlign: 'center',
    }}>
      <div style={{ fontWeight: 800, letterSpacing: 2 }}>HUB IN THE SKY · AR</div>
      <p style={{ opacity: 0.9, lineHeight: 1.5, fontSize: 14 }}>
        Scan this with a phone camera, allow the camera, then look at the
        sky through the phone — the hub hangs in the sky and works the
        same as the phone hub.
      </p>
      <canvas ref={ref} width={232} height={232} aria-label={`QR code for ${AR_HUB_URL}`}
        style={{ width: compact ? 176 : 232, height: compact ? 176 : 232, borderRadius: 12, background: '#fff' }} />
      <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 14 }}>
        {[{ label: 'OPEN AR', href: '/hub/ar' }, { label: copied ? 'COPIED' : 'SHARE', onClick: share }].map((b) => (
          <span key={b.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            {b.href
              ? <Link href={b.href} aria-label={b.label} style={orbStyle}>◎</Link>
              : <button type="button" onClick={b.onClick} aria-label={b.label} style={orbStyle}>⤴</button>}
            <span style={{ fontSize: 10, letterSpacing: 1.5 }}>{b.label}</span>
          </span>
        ))}
      </div>
      <div style={{ fontSize: 12, opacity: 0.75, marginTop: 10 }}>{AR_HUB_URL}</div>
    </section>
  );
}
const orbStyle = {
  width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center',
  border: '1px solid rgba(201,162,39,.8)', background: 'rgba(20,16,48,.92)',
  color: '#f5d67b', fontSize: 22, textDecoration: 'none', cursor: 'pointer',
};
